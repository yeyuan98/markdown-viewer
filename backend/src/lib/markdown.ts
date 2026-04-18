import fs from 'fs/promises';
import path from 'path';
import yaml from 'js-yaml';
import type { Frontmatter, MarkdownFile } from './types.js';

export function validateName(name: string): string | null {
  if (!name || typeof name !== 'string') return 'Name is required';
  if (name.includes('\0')) return 'Name must not contain null bytes';
  if (!name.endsWith('.md')) return 'Name must end with .md';
  if (name.includes('..') || name.includes('/') || name.includes('\\')) {
    return 'Name must not contain path separators or traversal';
  }
  return null;
}

export function parseFrontmatter(raw: string): { frontmatter: Frontmatter; content: string } {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) return { frontmatter: {}, content: raw };
  try {
    const fm = yaml.load(match[1], { schema: yaml.JSON_SCHEMA }) as Record<string, unknown>;
    if (typeof fm !== 'object' || fm === null) {
      return { frontmatter: {}, content: raw };
    }
    return {
      frontmatter: {
        ...fm,
        title: fm.title as string | undefined,
        author: fm.author as string | undefined,
      },
      content: raw.slice(match[0].length),
    };
  } catch {
    return { frontmatter: {}, content: raw };
  }
}

export async function buildFileEntry(filePath: string): Promise<MarkdownFile> {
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

export const MAX_CONTENT_SIZE = 1024 * 1024;
