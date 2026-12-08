/* ==========================================================================
   design-check.js — 유형의 구도·깊이·이미지 명시값을 화면에서 직접 잰다
   색만 맞추고 구도를 임의로 잡지 않았는지 숫자로 확인한다.
   사용: node server/server.js 를 띄운 뒤  node tools/design-check.js
   ========================================================================== */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8787/';

const rows = [];
function check(type, item, spec, got, pass) {
  rows.push({ type, item, spec, got, pass });
  console.log((pass ? '  ✓ ' : '  ✗ ') + type + ' ' + item + ' — 명시 ' + spec + ' / 실측 ' + got);
}
const near = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 0.5 : tol);

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await p.goto(BASE, { waitUntil: 'load' });
  await p.evaluate(() => {
    State.reset(); const g = State.get();
    g.seen.intro = true; g.stage = 4; g.stats = { understand: 2, memory: 2, honest: 2, skill: 1 };
    [1, 2, 3].forEach(n => { State.chap(n).cleared = true; });
    State.save();
  });
  await p.goto(BASE + '#home', { waitUntil: 'load' });
  // 진입 모션(0.5s pop-in)이 끝난 뒤에 잰다. 움직이는 중에 재면 scale 이 섞인다
  await p.waitForTimeout(1600);

  /* ===== T11 게임 화면 ================================================== */
  console.log('\nT11 게임 UI 엠블럼 — 홈 화면');

  const t11 = await p.evaluate(() => {
    const cluster = document.querySelector('.cluster');
    const em = document.querySelector('.cluster__emblem');
    const art = document.querySelector('.emblem__art');
    const stage = document.getElementById('stage');
    const cs = getComputedStyle(cluster);
    const stats = [...document.querySelectorAll('[class*="cluster__stat--"]')].map(n => {
      const r = n.getBoundingClientRect();
      return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
    });
    const er = em.getBoundingClientRect();
    const ar = art.getBoundingClientRect();
    const emStyle = getComputedStyle(document.querySelector('.emblem'));
    return {
      short: Math.min(window.innerWidth, parseFloat(getComputedStyle(document.documentElement)
        .getPropertyValue('--stage-w'))),
      emblemW: er.width, emblemH: er.height,
      artW: ar.width, artH: ar.height,
      emCx: er.left + er.width / 2, emCy: er.top + er.height / 2,
      stats,
      shadow: emStyle.boxShadow,
      border: emStyle.borderTopWidth + ' ' + emStyle.borderStyle,
      transform: emStyle.transform,
      stageW: stage.getBoundingClientRect().width,
      gridCols: cs.gridTemplateColumns,
      // 깊이 단계: 실제로 쓰인 서로 다른 그림자 값의 수
      // (z-index 는 한 부품 안의 앞뒤 순서라 깊이 단계가 아니다)
      // inset 은 테두리 대용이라 깊이 단계가 아니다. 띄우는 그림자만 센다
      shadows: [...document.querySelectorAll('#stage *')]
        .map(n => getComputedStyle(n).boxShadow)
        .filter(v => v && v !== 'none' && v.indexOf('inset') < 0)
        .filter((v, i, a) => a.indexOf(v) === i),
      // 그림자를 여러 겹 쌓은 요소 (anti_pattern: 외곽선·그림자 4중 스택)
      stacked: [...document.querySelectorAll('#stage *')]
        .filter(n => (getComputedStyle(n).boxShadow.match(/rgba?\(/g) || []).length > 2).length
    };
  });

  check('T11', '초점 엠블럼 = 단변의 40%', '40%',
        (t11.emblemW / t11.short * 100).toFixed(1) + '%',
        near(t11.emblemW / t11.short * 100, 40, 0.6));
  check('T11', '이미지 비율 1:1', '1:1',
        (t11.emblemW / t11.emblemH).toFixed(3) + ':1', near(t11.emblemW / t11.emblemH, 1, 0.01));
  check('T11', '피사체 = 프레임의 70%', '70%',
        (t11.artW / t11.emblemW * 100).toFixed(1) + '%',
        near(t11.artW / t11.emblemW * 100, 70, 0.6));
  check('T11', '그림자 y3 blur0 하드섀도우', 'y3 blur0', t11.shadow,
        /rgb[^)]*\)\s*0px 3px 0px 0px|0px 3px 0px/.test(t11.shadow));
  check('T11', '외곽선 한 겹 (3px solid)', '3px solid', t11.border,
        /^3px solid$/.test(t11.border.trim()));
  check('T11', '원근 없음 — 정면 평면', 'none', t11.transform,
        t11.transform === 'none' || t11.transform === 'matrix(1, 0, 0, 1, 0, 0)');
  check('T11', '레이어 2겹 — 그림자 단계 하나', '1단계',
        t11.shadows.length + '종: ' + t11.shadows.join(' | '), t11.shadows.length === 1);
  check('T11', '외곽선·그림자 4중 스택 없음', '0개', t11.stacked + '개', t11.stacked === 0);

  // 완전 좌우 대칭: 스탯 4개가 엠블럼 중심에 대해 등거리
  const d = t11.stats.map(s => Math.hypot(s.cx - t11.emCx, s.cy - t11.emCy));
  const sym = Math.abs(t11.stats[0].cx - t11.emCx) < 1 && Math.abs(t11.stats[3].cx - t11.emCx) < 1 &&
              Math.abs(Math.abs(t11.stats[1].cx - t11.emCx) - Math.abs(t11.stats[2].cx - t11.emCx)) < 1;
  check('T11', '완전 좌우 대칭 (스탯 4개 등거리)', '좌우 거울상',
        d.map(x => x.toFixed(0)).join('/') + 'px', sym);

  // 액센트 면적 10% 이하
  const accent = await p.evaluate(() => {
    const total = document.getElementById('stage').getBoundingClientRect();
    let a = 0;
    document.querySelectorAll('#stage *').forEach(n => {
      const c = getComputedStyle(n).backgroundColor;
      if (c === 'rgb(255, 201, 60)' || c === 'rgb(255, 77, 109)') {
        const r = n.getBoundingClientRect(); a += r.width * r.height;
      }
    });
    return { pct: a / (total.width * document.getElementById('stage').scrollHeight) * 100 };
  });
  check('T11', '액센트 면적 10% 이하', '≤10%', accent.pct.toFixed(1) + '%', accent.pct <= 10);

  /* ===== T19 안내 화면 ================================================== */
  console.log('\nT19 캐릭터 안내 — 소개 화면');
  await p.evaluate(() => App.go('intro', {}));
  await p.waitForTimeout(1600);

  const t19 = await p.evaluate(() => {
    const guide = document.querySelector('.guide');
    const ch = document.querySelector('.char');
    const art = document.querySelector('.char__art');
    const panel = document.querySelector('.panel');
    const gr = guide.getBoundingClientRect();
    const cr = ch.getBoundingClientRect();
    const ar = art.getBoundingClientRect();
    const pr = panel.getBoundingClientRect();
    return {
      guideW: gr.width, charW: cr.width, panelW: pr.width,
      charH: cr.height, artH: ar.height, artW: ar.width,
      panelW2: pr.width, panelH: pr.height,
      panelShadow: getComputedStyle(panel).boxShadow,
      charShadow: getComputedStyle(ch).boxShadow,
      bubbles: document.querySelectorAll('.bubble').length,
      // 캐릭터가 화면(패널)을 가리지 않는다
      overlaps: cr.right > pr.left + 0.5,
      bodyFont: parseFloat(getComputedStyle(document.querySelector('.panel p') ||
                document.querySelector('.panel')).fontSize),
      ovalShadow: !!document.querySelector('.char__shadow')
    };
  });

  const ratio = t19.charW / (t19.charW + t19.panelW) * 100;
  check('T19', '좌우 2분할 40:60', '40:60',
        ratio.toFixed(1) + ':' + (100 - ratio).toFixed(1), near(ratio, 40, 1.2));
  check('T19', '캐릭터 비율 2:3', '2:3',
        (t19.artW / t19.artH).toFixed(3), near(t19.artW / t19.artH, 2 / 3, 0.02));
  check('T19', '캐릭터는 높이의 70%', '70%',
        (t19.artH / t19.charH * 100).toFixed(1) + '%', near(t19.artH / t19.charH * 100, 70, 1.0));
  check('T19', '화면 9:16', '9:16',
        (t19.panelW2 / t19.panelH).toFixed(3), t19.panelW2 / t19.panelH <= 9 / 16 + 0.02);
  check('T19', '화면 그림자 y6 blur20 10%', 'y6 blur20 .10', t19.panelShadow,
        /0px 6px 20px/.test(t19.panelShadow) && /0\.1\)/.test(t19.panelShadow));
  check('T19', '캐릭터 아래 타원 그림자만', '타원 그림자',
        t19.ovalShadow ? '있음 (박스섀도우 ' + t19.charShadow + ')' : '없음',
        t19.ovalShadow && t19.charShadow === 'none');
  check('T19', '캐릭터가 화면을 가리지 않는다', '겹침 없음',
        t19.overlaps ? '겹침' : '겹침 없음', !t19.overlaps);
  check('T19', '말풍선 최대 2개', '≤2', t19.bubbles + '개', t19.bubbles <= 2);
  check('T19', '본문 13px 초과 (타깃과 모순 금지)', '>13px',
        t19.bodyFont + 'px', t19.bodyFont > 13);

  /* ===== 모션 — reduced-motion 에서 무한 루프가 꺼지는가 ================ */
  console.log('\n모션');
  const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const p2 = await ctx2.newPage();
  await p2.goto(BASE + '#intro', { waitUntil: 'load' });
  await p2.waitForTimeout(500);
  const anim = await p2.evaluate(() => {
    const out = [];
    document.querySelectorAll('#stage *').forEach(n => {
      const s = getComputedStyle(n);
      const cls = (typeof n.className === 'string' ? n.className : n.getAttribute('class')) || n.tagName;
      if (s.animationName !== 'none' && (s.animationIterationCount === 'infinite'))
        out.push(cls + ':' + s.animationName);
    });
    return out;
  });
  check('모션', 'reduced-motion 에서 무한 루프 꺼짐', '0개',
        anim.length + '개' + (anim.length ? ' (' + anim.join(',') + ')' : ''), anim.length === 0);

  const loops = await p.evaluate(() => {
    const out = [];
    document.querySelectorAll('#stage *').forEach(n => {
      const s = getComputedStyle(n);
      const cls = (typeof n.className === 'string' ? n.className : n.getAttribute('class')) || n.tagName;
      if (s.animationIterationCount === 'infinite') out.push(cls + ':' + s.animationName);
    });
    return out;
  });
  // T19 sequence 에 있는 둘만 허용한다 — 캐릭터 손짓(±6도), 지시 대상 버튼 링 펄스.
  // T11 의 sheen(1회)·pop(1회)과 전체 화면 플래시는 무한 루프가 아니어야 한다.
  check('모션', '무한 루프는 유형 sequence 에 있는 것만', '손짓 · 링 펄스',
        loops.length ? loops.join(', ') : '없음',
        loops.every(x => /t19-wave|t19-ring/.test(x)));

  await b.close();

  const fail = rows.filter(r => !r.pass);
  console.log('\n' + '-'.repeat(60));
  console.log('통과 ' + (rows.length - fail.length) + ' / ' + rows.length);
  require('fs').writeFileSync(process.env.OUT ?
    process.env.OUT + '/design.json' : '/tmp/design.json', JSON.stringify(rows, null, 2));
  if (fail.length) process.exit(1);
})().catch(e => { console.error('측정 중 오류:', e); process.exit(2); });
