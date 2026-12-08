/* ==========================================================================
   quota.js — 상한을 두 겹으로 건다
   --------------------------------------------------------------------------
     1) 사용자당 하루 상한     한 기기가 하루에 쓸 수 있는 횟수
     2) 서비스 전체 하루 상한  모든 사용자를 합친 하루 횟수
   전체 상한에 닿으면 기능을 멈추고 "오늘 실습이 마감됐습니다"로 받는다.
   돈이 나가는 것보다 하루 막히는 쪽이 낫다.

   그리고 짧은 시간에 반복 호출이 들어오면 그 사용자만 자동으로 멈춘다.

   모든 값은 환경변수로 바꿀 수 있다. 기본값은 보수적으로 잡아 뒀다.
   ========================================================================== */
'use strict';
const store = require('./store');

const LIMITS = {
  perUserDaily:  int(process.env.LIMIT_USER_DAILY, 15),    // 기기 하루
  globalDaily:   int(process.env.LIMIT_GLOBAL_DAILY, 2000),// 서비스 전체 하루
  burstWindow:   int(process.env.LIMIT_BURST_WINDOW, 60),  // 초
  burstCount:    int(process.env.LIMIT_BURST_COUNT, 6),    // 그 동안 허용 횟수
  burstCooldown: int(process.env.LIMIT_BURST_COOLDOWN, 600)// 넘으면 멈추는 시간(초)
};

function int(v, d) { const n = parseInt(v, 10); return Number.isFinite(n) ? n : d; }

/* 한국 시간 기준 날짜로 하루를 끊는다. 아이들이 쓰는 시간대에 맞춘다 */
function dayKey(now) {
  const t = new Date((now || Date.now()) + 9 * 3600 * 1000);
  return t.toISOString().slice(0, 10);
}
function secondsToMidnightKST(now) {
  const t = new Date((now || Date.now()) + 9 * 3600 * 1000);
  const end = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() + 1);
  return Math.max(60, Math.ceil((end - t.getTime()) / 1000));
}

/**
 * 호출 직전에 부른다. 통과하면 카운터가 올라간다.
 * 돌려주는 값:
 *   { ok:true, userLeft, globalLeft }
 *   { ok:false, code:'daily_closed' }   서비스 전체 상한 — 오늘은 모두 마감
 *   { ok:false, code:'user_daily' }     이 기기의 하루 상한
 *   { ok:false, code:'too_fast', retryAfter } 짧은 시간 반복 호출
 */
async function take(deviceId, now) {
  const day = dayKey(now);
  const ttlDay = secondsToMidnightKST(now);

  // (0) 자동 정지 중인가
  const paused = await store.get('pause:' + deviceId);
  if (paused) {
    const left = await store.ttl('pause:' + deviceId);
    return { ok: false, code: 'too_fast', retryAfter: left > 0 ? left : LIMITS.burstCooldown };
  }

  // (1) 짧은 시간 반복 호출 검사 — 넘으면 그 기기만 멈춘다
  const burst = await store.incr(`burst:${deviceId}`, LIMITS.burstWindow);
  if (burst > LIMITS.burstCount) {
    await store.set('pause:' + deviceId, '1', LIMITS.burstCooldown);
    return { ok: false, code: 'too_fast', retryAfter: LIMITS.burstCooldown };
  }

  // (2) 서비스 전체 하루 상한 — 먼저 본다. 돈이 걸린 쪽이 우선이다
  const globalUsed = parseInt(await store.get(`g:${day}`) || '0', 10);
  if (globalUsed >= LIMITS.globalDaily) {
    return { ok: false, code: 'daily_closed' };
  }

  // (3) 기기 하루 상한
  const userUsed = parseInt(await store.get(`u:${deviceId}:${day}`) || '0', 10);
  if (userUsed >= LIMITS.perUserDaily) {
    return { ok: false, code: 'user_daily' };
  }

  // (4) 통과 — 둘 다 올린다
  const g = await store.incr(`g:${day}`, ttlDay);
  const u = await store.incr(`u:${deviceId}:${day}`, ttlDay);

  // 올린 뒤 전체 상한을 넘었다면(동시 요청) 이번 건까지만 허용하고 다음부터 막힌다
  return {
    ok: true,
    userLeft: Math.max(0, LIMITS.perUserDaily - u),
    globalLeft: Math.max(0, LIMITS.globalDaily - g)
  };
}

/** 쓰지 않고 상태만 본다 (화면에 남은 횟수를 보여 줄 때) */
async function peek(deviceId, now) {
  const day = dayKey(now);
  const g = parseInt(await store.get(`g:${day}`) || '0', 10);
  const u = parseInt(await store.get(`u:${deviceId}:${day}`) || '0', 10);
  return {
    userLeft: Math.max(0, LIMITS.perUserDaily - u),
    globalLeft: Math.max(0, LIMITS.globalDaily - g),
    closed: g >= LIMITS.globalDaily
  };
}

/** 호출이 실패했을 때 카운터를 되돌린다 (돈이 안 나갔으면 깎지 않는다) */
async function refund(deviceId, now) {
  const day = dayKey(now);
  await store.decr(`g:${day}`);
  await store.decr(`u:${deviceId}:${day}`);
}

module.exports = { take, peek, refund, LIMITS, dayKey };
