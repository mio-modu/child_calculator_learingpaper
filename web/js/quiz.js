/* ==========================================================================
   quiz.js — 문항 렌더러 (4유형)
   --------------------------------------------------------------------------
   mc     지식 선택형
   judge  상황 판단형
   spot   잘못 찾기형 — 조수 답에서 틀린 곳을 누른다
   order  순서 배열형

   --- 평소 학습의 시간과 점수 ---------------------------------------------
   보너스 시간은 **보너스일 뿐이다.** 다 되어도 문항이 사라지지 않고,
   고르던 것이 취소되지 않고, 점수가 깎이지 않는다. 꺼지는 것은 배지 하나다.
   그래서 읽기가 느린 아이도 끝까지 푼다 — 늦게 푼 아이는 덜 받을 뿐 잃지 않는다.

   다시 고르는 횟수에 제한이 없다. 틀린 보기만 꺼지고 다시 고를 수 있다.
   "한 번에 맞혔나"가 점수를 가르고, 그게 연속되면 배수가 붙는다.

     한 번에 · 시간 안   30점   (연속 2 ×1.2 · 3 ×1.5 · 4+ ×2)
     한 번에 · 시간 지남 20점
     다시 골라서 맞힘    10점

   보스전은 다르다 — 거기만 `retry:false` 다. 한 번 고르면 끝이고,
   시간은 문항이 아니라 **화면 전체**에 흐른다 (`screens/boss.js`).
   ========================================================================== */
