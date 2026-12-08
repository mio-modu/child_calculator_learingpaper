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

  function render(q, o) {
    o = o || {};
    o.stage = o.stage == null ? (State.get().stage | 0) : o.stage;
    if (q.type === 'mc' || q.type === 'judge') return renderChoice(q, o);
    if (q.type === 'spot') return renderSpot(q, o);
    if (q.type === 'order') return renderOrder(q, o);
    return el('p', { text: '아직 준비되지 않은 문항이야.' });
  }

  w.Quiz = { render: render };
})(window);
