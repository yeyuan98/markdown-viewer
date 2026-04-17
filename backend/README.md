# Markdown Viewer — Backend

A lightweight backend server built with **Hono** that provides real-time file watching via Socket.IO and a REST API for managing markdown posts.

> **Note: API Documentation is NOT auto-generated.** The OpenAPI spec in `src/openapi.ts` is hand-written and must be kept in sync with the actual API routes in `src/routes/posts.ts`. If you add, remove, or modify an API endpoint, you must also update the corresponding OpenAPI spec entry.

## Quick Start

```bash
npm install
npm run dev
```

On startup, the server prints a **bearer token** to the console:

```
Bearer Token: a1b2c3d4-e5f6-7890-abcd-ef1234567890
Server is running on port 3003
```

This token is required for all `/api/*` requests.

## Tech Stack

- **Hono** — HTTP framework
- **Socket.IO** — real-time file updates to frontend
- **Chokidar** — filesystem watcher for `docs/*.md`
- **@scalar/hono-api-reference** — interactive API documentation UI
- **@hono/node-server** — Node.js HTTP adapter for Hono

## API Documentation

Once the server is running:

| URL | Description |
|-----|-------------|
| `http://localhost:3003/docs` | Interactive API documentation (Scalar UI) with "Try it out" |
| `http://localhost:3003/openapi` | Raw OpenAPI 3.0 JSON spec |

Neither endpoint requires authentication.

## API Endpoints

All `/api/*` endpoints require the `Authorization: Bearer <token>` header.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/posts` | List all posts (metadata only, no content) |
| `GET` | `/api/posts/search?q=keyword` | Search posts by content (case-insensitive) |
| `GET` | `/api/posts/:name` | Get a single post with full content |
| `POST` | `/api/posts` | Create a new post |
| `PUT` | `/api/posts/:name` | Update an existing post's content |
| `DELETE` | `/api/posts/:name` | Delete a post |

### Examples

**List posts:**
```bash
curl -H "Authorization: Bearer <token>" http://localhost:3003/api/posts
```

**Create a post:**
```bash
curl -X POST http://localhost:3003/api/posts \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name": "new-post.md", "content": "# Hello World"}'
```

**Search posts:**
```bash
curl -H "Authorization: Bearer <token>" "http://localhost:3003/api/posts/search?q=hello"
```

**Update a post:**
```bash
curl -X PUT http://localhost:3003/api/posts/existing.md \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"content": "# Updated content"}'
```

**Delete a post:**
```bash
curl -X DELETE -H "Authorization: Bearer <token>" http://localhost:3003/api/posts/old-post.md
```

### Error Responses

All errors return JSON: `{ "error": "description" }`

| Status | Meaning |
|--------|---------|
| 400 | Invalid input (bad name, missing fields) |
| 401 | Missing or invalid bearer token |
| 404 | Post not found |
| 409 | Post already exists (on create) |

### Input Validation

- Post names **must** end with `.md`
- Post names **must not** contain `..`, `/`, or `\` (prevents path traversal)
- Both `name` and `content` are required for creating a post
- `content` is required for updating a post

## Architecture

```
src/
├── index.ts        # Server setup, auth, Socket.IO, route mounting
├── openapi.ts      # Hand-written OpenAPI 3.0 spec
├── watcher.ts      # Chokidar file watcher + Socket.IO events
└── routes/
    └── posts.ts    # REST API routes (CRUD + search)
```

### How It Works

1. **File watching**: Chokidar watches `../docs/*.md` and maintains an in-memory `Map<string, MarkdownFile>` of all posts. Changes are pushed to the frontend via Socket.IO.

2. **API reads** go against the in-memory map (fast, consistent with watcher state).

3. **API writes** (POST, PUT, DELETE) write to disk. Chokidar detects file changes and updates the in-memory map. The routes also update the map directly for immediate response consistency.

4. **Auth** uses Hono's built-in `bearerAuth` middleware with a randomly generated UUID token. The token is printed once on startup and does not expire.

5. **YAML frontmatter** is parsed from markdown files using `js-yaml`. Posts with `---` delimiters at the top will have their metadata extracted into the `frontmatter` field.
