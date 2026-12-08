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

  /* 장을 깨면 오르는 값. 7장까지 가면 네 값이 모두 4가 된다. */
  var CHAPTER_GAIN = {
    1: { understand: 1 },
    2: { memory: 2, understand: 1 },
    3: { understand: 2 },
    4: { honest: 2 },
    5: { honest: 2 },
    6: { skill: 2, memory: 1 },
    7: { skill: 2, memory: 1 }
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
    { stage: 7, title: '함께 만드는 {name}', got: '기획서를 함께 쓴다' }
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
    }
  };

  function pick(list, seed) {
    if (!list || !list.length) return '';
    var i = (seed == null ? Math.floor(Math.random() * list.length) : seed) % list.length;
    return list[i];
  }

  w.Growth = {
    STATS: STATS,
    CHAPTER_GAIN: CHAPTER_GAIN,
    STAGES: STAGES,
    SAY: SAY,
    stageInfo: function (s) { return STAGES[Math.max(0, Math.min(7, s | 0))]; },
    say: function (stage, kind, seed) {
      var box = SAY[Math.max(0, Math.min(7, stage | 0))] || SAY[0];
      return pick(box[kind] || box.home, seed);
    },
    /* 그 상태값에서 지금 할 수 있는 일 / 아직 못 하는 일 */
    abilities: function (stats) {
      var open = [], locked = [];
      STATS.forEach(function (st) {
        var lv = Math.max(0, Math.min(4, (stats && stats[st.key]) | 0));
        for (var i = 0; i < 4; i++) {
          var row = { stat: st.label, text: st.steps[i] };
          if (i < lv) open.push(row); else locked.push(row);
        }
      });
      return { open: open, locked: locked };
    }
  };
})(window);
