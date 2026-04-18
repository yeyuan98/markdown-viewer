import chokidar from 'chokidar';
import path from 'path';
import { Server } from 'socket.io';
import { buildFileEntry } from './lib/markdown.js';
import { watcherLog } from './lib/log.js';
import { config } from './lib/config.js';
import type { MarkdownFile } from './lib/types.js';

export async function startWatcher(io: Server, watchDir: string) {
  const files = new Map<string, MarkdownFile>();
  const nameIndex = new Map<string, string>();
  let isReady = false;

  function addFile(file: MarkdownFile) {
    files.set(file.id, file);
    nameIndex.set(file.name, file.id);
  }

  function removeFile(id: string) {
    const file = files.get(id);
    if (file) {
      nameIndex.delete(file.name);
      files.delete(id);
    }
  }

  const watcher = chokidar.watch(path.join(watchDir, '*.md'), {
    persistent: true,
    usePolling: config.watchPolling,
    interval: config.watchPolling ? config.watchPollingInterval : undefined,
  });

  watcher.on('add', async (filePath) => {
    try {
      const file = await buildFileEntry(filePath);
      addFile(file);
      if (isReady) {
        watcherLog.debug('emitting file:added %s', file.name);
        io.emit('file:added', file);
      }
    } catch (err) {
      watcherLog.error('failed to process file:added %s:', filePath, err);
    }
  });

  watcher.on('change', async (filePath) => {
    try {
      const file = await buildFileEntry(filePath);
      addFile(file);
      watcherLog.debug('emitting file:changed %s', file.name);
      io.emit('file:changed', file);
    } catch (err) {
      watcherLog.error('failed to process file:changed %s:', filePath, err);
    }
  });

  watcher.on('unlink', (filePath) => {
    removeFile(filePath);
    watcherLog.debug('emitting file:removed %s', filePath);
    io.emit('file:removed', { id: filePath });
  });

  return new Promise<{ watcher: chokidar.FSWatcher; files: typeof files; nameIndex: typeof nameIndex; addFile: typeof addFile; removeFile: typeof removeFile }>((resolve) => {
    watcher.on('ready', () => {
      isReady = true;
      watcherLog.info('ready, watching %s (%d files, polling=%s)', watchDir, files.size, config.watchPolling);
      io.emit('files:initial', Array.from(files.values()));
      resolve({ watcher, files, nameIndex, addFile, removeFile });
    });
  });
}
