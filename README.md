# Markdown Viewer

A real-time markdown document viewer with a Hono backend and Vue 3 frontend. Watches a directory for `.md` files, parses YAML frontmatter, and renders content in a web UI with live updates via Socket.IO.

## Prerequisites

- [Node.js](https://nodejs.org/) >= 18

## Quick Start

```bash
make install
make dev
```

Backend starts on port 3003, frontend on port 5173. Add, edit, or remove `.md` files in the `docs/` directory -- changes appear in the browser in real time.

Run `make stop` to shut down both services.

## Deployment

```bash
make deploy
```

Generates an ephemeral socket auth token and starts both services with Socket.IO authentication enabled. Use `make stop` to shut down.

## Backend API

The REST API is served at `http://localhost:3003`. All `/api/*` endpoints require a bearer token, which is printed to the backend console on startup (or set via `AUTH_TOKEN` env var).

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/posts` | List all posts (metadata, no content) |
| `GET` | `/api/posts/search?q=keyword` | Search posts by content |
| `GET` | `/api/posts/:name` | Get a single post with full content |
| `POST` | `/api/posts` | Create a new post |
| `PUT` | `/api/posts/:name` | Update an existing post |
| `DELETE` | `/api/posts/:name` | Delete a post |

Interactive API documentation is available at `http://localhost:3003/docs` (Scalar UI).

**Example:**
```bash
TOKEN=$(curl -s http://localhost:3003/api/posts -H "Authorization: Bearer <token>")
curl -X POST http://localhost:3003/api/posts \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name": "example.md", "content": "# Example\n\nHello world."}'
```

## Technology Stack

**Backend:**
- [Hono](https://hono.dev/) -- HTTP framework
- [Socket.IO](https://socket.io/) -- WebSocket real-time communication
- [Chokidar](https://github.com/paulmillr/chokidar) -- filesystem watcher
- [js-yaml](https://github.com/nodeca/js-yaml) -- YAML frontmatter parser
- [@scalar/hono-api-reference](https://github.com/scalar/scalar) -- API documentation UI
- [Vitest](https://vitest.dev/) -- test runner

**Frontend:**
- [Vue 3](https://vuejs.org/) -- UI framework (Composition API)
- [Pinia](https://pinia.vuejs.org/) -- state management
- [Socket.IO Client](https://socket.io/) -- WebSocket client
- [markdown-it](https://github.com/markdown-it/markdown-it) -- markdown renderer
- [DOMPurify](https://github.com/cure53/DOMPurify) -- HTML sanitizer
- [Vite](https://vitejs.dev/) -- build tool

## Configuration

All config is via environment variables (with sensible defaults):

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3003` | Backend HTTP port |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed CORS origin |
| `WATCH_DIR` | `../docs` | Directory to watch for `.md` files |
| `AUTH_TOKEN` | (auto-generated UUID) | Bearer token for REST API |
| `SOCKET_AUTH_TOKEN` | (none) | Token for Socket.IO auth (deploy mode) |

Frontend env vars (Vite convention, prefixed with `VITE_`):

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://localhost:3003` | Backend URL |
| `VITE_SOCKET_TOKEN` | (none) | Socket.IO auth token (deploy mode) |

## License

MIT
