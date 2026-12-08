/* ==========================================================================
   ch6-combos.js — 6장 지시 조립
   --------------------------------------------------------------------------
   아이가 빈칸에 마음대로 쓰게 하지 않는다. 지시를 조립하게 한다.
     [무엇을] [어떤 느낌으로] [몇 개] [누구를 위해]
   조합이 유한하므로 결과를 기기 안에서 만들어 캐시에 넣는다. 호출은 0원이다.

   핵심 경험: 잘못 조립하면 엉뚱한 결과가 나오고, 고쳐 조립하면 좋아진다.
   그래서 말투 어미를 그대로 붙여 만든다 — 선생님께 "~하자!" 가 나가면
   아이 눈에 바로 어색하게 보인다. 그것이 이 장의 학습이다.
   ========================================================================== */
(function (w) {
  'use strict';

  /* --- 칸과 선택지 ------------------------------------------------------- */
  var SLOTS = [
    { key: 'what',  label: '무엇을',       options: [
      { id: 'notice', label: '학급 문고 안내문', unit: '줄' },
      { id: 'memo',   label: '준비물 쪽지',     unit: '줄' },
      { id: 'names',  label: '모둠 이름 후보',   unit: '개' },
      { id: 'titles', label: '발표 제목 후보',   unit: '개' }
    ] },
    { key: 'tone',  label: '어떤 느낌으로', options: [
      { id: 'kind',   label: '친절하게' },
      { id: 'curt',   label: '짧고 딱딱하게' },
      { id: 'fun',    label: '재미있게' },
      { id: 'polite', label: '정중하게' }
    ] },
    { key: 'count', label: '몇 개',        options: [
      { id: '1', label: '1개' }, { id: '3', label: '3개' }, { id: '5', label: '5개' }
    ] },
    { key: 'who',   label: '누구를 위해',   options: [
      { id: 'junior',  label: '1학년 동생' },
      { id: 'peer',    label: '같은 반 친구' },
      { id: 'teacher', label: '선생님' },
      { id: 'grandma', label: '할머니' }
    ] }
  ];

  /* --- 말투 어미 ---------------------------------------------------------
     줄기(stem)는 전부 받침 없는 글자로 끝낸다. 그래야 네 어미가 모두 붙는다.
     (검사: tools/check-stems.js) */
  var ENDING = {
    kind:   function (s) { return s + '세요.'; },
    curt:   function (s) { return s + '기.'; },
    fun:    function (s) { return s + '자!'; },
    polite: function (s) { return s + '시면 좋겠습니다.'; }
  };

  /* --- 줄글: 읽는 사람에 따라 내용이 달라진다 ---------------------------- */
  var STEMS = {
    notice: {
      junior: [
        '책을 읽고 나서 제자리에 꽂아 두',
        '책에 낙서하지 않도록 조심하',
        '빌린 책은 일주일 안에 가져오',
        '읽은 책 이름을 공책에 적어 두',
        '친구가 읽는 책은 기다렸다가 빌리'
      ],
      peer: [
        '다 읽은 책은 번호대로 꽂아 두',
        '빌린 책은 금요일까지 가져오',
        '책을 빌릴 때 대출 공책에 적어 두',
        '찢어진 책은 선생님께 바로 알리',
        '점심시간에는 조용히 읽고 가'
      ],
      teacher: [
        '학급 문고 이용 규칙을 한 번 더 알려 주',
        '빌려 간 책 목록을 함께 확인해 주',
        '새로 들어온 책을 반 친구들에게 소개해 주',
        '망가진 책을 바꿀 수 있게 도와주',
        '문고 당번을 한 명 더 정해 주'
      ],
      grandma: [
        '손주와 함께 읽을 책을 골라 주',
        '읽어 주실 때 천천히 읽어 주',
        '다 읽은 책은 가방에 넣어 주',
        '책이 어려우면 그림부터 보여 주',
        '좋아한 책 이름을 적어 주'
      ]
    },
    memo: {
      junior: [
        '내일은 색연필을 챙겨 오',
        '물통에 물을 가득 채워 오',
        '이름표를 가방 앞에 달아 두',
        '실내화를 깨끗이 빨아 오',
        '알림장을 보호자께 보여 드리'
      ],
      peer: [
        '내일 준비물은 색연필과 자라고 전해 주',
        '모둠 활동지를 미리 접어 두',
        '체육복은 가방에 따로 넣어 오',
        '우산은 교실 뒤에 세워 두',
        '늦지 않게 8시 40분까지 와 주'
      ],
      teacher: [
        '준비물 안내를 알림장에 적어 주',
        '색연필이 없는 친구에게 빌려 주',
        '모둠 활동지를 미리 나눠 주',
        '마감 날짜를 한 번 더 알려 주',
        '준비물을 못 챙긴 친구를 도와주'
      ],
      grandma: [
        '내일 준비물은 색연필이라고 기억해 주',
        '실내화 가방을 문 앞에 두',
        '아침에 물통을 챙겨 주',
        '알림장에 확인 도장을 찍어 주',
        '우산을 가방에 넣어 주'
      ]
    }
  };

  /* --- 후보 목록: 말투가 내용을 정한다 ----------------------------------- */
  var POOLS = {
    names: {
      kind:   ['함께 걷는 모둠', '서로 돕는 모둠', '다정한 책상', '같이 하는 우리', '손잡은 네 사람'],
      curt:   ['1모둠', '가 모둠', '제1팀', '북쪽 모둠', '앞줄 모둠'],
      fun:    ['귤 까먹는 모둠', '공부는 내일부터', '엉뚱 발랄 탐정단', '간식 사수대', '졸음 물리치기단'],
      polite: ['성실 모둠', '정진 모둠', '배움 모둠', '한결 모둠', '바른 모둠']
    },
    titles: {
      kind:   ['함께 읽으면 더 재밌어요', '내가 좋아한 책 이야기', '친구에게 권하고 싶은 책',
               '책 속에서 만난 사람', '읽고 나서 달라진 생각'],
      curt:   ['독서 보고', '책 요약 발표', '1학기 독서 정리', '읽은 책 세 권', '독서 기록 발표'],
      fun:    ['이 책 안 읽으면 손해', '책 속으로 가출했다', '밤새 못 잔 이유', '주인공이 나였다면',
               '마지막 장에서 생긴 일'],
      polite: ['제가 읽은 책을 소개합니다', '독서 활동 결과 발표', '책을 통해 배운 점',
               '추천 도서 소개', '학기 독서 활동 정리']
    }
  };

  /* --- 어울림: 이 조합이 맞는가 -------------------------------------------
     '나쁜 조합'을 고르면 결과가 실제로 어색하게 나온다. 그게 이 장의 핵심이다. */
  var FIT = {
    junior:  { kind: 'good', fun: 'good',  curt: 'bad',  polite: 'bad'  },
    peer:    { kind: 'good', fun: 'good',  curt: 'ok',   polite: 'bad'  },
    teacher: { kind: 'good', polite: 'good', curt: 'ok', fun: 'bad'     },
    grandma: { kind: 'good', polite: 'good', curt: 'bad', fun: 'ok'     }
  };

  var SAY = {
    junior:  { curt: '1학년 동생한테는 너무 딱딱해. 말투 칸을 바꿔 볼까?',
               polite: '1학년 동생이 읽기엔 말이 어려워. 말투 칸을 바꿔 볼까?' },
    peer:    { polite: '같은 반 친구한테 이렇게 쓰면 어색해. 말투 칸을 바꿔 볼까?' },
    teacher: { fun: '선생님께 이렇게 말하면 버릇없어 보여. 말투 칸을 바꿔 볼까?' },
    grandma: { curt: '할머니께는 너무 짧고 차가워. 말투 칸을 바꿔 볼까?' }
  };

  var GOOD_SAY = {
    junior:  '1학년 동생이 읽기 좋게 나왔어.',
    peer:    '같은 반 친구한테 딱 맞는 말투야.',
    teacher: '선생님께 드리기 알맞은 말투야.',
    grandma: '할머니께 읽어 드리기 좋아.'
  };

  function label(slotKey, id) {
    var s = SLOTS.filter(function (x) { return x.key === slotKey; })[0];
    var o = s.options.filter(function (x) { return x.id === id; })[0];
    return o ? o.label : id;
  }
  function unitOf(whatId) {
    var o = SLOTS[0].options.filter(function (x) { return x.id === whatId; })[0];
    return o ? o.unit : '개';
  }

  /** 정규화 키 — 같은 조합이면 같은 키. 캐시가 여기에 걸린다 */
  function key(c) {
    return [c.what, c.tone, c.count, c.who].join('|');
  }

  /** 지시 문장 — 아이가 조립한 것을 사람 말로 보여 준다 */
  function sentence(c) {
    return label('who', c.who) + '에게 줄 ' + label('what', c.what) + '을 ' +
           label('tone', c.tone) + ' ' + c.count + unitOf(c.what) + ' 만들어 줘.';
  }

  /** 결과 — 전부 기기 안에서 만든다. 외부 호출 없음 */
  function make(c) {
    var n = Math.max(1, Math.min(5, parseInt(c.count, 10) || 1));
    var lines = [];
    if (STEMS[c.what]) {
      var stems = STEMS[c.what][c.who] || [];
      for (var i = 0; i < n && i < stems.length; i++) lines.push(ENDING[c.tone](stems[i]));
    } else {
      var pool = (POOLS[c.what] && POOLS[c.what][c.tone]) || [];
      for (var j = 0; j < n && j < pool.length; j++) lines.push(pool[j]);
    }
    return lines;
  }

  /** 어울림 판정 + 조수 한마디 + 어느 칸을 바꾸면 좋은지 */
  function fit(c) {
    var level = (FIT[c.who] && FIT[c.who][c.tone]) || 'ok';
    var tooMany = (c.who === 'junior' && c.count === '5');
    if (level === 'good' && tooMany) {
      return { level: 'ok', say: '1학년 동생한테 다섯 개는 많아. 개수 칸을 줄여 볼까?', suggest: 'count' };
    }
    if (level === 'bad') {
      return { level: 'bad', say: (SAY[c.who] && SAY[c.who][c.tone]) || '이 조합은 잘 안 어울려.', suggest: 'tone' };
    }
    if (level === 'ok') {
      return { level: 'ok', say: '나쁘진 않은데 더 잘 맞출 수 있어. 말투 칸을 한 번 바꿔 볼래?', suggest: 'tone' };
    }
    return { level: 'good', say: GOOD_SAY[c.who] || '잘 맞는 조합이야.', suggest: null };
  }

  /* --- 미션 — 목표를 주고 맞춰 조립하게 한다 ----------------------------- */
  var MISSIONS = [
    { id: 'm1', goal: '1학년 동생이 읽을 학급 문고 안내문 3줄',
      need: { what: 'notice', who: 'junior', count: '3' },
      hint: '말투 칸은 네가 골라. 동생이 읽는다는 걸 잊지 마.' },
    { id: 'm2', goal: '선생님께 드릴 준비물 쪽지 1줄',
      need: { what: 'memo', who: 'teacher', count: '1' },
      hint: '선생님께 드리는 글이야. 말투를 잘 골라 봐.' },
    { id: 'm3', goal: '같은 반 친구와 쓸 모둠 이름 후보 5개',
      need: { what: 'names', who: 'peer', count: '5' },
      hint: '친구들이 좋아할 말투를 골라 봐.' }
  ];

  function missionOk(m, c, f) {
    var need = m.need;
    for (var k in need) if (need[k] !== c[k]) return false;
    return f.level === 'good';
  }

  w.Combos = {
    SLOTS: SLOTS, MISSIONS: MISSIONS,
    key: key, label: label, unitOf: unitOf,
    sentence: sentence, make: make, fit: fit, missionOk: missionOk
  };
})(window);
