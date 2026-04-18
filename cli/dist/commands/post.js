import { Command } from "commander";
import fs from "node:fs";
import { formatPostList, formatPost, formatSuccess, } from "../lib/format.js";
function readContent(filePath) {
    try {
        return fs.readFileSync(filePath, "utf-8");
    }
    catch {
        throw new Error(`File not found: ${filePath}`);
    }
}
export function createPostCommand(getClient, jsonMode) {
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
        .action(async (name) => {
        const { post: p } = await getClient().getPost(name);
        console.log(formatPost(p, jsonMode()));
    });
    post
        .command("create <name>")
        .description("Create a new post")
        .option("-c, --content <text>", "Post content (inline)")
        .option("-f, --file <path>", "Read content from file")
        .action(async (name, opts) => {
        const content = opts.content ?? (opts.file ? readContent(opts.file) : undefined);
        if (content === undefined) {
            throw new Error("Content is required. Provide -c <text> or -f <path>.");
        }
        const { post: p } = await getClient().createPost(name, content);
        console.log(formatSuccess(`Created post: ${p.name}`, jsonMode()));
    });
    post
        .command("update <name>")
        .description("Update an existing post")
        .option("-c, --content <text>", "New content (inline)")
        .option("-f, --file <path>", "Read content from file")
        .action(async (name, opts) => {
        const content = opts.content ?? (opts.file ? readContent(opts.file) : undefined);
        if (content === undefined) {
            throw new Error("Content is required. Provide -c <text> or -f <path>.");
        }
        const { post: p } = await getClient().updatePost(name, content);
        console.log(formatSuccess(`Updated post: ${p.name}`, jsonMode()));
    });
    post
        .command("delete <name>")
        .description("Delete a post")
        .action(async (name) => {
        await getClient().deletePost(name);
        console.log(formatSuccess(`Deleted post: ${name}`, jsonMode()));
    });
    post
        .command("search <query>")
        .description("Search posts by content")
        .action(async (query) => {
        const { results } = await getClient().searchPosts(query);
        console.log(formatPostList(results, jsonMode()));
    });
    return post;
}
