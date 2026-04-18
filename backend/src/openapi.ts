export const openApiSpec = {
  openapi: '3.0.0',
  info: {
    title: 'Markdown Viewer API',
    version: '1.0.0',
    description: 'Backend API for managing markdown posts in the Markdown Viewer application.',
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http' as const,
        scheme: 'bearer',
        description: 'Bearer token. Set via AUTH_TOKEN env var, or auto-generated on startup (printed to console in dev mode).',
      },
    },
    schemas: {
      Frontmatter: {
        type: 'object' as const,
        properties: {
          title: { type: 'string', description: 'Post title' },
          author: { type: 'string', description: 'Post author' },
        },
      },
      PostMeta: {
        type: 'object' as const,
        properties: {
          id: { type: 'string', description: 'Unique file path identifier' },
          name: { type: 'string', description: 'Filename (e.g. "my-post.md")' },
          frontmatter: { $ref: '#/components/schemas/Frontmatter' },
          mtimeMs: { type: 'number', description: 'Last modified timestamp in milliseconds' },
        },
      },
      Post: {
        type: 'object' as const,
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          path: { type: 'string', description: 'Full filesystem path' },
          content: { type: 'string', description: 'Markdown content (without frontmatter)' },
          mtimeMs: { type: 'number' },
          frontmatter: { $ref: '#/components/schemas/Frontmatter' },
        },
      },
      Error: {
        type: 'object' as const,
        properties: {
          error: { type: 'string' },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/api/posts': {
      get: {
        summary: 'List all posts',
        description: 'Returns metadata for all markdown posts. Does not include post content.',
        tags: ['Posts'],
        responses: {
          '200': {
            description: 'List of posts',
            content: {
              'application/json': {
                schema: {
                  type: 'object' as const,
                  properties: {
                    posts: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/PostMeta' },
                    },
                  },
                },
              },
            },
          },
          '401': { description: 'Unauthorized — missing or invalid bearer token' },
        },
      },
      post: {
        summary: 'Create a new post',
        description: 'Creates a new markdown file. The name must end with `.md`, must not contain path separators or null bytes, and content must not exceed 1MB.',
        tags: ['Posts'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object' as const,
                required: ['name', 'content'],
                properties: {
                  name: {
                    type: 'string',
                    description: 'Filename for the new post',
                    example: 'my-new-post.md',
                  },
                  content: {
                    type: 'string',
                    description: 'Markdown content (may include YAML frontmatter)',
                    example: '# My New Post\n\nHello world!',
                  },
                },
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Post created successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object' as const,
                  properties: { post: { $ref: '#/components/schemas/Post' } },
                },
              },
            },
          },
          '400': {
            description: 'Invalid input (bad name, missing content, etc.)',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '409': {
            description: 'A post with this name already exists',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '413': {
            description: 'Content exceeds maximum size (1MB)',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/api/posts/search': {
      get: {
        summary: 'Search posts by content',
        description: 'Performs a case-insensitive substring search across all post contents.',
        tags: ['Posts'],
        parameters: [
          {
            name: 'q',
            in: 'query' as const,
            required: false,
            schema: { type: 'string' },
            description: 'Search keyword',
            example: 'hello',
          },
        ],
        responses: {
          '200': {
            description: 'Matching posts',
            content: {
              'application/json': {
                schema: {
                  type: 'object' as const,
                  properties: {
                    results: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/PostMeta' },
                    },
                  },
                },
              },
            },
          },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/api/posts/{name}': {
      get: {
        summary: 'Get a post by name',
        description: 'Returns the full post including content.',
        tags: ['Posts'],
        parameters: [
          {
            name: 'name',
            in: 'path' as const,
            required: true,
            schema: { type: 'string' },
            description: 'Post filename',
            example: 'my-post.md',
          },
        ],
        responses: {
          '200': {
            description: 'Post with full content',
            content: {
              'application/json': {
                schema: {
                  type: 'object' as const,
                  properties: { post: { $ref: '#/components/schemas/Post' } },
                },
              },
            },
          },
          '404': {
            description: 'Post not found',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': { description: 'Unauthorized' },
        },
      },
      put: {
        summary: 'Update a post',
        description: 'Replaces the content of an existing post.',
        tags: ['Posts'],
        parameters: [
          {
            name: 'name',
            in: 'path' as const,
            required: true,
            schema: { type: 'string' },
            description: 'Post filename',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object' as const,
                required: ['content'],
                properties: {
                  content: {
                    type: 'string',
                    description: 'New markdown content',
                    example: '# Updated Post\n\nNew content here.',
                  },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Post updated',
            content: {
              'application/json': {
                schema: {
                  type: 'object' as const,
                  properties: { post: { $ref: '#/components/schemas/Post' } },
                },
              },
            },
          },
          '400': {
            description: 'Invalid input',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '404': {
            description: 'Post not found',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '413': {
            description: 'Content exceeds maximum size (1MB)',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': { description: 'Unauthorized' },
        },
      },
      delete: {
        summary: 'Delete a post',
        description: 'Permanently deletes a markdown file.',
        tags: ['Posts'],
        parameters: [
          {
            name: 'name',
            in: 'path' as const,
            required: true,
            schema: { type: 'string' },
            description: 'Post filename',
          },
        ],
        responses: {
          '200': {
            description: 'Post deleted',
            content: {
              'application/json': {
                schema: {
                  type: 'object' as const,
                  properties: { success: { type: 'boolean', example: true } },
                },
              },
            },
          },
          '404': {
            description: 'Post not found',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
          },
          '401': { description: 'Unauthorized' },
        },
      },
    },
  },
};