(function (w) {
  'use strict';
  var el = UI.el;

  var P_FIRST = 30, P_LATE = 20, P_RETRY = 10;

  /* 글자 수로 보너스 시간을 정한다. 긴 문항에 같은 시간을 주면 읽기 속도만 재게 된다 */
  function bonusSec(q) {
    var t = [q.stem, q.ask, q.situation].filter(Boolean).join('')
          + (q.options || q.items || []).join('')
          + (q.parts || []).map(function (p) { return p.t; }).join('');
    return Math.min(45, Math.max(15, Math.round(t.length / 5) + 10));
  }

  function points(tries, inTime, streak) {
    var clean = tries === 0;
    var base = clean ? (inTime ? P_FIRST : P_LATE) : P_RETRY;
    var mult = (clean && inTime)
      ? (streak >= 4 ? 2 : streak >= 3 ? 1.5 : streak >= 2 ? 1.2 : 1) : 1;
    return Math.round(base * mult);
  }

  /* --- 한 문항의 살림 -------------------------------------------------------
     시간·재도전 횟수·점수를 한 곳에서 센다. 네 유형이 모두 이걸 쓴다. */
  function session(q, o, wrap) {
    var S = { tries: 0, inTime: true, done: false, left: 0, timer: null };

    if (!o.timed) return S;

    S.left = bonusSec(q);
    var num = el('b', { class: 'bonus__num', text: S.left + '초' });
    var fill = el('i', { class: 'bonus__fill' });
    var bar = el('div', { class: 'bonus' }, [
      el('span', { class: 'bonus__label', text: '보너스 시간' }),
      el('div', { class: 'bonus__bar' }, [fill]), num
    ]);
    wrap.appendChild(bar);
    var total = S.left;

    function paint() {
      num.textContent = S.left + '초';
      fill.style.width = Math.max(0, (S.left / total) * 100) + '%';
    }
    paint();

    S.stop = function () { if (S.timer) { w.clearInterval(S.timer); S.timer = null; } };
    S.timer = w.setInterval(function () {
      if (!wrap.isConnected) return S.stop();   // 화면을 떠나면 조용히 멈춘다
      if (S.done) return S.stop();
      S.left--;
      if (S.left <= 0) {
        S.left = 0; S.inTime = false; S.stop();
        paint();
        bar.classList.add('is-over');
        num.textContent = '천천히';
        bar.replaceChild(el('span', { class: 'bonus__label', text: '보너스 시간 끝 — 끝까지 풀어도 돼' }),
                         bar.firstChild);
        return;
      }
      paint();
    }, 1000);
    return S;
  }

  /* --- 판정 한 줄 ---------------------------------------------------------
     맞혔는지 틀렸는지 화면이 **말로** 알려 주지 않으면 아이는 모른다.
     테두리 색이 바뀌는 것만으로는 "내가 맞혔다"가 되지 않는다.

     오답에도 벌은 없다 — 점수 차감·생명·되돌리기 없음(원칙 5)은 그대로다.
     다시 골라서 맞혀도 점수가 **붙는다**. 0점이 아니다.

     연속은 **쌓일 때만** 보인다. 끊겨도 "끊겼다"고 말하지 않는다.
     끊김을 알리는 순간 그게 벌이 된다. */
  function verdict(correct, S, o) {
    var clean = S.tries === 0;
    var perfect = clean && S.inTime;
    var kids = [el('b', { text: correct ? (perfect && o.retry ? '한 번에!' : '정답!')
                                        : '아쉬워. 이건 아니야' })];
    if (correct && o.score !== false) {
      var pts = points(S.tries, S.inTime, perfect ? (o.streak | 0) + 1 : 0);
      S.pts = pts;
      kids.push(el('span', { class: 'verdict__pts', text: '+' + pts + '점' }));
    }
    if (correct && perfect && (o.streak | 0) + 1 >= 2) {
      kids.push(el('span', { class: 'verdict__combo', text: ((o.streak | 0) + 1) + '연속' }));
    }
    return el('p', { class: 'verdict ' + (correct ? 'is-ok' : 'is-no') }, kids);
  }

  function moriSay(stage, text) {
    return el('div', { class: 'say' }, [
      el('div', { html: Art.face(stage) }),
      el('p', { text: text })
    ]);
  }

  /* 다시 골라 보라는 한 줄. 한 번만 붙인다 */
  function again(wrap, text) {
    var old = wrap.querySelector('.again');
    if (old) { old.textContent = text; return; }
    wrap.appendChild(el('p', { class: 'again', text: text }));
  }

  /* 다음으로 — 정답 공개 후에만 나타난다 */
  function nextBar(label, onNext) {
    return el('div', { class: 'btn-zone' }, [
      el('button', { class: 'btn btn--block', type: 'button', onclick: onNext }, [label || '다음'])
    ]);
  }

  /* 끝맺음 — 네 유형이 같은 길로 나간다 */
  function finish(wrap, q, o, S, correct, wait) {
    S.done = true;
    if (S.stop) S.stop();
    var a = wrap.querySelector('.again');
    if (a) a.remove();
    wrap.appendChild(verdict(correct, S, o));
    wrap.appendChild(moriSay(o.stage, q.why));
    var info = { tries: S.tries, clean: S.tries === 0, inTime: S.inTime, pts: S.pts || 0 };
    if (o.fast) w.setTimeout(function () { o.onDone(correct, info); }, wait);
    else wrap.appendChild(nextBar('다음', function () { o.onDone(correct, info); }));
    if (o.afterAnswer) o.afterAnswer(correct, info);
  }

  /* ---------------------------------------------------------------- mc/judge */
  function renderChoice(q, o) {
    var wrap = el('div', { class: 'q' });

    if (q.type === 'judge') {
      wrap.appendChild(el('div', { class: 'card' }, [
        el('p', { class: 't-meta', text: '이런 일이 있었어' }),
        el('p', { class: 't-base', text: q.situation })
      ]));
      wrap.appendChild(el('h2', { class: 't-lg display', text: q.ask }));
    } else {
      wrap.appendChild(el('h2', { class: 't-lg display', text: q.stem }));
    }

    var S = session(q, o, wrap);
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
        if (S.done) return;
        var correct = idx === q.answer;

        /* 틀렸는데 다시 할 수 있으면 — 이 보기만 끄고 답은 알려 주지 않는다 */
        if (!correct && o.retry) {
          S.tries++;
          b.disabled = true;
          b.classList.add('is-wrong');
          again(wrap, '그건 아니야. 다시 골라 봐 — 몇 번이든 괜찮아.');
          return;
        }
        btns.forEach(function (x) {
          x.b.disabled = true;
          if (x.idx === q.answer) x.b.classList.add('is-right');
        });
        if (!correct) b.classList.add('is-wrong');
        finish(wrap, q, o, S, correct, 1500);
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
    wrap.appendChild(el('h2', { class: 't-lg display', text: q.ask }));
    var S = session(q, o, wrap);

    var line = el('p', { class: 'spot' });
    var btns = [];
    q.parts.forEach(function (p, i) {
      var b = el('button', { type: 'button', text: p.t });
      b.addEventListener('click', function () {
        if (S.done) return;
        var correct = !!p.bad;
        if (!correct && o.retry) {
          S.tries++;
          b.disabled = true;
          b.classList.add('is-wrong');
          again(wrap, '여긴 맞는 말이야. 다른 데를 눌러 봐.');
          return;
        }
        btns.forEach(function (x) {
          x.b.disabled = true;
          if (x.p.bad) x.b.classList.add('is-right');
        });
        if (!correct) b.classList.add('is-wrong');
        finish(wrap, q, o, S, correct, 1600);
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

    wrap.appendChild(el('h2', { class: 't-lg display', text: q.stem }));
    var S = session(q, o, wrap);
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
          disabled: S.done || !has ? (S.done || !has) : null
        }, [
          el('span', { class: 'order__num', text: String(i + 1) }),
          el('span', { text: has ? q.items[picked[i]] : '여기에 들어갈 차례' })
        ]);
        if (has && !S.done) {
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
        if (S.done) b.disabled = true;
        else b.addEventListener('click', function () {
          if (picked.length >= n) return;
          picked.push(idx); paint();
          if (picked.length === n) check();
        });
        poolBox.appendChild(b);
      });
    }

    function mark(right) {
      var rows = slots.querySelectorAll('.order__slot');
      for (var i = 0; i < rows.length; i++) {
        rows[i].classList.add(picked[i] === i ? 'is-right' : (right ? 'is-right' : 'is-wrong'));
      }
    }

    function check() {
      var correct = picked.every(function (v, i) { return v === i; });

      /* 틀렸는데 다시 할 수 있으면 — 어느 자리가 어긋났는지만 보여 주고 다시 세운다 */
      if (!correct && o.retry) {
        S.tries++;
        mark(false);
        again(wrap, '자리가 몇 개 어긋났어. 다시 세워 봐.');
        w.setTimeout(function () {
          if (S.done || !wrap.isConnected) return;
          picked = []; paint();
        }, 900);
        return;
      }
      S.done = true;
      paint();
      mark(correct);
      if (S.stop) S.stop();
      wrap.appendChild(verdict(correct, S, o));
      if (!correct) {
        wrap.appendChild(el('div', { class: 'card' }, [
          el('p', { class: 't-meta', text: '바른 순서' }),
          el('ol', {}, q.items.map(function (t, i) {
            return el('li', { class: 't-sm', text: (i + 1) + '. ' + t });
          }))
        ]));
      }
      wrap.appendChild(moriSay(o.stage, q.why));
      var a = wrap.querySelector('.again'); if (a) a.remove();
      var info = { tries: S.tries, clean: S.tries === 0, inTime: S.inTime, pts: S.pts || 0 };
      if (o.fast) w.setTimeout(function () { o.onDone(correct, info); }, 1900);
      else wrap.appendChild(nextBar('다음', function () { o.onDone(correct, info); }));
      if (o.afterAnswer) o.afterAnswer(correct, info);
    }

    paint();
    return wrap;
  }

  /* --- 성적에 따른 한 줄 ---------------------------------------------------
     세는 것은 '맞힌 개수'가 아니라 **'한 번에 맞힌 개수'** 다.
     다시 골라서 다 맞히는 것은 누구나 하니까, 그걸 세면 아무 말도 안 하는 것이 된다.

     맨 아래 칸도 "분발해"가 아니다. 이 게임에는 벌이 없고,
     한 번에 못 맞힌 문제는 며칠 뒤 복습 큐로 **다시 온다**. 아직 끝이 아니다. */
  function grade(clean, total) {
    if (!total) return '';
    var r = clean / total;
    if (r === 1)    return clean + '개 전부 한 번에! 대단한데.';
    if (r >= 0.75)  return '잘했어. ' + clean + '개를 한 번에 맞혔어.';
    if (r >= 0.5)   return clean + '개를 한 번에 맞혔어. 반은 넘었다.';
    if (r > 0)      return clean + '개를 한 번에 맞혔어. 나머지는 다시 보면 돼.';
    return '이번엔 다 두 번씩 갔네. 다시 하면 점수가 올라가 — 잃은 건 없어.';
  }

  function render(q, o) {
    o = o || {};
    o.stage = o.stage == null ? (State.get().stage | 0) : o.stage;
    if (q.type === 'mc' || q.type === 'judge') return renderChoice(q, o);
    if (q.type === 'spot') return renderSpot(q, o);
    if (q.type === 'order') return renderOrder(q, o);
    return el('p', { text: '아직 준비되지 않은 문항이야.' });
  }

  w.Quiz = { grade: grade, render: render, points: points, bonusSec: bonusSec };
})(window);
