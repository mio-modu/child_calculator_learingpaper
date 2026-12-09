/* ==========================================================================
   growth.js — 조수의 성장 정의
   --------------------------------------------------------------------------
   원칙 1: 레벨은 숫자가 아니라 '할 수 있는 일'로 보여준다.
   그래서 이 파일에는 경험치 수치가 없다. 단계마다
     (1) 외형이 바뀌고 (art.js 의 stage)
     (2) 대사가 달라지고 (SAY)
     (3) 새 능력이 열린다 (STATS[].steps 의 문장)
   세 가지가 같이 바뀐다.
   ========================================================================== */
(function (w) {
  'use strict';

  /* 상태값 4종. 각 0~4 단계. 단계가 오르면 '할 수 있는 일' 문장이 열린다. */
  var STATS = [
    { key: 'understand', label: '이해력', pos: 'top',
      steps: [
        '한 가지 조건만 알아듣는다',
        '두 가지 조건을 한 번에 알아듣는다',
        '빠진 조건을 되물어 본다',
        '누구에게 줄 것인지까지 따져 본다'
      ] },
    { key: 'memory', label: '기억력', pos: 'left',
      steps: [
        '방금 한 말을 기억한다',
        '지난번에 틀린 문제를 기억한다',
        '내가 고쳐 준 것을 다음에도 지킨다',
        '내가 만든 기획을 그대로 다시 꺼낸다'
      ] },
    { key: 'honest', label: '정직함', pos: 'right',
      steps: [
        '아는 것과 모르는 것을 나눈다',
        '모를 때 모른다고 말한다',
        '틀린 곳을 스스로 찾아 고친다',
        '하면 안 되는 일을 거절한다'
      ] },
    { key: 'skill', label: '솜씨', pos: 'bottom',
      steps: [
        '시킨 것을 한 개 만든다',
        '느낌과 개수를 맞춰 만든다',
        '받는 사람에 맞춰 고쳐 만든다',
        '기획서 한 장을 끝까지 함께 쓴다'
      ] }
  ];

  /* --- AI 활용 기술 (8장) ------------------------------------------------
     7장까지 오면 상태값 네 개가 모두 4/4 로 찬다. 더 올릴 칸이 없다.
     그렇다고 다섯 번째 상태값을 만들지 않는다 — 네 칸 대칭이 T11 구도다.

     대신 8장부터는 '쓴 횟수'로 기술이 열린다. 숙제를 한 건 끝낼 때마다 하나씩.
     이게 원칙 1 을 8장까지 끌고 가는 방법이다 — 숫자가 아니라 할 수 있는 일이다.
     그리고 열린 기술은 설명으로만 남지 않는다. 조립 화면에 칸이 실제로 하나 더 생긴다
     (`gives` 가 그 칸의 이름이다). 배운 것이 곧 쓸 수 있는 것이 된다.

     확률이 없다. need 번 끝내면 반드시 열린다. */
  var EXTRA = [
    { key: 'split',  need: 1, label: '쪼개서 묻기',
      text: '큰 숙제를 작은 걸음으로 쪼갠다',
      gives: null,
      why: '한 번에 "독후감 써 줘"라고 하면 통째로 받아 베끼게 돼. 쪼개면 내가 쓰게 돼.' },
    { key: 'where',  need: 2, label: '어디까지 했는지 말하기',
      text: '지금 어디까지 했는지 먼저 말한다',
      gives: '어디까지',
      why: '어디까지 했는지 말하면 이미 한 걸 또 시키지 않아.' },
    { key: 'point',  need: 3, label: '막힌 곳 콕 집기',
      text: '막힌 곳을 한 군데로 좁힌다',
      gives: '막힌 곳',
      why: '"다 모르겠어"보다 "첫 문장이 안 써져"가 훨씬 좋은 질문이야.' },
    { key: 'cond',   need: 4, label: '조건 붙이기',
      text: '분량·말투·형식을 조건으로 건다',
      gives: '조건',
      why: '조건을 안 걸면 길이도 말투도 제멋대로 나와. 6장에서 해 봤지.' },
    { key: 'sample', need: 5, label: '예시 들기',
      text: '원하는 모양을 예시 한 줄로 보여 준다',
      gives: '이런 식으로',
      why: '말로 열 줄 설명하는 것보다 예시 한 줄이 빨라.' },
    { key: 'check',  need: 6, label: '베끼지 않고 확인하기',
      text: '받은 것을 내 말로 바꿔 확인한다',
      gives: '확인 질문',
      why: '내 말로 못 바꾸면 아직 모르는 거야. 그건 내 숙제가 아니야.' },
    { key: 'again',  need: 7, label: '다시 물어 고치기',
      text: '한 번에 안 되면 고쳐서 다시 묻는다',
      gives: '고쳐 묻기',
      why: '처음 받은 걸 그냥 쓰는 사람과 고쳐 묻는 사람은 결과가 완전히 달라져.' }
  ];

  /* 장을 깨면 오르는 값. 7장까지 가면 네 값이 모두 4가 된다.
     8장은 비어 있다 — 더 올릴 칸이 없어서가 아니라, 8장의 성장이 EXTRA 라서다. */
  var CHAPTER_GAIN = {
    1: { understand: 1 },
    2: { memory: 2, understand: 1 },
    3: { understand: 2 },
    4: { honest: 2 },
    5: { honest: 2 },
    6: { skill: 2, memory: 1 },
    7: { skill: 2, memory: 1 },
    8: {}
  };

  /* 외형 단계 — 깬 장의 수가 그대로 단계다. 0은 시작 전. */
  var STAGES = [
    { stage: 0, title: '{name}의 알', got: '아직 아무것도 못 한다' },
    { stage: 1, title: '깨어난 {name}', got: '내 말을 알아듣는다' },
    { stage: 2, title: '기억하는 {name}', got: '지난 것을 기억한다' },
    { stage: 3, title: '되묻는 {name}', got: '빠진 것을 되묻는다' },
    { stage: 4, title: '솔직한 {name}', got: '모르면 모른다고 한다' },
    { stage: 5, title: '지키는 {name}', got: '안 되는 일을 거절한다' },
    { stage: 6, title: '일하는 {name}', got: '시킨 일을 해낸다' },
    { stage: 7, title: '함께 만드는 {name}', got: '기획서를 함께 쓴다' },
    { stage: 8, title: '쪼개 주는 {name}', got: '막힌 것을 걸음으로 쪼갠다' }
  ];

  /* 대사 — 단계마다 말투가 다르다. 같은 상황에서 다른 문장이 나온다. */
  var SAY = {
    0: {
      home:  ['…치지직. 네 말이 아직 안 들려.', '소리는 오는데 뜻을 모르겠어.'],
      right: ['뭔가… 맞은 것 같아.'],
      wrong: ['나도 잘 모르겠어. 같이 보자.'],
      boss:  ['자신은 없지만 해 볼게.']
    },
    1: {
      home:  ['이제 네 말이 들려!', '뭐부터 할까?'],
      right: ['알아들었어. 그거 맞아.'],
      wrong: ['그건 아니야. 다시 읽어 보자.'],
      boss:  ['시간 안에 해 보자!']
    },
    2: {
      home:  ['지난번에 하던 데까지 기억해 뒀어.', '틀린 문제도 적어 뒀어.'],
      right: ['맞아. 이건 기억해 둘게.'],
      wrong: ['이거 적어 둘게. 며칠 뒤에 또 물어볼 거야.'],
      boss:  ['기억한 걸 꺼내 볼게.']
    },
    3: {
      home:  ['뭘 만들까? 누구한테 줄 건지도 알려 줘.', '조건을 하나만 더 말해 줘.'],
      right: ['좋은 조건이었어. 그래서 잘 나왔어.'],
      wrong: ['조건이 빠졌어. 누구를 위한 건지 말해 줘.'],
      boss:  ['조건을 잘 읽고 할게.']
    },
    4: {
      home:  ['모르는 건 모른다고 말할게.', '내 말도 틀릴 수 있어. 꼭 확인해.'],
      right: ['맞아. 그리고 이건 내가 확실히 아는 거야.'],
      wrong: ['이건 내가 아는 척한 부분이야. 미안.'],
      boss:  ['확실한 것만 고를게.']
    },
    5: {
      home:  ['하면 안 되는 일은 안 할 거야.', '남이 만든 건 그냥 가져오면 안 돼.'],
      right: ['맞아. 그게 지켜야 하는 선이야.'],
      wrong: ['그건 넘으면 안 되는 선이야.'],
      boss:  ['규칙을 지키면서 할게.']
    },
    6: {
      home:  ['칸을 채워 줘. 그대로 해 볼게.', '고쳐 주면 더 잘 만들 수 있어.'],
      right: ['시킨 대로 됐지?'],
      wrong: ['칸을 바꿔 보자. 다시 해 볼게.'],
      boss:  ['지시대로 해 볼게.']
    },
    7: {
      home:  ['네가 만들 앱, 이름부터 정하자.', '기획서 한 장을 같이 끝내자.'],
      right: ['네 생각이 좋아. 그대로 적자.'],
      wrong: ['괜찮아. 다시 골라도 돼.'],
      boss:  ['끝까지 같이 가자.']
    },
    8: {
      home:  ['오늘은 뭐가 막혔어? 쪼개 줄게.', '대신 해 주진 않아. 다음 한 걸음만 줄게.'],
      right: ['그거야. 그 걸음부터 하면 돼.'],
      wrong: ['괜찮아. 걸음을 더 작게 쪼개 보자.'],
      boss:  ['한 걸음씩 가자.']
    }
  };

  function pick(list, seed) {
    if (!list || !list.length) return '';
    var i = (seed == null ? Math.floor(Math.random() * list.length) : seed) % list.length;
    return list[i];
  }

  var MAX = STAGES.length - 1;

  function extraByKey(key) {
    for (var i = 0; i < EXTRA.length; i++) if (EXTRA[i].key === key) return EXTRA[i];
    return null;
  }

  w.Growth = {
    STATS: STATS,
    EXTRA: EXTRA,
    CHAPTER_GAIN: CHAPTER_GAIN,
    STAGES: STAGES,
    SAY: SAY,
    MAX_STAGE: MAX,
    extraByKey: extraByKey,
    /* runs 번 끝냈을 때 열려 있어야 하는 기술 키 목록 */
    extrasFor: function (runs) {
      return EXTRA.filter(function (e) { return (runs | 0) >= e.need; })
                  .map(function (e) { return e.key; });
    },
    /* 아직 안 열린 것 중 가장 가까운 하나. 없으면 null */
    nextExtra: function (runs) {
      for (var i = 0; i < EXTRA.length; i++) if ((runs | 0) < EXTRA[i].need) return EXTRA[i];
      return null;
    },
    /* 다음 기술까지 몇 번 남았나 — { e, left }. 다 열었으면 null.
       이름만 보여 주면 '언젠가'가 되고, 남은 횟수를 보여 줘야 '한 번 더'가 된다 */
    untilNext: function (runs) {
      for (var i = 0; i < EXTRA.length; i++) {
        if ((runs | 0) < EXTRA[i].need) return { e: EXTRA[i], left: EXTRA[i].need - (runs | 0) };
      }
      return null;
    },
    stageInfo: function (s) { return STAGES[Math.max(0, Math.min(MAX, s | 0))]; },
    say: function (stage, kind, seed) {
      var box = SAY[Math.max(0, Math.min(MAX, stage | 0))] || SAY[0];
      return pick(box[kind] || box.home, seed);
    },
    /* 그 상태값에서 지금 할 수 있는 일 / 아직 못 하는 일.
       skills 를 넘기면 8장에서 연 기술도 같은 목록에 섞여 들어간다 */
    abilities: function (stats, skills) {
      var open = [], locked = [];
      STATS.forEach(function (st) {
        var lv = Math.max(0, Math.min(4, (stats && stats[st.key]) | 0));
        for (var i = 0; i < 4; i++) {
          var row = { stat: st.label, text: st.steps[i] };
          if (i < lv) open.push(row); else locked.push(row);
        }
      });
      var have = skills || [];
      EXTRA.forEach(function (e) {
        var row = { stat: 'AI 쓰는 법', text: e.text };
        if (have.indexOf(e.key) >= 0) open.push(row); else locked.push(row);
      });
      return { open: open, locked: locked };
    }
  };
})(window);
