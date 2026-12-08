/* ==========================================================================
   intro.js — 소개 화면 (T19 캐릭터 안내)
   --------------------------------------------------------------------------
   design/T19-guide/PAGES.md 의 네 장을 그대로 따른다.
     1 환영      한 줄 가치 ≤24자(▲) + 시작 버튼 ≤8자 + 건너뛰기 ≤6자
     2 권한·입력  왜 필요한가 ≤40자(▲) + 입력 버튼 ≤10자 + 거절 시 안내 ≤30자
     3 첫 결과    가장 빠른 결과(실제 렌더, ▲) + 한 줄 설명 ≤30자 + 다음 행동 하나 ≤12자
     4 완료      완료 문구 ≤20자(▲) + 행동 문장 ≤24자 + 버튼 라벨 ≤10자 + 안심 문구 ≤30자
   섹션을 늘리지 않는다. 말풍선은 최대 2개, 위→아래.
   ========================================================================== */
(function (w) {
  'use strict';
  var el = UI.el;

  var NAMES = ['모리', '두리', '코코', '네모', '토리', '바다'];

  function charCol(stage) {
    return el('div', { class: 'char' }, [
      el('div', { class: 'char__box', html: Art.guide(stage) }),
      el('div', { class: 'char__shadow' })
    ]);
  }

  function bubbles(lines) {
    // 최대 2개. 3개 이상은 T19 anti_pattern 이다
    return el('div', { class: 'bubbles' }, lines.slice(0, 2).map(function (t) {
      return el('p', { class: 'bubble', text: t });
    }));
  }

  function page(stage, panelKids, lines) {
    return el('div', { class: 'guide' }, [
      charCol(stage),
      el('div', { class: 'panel' }, [lines ? bubbles(lines) : null].concat(panelKids))
    ]);
  }

  /* --- 1 환영 ------------------------------------------------------------ */
  function p1() {
    var root = el('div', {});
    root.appendChild(page(0, [
      el('h1', { class: 't-xl display', text: 'AI를 배우면 내 조수가 똑똑해진다' }),
      el('div', { class: 'cta-zone' }, [
        el('button', {
          class: 'btn is-pointed', type: 'button',
          onclick: function () { App.go('intro', { p: 2 }); }
        }, ['시작하기']),
        el('button', {
          class: 'btn btn--quiet', type: 'button',
          onclick: function () { finish(); }
        }, ['건너뛰기'])
      ])
    ], ['안녕. 내 이름은 아직 없어.', '같이 가 줄래?']));
    return root;
  }

  /* --- 2 입력 (권한은 요구하지 않는다 — 요구할 것이 없다) ---------------- */
  function p2() {
    var root = el('div', {});
    var picked = State.get().name || '모리';
    var grid = el('div', { class: 'namegrid' });

    function paint() {
      UI.clear(grid);
      NAMES.forEach(function (n) {
        grid.appendChild(el('button', {
          class: 'namebtn' + (n === picked ? ' is-on' : ''), type: 'button',
          onclick: function () { picked = n; paint(); }
        }, [n]));
      });
    }
    paint();

    root.appendChild(page(0, [
      el('h1', { class: 't-lg display', text: '조수를 부를 이름이 있어야 대화가 돼요' }),
      grid,
      el('div', { class: 'cta-zone' }, [
        el('button', {
          class: 'btn is-pointed', type: 'button',
          onclick: function () {
            State.get().name = picked; State.save();
            App.go('intro', { p: 3 });
          }
        }, ['이 이름으로']),
        el('p', { class: 't-meta', text: '안 고르면 모리로 시작해요' })
      ])
    ], ['이름 하나만 골라 줘.', '다른 건 아무것도 안 물어봐.']));
    return root;
  }

  /* --- 3 첫 결과 — 실제 조수 카드를 바로 보여 준다 ------------------------ */
  function p3() {
    var g = State.get();
    var info = Growth.stageInfo(g.stage);
    var ab = Growth.abilities(g.stats, g.ch8 && g.ch8.skills);
    var root = el('div', {});

    var card = el('div', { class: 'card' }, [
      el('p', { class: 't-meta', text: '내 조수' }),
      el('p', { class: 't-xl display', text: info.title }),
      el('div', { class: 'pips' }, [0, 1, 2, 3].map(function (i) {
        return el('i', { class: i < g.stage ? 'on' : '' });
      })),
      el('ul', { class: 'abil' }, Growth.STATS.map(function (st) {
        var lv = g.stats[st.key] | 0;
        return el('li', { class: lv > 0 ? 'on' : '', text: st.label + ' · ' + (lv > 0 ? st.steps[lv - 1] : '아직 못 한다') });
      }))
    ]);

    root.appendChild(page(g.stage, [
      card,
      el('p', { class: 't-sm muted', text: '지금은 잠든 알이야. 아직 말을 못 알아들어.' }),
      el('div', { class: 'cta-zone' }, [
        el('button', {
          class: 'btn is-pointed', type: 'button',
          onclick: function () { App.go('intro', { p: 4 }); }
        }, ['깨우러 가기'])
      ])
    ], ['이게 네 조수야.', '아직 아무것도 못 해.']));
    return root;
  }

  /* --- 4 완료 ------------------------------------------------------------ */
  function p4() {
    var g = State.get();
    var root = el('div', {});
    root.appendChild(page(g.stage, [
      el('h1', { class: 't-xl display', text: '이제 ' + g.name + '를 깨울 수 있어' }),
      el('p', { class: 't-sm', text: '배우면 ' + g.name + '가 달라진다' }),
      el('div', { class: 'cta-zone' }, [
        el('button', {
          class: 'btn is-pointed', type: 'button',
          onclick: finish
        }, ['시작하기']),
        el('p', { class: 'assure', html: '<b>1·2장 무료</b> · 로그인 없음' })
      ])
    ], ['준비 끝!', '1장부터 가 보자.']));
    return root;
  }

  function finish() {
    var g = State.get();
    g.seen.intro = true;
    if (!g.name) g.name = '모리';
    State.save();
    App.go('home');
  }

  App.register('intro', {
    skin: 'guide',
    title: '소개',
    view: function (params) {
      var p = (params && params.p) | 0 || 1;
      if (p === 2) return p2();
      if (p === 3) return p3();
      if (p === 4) return p4();
      return p1();
    }
  });
})(window);
