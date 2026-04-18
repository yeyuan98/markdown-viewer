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
- Bearer auth token (from `API_AUTH_TOKEN` in `.env`, or printed to backend console on startup)

## Setup

Set the token as an environment variable for convenience:

```bash
export MD_TOKEN="<token>"
```

Or pass `--token <token>` on every command.

If the backend is on a non-default host/port, add `--server <url>`.

**Note:** `--server`, `--token`, and `--json` are global options and must be placed before the `post` subcommand.

## CLI Path

Replace `<skill-dir>` with the absolute path to this skill's directory.

```bash
node <skill-dir>/cli/dist/index.js --token $MD_TOKEN post <subcommand> [args]
```

All examples below use `$MD_TOKEN` as a placeholder. Replace it with the actual token or rely on the `export` above.

## Commands

### List all posts

```bash
node <skill-dir>/cli/dist/index.js --token $MD_TOKEN post list
node <skill-dir>/cli/dist/index.js --token $MD_TOKEN --json post list
```

Returns a table of post names, titles, and modification times. Use `--json` for raw JSON output.

### Get a single post

```bash
node <skill-dir>/cli/dist/index.js --token $MD_TOKEN post get example.md
node <skill-dir>/cli/dist/index.js --token $MD_TOKEN --json post get example.md
```

Prints the full post content with frontmatter metadata. Use `--json` for raw JSON output.

### Create a new post

Inline content:

```bash
node <skill-dir>/cli/dist/index.js --token $MD_TOKEN post create example.md -c "# Example

Hello world."
```

From a file:

```bash
node <skill-dir>/cli/dist/index.js --token $MD_TOKEN post create example.md -f /path/to/content.md
```

### Update an existing post

Inline content:

```bash
node <skill-dir>/cli/dist/index.js --token $MD_TOKEN post update example.md -c "# Updated content"
```

From a file:

```bash
node <skill-dir>/cli/dist/index.js --token $MD_TOKEN post update example.md -f /path/to/updated.md
```

### Delete a post

```bash
node <skill-dir>/cli/dist/index.js --token $MD_TOKEN post delete example.md
```

### Search posts

```bash
node <skill-dir>/cli/dist/index.js --token $MD_TOKEN post search "keyword"
```

Case-insensitive substring search across post body content (not filenames).

## Output Format

- Default: human-readable table (when connected to a terminal); JSON when piped
- `--json`: always output machine-readable JSON (must be placed before `post`)

## Common Patterns

Create multiple posts from files in a directory:

```bash
for f in /path/to/posts/*.md; do
  node <skill-dir>/cli/dist/index.js --token $MD_TOKEN post create "$(basename "$f")" -f "$f"
done
```

List posts and extract names as JSON array:

```bash
node <skill-dir>/cli/dist/index.js --token $MD_TOKEN --json post list | jq '.[].name'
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
