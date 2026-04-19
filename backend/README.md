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
| `dotenv` | Environment variable loading -- reads `.env` from project root |
| `consola` | Logging -- configurable log levels with tagged sub-loggers |
| `js-yaml` | YAML parser -- extracts frontmatter from markdown files using `JSON_SCHEMA` (safe, no arbitrary object instantiation) |
| `@scalar/hono-api-reference` | API docs UI -- serves an interactive OpenAPI explorer at `/docs` |
| `tsx` (dev) | TypeScript executor -- runs `src/index.ts` directly with watch mode |
| `vitest` (dev) | Test runner |
| `typescript` (dev) | Type checker |

## REST API

All `/api/*` endpoints require `Authorization: Bearer <token>`. The token is auto-generated on startup (printed to console) or set via `API_AUTH_TOKEN` in `.env`.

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
    config.ts       Configuration -- loads .env via dotenv, exports typed config object
    log.ts          Logging -- consola instances with tagged sub-loggers (watcher, socket)
    types.ts        Shared interfaces: MarkdownFile, Frontmatter, PostMeta; toPostSummary() helper
    markdown.ts     Shared utilities: parseFrontmatter(), validateName(), buildFileEntry(), MAX_CONTENT_SIZE
```

### Data flow

1. **Chokidar** watches `docs/*.md`. On `add`/`change`/`unlink`, it reads the file, parses frontmatter, updates the in-memory `Map<string, MarkdownFile>`, and emits a Socket.IO event.

2. **REST routes** (`routes/posts.ts`) share the same in-memory map and name index via the `FileStore` interface returned by `startWatcher()`. Reads hit the map directly. Writes go to disk, then update the map immediately (Chokidar will also fire, but the watcher deduplicates by checking `isReady` for `add` events).

3. **Frontend** receives all data through Socket.IO events. It never calls the REST API.

### Auth design

Two independent channels with separate auth:

- **REST API**: `bearerAuth` middleware on `/api/*`. Token via `API_AUTH_TOKEN` in `.env` or auto-generated UUID.
- **Socket.IO**: Optional `io.use()` middleware, enabled only when `SOCKET_AUTH_TOKEN` is set. Disabled by default in dev mode (forced empty even if `.env` specifies a value). In deploy mode, the Makefile generates an ephemeral token and passes it to both backend and frontend via env vars.

### REST API consumers

- **Frontend**: receives data via Socket.IO, never calls REST API directly
- **CLI tool** (`cli/`): wraps all REST endpoints for scripting and agent use
- **Agent skill** (`cli/skills/`): OpenCode skill that enables LLM agents to manage posts via the CLI

## File Watching

The backend uses [chokidar](https://github.com/paulmillr/chokidar) to monitor the `docs/` directory for `.md` file changes.

### Default mode (inotify / fsevents)

By default (`WATCH_POLLING=false`), chokidar uses the OS-native filesystem event API:
- **Linux**: `fs.watch` backed by `inotify` -- near-instant detection, zero CPU overhead
- **macOS**: `fsevents` (if available) or `fs.watch` -- near-instant detection

**Known limitations of inotify** -- in these environments, filesystem events may be silently dropped, causing the frontend to not update when files are changed outside the REST API:

| Environment | Issue | Workaround |
|-------------|-------|------------|
| Docker containers | `inotify` watches may not propagate from host to container without `--privileged` or proper volume driver | Use `WATCH_POLLING=true` |
| NFS / CIFS / FUSE mounts | These network filesystems do not support `inotify` events | Use `WATCH_POLLING=true` |
| WSL2 | Certain WSL2 kernel configurations or VM-backed filesystems may not deliver events reliably | Use `WATCH_POLLING=true` |
| VM shared folders | VirtualBox, VMware, Parallels shared folders typically don't support `inotify` | Use `WATCH_POLLING=true` |
| Exceeded watch limits | Linux has a system-wide limit (`fs.inotify.max_user_watches`, default 8192). Check with `cat /proc/sys/fs/inotify/max_user_watches` | Increase limit or use `WATCH_POLLING=true` |

### Polling mode

Set `WATCH_POLLING=true` in `.env` to use `fs.watchFile` (stat-based polling) instead of `inotify`. This works reliably on all filesystem types and environments.

**Trade-offs:**
- Detection latency: ~1 second (configurable via `WATCH_POLLING_INTERVAL`)
- CPU overhead: one `stat` call per file per interval (negligible for typical markdown directories with < 100 files)

### Diagnostics

Set `LOG_LEVEL=4` (debug) in `.env` to see chokidar event details in the server console:

```
[watcher] ready, watching /path/to/docs (4 files, polling=false)
[watcher] emitting file:added new-post.md
[watcher] emitting file:changed existing-post.md
[watcher] emitting file:removed deleted-post.md
```

If events are not appearing when you manipulate files in `docs/`, the issue is environmental (see inotify limitations above). Switch to `WATCH_POLLING=true` to confirm.

## Configuration

All configuration is read from the `.env` file at the project root. The backend loads it via [dotenv](https://github.com/motdotla/dotenv).

| Variable | Default | Description |
|---------|---------|-------------|
| `PORT_BACKEND` | `3003` | HTTP port |
| `PORT_FRONTEND` | `5173` | Frontend dev server port (used to derive `CORS_ORIGIN` default) |
| `CORS_ORIGIN` | `http://localhost:${PORT_FRONTEND}` | CORS allowed origin |
| `WATCH_DIR` | `../docs` | Directory to watch (relative to `backend/`) |
| `API_AUTH_TOKEN` | (auto-generated UUID) | REST API bearer token |
| `SOCKET_AUTH_TOKEN` | (none) | Socket.IO auth token (forced empty in dev mode) |
| `WATCH_POLLING` | `false` | Use polling instead of inotify |
| `WATCH_POLLING_INTERVAL` | `1000` | Polling interval in ms |
| `LOG_LEVEL` | (auto-detected) | Logging level: 0-5 (see consola docs) |
| `NODE_ENV` | (none) | Set to `production` to suppress token logging |
