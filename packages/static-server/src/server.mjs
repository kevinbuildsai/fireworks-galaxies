import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

/**
 * 零依赖静态文件服务。
 * @param {object} options
 * @param {string} options.root   静态根目录（其下文件可按 URL 路径访问）
 * @param {string} [options.entry] 可选入口路径；访问 `/` 或 `/index.html` 时 302 跳转至此
 * @param {Record<string, (req, res, url) => void | Promise<void>>} [options.routes]
 *   可选的动态路由表（按 pathname 精确匹配），优先于静态文件处理，
 *   供工作区总览等页面提供运行时生成的数据（例如自动发现的项目清单）。
 */
export function createStaticServer({ root, entry = null, routes = {} } = {}) {
  if (!root) throw new TypeError('createStaticServer: root is required');
  const ROOT = path.resolve(root);

  const server = http.createServer(async (req, res) => {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { Allow: 'GET, HEAD' }).end('Method Not Allowed');
        return;
      }

      const url = new URL(req.url, 'http://localhost');

      if (Object.prototype.hasOwnProperty.call(routes, url.pathname)) {
        await routes[url.pathname](req, res, url);
        return;
      }

      // 入口跳转：避免页面里的相对路径按根路径解析而 404
      if (entry && (url.pathname === '/' || url.pathname === '/index.html')) {
        res.writeHead(302, { Location: entry }).end();
        return;
      }

      let rel;
      try {
        rel = decodeURIComponent(url.pathname);
      } catch {
        res.writeHead(400).end('Bad Request');
        return;
      }

      let filePath = path.resolve(ROOT, '.' + rel);
      if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
        res.writeHead(403).end('Forbidden');
        return;
      }

      const stat = await fs.stat(filePath);
      if (stat.isDirectory()) {
        // 目录统一带尾斜杠，保证页面内相对路径解析正确
        if (!url.pathname.endsWith('/')) {
          res.writeHead(301, { Location: `${url.pathname}/${url.search}` }).end();
          return;
        }
        filePath = path.join(filePath, 'index.html');
      }

      const data = await fs.readFile(filePath);
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
      });
      res.end(req.method === 'HEAD' ? undefined : data);
    } catch (err) {
      const code = err.code === 'ENOENT' || err.code === 'EISDIR' ? 404 : 500;
      res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(code === 404 ? 'Not Found' : 'Internal Server Error');
    }
  });

  return server;
}

/** 启动静态服务，返回监听中的 http.Server */
export function startStaticServer({ root, entry = null, routes = {}, host = '127.0.0.1', port = 4173, onListen } = {}) {
  const server = createStaticServer({ root, entry, routes });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      server.off('error', reject);
      onListen?.({ host, port, server });
      resolve(server);
    });
  });
}
