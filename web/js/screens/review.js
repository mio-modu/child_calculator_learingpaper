/* ==========================================================================
   review.js — 복습 큐 (T11)
   --------------------------------------------------------------------------
   원칙 3: 틀린 문항은 복습 큐에 넣어 2~3일 뒤 다시 낸다. 맞히면 큐에서 빠진다.
   무료 사용자도 복습은 전부 쓸 수 있다. 시간 제한은 없다.
   ========================================================================== */
(function (w) {
  'use strict';
  var el = UI.el;

  var R = null;  // { list, i, ok, no, node }

  function head(sub) {
    return el('div', {}, [
      el('div', { class: 'topbar' }, [
        el('button', {
          class: 'topbar__btn', type: 'button', 'aria-label': '뒤로',
          onclick: function () { App.go('home'); }
        }, ['←']),
        el('div', { class: 'topbar__t', text: '복습' }),
        el('span', {})
      ]),
      el('p', { class: 't-meta', text: sub })
    ]);
  }

  function paint() {
    var root = R.node;
    UI.clear(root);

    if (R.i >= R.list.length) {
      root.appendChild(head('끝'));
      var box = el('div', { 'data-motion': 'rise', style: 'display:grid;gap:16px' });
      root.appendChild(box);
      box.appendChild(el('div', { class: 'card' }, [
        el('h2', { class: 't-xl display', text: '복습 끝' }),
        el('p', { class: 't-base', text: '맞힌 문제 ' + R.ok + '개' + (R.no ? ' · 다시 볼 문제 ' + R.no + '개' : '') }),
        el('p', { class: 't-sm muted', text: '맞힌 문제는 큐에서 빠졌어. 남은 건 며칠 뒤에 또 낼 거야.' }),
        el('p', { class: 't-sm muted', text: '큐에 남은 문제 ' + State.reviewCount() + '개' })
      ]));
      box.appendChild(el('div', { class: 'btn-zone' }, [
        el('button', { class: 'btn btn--block', type: 'button',
          onclick: function () { App.go('home'); } }, ['내 조수 보기'])
      ]));
      UI.reveal(root);
      return;
    }

    var item = R.list[R.i];
    var found = Chapters.findQuestion(item.qid);
    if (!found) { R.i++; paint(); return; }

    root.appendChild(head((R.i + 1) + ' / ' + R.list.length + ' · ' + found.ch + '장에서 틀린 문제'));
    var b2 = el('div', { 'data-motion': 'rise', style: 'display:grid;gap:16px' });
    root.appendChild(b2);
    b2.appendChild(Quiz.render(found.q, {
      stage: State.get().stage,
      streak: R.streak,
      retry: true,
      score: false,     /* 복습은 점수를 겨루는 자리가 아니다 */
      onDone: function (correct, info) {
        /* 한 번에 맞혀야 큐에서 빠진다. 다시 골라 맞힌 것은 아직 몸에 안 붙었다 */
        State.answer(found.ch, item.qid, info.clean);
        if (info.clean) { R.ok++; R.streak = (R.streak | 0) + 1; } else { R.no++; R.streak = 0; }
        R.i++;
        paint();
      }
    }));
    UI.reveal(root);
  }

  App.register('review', {
    skin: 'game',
    title: '복습',
    view: function () {
      var node = el('div', {});
      var due = State.dueReviews();
      if (!due.length) {
        node.appendChild(head('지금은 없어'));
        node.appendChild(el('div', { class: 'card' }, [
          el('h2', { class: 't-lg display', text: '지금 다시 볼 문제가 없어' }),
          el('p', { class: 't-sm muted',
            text: '틀린 문제는 2~3일 뒤에 다시 나와. 큐에 ' + State.reviewCount() + '개 들어 있어.' })
        ]));
        node.appendChild(el('div', { class: 'btn-zone' }, [
          el('button', { class: 'btn btn--block', type: 'button',
            onclick: function () { App.go('home'); } }, ['돌아가기'])
        ]));
        return node;
      }
      R = { list: due.slice(0, 10), i: 0, ok: 0, no: 0, streak: 0, node: node };
      paint();
      return node;
    }
  });
})(window);
