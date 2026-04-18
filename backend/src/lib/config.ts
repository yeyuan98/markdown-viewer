import crypto from 'crypto';
import path from 'path';
import { execSync } from 'child_process';
import dotenv from 'dotenv';

const explicitSocketToken = process.env.SOCKET_AUTH_TOKEN;
const explicitApiToken = process.env.API_AUTH_TOKEN;

dotenv.config({ path: path.resolve(process.cwd(), '../.env') });

function requireEnv(key: string, fallback: string): string {
  return process.env[key] || fallback;
}

const isDev = process.env.NODE_ENV !== 'production';
const portBackend = parseInt(requireEnv('PORT_BACKEND', '3003'), 10);
const portFrontend = parseInt(requireEnv('PORT_FRONTEND', '5173'), 10);

const socketAuthToken = (() => {
  const fromEnv = process.env.SOCKET_AUTH_TOKEN || '';
  if (isDev && explicitSocketToken === undefined && fromEnv) {
    console.warn('[config] SOCKET_AUTH_TOKEN from .env ignored in dev mode (use make deploy to enable socket auth)');
    return '';
  }
  return fromEnv;
})();

export const config = {
  port: portBackend,
  corsOrigin: requireEnv('CORS_ORIGIN', `http://localhost:${portFrontend}`),
  watchDir: path.resolve(process.cwd(), '..', requireEnv('WATCH_DIR', 'docs')),
  authToken: requireEnv('API_AUTH_TOKEN', explicitApiToken || crypto.randomUUID()),
  socketAuthToken,
  isDev,
  watchPolling: process.env.WATCH_POLLING === 'true',
  watchPollingInterval: parseInt(process.env.WATCH_POLLING_INTERVAL || '1000', 10),
};

let commitHash = 'unknown';
try {
  commitHash = execSync('git rev-parse --short HEAD', { encoding: 'utf-8' }).trim();
} catch {
}

export const commitInfo = { commitHash };
