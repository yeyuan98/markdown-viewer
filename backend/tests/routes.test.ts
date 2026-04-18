import { describe, it, expect, beforeEach } from 'vitest';
import { Hono } from 'hono';
import { createPostsRouter } from '../src/routes/posts.js';
import type { MarkdownFile } from '../src/lib/types.js';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

function createStore(files: MarkdownFile[] = []) {
  const fileMap = new Map<string, MarkdownFile>();
  const nameIndex = new Map<string, string>();
  const addFile = (file: MarkdownFile) => {
    fileMap.set(file.id, file);
    nameIndex.set(file.name, file.id);
  };
  const removeFile = (id: string) => {
    const file = fileMap.get(id);
    if (file) {
      nameIndex.delete(file.name);
      fileMap.delete(id);
    }
  };
  files.forEach(addFile);
  return { files: fileMap, nameIndex, addFile, removeFile };
}

describe('Posts API', () => {
  let app: Hono;
  let store: ReturnType<typeof createStore>;
  let tmpDir: string;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'posts-test-'));
    await fs.writeFile(path.join(tmpDir, 'a.md'), 'Hello from A', 'utf-8');
    await fs.writeFile(path.join(tmpDir, 'b.md'), 'Hello from B with unique keyword', 'utf-8');
    store = createStore([
      {
        id: path.join(tmpDir, 'a.md'),
        name: 'a.md',
        path: path.join(tmpDir, 'a.md'),
        content: 'Hello from A',
        mtimeMs: 1000,
        frontmatter: { title: 'Post A' },
      },
      {
        id: path.join(tmpDir, 'b.md'),
        name: 'b.md',
        path: path.join(tmpDir, 'b.md'),
        content: 'Hello from B with unique keyword',
        mtimeMs: 2000,
        frontmatter: { title: 'Post B' },
      },
    ]);
    app = new Hono();
    app.route('/', createPostsRouter(store, tmpDir));
  });

  describe('GET /api/posts', () => {
    it('returns all posts as summaries without content or path', async () => {
      const res = await app.request('/api/posts');
      expect(res.status).toBe(200);
      const body = await res.json() as { posts: unknown[] };
      expect(body.posts).toHaveLength(2);
      const post = body.posts[0] as Record<string, unknown>;
      expect(post).toHaveProperty('id');
      expect(post).toHaveProperty('name');
      expect(post).toHaveProperty('frontmatter');
      expect(post).toHaveProperty('mtimeMs');
      expect(post).not.toHaveProperty('path');
      expect(post).not.toHaveProperty('content');
    });
  });

  describe('GET /api/posts/search', () => {
    it('returns matching posts for a search query', async () => {
      const res = await app.request('/api/posts/search?q=unique');
      expect(res.status).toBe(200);
      const body = await res.json() as { results: unknown[] };
      expect(body.results).toHaveLength(1);
    });

    it('returns empty results for non-matching query', async () => {
      const res = await app.request('/api/posts/search?q=nonexistent');
      expect(res.status).toBe(200);
      const body = await res.json() as { results: unknown[] };
      expect(body.results).toHaveLength(0);
    });

    it('returns empty results for empty query', async () => {
      const res = await app.request('/api/posts/search?q=');
      expect(res.status).toBe(200);
      const body = await res.json() as { results: unknown[] };
      expect(body.results).toHaveLength(0);
    });
  });

  describe('GET /api/posts/:name', () => {
    it('returns a post by name with full content', async () => {
      const res = await app.request('/api/posts/a.md');
      expect(res.status).toBe(200);
      const body = await res.json() as { post: Record<string, unknown> };
      expect(body.post.name).toBe('a.md');
      expect(body.post.content).toBe('Hello from A');
      expect(body.post).toHaveProperty('path');
    });

    it('returns 404 for nonexistent post', async () => {
      const res = await app.request('/api/posts/nonexistent.md');
      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/posts', () => {
    it('creates a new post', async () => {
      const res = await app.request('/api/posts', {
        method: 'POST',
        body: JSON.stringify({ name: 'new.md', content: '# New Post' }),
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status).toBe(201);
      const body = await res.json() as { post: { name: string; content: string } };
      expect(body.post.name).toBe('new.md');
      expect(body.post.content).toBe('# New Post');
    });

    it('rejects invalid JSON body', async () => {
      const res = await app.request('/api/posts', {
        method: 'POST',
        body: 'not json',
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status).toBe(400);
    });

    it('rejects missing name', async () => {
      const res = await app.request('/api/posts', {
        method: 'POST',
        body: JSON.stringify({ content: 'test' }),
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status).toBe(400);
    });

    it('rejects invalid name without .md extension', async () => {
      const res = await app.request('/api/posts', {
        method: 'POST',
        body: JSON.stringify({ name: 'test.txt', content: 'hello' }),
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status).toBe(400);
    });

    it('rejects name with path traversal', async () => {
      const res = await app.request('/api/posts', {
        method: 'POST',
        body: JSON.stringify({ name: '../evil.md', content: 'hello' }),
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status).toBe(400);
    });

    it('rejects name with null byte', async () => {
      const res = await app.request('/api/posts', {
        method: 'POST',
        body: JSON.stringify({ name: 'foo\x00.md', content: 'hello' }),
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status).toBe(400);
    });

    it('rejects missing content', async () => {
      const res = await app.request('/api/posts', {
        method: 'POST',
        body: JSON.stringify({ name: 'test.md' }),
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status).toBe(400);
    });

    it('returns 409 for duplicate name', async () => {
      const res = await app.request('/api/posts', {
        method: 'POST',
        body: JSON.stringify({ name: 'a.md', content: 'duplicate' }),
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status).toBe(409);
    });
  });

  describe('PUT /api/posts/:name', () => {
    it('updates an existing post', async () => {
      const res = await app.request('/api/posts/a.md', {
        method: 'PUT',
        body: JSON.stringify({ content: '# Updated' }),
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status).toBe(200);
      const body = await res.json() as { post: { content: string } };
      expect(body.post.content).toBe('# Updated');
    });

    it('returns 404 for nonexistent post', async () => {
      const res = await app.request('/api/posts/nonexistent.md', {
        method: 'PUT',
        body: JSON.stringify({ content: 'test' }),
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status).toBe(404);
    });

    it('rejects invalid JSON', async () => {
      const res = await app.request('/api/posts/a.md', {
        method: 'PUT',
        body: 'not json',
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status).toBe(400);
    });

    it('rejects missing content', async () => {
      const res = await app.request('/api/posts/a.md', {
        method: 'PUT',
        body: JSON.stringify({}),
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status).toBe(400);
    });
  });

  describe('DELETE /api/posts/:name', () => {
    it('deletes an existing post', async () => {
      const res = await app.request('/api/posts/a.md', {
        method: 'DELETE',
      });
      expect(res.status).toBe(200);
      const body = await res.json() as { success: boolean };
      expect(body.success).toBe(true);
      expect(store.nameIndex.has('a.md')).toBe(false);
    });

    it('returns 404 for nonexistent post', async () => {
      const res = await app.request('/api/posts/nonexistent.md', {
        method: 'DELETE',
      });
      expect(res.status).toBe(404);
    });
  });
});
