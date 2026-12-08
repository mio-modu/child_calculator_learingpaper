/* ==========================================================================
   ch6.js — 6장 실제로 시켜 보기 (T11)
   --------------------------------------------------------------------------
   자유 입력을 먼저 주지 않는다. 지시를 조립하게 한다.
   조합이 유한하므로 결과는 기기 안에서 만들고 캐시에 넣는다 — 호출 0원.
   핵심 경험: 잘못 조립 → 엉뚱한 결과 → 고쳐 조립 → 좋아짐.
   자유 입력은 해금한 사용자에게만, 남은 횟수를 상시 띄우고, 무한으로 주지 않는다.
   ========================================================================== */
(function (w) {
  'use strict';
  var el = UI.el;
  var CH = 6;

  var S = null;

  function fresh(mission) {
    return {
      mission: mission || null,
      combo: mission
        ? { what: mission.need.what || 'notice', tone: 'kind',
            count: mission.need.count || '3', who: mission.need.who || 'junior' }
        : { what: 'notice', tone: 'kind', count: '3', who: 'junior' },
      result: null,      // { lines, fit, source }
      tries: 0,          // 몇 번 시켜 봤나
      edits: 0,          // 결과를 본 뒤 몇 번 고쳐 조립했나
      firstEdited: null, // 결과를 본 뒤 가장 먼저 바꾼 칸
      seen: false        // 결과를 한 번이라도 봤나
    };
  }

  function body(root) {
    var box = el('div', { 'data-motion': 'rise', style: 'display:grid;gap:16px' });
    root.appendChild(box);
    return box;
  }

  function head(sub) {
    return el('div', {}, [
      el('div', { class: 'topbar' }, [
        el('button', {
          class: 'topbar__btn', type: 'button', 'aria-label': '뒤로',
          onclick: function () { App.go('home'); }
        }, ['←']),
        el('div', { class: 'topbar__t', text: '6장 · 실제로 시켜 보기' }),
        el('span', {})
      ]),
      el('p', { class: 't-meta', text: sub })
    ]);
  }

  function say(text) {
    return el('div', { class: 'say' }, [
      el('div', { html: Art.face(State.get().stage) }),
      el('p', { text: text })
    ]);
  }

  function progressBar(i) {
    var total = Combos.MISSIONS.length + 1;  // 미션 3 + 자유 조립
    return el('div', { class: 'steps', 'aria-hidden': 'true' }, (function () {
      var out = [];
      for (var k = 0; k < total; k++) {
        out.push(el('i', { class: k < i ? 'on' : (k === i ? 'here' : '') }));
      }
      return out;
    })());
  }

  /* --- 칸 고르기 ---------------------------------------------------------- */
  function slotsView(onPick) {
    var m = S.mission;
    return el('div', { class: 'slots' }, Combos.SLOTS.map(function (slot) {
      var fixed = m && m.need[slot.key];
      return el('div', { class: 'slot' }, [
        el('div', { class: 'slot__label', html:
          UI.esc(slot.label) + (fixed ? ' <b>— 이 칸은 미션이 정해 줬어</b>' : '') }),
        el('div', { class: 'chips', role: 'group', 'aria-label': slot.label },
          slot.options.map(function (o) {
            var on = S.combo[slot.key] === o.id;
            var isNeed = fixed === o.id;
            return el('button', {
              type: 'button',
              class: 'chip' + (on ? ' is-on' : '') + (isNeed && !on ? ' is-need' : ''),
              'aria-pressed': on ? 'true' : 'false',
              disabled: fixed && fixed !== o.id ? 'disabled' : null,
              onclick: function () {
                if (S.combo[slot.key] === o.id) return;
                S.combo[slot.key] = o.id;
                if (S.seen) {
                  S.edits++;
                  if (!S.firstEdited) S.firstEdited = slot.key;
                }
                onPick();
              }
            }, [o.label]);
          }))
      ]);
    }));
  }

  /* --- 결과 --------------------------------------------------------------- */
  function runCombo() {
    var key = Combos.key(S.combo);
    var cached = State.ch6CacheGet(key);
    var lines, source;
    if (cached) { lines = cached.lines; source = 'cache'; }
    else {
      lines = Combos.make(S.combo);
      State.ch6CacheSet(key, { lines: lines, t: Date.now() });
      source = 'local';
    }
    var fit = Combos.fit(S.combo);
    S.tries++;
    S.seen = true;
    S.result = { lines: lines, fit: fit, source: source, key: key };

    /* 조립 기록 — 몇 번 고쳤는지, 어떤 칸을 먼저 바꿨는지 남긴다 */
    State.ch6Log({
      t: Date.now(), key: key, fit: fit.level, tries: S.tries,
      edits: S.edits, firstEdited: S.firstEdited,
      mission: S.mission ? S.mission.id : null, source: source
    });
  }

  function resultView() {
    var r = S.result;
    var bad = r.fit.level !== 'good';
    return el('div', { class: 'result' + (bad ? ' result--bad' : '') }, [
      el('div', { class: 'result__head' }, [
        el('span', { class: 'result__tag', text: '조수가 만든 것' }),
        el('span', { class: 'src', text: r.source === 'cache' ? '캐시에서 꺼냄 · 호출 0회' : '기기에서 만듦 · 호출 0회' })
      ]),
      el('ol', {}, r.lines.map(function (t) { return el('li', { text: t }); })),
      say(r.fit.say)
    ]);
  }

  /* --- 미션 화면 ---------------------------------------------------------- */
  function missionView(mi) {
    var m = Combos.MISSIONS[mi];
    var root = el('div', {});
    root.appendChild(head('미션 ' + (mi + 1) + ' / ' + Combos.MISSIONS.length));
    var box = body(root);
    box.appendChild(progressBar(mi));

    box.appendChild(el('div', { class: 'card' }, [
      el('h2', { class: 't-lg display', text: m.goal }),
      el('p', { class: 't-sm muted', text: m.hint })
    ]));

    box.appendChild(el('div', { class: 'asm' }, [
      el('div', { class: 'asm__t', text: '지금 조립한 지시' }),
      el('p', { class: 'asm__s', text: Combos.sentence(S.combo) })
    ]));

    box.appendChild(slotsView(function () { S.result = null; render(); }));

    if (S.result) box.appendChild(resultView());

    var ok = S.result && Combos.missionOk(m, S.combo, S.result.fit);
    box.appendChild(el('div', { class: 'btn-zone' }, [
      el('button', {
        class: 'btn btn--block', type: 'button',
        onclick: function () { runCombo(); render(); }
      }, [S.result ? '고쳐서 다시 시키기' : '시켜 보기']),
      ok ? el('button', {
        class: 'btn btn--ghost btn--block', type: 'button',
        onclick: function () {
          if (mi + 1 < Combos.MISSIONS.length) {
            S = fresh(Combos.MISSIONS[mi + 1]);
            S.phase = 'mission'; S.mi = mi + 1;
          } else {
            S = fresh(null); S.phase = 'free';
          }
          render();
        }
      }, ['이걸로 할래']) : null,
      S.result && !ok && S.tries >= 1
        ? el('p', { class: 't-meta muted', text: '칸을 바꾼 다음에 다시 시켜 보면 결과가 달라져.' })
        : null
    ]));
    return root;
  }

  /* --- 개념 화면 ---------------------------------------------------------- */
  function introView() {
    var root = el('div', {});
    root.appendChild(head('마디 1 · 지시를 조립한다'));
    var box = body(root);
    box.appendChild(progressBar(0));
    box.appendChild(el('div', { class: 'card' }, [
      el('h2', { class: 't-xl display', text: '시키는 말을 네 칸으로 나눠 본다' }),
      el('p', { class: 't-base', text: '“뭐 좀 써 줘”라고 하면 조수는 무엇을 쓸지 모른다. 그래서 네 칸으로 나눠 준다.' }),
      el('p', { class: 't-base', text: '무엇을 · 어떤 느낌으로 · 몇 개 · 누구를 위해. 이 네 칸이 채워지면 조수는 그대로 만든다.' }),
      el('p', { class: 't-sm muted', text: '칸을 잘못 채우면 엉뚱한 게 나온다. 그때 어느 칸을 고칠지 찾는 게 이 장의 공부다.' })
    ]));
    box.appendChild(say('나는 네가 적어 준 네 칸만 보고 만들어. 칸이 어긋나면 나도 어긋나게 만들게 돼.'));
    box.appendChild(el('div', { class: 'btn-zone' }, [
      el('button', {
        class: 'btn btn--block', type: 'button',
        onclick: function () { S = fresh(Combos.MISSIONS[0]); S.mi = 0; S.phase = 'mission'; render(); }
      }, ['미션 시작'])
    ]));
    return root;
  }

  /* --- 자유 조립 + 자유 입력 ---------------------------------------------- */
  function freeView() {
    var g = State.get();
    var root = el('div', {});
    root.appendChild(head('마디 5 · 아무거나 조립해 보기'));
    var box = body(root);
    box.appendChild(progressBar(Combos.MISSIONS.length));

    box.appendChild(el('div', { class: 'card' }, [
      el('h2', { class: 't-lg display', text: '이번엔 네 마음대로 조립해 봐' }),
      el('p', { class: 't-sm muted', text: '몇 번을 시켜도 돈이 들지 않아. 결과는 이 기기 안에서 만들어져.' })
    ]));

    box.appendChild(el('div', { class: 'asm' }, [
      el('div', { class: 'asm__t', text: '지금 조립한 지시' }),
      el('p', { class: 'asm__s', text: Combos.sentence(S.combo) })
    ]));
    box.appendChild(slotsView(function () { S.result = null; render(); }));
    if (S.result) box.appendChild(resultView());

    box.appendChild(el('div', { class: 'btn-zone' }, [
      el('button', {
        class: 'btn btn--block', type: 'button',
        onclick: function () { runCombo(); render(); }
      }, [S.result ? '고쳐서 다시 시키기' : '시켜 보기'])
    ]));

    /* 자유 입력 — 해금한 사용자에게만, 횟수로만 */
    box.appendChild(freeInputView());

    box.appendChild(el('div', { class: 'btn-zone' }, [
      el('button', {
        class: 'btn btn--block', type: 'button',
        onclick: function () { finish(); }
      }, ['6장 끝내기'])
    ]));
    return root;
  }

  function freeInputView() {
    var g = State.get();
    var left = State.freeInputLeft();
    var wrap = el('div', { class: 'card', style: 'display:grid;gap:12px' });
    wrap.appendChild(el('h3', { class: 't-base display', text: '직접 써서 시키기' }));

    if (!g.unlocked) {
      wrap.appendChild(el('p', { class: 't-sm muted', text: '직접 써서 시키는 건 해금한 다음에 열려. 조립으로 만드는 건 계속 할 수 있어.' }));
      return wrap;
    }

    wrap.appendChild(el('div', { class: 'left' }, [
      el('span', { text: '남은 횟수' }),
      el('span', {}, [el('b', { text: String(left) }), '회 / ' + State.FREE_INPUT_START + '회'])
    ]));
    wrap.appendChild(el('p', { class: 't-meta muted', text: '횟수는 돌려주지 않아. 조립으로 먼저 연습하고 쓰는 게 좋아.' }));

    var ta = el('textarea', {
      class: 'ta', maxlength: '300', 'aria-label': '조수에게 시킬 말',
      placeholder: '예: 1학년 동생이 읽을 급식 안내문을 친절하게 세 줄 써 줘'
    });
    wrap.appendChild(ta);

    var out = el('div', {});
    var btn = el('button', {
      class: 'btn btn--block', type: 'button',
      disabled: left <= 0 ? 'disabled' : null,
      onclick: function () {
        var text = ta.value.trim();
        if (text.length < 5) { UI.toast('조금 더 자세히 써 줘.'); return; }
        btn.disabled = true;
        btn.textContent = '조수가 생각하는 중…';
        Assist.ask(text).then(function (r) {
          UI.clear(out);
          if (r.ok) {
            out.appendChild(el('div', { class: 'result' }, [
              el('div', { class: 'result__head' }, [
                el('span', { class: 'result__tag', text: '조수가 만든 것' }),
                el('span', { class: 'src', text: r.source === 'cache' ? '캐시에서 꺼냄 · 횟수 안 깎음' : '새로 물어봄 · 1회 사용' })
              ]),
              el('p', { class: 't-base', text: r.text })
            ]));
          } else {
            out.appendChild(el('div', { class: 'result result--bad' }, [
              el('p', { class: 't-base', text: r.message })
            ]));
          }
          render2(r.left);
        });
      }
    }, [left <= 0 ? '남은 횟수가 없어' : '조수에게 보내기 (1회 사용)']);

    function render2(newLeft) {
      btn.disabled = newLeft <= 0;
      btn.textContent = newLeft <= 0 ? '남은 횟수가 없어' : '조수에게 보내기 (1회 사용)';
      var b = wrap.querySelector('.left b');
      if (b) b.textContent = String(newLeft);
    }

    wrap.appendChild(btn);
    wrap.appendChild(out);
    return wrap;
  }

  /* --- 끝내기 ------------------------------------------------------------- */
  function finish() {
    /* 6장은 실습이라 시간 제한 보스전이 없다. 미션 세 개를 통과한 것이 통과 조건이다. */
    var r = State.clearChapter(CH);
    if (r.first) App.go('levelup', { ch: CH, result: r });
    else App.go('home');
  }

  /* --- 렌더 --------------------------------------------------------------- */
  var mountRoot = null;
  function render() {
    if (!mountRoot) return;
    var node;
    if (S.phase === 'mission') node = missionView(S.mi | 0);
    else if (S.phase === 'free') node = freeView();
    else node = introView();
    UI.clear(mountRoot);
    while (node.firstChild) mountRoot.appendChild(node.firstChild);
    UI.reveal(mountRoot);
  }

  App.register('ch6', {
    skin: 'game',
    title: '6장 실제로 시켜 보기',
    view: function () {
      S = fresh(null);
      S.phase = 'intro';
      mountRoot = el('div', {});
      render();
      return mountRoot;
    }
  });
})(window);
