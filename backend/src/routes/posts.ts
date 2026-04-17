import { Hono } from 'hono';
import fs from 'fs/promises';
import path from 'path';
import yaml from 'js-yaml';

interface Frontmatter {
  title?: string;
  author?: string;
  [key: string]: unknown;
}

interface MarkdownFile {
  id: string;
  name: string;
  path: string;
  content: string;
  mtimeMs: number;
  frontmatter: Frontmatter;
}

type FilesMap = Map<string, MarkdownFile>;

function validateName(name: string): string | null {
  if (!name || typeof name !== 'string') return 'Name is required';
  if (!name.endsWith('.md')) return 'Name must end with .md';
  if (name.includes('..') || name.includes('/') || name.includes('\\')) {
    return 'Name must not contain path separators or traversal';
  }
  return null;
}

function parseFrontmatter(raw: string): { frontmatter: Frontmatter; content: string } {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) return { frontmatter: {}, content: raw };
  try {
    const fm = yaml.load(match[1]) as Record<string, unknown>;
    return {
      frontmatter: {
        title: fm.title as string | undefined,
        author: fm.author as string | undefined,
        ...fm,
      },
      content: raw.slice(match[0].length),
    };
  } catch {
    return { frontmatter: {}, content: raw };
  }
}

async function buildFileEntry(filePath: string): Promise<MarkdownFile> {
  const [raw, stat] = await Promise.all([
    fs.readFile(filePath, 'utf-8'),
    fs.stat(filePath),
  ]);
  const { frontmatter, content } = parseFrontmatter(raw);
  return {
    id: filePath,
    name: path.basename(filePath),
    path: filePath,
    content,
    mtimeMs: stat.mtimeMs,
    frontmatter,
  };
}

export function createPostsRouter(files: FilesMap, watchDir: string): Hono {
  const router = new Hono();

  router.get('/api/posts', (c) => {
    const posts = Array.from(files.values()).map((f) => ({
      id: f.id,
      name: f.name,
      frontmatter: f.frontmatter,
      mtimeMs: f.mtimeMs,
    }));
    return c.json({ posts });
  });

  router.get('/api/posts/search', (c) => {
    const q = c.req.query('q') || '';
    if (!q) {
      return c.json({ results: [] });
    }
    const lower = q.toLowerCase();
    const results = Array.from(files.values())
      .filter((f) => f.content.toLowerCase().includes(lower))
      .map((f) => ({
        id: f.id,
        name: f.name,
        frontmatter: f.frontmatter,
        mtimeMs: f.mtimeMs,
      }));
    return c.json({ results });
  });

  router.get('/api/posts/:name', (c) => {
    const name = c.req.param('name');
    const file = Array.from(files.values()).find((f) => f.name === name);
    if (!file) {
      return c.json({ error: 'Post not found' }, 404);
    }
    return c.json({ post: file });
  });

  router.post('/api/posts', async (c) => {
    let body: { name?: string; content?: string };
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'Invalid JSON body' }, 400);
    }

    const { name, content } = body;
    const nameError = validateName(name || '');
    if (nameError) return c.json({ error: nameError }, 400);
    if (content === undefined || content === null) {
      return c.json({ error: 'Content is required' }, 400);
    }

    const filePath = path.join(watchDir, name!);
    const existing = Array.from(files.values()).find((f) => f.name === name);
    if (existing) {
      return c.json({ error: 'Post already exists' }, 409);
    }

    try {
      await fs.writeFile(filePath, content!, 'utf-8');
      const entry = await buildFileEntry(filePath);
      files.set(filePath, entry);
      return c.json({ post: entry }, 201);
    } catch {
      return c.json({ error: 'Failed to write file' }, 500);
    }
  });

  router.put('/api/posts/:name', async (c) => {
    const name = c.req.param('name');
    const file = Array.from(files.values()).find((f) => f.name === name);
    if (!file) {
      return c.json({ error: 'Post not found' }, 404);
    }

    let body: { content?: string };
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'Invalid JSON body' }, 400);
    }

    const { content } = body;
    if (content === undefined || content === null) {
      return c.json({ error: 'Content is required' }, 400);
    }

    try {
      await fs.writeFile(file.path, content!, 'utf-8');
      const updated = await buildFileEntry(file.path);
      files.set(file.path, updated);
      return c.json({ post: updated });
    } catch {
      return c.json({ error: 'Failed to write file' }, 500);
    }
  });

  router.delete('/api/posts/:name', async (c) => {
    const name = c.req.param('name');
    const file = Array.from(files.values()).find((f) => f.name === name);
    if (!file) {
      return c.json({ error: 'Post not found' }, 404);
    }

    try {
      await fs.unlink(file.path);
      files.delete(file.path);
      return c.json({ success: true });
    } catch {
      return c.json({ error: 'Failed to delete file' }, 500);
    }
  });

  return router;
}
