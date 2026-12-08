/* ==========================================================================
   store.js — 카운터 저장소
   --------------------------------------------------------------------------
   상한을 세려면 숫자를 어딘가에 올려 둬야 한다.
   서버리스는 요청마다 다른 인스턴스에서 돌 수 있어서 메모리에 세면
   "전체 하루 상한"이 새어 나간다. 그래서 운영에서는 공유 저장소를 쓴다.

     UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN 가 있으면 → Upstash Redis
     없으면 → 프로세스 메모리 (로컬 개발 전용. 뜰 때 경고를 찍는다)

   저장하는 것은 숫자와 캐시뿐이다. 아이가 쓴 글이나 개인정보를 쌓지 않는다.
   ========================================================================== */
'use strict';

const URL_ = process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const useRedis = !!(URL_ && TOKEN);

if (!useRedis && process.env.NODE_ENV === 'production') {
  console.warn(
    '[store] 공유 저장소가 설정되지 않았습니다. 메모리 카운터로 돌아갑니다.\n' +
    '        서버리스에서는 인스턴스마다 숫자가 따로 세어져 전체 하루 상한이 새어 나갑니다.\n' +
    '        운영 전에 UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN 을 설정하세요.'
  );
}

/* --- 메모리 구현 (개발용) ------------------------------------------------ */
const mem = new Map();          // key -> { v, exp }
function memGet(k) {
  const e = mem.get(k);
  if (!e) return null;
  if (e.exp && e.exp < Date.now()) { mem.delete(k); return null; }
  return e.v;
}
function memSet(k, v, ttlSec) {
  mem.set(k, { v, exp: ttlSec ? Date.now() + ttlSec * 1000 : 0 });
}

/* --- Upstash REST -------------------------------------------------------- */
async function redis(cmd) {
  const res = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd)
  });
  if (!res.ok) throw new Error('store ' + res.status);
  const j = await res.json();
  return j.result;
}

/* --- 공개 API ------------------------------------------------------------ */

/** 값을 1 올리고 올린 뒤 값을 돌려준다. 처음 만들 때 TTL 을 건다. */
async function incr(key, ttlSec) {
  if (!useRedis) {
    const v = (memGet(key) | 0) + 1;
    const e = mem.get(key);
    memSet(key, v, e && e.exp ? Math.ceil((e.exp - Date.now()) / 1000) : ttlSec);
    return v;
  }
  const v = await redis(['INCR', key]);
  if (v === 1 && ttlSec) await redis(['EXPIRE', key, String(ttlSec)]);
  return v;
}

/** 값을 1 내린다. 0 아래로는 내려가지 않는다 */
async function decr(key) {
  if (!useRedis) {
    const v = Math.max(0, (memGet(key) | 0) - 1);
    const e = mem.get(key);
    memSet(key, v, e && e.exp ? Math.ceil((e.exp - Date.now()) / 1000) : 0);
    return v;
  }
  const v = await redis(['DECR', key]);
  if (v < 0) { await redis(['SET', key, '0']); return 0; }
  return v;
}

async function get(key) {
  if (!useRedis) return memGet(key);
  const v = await redis(['GET', key]);
  return v == null ? null : v;
}

async function set(key, value, ttlSec) {
  if (!useRedis) { memSet(key, value, ttlSec); return; }
  if (ttlSec) await redis(['SET', key, String(value), 'EX', String(ttlSec)]);
  else await redis(['SET', key, String(value)]);
}

/** 남은 시간(초). 없으면 -1 */
async function ttl(key) {
  if (!useRedis) {
    const e = mem.get(key);
    return e && e.exp ? Math.max(0, Math.ceil((e.exp - Date.now()) / 1000)) : -1;
  }
  return await redis(['TTL', key]);
}

module.exports = { incr, decr, get, set, ttl, backend: useRedis ? 'redis' : 'memory' };
