/* ==========================================================================
   state.js — 진행 저장
   --------------------------------------------------------------------------
   로그인 없이 시작한다. 진행은 기기에만 둔다.
   이름·생년월일·학교·연락처를 묻지 않는다. 서버로 보내는 진행 데이터도 없다.
   기기를 바꿀 때만 복구 코드를 쓴다 (사용자가 직접 복사해 옮기는 문자열).
   ========================================================================== */
(function (w) {
  'use strict';

  var KEY = 'mori.save.v1';
  var FREE_CHAPTERS = [1, 2];          // 무료: 1·2장 전체 + 복습
  var PAID_CHAPTERS = [3, 4, 5, 6, 7, 8]; // 1회 결제로 전부 해금. 8장도 같은 결제에 들어간다
  var FREE_INPUT_START = 50;           // 자유 입력 초기값. 무한 제공은 하지 않는다

  function blank() {
    return {
      v: 1,
      createdAt: Date.now(),
      name: '모리',
      unlocked: false,
      stage: 0,
      stats: { understand: 0, memory: 0, honest: 0, skill: 0 },
      ch: {},
      review: [],
      ch6: { left: FREE_INPUT_START, log: [], cache: {} },
      ch7: { step: 0, data: {}, done: false },
      /* 8장은 반복해서 쓴다. runs 는 끝낸 숙제 건수, skills 는 그래서 열린 기술 */
      ch8: { runs: 0, skills: [], log: [] },
      seen: { intro: false, levelup: {} },
      debugOffset: 0
    };
  }

  function chBlank() {
    return { steps: [], q: {}, best: {}, boss: { cleared: false, tries: 0, bestLeft: null }, cleared: false };
  }

  var s = null;

  function load() {
    try {
      var raw = w.localStorage.getItem(KEY);
      s = raw ? JSON.parse(raw) : blank();
    } catch (e) { s = blank(); }
    if (!s || s.v !== 1) s = blank();
    // 누락 필드 보강 (버전 올릴 때 안전하게)
    var b = blank();
    Object.keys(b).forEach(function (k) { if (s[k] === undefined) s[k] = b[k]; });
    if (!s.ch6.cache) s.ch6.cache = {};
    if (!s.ch6.log) s.ch6.log = [];
    if (!s.ch8.skills) s.ch8.skills = [];
    if (!s.ch8.log) s.ch8.log = [];
    return s;
  }

  function save() {
    try { w.localStorage.setItem(KEY, JSON.stringify(s)); }
    catch (e) { /* 저장 공간이 없으면 조용히 넘긴다. 진행은 화면에 남아 있다 */ }
    return s;
  }

  function get() { if (!s) load(); return s; }
  function now() { return Date.now() + (get().debugOffset || 0); }

  function chap(n) {
    var g = get();
    if (!g.ch[n]) g.ch[n] = chBlank();
    return g.ch[n];
  }

  /* --- 마디 점수 ----------------------------------------------------------
     마디를 다시 풀 수 있는 이유를 만든다. 지난 점수를 넘으면 그게 보상이다.
     이것은 경험치가 아니다 — 성장(외형·대사·능력)은 그대로 장 단위다. */
  function stepScore(n, stepId, pts) {
    var c = chap(n);
    if (!c.best) c.best = {};
    var was = c.best[stepId] | 0;
    var isNew = pts > was;
    if (isNew) c.best[stepId] = pts;
    save();
    return { best: c.best[stepId] | 0, was: was, isNew: isNew && was > 0, first: was === 0 };
  }

  /* --- 해금 ------------------------------------------------------------- */
  function isFree(n) { return FREE_CHAPTERS.indexOf(n | 0) >= 0; }
  function isPaid(n) { return PAID_CHAPTERS.indexOf(n | 0) >= 0; }
  function needsUnlock(n) { return isPaid(n) && !get().unlocked; }

  function isOpen(n) {
    n = n | 0;
    if (n === 1) return true;
    if (needsUnlock(n)) return false;
    return !!chap(n - 1).cleared;
  }
  /* 앞 장을 아직 안 깼을 때와 결제가 안 됐을 때를 구분해서 안내한다 */
  function lockReason(n) {
    n = n | 0;
    if (n === 1) return null;
    if (!chap(n - 1).cleared) return 'prev';
    if (needsUnlock(n)) return 'pay';
    return null;
  }

  function unlock(receipt) {
    var g = get();
    g.unlocked = true;
    g.unlockedAt = Date.now();
    g.receipt = receipt || null;   // 영수증 식별자만. 개인정보는 담지 않는다
    return save();
  }

  /* --- 문항 결과 --------------------------------------------------------- */
  function answer(chapterNo, qid, correct) {
    var c = chap(chapterNo);
    c.q[qid] = c.q[qid] || { ok: 0, no: 0 };
    if (correct) { c.q[qid].ok++; removeReview(qid); }
    else { c.q[qid].no++; pushReview(qid, chapterNo); }
    save();
  }

  function stepDone(chapterNo, stepId) {
    var c = chap(chapterNo);
    if (c.steps.indexOf(stepId) < 0) c.steps.push(stepId);
    save();
  }

  /* --- 복습 큐 -----------------------------------------------------------
     틀리면 2일 뒤, 또 틀리면 3일 뒤. 맞히면 큐에서 빠진다. */
  var DAY = 86400000;
  function pushReview(qid, chapterNo) {
    var g = get();
    var hit = null;
    for (var i = 0; i < g.review.length; i++) if (g.review[i].qid === qid) hit = g.review[i];
    if (hit) { hit.round = (hit.round | 0) + 1; hit.due = now() + DAY * 3; }
    else g.review.push({ qid: qid, ch: chapterNo | 0, round: 1, due: now() + DAY * 2 });
  }
  function removeReview(qid) {
    var g = get();
    g.review = g.review.filter(function (r) { return r.qid !== qid; });
  }
  function dueReviews() {
    var t = now();
    return get().review.filter(function (r) { return r.due <= t; });
  }
  function reviewCount() { return get().review.length; }

  /* --- 장 클리어 → 성장 --------------------------------------------------
     반환값으로 '무엇이 새로 열렸는지'를 알려 준다. 숫자가 아니라 능력 문장이다. */
  function clearChapter(n) {
    n = n | 0;
    var g = get();
    var c = chap(n);
    var before = JSON.parse(JSON.stringify(g.stats));
    var beforeStage = g.stage;
    var first = !c.cleared;

    c.cleared = true;
    c.boss.cleared = true;

    if (first) {
      var gain = (w.Growth && w.Growth.CHAPTER_GAIN[n]) || {};
      Object.keys(gain).forEach(function (k) {
        g.stats[k] = Math.min(4, (g.stats[k] | 0) + gain[k]);
      });
      var top = (w.Growth && w.Growth.MAX_STAGE) || 7;
      g.stage = Math.min(top, Math.max(g.stage, n));
    }
    save();

    var opened = [];
    if (w.Growth) {
      w.Growth.STATS.forEach(function (st) {
        var a = before[st.key] | 0, b = g.stats[st.key] | 0;
        for (var i = a; i < b; i++) opened.push({ stat: st.label, text: st.steps[i] });
      });
      /* 8장은 상태값이 아니라 기술이 열린다. 레벨업 화면이 빈손으로 뜨지 않게 같이 넘긴다 */
      if (first && n === 8) {
        (w.Growth.EXTRA || []).forEach(function (e) {
          if (g.ch8.skills.indexOf(e.key) >= 0) opened.push({ stat: 'AI 쓰는 법', text: e.text });
        });
      }
    }
    return { first: first, beforeStage: beforeStage, stage: g.stage, opened: opened, stats: g.stats };
  }

  /* --- 보스전 ------------------------------------------------------------ */
  function bossTry(n) { var c = chap(n); c.boss.tries++; save(); return c.boss.tries; }
  function bossResult(n, cleared, leftSec) {
    var c = chap(n);
    if (cleared) {
      c.boss.cleared = true;
      if (c.boss.bestLeft == null || leftSec > c.boss.bestLeft) c.boss.bestLeft = leftSec;
    }
    save();
  }

  /* --- 6장 --------------------------------------------------------------- */
  function ch6CacheGet(key) { return get().ch6.cache[key] || null; }
  function ch6CacheSet(key, val) { get().ch6.cache[key] = val; save(); }
  function ch6Log(entry) {
    var g = get();
    g.ch6.log.push(entry);
    if (g.ch6.log.length > 200) g.ch6.log.splice(0, g.ch6.log.length - 200);
    save();
  }
  function freeInputLeft() { return get().ch6.left | 0; }
  function useFreeInput() {
    var g = get();
    if ((g.ch6.left | 0) <= 0) return false;
    g.ch6.left = (g.ch6.left | 0) - 1;
    save();
    return true;
  }

  /* --- 7장 --------------------------------------------------------------- */
  function ch7Set(patch) {
    var g = get();
    Object.keys(patch).forEach(function (k) { g.ch7.data[k] = patch[k]; });
    save();
  }
  function ch7Step(i) { get().ch7.step = i | 0; save(); }
  function ch7Done() { get().ch7.done = true; save(); }

  /* --- 8장 ---------------------------------------------------------------
     숙제 한 건을 끝낼 때마다 runs 가 1 오르고, 그 수에 닿은 기술이 열린다.
     확률이 없다. 같은 횟수면 누구에게나 같은 것이 열린다.

     entry 에 아이가 쓴 글은 넣지 않는다 — 고른 칸의 id 와 걸음 수만 남긴다.
     이 기록은 기기 밖으로 나가지 않는다. */
  function ch8Finish(entry) {
    var g = get();
    g.ch8.runs = (g.ch8.runs | 0) + 1;
    g.ch8.log.push(entry || {});
    if (g.ch8.log.length > 60) g.ch8.log.splice(0, g.ch8.log.length - 60);

    var opened = [];
    ((w.Growth && w.Growth.EXTRA) || []).forEach(function (e) {
      if (g.ch8.runs >= e.need && g.ch8.skills.indexOf(e.key) < 0) {
        g.ch8.skills.push(e.key);
        opened.push(e);
      }
    });
    save();
    return { runs: g.ch8.runs, opened: opened };
  }
  function ch8Runs() { return get().ch8.runs | 0; }
  function ch8Skills() { return get().ch8.skills.slice(); }
  function ch8Has(key) { return get().ch8.skills.indexOf(key) >= 0; }
  function ch8Log() { return get().ch8.log.slice(); }

  /* --- 복구 코드 ---------------------------------------------------------
     기기를 바꿀 때만 쓴다. 서버로 보내지 않는다. 사용자가 복사해 옮긴다. */
  function pack() {
    var g = get();
    var o = {
      v: 1, n: g.name, u: g.unlocked ? 1 : 0, g: g.stage,
      s: [g.stats.understand, g.stats.memory, g.stats.honest, g.stats.skill],
      c: {}, r: g.review.map(function (r) { return [r.qid, r.ch, r.round, Math.round(r.due / 60000)]; }),
      l: g.ch6.left, p: g.ch7,
      /* 8장 — 건수와 열린 기술만. 아이가 쓴 글은 코드에도 안 들어간다 */
      h: [g.ch8.runs | 0, g.ch8.skills]
    };
    Object.keys(g.ch).forEach(function (k) {
      var c = g.ch[k];
      o.c[k] = [c.cleared ? 1 : 0, c.steps, Object.keys(c.q), c.boss.tries | 0];
    });
    return o;
  }
  function exportCode() {
    var json = JSON.stringify(pack());
    var b64 = w.btoa(unescape(encodeURIComponent(json)))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return b64.replace(/(.{5})/g, '$1-').replace(/-$/, '');
  }
  function importCode(code) {
    try {
      // 코드에 넣은 '-' 는 눈으로 끊어 읽기 위한 구분자다. 지우고 복원한다
      var b64 = String(code).replace(/\s/g, '').split('-').join('').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      var json = decodeURIComponent(escape(w.atob(b64)));
      var o = JSON.parse(json);
      if (!o || o.v !== 1) return false;
      var g = blank();
      g.name = o.n || '모리';
      g.unlocked = !!o.u;
      g.stage = o.g | 0;
      g.stats = { understand: o.s[0] | 0, memory: o.s[1] | 0, honest: o.s[2] | 0, skill: o.s[3] | 0 };
      Object.keys(o.c || {}).forEach(function (k) {
        var a = o.c[k], c = chBlank();
        c.cleared = !!a[0]; c.steps = a[1] || [];
        (a[2] || []).forEach(function (qid) { c.q[qid] = { ok: 1, no: 0 }; });
        c.boss.tries = a[3] | 0; c.boss.cleared = c.cleared;
        g.ch[k] = c;
      });
      g.review = (o.r || []).map(function (r) {
        return { qid: r[0], ch: r[1] | 0, round: r[2] | 0, due: r[3] * 60000 };
      });
      g.ch6.left = (o.l == null ? FREE_INPUT_START : o.l | 0);
      g.ch7 = o.p || g.ch7;
      if (o.h) { g.ch8.runs = o.h[0] | 0; g.ch8.skills = o.h[1] || []; }
      s = g; save();
      return true;
    } catch (e) { return false; }
  }

  function reset() { s = blank(); save(); }

  w.State = {
    load: load, save: save, get: get, now: now, reset: reset,
    chap: chap, stepScore: stepScore, isOpen: isOpen, lockReason: lockReason, needsUnlock: needsUnlock,
    isFree: isFree, isPaid: isPaid, unlock: unlock,
    answer: answer, stepDone: stepDone,
    dueReviews: dueReviews, reviewCount: reviewCount, removeReview: removeReview,
    clearChapter: clearChapter, bossTry: bossTry, bossResult: bossResult,
    ch6CacheGet: ch6CacheGet, ch6CacheSet: ch6CacheSet, ch6Log: ch6Log,
    freeInputLeft: freeInputLeft, useFreeInput: useFreeInput,
    ch7Set: ch7Set, ch7Step: ch7Step, ch7Done: ch7Done,
    ch8Finish: ch8Finish, ch8Runs: ch8Runs, ch8Skills: ch8Skills,
    ch8Has: ch8Has, ch8Log: ch8Log,
    exportCode: exportCode, importCode: importCode,
    FREE_CHAPTERS: FREE_CHAPTERS, PAID_CHAPTERS: PAID_CHAPTERS,
    FREE_INPUT_START: FREE_INPUT_START
  };
})(window);
