/* 로컬 개발용 서버. 운영에서는 api/assist.js 를 서버리스 함수로 올리고
   web/ 은 정적 호스팅에 올린다. 여기서는 둘을 한 포트로 묶어 테스트한다.
   사용: GEMINI_API_KEY=... node server/server.js   (기본 포트 8787) */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const assist = require('./api/assist');

const ROOT = path.join(__dirname, '..', 'web');
const PORT = parseInt(process.env.PORT || '8787', 10);
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json'
};

http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/api/assist') return assist(req, res);

  // 정적 파일 — 경로 탈출을 막는다
  const rel = decodeURIComponent(url === '/' ? '/index.html' : url);
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT)) { res.statusCode = 403; return res.end('forbidden'); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.statusCode = 404; return res.end('not found'); }
    res.setHeader('Content-Type', MIME[path.extname(file)] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store');
    res.end(buf);
  });
}).listen(PORT, '127.0.0.1', () => {
  console.log('개발 서버 → http://127.0.0.1:' + PORT + '/  (api: /api/assist)');
  console.log('저장소:', require('./lib/store').backend, '| 모델:', require('./lib/model').MODEL);
});
