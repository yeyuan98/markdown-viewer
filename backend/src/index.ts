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
import { log, socketLog } from './lib/log.js';

const app = new Hono();
app.use('*', cors({ origin: config.corsOrigin }));

if (config.isDev && !process.env.API_AUTH_TOKEN) {
  log.info(`Bearer Token: ${config.authToken}`);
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

const BENIGN_DISCONNECT_REASONS = new Set([
  'transport close',
  'client namespace disconnect',
  'server namespace disconnect',
  'forced close',
  'forced server close',
  'server shutting down',
]);

io.on('connection', (socket) => {
  socketLog.info('client connected, id=%s', socket.id);
  socket.emit('app:info', commitInfo);
  socketLog.debug('sent files:initial (%d files)', store.files.size);
  socket.emit('files:initial', Array.from(store.files.values()));

  socket.on('disconnect', (reason) => {
    const level = BENIGN_DISCONNECT_REASONS.has(reason) ? 'info' : 'warn';
    socketLog[level]('client disconnected, id=%s reason=%s', socket.id, reason);
  });
});

httpServer.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    log.error('Port %d is already in use. Is another instance running?', config.port);
    process.exit(1);
  }
  throw err;
});

httpServer.listen(config.port, () => {
  log.info('Server is running on port %d', config.port);
});
