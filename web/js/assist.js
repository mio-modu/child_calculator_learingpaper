/* ==========================================================================
   assist.js — 자유 입력 클라이언트 (6장에서만 쓴다)
   --------------------------------------------------------------------------
   여기에 API 키가 없다. 앞으로도 넣지 않는다. 서버(/api/assist)만 부른다.
   조립 결과는 이 파일을 거치지 않는다 — 기기 안에서 만든다(호출 0원).
   자유 입력은 해금한 사용자에게만, 횟수 제한으로만 준다. 무한 제공은 없다.
   ========================================================================== */
(function (w) {
  'use strict';

  /* 기본은 같은 출처. 앱 빌드는 web/config.js 에서 절대 주소를 준다 */
  var ENDPOINT = (w.ASSIST_ENDPOINT || '/api/assist');
  var DEV_KEY = 'mori.device.v1';

  /* 기기 구분값 — 상한을 걸기 위한 난수다. 아이에 대한 정보가 아니다.
     이름·생년월일·학교·연락처를 담지 않는다. 지우면 새로 생긴다. */
  function deviceId() {
    var v = null;
    try { v = w.localStorage.getItem(DEV_KEY); } catch (e) {}
    if (v && /^[A-Za-z0-9_-]{8,64}$/.test(v)) return v;
    var bytes = new Uint8Array(16);
    if (w.crypto && w.crypto.getRandomValues) w.crypto.getRandomValues(bytes);
    else for (var i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
    var s = '';
    for (var j = 0; j < bytes.length; j++) s += ('0' + bytes[j].toString(16)).slice(-2);
    try { w.localStorage.setItem(DEV_KEY, s); } catch (e) {}
    return s;
  }

  var MSG = {
    daily_closed: '오늘 실습이 마감됐습니다. 내일 다시 열려요.',
    user_daily:   '오늘 쓸 수 있는 자유 입력을 다 썼어. 내일 다시 열려.',
    too_fast:     '너무 빠르게 여러 번 눌렀어. 조금 쉬었다 하자.',
    locked:       '자유 입력은 해금한 다음에 쓸 수 있어.',
    no_left:      '남은 자유 입력이 없어. 조립으로 만드는 건 계속 할 수 있어.',
    offline:      '인터넷이 끊겼어. 조립으로 만드는 건 그대로 할 수 있어.',
    server:       '지금은 조수가 대답하지 못했어. 잠시 뒤에 다시 해 보자.'
  };

  function post(body, ms) {
    var ctl = (typeof w.AbortController === 'function') ? new w.AbortController() : null;
    var timer = w.setTimeout(function () { if (ctl) ctl.abort(); }, ms || 15000);
    return w.fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctl ? ctl.signal : undefined
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (j) {
        return { status: res.status, json: j };
      });
    }).then(function (r) { w.clearTimeout(timer); return r; },
            function (e) { w.clearTimeout(timer); throw e; });
  }

  /**
   * 자유 입력 한 번.
   * 남은 횟수는 성공했을 때만, 그리고 캐시에서 온 답이 아닐 때만 줄인다.
   * @returns Promise<{ok, text, source, left, code, message}>
   */
  function ask(text) {
    var left = State.freeInputLeft();
    if (!State.get().unlocked) return Promise.resolve({ ok: false, code: 'locked', message: MSG.locked, left: left });
    if (left <= 0) return Promise.resolve({ ok: false, code: 'no_left', message: MSG.no_left, left: 0 });

    var payload = {
      deviceId: deviceId(),
      unlocked: true,
      mode: 'free',
      text: String(text || '').slice(0, 300)
    };

    return post(payload).then(function (r) {
      var j = r.json || {};
      if (r.status === 200 && j.text) {
        // 캐시에서 온 답은 돈이 들지 않았다. 횟수를 깎지 않는다
        if (j.source !== 'cache') State.useFreeInput();
        return { ok: true, text: j.text, source: j.source || 'model', left: State.freeInputLeft() };
      }
      var code = j.code || (r.status === 503 ? 'daily_closed' : 'server');
      return { ok: false, code: code, message: MSG[code] || MSG.server, left: State.freeInputLeft() };
    }, function (e) {
      return { ok: false, code: 'offline', message: MSG.offline, left: State.freeInputLeft(),
               detail: e && e.name };
    });
  }

  /** 서버가 열려 있는지, 전체 상한에 닿지 않았는지 미리 본다 (화면에 안내를 띄우려고) */
  function peek() {
    return w.fetch(ENDPOINT + '?device=' + encodeURIComponent(deviceId()), { method: 'GET' })
      .then(function (r) { return r.json(); })
      .then(function (j) { return { ok: true, open: !j.closed, info: j }; },
            function () { return { ok: false, open: false }; });
  }

  w.Assist = { ask: ask, peek: peek, deviceId: deviceId, MSG: MSG };
})(window);
