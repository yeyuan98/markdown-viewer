# Markdown Viewer -- Frontend

A Vue 3 single-page application that displays markdown documents with real-time updates. All data is received via Socket.IO -- the frontend never calls the REST API directly.

## Running

```bash
make dev      # starts frontend on port 5173
make deploy   # starts with socket auth token
```

Or directly:

```bash
cd frontend
npm install
npm run dev
```

Production build:

```bash
npm run build    # outputs to dist/
npm run preview  # preview the built app
```

## Dependencies

| Package | Purpose |
|---------|---------|
| `vue` | UI framework -- Composition API with `<script setup>` |
| `pinia` | State management -- `defineStore` with composition API syntax |
| `socket.io-client` | WebSocket client -- receives file data and change notifications |
| `markdown-it` | Markdown to HTML renderer |
| `dompurify` | HTML sanitizer -- sanitizes markdown-it output before rendering via `v-html` |
| `vite` | Build tool and dev server |
| `@vitejs/plugin-vue` | Vite plugin for SFC compilation |
| `vue-tsc` | Vue-aware TypeScript type checker |
| `typescript` | Type checker |

## Source Structure

```
frontend/src/
  main.ts            App entry point -- creates Vue app, installs Pinia, mounts to #app
  App.vue            Root component -- sidebar (file list) + main content (rendered markdown)
  socket.ts          Socket.IO client -- connects to backend, optional auth via VITE_SOCKET_TOKEN
  stores/
    documents.ts     Pinia store -- manages file list, selection, sorting via Socket.IO events
  style.css          Global styles
```

## Pinia Store (`stores/documents.ts`)

The `useDocumentsStore` store is the single source of truth for the frontend state. It uses Socket.IO event listeners (registered in `init()`) to stay in sync with the backend:

| Event Listener | State Change |
|---------------|-------------|
| `app:info` | Sets `appCommitHash` (displayed in the UI header) |
| `files:initial` | Replaces `files` array, selects first file |
| `file:added` | Appends to `files` if not already present |
| `file:changed` | Updates existing entry in `files` |
| `file:removed` | Filters out removed file, auto-selects next |

**Computed properties:**
- `sortedFiles` -- `files` sorted by name or modification date
- `selectedFile` -- the currently selected `MarkdownFile` (or `null`)

**Actions:**
- `init()` -- registers all Socket.IO event listeners
- `selectFile(id)` -- sets the selected file by ID
- `setSortBy(sortBy)` -- switches between `'name'` and `'date'` sorting

## Socket.IO Client (`socket.ts`)

Exports a singleton `socket` instance. Behavior depends on environment:

- **Dev mode** (`VITE_SOCKET_TOKEN` not set): connects without auth via `io(URL)`
- **Deploy mode** (`VITE_SOCKET_TOKEN` set): connects with `io(URL, { auth: { token } })`

## App Component (`App.vue`)

Single-file component with two sections:

- **Sidebar** (`<aside>`): lists files from `store.sortedFiles`, radio buttons for sort order, collapsible via toggle button. Persisted to `localStorage`.
- **Main content** (`<main>`): renders the selected file's markdown using `markdown-it`, sanitized with `DOMPurify`, injected via `v-html`.

## Configuration

The frontend reads environment variables from the `.env` file at the project root (via Vite's `envDir` setting). Only variables prefixed with `VITE_` are exposed to the browser.

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://localhost:${PORT_BACKEND}` | Backend URL |
| `VITE_SOCKET_TOKEN` | `${SOCKET_AUTH_TOKEN}` | Socket.IO auth token (set automatically in deploy mode) |
| `PORT_FRONTEND` | `5173` | Dev server port (only used by Vite, not exposed to browser) |

See the project root `README.md` for the full list of `.env` variables.
