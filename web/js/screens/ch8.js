/* ==========================================================================
   ch8.js — 8장 숙제 도우미 (T11)
   --------------------------------------------------------------------------
   앞의 일곱 장과 다른 점이 둘 있다.

   1) 깨고 끝나는 장이 아니다. 숙제가 있을 때마다 다시 연다.
   2) 그래서 성장이 상태값이 아니라 '기술'로 열린다 (growth.js 의 EXTRA).
      그리고 기술이 열리면 설명만 뜨는 게 아니라 이 화면에 칸이 실제로 하나 더 생긴다.
      1회차에는 칸이 둘, 7회차에는 여섯이다. 쓸수록 묻는 법이 늘어난다.

   조수는 숙제를 대신 해 주지 않는다. 걸음만 쪼개 준다. 그 말을 화면에도 적는다.
   외부 AI 호출 0회 — 걸음은 전부 ch8-homework.js 의 표에서 나온다.
   아이가 쓴 글을 받지 않는다. 고르는 칸뿐이라 서버로 보낼 것 자체가 없다.
   ========================================================================== */
(function (w) {
  'use strict';
  var el = UI.el;
  var CH = 8;

  var S = null;
  var mountRoot = null;

  function fresh() {
    return {
      phase: 'intro',
      pick: { what: 'math', where: 'none', stuck: null, due: 'tomorrow', cond: null },
      steps: [],
      later: 0,
      done: {},      // 터뜨린 걸음 번호
      finished: null // { runs, opened }
    };
  }

  /* 받침이 있으면 '이', 없으면 '가'. 기술 이름이 늘어도 조사가 안 틀어진다 */
  function iga(word) {
    var last = String(word || '').slice(-1);
    var code = last.charCodeAt(0);
    if (code < 0xAC00 || code > 0xD7A3) return '가';
    return ((code - 0xAC00) % 28) ? '이' : '가';
  }

  function skills() { return State.ch8Skills(); }
  function has(k) { return State.ch8Has(k); }

  function head() {
    return el('div', {}, [
      el('div', { class: 'topbar' }, [
        el('button', {
          class: 'topbar__btn', type: 'button', 'aria-label': '뒤로',
          onclick: function () { App.go('home'); }
        }, ['←']),
        el('div', { class: 'topbar__t', text: '8장 · 숙제 도우미' }),
        el('span', {})
      ])
    ]);
  }

  function say(text) {
    return el('div', { class: 'say' }, [
      el('div', { html: Art.face(State.get().stage) }),
      el('p', { text: text })
    ]);
  }

  function box() {
    return el('div', { 'data-motion': 'rise', style: 'display:grid;gap:16px' });
  }

  /* --- 들머리 ------------------------------------------------------------- */
  function introView() {
    var runs = State.ch8Runs();
    var root = el('div', {});
    var b = box();
    root.appendChild(head());
    root.appendChild(b);

    b.appendChild(el('div', { class: 'desk' }, [
      el('span', { class: 'scene', html: Scene.desk(runs ? 1 : 0) })
    ]));
    b.appendChild(say(Growth.say(State.get().stage, 'home', runs)));

    b.appendChild(el('div', { class: 'asm' }, [
      el('div', { class: 'asm__t', text: '먼저 약속' }),
      el('div', { class: 'asm__s', text: '숙제를 대신 해 주지 않아.' }),
      el('p', { class: 't-meta', style: 'margin-top:8px',
        text: '내가 주는 건 다음 한 걸음뿐이야. 하는 건 너고, 그래야 네 숙제가 돼.' })
    ]));

    /* 열린 기술 — 쓸수록 늘어난다 */
    b.appendChild(skillCards());

    b.appendChild(el('div', { class: 'btn-zone' }, [
      el('button', {
        class: 'btn btn--primary btn--block', type: 'button',
        onclick: function () { S.phase = 'pick'; render(); }
      }, [runs ? '오늘 숙제 쪼개기' : '숙제 쪼개 보기'])
    ]));

    var log = State.ch8Log();
    if (log.length) {
      b.appendChild(el('div', { class: 'slot' }, [
        el('div', { class: 'slot__label', text: '지금까지 한 일' }),
        el('ul', { class: 'rec' }, log.slice(-4).reverse().map(function (r) {
          return el('li', { text: r.line || '' });
        }))
      ]));
    }
    return root;
  }

  function skillCards() {
    var have = skills();
    var next = Growth.nextExtra(State.ch8Runs());
    var kids = Growth.EXTRA.map(function (e) {
      var on = have.indexOf(e.key) >= 0;
      return el('div', { class: on ? 'card8' : 'card8 card8--off' }, [
        el('div', { class: 'card8__t', html:
          (on ? '' : '아직 — ') + UI.esc(e.label) +
          (on && e.gives ? ' <b>· 「' + UI.esc(e.gives) + '」 칸</b>' : '') }),
        el('div', { class: 'card8__w', text: on ? e.why : '숙제를 더 끝내면 열려.' })
      ]);
    });
    return el('div', {}, [
      el('div', { class: 'slot__label',
        text: next ? 'AI 쓰는 법 — 다음에 열리는 건 「' + next.label + '」'
                   : 'AI 쓰는 법 — 일곱 가지 다 열었다' }),
      el('div', { class: 'cards' }, kids)
    ]);
  }

  /* --- 칸 고르기 ----------------------------------------------------------
     열린 기술이 칸을 하나씩 더 열어 준다. 여기가 이 장의 심장이다. */
  function chipRow(label, list, cur, onPick, note) {
    return el('div', { class: 'slot' }, [
      el('div', { class: 'slot__label', html: UI.esc(label) +
        (note ? ' <b>— ' + UI.esc(note) + '</b>' : '') }),
      el('div', { class: 'chips', role: 'group', 'aria-label': label },
        list.map(function (o) {
          return el('button', {
            class: 'chip' + (cur === o.id ? ' is-on' : ''),
            type: 'button', 'aria-pressed': cur === o.id ? 'true' : 'false',
            onclick: function () { onPick(o.id); }
          }, [o.label]);
        }))
    ]);
  }

  function pickView() {
    var root = el('div', {});
    var b = box();
    root.appendChild(head());
    root.appendChild(b);

    /* 칸 1 — 무슨 숙제. 그림 타일 */
    b.appendChild(el('div', { class: 'slot' }, [
      el('div', { class: 'slot__label', text: '무슨 숙제야?' }),
      el('div', { class: 'tiles', role: 'group', 'aria-label': '무슨 숙제' },
        Ch8.SUBJECTS.map(function (s) {
          return el('button', {
            class: 'tile' + (S.pick.what === s.id ? ' is-on' : ''),
            type: 'button', 'aria-pressed': S.pick.what === s.id ? 'true' : 'false',
            onclick: function () { S.pick.what = s.id; render(); }
          }, [
            el('span', { class: 'tile__art', html: Scene.subject(s.id) }),
            el('span', { class: 'tile__t', text: s.label })
          ]);
        }))
    ]));

    /* 칸 2 — 어디까지 */
    if (has('where')) {
      b.appendChild(chipRow('어디까지 했어?', Ch8.PROGRESS, S.pick.where,
        function (id) { S.pick.where = id; render(); },
        '한 건 빼고 줄게'));
    }

    /* 칸 3 — 막힌 곳 */
    if (has('point')) {
      b.appendChild(chipRow('막힌 데가 어디야?',
        Ch8.STUCK.concat([{ id: null, label: '안 막혔어' }]), S.pick.stuck,
        function (id) { S.pick.stuck = id; render(); }));
    }

    /* 칸 4 — 언제까지 */
    b.appendChild(chipRow('언제까지야?', Ch8.DUE, S.pick.due,
      function (id) { S.pick.due = id; render(); },
      '시간은 안 재. 걸음 수만 줄여'));

    /* 칸 5 — 조건 */
    if (has('cond')) {
      b.appendChild(chipRow('조건을 걸래?',
        Ch8.CONDS.concat([{ id: null, label: '안 걸래' }]), S.pick.cond,
        function (id) { S.pick.cond = id; render(); },
        '6장에서 한 거야'));
    }

    b.appendChild(el('div', { class: 'btn-zone' }, [
      el('button', {
        class: 'btn btn--primary btn--block', type: 'button',
        onclick: function () {
          var r = Ch8.build(S.pick, skills());
          S.steps = r.steps;
          S.later = r.later;
          S.done = {};
          S.phase = 'steps';
          render();
        }
      }, ['쪼개 줘']),
      el('button', {
        class: 'btn btn--ghost btn--block', type: 'button',
        onclick: function () { S.phase = 'intro'; render(); }
      }, ['뒤로'])
    ]));
    return root;
  }

  /* --- 걸음 터뜨리기 ------------------------------------------------------- */
  function doneCount() { return Object.keys(S.done).length; }

  function stepsView() {
    var root = el('div', {});
    var b = box();
    root.appendChild(head());
    root.appendChild(b);

    var total = S.steps.length;
    var n = doneCount();
    var all = n >= total;

    /* 고른 숙제 그림과 책상을 나란히 둔다. 걸음을 끝낼수록 책상에 불이 켜진다 */
    b.appendChild(el('div', { class: 'desk' }, [
      el('span', { class: 'scene', html: Scene.subject(S.pick.what) }),
      el('span', { class: 'scene', html: Scene.desk(total ? n / total : 0) })
    ]));
    b.appendChild(el('div', { class: 'left' }, [
      el('span', { text: '끝낸 걸음' }),
      el('b', { text: n + ' / ' + total })
    ]));

    b.appendChild(el('div', { class: 'blks' }, S.steps.map(function (st, i) {
      var isDone = !!S.done[i];
      var kids = [
        el('span', { class: 'blk__n', text: isDone ? '✓' : String(i + 1) }),
        el('span', {}, [
          el('span', { class: 'blk__t', text: st.text }),
          st.sample ? el('span', { class: 'blk__ex', text: '이런 식으로 — ' + st.sample }) : null,
          st.tip ? el('span', { class: 'blk__tip', text: st.tip }) : null
        ])
      ];
      return el('button', {
        class: 'blk' + (isDone ? ' is-done' : ''),
        type: 'button',
        'aria-pressed': isDone ? 'true' : 'false',
        onclick: function (e) {
          if (S.done[i]) return;
          S.done[i] = true;
          /* 한 번 튀고 멈춘다. 다시 그리기 전에 애니메이션만 보여 준다 */
          var node = e.currentTarget;
          node.classList.add('is-pop');
          w.setTimeout(render, 260);
        }
      }, kids);
    })));

    if (S.later > 0) {
      b.appendChild(el('p', { class: 't-meta',
        text: '남은 ' + S.later + ' 걸음은 숨긴 게 아니라 다음으로 미뤄 둔 거야. 또 열면 돼.' }));
    }

    b.appendChild(el('div', { class: 'btn-zone' }, [
      all
        ? el('button', {
            class: 'btn btn--primary btn--block', type: 'button',
            onclick: finish
          }, ['다 했어!'])
        : el('button', {
            class: 'btn btn--ghost btn--block', type: 'button',
            onclick: function () { App.go('home'); }
          }, ['오늘은 여기까지'])
    ]));

    if (!all) {
      b.appendChild(el('p', { class: 't-meta',
        text: '끝낸 걸음을 눌러서 지워. 다 못 해도 괜찮아 — 나가도 혼나지 않아.' }));
    }
    return root;
  }

  /* --- 끝 ------------------------------------------------------------------ */
  function stamp() {
    var d = new Date(State.now());
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  }

  function finish() {
    var sub = Ch8.byId(Ch8.SUBJECTS, S.pick.what);
    var line = stamp() + ' · ' + (sub ? sub.label : '숙제') +
               ' — 걸음 ' + S.steps.length + '개 끝냄';
    /* 고른 칸의 id 와 걸음 수만 남긴다. 아이가 쓴 글은 애초에 받지 않는다 */
    S.finished = State.ch8Finish({
      t: Date.now(), what: S.pick.what, where: S.pick.where,
      stuck: S.pick.stuck, due: S.pick.due, cond: S.pick.cond,
      steps: S.steps.length, line: line
    });
    S.phase = 'done';
    render();
  }

  function doneView() {
    var root = el('div', {});
    var b = box();
    var f = S.finished || { runs: 1, opened: [] };
    root.appendChild(head());
    root.appendChild(b);

    b.appendChild(el('div', { class: 'desk' }, [
      el('span', { class: 'scene', html: Scene.subject(S.pick.what) }),
      el('span', { class: 'scene', html: Scene.desk(true) })
    ]));
    b.appendChild(say(Ch8.doneSay(f.runs)));

    b.appendChild(el('div', { class: 'asm' }, [
      el('div', { class: 'asm__t', text: '오늘 한 일' }),
      el('div', { class: 'asm__s', text: (State.ch8Log().slice(-1)[0] || {}).line || '' }),
      el('p', { class: 't-meta', style: 'margin-top:8px',
        text: '이 기록은 이 기기에만 남아. 어디로도 안 보내.' })
    ]));

    if (f.opened && f.opened.length) {
      b.appendChild(el('div', {}, [
        el('div', { class: 'slot__label', text: '새로 열린 AI 쓰는 법' }),
        el('div', { class: 'cards' }, f.opened.map(function (e) {
          return el('div', { class: 'card8 grow-burst' }, [
            el('div', { class: 'card8__t', html: UI.esc(e.label) +
              (e.gives ? ' <b>· 「' + UI.esc(e.gives) + '」 칸이 생겼어</b>' : '') }),
            el('div', { class: 'card8__w', text: e.why })
          ]);
        }))
      ]));
    }

    var next = Growth.nextExtra(f.runs);
    b.appendChild(el('p', { class: 't-meta',
      text: next ? '다음에 또 하면 「' + next.label + '」' + iga(next.label) + ' 열려.'
                 : '일곱 가지를 다 열었어. 이제 혼자서도 잘 물을 수 있어.' }));

    var firstClear = !State.chap(CH).cleared;
    b.appendChild(el('div', { class: 'btn-zone' }, [
      el('button', {
        class: 'btn btn--primary btn--block', type: 'button',
        onclick: function () {
          if (firstClear) {
            var r = State.clearChapter(CH);
            App.go('levelup', { ch: CH, res: r });
          } else {
            App.go('home');
          }
        }
      }, [firstClear ? '조수 보러 가기' : '집으로']),
      firstClear ? null : el('button', {
        class: 'btn btn--ghost btn--block', type: 'button',
        onclick: function () { S = fresh(); S.phase = 'pick'; render(); }
      }, ['다른 숙제도 쪼개기'])
    ]));
    return root;
  }

  function render() {
    if (!mountRoot) return;
    var node;
    if (S.phase === 'pick') node = pickView();
    else if (S.phase === 'steps') node = stepsView();
    else if (S.phase === 'done') node = doneView();
    else node = introView();
    UI.clear(mountRoot);
    while (node.firstChild) mountRoot.appendChild(node.firstChild);
    UI.reveal(mountRoot);
  }

  App.register('ch8', {
    skin: 'game',
    title: '8장 숙제 도우미',
    view: function () {
      S = fresh();
      mountRoot = el('div', {});
      render();
      return mountRoot;
    }
  });
})(window);
