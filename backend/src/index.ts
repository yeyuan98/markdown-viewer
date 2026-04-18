import crypto from 'crypto';
import { createServer } from 'http';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { bearerAuth } from 'hono/bearer-auth';
import { getRequestListener } from '@hono/node-server';
import { Server } from 'socket.io';
import { startWatcher } from './watcher.js';
import { createPostsRouter } from './routes/posts.js';
import { apiReference } from '@scalar/hono-api-reference';
import { openApiSpec } from './openapi.js';
import path from 'path';
import { execSync } from 'child_process';

const app = new Hono();
app.use('*', cors());

const MASTER_TOKEN = crypto.randomUUID();
console.log(`Bearer Token: ${MASTER_TOKEN}`);

app.use('/api/*', bearerAuth({ token: MASTER_TOKEN }));

const httpServer = createServer(getRequestListener(app.fetch));
const io = new Server(httpServer, {
  cors: {
    origin: 'http://localhost:5173',
  },
});

const WATCH_DIR = path.resolve(process.cwd(), '../docs');

let commitHash = 'unknown';
try {
  commitHash = execSync('git rev-parse --short HEAD', { encoding: 'utf-8' }).trim();
} catch {
  // not in a git repo
}

const store = await startWatcher(io, WATCH_DIR);

app.get('/openapi', (c) => c.json(openApiSpec));
app.get('/docs', apiReference({ url: '/openapi', pageTitle: 'Markdown Viewer API' }));

const postsRouter = createPostsRouter(store, WATCH_DIR);
app.route('/', postsRouter);

io.on('connection', (socket) => {
  socket.emit('app:info', { commitHash });
  socket.emit('files:initial', Array.from(store.files.values()));
});

const port = 3003;

httpServer.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Error: Port ${port} is already in use. Is another instance running?`);
    process.exit(1);
  }
  throw err;
});

httpServer.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
