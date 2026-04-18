import crypto from 'crypto';
import path from 'path';
import { execSync } from 'child_process';

function requireEnv(key: string, fallback: string): string {
  return process.env[key] || fallback;
}

export const config = {
  port: parseInt(requireEnv('PORT', '3003'), 10),
  corsOrigin: requireEnv('CORS_ORIGIN', 'http://localhost:5173'),
  watchDir: path.resolve(process.cwd(), requireEnv('WATCH_DIR', '../docs')),
  authToken: requireEnv('AUTH_TOKEN', crypto.randomUUID()),
  socketAuthToken: process.env.SOCKET_AUTH_TOKEN || '',
  isDev: process.env.NODE_ENV !== 'production',
};

let commitHash = 'unknown';
try {
  commitHash = execSync('git rev-parse --short HEAD', { encoding: 'utf-8' }).trim();
} catch {
  // not in a git repo
}

export const commitInfo = { commitHash };
