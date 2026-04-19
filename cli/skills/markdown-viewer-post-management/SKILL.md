---
name: markdown-viewer-post-management
description: Manage markdown posts via CLI -- list, get, create, update, delete, and search posts on a markdown-viewer backend
---

# Markdown Viewer Post Management CLI

CLI tool for managing markdown posts on a markdown-viewer backend. All operations require a running backend and a valid bearer token.

**Important:** This CLI depends on the backend REST API. If the backend API changes, the CLI must be updated accordingly.

## Prerequisites

- Node.js >= 20
- markdown-viewer backend running (default: `http://localhost:3003`)

## Authentication

All commands require `--token <token>`. To obtain the token:

1. **Check `.env` file**: Look for `API_AUTH_TOKEN=<value>` in the `.env` file at the project root. If set, use that value.
2. **Check environment variable**: If `API_AUTH_TOKEN` is set in the shell, the CLI picks it up automatically.
3. **Read backend log**: If `API_AUTH_TOKEN` is not set in `.env` or the environment, the backend auto-generates a UUID token on startup. Read `logs/backend.log` at the project root and look for a line containing `Bearer Token:`. (Note: token logging is suppressed when `NODE_ENV=production`.)
4. **Ask the user**: If none of the above work, ask the user to provide the token.

Once obtained, either:
- Export it: `export API_AUTH_TOKEN="<token>"` (then omit `--token` in commands)
- Pass it per-command: `--token <token>`

If the backend is on a non-default host/port, add `--server <url>`.

**Note:** `--server`, `--token`, and `--json` are global options and must be placed before the `post` subcommand.

## CLI Path

Replace `<skill-dir>` with the absolute path to this skill's directory.

```bash
node <skill-dir>/cli/dist/index.js --token $API_AUTH_TOKEN post <subcommand> [args]
```

All examples below use `$API_AUTH_TOKEN` as a placeholder. Replace it with the actual token or rely on the `export` above.

## Commands

### List all posts

```bash
node <skill-dir>/cli/dist/index.js --token $API_AUTH_TOKEN post list
node <skill-dir>/cli/dist/index.js --token $API_AUTH_TOKEN --json post list
```

Returns a table of post names, titles, and modification times. Use `--json` for raw JSON output.

### Get a single post

```bash
node <skill-dir>/cli/dist/index.js --token $API_AUTH_TOKEN post get example.md
node <skill-dir>/cli/dist/index.js --token $API_AUTH_TOKEN --json post get example.md
```

Prints the full post content with frontmatter metadata. Use `--json` for raw JSON output.

### Create a new post

Inline content:

```bash
node <skill-dir>/cli/dist/index.js --token $API_AUTH_TOKEN post create example.md -c "# Example

Hello world."
```

From a file:

```bash
node <skill-dir>/cli/dist/index.js --token $API_AUTH_TOKEN post create example.md -f /path/to/content.md
```

### Update an existing post

Inline content:

```bash
node <skill-dir>/cli/dist/index.js --token $API_AUTH_TOKEN post update example.md -c "# Updated content"
```

From a file:

```bash
node <skill-dir>/cli/dist/index.js --token $API_AUTH_TOKEN post update example.md -f /path/to/updated.md
```

### Delete a post

```bash
node <skill-dir>/cli/dist/index.js --token $API_AUTH_TOKEN post delete example.md
```

### Search posts

```bash
node <skill-dir>/cli/dist/index.js --token $API_AUTH_TOKEN post search "keyword"
```

Case-insensitive substring search across post body content (not filenames).

## Output Format

- Default: human-readable table (when connected to a terminal); JSON when piped
- `--json`: always output machine-readable JSON (must be placed before `post`)

## Common Patterns

Create multiple posts from files in a directory:

```bash
for f in /path/to/posts/*.md; do
  node <skill-dir>/cli/dist/index.js --token $API_AUTH_TOKEN post create "$(basename "$f")" -f "$f"
done
```

List posts and extract names as JSON array:

```bash
node <skill-dir>/cli/dist/index.js --token $API_AUTH_TOKEN --json post list | jq '.[].name'
```

## Error Handling

All errors are printed to stderr with a non-zero exit code. Common errors:

- `Auth token is required. Use --token <token> or set API_AUTH_TOKEN env var.` -- no token provided
- `Post not found` -- the post name does not exist
- `Post already exists` -- a post with that name already exists (use `update` instead)
- `Content is required. Provide -c <text> or -f <path>.` -- no content source specified
- `File not found: <path>` -- the file specified with `-f` does not exist
- `Name must end with .md` -- post name validation
- `Content exceeds maximum size of 1048576 bytes` -- content too large
