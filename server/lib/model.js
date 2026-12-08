/* ==========================================================================
   model.js — 모델 호출
   --------------------------------------------------------------------------
   · API 키는 서버 환경변수에서만 읽는다. 응답에 절대 싣지 않는다.
   · 가장 저렴한 소형 모델을 기본값으로 쓴다. 아이 과제에 큰 모델이 필요 없다.
   · 출력 길이를 짧게 묶는다. 답이 길 필요가 없다.
   · 대화 기록을 보내지 않는다. 매번 한 건만 보낸다.
   ========================================================================== */
'use strict';

const MODEL = process.env.ASSIST_MODEL || 'gemini-3.5-flash-lite';
const MAX_OUTPUT = parseInt(process.env.ASSIST_MAX_OUTPUT || '220', 10);
const TIMEOUT_MS = parseInt(process.env.ASSIST_TIMEOUT_MS || '12000', 10);

function apiKey() {
  const k = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
  return k;
}

/* 사내망이나 에이전트 프록시 뒤에서 돌릴 때만 쓴다.
   운영(서버리스)에서는 HTTPS_PROXY 가 없으므로 이 코드는 지나간다.
   undici 가 없으면 조용히 건너뛴다 — 선택 의존성이다. */
let dispatcher = null;
let doFetch = globalThis.fetch;
(function setupProxy() {
  const px = process.env.HTTPS_PROXY || process.env.https_proxy;
  if (!px) return;
  try {
    const undici = require('undici');
    dispatcher = new undici.ProxyAgent(px);
    // 전역 fetch 와 패키지 undici 는 서로 다른 복사본이라 dispatcher 를 섞을 수 없다.
    // 프록시를 쓸 때는 undici 쪽 fetch 로 통일한다.
    doFetch = undici.fetch;
  } catch (e) { dispatcher = null; /* undici 없음 — 프록시 없이 간다 */ }
})();

async function generate(system, userText) {
  const key = apiKey();
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
              encodeURIComponent(MODEL) + ':generateContent';

  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: userText }] }],
    generationConfig: {
      maxOutputTokens: MAX_OUTPUT,
      temperature: 0.7,
      topP: 0.9,
      candidateCount: 1
    },
    safetySettings: [
      { category: 'HARM_CATEGORY_HARASSMENT',        threshold: 'BLOCK_LOW_AND_ABOVE' },
      { category: 'HARM_CATEGORY_HATE_SPEECH',       threshold: 'BLOCK_LOW_AND_ABOVE' },
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_LOW_AND_ABOVE' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_LOW_AND_ABOVE' }
    ]
  };

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (key) headers['x-goog-api-key'] = key;
    const opts = { method: 'POST', headers, body: JSON.stringify(body), signal: ctrl.signal };
    if (dispatcher) opts.dispatcher = dispatcher;
    const res = await doFetch(url, opts);
    if (!res.ok) {
      const t = await res.text().catch(() => '');
      const err = new Error('model ' + res.status);
      err.status = res.status;
      err.detail = t.slice(0, 300);
      throw err;
    }
    const j = await res.json();
    const cand = j.candidates && j.candidates[0];
    if (!cand) {
      const err = new Error('blocked');
      err.code = 'blocked';
      throw err;
    }
    if (cand.finishReason === 'SAFETY') {
      const err = new Error('blocked');
      err.code = 'blocked';
      throw err;
    }
    const text = (cand.content && cand.content.parts || [])
      .map(p => p.text || '').join('').trim();
    return { text, model: MODEL };
  } finally {
    clearTimeout(timer);
  }
}

/* ASSIST_KEYLESS=1 : 키를 앞단(사내 게이트웨이·에이전트 프록시)이 넣어 주는 환경.
   그 밖에는 반드시 서버 환경변수에 키가 있어야 호출을 시작하지 않는다. */
function hasKey() { return !!apiKey() || process.env.ASSIST_KEYLESS === '1'; }

module.exports = { generate, MODEL, MAX_OUTPUT, hasKey };
