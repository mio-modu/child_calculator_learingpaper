/* ==========================================================================
   make-icons.js — 앱 아이콘을 조수 그림에서 직접 만든다
   플레이스토어 512 · PWA 192/512 · 적응형 아이콘 포그라운드 432.
   사용: node server/server.js 를 띄운 뒤  node tools/make-icons.js
   ========================================================================== */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE || 'http://127.0.0.1:8787/';
const OUT = path.join(__dirname, '..', 'web', 'assets');

/* T11 엠블럼 그대로: 남색 바탕 + 평면 원판 + 조수 + 3px 외곽선.
   적응형 아이콘은 가장자리가 잘리므로 안쪽 여백을 더 준다. */
function page(stage, size, safe) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    html,body{margin:0;padding:0;background:transparent}
    .ic{width:${size}px;height:${size}px;position:relative;display:grid;place-items:center;
        background:#0D1B2A;border-radius:${Math.round(size * 0.22)}px;overflow:hidden}
    .ic.bleed{border-radius:0}
    .disc{position:absolute;width:${Math.round(size * (safe ? 0.56 : 0.78))}px;aspect-ratio:1;
          border-radius:50%;background:#1E4571}
    .art{position:relative;width:${Math.round(size * (safe ? 0.46 : 0.64))}px;
         height:${Math.round(size * (safe ? 0.46 : 0.64))}px}
    .art svg{width:100%;height:100%}
  </style></head><body>
  <div class="ic ${safe ? 'bleed' : ''}"><div class="disc"></div>
    <div class="art" id="a"></div></div>
  <script src="js/art.js"></script>
  <script>document.getElementById('a').innerHTML = Art.emblem(${stage});</script>
  </body></html>`;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const jobs = [
    { file: 'icon-192.png', size: 192, safe: false },
    { file: 'icon-512.png', size: 512, safe: false },
    { file: 'icon-play-512.png', size: 512, safe: false },
    { file: 'icon-adaptive-432.png', size: 432, safe: true }   // 적응형 포그라운드
  ];
  for (const j of jobs) {
    const p = await b.newPage({ viewport: { width: j.size, height: j.size }, deviceScaleFactor: 1 });
    await p.goto(BASE, { waitUntil: 'load' });   // art.js 를 상대경로로 받기 위해
    await p.setContent(page(5, j.size, j.safe), { waitUntil: 'load' });
    await p.addScriptTag({ url: BASE + 'js/art.js' });
    await p.evaluate((s) => { document.getElementById('a').innerHTML = Art.emblem(s); }, 5);
    await p.waitForTimeout(150);
    await p.locator('.ic').screenshot({ path: path.join(OUT, j.file) });
    console.log('  ' + j.file + '  ' + j.size + '×' + j.size);
    await p.close();
  }
  await b.close();
  console.log('아이콘을 ' + OUT + ' 에 넣었다');
})().catch(e => { console.error(e); process.exit(1); });
