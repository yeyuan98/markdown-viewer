import type { MarkdownFile, PostMeta } from "../types.js";
export interface ApiError {
    error: string;
}
export declare class ApiClient {
    private baseUrl;
    private token;
    constructor(baseUrl: string, token: string);
    private headers;
    private request;
    listPosts(): Promise<{
        posts: PostMeta[];
    }>;
    getPost(name: string): Promise<{
        post: MarkdownFile;
    }>;
    createPost(name: string, content: string): Promise<{
        post: MarkdownFile;
    }>;
    updatePost(name: string, content: string): Promise<{
        post: MarkdownFile;
    }>;
    deletePost(name: string): Promise<{
        success: boolean;
    }>;
    searchPosts(query: string): Promise<{
        results: PostMeta[];
    }>;
}
