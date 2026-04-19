# Markdown Viewer

A real-time markdown document viewer with a Hono backend and Vue 3 frontend. Watches a directory for `.md` files, parses YAML frontmatter, and renders content in a web UI with live updates via Socket.IO.

## Prerequisites

- [Node.js](https://nodejs.org/) >= 18

## Quick Start

```bash
make install
make dev
```

Backend starts on the port configured in `.env` (default 3003), frontend on its port (default 5173). Logs are written to `logs/backend.log` and `logs/frontend.log`. Add, edit, or remove `.md` files in the `docs/` directory -- changes appear in the browser in real time.

Run `make stop` to shut down both services.

## Configuration

All configuration is managed via the `.env` file at the project root. Both backend and frontend read from this file.

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT_BACKEND` | `3003` | Backend HTTP port |
| `PORT_FRONTEND` | `5173` | Frontend dev server port |
| `CORS_ORIGIN` | `http://localhost:${PORT_FRONTEND}` | Allowed CORS origin |
| `WATCH_DIR` | `docs` | Directory to watch for `.md` files (relative to project root) |
| `API_AUTH_TOKEN` | (auto-generated UUID) | Bearer token for REST API |
| `SOCKET_AUTH_TOKEN` | (none) | Token for Socket.IO auth (ignored in dev mode) |
| `WATCH_POLLING` | `false` | Use polling instead of inotify for file watching |
| `WATCH_POLLING_INTERVAL` | `1000` | Polling interval in ms (only when `WATCH_POLLING=true`) |
| `LOG_LEVEL` | (auto-detected) | Logging level: 0=silent, 1=error, 2=log, 3=info, 4=debug, 5=trace |
| `VITE_API_URL` | `http://localhost:${PORT_BACKEND}` | Backend URL (exposed to browser) |
| `VITE_SOCKET_TOKEN` | `${SOCKET_AUTH_TOKEN}` | Socket.IO auth token (exposed to browser) |

**Dev mode behavior**: when running via `make dev`, `SOCKET_AUTH_TOKEN` is always forced empty regardless of `.env`, to ensure open access during development. A warning is logged if `.env` specifies a non-empty value.

## Deployment

```bash
make deploy
```

Generates an ephemeral socket auth token and starts both services with Socket.IO authentication enabled. Use `make stop` to shut down.

## Backend API

The REST API is served at `http://localhost:3003`. All `/api/*` endpoints require a bearer token, which is printed to the backend console on startup (or set via `API_AUTH_TOKEN` in `.env`).

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/posts` | List all posts (metadata, no content) |
| `GET` | `/api/posts/search?q=keyword` | Search posts by content |
| `GET` | `/api/posts/:name` | Get a single post with full content |
| `POST` | `/api/posts` | Create a new post |
| `PUT` | `/api/posts/:name` | Update an existing post |
| `DELETE` | `/api/posts/:name` | Delete a post |

Interactive API documentation is available at `http://localhost:3003/docs` (Scalar UI).

## CLI Tool & Agent Skill

A CLI tool for post management is in `cli/`. After `make install` + `make dev`, starting [OpenCode](https://opencode.ai) in the project root automatically discovers the agent skill, enabling LLM agents to manage posts via the CLI.

```bash
node cli/dist/index.js --token <token> post --help
```

See `cli/README.md` for CLI documentation. The agent skill is defined in `cli/skills/markdown-viewer-post-management/SKILL.md`.

## Technology Stack

**Backend:**
- [Hono](https://hono.dev/) -- HTTP framework
- [Socket.IO](https://socket.io/) -- WebSocket real-time communication
- [Chokidar](https://github.com/paulmillr/chokidar) -- filesystem watcher
- [dotenv](https://github.com/motdotla/dotenv) -- environment variable loading
- [consola](https://github.com/unjs/consola) -- logging with configurable levels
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

**CLI:**
- [Commander.js](https://github.com/tj/commander.js) -- command-line argument parser

## License

MIT
