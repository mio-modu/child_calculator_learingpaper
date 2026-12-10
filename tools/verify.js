/* ==========================================================================
   verify.js — 완료 기준 10개를 실제 브라우저에서 확인한다
   사용: node server/server.js & node server/server.js(8788, 전체상한 0) 를 띄운 뒤
        node tools/verify.js
   ========================================================================== */
const { chromium } = require('playwright');
const fs = require('fs');

const BASE = process.env.BASE || 'http://127.0.0.1:8787/';
const CAPPED = process.env.CAPPED || 'http://127.0.0.1:8788/api/assist';
const OUT = process.env.OUT || '/tmp/verify';

const results = [];
function mark(no, title, pass, note) {
  results.push({ no, title, pass, note: note || '' });
  console.log((pass ? '  ✓ ' : '  ✗ ') + no + ') ' + title + (note ? ' — ' + note : ''));
}

/* --- 문항 풀기 도우미 (테스트에서만 Quiz.render 를 감싼다) ---------------- */
const HOOK = () => {
  const orig = window.Quiz.render;
  window.Quiz.render = function (q) { window.__q = q; return orig.apply(this, arguments); };
};

async function answer(p, correct) {
  const q = await p.evaluate(() => window.__q);
  if (!q) throw new Error('문항을 찾지 못했다');
  if (q.type === 'mc' || q.type === 'judge') {
    const want = correct ? q.answer : (q.answer === 0 ? 1 : 0);
    await p.evaluate((txt) => {
      const b = [...document.querySelectorAll('.opt')]
        .find(n => n.textContent.replace(/^[가나다라마]/, '').trim() === txt.trim());
      b.click();
    }, q.options[want]);
  } else if (q.type === 'spot') {
    const bad = q.parts.findIndex(x => x.bad);
    const i = correct ? bad : (bad === 0 ? 1 : 0);
    await p.evaluate((i) => document.querySelectorAll('.spot button')[i].click(), i);
  } else if (q.type === 'order') {
    const seq = q.items.map((_, i) => i);
    const order = correct ? seq : seq.slice().reverse();
    for (const i of order) {
      await p.evaluate((t) => {
        const b = [...document.querySelectorAll('.order')][1]
          .querySelectorAll('button');
        [...b].find(n => n.textContent.includes(t)).click();
      }, q.items[i]);
      await p.waitForTimeout(60);
    }
  }
  await p.waitForTimeout(260);
  /* 평소 학습은 다시 고를 수 있다 — 일부러 틀린 뒤에도 문항이 그대로 열려 있다.
     그래서 정답까지 한 번 더 눌러 줘야 넘어간다. 복습 큐는 '한 번에 맞혔나'로
     정해지므로, 이렇게 눌러도 이 문항은 여전히 다시 볼 문제로 남는다. */
  if (!correct && await p.$('.q .again')) { await answer(p, true); return; }
  // 해설을 읽고 '다음' 을 눌러야 넘어간다 (평소 학습에는 멈추는 시간 제한이 없다)
  const next = await p.$('.q .btn-zone .btn');
  if (next) { await next.click(); await p.waitForTimeout(220); }
  else await p.waitForTimeout(1800);   // 보스전은 자동으로 넘어간다
}

async function primary(p) {
  await p.evaluate(() => {
    const t = [...document.querySelectorAll('#stage .btn-zone .btn')]
      .find(n => !n.classList.contains('btn--ghost') && !n.disabled);
    if (t) t.click();
  });
}

