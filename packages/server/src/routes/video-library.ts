import type { FastifyInstance } from 'fastify';
import { readdir, stat } from 'fs/promises';
import { join, extname, resolve } from 'path';
import { homedir } from 'os';
import { config } from '../config/index.js';
import { createPathGuard } from '../middleware/index.js';

const VIDEO_EXTENSIONS = new Set(['.mp4', '.mov', '.avi', '.mkv', '.webm', '.m4v', '.3gp']);

export async function videoLibraryRoutes(app: FastifyInstance): Promise<void> {
  // ============================================================================
  // Apply path guard middleware
  // ============================================================================
  const allowedPaths = config.security.allowedVideoPaths;
  if (allowedPaths.length === 0) {
    app.log.warn('ALLOWED_VIDEO_PATHS is empty, video library access will be restricted');
  }

  app.addHook('onRequest', createPathGuard(allowedPaths));

  // ============================================================================
  // GET /api/v1/video_library/browse
  // ============================================================================
  app.get('/browse', async (request, reply) => {
    const { path: requestPath } = request.query as { path?: string };
    
    const targetPath = requestPath ?? homedir();
    const resolvedPath = resolve(targetPath);

    try {
      const items = await readdir(resolvedPath);
      
      // Fix: Limit items to prevent memory issues with large directories
      const maxItems = 1000;
      const itemsToProcess = items.slice(0, maxItems);
      
      const result = await Promise.all(
        itemsToProcess
          .filter(item => !item.startsWith('.'))
          .map(async (item) => {
            const itemPath = join(resolvedPath, item);
            const itemStat = await stat(itemPath);
            
            return {
              name: item,
              path: itemPath,
              isDirectory: itemStat.isDirectory(),
              isVideo: !itemStat.isDirectory() && VIDEO_EXTENSIONS.has(extname(item).toLowerCase()),
              size: itemStat.size,
              modifiedAt: itemStat.mtime,
            };
          }),
      );

      // Sort: directories first, then by name
      result.sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1;
        if (!a.isDirectory && b.isDirectory) return 1;
        return a.name.localeCompare(b.name);
      });

      return reply.send({
        data: {
          currentPath: resolvedPath,
          parentPath: join(resolvedPath, '..'),
          items: result,
          truncated: items.length > maxItems,
        },
      });
    } catch (error) {
      return reply.status(400).send({
        error: 'Invalid path',
        message: error instanceof Error ? error.message : 'Failed to read directory',
      });
    }
  });

  // ============================================================================
  // GET /api/v1/video_library/scan
  // ============================================================================
  app.get('/scan', async (request, reply) => {
    const { path: requestPath } = request.query as { path?: string };
    
    if (!requestPath) {
      return reply.status(400).send({ error: 'Path is required' });
    }

    const resolvedPath = resolve(requestPath);
    const videos = await scanForVideos(resolvedPath);

    return reply.send({
      data: {
        path: resolvedPath,
        videos,
        count: videos.length,
      },
    });
  });

  // ============================================================================
  // GET /api/v1/video_library/suggested
  // ============================================================================
  app.get('/suggested', async (_request, reply) => {
    const suggestedFolders = [
      join(homedir(), 'Downloads'),
      join(homedir(), 'Movies'),
      join(homedir(), 'Desktop'),
      join(homedir(), 'Videos'),
    ];

    // Fix: Proper async filter instead of broken Array.filter(async)
    const results = await Promise.all(
      suggestedFolders.map(async (folder) => {
        try {
          await stat(folder);
          const videos = await scanForVideos(folder);
          return {
            path: folder,
            name: folder.split('/').pop() ?? folder,
            videoCount: videos.length,
          };
        } catch {
          return null;
        }
      }),
    );

    // Filter out null results (folders that don't exist or have no videos)
    const foldersWithVideos = results.filter(
      (folder): folder is NonNullable<typeof folder> => 
        folder !== null && folder.videoCount > 0,
    );

    return reply.send({ data: foldersWithVideos });
  });
}

// ============================================================================
// Helper Functions
// ============================================================================
async function scanForVideos(dirPath: string): Promise<Array<{
  name: string;
  path: string;
  size: number;
  modifiedAt: Date;
}>> {
  const videos: Array<{
    name: string;
    path: string;
    size: number;
    modifiedAt: Date;
  }> = [];

  try {
    const items = await readdir(dirPath);
    
    // Limit to prevent memory issues
    const maxVideos = 500;
    let count = 0;
    
    for (const item of items) {
      if (count >= maxVideos) break;
      
      const itemPath = join(dirPath, item);
      const itemStat = await stat(itemPath);
      
      if (itemStat.isFile() && VIDEO_EXTENSIONS.has(extname(item).toLowerCase())) {
        videos.push({
          name: item,
          path: itemPath,
          size: itemStat.size,
          modifiedAt: itemStat.mtime,
        });
        count++;
      }
    }
  } catch (error) {
    // Ignore errors (permission denied, etc.)
  }

  return videos;
}
