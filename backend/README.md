# Markdown Viewer -- Backend

A Hono-based HTTP server providing a REST API for markdown post management and real-time file synchronization via Socket.IO.

## Running

The backend is typically started via the root Makefile:

```bash
make dev      # dev mode (no socket auth)
make deploy   # deploy mode (socket auth enabled)
```

Or directly:

```bash
cd backend
npm install
npm run dev
```

## Testing

```bash
npm test        # single run
npm run test:watch  # watch mode
```

34 tests covering validation, frontmatter parsing, and all CRUD route handlers.

## Dependencies

| Package | Purpose |
|---------|---------|
| `hono` | HTTP framework -- routes, middleware, request/response handling |
| `@hono/node-server` | Node.js adapter -- bridges Hono's Web Standard `Request`/`Response` to Node's `http.Server` via `getRequestListener(app.fetch)` |
| `hono/bearer-auth` | Middleware -- validates `Authorization: Bearer <token>` header on `/api/*` routes |
| `hono/cors` | Middleware -- sets `Access-Control-Allow-Origin` response header |
| `socket.io` | WebSocket server -- real-time push of file changes to the frontend |
| `chokidar` | Filesystem watcher -- monitors `docs/*.md` for add/change/unlink events |
| `js-yaml` | YAML parser -- extracts frontmatter from markdown files using `JSON_SCHEMA` (safe, no arbitrary object instantiation) |
| `@scalar/hono-api-reference` | API docs UI -- serves an interactive OpenAPI explorer at `/docs` |
| `tsx` (dev) | TypeScript executor -- runs `src/index.ts` directly with watch mode |
| `vitest` (dev) | Test runner |
| `typescript` (dev) | Type checker |

## REST API

All `/api/*` endpoints require `Authorization: Bearer <token>`. The token is auto-generated on startup (printed to console) or set via `AUTH_TOKEN` env var.

### `GET /api/posts`

Returns metadata for all posts. Excludes `path` and `content` fields.

```json
{
  "posts": [
    {
      "id": "/abs/path/to/post.md",
      "name": "post.md",
      "frontmatter": { "title": "My Post", "author": "Jane" },
      "mtimeMs": 1700000000000
    }
  ]
}
```

### `GET /api/posts/search?q=keyword`

Case-insensitive substring search across post contents. Returns same shape as list.

### `GET /api/posts/:name`

Returns full post including `path`, `content`, and `frontmatter`. Looked up by filename via O(1) name index.

### `POST /api/posts`

Creates a new markdown file. Request body:

```json
{ "name": "new-post.md", "content": "# Title\n\nBody content." }
```

Validation rules:
- `name` is required, must end with `.md`, must not contain `..`, `/`, `\`, or null bytes
- `content` is required, max 1MB
- Returns 409 if a post with that name already exists

### `PUT /api/posts/:name`

Replaces the content of an existing post. Request body:

```json
{ "content": "# Updated\n\nNew content." }
```

### `DELETE /api/posts/:name`

Deletes the markdown file from disk. Returns `{ "success": true }`.

### Error responses

All errors return `{ "error": "description" }` with appropriate HTTP status:

| Status | Meaning |
|--------|---------|
| 400 | Invalid input |
| 401 | Missing or invalid bearer token |
| 404 | Post not found |
| 409 | Post already exists |

### OpenAPI

- Raw spec: `GET /openapi` (JSON)
- Interactive UI: `GET /docs` (Scalar, no auth required)

## Socket.IO Events

The backend emits these events to connected clients:

| Event | Payload | When |
|-------|---------|------|
| `app:info` | `{ commitHash: string }` | On client connection |
| `files:initial` | `MarkdownFile[]` | On client connection and on watcher ready |
| `file:added` | `MarkdownFile` | When chokidar detects a new `.md` file |
| `file:changed` | `MarkdownFile` | When chokidar detects a file modification |
| `file:removed` | `{ id: string }` | When chokidar detects a file deletion |

`MarkdownFile` shape: `{ id, name, path, content, mtimeMs, frontmatter }`.

In deploy mode, clients must pass `{ auth: { token } }` during the Socket.IO handshake. In dev mode, no auth is required.

## Architecture

```
backend/src/
  index.ts          Entry point -- Hono app, CORS, bearer auth, Socket.IO setup, route mounting
  watcher.ts        Chokidar watcher -- maintains in-memory file map + name index, emits Socket.IO events
  openapi.ts        Hand-written OpenAPI 3.0 spec (must be kept in sync with routes)
  routes/
    posts.ts        REST CRUD routes -- factory function accepting a FileStore and watchDir
  lib/
    config.ts       Env-based configuration (PORT, CORS_ORIGIN, WATCH_DIR, AUTH_TOKEN, SOCKET_AUTH_TOKEN)
    types.ts        Shared interfaces: MarkdownFile, Frontmatter, PostMeta; toPostSummary() helper
    markdown.ts     Shared utilities: parseFrontmatter(), validateName(), buildFileEntry(), MAX_CONTENT_SIZE
```

### Data flow

1. **Chokidar** watches `docs/*.md`. On `add`/`change`/`unlink`, it reads the file, parses frontmatter, updates the in-memory `Map<string, MarkdownFile>`, and emits a Socket.IO event.

2. **REST routes** (`routes/posts.ts`) share the same in-memory map and name index via the `FileStore` interface returned by `startWatcher()`. Reads hit the map directly. Writes go to disk, then update the map immediately (Chokidar will also fire, but the watcher deduplicates by checking `isReady` for `add` events).

3. **Frontend** receives all data through Socket.IO events. It never calls the REST API.

### Auth design

Two independent channels with separate auth:

- **REST API**: `bearerAuth` middleware on `/api/*`. Token via `AUTH_TOKEN` env var or auto-generated UUID.
- **Socket.IO**: Optional `io.use()` middleware, enabled only when `SOCKET_AUTH_TOKEN` is set. Disabled by default in dev mode. In deploy mode, the Makefile generates an ephemeral token and passes it to both backend and frontend via env vars.

## Configuration

| Env Var | Default | Description |
|---------|---------|-------------|
| `PORT` | `3003` | HTTP port |
| `CORS_ORIGIN` | `http://localhost:5173` | CORS allowed origin |
| `WATCH_DIR` | `../docs` | Directory to watch |
| `AUTH_TOKEN` | (auto-generated) | REST API bearer token |
| `SOCKET_AUTH_TOKEN` | (none) | Socket.IO auth token (enables `io.use()` when set) |
| `NODE_ENV` | (none) | Set to `production` to suppress token logging |