async function clickText(p, sel, text) {
  await p.evaluate(([sel, text]) => {
    const b = [...document.querySelectorAll(sel)].find(n => n.textContent.includes(text));
    if (b) b.click();
  }, [sel, text]);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { window.__hookReady = true; });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });

  await p.goto(BASE, { waitUntil: 'load' });
  await p.evaluate(HOOK);

  /* ===== 1) 1장을 처음부터 끝까지 + 조수가 눈에 보이게 달라진다 ========= */
  await p.evaluate(() => { State.reset(); State.get().seen.intro = true; State.save(); });
  await p.goto(BASE + '#home', { waitUntil: 'load' });
  await p.evaluate(HOOK);
  const artBefore = await p.evaluate(() => document.querySelector('.emblem__art').innerHTML);
  const stageBefore = await p.evaluate(() => State.get().stage);
  await clickText(p, '.chap', '1장');
  await p.waitForTimeout(300);

  const steps = await p.evaluate(() => Chapters.content(1).steps.length);
  const noteLines = [];                       // 마디마다 수첩 줄이 하나씩 늘어야 한다
  for (let s = 0; s < steps; s++) {
    await clickText(p, '.btn', '문제 풀기');
    await p.waitForTimeout(250);
    const n = await p.evaluate((s) => Chapters.content(1).steps[s].qids.length, s);
    for (let i = 0; i < n; i++) await answer(p, true);
    noteLines.push(await p.locator('#stage .rec li').count());
    await clickText(p, '.btn', s === steps - 1 ? '보스전으로' : '다음 마디');
    await p.waitForTimeout(260);
  }
  const atGate = await p.textContent('.card h2');
  mark(1.1, '1장 마디 7개를 끝까지 지났다', /시험|보스|말 알아듣기/.test(atGate), atGate.trim());

  /* 마디마다 보상이 있어야 한다 — 장 단위로만 주면 네 문항 내내 아무 일도 안 일어난다 */
  const notesOk = noteLines.every((v, i) => v === i + 1);
  mark(12.1, '마디를 지날 때마다 조수 수첩에 한 줄이 늘어난다',
       notesOk, '회차별 줄 수 ' + noteLines.join('→'));

  const missing = await p.evaluate(() => {
    const out = [];
    [1, 2, 3, 4, 5].forEach((n) => {
      (Chapters.content(n).steps || []).forEach((s) => { if (!s.note) out.push(s.id); });
    });
    return out;
  });
  const stepTotal = await p.evaluate(() =>
    [1, 2, 3, 4, 5].reduce((a, n) => a + Chapters.content(n).steps.length, 0));
  mark(12.2, '1~5장 모든 마디에 수첩 한 줄이 있다',
       missing.length === 0, missing.length ? '빠진 마디 ' + missing.join(', ')
                                            : stepTotal + '개 마디 전부 있음');

  /* ===== 2) 보스전: 시간이 흐르고, 실패해도 보스전만 다시 =============== */
  await clickText(p, '.btn', '보스전 시작');
  await p.waitForTimeout(600);
  const t1 = await p.textContent('.timer__num');
  await p.waitForTimeout(2200);
  const t2 = await p.textContent('.timer__num');
  mark(2.1, '보스전에서 시간이 흐른다', parseInt(t1) > parseInt(t2), t1.trim() + ' → ' + t2.trim());

  // 일부러 다 틀려서 실패시킨다
  const bossN = await p.evaluate(() => Chapters.content(1).boss.qids.length);
  for (let i = 0; i < bossN; i++) await answer(p, false);
  await p.waitForTimeout(700);
  const failTxt = await p.textContent('#stage');
  const canRetry = await p.evaluate(() =>
    [...document.querySelectorAll('.btn')].some(n => /다시/.test(n.textContent)));
  const progressKept = await p.evaluate(() => State.chap(1).steps.length);
  mark(2.2, '실패해도 보스전만 다시 할 수 있다 (마디 진행 유지)',
       canRetry && progressKept === 7, '마디 ' + progressKept + '/7 유지');

  // 다시 들어가 통과시킨다
  await clickText(p, '.btn', '다시');
  await p.waitForTimeout(500);
  for (let i = 0; i < bossN; i++) await answer(p, true);
  await p.waitForTimeout(1200);
  const stageAfter = await p.evaluate(() => State.get().stage);
  const bodyTxt = await p.textContent('#stage');
  const opened = /새로 할 수 있는 일|할 수 있게|열렸/.test(bodyTxt);
  await p.screenshot({ path: OUT + '/1-levelup.png', fullPage: true });
  mark(1.2, '깨면 조수가 눈에 보이게 달라진다',
       stageAfter > stageBefore && opened, '단계 ' + stageBefore + ' → ' + stageAfter);

  await clickText(p, '.btn', '확인');
  await p.waitForTimeout(400);
  if (!(await p.$('.chapters'))) { await p.evaluate(() => App.go('home')); await p.waitForTimeout(300); }
  const artAfter = await p.evaluate(() => document.querySelector('.emblem__art').innerHTML);
  mark(1.3, '조수의 모습 자체가 바뀐다', artBefore !== artAfter,
       artBefore === artAfter ? '그림이 같다' : '그림이 달라졌다');

  /* ===== 3) 틀린 문항이 복습 큐에 들어가고 다시 나온다 ================== */
  const qCount = await p.evaluate(() => State.reviewCount());
  await p.evaluate(() => { State.get().debugOffset = 0; State.save(); });
  // 2장 첫 마디에서 한 문제를 일부러 틀린다
  await clickText(p, '.chap', '2장');
  await p.waitForTimeout(300);
  await clickText(p, '.btn', '문제 풀기');
  await p.waitForTimeout(250);
  await answer(p, false);
  const after = await p.evaluate(() => State.reviewCount());
  mark(3.1, '틀린 문항이 복습 큐에 들어간다', after === qCount + 1, qCount + '개 → ' + after + '개');

  const dueNow = await p.evaluate(() => State.dueReviews().length);
  await p.evaluate(() => { State.get().debugOffset = 3 * 86400000; State.save(); });
  const dueLater = await p.evaluate(() => State.dueReviews().length);
  mark(3.2, '바로는 안 나오고 며칠 뒤에 다시 나온다', dueNow === 0 && dueLater >= 1,
       '지금 ' + dueNow + '개 · 3일 뒤 ' + dueLater + '개');

  await p.evaluate(() => App.go('review', {}));
  await p.waitForTimeout(400);
  await p.evaluate(HOOK);
  const beforeFix = await p.evaluate(() => State.reviewCount());
  await answer(p, true);
  await p.waitForTimeout(400);
  const afterFix = await p.evaluate(() => State.reviewCount());
  mark(3.3, '복습에서 맞히면 큐에서 빠진다', afterFix === beforeFix - 1,
       beforeFix + '개 → ' + afterFix + '개');

  /* ===== 4) 3장 입장 시 결제 안내 → 결제 후 3~7장이 열린다 ============== */
  await p.evaluate(() => {
    State.get().debugOffset = 0;
    [1, 2].forEach(n => { State.chap(n).cleared = true; State.chap(n).boss.cleared = true; });
    State.save(); App.go('home');
  });
  await p.waitForTimeout(300);
  await clickText(p, '.chap', '3장');
  await p.waitForTimeout(400);
  const payTxt = (await p.textContent('body')).replace(/\s+/g, ' ');
  const hasPrice = /5,900원/.test(payTxt);
  const once = /한 번만/.test(payTxt);
  // 정기결제·광고·확률형을 실제로 파는 문구가 있는지 본다 ("구독 아님"은 올바른 문구다)
  // 정기결제를 실제로 파는 문구가 있는지만 본다.
  // "구독, 광고, 뽑기 보상이 없어요" 는 금지 대상이 아니라 지켜야 할 문구다.
  const noSub = !/매달|다달이|자동 갱신|자동 결제|무료 체험 후/.test(payTxt)
                && /구독 아님|구독이 아닙니다|뽑기 보상이 없/.test(payTxt);
  await p.screenshot({ path: OUT + '/4-unlock.png', fullPage: true });
  mark(4.1, '3장 입장 시 결제 안내가 뜬다 (1회 결제·구독 없음)', hasPrice && once && noSub,
       !hasPrice ? '가격 표시 없음' : !once ? '1회 결제 문구 없음'
         : !noSub ? ('정기결제성 문구: ' + (payTxt.match(/매달|다달이|자동 갱신|자동 결제|광고 보|뽑기|확률형/) || [''])[0])
         : '5,900원 · 한 번만 내면 끝');

  const sheetGone = await p.evaluate(() => {
    const bk = document.querySelector('.backdrop');
    if (!bk) return 'none';
    const later = [...bk.querySelectorAll('button')].find(n => /나중에/.test(n.textContent));
    if (later) { later.click(); return 'closed'; }
    return 'stuck';
  });
  await p.waitForTimeout(350);
  mark(4.3, '안내 시트를 닫으면 화면으로 돌아간다',
       sheetGone === 'closed' && (await p.locator('.backdrop').count()) === 0, sheetGone);

  await p.evaluate(() => State.unlock('verify'));
  await p.evaluate(() => App.go('home'));
  await p.waitForTimeout(300);
  const openAll = await p.evaluate(() => [3, 4, 5, 6, 7].map(n => State.lockReason(n)));
  mark(4.2, '결제 후 3~7장이 열린다 (앞 장만 남는다)',
       openAll[0] === null && openAll.slice(1).every(r => r === 'prev'),
       JSON.stringify(openAll));

  /* ===== 5) 6장 조립은 캐시에서, 자유 입력은 횟수가 준다 ================ */
  await p.evaluate(() => {
    [3, 4, 5].forEach(n => { State.chap(n).cleared = true; State.chap(n).boss.cleared = true; });
    State.save(); App.go('ch6', {});
  });
  await p.waitForTimeout(300);
  await clickText(p, '.btn', '미션 시작');
  await p.waitForTimeout(250);
  await primary(p);
  await p.waitForTimeout(250);
  const src1 = await p.textContent('.result .src');
  await primary(p);
  await p.waitForTimeout(250);
  const src2 = await p.textContent('.result .src');
  mark(5.1, '같은 조합을 다시 시키면 캐시에서 나온다 (호출 0회)',
       /기기에서 만듦/.test(src1) && /캐시에서 꺼냄/.test(src2), src1.trim() + ' → ' + src2.trim());

  // 자유 조립 화면까지 미션 세 개를 통과한다
  for (let m = 0; m < 3; m++) {
    await p.waitForSelector('.slots');
    let ok = await p.$('.btn--ghost');
    if (!ok) {
      await primary(p); await p.waitForTimeout(240);
      ok = await p.$('.btn--ghost');
    }
    if (!ok) {
      const chips = await p.$$('.slot:nth-child(2) .chip');
      for (let k = 0; k < chips.length; k++) {
        await chips[k].click(); await p.waitForTimeout(80);
        await primary(p); await p.waitForTimeout(220);
        if (await p.$('.btn--ghost')) break;
      }
    }
    await clickText(p, '.btn--ghost', '이걸로 할래');
    await p.waitForTimeout(300);
  }
  const where = await p.textContent('.card h2');
  const taN = await p.locator('.ta').count();
  if (!taN) {
    await p.screenshot({ path: OUT + '/5-stuck.png', fullPage: true });
    console.log('    (진단) 현재 화면:', where.trim(), '| .ta', taN,
                '| unlocked', await p.evaluate(() => State.get().unlocked));
  }
  const left0 = await p.evaluate(() => State.freeInputLeft());
  // 캐시에 걸리면 횟수를 깎지 않는 것이 정상이므로, 검사할 때는 매번 다른 글을 보낸다
  const nonce = '같은 반 친구에게 줄 청소 당번 안내를 친절하게 세 줄 써 줘 (' + Date.now() + ')';
  let apiStatus = 0, apiBody = '';
  p.on('response', async r => {
    if (r.url().includes('/api/assist')) {
      apiStatus = r.status();
      try { apiBody = (await r.text()).slice(0, 160); } catch (e) {}
    }
  });
  await p.fill('.ta', nonce);
  await clickText(p, '.card .btn', '조수에게 보내기');
  await p.waitForTimeout(12000);
  const left1 = await p.evaluate(() => State.freeInputLeft());
  const shown = await p.textContent('.left b');
  await p.screenshot({ path: OUT + '/5-ch6.png', fullPage: true });
  mark(5.2, '자유 입력 남은 횟수가 줄고 화면에 상시 보인다',
       left1 === left0 - 1 && shown.trim() === String(left1),
       left1 === left0 - 1 ? left0 + '회 → ' + left1 + '회'
                           : 'HTTP ' + apiStatus + ' ' + apiBody);

  /* ===== 6) 전체 하루 상한에 닿으면 기능이 멈추고 안내가 뜬다 =========== */
  const p2 = await ctx.newPage();
  await p2.addInitScript((ep) => { window.ASSIST_ENDPOINT = ep; }, CAPPED);
  await p2.goto(BASE + '#home', { waitUntil: 'load' });
  await p2.evaluate(() => {
    State.load(); const g = State.get();
    g.unlocked = true; g.seen.intro = true;
    [1, 2, 3, 4, 5].forEach(n => { State.chap(n).cleared = true; });
    State.save();
  });
  const capped = await p2.evaluate(async () => {
    const before = State.freeInputLeft();
    const r = await Assist.ask('안내문 한 줄만 써 줘 (' + Date.now() + ')');
    return { ok: r.ok, code: r.code, message: r.message, left: r.left, before: before };
  });
  mark(6.1, '전체 하루 상한에 닿으면 멈추고 "오늘 실습이 마감됐습니다" 가 뜬다',
       !capped.ok && capped.code === 'daily_closed' && /오늘 실습이 마감됐습니다/.test(capped.message),
       capped.message);
  mark(6.2, '막혔을 때 남은 횟수를 깎지 않는다', capped.left === capped.before,
       capped.before + '회 그대로 ' + capped.left + '회');
  await p2.close();

  /* ===== 7) 7장을 끝내면 기획서 한 장이 이미지로 저장된다 =============== */
  let apiCalls = 0;
  p.on('request', r => { if (r.url().includes('/api/')) apiCalls++; });
  await p.evaluate(() => { State.chap(6).cleared = true; State.save(); App.go('ch7', {}); });
  await p.waitForTimeout(300);
  await clickText(p, '.btn', '시작하기');
  await p.waitForTimeout(250);
  await p.click('.chips .chip');                                   // 1칸
  await clickText(p, '.btn', '다음 칸'); await p.waitForTimeout(220);
  await p.click('.chips .chip');                                   // 2칸
  await clickText(p, '.btn', '다음 칸'); await p.waitForTimeout(220);
  for (let i = 1; i <= 5; i++) {                                   // 3칸
    await p.click(`.slot .chips .chip:nth-child(${i})`); await p.waitForTimeout(100);
  }
  const ins = p.locator('.slot input.ta');
  const sample = ['내일 준비물', '우리 반 캐릭터', '준비물 적기', '저장하기', '내가 적은 것'];
  for (let i = 0; i < sample.length; i++) await ins.nth(i).fill(sample[i]);
  await clickText(p, '.btn', '다음 칸'); await p.waitForTimeout(250);
  for (let i = 1; i <= 3; i++) {                                   // 4칸
    await p.click(`.slot .chips .chip:nth-child(${i})`); await p.waitForTimeout(90);
  }
  await clickText(p, '.btn', '다음 칸'); await p.waitForTimeout(250);
  const nChecks = await p.locator('.slots .chap').count();         // 5칸
  for (let i = 1; i <= nChecks; i++) {
    await p.locator('.slots .chap').nth(i - 1).click();
    await p.waitForTimeout(90);
  }
  await clickText(p, '.btn', '기획서 만들기'); await p.waitForTimeout(400);
  await p.fill('input.ta', '우리 반 준비물');
  await p.fill('textarea.ta', '동생들이 아침에 안 헤맸으면 좋겠어');
  await p.waitForTimeout(500);
  const dl = p.waitForEvent('download', { timeout: 6000 }).catch(() => null);
  await clickText(p, '.btn', '그림으로 저장하기');
  const got = await dl;
  if (got) await got.saveAs(OUT + '/7-plan.png');
  const sheetTxt = await p.evaluate(() => {
    const c = document.querySelector('canvas');
    return { w: c.width, h: c.height };
  });
  mark(7.1, '7장을 끝내면 기획서 한 장이 이미지로 저장된다',
       !!got && sheetTxt.w === 1080, got ? got.suggestedFilename() + ' (' + sheetTxt.w + '×' + sheetTxt.h + ')' : '저장 실패');
  mark(7.2, '7장에서 외부 호출이 없다', apiCalls === 0, apiCalls + '회');

  /* ===== 11) 8장 숙제 도우미 ===========================================
     1장~7장과 달리 반복해서 쓰는 장이다. 쓸수록 조립 칸이 실제로 늘어나야 한다. */
  const ch8Before = apiCalls;
  await p.evaluate(() => App.go('ch8', {}));
  await p.waitForTimeout(260);
  const promise8 = await p.textContent('#stage .asm__s');
  mark(11.1, '8장이 "대신 해 주지 않는다"를 먼저 말한다',
       /대신 해 주지 않/.test(promise8 || ''), (promise8 || '').trim());

  /* 자유 입력 칸이 하나도 없어야 한다 — 아이가 쓴 글을 아예 받지 않는다 */
  const writable = await p.evaluate(() =>
    document.querySelectorAll('#stage textarea, #stage input, #stage [contenteditable]').length);

  const slotCounts = [];
  for (let run = 1; run <= 7; run++) {
    await p.evaluate(() => App.go('ch8', {}));
    await p.waitForTimeout(220);
    await primary(p);                                  // 쪼개기 시작
    await p.waitForTimeout(220);
    slotCounts.push(await p.locator('#stage .slot').count());
    await p.locator('#stage .tiles .tile').nth(run % 6).click();
    await p.waitForTimeout(120);
    const rows = await p.locator('#stage .slot .chips').count();
    for (let i = 0; i < rows; i++) {
      await p.locator('#stage .slot .chips').nth(i).locator('.chip').first().click();
      await p.waitForTimeout(80);
    }
    await primary(p);                                  // 쪼개 줘
    await p.waitForTimeout(260);
    const blks = await p.locator('#stage .blk').count();
    for (let i = 0; i < blks; i++) {
      await p.locator('#stage .blk').nth(i).click();
      await p.waitForTimeout(300);
    }
    await primary(p);                                  // 다 했어!
    await p.waitForTimeout(280);
    if (run === 1) {
      await primary(p);                                // 조수 보러 가기 → 레벨업
      await p.waitForTimeout(420);
    }
  }
  const after8 = await p.evaluate(() => ({
    stage: State.get().stage,
    title: Growth.stageInfo(State.get().stage).title,
    runs: State.ch8Runs(),
    skills: State.ch8Skills().length,
    logged: State.ch8Log().length
  }));

  mark(11.2, '8장을 처음 끝내면 조수가 8단계로 바뀐다',
       after8.stage === 8, after8.stage + '단계 · ' + after8.title.replace('{name}', '조수'));
  mark(11.3, '쓸수록 조립 칸이 늘어난다 (칸이 실제로 생긴다)',
       slotCounts[0] === 2 && slotCounts[6] === 5 &&
       slotCounts.every((n, i) => i === 0 || n >= slotCounts[i - 1]),
       '회차별 칸 ' + slotCounts.join('→'));
  mark(11.4, '7번 쓰면 AI 쓰는 법 일곱 가지가 전부 열린다',
       after8.runs === 7 && after8.skills === 7, '숙제 ' + after8.runs + '건 · 기술 ' + after8.skills + '개');
  mark(11.5, '8장은 외부 AI 를 한 번도 부르지 않는다',
       apiCalls - ch8Before === 0, (apiCalls - ch8Before) + '회');
  mark(11.6, '8장은 아이가 쓴 글을 받지 않는다 (입력 칸 0개)',
       writable === 0, '입력 칸 ' + writable + '개 · 기록 ' + after8.logged + '줄은 기기 안에만');

  /* ===== 8) 껐다 켜도 진행이 남는다 ===================================== */
  const snap = await p.evaluate(() => ({
    stage: State.get().stage, stats: State.get().stats,
    ch1: State.chap(1).cleared, plan: State.get().ch7.data.title,
    left: State.freeInputLeft(), review: State.reviewCount(),
    ch8: [State.ch8Runs(), State.ch8Skills().join(',')]
  }));
  await p.goto(BASE, { waitUntil: 'load' });   // 새로 연 것과 같다
  await p.waitForTimeout(400);
  const snap2 = await p.evaluate(() => ({
    stage: State.get().stage, stats: State.get().stats,
    ch1: State.chap(1).cleared, plan: State.get().ch7.data.title,
    left: State.freeInputLeft(), review: State.reviewCount(),
    ch8: [State.ch8Runs(), State.ch8Skills().join(',')]
  }));
  mark(8.1, '앱을 껐다 켜도 진행이 남아 있다',
       JSON.stringify(snap) === JSON.stringify(snap2),
       '단계 ' + snap2.stage + ' · 자유입력 ' + snap2.left + '회 · 복습 ' + snap2.review + '개');

  /* ===== 9) 휴대폰 세로 화면에서 글자가 잘리지 않는다 =================== */
  const screens = ['home', 'ch6', 'ch7', 'ch8', 'review', 'unlock', 'guardian', 'intro'];
  const bad = [];
  for (const wdt of [320, 360, 390, 430]) {
    await p.setViewportSize({ width: wdt, height: 844 });
    for (const s of screens) {
      await p.evaluate((s) => App.go(s, {}), s);
      await p.waitForTimeout(220);
      const over = await p.evaluate(() => {
        const out = [];
        document.querySelectorAll('#stage *').forEach(n => {
          const r = n.getBoundingClientRect();
          // 화면 밖으로 나간 것
          if (r.width > 0 && (r.left < -0.5 || r.right > window.innerWidth + 0.5)) out.push(n.className);
          // 상자 안에서 실제로 잘려 나가는 것 (넘쳐도 보이는 것은 잘린 게 아니다)
          const ov = getComputedStyle(n).overflowX;
          if ((ov === 'hidden' || ov === 'clip' || ov === 'scroll') && n.scrollWidth > n.clientWidth + 1) {
            out.push('잘림:' + n.className);
          }
        });
        return { out: out.slice(0, 3), hscroll: document.documentElement.scrollWidth > window.innerWidth };
      });
      if (over.out.length || over.hscroll) bad.push(wdt + 'px ' + s + ' → ' + JSON.stringify(over));
    }
  }
  await p.setViewportSize({ width: 320, height: 844 });
  await p.evaluate(() => App.go('home', {}));
  await p.waitForTimeout(250);
  await p.screenshot({ path: OUT + '/9-320.png', fullPage: true });
  mark(9.1, '세로 화면 320~430px 에서 글자가 잘리지 않는다', bad.length === 0,
       bad.length ? bad.slice(0, 2).join(' / ') : '8개 화면 × 4가지 폭 모두 통과');

  mark(0, '콘솔 오류 없음', errs.length === 0, errs.length ? errs.slice(0, 2).join(' / ') : '없음');

  await b.close();

  const fail = results.filter(r => !r.pass);
  console.log('\n' + '-'.repeat(60));
  console.log('통과 ' + (results.length - fail.length) + ' / ' + results.length);
  fs.writeFileSync(OUT + '/result.json', JSON.stringify(results, null, 2));
  if (fail.length) { console.log('실패:', fail.map(f => f.no).join(', ')); process.exit(1); }
})().catch(e => { console.error('검증 중 오류:', e); process.exit(2); });
