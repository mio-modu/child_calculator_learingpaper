/* ==========================================================================
   app.js — 화면 전환과 부팅
   구성은 multi(화면 단위)다. 스크롤로 만들지 않는다.
   화면마다 스킨이 정해져 있다 — 게임 화면 T11 / 소개·보호자 T19.
   OS 설정으로 팔레트가 뒤집히지 않는다. 스킨이 테마를 고정한다.
   ========================================================================== */
(function (w, d) {
  'use strict';

  var screens = {};
  var stage = null;
  var cur = null;

  function register(name, def) { screens[name] = def; }

  function mount(name, params, push) {
    var def = screens[name];
    if (!def) { name = 'home'; def = screens.home; params = {}; }
    cur = { name: name, params: params || {} };

    d.documentElement.setAttribute('data-skin', def.skin || 'game');
    if (w.CHAPTER_TIMER_STOP) w.CHAPTER_TIMER_STOP();
    /* 열려 있던 시트를 닫는다. 안 닫으면 새 화면 위에 그대로 덮여 남는다 */
    var open = d.querySelectorAll('.backdrop');
    for (var i = 0; i < open.length; i++) {
      if (open[i].parentNode) open[i].parentNode.removeChild(open[i]);
    }

    var node = def.view(cur.params);
    UI.clear(stage);
    node.classList.add('screen', 'screen-enter');
    stage.appendChild(node);
    w.scrollTo(0, 0);
    UI.reveal(node);
    if (w.GuideLine) w.GuideLine.schedule();

    if (push !== false) {
      try { w.history.pushState({ s: name, p: cur.params }, '', '#' + name); } catch (e) {}
    }
    d.title = (def.title ? def.title + ' · ' : '') + 'AI 조수 키우기';
  }

  function go(name, params) { mount(name, params, true); }
  function replace(name, params) { mount(name, params, false); }
  function back() {
    if (w.history.length > 1) w.history.back();
    else go('home');
  }

  w.addEventListener('popstate', function (e) {
    var st = e.state;
    if (st && st.s) mount(st.s, st.p, false);
    else mount('home', {}, false);
  });

  function boot() {
    d.documentElement.classList.add('js');
    stage = d.getElementById('stage');
    State.load();

    var g = State.get();
    var start = g.seen.intro ? 'home' : 'intro';
    mount(start, {}, false);
    try { w.history.replaceState({ s: start, p: {} }, '', '#' + start); } catch (e) {}

    // 저장이 막혀 있으면(사생활 보호 모드 등) 솔직하게 알린다
    try {
      w.localStorage.setItem('mori.probe', '1');
      w.localStorage.removeItem('mori.probe');
    } catch (e) {
      UI.toast('이 브라우저는 저장을 막고 있어서 진행이 남지 않아.');
    }
  }

  w.App = {
    register: register, go: go, replace: replace, back: back,
    reload: function () { mount(cur.name, cur.params, false); },
    current: function () { return cur; },
    /* 화면들이 전부 등록된 뒤 index.html 마지막 줄에서 부른다 */
    boot: boot
  };
})(window, document);
