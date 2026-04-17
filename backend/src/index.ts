import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { Server } from 'socket.io';
import { createServer } from 'http';
import { startWatcher } from './watcher.js';
import path from 'path';

const app = new Hono();
app.use('*', cors());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: 'http://localhost:5173',
  },
});

const WATCH_DIR = path.resolve(process.cwd(), '../docs');

startWatcher(io, WATCH_DIR);

const port = 3003;
console.log(`Server is running on port ${port}`);

httpServer.listen(port);
