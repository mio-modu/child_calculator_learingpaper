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
        onclick: function () {
          S.phase = 'quiz'; S.qi = 0; S.ok = 0; S.no = 0; S.streak = 0; S.pts = 0; render();
        }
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
    /* 점수를 상시 보여 준다. 끝나고서야 알려 주면 푸는 동안은 깜깜하다 */
    root.appendChild(head(ch, '마디 ' + (idx + 1) + ' · 문제 ' + (S.qi + 1) + '/' + step.qids.length +
      ' · ' + S.pts + '점'));
    var box = body(root);
    box.appendChild(stepsBar(ch, idx));
    box.appendChild(Quiz.render(q, {
      stage: State.get().stage,
      streak: S.streak,
      retry: true,      /* 평소 학습은 몇 번이든 다시 고른다 */
      timed: true,      /* 시간은 보너스일 뿐 — 다 되어도 문항은 그대로 있다 */
      onDone: function (correct, info) {
        /* 복습 큐는 '한 번에 맞혔나'로 정한다. 다시 골라 맞힌 것은 아직 몸에 안 붙었다 */
        State.answer(ch.no, qid, info.clean);
        if (info.clean) S.ok++; else S.no++;
        S.pts += info.pts | 0;
        S.streak = (info.clean && info.inTime) ? S.streak + 1 : 0;
        S.qi++;
        if (S.qi >= step.qids.length) { S.phase = 'stepdone'; }
        render();
      }
    }));
    return root;
  }

  /* --- 조수 수첩 -----------------------------------------------------------
     마디를 하나 지날 때마다 조수가 수첩에 한 줄 적는다. 그게 쌓여 장 끝의 능력이 된다.

     장 단위 보상만 있으면 네 문항을 푸는 동안 아무 일도 안 일어난다 —
     문제를 맞히는 것 자체는 재미가 아니라 과제다. 보상 간격을 마디로 줄인다.

     이것은 경험치 바가 아니다. 늘어나는 건 숫자가 아니라 **조수가 알게 된 말**이고,
     성장(외형·대사·능력 셋)은 그대로 장 단위로 둔다. 수첩은 그 아래 층이다.
     따로 저장하지 않는다 — 지난 마디 id 로 steps 에서 그대로 읽는다. */
  function noteBook(ch, justId) {
    var saved = State.chap(ch.no).steps;
    var got = ch.steps.filter(function (s) { return saved.indexOf(s.id) >= 0; });
    var left = ch.steps.length - got.length;
    var reward = (Chapters.byNo(ch.no) || {}).reward || '';
    return el('div', { class: 'card' }, [
      el('div', { class: 'slot__label', text: '조수 수첩' }),
      el('ul', { class: 'rec' }, got.map(function (s) {
        return el('li', { class: s.id === justId ? 'is-new' : '', text: s.note || s.title });
      })),
      el('p', { class: 't-meta', style: 'margin-top:8px', text: left
        ? '앞으로 ' + left + '줄. 다 적으면 — 「' + reward + '」'
        : '수첩을 다 채웠어. 진짜로 되는지는 보스전에서 확인하자.' })
    ]);
  }

  /* --- 점수표 --------------------------------------------------------------
     이 마디를 **다시 풀 이유**를 만든다. 지난 점수를 넘는 것이 보상이다.
     경험치 바가 아니다 — 성장(외형·대사·능력 셋)은 그대로 장 단위로 둔다.
     여기 숫자는 이 마디 안에서만 산다. */
  function scoreCard(S, rec) {
    var kids = [
      el('div', { class: 'score__row' }, [
        el('span', { class: 'slot__label', text: '이번 점수' }),
        el('b', { class: 'score__now', text: (S.pts | 0) + '점' })
      ])
    ];
    if (rec.first) {
      kids.push(el('p', { class: 't-meta', text: '이게 이 마디의 첫 기록이야. 다시 풀면 넘을 수 있어.' }));
    } else if (rec.isNew) {
      kids.push(el('p', { class: 'score__new', text: '최고 기록 경신! 지난번은 ' + rec.was + '점이었어.' }));
    } else {
      kids.push(el('p', { class: 't-meta', text: '최고 기록 ' + rec.best + '점 — 다시 풀면 넘을 수 있어.' }));
    }
    return el('div', { class: 'card score' }, kids);
  }

  /* --- 마디 완료 ---------------------------------------------------------- */
  function stepDoneView(ch, idx) {
    State.stepDone(ch.no, ch.steps[idx].id);
    var step = ch.steps[idx];
    var last = idx >= ch.steps.length - 1;
    var root = el('div', {});
    root.appendChild(head(ch, '마디 ' + (idx + 1) + ' 끝'));
    var box = body(root);
    box.appendChild(stepsBar(ch, idx));

    /* 조수는 '적었다'고만 말한다. 적은 내용은 바로 아래 수첩에 있다 —
       같은 문장을 말풍선과 수첩에 두 번 쓰면 수첩이 메아리로 읽힌다 */
    box.appendChild(el('div', { class: 'say' }, [
      el('div', { html: Art.face(State.get().stage) }),
      el('p', { text: '방금 걸 수첩에 적어 뒀어.' })
    ]));
    box.appendChild(noteBook(ch, step.id));

    /* 점수는 작게 둔다. 이 화면의 주인공은 수첩이지 채점표가 아니다.
       '다시 볼 문제 3개' 가 제목만 한 크기로 뜨면, 벌이 없다고 해 놓고 벌처럼 읽힌다.

       대신 **말 한 줄은 성적에 따라 달라진다.** 네 문제를 다 맞힌 아이와
       한 문제를 맞힌 아이에게 같은 문장을 주면 둘 다 아무 말도 못 들은 것이 된다.
       낮은 쪽도 "분발해"가 아니라 "다시 볼 수 있어"다 — 벌이 아니라 다음 차례다. */
    var rec = State.stepScore(ch.no, step.id, S.pts | 0);
    box.appendChild(el('p', { class: 'grade', text: Quiz.grade(S.ok, S.ok + S.no) }));
    box.appendChild(scoreCard(S, rec));
    box.appendChild(el('p', { class: 't-meta', text: S.no > 0
      ? '다시 볼 문제 ' + S.no + '개 — 며칠 뒤에 다시 낼게. 그냥 넘어가도 돼.'
      : '다시 볼 문제는 없어.' }));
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
    /* 수첩을 다시 보여 준다 — 보스전은 '적어 둔 걸 진짜 아는지' 확인하는 자리다 */
    box.appendChild(noteBook(ch, null));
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
          el('span', { class: 'chap__s', text: done
            ? ((State.chap(ch.no).best || {})[s.id]
                ? '최고 ' + (State.chap(ch.no).best || {})[s.id] + '점 · 다시 풀어 넘어 봐'
                : '지났어 · 다시 볼 수 있어')
            : '문제 ' + s.qids.length + '개' })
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
