import type { PostMeta, MarkdownFile } from "../types.js";
export declare function formatPostList(posts: PostMeta[], jsonMode: boolean): string;
export declare function formatPost(post: MarkdownFile, jsonMode: boolean): string;
export declare function formatSuccess(message: string, jsonMode: boolean): string;
