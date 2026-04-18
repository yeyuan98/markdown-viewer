export class ApiClient {
    baseUrl;
    token;
    constructor(baseUrl, token) {
        this.baseUrl = baseUrl.replace(/\/+$/, "");
        this.token = token;
    }
    headers(hasBody) {
        const h = {
            Authorization: `Bearer ${this.token}`,
        };
        if (hasBody) {
            h["Content-Type"] = "application/json";
        }
        return h;
    }
    async request(path, options = {}) {
        const url = `${this.baseUrl}${path}`;
        const hasBody = !!options.body;
        const res = await fetch(url, {
            ...options,
            headers: { ...this.headers(hasBody), ...options.headers },
        });
        let body;
        try {
            body = await res.json();
        }
        catch {
            throw new Error(`Failed to parse response from server (HTTP ${res.status})`);
        }
        if (!res.ok) {
            const msg = body && typeof body === "object" && "error" in body
                ? body.error
                : `HTTP ${res.status}`;
            throw new Error(msg);
        }
        return body;
    }
    async listPosts() {
        return this.request("/api/posts");
    }
    async getPost(name) {
        return this.request(`/api/posts/${encodeURIComponent(name)}`);
    }
    async createPost(name, content) {
        return this.request("/api/posts", {
            method: "POST",
            body: JSON.stringify({ name, content }),
        });
    }
    async updatePost(name, content) {
        return this.request(`/api/posts/${encodeURIComponent(name)}`, {
            method: "PUT",
            body: JSON.stringify({ content }),
        });
    }
    async deletePost(name) {
        return this.request(`/api/posts/${encodeURIComponent(name)}`, {
            method: "DELETE",
        });
    }
    async searchPosts(query) {
        return this.request(`/api/posts/search?q=${encodeURIComponent(query)}`);
    }
}
