/* ==========================================================================
   boss.js — 보스전 (T11)
   --------------------------------------------------------------------------
   원칙 2: 시간 제한은 각 장 끝 보스전에만 둔다.
   실패해도 잃는 것이 없다. 보스전만 다시 하면 된다. 생명 차감 같은 벌은 없다.
   ========================================================================== */
(function (w) {
  'use strict';
  var el = UI.el;

  var T = null;   // { ch, left, total, qi, ok, timer, phase, node }

  function stop() {
    if (T && T.timer) { w.clearInterval(T.timer); T.timer = null; }
  }
  w.CHAPTER_TIMER_STOP = stop;

  function timerBox() {
    var pct = Math.max(0, T.left / T.total * 100);
    var low = T.left <= 15;
    return el('div', { class: 'timer' + (low ? ' is-low' : ''), role: 'timer', 'aria-live': 'off' }, [
      el('span', { class: 't-meta', text: '남은 시간' }),
      el('span', { class: 'timer__track' }, [
        el('span', { class: 'timer__fill', style: 'width:' + pct.toFixed(1) + '%' })
      ]),
      el('span', { class: 'timer__num', text: T.left + '초' })
    ]);
  }

  function head() {
    return el('div', { class: 'topbar' }, [
      el('button', {
        class: 'topbar__btn', type: 'button', 'aria-label': '그만두기',
        onclick: function () { stop(); App.go('chapter', { ch: T.ch.no }); }
      }, ['←']),
      el('div', { class: 'topbar__t', text: T.ch.boss.title }),
      el('span', {})
    ]);
  }

  function paintQuestion() {
    var qid = T.ch.boss.qids[T.qi];
    var q = T.ch.questions[qid];
    var root = T.node;
    UI.clear(root);
    root.appendChild(head());
    root.appendChild(timerBox());
    root.appendChild(el('p', { class: 't-meta',
      text: '문제 ' + (T.qi + 1) + ' / ' + T.ch.boss.qids.length + ' · 맞힌 개수 ' + T.ok }));
    root.appendChild(Quiz.render(q, {
      stage: State.get().stage,
      fast: true,
      streak: T.streak,
      score: false,     /* 보스전은 점수가 아니라 통과·실패로만 말한다 */
      onDone: function (correct) {
        if (T.phase !== 'play') return;
        State.answer(T.ch.no, qid, correct);
        if (correct) { T.ok++; T.streak++; } else { T.streak = 0; }
        T.qi++;
        if (T.qi >= T.ch.boss.qids.length) finish();
        else paintQuestion();
      }
    }));
    UI.reveal(root);
  }

  function tick() {
    T.left--;
    if (T.phase !== 'play') return;
    var box = T.node.querySelector('.timer');
    if (box) {
      var fresh = timerBox();
      box.parentNode.replaceChild(fresh, box);
    }
    if (T.left <= 0) { finish(true); }
  }

  function finish(timeOver) {
    stop();
    T.phase = 'done';
    var cleared = !timeOver && T.ok >= T.ch.boss.need;
    State.bossResult(T.ch.no, cleared, T.left);

    if (cleared) {
      var res = State.clearChapter(T.ch.no);
      App.go('levelup', { ch: T.ch.no, res: res });
      return;
    }

    var root = T.node;
    UI.clear(root);
    root.appendChild(head());
    var box = el('div', { 'data-motion': 'rise', style: 'display:grid;gap:16px' });
    root.appendChild(box);
    box.appendChild(el('div', { class: 'card' }, [
      el('h2', { class: 't-xl display', text: timeOver ? '시간이 끝났어' : '조금 더 필요해' }),
      el('p', { class: 't-base', text: '맞힌 개수 ' + T.ok + ' / ' + T.ch.boss.qids.length +
        ' · 필요한 개수 ' + T.ch.boss.need }),
      el('p', { class: 't-sm muted', text: '잃은 건 아무것도 없어. 보스전만 다시 하면 돼.' })
    ]));
    box.appendChild(el('div', { class: 'say' }, [
      el('div', { html: Art.face(State.get().stage) }),
      el('p', { text: '아까 틀린 건 적어 뒀어. 다시 해 보자.' })
    ]));
    box.appendChild(el('div', { class: 'btn-zone' }, [
      el('button', {
        class: 'btn btn--block', type: 'button',
        onclick: function () { App.replace('boss', { ch: T.ch.no }); }
      }, ['보스전만 다시']),
      el('button', {
        class: 'btn btn--ghost btn--block', type: 'button',
        onclick: function () { App.go('chapter', { ch: T.ch.no }); }
      }, ['마디 다시 보기'])
    ]));
    UI.reveal(root);
  }

  App.register('boss', {
    skin: 'game',
    title: '보스전',
    view: function (params) {
      var no = (params && params.ch) | 0 || 1;
      var ch = Chapters.content(no);
      var node = el('div', {});
      if (!ch) { node.appendChild(el('p', { text: '준비 중이야.' })); return node; }

      stop();
      State.bossTry(no);
      T = { ch: ch, total: ch.boss.timeSec, left: ch.boss.timeSec,
            qi: 0, ok: 0, streak: 0, timer: null, phase: 'play', node: node };
      T.timer = w.setInterval(tick, 1000);
      paintQuestion();
      return node;
    }
  });
})(window);
