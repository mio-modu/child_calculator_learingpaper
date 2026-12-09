/* ==========================================================================
   chapters.js — 여덟 장의 목록
   1~5장은 문항으로 돌아간다 (외부 AI 호출 없음).
   6장은 지시 조립, 7장은 앱 기획, 8장은 '막힐 때 불러내기'라 화면이 다르다.
   8장만 repeat: true — 한 번 깨고 끝나는 장이 아니라 막힐 때마다 다시 여는 장이다.
   아이 화면에서는 '숙제'라고 부르지 않는다. 아이에게 숙제는 재미의 반대말이고,
   이 장의 실제 순간은 '막혔다'이지 '숙제를 한다'가 아니다.
   보호자 화면에서는 그대로 '숙제'라고 쓴다 — 거기서는 그게 파는 문장이다.
   ========================================================================== */
(function (w) {
  'use strict';

  var LIST = [
    { no: 1, title: 'AI가 뭔가',        reward: '내 말을 알아듣는다',       kind: 'quiz',     data: 'CH1', calls: false },
    { no: 2, title: 'AI는 어떻게 배우나', reward: '지난 것을 기억한다',       kind: 'quiz',     data: 'CH2', calls: false },
    { no: 3, title: '좋은 질문 하는 법',  reward: '빠진 것을 되묻는다',       kind: 'quiz',     data: 'CH3', calls: false },
    { no: 4, title: '아는 척 알아채기',   reward: '모르면 모른다고 한다',     kind: 'quiz',     data: 'CH4', calls: false },
    { no: 5, title: '윤리와 저작권',     reward: '안 되는 일을 거절한다',     kind: 'quiz',     data: 'CH5', calls: false },
    { no: 6, title: '실제로 시켜 보기',   reward: '시킨 일을 해낸다',         kind: 'assemble', data: null,  calls: true  },
    { no: 7, title: '앱 하나 기획해 보기', reward: '기획서를 함께 쓴다',       kind: 'plan',     data: null,  calls: true  },
    { no: 8, title: '막힐 때 불러내기',  reward: '막힌 것을 걸음으로 쪼갠다', kind: 'homework', data: null,  calls: false, repeat: true }
  ];

  function byNo(n) {
    for (var i = 0; i < LIST.length; i++) if (LIST[i].no === (n | 0)) return LIST[i];
    return null;
  }
  function content(n) {
    var c = byNo(n);
    return c && c.data ? w[c.data] || null : null;
  }

  /* 복습 큐는 장을 넘나든다. qid 로 문항을 찾아 준다 */
  function findQuestion(qid) {
    for (var i = 0; i < LIST.length; i++) {
      var c = content(LIST[i].no);
      if (c && c.questions && c.questions[qid]) return { ch: LIST[i].no, q: c.questions[qid] };
    }
    return null;
  }

  w.Chapters = { LIST: LIST, byNo: byNo, content: content, findQuestion: findQuestion };
})(window);
