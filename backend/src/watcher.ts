import chokidar from 'chokidar';
import path from 'path';
import { Server } from 'socket.io';
import { buildFileEntry } from './lib/markdown.js';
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
  });

  watcher.on('add', async (filePath) => {
    try {
      const file = await buildFileEntry(filePath);
      addFile(file);
      if (isReady) {
        io.emit('file:added', file);
      }
    } catch {
      // skip unreadable files
    }
  });

  watcher.on('change', async (filePath) => {
    try {
      const file = await buildFileEntry(filePath);
      addFile(file);
      io.emit('file:changed', file);
    } catch {
      // skip unreadable files
    }
  });

  watcher.on('unlink', (filePath) => {
    removeFile(filePath);
    io.emit('file:removed', { id: filePath });
  });

  watcher.on('ready', () => {
    isReady = true;
    io.emit('files:initial', Array.from(files.values()));
  });

  return { watcher, files, nameIndex, addFile, removeFile };
}
