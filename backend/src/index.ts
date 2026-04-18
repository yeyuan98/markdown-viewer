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
import { config, commitInfo } from './lib/config.js';

const app = new Hono();
app.use('*', cors({ origin: config.corsOrigin }));

if (config.isDev && !process.env.AUTH_TOKEN) {
  console.log(`Bearer Token: ${config.authToken}`);
}

app.use('/api/*', bearerAuth({ token: config.authToken }));

const httpServer = createServer(getRequestListener(app.fetch));
const io = new Server(httpServer, {
  cors: {
    origin: config.corsOrigin,
  },
});

if (config.socketAuthToken) {
  io.use((socket, next) => {
    if (socket.handshake.auth.token !== config.socketAuthToken) {
      return next(new Error('Unauthorized'));
    }
    next();
  });
}

const store = await startWatcher(io, config.watchDir);

app.get('/openapi', (c) => c.json(openApiSpec));
app.get('/docs', apiReference({ url: '/openapi', pageTitle: 'Markdown Viewer API' }));

const postsRouter = createPostsRouter(store, config.watchDir);
app.route('/', postsRouter);

io.on('connection', (socket) => {
  socket.emit('app:info', commitInfo);
  socket.emit('files:initial', Array.from(store.files.values()));
});

httpServer.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Error: Port ${config.port} is already in use. Is another instance running?`);
    process.exit(1);
  }
  throw err;
});

httpServer.listen(config.port, () => {
  console.log(`Server is running on port ${config.port}`);
});
