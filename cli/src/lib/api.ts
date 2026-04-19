import type { MarkdownFile, PostMeta } from "../types.js";

export interface ApiError {
  error: string;
}

export class ApiClient {
  private baseUrl: string;
  private token: string;

  constructor(baseUrl: string, token: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.token = token;
  }

  private headers(hasBody: boolean): Record<string, string> {
    const h: Record<string, string> = {
      Authorization: `Bearer ${this.token}`,
    };
    if (hasBody) {
      h["Content-Type"] = "application/json";
    }
    return h;
  }

  private async request<T>(
    path: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const hasBody = !!options.body;
    const res = await fetch(url, {
      ...options,
      headers: { ...this.headers(hasBody), ...options.headers },
    });

    let body: unknown;
    try {
      body = await res.json();
    } catch {
      throw new Error(`Failed to parse response from server (HTTP ${res.status})`);
    }

    if (!res.ok) {
      const msg =
        body && typeof body === "object" && "error" in body
          ? (body as ApiError).error
          : `HTTP ${res.status}`;
      throw new Error(msg);
    }

    return body as T;
  }

  async listPosts(): Promise<{ posts: PostMeta[] }> {
    return this.request("/api/posts");
  }

  async getPost(name: string): Promise<{ post: MarkdownFile }> {
    return this.request(`/api/posts/${encodeURIComponent(name)}`);
  }

  async createPost(
    name: string,
    content: string
  ): Promise<{ post: MarkdownFile }> {
    return this.request("/api/posts", {
      method: "POST",
      body: JSON.stringify({ name, content }),
    });
  }

  async updatePost(
    name: string,
    content: string
  ): Promise<{ post: MarkdownFile }> {
    return this.request(`/api/posts/${encodeURIComponent(name)}`, {
      method: "PUT",
      body: JSON.stringify({ content }),
    });
  }

  async deletePost(name: string): Promise<{ success: boolean }> {
    return this.request(`/api/posts/${encodeURIComponent(name)}`, {
      method: "DELETE",
    });
  }

  async searchPosts(query: string): Promise<{ results: PostMeta[] }> {
    return this.request(
      `/api/posts/search?q=${encodeURIComponent(query)}`
    );
  }
}
