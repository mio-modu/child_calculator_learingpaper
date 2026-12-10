/* ==========================================================================
   quiz.js — 문항 렌더러 (4유형)
   --------------------------------------------------------------------------
   mc     지식 선택형
   judge  상황 판단형
   spot   잘못 찾기형 — 조수 답에서 틀린 곳을 누른다
   order  순서 배열형
   원칙 5: 오답에 벌을 주지 않는다. 왜 틀렸는지 조수가 한 줄로 설명하고 넘어간다.
   원칙 2: 여기에는 타이머가 없다. 시간은 보스전 화면이 따로 돌린다.
   ========================================================================== */
(function (w) {
  'use strict';
  var el = UI.el, esc = UI.esc;

  /* --- 판정 한 줄 ---------------------------------------------------------
     맞혔는지 틀렸는지 화면이 **말로** 알려 주지 않으면 아이는 모른다.
     테두리 색이 바뀌는 것만으로는 "내가 맞혔다"가 되지 않는다.

     오답에도 벌은 없다 — 말투만 다르고 잃는 것이 하나도 없다.
     점수 차감·생명·되돌리기 없음(원칙 5)은 그대로다.

     연속 정답은 **쌓일 때만** 보인다. 끊겨도 "끊겼다"고 말하지 않는다.
     끊김을 알리는 순간 그게 벌이 된다. */
  function verdict(correct, streak) {
    var kids = [el('b', { text: correct ? '정답!' : '아쉬워. 이건 아니야' })];
    if (correct && streak >= 2) {
      kids.push(el('span', { class: 'verdict__combo', text: streak + '연속' }));
    }
    return el('p', { class: 'verdict ' + (correct ? 'is-ok' : 'is-no') }, kids);
  }

  function moriSay(stage, text) {
    return el('div', { class: 'say' }, [
      el('div', { html: Art.face(stage) }),
      el('p', { text: text })
    ]);
  }

  /* 다음으로 — 정답 공개 후에만 나타난다 */
  function nextBar(label, onNext) {
    return el('div', { class: 'btn-zone' }, [
      el('button', { class: 'btn btn--block', type: 'button', onclick: onNext }, [label || '다음'])
    ]);
  }

  /* ---------------------------------------------------------------- mc/judge */
  function renderChoice(q, o) {
    var wrap = el('div', { class: 'q' });
    var answered = false;

    if (q.type === 'judge') {
      wrap.appendChild(el('div', { class: 'card' }, [
        el('p', { class: 't-meta', text: '이런 일이 있었어' }),
        el('p', { class: 't-base', text: q.situation })
      ]));
      wrap.appendChild(el('h2', { class: 't-lg display', text: q.ask }));
    } else {
      wrap.appendChild(el('h2', { class: 't-lg display', text: q.stem }));
    }

    var order = o.fixedOrder ? q.options.map(function (_, i) { return i; })
                             : UI.shuffle(q.options.map(function (_, i) { return i; }));
    var list = el('div', { class: 'opts' });
    var btns = [];
    var KEYS = ['가', '나', '다', '라', '마'];

    order.forEach(function (idx, pos) {
      var b = el('button', { class: 'opt', type: 'button' }, [
        el('span', { class: 'opt__key', text: KEYS[pos] || String(pos + 1) }),
        el('span', { text: q.options[idx] })
      ]);
      b.addEventListener('click', function () {
        if (answered) return;
        answered = true;
        var correct = idx === q.answer;
        btns.forEach(function (x) {
          x.b.disabled = true;
          if (x.idx === q.answer) x.b.classList.add('is-right');
        });
        if (!correct) b.classList.add('is-wrong');
        wrap.appendChild(verdict(correct, correct ? (o.streak | 0) + 1 : 0));
        wrap.appendChild(moriSay(o.stage, q.why));
        if (o.fast) {
          w.setTimeout(function () { o.onDone(correct); }, 1500);
        } else {
          wrap.appendChild(nextBar('다음', function () { o.onDone(correct); }));
        }
        if (o.afterAnswer) o.afterAnswer(correct);
      });
      btns.push({ b: b, idx: idx });
      list.appendChild(b);
    });
    wrap.appendChild(list);
    return wrap;
  }

  /* -------------------------------------------------------------------- spot */
  function renderSpot(q, o) {
    var wrap = el('div', { class: 'q' });
    var answered = false;
    wrap.appendChild(el('h2', { class: 't-lg display', text: q.ask }));

    var line = el('p', { class: 'spot' });
    var btns = [];
    q.parts.forEach(function (p, i) {
      var b = el('button', { type: 'button', text: p.t });
      b.addEventListener('click', function () {
        if (answered) return;
        answered = true;
        var correct = !!p.bad;
        btns.forEach(function (x) {
          x.b.disabled = true;
          if (x.p.bad) x.b.classList.add('is-right');
        });
        if (!correct) b.classList.add('is-wrong');
        wrap.appendChild(verdict(correct, correct ? (o.streak | 0) + 1 : 0));
        wrap.appendChild(moriSay(o.stage, q.why));
        if (o.fast) w.setTimeout(function () { o.onDone(correct); }, 1600);
        else wrap.appendChild(nextBar('다음', function () { o.onDone(correct); }));
        if (o.afterAnswer) o.afterAnswer(correct);
      });
      btns.push({ b: b, p: p });
      line.appendChild(b);
      if (i < q.parts.length - 1) line.appendChild(w.document.createTextNode(' '));
    });

    wrap.appendChild(el('div', { class: 'card' }, [
      el('p', { class: 't-meta', text: '{name}의 답' }), line
    ]));
    return wrap;
  }

  /* ------------------------------------------------------------------- order */
  function renderOrder(q, o) {
    var wrap = el('div', { class: 'q' });
    var n = q.items.length;
    var picked = [];                       // 고른 원본 인덱스 순서
    var pool = UI.shuffle(q.items.map(function (_, i) { return i; }));
    var answered = false;

    wrap.appendChild(el('h2', { class: 't-lg display', text: q.stem }));
    var slots = el('div', { class: 'order' });
    var poolBox = el('div', { class: 'order' });
    wrap.appendChild(el('p', { class: 't-meta', text: '순서대로 눌러. 다시 누르면 빠져.' }));
    wrap.appendChild(slots);
    wrap.appendChild(poolBox);

    function paint() {
      UI.clear(slots); UI.clear(poolBox);
      for (var i = 0; i < n; i++) {
        var has = picked[i] != null;
        var b = el('button', {
          class: 'order__slot' + (has ? '' : ' is-empty'), type: 'button',
          disabled: answered || !has ? (answered || !has) : null
        }, [
          el('span', { class: 'order__num', text: String(i + 1) }),
          el('span', { text: has ? q.items[picked[i]] : '여기에 들어갈 차례' })
        ]);
        if (has && !answered) {
          (function (ix) {
            b.disabled = false;
            b.addEventListener('click', function () { picked.splice(ix, 1); paint(); });
          })(i);
        }
        slots.appendChild(b);
      }
      pool.forEach(function (idx) {
        if (picked.indexOf(idx) >= 0) return;
        var b = el('button', { class: 'order__slot', type: 'button' }, [
          el('span', { class: 'order__num', text: '＋' }),
          el('span', { text: q.items[idx] })
        ]);
        if (answered) b.disabled = true;
        else b.addEventListener('click', function () {
          if (picked.length >= n) return;
          picked.push(idx); paint();
          if (picked.length === n) check();
        });
        poolBox.appendChild(b);
      });
    }

    function check() {
      answered = true;
      var correct = picked.every(function (v, i) { return v === i; });
      paint();
      // 정답 순서를 보여 준다 — 틀린 자리만 표시하고 벌은 없다
      var rows = slots.querySelectorAll('.order__slot');
      for (var i = 0; i < rows.length; i++) {
        rows[i].classList.add(picked[i] === i ? 'is-right' : 'is-wrong');
      }
      wrap.appendChild(verdict(correct, correct ? (o.streak | 0) + 1 : 0));
      if (!correct) {
        wrap.appendChild(el('div', { class: 'card' }, [
          el('p', { class: 't-meta', text: '바른 순서' }),
          el('ol', {}, q.items.map(function (t, i) {
            return el('li', { class: 't-sm', text: (i + 1) + '. ' + t });
          }))
        ]));
      }
      wrap.appendChild(moriSay(o.stage, q.why));
      if (o.fast) w.setTimeout(function () { o.onDone(correct); }, 1900);
      else wrap.appendChild(nextBar('다음', function () { o.onDone(correct); }));
      if (o.afterAnswer) o.afterAnswer(correct);
    }

    paint();
    return wrap;
  }

  /* --- 성적에 따른 한 줄 ---------------------------------------------------
     맨 아래 칸도 "분발해"가 아니다. 이 게임에는 벌이 없고,
     틀린 문제는 며칠 뒤에 복습 큐로 **다시 온다**. 그러니 아직 끝이 아니라고 말한다. */
  function grade(ok, total) {
    if (!total) return '';
    var r = ok / total;
    if (r === 1)    return ok + '개 다 맞혔어. 대단한데!';
    if (r >= 0.75)  return '잘했어. ' + ok + '개 맞혔어.';
    if (r >= 0.5)   return ok + '개 맞혔어. 반은 넘었다.';
    if (r > 0)      return ok + '개 맞혔어. 틀린 건 다시 보면 돼.';
    return '이번엔 다 놓쳤네. 다시 보면 돼 — 잃은 건 없어.';
  }

  function render(q, o) {
    o = o || {};
    o.stage = o.stage == null ? (State.get().stage | 0) : o.stage;
    if (q.type === 'mc' || q.type === 'judge') return renderChoice(q, o);
    if (q.type === 'spot') return renderSpot(q, o);
    if (q.type === 'order') return renderOrder(q, o);
    return el('p', { text: '아직 준비되지 않은 문항이야.' });
  }

  w.Quiz = { grade: grade, render: render };
})(window);
