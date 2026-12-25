/** Máy chủ nhỏ để chạy app trên máy bạn khi sửa code. Trình duyệt không cho mở thẳng index.html từ thư mục. */
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = normalize(fileURLToPath(new URL('..', import.meta.url)));
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

export const createSite = () =>
  createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    let path;
    try {
      path = normalize(join(ROOT, decodeURIComponent(pathname === '/' ? '/index.html' : pathname)));
    } catch {
      path = '';
    }
    const file = path.startsWith(ROOT) && !path.includes(`${sep}.`) ? await stat(path).catch(() => null) : null;
    if (!file?.isFile()) return response.writeHead(404).end('Không có trang này.');
    response.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', 'content-length': file.size, 'cache-control': 'no-store' });
    createReadStream(path).pipe(response);
  });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 4700;
  createSite().listen(port, '127.0.0.1', () => console.log(`Mở http://localhost:${port} bằng trình duyệt. Bấm Ctrl+C để tắt.`));
}
