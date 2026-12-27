// Local preview only. Expose the diagram and its explicit model imports.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const files = new Set([
  '/web/index.html', '/web/style.css', '/web/map.mjs', '/web/app.mjs',
  '/web/renderer.mjs', '/markets/footwear.mjs', '/markets/footwearEvents.mjs',
  '/src/timeline.mjs', '/src/snapshot.mjs', '/src/channelExposure.mjs',
]);
const types = { html: 'text/html', css: 'text/css', mjs: 'text/javascript' };

const server = createServer(async (request, reply) => {
  const path = request.url.split('?')[0];
  if (path === '/') return reply.writeHead(302, { Location: '/web/index.html' }).end();
  if (!files.has(path)) return reply.writeHead(404).end('Not found');
  try {
    const body = await readFile(new URL('..'+path, import.meta.url));
    const type = types[path.split('.').pop()];
    reply.writeHead(200, { 'Content-Type': type+'; charset=utf-8', 'Cache-Control':'no-store' });
    reply.end(body);
  } catch {
    reply.writeHead(500).end('Could not load a project file.');
  }
});
server.listen(4173, '127.0.0.1', () => console.log('Open http://127.0.0.1:4173/  •  Press Ctrl+C to stop.'));
