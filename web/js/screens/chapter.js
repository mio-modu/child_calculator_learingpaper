/* ==========================================================================
   chapter.js — 1~5장 공통 진행 화면 (T11)
   --------------------------------------------------------------------------
   한 화면에 개념 하나. 평소 학습에 시간 제한이 없다.
   오답에 벌이 없다. 조수가 한 줄로 설명하고 넘어간다.
   마디를 모두 지나면 보스전이 열린다.
   ========================================================================== */
(function (w) {
  'use strict';
  var el = UI.el;

  var S = null;   // 화면 안에서만 쓰는 진행 상태

  function body(root) {
    var box = el('div', { 'data-motion': 'rise', style: 'display:grid;gap:16px' });
    root.appendChild(box);
    return box;
  }

  function stepsBar(ch, curIdx) {
    var saved = State.chap(ch.no).steps;
    return el('div', { class: 'steps', 'aria-hidden': 'true' }, ch.steps.map(function (s, i) {
      var cls = saved.indexOf(s.id) >= 0 ? 'on' : (i === curIdx ? 'here' : '');
      return el('i', { class: cls });
    }));
  }

  function head(ch, sub) {
    return el('div', {}, [
      el('div', { class: 'topbar' }, [
        el('button', {
          class: 'topbar__btn', type: 'button', 'aria-label': '뒤로',
          onclick: function () { App.go('home'); }
        }, ['←']),
        el('div', { class: 'topbar__t', text: ch.no + '장 · ' + ch.title }),
        el('span', {})
      ]),
      el('p', { class: 't-meta', text: sub })
    ]);
  }

  /* --- 전/후 비교 ---------------------------------------------------------
     같은 조수인데 지시에 따라 결과가 달라지는 것을 눈으로 보여 준다.
     3·4장의 성장 체감이 여기서 나온다. 레이어를 새로 만들지 않고
     같은 2겹 안에서 색 대비로만 나눈다. */
  function demoCard(d) {
    return el('div', { class: 'demo' }, [
      el('div', { class: 'demo__row demo__row--bad' }, [
        el('span', { class: 'demo__tag', text: '이렇게 시키면' }),
        el('p', { class: 'demo__ask', text: d.badAsk }),
        el('p', { class: 'demo__ans', text: d.badAns })
      ]),
      el('div', { class: 'demo__row demo__row--good' }, [
        el('span', { class: 'demo__tag', text: '이렇게 시키면' }),
        el('p', { class: 'demo__ask', text: d.goodAsk }),
        el('p', { class: 'demo__ans', text: d.goodAns })
      ])
    ]);
  }

  /* --- 개념 카드 — 개념은 하나다 ----------------------------------------- */
  function conceptView(ch, idx) {
    var step = ch.steps[idx];
    var root = el('div', {});
    root.appendChild(head(ch, '마디 ' + (idx + 1) + ' / ' + ch.steps.length + ' · ' + step.title));
    var box = body(root);
    box.appendChild(stepsBar(ch, idx));
    box.appendChild(el('div', { class: 'card' }, [
      el('h2', { class: 't-xl display', text: step.concept.lead })
    ].concat(step.concept.body.map(function (t) {
      return el('p', { class: 't-base', text: t });
    }))));
    box.appendChild(el('div', { class: 'say' }, [
      el('div', { html: Art.face(State.get().stage) }),
      el('p', { text: step.concept.mori })
    ]));
    if (step.concept.demo) box.appendChild(demoCard(step.concept.demo));
    box.appendChild(el('div', { class: 'btn-zone' }, [
      el('button', {
        class: 'btn btn--block', type: 'button',
        onclick: function () { S.phase = 'quiz'; S.qi = 0; S.ok = 0; S.no = 0; render(); }
      }, ['문제 풀기 (' + step.qids.length + '개)'])
    ]));
    return root;
  }

  /* --- 문항 --------------------------------------------------------------- */
  function quizView(ch, idx) {
    var step = ch.steps[idx];
    var qid = step.qids[S.qi];
    var q = ch.questions[qid];
    var root = el('div', {});
    root.appendChild(head(ch, '마디 ' + (idx + 1) + ' · 문제 ' + (S.qi + 1) + '/' + step.qids.length));
    var box = body(root);
    box.appendChild(stepsBar(ch, idx));
    box.appendChild(Quiz.render(q, {
      stage: State.get().stage,
      onDone: function (correct) {
        State.answer(ch.no, qid, correct);
        if (correct) S.ok++; else S.no++;
        S.qi++;
        if (S.qi >= step.qids.length) { S.phase = 'stepdone'; }
        render();
      }
    }));
    return root;
  }

  /* --- 마디 완료 ---------------------------------------------------------- */
  function stepDoneView(ch, idx) {
    State.stepDone(ch.no, ch.steps[idx].id);
    var last = idx >= ch.steps.length - 1;
    var root = el('div', {});
    root.appendChild(head(ch, '마디 ' + (idx + 1) + ' 끝'));
    var box = body(root);
    box.appendChild(stepsBar(ch, idx));
    box.appendChild(el('div', { class: 'card' }, [
      el('h2', { class: 't-lg display', text: ch.steps[idx].title + ' — 지났어' }),
      el('p', { class: 't-base', text: '맞힌 문제 ' + S.ok + '개' +
        (S.no > 0 ? ' · 다시 볼 문제 ' + S.no + '개' : '') }),
      S.no > 0 ? el('p', { class: 't-sm muted', text: '틀린 문제는 며칠 뒤에 다시 낼 거야. 지금은 그냥 넘어가도 돼.' }) : null
    ]));
    box.appendChild(el('div', { class: 'btn-zone' }, [
      el('button', {
        class: 'btn btn--block', type: 'button',
        onclick: function () {
          if (last) { S.phase = 'bossgate'; }
          else { S.idx = idx + 1; S.phase = 'concept'; }
          render();
        }
      }, [last ? '보스전으로' : '다음 마디'])
    ]));
    return root;
  }

  /* --- 보스전 입구 -------------------------------------------------------- */
  function bossGateView(ch) {
    var st = State.chap(ch.no);
    var root = el('div', {});
    root.appendChild(head(ch, '마디를 다 지났어'));
    var box = body(root);
    box.appendChild(el('div', { class: 'card' }, [
      el('h2', { class: 't-xl display', text: ch.boss.title }),
      el('p', { class: 't-base', text: ch.boss.intro }),
      el('p', { class: 't-sm muted', text: '여기서 실패해도 잃는 건 없어. 보스전만 다시 하면 돼.' })
    ]));
    box.appendChild(el('div', { class: 'say' }, [
      el('div', { html: Art.face(State.get().stage) }),
      el('p', { text: Growth.say(State.get().stage, 'boss', 0) })
    ]));
    box.appendChild(el('div', { class: 'btn-zone' }, [
      el('button', {
        class: 'btn btn--block', type: 'button',
        onclick: function () { App.go('boss', { ch: ch.no }); }
      }, [st.boss.cleared ? '보스전 다시' : '보스전 시작']),
      el('button', {
        class: 'btn btn--ghost btn--block', type: 'button',
        onclick: function () { S.phase = 'map'; render(); }
      }, ['마디 다시 보기'])
    ]));
    return root;
  }

  /* --- 마디 목록 ---------------------------------------------------------- */
  function mapView(ch) {
    var saved = State.chap(ch.no).steps;
    var root = el('div', {});
    root.appendChild(head(ch, ch.subtitle));
    var box = body(root);
    box.appendChild(el('div', { class: 'chapters' }, ch.steps.map(function (s, i) {
      var done = saved.indexOf(s.id) >= 0;
      return el('button', {
        class: 'chap' + (done ? ' is-clear' : ''), type: 'button',
        onclick: function () { S.idx = i; S.phase = 'concept'; render(); }
      }, [
        el('span', { class: 'chap__no', text: String(i + 1) }),
        el('span', {}, [
          el('span', { class: 'chap__t', text: s.title }),
          el('br'),
          el('span', { class: 'chap__s', text: done ? '지났어 · 다시 볼 수 있어' : '문제 ' + s.qids.length + '개' })
        ]),
        el('span', { class: done ? 'badge' : 'badge badge--locked', text: done ? '완료' : '－' })
      ]);
    })));
    if (saved.length >= ch.steps.length) {
      box.appendChild(el('div', { class: 'btn-zone' }, [
        el('button', {
          class: 'btn btn--block', type: 'button',
          onclick: function () { App.go('boss', { ch: ch.no }); }
        }, [State.chap(ch.no).boss.cleared ? '보스전 다시' : '보스전 시작'])
      ]));
    }
    return root;
  }

  var host = null;
  function render() {
    var ch = S.ch;
    var node;
    if (S.phase === 'map') node = mapView(ch);
    else if (S.phase === 'bossgate') node = bossGateView(ch);
    else if (S.phase === 'stepdone') node = stepDoneView(ch, S.idx);
    else if (S.phase === 'quiz') node = quizView(ch, S.idx);
    else node = conceptView(ch, S.idx);
    UI.clear(host);
    while (node.firstChild) host.appendChild(node.firstChild);
    UI.reveal(host);
    w.scrollTo(0, 0);
  }

  App.register('chapter', {
    skin: 'game',
    title: '장',
    view: function (params) {
      var no = (params && params.ch) | 0 || 1;
      var ch = Chapters.content(no);
      host = el('div', {});
      if (!ch) {
        host.appendChild(el('div', { class: 'card' }, [
          el('p', { class: 't-base', text: no + '장은 아직 준비 중이야.' }),
          el('button', { class: 'btn', type: 'button', onclick: function () { App.go('home'); } }, ['돌아가기'])
        ]));
        return host;
      }
      var saved = State.chap(no);
      var firstUndone = 0;
      for (var i = 0; i < ch.steps.length; i++) {
        if (saved.steps.indexOf(ch.steps[i].id) < 0) { firstUndone = i; break; }
        firstUndone = ch.steps.length;
      }
      S = { ch: ch, idx: Math.min(firstUndone, ch.steps.length - 1), qi: 0, ok: 0, no: 0,
            phase: firstUndone >= ch.steps.length ? (saved.cleared ? 'map' : 'bossgate') : 'concept' };
      render();
      return host;
    }
  });
})(window);
