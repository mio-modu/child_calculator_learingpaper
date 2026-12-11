/* ==========================================================================
   check-live.js — 올려 놓은 주소를 실제로 눌러 본다

   사용: node tools/check-live.js https://<주소>

   `curl` 은 쓸 수 없다. 베르셀 봇 챌린지가 `curl` 에만 403 을 주고
   브라우저에는 200 을 준다 — 그래서 진짜 브라우저로 누른다.
   (docs/DEPLOY.md 의 'curl 403 은 고장이 아니다')

   무엇을 보나 — 둘은 **막아야 하는 것**이고, 둘은 알아 두는 것이다.
   | 막는다 | 공유 저장소(`store`)가 `redis` 가 아니다 → 전체 하루 상한이 새어
   |        | 인스턴스 수만큼 늘어난다 (docs/COST.md) |
   | 막는다 | 화면이 안 열린다 · 콘솔 오류 · 보너스 시간이 없다 |
   | 알린다 | `/landing` 짧은 주소 (= `vercel.json` 리라이트가 먹었나) |
   | 알린다 | 보안 헤더 두 개 (= `vercel.json` 이 읽혔나) |
   ========================================================================== */
const { chromium } = require('playwright');

const BASE = (process.argv[2] || process.env.BASE || '').replace(/\/+$/, '');
if (!BASE) {
  console.error('주소를 주세요 — node tools/check-live.js https://<주소>');
  process.exit(2);
}

const hard = [];   /* 막는 것 */
const soft = [];   /* 알리는 것 */
function mark(list, title, pass, note) {
  list.push({ title: title, pass: pass, note: note || '' });
  console.log((pass ? '  ✓ ' : '  ✗ ') + title + (note ? ' — ' + note : ''));
}

(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = [];
  p.on('pageerror', function (e) { errs.push(e.message); });
  p.on('console', function (m) { if (m.type() === 'error') errs.push(m.text()); });

  console.log('\n' + BASE + ' 을 눌러 본다\n');

  /* 1. 게임 첫 화면 ------------------------------------------------------ */
  console.log('[게임]');
  let ok = false, title = '';
  try {
    const r = await p.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 45000 });
    ok = r.status() === 200;
    title = await p.title();
  } catch (e) { /* 아래에서 실패로 잡힌다 */ }
  mark(hard, '첫 화면이 열린다', ok, title ? '제목: ' + title : '열리지 않았다');

  /* 2. 실제로 한 문항까지 들어간다 --------------------------------------- */
  let bonus = false;
  if (ok) {
    try {
      const tap = async function (t) {
        const l = p.locator('button, .chap', { hasText: t }).first();
        await l.waitFor({ timeout: 8000 });
        await l.click();
        await p.waitForTimeout(320);
      };
      await tap('시작하기'); await tap('코코'); await tap('이 이름으로');
      await tap('깨우러 가기'); await tap('시작하기');
      await tap('1장'); await tap('문제 풀기');
      await p.waitForTimeout(600);
      bonus = (await p.locator('.bonus').count()) > 0;
    } catch (e) { /* bonus 는 false 로 남는다 */ }
  }
  mark(hard, '1장 문항까지 들어가고 보너스 시간이 보인다', bonus);

  /* 3. 콘솔 오류 --------------------------------------------------------- */
  mark(hard, '콘솔 오류가 없다', errs.length === 0,
       errs.length ? errs.slice(0, 3).join(' / ').slice(0, 120) : '');

  /* 4. 함수와 공유 저장소 ------------------------------------------------ */
  console.log('\n[서버]');
  let body = '';
  try {
    body = await p.evaluate(async function (B) {
      const r = await fetch(B + '/api/assist?device=zzlivecheckzzlive1');
      return r.status + ' ' + (await r.text());
    }, BASE);
  } catch (e) { body = '요청 실패'; }
  const live = /^200 /.test(body) && body.indexOf('"ok":true') > -1;
  mark(hard, '/api/assist 가 살아 있다', live, live ? '' : body.slice(0, 100));

  const store = (body.match(/"store":"(\w+)"/) || [, ''])[1];
  mark(hard, '공유 저장소가 붙어 있다 (store=redis)', store === 'redis',
       store ? 'store=' + store : '');
  if (store && store !== 'redis') {
    console.log('     → UPSTASH_REDIS_REST_URL · _TOKEN 을 Production 에 넣고 **다시 배포**한다.');
    console.log('       환경변수는 넣은 뒤에 만들어진 배포에만 들어간다. docs/DEPLOY.md');
  }

  /* 5. vercel.json 이 읽혔나 (= 짧은 주소와 보안 헤더) -------------------- */
  console.log('\n[vercel.json]');
  let lstat = 0, lfull = 0, nosniff = '';
  try {
    const got = await p.evaluate(async function (B) {
      const a = await fetch(B + '/landing', { redirect: 'follow' });
      const c = await fetch(B + '/landing/index.html');
      return [a.status, c.status, c.headers.get('x-content-type-options') || ''];
    }, BASE);
    lstat = got[0]; lfull = got[1]; nosniff = got[2];
  } catch (e) { /* 0 으로 남는다 */ }

  mark(hard, '랜딩이 열린다 (/landing/index.html)', lfull === 200,
       lfull === 200 ? '' : '상태 ' + lfull);
  mark(soft, '짧은 주소도 열린다 (/landing)', lstat === 200,
       lstat === 200 ? '' : '상태 ' + lstat + ' — 공유는 /landing/index.html 로 한다');
  mark(soft, '보안 헤더가 붙는다 (nosniff)', nosniff === 'nosniff',
       nosniff ? '' : '없음');
  if (lstat !== 200 || nosniff !== 'nosniff') {
    console.log('     → 둘 다 `vercel.json` 에서 나온다. 하나라도 비면 그 배포가');
    console.log('       저장소 뿌리의 vercel.json 을 읽지 않은 것이다 —');
    console.log('       프로젝트 Settings 의 Root Directory 가 비어 있는지 본다. docs/DEPLOY.md');
  }

  await b.close();

  const bad = hard.filter(function (x) { return !x.pass; }).length;
  const warn = soft.filter(function (x) { return !x.pass; }).length;
  console.log('\n막는 것 ' + (hard.length - bad) + '/' + hard.length + ' 통과'
            + (warn ? ' · 알림 ' + warn + '건' : ''));
  if (bad) { console.log('→ 아직 끝난 게 아니다.'); process.exit(1); }
  console.log('→ 올라간 것이 실제로 돌아간다.');
})();
