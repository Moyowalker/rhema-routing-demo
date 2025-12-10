const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

// Helper to read a file and send it with the proper headers
function sendFile(res, filePath, statusCode = 200) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = getContentType(ext);

  fs.readFile(filePath, (err, data) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 Not Found');
        return;
      }

      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('500 Internal Server Error');
      return;
    }

    res.writeHead(statusCode, { 'Content-Type': contentType });
    res.end(data);
  });
}

// Lightweight content-type map for demo purposes
function getContentType(ext) {
  switch (ext) {
    case '.html':
      return 'text/html; charset=utf-8';
    case '.css':
      return 'text/css; charset=utf-8';
    case '.js':
      return 'application/javascript; charset=utf-8';
    default:
      return 'text/plain; charset=utf-8';
  }
}

// Prevent directory traversal by ensuring the resolved path stays inside public
function resolvePublicPath(requestPath) {
  const safePath = path.normalize(path.join(PUBLIC_DIR, requestPath));
  if (!safePath.startsWith(PUBLIC_DIR)) {
    return null;
  }
  return safePath;
}

// Determine the actual file on disk for a requested path, adding .html when omitted
function findStaticFile(requestPath) {
  const safePath = resolvePublicPath(requestPath);
  if (!safePath) {
    return null;
  }

  try {
    const stats = fs.statSync(safePath);
    if (stats.isFile()) {
      return safePath;
    }
  } catch (err) {
    // Ignore ENOENT because we fall back to trying .html below
  }

  if (!path.extname(safePath)) {
    const htmlCandidate = `${safePath}.html`;
    try {
      const stats = fs.statSync(htmlCandidate);
      if (stats.isFile()) {
        return htmlCandidate;
      }
    } catch (err) {
      // Still missing; return null to trigger 403 later
    }
  }

  return null;
}

const server = http.createServer((req, res) => {
  const requestURL = new URL(req.url, `http://${req.headers.host}`);
  const pathname = requestURL.pathname;

  // Lightweight logging so Rhema can watch routing decisions in the terminal
  function logRoute(action) {
    console.log(`[${new Date().toISOString()}] ${req.method} ${pathname} -> ${action}`);
  }

  // 301 redirect from /old to /new to show classic redirect behavior
  if (pathname === '/old') {
    logRoute('301 redirect to /new');
    res.writeHead(301, { Location: '/new' });
    res.end('Redirecting to /new');
    return;
  }

  // Internal rewrite: keep the URL bar on /about but serve the about page
  if (pathname === '/about') {
    logRoute('rewrite served public/about.html');
    const aboutPath = path.join(PUBLIC_DIR, 'about.html');
    sendFile(res, aboutPath);
    return;
  }

  // Root request gets our home page
  if (pathname === '/') {
    logRoute('home page public/index.html');
    const homePath = path.join(PUBLIC_DIR, 'index.html');
    sendFile(res, homePath);
    return;
  }

  // Serve whatever static asset lives in /public for matching paths (/new, images, etc.)
  const staticFile = findStaticFile(pathname);
  if (staticFile) {
    logRoute(`static file ${path.relative(PUBLIC_DIR, staticFile)}`);
    sendFile(res, staticFile);
    return;
  }

  logRoute('blocked (403)');
  res.writeHead(403, { 'Content-Type': 'text/plain' });
  res.end('Forbidden');
});

server.listen(PORT, () => {
  console.log(`Rhema's routing demo ready on http://localhost:${PORT}`);
});
