/* ==========================================================================
   ch7.js — 7장 앱 기획 (T11)
   --------------------------------------------------------------------------
   실제 코딩을 요구하지 않는다. 개발환경을 설치하라고 하지 않는다.
   다섯 칸을 지나고, 끝나면 "내가 기획한 앱" 한 장을 그림으로 저장한다.
   점수가 없다. 어른이 만든 앱과 비교하지 않는다. 외부 호출이 없다.
   아이가 쓴 글은 이 기기에만 둔다.
   ========================================================================== */
(function (w) {
  'use strict';
  var el = UI.el;
  var CH = 7;

  var P = null;   // 기획 내용
  var step = 0;
  var mountRoot = null;

  function loadPlan() {
    var saved = State.get().ch7.data || {};
    P = {
      problem: saved.problem || '',
      user: saved.user || '',
      blocks: saved.blocks || [],
      tasks: saved.tasks || [],
      checks: saved.checks || [],
      title: saved.title || '',
      line: saved.line || ''
    };
  }
  function savePlan() { State.ch7Set(P); }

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
          onclick: function () { savePlan(); App.go('home'); }
        }, ['←']),
        el('div', { class: 'topbar__t', text: '7장 · 앱 기획' }),
        el('span', {})
      ]),
      el('p', { class: 't-meta', text: sub })
    ]);
  }

  function bar() {
    return el('div', { class: 'steps', 'aria-hidden': 'true' }, Ch7.STEPS.map(function (s, i) {
      return el('i', { class: i < step ? 'on' : (i === step ? 'here' : '') });
    }));
  }

  function say(text) {
    return el('div', { class: 'say' }, [
      el('div', { html: Art.face(State.get().stage) }),
      el('p', { text: text })
    ]);
  }

  function nextBtn(label, ready, go) {
    return el('div', { class: 'btn-zone' }, [
      el('button', {
        class: 'btn btn--block', type: 'button', disabled: ready ? null : 'disabled',
        onclick: function () { savePlan(); go(); }
      }, [label]),
      !ready ? el('p', { class: 't-meta muted', text: '위에서 하나 고르면 다음으로 갈 수 있어.' }) : null
    ]);
  }

  /* --- 1칸 무엇이 불편한가 ------------------------------------------------ */
  function stepProblem() {
    var root = el('div', {});
    root.appendChild(head('1칸 · 무엇이 불편한가'));
    var box = body(root);
    box.appendChild(bar());
    box.appendChild(el('div', { class: 'card' }, [
      el('h2', { class: 't-xl display', text: '앱은 불편한 것에서 시작한다' }),
      el('p', { class: 't-base', text: '네가 겪은 불편한 일을 하나 고르거나, 직접 적어 봐.' })
    ]));
    box.appendChild(el('div', { class: 'slots' }, [
      el('div', { class: 'slot' }, [
        el('div', { class: 'slot__label', text: '고르기' }),
        el('div', { class: 'chips' }, Ch7.PROBLEMS.map(function (t) {
          return el('button', {
            type: 'button', class: 'chip' + (P.problem === t ? ' is-on' : ''),
            'aria-pressed': P.problem === t ? 'true' : 'false',
            onclick: function () { P.problem = t; savePlan(); render(); }
          }, [t]);
        }))
      ])
    ]));
    var ta = el('textarea', {
      class: 'ta', maxlength: '60', 'aria-label': '직접 적기',
      placeholder: '직접 적어도 돼 (한 줄)', style: 'min-height:64px'
    });
    ta.value = (Ch7.PROBLEMS.indexOf(P.problem) < 0) ? P.problem : '';
    ta.addEventListener('input', function () { P.problem = ta.value.trim(); });
    ta.addEventListener('blur', function () { savePlan(); render(); });
    box.appendChild(el('div', { class: 'card' }, [
      el('h3', { class: 't-base display', text: '아니면 직접 적기' }), ta
    ]));
    box.appendChild(say('어떤 앱이든 "이게 불편해"에서 시작해. 큰 문제가 아니어도 괜찮아.'));
    box.appendChild(nextBtn('다음 칸', !!P.problem, function () { step = 1; render(); }));
    return root;
  }

  /* --- 2칸 누가 쓰는가 ---------------------------------------------------- */
  function stepUser() {
    var root = el('div', {});
    root.appendChild(head('2칸 · 누가 쓰는가'));
    var box = body(root);
    box.appendChild(bar());
    box.appendChild(el('div', { class: 'card' }, [
      el('h2', { class: 't-xl display', text: '누가 쓸 앱인지 먼저 정한다' }),
      el('p', { class: 't-base', text: '쓰는 사람이 바뀌면 화면도 말투도 바뀐다. 6장에서 해 본 그대로야.' }),
      el('p', { class: 't-sm muted', text: P.problem ? '고른 불편함 — ' + P.problem : '' })
    ]));
    box.appendChild(el('div', { class: 'slots' }, [
      el('div', { class: 'slot' }, [
        el('div', { class: 'slot__label', text: '쓰는 사람' }),
        el('div', { class: 'chips' }, Ch7.USERS.map(function (t) {
          return el('button', {
            type: 'button', class: 'chip' + (P.user === t ? ' is-on' : ''),
            'aria-pressed': P.user === t ? 'true' : 'false',
            onclick: function () { P.user = t; savePlan(); render(); }
          }, [t]);
        }))
      ])
    ]));
    box.appendChild(say('"모두를 위해"는 아무도 위하지 않게 돼. 한 명을 정하는 게 좋아.'));
    box.appendChild(nextBtn('다음 칸', !!P.user, function () { step = 2; render(); }));
    return root;
  }

  /* --- 3칸 화면 그리기 ---------------------------------------------------- */
  function stepScreen() {
    var root = el('div', {});
    root.appendChild(head('3칸 · 화면 그리기'));
    var box = body(root);
    box.appendChild(bar());
    box.appendChild(el('div', { class: 'card' }, [
      el('h2', { class: 't-xl display', text: '첫 화면에 무엇을 둘지 쌓아 본다' }),
      el('p', { class: 't-base', text: '코드를 쓰는 게 아니야. 자리를 정하는 거야. ' + Ch7.MAX_BLOCKS + '개까지 쌓을 수 있어.' })
    ]));

    box.appendChild(el('div', { class: 'slot' }, [
      el('div', { class: 'slot__label', text: '블록 더하기' }),
      el('div', { class: 'chips' }, Ch7.BLOCKS.map(function (b) {
        return el('button', {
          type: 'button', class: 'chip',
          disabled: P.blocks.length >= Ch7.MAX_BLOCKS ? 'disabled' : null,
          onclick: function () {
            P.blocks.push({ id: b.id, text: '' });
            savePlan(); render();
          }
        }, ['+ ' + b.label]);
      }))
    ]));

    if (!P.blocks.length) {
      box.appendChild(el('div', { class: 'card' }, [
        el('p', { class: 't-sm muted', text: '아직 비어 있어. 위에서 블록을 눌러 쌓아 봐.' })
      ]));
    }

    P.blocks.forEach(function (bl, i) {
      var def = Ch7.blockOf(bl.id);
      var inp = el('input', {
        class: 'ta', type: 'text', maxlength: '20', value: bl.text,
        'aria-label': def.label + ' 글',
        placeholder: def.sample, style: 'min-height:48px'
      });
      inp.addEventListener('input', function () { bl.text = inp.value; });
      inp.addEventListener('blur', savePlan);
      box.appendChild(el('div', { class: 'slot' }, [
        el('div', { class: 'slot__label', html:
          UI.esc(def.label) + ' <b>' + UI.esc(def.hint) + '</b>' }),
        inp,
        el('div', { class: 'chips', style: 'margin-top:8px' }, [
          el('button', { type: 'button', class: 'chip', disabled: i === 0 ? 'disabled' : null,
            'aria-label': '위로',
            onclick: function () {
              var t = P.blocks[i - 1]; P.blocks[i - 1] = P.blocks[i]; P.blocks[i] = t;
              savePlan(); render();
            } }, ['↑ 위로']),
          el('button', { type: 'button', class: 'chip', disabled: i === P.blocks.length - 1 ? 'disabled' : null,
            'aria-label': '아래로',
            onclick: function () {
              var t = P.blocks[i + 1]; P.blocks[i + 1] = P.blocks[i]; P.blocks[i] = t;
              savePlan(); render();
            } }, ['↓ 아래로']),
          el('button', { type: 'button', class: 'chip', 'aria-label': '빼기',
            onclick: function () { P.blocks.splice(i, 1); savePlan(); render(); } }, ['빼기'])
        ])
      ]));
    });

    box.appendChild(say('지금 쌓은 그대로 기획서에 그림으로 들어가.'));
    box.appendChild(nextBtn('다음 칸', P.blocks.length > 0, function () { step = 3; render(); }));
    return root;
  }

  /* --- 4칸 조수에게 시키기 ------------------------------------------------ */
  function stepTasks() {
    var root = el('div', {});
    root.appendChild(head('4칸 · 조수에게 시키기'));
    var box = body(root);
    box.appendChild(bar());
    box.appendChild(el('div', { class: 'card' }, [
      el('h2', { class: 't-xl display', text: '이 앱에서 조수가 할 일 세 가지' }),
      el('p', { class: 't-base', text: '6장에서 배운 대로 시키는 말로 적혀 있어. 세 개까지 고를 수 있어.' }),
      el('p', { class: 't-sm muted', text: '고른 것 ' + P.tasks.length + ' / ' + Ch7.MAX_TASKS })
    ]));
    box.appendChild(el('div', { class: 'slot' }, [
      el('div', { class: 'slot__label', text: '시킬 일' }),
      el('div', { class: 'chips' }, Ch7.TASKS.map(function (t) {
        var on = P.tasks.indexOf(t) >= 0;
        return el('button', {
          type: 'button', class: 'chip' + (on ? ' is-on' : ''),
          'aria-pressed': on ? 'true' : 'false',
          disabled: !on && P.tasks.length >= Ch7.MAX_TASKS ? 'disabled' : null,
          onclick: function () {
            if (on) P.tasks.splice(P.tasks.indexOf(t), 1);
            else P.tasks.push(t);
            savePlan(); render();
          }
        }, [t]);
      }))
    ]));
    box.appendChild(say('"모르는 건 모른다고 말해 줘" 같은 건 넣어 두면 좋아. 4장에서 해 봤지.'));
    box.appendChild(nextBtn('다음 칸', P.tasks.length > 0, function () { step = 4; render(); }));
    return root;
  }

  /* --- 5칸 출시 전 점검 --------------------------------------------------- */
  function stepCheck() {
    var root = el('div', {});
    root.appendChild(head('5칸 · 출시 전 점검'));
    var box = body(root);
    box.appendChild(bar());
    box.appendChild(el('div', { class: 'card' }, [
      el('h2', { class: 't-xl display', text: '내놓기 전에 한 번 더 본다' }),
      el('p', { class: 't-base', text: '점수를 매기는 게 아니야. 빠뜨린 게 없는지 보는 거야.' })
    ]));
    box.appendChild(el('div', { class: 'slots' }, Ch7.CHECKLIST.map(function (c) {
      var on = P.checks.indexOf(c.id) >= 0;
      return el('button', {
        type: 'button', class: 'chap' + (on ? ' is-clear' : ''),
        'aria-pressed': on ? 'true' : 'false',
        style: 'width:100%;text-align:left',
        onclick: function () {
          if (on) P.checks.splice(P.checks.indexOf(c.id), 1);
          else P.checks.push(c.id);
          savePlan(); render();
        }
      }, [
        el('span', { class: 'chap__no', text: on ? '✓' : '' }),
        el('span', {}, [
          el('span', { class: 'chap__t', text: c.text }),
          c.from ? el('span', { class: 'chap__s', text: c.from + '에서 배운 것' }) : null
        ])
      ]);
    })));
    var all = P.checks.length >= Ch7.CHECKLIST.length;
    box.appendChild(say(all ? '다 봤어. 이제 한 장으로 만들어 보자.' : '하나씩 눌러 가면서 확인해 봐.'));
    box.appendChild(nextBtn('기획서 만들기', all, function () { step = 5; render(); }));
    return root;
  }

  /* --- 완성 — 이름 짓고 한 줄 쓰고 그림으로 저장 -------------------------- */
  function stepDone() {
    var root = el('div', {});
    root.appendChild(head('마지막 · 내가 기획한 앱'));
    var box = body(root);
    box.appendChild(bar());

    var nameInp = el('input', {
      class: 'ta', type: 'text', maxlength: '24', value: P.title,
      'aria-label': '앱 이름', placeholder: '앱 이름을 지어 줘', style: 'min-height:48px'
    });
    var lineInp = el('textarea', {
      class: 'ta', maxlength: '60', 'aria-label': '하고 싶은 말',
      placeholder: '이 앱을 쓸 사람에게 한 줄', style: 'min-height:64px'
    });
    lineInp.value = P.line;

    box.appendChild(el('div', { class: 'card', style: 'display:grid;gap:12px' }, [
      el('h2', { class: 't-lg display', text: '앱 이름' }), nameInp,
      el('h3', { class: 't-base display', text: '하고 싶은 말 한 줄' }), lineInp
    ]));

    var canvas = w.document.createElement('canvas');
    canvas.style.cssText = 'width:100%;height:auto;display:block;border-radius:12px;border:3px solid #071320';
    canvas.setAttribute('aria-label', '내가 기획한 앱 한 장');

    function plan() {
      var dt = new Date();
      return {
        title: nameInp.value.trim() || '이름 없는 앱',
        user: P.user, problem: P.problem, blocks: P.blocks,
        tasks: P.tasks, line: lineInp.value.trim(),
        checks: Ch7.CHECKLIST.filter(function (c) { return P.checks.indexOf(c.id) >= 0; })
                             .map(function (c) { return c.text; }),
        date: dt.getFullYear() + '년 ' + (dt.getMonth() + 1) + '월 ' + dt.getDate() + '일'
      };
    }
    function repaint() { Sheet.draw(canvas, plan()); }
    nameInp.addEventListener('input', function () { P.title = nameInp.value; repaint(); });
    lineInp.addEventListener('input', function () { P.line = lineInp.value; repaint(); });
    nameInp.addEventListener('blur', savePlan);
    lineInp.addEventListener('blur', savePlan);

    box.appendChild(el('div', { class: 'card', style: 'display:grid;gap:12px' }, [
      el('h3', { class: 't-base display', text: '한 장으로 보기' }),
      canvas,
      el('p', { class: 't-meta muted', text: '이 그림은 네 기기에만 있어. 어디로도 올라가지 않아.' })
    ]));

    box.appendChild(el('div', { class: 'btn-zone' }, [
      el('button', {
        class: 'btn btn--block', type: 'button',
        onclick: function () {
          savePlan();
          Sheet.download(canvas, plan().title);
          UI.toast('그림으로 저장했어. 안 보이면 그림을 길게 눌러 저장해 봐.');
        }
      }, ['그림으로 저장하기']),
      el('button', {
        class: 'btn btn--ghost btn--block', type: 'button',
        onclick: function () { step = 0; render(); }
      }, ['처음부터 고치기']),
      el('button', {
        class: 'btn btn--ghost btn--block', type: 'button',
        onclick: function () {
          savePlan(); State.ch7Done();
          var r = State.clearChapter(CH);
          if (r.first) App.go('levelup', { ch: CH, result: r });
          else App.go('home');
        }
      }, ['다 했어'])
    ]));

    w.requestAnimationFrame(repaint);
    return root;
  }

  /* --- 들머리 ------------------------------------------------------------- */
  function stepIntro() {
    var root = el('div', {});
    root.appendChild(head('마지막 장'));
    var box = body(root);
    box.appendChild(el('div', { class: 'card' }, [
      el('h2', { class: 't-xl display', text: '이번엔 네가 기획자야' }),
      el('p', { class: 't-base', text: '코드는 쓰지 않아. 설치할 것도 없어. 다섯 칸만 채우면 돼.' }),
      el('p', { class: 't-base', text: '무엇이 불편한가 · 누가 쓰는가 · 화면 그리기 · 조수에게 시키기 · 출시 전 점검.' }),
      el('p', { class: 't-sm muted', text: '잘했는지 점수를 매기지 않아. 다 쓰면 한 장으로 저장해 줄게.' })
    ]));
    box.appendChild(say('지금까지 네가 나를 키웠잖아. 이번엔 네가 만들 걸 내가 도울게.'));
    box.appendChild(el('div', { class: 'btn-zone' }, [
      el('button', {
        class: 'btn btn--block', type: 'button',
        onclick: function () { step = 0; render(); }
      }, [P.problem ? '이어서 하기' : '시작하기'])
    ]));
    return root;
  }

  var VIEWS = [stepProblem, stepUser, stepScreen, stepTasks, stepCheck, stepDone];

  function render() {
    if (!mountRoot) return;
    var node = (step < 0) ? stepIntro() : VIEWS[step]();
    UI.clear(mountRoot);
    while (node.firstChild) mountRoot.appendChild(node.firstChild);
    UI.reveal(mountRoot);
  }

  App.register('ch7', {
    skin: 'game',
    title: '7장 앱 기획',
    view: function () {
      loadPlan();
      step = -1;
      mountRoot = el('div', {});
      render();
      return mountRoot;
    }
  });
})(window);
