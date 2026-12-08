/* ==========================================================================
   home.js — 게임 화면 (T11 게임 배지)
   --------------------------------------------------------------------------
   composition 명시값
     grid        중앙 대칭. 엠블럼 중심, 사방 스탯  → .cluster 3×3
     focal       엠블럼 — 단변의 40%               → --emblem: calc(short * .40)
     whitespace  20% · 밀집                        → --pad-screen: 16px
     alignment   완전 좌우 대칭                     → 클러스터는 좌우 대칭, 본문은 좌측 정렬
     rhythm      스탯 카드 4개 상하좌우 등거리       → 같은 gap
   depth: 2겹 · 외곽선 한 겹 + y3 blur0 하드섀도우 · 정면 평면 · 엠블럼이 카드 위
   claude_prompt 요구: '서비스가 무엇인지 알 수 있는 한 줄'을 반드시 포함 → ONE_LINE
   ========================================================================== */
(function (w) {
  'use strict';
  var el = UI.el;

  var ONE_LINE = 'AI를 배울수록 내 조수가 실제로 똑똑해지는 학습 게임';

  function statCard(st, lv) {
    return el('div', { class: 'stat cluster__stat--' + st.pos }, [
      el('div', { class: 'stat__name', text: st.label }),
      el('div', { class: 'pips' }, [0, 1, 2, 3].map(function (i) {
        return el('i', { class: i < lv ? 'on' : '' });
      })),
      el('div', { class: 'stat__step', text: lv + '/4단계' })
    ]);
  }

  function cluster(g) {
    var info = Growth.stageInfo(g.stage);
    var emb = el('div', { class: 'cluster__emblem' }, [
      el('div', { class: 'emblem', 'data-motion': 'emblem' }, [
        el('div', { class: 'emblem__art', html: Art.emblem(g.stage) })
      ]),
      el('div', { class: 'emblem__ribbon sheen', text: info.title })
    ]);
    emb.style.position = 'relative';

    var kids = [emb];
    Growth.STATS.forEach(function (st) {
      kids.push(statCard(st, g.stats[st.key] | 0));
    });
    return el('div', { class: 'cluster' }, kids);
  }

  function abilityBox(g) {
    var ab = Growth.abilities(g.stats, g.ch8 && g.ch8.skills);
    var next = ab.locked[0];
    var open = ab.open.slice(-3);        // 최근에 열린 것 세 줄
    return el('div', { class: 'ability' }, [
      el('div', { class: 'ability__head' }, [
        el('span', { text: '지금 ' + g.name + '가 할 수 있는 일' }),
        el('span', { class: 't-meta', text: ab.open.length + '개' })
      ]),
      el('ul', {}, open.map(function (r) {
        return el('li', { text: r.text });
      }).concat(next ? [el('li', { class: 'locked', text: '(' + next.stat + ') ' + next.text })] : []))
    ]);
  }

  function chapterTile(c, g) {
    var st = State.chap(c.no);
    var open = State.isOpen(c.no);
    var reason = State.lockReason(c.no);
    /* 8장은 깨고 끝나는 장이 아니다. 끝낸 숙제 건수를 대신 보여 준다 */
    var runs = c.repeat ? State.ch8Runs() : 0;
    var sub = c.repeat && open
              ? (runs ? '숙제 ' + runs + '건 끝냄 · 언제든 또 써' : '오늘 숙제부터 써 보자')
            : st.cleared ? '깼다 · ' + c.reward
            : open ? (c.no <= 5 ? '마디 ' + st.steps.length + '개 지남' : '해 볼 수 있다')
            : reason === 'pay' ? '3장부터 열기 필요'
            : (c.no - 1) + '장을 먼저 깨야 해';

    var btn = el('button', {
      class: 'chap' + (st.cleared ? ' is-clear' : '') + (open ? '' : ' is-locked'),
      type: 'button',
      onclick: function () {
        if (!open) {
          if (reason === 'pay') Unlock.open(c.no);
          else UI.toast((c.no - 1) + '장을 먼저 깨야 해.');
          return;
        }
        if (c.kind === 'quiz') App.go('chapter', { ch: c.no });
        else if (c.kind === 'assemble') App.go('ch6', {});
        else if (c.kind === 'homework') App.go('ch8', {});
        else App.go('ch7', {});
      }
    }, [
      el('span', { class: 'chap__no', text: c.no + '장' }),
      el('span', {}, [
        el('span', { class: 'chap__t', text: c.title }),
        el('br'), el('span', { class: 'chap__s', text: sub })
      ]),
      el('span', { class: (st.cleared || (c.repeat && open)) ? 'badge' : 'badge badge--locked',
        text: c.repeat && open ? '매일' : st.cleared ? '완료' : (open ? '열림' : '잠김') })
    ]);
    return btn;
  }

  function view() {
    var g = State.get();
    var root = el('div', {});
    var due = State.dueReviews().length;

    root.appendChild(el('div', { class: 'topbar' }, [
      el('span', {}),
      el('div', { class: 'topbar__t', text: '내 조수' }),
      el('button', {
        class: 'topbar__btn', type: 'button', 'aria-label': '보호자 화면',
        onclick: function () { App.go('guardian'); }
      }, ['☰'])
    ]));

    root.appendChild(el('div', { 'data-motion': 'pop' }, [cluster(g)]));
    root.appendChild(el('p', { class: 't-meta', text: ONE_LINE, style: 'text-align:center;margin-bottom:12px' }));

    root.appendChild(el('div', { 'data-motion': 'rise', style: 'display:grid;gap:12px' }, [
      abilityBox(g),
      due > 0 ? el('button', {
        class: 'chap', type: 'button',
        onclick: function () { App.go('review'); }
      }, [
        el('span', { class: 'chap__no', text: '복습' }),
        el('span', {}, [
          el('span', { class: 'chap__t', text: '다시 볼 문제가 ' + due + '개 있어' }),
          el('br'), el('span', { class: 'chap__s', text: '틀린 문제를 며칠 뒤에 다시 내.' })
        ]),
        el('span', { class: 'badge', text: String(due) })
      ]) : null,
      el('div', { class: 'chapters' }, Chapters.LIST.map(function (c) { return chapterTile(c, g); }))
    ]));

    root.appendChild(el('div', { class: 'btn-zone' }, [
      el('button', {
        class: 'btn btn--ghost btn--block', type: 'button',
        onclick: function () { App.go('guardian'); }
      }, ['보호자 화면 · 개인정보'])
    ]));

    return root;
  }

  App.register('home', { skin: 'game', title: '내 조수', view: view });
})(window);
