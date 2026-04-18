export interface Frontmatter {
  title?: string;
  author?: string;
  [key: string]: unknown;
}

export interface MarkdownFile {
  id: string;
  name: string;
  path: string;
  content: string;
  mtimeMs: number;
  frontmatter: Frontmatter;
}

export interface PostMeta {
  id: string;
  name: string;
  frontmatter: Frontmatter;
  mtimeMs: number;
}

export function toPostSummary(file: MarkdownFile): PostMeta {
  return {
    id: file.id,
    name: file.name,
    frontmatter: file.frontmatter,
    mtimeMs: file.mtimeMs,
  };
}
