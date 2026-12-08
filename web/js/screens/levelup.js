/* ==========================================================================
   levelup.js — 성장 연출 (T11)
   --------------------------------------------------------------------------
   원칙 1: 경험치 바가 차오르는 화면을 만들지 않는다.
   달라진 것 세 가지를 눈으로 보여 준다.
     (1) 외형   전/후를 나란히 놓는다
     (2) 대사   같은 상황에서 다른 문장이 나온다
     (3) 능력   새로 열린 '할 수 있는 일' 문장
   모션은 한 번 강하게 튀고 멈춘다.
   ========================================================================== */
(function (w) {
  'use strict';
  var el = UI.el;

  function view(params) {
    var g = State.get();
    var no = (params && params.ch) | 0 || 1;
    var res = (params && params.res) || { beforeStage: Math.max(0, g.stage - 1), stage: g.stage, opened: [] };
    var ch = Chapters.byNo(no);
    var before = Growth.stageInfo(res.beforeStage);
    var after = Growth.stageInfo(res.stage);

    var root = el('div', {});
    root.appendChild(el('div', { class: 'topbar' }, [
      el('span', {}),
      el('div', { class: 'topbar__t', text: no + '장 깼다' }),
      el('span', {})
    ]));

    var box = el('div', { class: 'grow', 'data-motion': 'pop' });
    root.appendChild(box);

    box.appendChild(el('h1', { class: 't-2xl display', text: g.name + '가 달라졌어' }));

    /* (1) 외형 전/후 */
    box.appendChild(el('div', { class: 'grow__before-after' }, [
      el('div', { class: 'grow__slot' }, [
        el('div', { html: Art.emblem(res.beforeStage) }),
        el('span', { class: 't-meta', text: before.title })
      ]),
      el('div', { class: 'grow__arrow', text: '▶' }),
      el('div', { class: 'grow__slot grow-burst' }, [
        el('div', { html: Art.emblem(res.stage) }),
        el('span', { class: 't-meta', text: after.title })
      ])
    ]));

    /* (2) 대사 — 같은 상황, 다른 문장 */
    box.appendChild(el('div', { class: 'ability', style: 'width:100%' }, [
      el('div', { class: 'ability__head' }, [el('span', { text: '말투가 달라졌어' })]),
      el('ul', {}, [
        el('li', { class: 'locked', text: '전 — "' + Growth.say(res.beforeStage, 'home', 0) + '"' }),
        el('li', { text: '후 — "' + Growth.say(res.stage, 'home', 0) + '"' })
      ])
    ]));

    /* (3) 새로 열린 능력 */
    if (res.opened && res.opened.length) {
      box.appendChild(el('div', { class: 'ability', style: 'width:100%' }, [
        el('div', { class: 'ability__head' }, [
          el('span', { text: '새로 할 수 있게 된 일' }),
          el('span', { class: 't-meta', text: res.opened.length + '개' })
        ]),
        el('ul', {}, res.opened.map(function (r) {
          return el('li', { text: '(' + r.stat + ') ' + r.text });
        }))
      ]));
    }

    if (ch) {
      box.appendChild(el('span', { class: 'badge sheen', text: ch.reward }));
    }

    var nextNo = no + 1;
    var nextCh = Chapters.byNo(nextNo);
    root.appendChild(el('div', { class: 'btn-zone' }, [
      nextCh ? el('button', {
        class: 'btn btn--block', type: 'button',
        onclick: function () {
          if (State.lockReason(nextNo) === 'pay') { App.go('home'); Unlock.open(nextNo); return; }
          if (nextCh.kind === 'quiz') App.go('chapter', { ch: nextNo });
          else if (nextCh.kind === 'assemble') App.go('ch6', {});
          else App.go('ch7', {});
        }
      }, [nextNo + '장으로']) : null,
      el('button', {
        class: 'btn btn--ghost btn--block', type: 'button',
        onclick: function () { App.go('home'); }
      }, ['내 조수 보기'])
    ]));

    return root;
  }

  App.register('levelup', { skin: 'game', title: '성장', view: view });
})(window);
