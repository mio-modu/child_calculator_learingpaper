/* ==========================================================================
   unlock.js — 해금 안내 (T19 캐릭터 안내 스킨, 시트)
   --------------------------------------------------------------------------
   무료: 1장·2장 전체 + 복습
   유료: 3장부터 7장까지 전부, 1회 결제
   구독·광고·확률형 보상 없음. '자격·인증·급수' 같은 표현은 쓰지 않는다.
   ========================================================================== */
(function (w) {
  'use strict';
  var el = UI.el;

  function open(fromChapter) {
    var g = State.get();
    var prov = Billing.provider();
    var price = Billing.priceText();

    UI.sheet(function (close) {
      var box = el('div', { style: 'display:grid;gap:16px' });

      box.appendChild(el('div', { class: 'guide' }, [
        el('div', { class: 'char' }, [
          el('div', { class: 'char__box', html: Art.guide(g.stage) }),
          el('div', { class: 'char__shadow' })
        ]),
        el('div', { class: 'panel panel--flow' }, [
          el('div', { class: 'bubbles' }, [
            el('p', { class: 'bubble', text: '여기서부터 더 어려워져.' }),
            el('p', { class: 'bubble bubble--gold', text: '한 번만 열면 끝까지 열려.' })
          ]),
          el('h2', { class: 'sheet-title', text: (fromChapter || 3) + '장부터 열기' }),
          el('p', { class: 'price', text: price }),
          el('p', { class: 't-meta', text: '한 번만 내면 끝까지 열려요 · 구독 아님' }),
          el('ul', { class: 'unlock-list' }, [
            el('li', { text: '3장 좋은 질문 하는 법' }),
            el('li', { text: '4장 아는 척 알아채기' }),
            el('li', { text: '5장 윤리와 저작권' }),
            el('li', { text: '6장 실제로 시켜 보기' }),
            el('li', { text: '7장 앱 하나 기획해 보기' })
          ]),
          el('div', { class: 'cta-zone' }, [
            el('button', {
              class: 'btn is-pointed', type: 'button',
              onclick: function () {
                Billing.buy(function (r) {
                  if (r.ok) {
                    close();
                    UI.toast(r.dev ? '개발용으로 열었어 (배포본에는 없는 버튼)' : '열렸어! 3장부터 할 수 있어.');
                    App.reload();
                  } else {
                    UI.toast(r.msg || '결제가 끝나지 않았어요.');
                  }
                });
              }
            }, [prov === 'dev' ? '개발용으로 열기' : '열기 · ' + price]),
            el('button', {
              class: 'btn btn--ghost', type: 'button',
              onclick: function () {
                Billing.restore(function (r) {
                  if (r.ok) { close(); UI.toast('이미 산 것을 되살렸어.'); App.reload(); }
                  else UI.toast(r.msg || '되살릴 구매가 없어요.');
                });
              }
            }, ['구매 복원']),
            el('button', { class: 'btn btn--quiet', type: 'button', onclick: close }, ['나중에'])
          ]),
          el('div', { class: 'kv' }, [
            el('div', { class: 'kv__row' }, [
              el('span', { class: 'kv__k', text: '무료' }),
              el('span', { text: '1·2장 전체와 복습은 계속 무료예요.' })
            ]),
            el('div', { class: 'kv__row' }, [
              el('span', { class: 'kv__k', text: '없는 것' }),
              el('span', { text: '구독, 광고, 뽑기 보상이 없어요.' })
            ]),
            el('div', { class: 'kv__row' }, [
              el('span', { class: 'kv__k', text: '결제' }),
              el('span', { text: '보호자와 함께 진행해 주세요.' })
            ]),
            prov === 'web' ? el('div', { class: 'kv__row' }, [
              el('span', { class: 'kv__k', text: '지금' }),
              el('span', { text: '웹에서는 결제를 받지 않아요. 안드로이드 앱에서 열 수 있어요.' })
            ]) : null
          ])
        ])
      ]));
      w.requestAnimationFrame(function () { if (w.GuideLine) w.GuideLine.draw(box); });
      return box;
    });
  }

  w.Unlock = { open: open };
})(window);
