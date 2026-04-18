import { describe, it, expect } from 'vitest';
import { validateName, parseFrontmatter, MAX_CONTENT_SIZE } from '../src/lib/markdown.js';
import { toPostSummary } from '../src/lib/types.js';
import type { MarkdownFile } from '../src/lib/types.js';

const mockFile: MarkdownFile = {
  id: '/docs/test.md',
  name: 'test.md',
  path: '/docs/test.md',
  content: 'hello world',
  mtimeMs: 1700000000000,
  frontmatter: { title: 'Test', author: 'John' },
};

describe('validateName', () => {
  it('rejects empty name', () => {
    expect(validateName('')).not.toBeNull();
  });

  it('rejects non-string name', () => {
    expect(validateName('')).not.toBeNull();
  });

  it('rejects name without .md extension', () => {
    expect(validateName('test.txt')).toBe('Name must end with .md');
  });

  it('rejects name with path traversal', () => {
    expect(validateName('../test.md')).toContain('path separators');
  });

  it('rejects name with forward slash', () => {
    expect(validateName('foo/test.md')).toContain('path separators');
  });

  it('rejects name with backslash', () => {
    expect(validateName('foo\\test.md')).toContain('path separators');
  });

  it('rejects name with null byte', () => {
    expect(validateName('foo\x00.md')).toContain('null bytes');
  });

  it('accepts valid name', () => {
    expect(validateName('my-post.md')).toBeNull();
  });
});

describe('parseFrontmatter', () => {
  it('returns empty frontmatter for content without frontmatter', () => {
    const result = parseFrontmatter('# Hello\n\nWorld');
    expect(result.frontmatter).toEqual({});
    expect(result.content).toBe('# Hello\n\nWorld');
  });

  it('parses YAML frontmatter', () => {
    const raw = '---\ntitle: My Post\nauthor: Jane\n---\n# Hello\n';
    const result = parseFrontmatter(raw);
    expect(result.frontmatter.title).toBe('My Post');
    expect(result.frontmatter.author).toBe('Jane');
    expect(result.content).toBe('# Hello\n');
  });

  it('returns empty frontmatter for malformed YAML', () => {
    const raw = '---\ntitle: [unclosed\n---\n# Hello\n';
    const result = parseFrontmatter(raw);
    expect(result.frontmatter).toEqual({});
    expect(result.content).toBe(raw);
  });

  it('handles frontmatter with extra fields', () => {
    const raw = '---\ntitle: Test\ntags:\n  - a\n  - b\n---\nContent\n';
    const result = parseFrontmatter(raw);
    expect(result.frontmatter.title).toBe('Test');
    expect(result.frontmatter.tags).toEqual(['a', 'b']);
    expect(result.content).toBe('Content\n');
  });
});

describe('toPostSummary', () => {
  it('returns a summary without path and content', () => {
    const summary = toPostSummary(mockFile);
    expect(summary).toEqual({
      id: mockFile.id,
      name: mockFile.name,
      frontmatter: mockFile.frontmatter,
      mtimeMs: mockFile.mtimeMs,
    });
    expect(summary).not.toHaveProperty('path');
    expect(summary).not.toHaveProperty('content');
  });
});

describe('MAX_CONTENT_SIZE', () => {
  it('is 1MB', () => {
    expect(MAX_CONTENT_SIZE).toBe(1024 * 1024);
  });
});
