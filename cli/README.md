# Markdown Viewer -- CLI Tool

A Commander.js-based CLI for markdown post management. Provides a bash-friendly interface to the backend REST API, suitable for scripting and LLM agent systems.

**Important:** This CLI depends on the backend REST API (`/api/posts`). If the backend API changes (endpoints, request/response shapes, auth), the CLI must be updated accordingly. The CLI types in `src/types.ts` mirror the backend types in `backend/src/lib/types.ts`.

## Running

The CLI is built automatically by `make install` at the project root. To invoke:

```bash
node cli/dist/index.js --token <token> post --help
```

Or directly from the `cli/` directory:

```bash
cd cli
npm install && npm run build
node dist/index.js --token <token> post --help
```

For development (no build step):

```bash
cd cli
npx tsx src/index.ts --token <token> post list
```

## Commands

```
md post list                          List all posts
md post get <name>                    Get full post content
md post create <name> [-c TXT|-f FILE]  Create a new post
md post update <name> [-c TXT|-f FILE]  Update an existing post
md post delete <name>                 Delete a post
md post search <query>                Search posts by content
```

Run `node dist/index.js --help` for the full option list (including `--server <url>` to point at a non-default backend).

## Authentication

The CLI requires a bearer token, resolved in order of precedence:

1. `--token <token>` CLI flag
2. `API_AUTH_TOKEN` environment variable

If neither is set, an error is printed.

## Content Input

For `create` and `update`, content can be provided two ways:

| Source | Flag | Example |
|--------|------|---------|
| Inline text | `-c "..."` | `md post create hello.md -c "# Hello"` |
| File | `-f <path>` | `md post create hello.md -f ./hello.md` |

Precedence: `-c` > `-f`. If neither is provided, an error is printed.

## Output Format

By default, the CLI outputs a human-readable table (when connected to a terminal). Pass `--json` for machine-readable JSON output (also used automatically when piped).

## Dependencies

| Package | Purpose |
|---------|---------|
| `commander` | CLI framework -- subcommands, options, arguments, help generation |
| `typescript` (dev) | Type checker |
| `tsx` (dev) | TypeScript executor for development |
| `@types/node` (dev) | Node.js type definitions |

## Source Structure

```
cli/src/
  index.ts              Entry point -- program setup, global options, error handling
  commands/
    post.ts             Post subcommands -- list, get, create, update, delete, search
  lib/
    api.ts              HTTP client -- thin wrapper around native fetch with auth
    format.ts           Output formatting -- human-readable table vs JSON
    types.ts            TypeScript interfaces matching backend API (Frontmatter, MarkdownFile, PostMeta)
  skills/
    markdown-viewer-post-management/
      SKILL.md           OpenCode agent skill definition (installed to .opencode/skills/ by Makefile)
```

## Architecture

### Entry point (`index.ts`)

Creates a Commander `program` with three global options (`--server`, `--token`, `--json`). A `preAction` hook validates that the token is set before any command runs. The `post` subcommand group is attached via `addCommand()` with `copyInheritedSettings()` to propagate `exitOverride()` through the command tree. Errors are caught by a top-level `.catch()` handler that sets `process.exitCode = 1`.

### API client (`lib/api.ts`)

Wraps Node.js native `fetch` with `Authorization: Bearer` header. Sets `Content-Type: application/json` only on requests with a body (POST/PUT). Parses JSON responses with a try/catch for non-JSON server errors. All path parameters are URL-encoded via `encodeURIComponent`.

### Output formatting (`lib/format.ts`)

Detects `process.stdout.isTTY` and the `--json` flag:
- **TTY mode**: aligned column table for lists, structured text for single posts
- **JSON mode** (`--json` or piped): raw `JSON.stringify(data, null, 2)`

### Content reading (`commands/post.ts`)

Synchronous file I/O for content input (`-f` flag). File read errors are caught and re-thrown with a user-friendly message.

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `API_AUTH_TOKEN` | (none) | Bearer token for REST API auth |
