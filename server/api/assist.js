/* ==========================================================================
   /api/assist — 6장 자유 입력이 거치는 단 하나의 문
   --------------------------------------------------------------------------
   · API 키는 이 서버의 환경변수에만 있다. 앱·웹 코드에는 절대 넣지 않는다.
   · 상한이 두 겹이다 (기기 하루 / 서비스 전체 하루).
   · 전체 상한에 닿으면 기능을 멈추고 "오늘 실습이 마감됐습니다"로 받는다.
   · 짧은 시간에 반복 호출이 들어오면 그 기기만 자동으로 멈춘다.
   · 같은 지시는 캐시에서 돌려준다. 캐시 적중은 호출이 아니므로 횟수를 깎지 않는다.
   · 대화 기록을 쌓지 않는다. 한 번에 한 건만 보낸다.
   · 아이가 쓴 글을 저장하지 않는다. 캐시 키는 해시이고, 캐시 값은 결과 문장뿐이다.

   Vercel / Netlify Functions 형태의 (req, res) 핸들러이며
   server.js 로 로컬에서도 그대로 돌아간다.
   ========================================================================== */
'use strict';

const quota = require('../lib/quota');
const store = require('../lib/store');
const model = require('../lib/model');
const P = require('../lib/prompt');

const CACHE_TTL = parseInt(process.env.ASSIST_CACHE_TTL || String(60 * 60 * 24 * 30), 10);
const MAX_BODY = 4 * 1024;

const MSG = {
  daily_closed: '오늘 실습이 마감됐습니다. 내일 다시 열려요.',
  user_daily:   '오늘 쓸 수 있는 횟수를 다 썼어요. 내일 다시 할 수 있어요.',
  too_fast:     '너무 빨리 여러 번 눌렀어요. 잠시 뒤에 다시 해 주세요.',
  locked:       '자유 입력은 3장부터 열어야 쓸 수 있어요.',
  bad_request:  '보낸 내용을 읽을 수 없어요.',
  blocked:      '그 부탁은 들어줄 수 없어요. 다른 걸 시켜 볼까요?',
  no_key:       '지금은 조수를 부를 수 없어요. 잠시 뒤에 다시 해 주세요.',
  model_error:  '조수가 답하지 못했어요. 잠시 뒤에 다시 해 주세요.'
};

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

function cors(req, res) {
  const origin = req.headers.origin || '';
  const allow = (process.env.ALLOW_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  if (origin && (allow.includes(origin) || (allow.length === 0 && isLocal))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    let n = 0; const chunks = [];
    req.on('data', c => {
      n += c.length;
      if (n > MAX_BODY) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
      catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

/* 기기 식별자 — 앱이 무작위로 만든 값. 개인정보가 아니고 서버는 뜻을 모른다 */
function okDevice(id) { return typeof id === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(id); }

module.exports = async function handler(req, res) {
  cors(req, res);
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }

  /* --- 상태 보기: 오늘 남은 횟수와 마감 여부 ---------------------------- */
  if (req.method === 'GET') {
    const url = new URL(req.url, 'http://x');
    const id = url.searchParams.get('device') || '';
    if (!okDevice(id)) return send(res, 400, { ok: false, code: 'bad_request', message: MSG.bad_request });
    const st = await quota.peek(id);
    return send(res, 200, {
      ok: true, userLeft: st.userLeft, globalLeft: st.globalLeft, closed: st.closed,
      limits: { user: quota.LIMITS.perUserDaily, global: quota.LIMITS.globalDaily },
      store: store.backend
    });
  }

  if (req.method !== 'POST') return send(res, 405, { ok: false, code: 'bad_request', message: MSG.bad_request });

  let body;
  try { body = await readBody(req); }
  catch (e) { return send(res, 400, { ok: false, code: 'bad_request', message: MSG.bad_request }); }

  const deviceId = body.deviceId;
  if (!okDevice(deviceId)) return send(res, 400, { ok: false, code: 'bad_request', message: MSG.bad_request });

  const mode = body.mode === 'free' ? 'free' : 'combo';

  /* 자유 입력은 해금한 사용자에게만 연다.
     클라이언트 표시는 신뢰하지 않는 편이 맞지만, 실제 돈을 막는 것은 아래 상한이다.
     영수증 검증을 붙이려면 verifyReceipt() 를 구현해 여기서 부른다. */
  if (mode === 'free' && !body.unlocked) {
    return send(res, 403, { ok: false, code: 'locked', message: MSG.locked });
  }

  const payload = mode === 'free'
    ? { text: String(body.text || '') }
    : { what: body.what, tone: body.tone, count: body.count, who: body.who };

  if (mode === 'free' && payload.text.trim().length < 2) {
    return send(res, 400, { ok: false, code: 'bad_request', message: MSG.bad_request });
  }

  /* --- 1) 캐시 먼저. 같은 조합이면 호출하지 않는다 (0원) ---------------- */
  const key = P.cacheKey(mode, payload);
  const hit = await store.get('c:' + key);
  if (hit) {
    const st = await quota.peek(deviceId);
    return send(res, 200, {
      ok: true, source: 'cache', text: hit,
      userLeft: st.userLeft, globalLeft: st.globalLeft
    });
  }

  /* --- 2) 상한 --------------------------------------------------------- */
  const gate = await quota.take(deviceId);
  if (!gate.ok) {
    const status = gate.code === 'daily_closed' ? 503 : 429;
    return send(res, status, {
      ok: false, code: gate.code, message: MSG[gate.code] || MSG.model_error,
      retryAfter: gate.retryAfter || null
    });
  }

  /* --- 3) 호출 --------------------------------------------------------- */
  if (!model.hasKey()) {
    await quota.refund(deviceId);
    return send(res, 503, { ok: false, code: 'no_key', message: MSG.no_key });
  }

  const userText = mode === 'free' ? P.buildFree(payload) : P.buildCombo(payload);

  try {
    const out = await model.generate(P.SYSTEM, userText);
    if (!out.text) {
      await quota.refund(deviceId);
      return send(res, 502, { ok: false, code: 'model_error', message: MSG.model_error });
    }
    await store.set('c:' + key, out.text, CACHE_TTL);
    return send(res, 200, {
      ok: true, source: 'model', text: out.text,
      userLeft: gate.userLeft, globalLeft: gate.globalLeft
    });
  } catch (e) {
    await quota.refund(deviceId);
    if (e.code === 'blocked') {
      return send(res, 200, { ok: false, code: 'blocked', message: MSG.blocked });
    }
    console.error('[assist] 호출 실패', e.status || '', e.message);
    return send(res, 502, { ok: false, code: 'model_error', message: MSG.model_error });
  }
};
