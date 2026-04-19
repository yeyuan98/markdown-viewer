import type { PostMeta, MarkdownFile } from "../types.js";

function formatTimestamp(ms: number): string {
  return new Date(ms).toLocaleString();
}

function padRight(s: string, len: number): string {
  return s.length >= len ? s.slice(0, len) : s + " ".repeat(len - s.length);
}

export function formatPostList(posts: PostMeta[], jsonMode: boolean): string {
  if (jsonMode || !process.stdout.isTTY) {
    return JSON.stringify(posts, null, 2);
  }

  if (posts.length === 0) {
    return "No posts found.";
  }

  const lines: string[] = [];
  lines.push(
    padRight("NAME", 40) + padRight("TITLE", 30) + "MODIFIED"
  );
  lines.push("-".repeat(40 + 30 + 25));

  for (const p of posts) {
    const title = (p.frontmatter.title as string) || "(untitled)";
    lines.push(
      padRight(p.name, 40) +
        padRight(title, 30) +
        formatTimestamp(p.mtimeMs)
    );
  }

  return lines.join("\n");
}

export function formatPost(post: MarkdownFile, jsonMode: boolean): string {
  if (jsonMode || !process.stdout.isTTY) {
    return JSON.stringify(post, null, 2);
  }

  const lines: string[] = [];
  lines.push(`--- ${post.name} ---`);
  const title = post.frontmatter.title as string | undefined;
  const author = post.frontmatter.author as string | undefined;
  if (title) lines.push(`Title:   ${title}`);
  if (author) lines.push(`Author:  ${author}`);
  lines.push(`Modified: ${formatTimestamp(post.mtimeMs)}`);
  lines.push("---");
  lines.push("");
  lines.push(post.content);
  return lines.join("\n");
}

export function formatSuccess(message: string, jsonMode: boolean): string {
  if (jsonMode || !process.stdout.isTTY) {
    return JSON.stringify({ success: true, message });
  }
  return message;
}
