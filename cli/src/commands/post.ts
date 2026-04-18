import { Command } from "commander";
import fs from "node:fs";
import { ApiClient } from "../lib/api.js";
import {
  formatPostList,
  formatPost,
  formatSuccess,
} from "../lib/format.js";

function readContent(filePath?: string): string | undefined {
  if (filePath) {
    try {
      return fs.readFileSync(filePath, "utf-8");
    } catch {
      throw new Error(`File not found: ${filePath}`);
    }
  }
  if (!process.stdin.isTTY) {
    return fs.readFileSync(0, "utf-8");
  }
  return undefined;
}

export function createPostCommand(
  getClient: () => ApiClient,
  jsonMode: () => boolean
): Command {
  const post = new Command("post").description("Manage markdown posts");

  post
    .command("list")
    .description("List all posts")
    .action(async () => {
      const { posts } = await getClient().listPosts();
      console.log(formatPostList(posts, jsonMode()));
    });

  post
    .command("get <name>")
    .description("Get a post by name")
    .action(async (name: string) => {
      const { post: p } = await getClient().getPost(name);
      console.log(formatPost(p, jsonMode()));
    });

  post
    .command("create <name>")
    .description("Create a new post")
    .option("-c, --content <text>", "Post content")
    .option("-f, --file <path>", "Read content from file")
    .action(async (name: string, opts: { content?: string; file?: string }) => {
      const content = opts.content ?? readContent(opts.file);
      if (content === undefined) {
        throw new Error(
          "Content is required. Use -c <text>, -f <file>, or pipe via stdin."
        );
      }
      const { post: p } = await getClient().createPost(name, content);
      console.log(formatSuccess(`Created post: ${p.name}`, jsonMode()));
    });

  post
    .command("update <name>")
    .description("Update an existing post")
    .option("-c, --content <text>", "New content")
    .option("-f, --file <path>", "Read content from file")
    .action(async (name: string, opts: { content?: string; file?: string }) => {
      const content = opts.content ?? readContent(opts.file);
      if (content === undefined) {
        throw new Error(
          "Content is required. Use -c <text>, -f <file>, or pipe via stdin."
        );
      }
      const { post: p } = await getClient().updatePost(name, content);
      console.log(formatSuccess(`Updated post: ${p.name}`, jsonMode()));
    });

  post
    .command("delete <name>")
    .description("Delete a post")
    .action(async (name: string) => {
      await getClient().deletePost(name);
      console.log(formatSuccess(`Deleted post: ${name}`, jsonMode()));
    });

  post
    .command("search <query>")
    .description("Search posts by content")
    .action(async (query: string) => {
      const { results } = await getClient().searchPosts(query);
      console.log(formatPostList(results, jsonMode()));
    });

  return post;
}
