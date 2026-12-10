/* ==========================================================================
   check-store.js — 공유 저장소가 진짜로 붙었는지 확인한다
   --------------------------------------------------------------------------
   왜 필요한가: 안 붙어도 서버는 **멀쩡히 뜬다.** 메모리로 조용히 돌아가고,
   그 상태로 서버리스에 올리면 전체 하루 상한이 인스턴스 수만큼 늘어난다.
   돈이 새는 쪽은 소리를 내지 않는다. 그래서 따로 눌러 본다.

   사용:
     UPSTASH_REDIS_REST_URL=... UPSTASH_REDIS_REST_TOKEN=... node tools/check-store.js

   쓰는 것은 `__check:*` 키 하나뿐이고, 60초 뒤에 저절로 사라진다.
   아이가 쓴 글은 여기에도 저장되지 않는다.
   ========================================================================== */
'use strict';

const store = require('../server/lib/store');

const KEY = '__check:' + Date.now();

function line(ok, text) { console.log((ok ? '  OK  ' : '  --  ') + text); }

(async () => {
  console.log('');
  console.log('저장소 =', store.backend);

  if (store.backend !== 'redis') {
    line(false, 'UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN 가 없다');
    console.log('');
    console.log('  로컬 개발은 이대로도 된다. 운영 배포는 이대로 올리지 않는다 —');
    console.log('  docs/DEPLOY.md 의 환경변수 표를 본다.');
    console.log('');
    process.exit(1);
  }

  let fail = 0;
  try {
    const a = await store.incr(KEY, 60);
    line(a === 1, 'incr 로 1 이 됐다 — 받은 값 ' + a);
    if (a !== 1) fail++;

    const b = await store.incr(KEY, 60);
    line(b === 2, '같은 키를 또 세면 2 가 된다 — 받은 값 ' + b);
    if (b !== 2) fail++;

    const left = await store.ttl(KEY);
    line(left > 0 && left <= 60, '만료 시간이 걸려 있다 — ' + left + '초 남음');
    if (!(left > 0 && left <= 60)) fail++;

    await store.set(KEY + ':v', 'hello', 60);
    const v = await store.get(KEY + ':v');
    line(v === 'hello', 'set/get 이 같은 값을 돌려준다 — ' + JSON.stringify(v));
    if (v !== 'hello') fail++;

    await store.decr(KEY);
    const c = await store.get(KEY);
    line(String(c) === '1', 'decr 로 되돌아간다 (환불 경로) — 받은 값 ' + c);
    if (String(c) !== '1') fail++;
  } catch (e) {
    line(false, '호출이 실패했다 — ' + e.message);
    fail++;
  }

  console.log('');
  if (fail) {
    console.log('  실패 ' + fail + '개. URL 과 TOKEN 을 다시 본다.');
    console.log('  URL 은 https:// 로 시작하고 .upstash.io 로 끝난다. TOKEN 은 그 DB 의 REST 토큰이다.');
    console.log('');
    process.exit(1);
  }
  console.log('  전부 통과. 이 두 값을 베르셀 환경변수에 그대로 넣으면 된다.');
  console.log('  Production 과 Preview 양쪽에 넣는다.');
  console.log('');
})();
