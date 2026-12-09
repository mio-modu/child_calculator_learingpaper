/* ==========================================================================
   guardian.js — 보호자 화면 (T19 캐릭터 안내)
   --------------------------------------------------------------------------
   40:60 분할을 유지한 채 왼쪽 캐릭터가 붙어 있고 오른쪽 글이 흐른다.
   '자격·인증·급수' 같은 표현을 쓰지 않는다.
   가짜 수치를 적지 않는다 — 여기 숫자는 모두 이 기기의 저장값이다.
   ========================================================================== */
(function (w) {
  'use strict';
  var el = UI.el;

  function row(k, v) {
    return el('div', { class: 'kv__row' }, [
      el('span', { class: 'kv__k', text: k }),
      el('span', { text: v })
    ]);
  }

  function view() {
    var g = State.get();
    var cleared = Chapters.LIST.filter(function (c) { return State.chap(c.no).cleared; }).length;
    var answered = 0, wrongOpen = State.reviewCount();
    Chapters.LIST.forEach(function (c) {
      var q = State.chap(c.no).q;
      answered += Object.keys(q).length;
    });

    var root = el('div', {});
    root.appendChild(el('div', { class: 'topbar' }, [
      el('button', {
        class: 'topbar__btn', type: 'button', 'aria-label': '뒤로',
        onclick: function () { App.go('home'); }
      }, ['←']),
      el('div', { class: 'topbar__t', text: '보호자 화면' }),
      el('span', {})
    ]));

    var doc = el('div', { class: 'panel panel--flow doc' });

    doc.appendChild(el('div', { class: 'bubbles' }, [
      el('p', { class: 'bubble', text: '보호자께 드리는 안내예요.' }),
      el('p', { class: 'bubble bubble--gold', text: '숙제를 대신 해 주지 않아요.' })
    ]));

    doc.appendChild(el('h2', { text: '무엇을 하는 앱인가요' }));
    doc.appendChild(el('p', { text: '아이가 AI에 대해 배울수록 화면 속 조수가 할 수 있는 일이 늘어나는 학습 게임입니다. 7장에서는 조수와 함께 앱 기획서 한 장을 완성하고, 8장에서는 그 동안 배운 것으로 오늘의 숙제를 걸음으로 쪼갭니다. 초등 4~6학년이 혼자서 할 수 있도록 만들었습니다.' }));
    doc.appendChild(el('p', { text: '8장은 숙제를 대신 해 주지 않습니다. 답을 주지 않고 다음 한 걸음만 알려 줍니다. 쓸 때마다 "쪼개서 묻기", "조건 붙이기", "받은 것을 내 말로 바꿔 확인하기" 같은 방법이 하나씩 열립니다.' }));
    doc.appendChild(el('p', { text: '아이 화면에서는 8장을 "막힐 때 불러내기"라고 부릅니다. 아이에게 "숙제"는 여는 이유가 아니라 미루는 이유여서, 실제로 이 화면을 여는 순간인 "막혔다"로 이름을 붙였습니다. 하는 일은 같습니다.' }));
    doc.appendChild(el('p', { text: '시험이나 등급을 매기지 않습니다. 틀린 문제에 벌을 주지 않고, 조수가 한 줄로 이유를 설명하고 넘어갑니다.' }));

    doc.appendChild(el('h2', { text: '묻지 않는 것' }));
    doc.appendChild(el('ul', {}, [
      el('li', { text: '회원가입과 로그인이 없습니다.' }),
      el('li', { text: '이름·생년월일·학교·연락처를 묻지 않습니다.' }),
      el('li', { text: '조수 이름은 미리 준비된 여섯 개 중에서 고릅니다.' }),
      el('li', { text: '7장에서 아이가 쓴 글은 이 기기에만 저장되고 서버로 보내지 않습니다.' }),
      el('li', { text: '8장에는 글을 쓰는 칸이 없습니다. 고르는 칸뿐이라 보낼 글 자체가 없습니다.' })
    ]));

    doc.appendChild(el('h2', { text: '진행은 어디에 저장되나요' }));
    doc.appendChild(el('p', { html: '이 기기의 브라우저 저장소에만 둡니다. 기기를 바꿀 때만 아래 <strong>복구 코드</strong>를 복사해 옮기면 됩니다. 코드는 서버를 거치지 않습니다.' }));

    doc.appendChild(el('h2', { text: '지금 이 기기의 기록' }));
    doc.appendChild(el('div', { class: 'kv' }, [
      row('조수', UI.fmt(Growth.stageInfo(g.stage).title)),
      row('깬 장', cleared + ' / ' + Chapters.LIST.length),
      row('푼 문항', answered + '개'),
      row('복습 큐', wrongOpen + '개'),
      row('해금', g.unlocked ? '됨 (1회 결제)' : '안 됨 (1·2장 무료 이용 중)'),
      row('자유 입력 남은 횟수', State.freeInputLeft() + ' / ' + State.FREE_INPUT_START + '회'),
      row('끝낸 숙제', State.ch8Runs() + '건'),
      row('열린 AI 쓰는 법', State.ch8Skills().length + ' / ' + Growth.EXTRA.length + '가지')
    ]));

    doc.appendChild(el('h2', { text: '돈이 드는 곳' }));
    doc.appendChild(el('ul', {}, [
      el('li', { text: '3장부터 8장까지 한 번만 결제하면 끝까지 열립니다. 구독이 아닙니다.' }),
      el('li', { text: '광고와 뽑기 보상이 없습니다.' }),
      el('li', { text: '1장부터 5장까지, 그리고 7·8장은 외부 AI를 한 번도 부르지 않습니다.' }),
      el('li', { text: '6장 자유 입력만 외부 AI를 부르고, 횟수가 정해져 있습니다. 남은 횟수가 화면에 항상 보입니다.' })
    ]));

    doc.appendChild(el('h2', { text: '복구 코드' }));
    var codeBox = el('textarea', {
      class: 'codebox', readonly: 'readonly', rows: '4',
      'aria-label': '복구 코드'
    });
    codeBox.value = State.exportCode();
    doc.appendChild(codeBox);
    doc.appendChild(el('div', { class: 'cta-zone' }, [
      el('button', {
        class: 'btn is-pointed', type: 'button',
        onclick: function () {
          codeBox.select();
          var done = false;
          try { done = w.document.execCommand('copy'); } catch (e) {}
          if (!done && w.navigator.clipboard) {
            w.navigator.clipboard.writeText(codeBox.value).then(function () {
              UI.toast('복구 코드를 복사했어요.');
            }, function () { UI.toast('직접 길게 눌러 복사해 주세요.'); });
          } else {
            UI.toast(done ? '복구 코드를 복사했어요.' : '직접 길게 눌러 복사해 주세요.');
          }
        }
      }, ['복구 코드 복사']),
      el('button', {
        class: 'btn btn--ghost', type: 'button',
        onclick: function () {
          var v = w.prompt('다른 기기에서 복사한 복구 코드를 붙여 넣어 주세요.');
          if (!v) return;
          if (State.importCode(v.trim())) { UI.toast('진행을 되살렸어요.'); App.go('home'); }
          else UI.toast('코드를 읽을 수 없어요. 다시 확인해 주세요.');
        }
      }, ['코드로 불러오기'])
    ]));

    doc.appendChild(el('h2', { text: '처음부터 다시' }));
    doc.appendChild(el('p', { text: '이 기기의 진행을 모두 지웁니다. 결제 기록은 스토어에 남아 있어 복원할 수 있습니다.' }));
    doc.appendChild(el('div', { class: 'cta-zone' }, [
      el('button', {
        class: 'btn btn--quiet', type: 'button',
        onclick: function () {
          if (w.confirm('이 기기의 진행을 모두 지울까요? 되돌릴 수 없습니다.')) {
            State.reset(); App.go('intro', { p: 1 });
          }
        }
      }, ['진행 지우기'])
    ]));

    /* 검수용 — 복습 큐가 며칠 뒤에 다시 나오는지 확인하는 버튼.
       localhost 또는 ?dev=1 에서만 보인다. 배포본에는 나타나지 않는다. */
    if (Billing.provider() === 'dev') {
      doc.appendChild(el('h2', { text: '검수용 (개발 환경에서만 보임)' }));
      doc.appendChild(el('div', { class: 'cta-zone' }, [
        el('button', {
          class: 'btn btn--ghost', type: 'button',
          onclick: function () {
            g.debugOffset = (g.debugOffset || 0) + 86400000 * 3;
            State.save();
            UI.toast('날짜를 3일 당겼어요. 복습 ' + State.dueReviews().length + '개가 나옵니다.');
          }
        }, ['날짜 3일 당기기']),
        el('button', {
          class: 'btn btn--quiet', type: 'button',
          onclick: function () { g.debugOffset = 0; State.save(); UI.toast('날짜를 되돌렸어요.'); }
        }, ['날짜 되돌리기'])
      ]));
    }

    root.appendChild(el('div', { class: 'guide guide--doc' }, [
      el('div', { class: 'char' }, [
        el('div', { class: 'char__box', html: Art.guide(g.stage) }),
        el('div', { class: 'char__shadow' })
      ]),
      doc
    ]));
    return root;
  }

  App.register('guardian', { skin: 'guide', title: '보호자', view: view });
})(window);
