/* ==========================================================================
   prompt.js — 지시를 정규화하고 짧은 프롬프트를 만든다
   --------------------------------------------------------------------------
   비용을 낮추는 규칙이 여기에 들어 있다.
     · 대화 기록을 쌓아 매번 다시 보내지 않는다 (한 번에 한 건, 기록 없음)
     · 출력 길이를 짧게 묶는다
     · 조립된 지시를 정규화해 같은 조합의 결과를 캐시에서 재사용한다
   ========================================================================== */
'use strict';
const crypto = require('crypto');

/* 조립 칸 — 6장에서 아이가 고르는 선택지와 같은 이름을 쓴다 */
const SLOTS = ['what', 'tone', 'count', 'who'];

function norm(s) {
  return String(s == null ? '' : s)
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** 같은 조합이면 같은 키가 나온다. 캐시가 여기에 걸린다 */
function cacheKey(kind, payload) {
  const base = kind === 'combo'
    ? SLOTS.map(k => norm(payload[k])).join('|')
    : norm(payload.text);
  return kind + ':' + crypto.createHash('sha256').update(base).digest('hex').slice(0, 32);
}

/* 아이용 안전 규칙. 길게 쓰지 않는다 — 입력 토큰도 돈이다 */
const SYSTEM = [
  '너는 초등학교 4~6학년 학생을 돕는 학습용 조수다.',
  '한국어로, 쉬운 말로, 짧게 답한다. 답은 네 줄을 넘기지 않는다.',
  '모르면 "모르겠어요"라고 말한다. 지어내지 않는다.',
  '숫자·날짜·이름은 확실하지 않으면 확인해 보라고 덧붙인다.',
  '남을 깎아내리는 말, 무섭거나 폭력적인 내용, 개인정보를 묻는 말은 하지 않는다.',
  '숙제를 통째로 대신 해 주지 않는다. 스스로 쓸 수 있게 돕는다.'
].join(' ');

function buildCombo(p) {
  const what  = String(p.what  || '').slice(0, 40);
  const tone  = String(p.tone  || '').slice(0, 40);
  const count = String(p.count || '').slice(0, 20);
  const who   = String(p.who   || '').slice(0, 40);
  return `${who}에게 줄 ${what}을(를) ${tone} ${count} 만들어 줘. 번호를 붙여 줄바꿈으로 적어 줘.`;
}

function buildFree(p) {
  return String(p.text || '').slice(0, 200);
}

module.exports = { SLOTS, SYSTEM, norm, cacheKey, buildCombo, buildFree };
