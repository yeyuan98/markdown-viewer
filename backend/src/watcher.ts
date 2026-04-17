import chokidar from 'chokidar';
import fs from 'fs/promises';
import path from 'path';
import { Server } from 'socket.io';

interface MarkdownFile {
  id: string;
  name: string;
  path: string;
  content: string;
}

export async function startWatcher(io: Server, watchDir: string) {
  const files = new Map<string, MarkdownFile>();

  const readFile = async (filePath: string): Promise<MarkdownFile> => {
    const content = await fs.readFile(filePath, 'utf-8');
    return {
      id: filePath,
      name: path.basename(filePath),
      path: filePath,
      content,
    };
  };

  const watcher = chokidar.watch(path.join(watchDir, '*.md'), {
    persistent: true,
  });

  watcher.on('add', async (filePath) => {
    const file = await readFile(filePath);
    files.set(filePath, file);
    io.emit('file:added', file);
  });

  watcher.on('change', async (filePath) => {
    const file = await readFile(filePath);
    files.set(filePath, file);
    io.emit('file:changed', file);
  });

  watcher.on('unlink', (filePath) => {
    files.delete(filePath);
    io.emit('file:removed', { id: filePath });
  });

  watcher.on('ready', async () => {
    const initialFiles = await Promise.all(
      Array.from(watcher.getWatched())
        .flatMap(([dir, filenames]) =>
          filenames
            .filter((f) => f.endsWith('.md'))
            .map((f) => path.join(dir, f))
        )
        .map(readFile)
    );
    initialFiles.forEach((file) => files.set(file.path, file));
    io.emit('files:initial', Array.from(files.values()));
  });

  return { watcher, files };
}
