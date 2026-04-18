import { Hono } from 'hono';
import fs from 'fs/promises';
import path from 'path';
import { validateName, buildFileEntry, MAX_CONTENT_SIZE } from '../lib/markdown.js';
import { toPostSummary } from '../lib/types.js';
import type { MarkdownFile } from '../lib/types.js';

interface FileStore {
  files: Map<string, MarkdownFile>;
  nameIndex: Map<string, string>;
  addFile: (file: MarkdownFile) => void;
  removeFile: (id: string) => void;
}

async function parseBody<T>(c: any): Promise<T | null> {
  try {
    return await c.req.json();
  } catch {
    return null;
  }
}

export function createPostsRouter(store: FileStore, watchDir: string): Hono {
  const router = new Hono();

  router.get('/api/posts', (c) => {
    const posts = Array.from(store.files.values()).map(toPostSummary);
    return c.json({ posts });
  });

  router.get('/api/posts/search', (c) => {
    const q = c.req.query('q') || '';
    if (!q) {
      return c.json({ results: [] });
    }
    const lower = q.toLowerCase();
    const results = Array.from(store.files.values())
      .filter((f) => f.content.toLowerCase().includes(lower))
      .map(toPostSummary);
    return c.json({ results });
  });

  router.get('/api/posts/:name', (c) => {
    const name = c.req.param('name');
    const id = store.nameIndex.get(name);
    if (!id) {
      return c.json({ error: 'Post not found' }, 404);
    }
    const file = store.files.get(id);
    if (!file) {
      return c.json({ error: 'Post not found' }, 404);
    }
    return c.json({ post: file });
  });

  router.post('/api/posts', async (c) => {
    const body = await parseBody<{ name?: string; content?: string }>(c);
    if (!body) {
      return c.json({ error: 'Invalid JSON body' }, 400);
    }

    const { name, content } = body;
    if (!name || typeof name !== 'string') {
      return c.json({ error: 'Name is required' }, 400);
    }
    const nameError = validateName(name);
    if (nameError) return c.json({ error: nameError }, 400);
    if (typeof content !== 'string') {
      return c.json({ error: 'Content is required' }, 400);
    }
    if (content.length > MAX_CONTENT_SIZE) {
      return c.json({ error: `Content exceeds maximum size of ${MAX_CONTENT_SIZE} bytes` }, 400);
    }

    const filePath = path.join(watchDir, name);
    if (store.nameIndex.has(name)) {
      return c.json({ error: 'Post already exists' }, 409);
    }

    try {
      await fs.writeFile(filePath, content, 'utf-8');
      const entry = await buildFileEntry(filePath);
      store.addFile(entry);
      return c.json({ post: entry }, 201);
    } catch {
      return c.json({ error: 'Failed to write file' }, 500);
    }
  });

  router.put('/api/posts/:name', async (c) => {
    const name = c.req.param('name');
    const id = store.nameIndex.get(name);
    if (!id) {
      return c.json({ error: 'Post not found' }, 404);
    }
    const file = store.files.get(id);
    if (!file) {
      return c.json({ error: 'Post not found' }, 404);
    }

    const body = await parseBody<{ content?: string }>(c);
    if (!body) {
      return c.json({ error: 'Invalid JSON body' }, 400);
    }

    const { content } = body;
    if (typeof content !== 'string') {
      return c.json({ error: 'Content is required' }, 400);
    }
    if (content.length > MAX_CONTENT_SIZE) {
      return c.json({ error: `Content exceeds maximum size of ${MAX_CONTENT_SIZE} bytes` }, 400);
    }

    try {
      await fs.writeFile(file.path, content, 'utf-8');
      const updated = await buildFileEntry(file.path);
      store.addFile(updated);
      return c.json({ post: updated });
    } catch {
      return c.json({ error: 'Failed to write file' }, 500);
    }
  });

  router.delete('/api/posts/:name', async (c) => {
    const name = c.req.param('name');
    const id = store.nameIndex.get(name);
    if (!id) {
      return c.json({ error: 'Post not found' }, 404);
    }

    try {
      const file = store.files.get(id);
      if (file) {
        await fs.unlink(file.path);
      }
      store.removeFile(id);
      return c.json({ success: true });
    } catch {
      return c.json({ error: 'Failed to delete file' }, 500);
    }
  });

  return router;
}
