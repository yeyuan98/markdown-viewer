import chokidar from 'chokidar';
import fs from 'fs/promises';
import path from 'path';
import { Server } from 'socket.io';
import yaml from 'js-yaml';

interface MarkdownFile {
  id: string;
  name: string;
  path: string;
  content: string;
  mtimeMs: number;
  frontmatter: {
    title?: string;
    author?: string;
    [key: string]: unknown;
  };
}

function parseFrontmatter(content: string): { frontmatter: MarkdownFile['frontmatter']; content: string } {
  const frontmatterRegex = /^---\n([\s\S]*?)\n---\n/;
  const match = content.match(frontmatterRegex);
  
  if (!match) {
    return { frontmatter: {}, content };
  }

  try {
    const frontmatter = yaml.load(match[1]) as Record<string, unknown>;
    return { 
      frontmatter: {
        title: frontmatter.title as string | undefined,
        author: frontmatter.author as string | undefined,
        ...frontmatter
      }, 
      content: content.slice(match[0].length) 
    };
  } catch (e) {
    return { frontmatter: {}, content };
  }
}

export async function startWatcher(io: Server, watchDir: string) {
  const files = new Map<string, MarkdownFile>();
  let isReady = false;

  const readFile = async (filePath: string): Promise<MarkdownFile> => {
    const [rawContent, stats] = await Promise.all([
      fs.readFile(filePath, 'utf-8'),
      fs.stat(filePath)
    ]);
    const { frontmatter, content } = parseFrontmatter(rawContent);
    return {
      id: filePath,
      name: path.basename(filePath),
      path: filePath,
      content,
      frontmatter,
      mtimeMs: stats.mtimeMs
    };
  };

  const watcher = chokidar.watch(path.join(watchDir, '*.md'), {
    persistent: true,
  });

  watcher.on('add', async (filePath) => {
    const file = await readFile(filePath);
    files.set(filePath, file);
    if (isReady) {
      io.emit('file:added', file);
    }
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
    isReady = true;
    io.emit('files:initial', Array.from(files.values()));
  });

  return { watcher, files };
}
