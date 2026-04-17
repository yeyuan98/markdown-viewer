import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { Server } from 'socket.io';
import { createServer } from 'http';
import { startWatcher } from './watcher.js';
import path from 'path';
import { execSync } from 'child_process';

const app = new Hono();
app.use('*', cors());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: 'http://localhost:5173',
  },
});

const WATCH_DIR = path.resolve(process.cwd(), '../docs');

const commitHash = execSync('git rev-parse --short HEAD', { encoding: 'utf-8' }).trim();

const { files } = await startWatcher(io, WATCH_DIR);

io.on('connection', (socket) => {
  socket.emit('app:info', { commitHash });
  socket.emit('files:initial', Array.from(files.values()));
});

const port = 3003;
console.log(`Server is running on port ${port}`);

httpServer.listen(port);
