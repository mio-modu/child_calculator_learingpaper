/* ==========================================================================
   scenes.js — 8장에 깔리는 그림
   --------------------------------------------------------------------------
   이미지 생성을 호출하지 않는다. 전부 여기서 그린다.
   파일을 받아오지 않으므로 인터넷이 끊겨도 그대로 보이고, 늘려도 안 깨진다.

   T11 imagery 를 그대로 지킨다 —
     비율 1:1 · 피사체는 프레임의 70% · 정중앙 · 정사각 크롭 · 외곽선 3px.
   그래서 모든 그림은 viewBox "0 0 100 100" 안에서 15~85 범위에만 그린다.
   색은 art.js 의 팔레트를 그대로 쓴다. 고채도 색을 새로 들이지 않는다.
   ========================================================================== */
(function (w) {
  'use strict';

  var C = w.Art.colors;
  var LN = 'stroke="' + C.line + '" stroke-width="3"';
  var LN2 = 'stroke="' + C.line + '" stroke-width="2.4" stroke-linecap="round"';

  function wrap(inner, label) {
    return '<svg viewBox="0 0 100 100" role="img" aria-label="' + label + '">' +
           '<g>' + inner + '</g></svg>';
  }

  /* --- 과목 그림 여섯 ----------------------------------------------------
     전부 책상 위에 놓인 물건이다. 한 가지 물건, 정면, 평면.
     그림자를 넣지 않는다 (T11 depth: 정면 평면, 2겹). */

  /* 문제집 — 펼친 공책에 셈 기호 */
  function math() {
    return wrap(
      '<rect x="16" y="22" width="68" height="56" rx="5" fill="' + C.white + '" ' + LN + '/>' +
      '<path d="M50 22 v56" ' + LN + '/>' +
      '<rect x="16" y="22" width="68" height="11" rx="5" fill="' + C.gold + '" ' + LN + '/>' +
      '<path d="M16 33 h68" ' + LN + '/>' +
      /* 왼쪽 — 더하기와 빼기 */
      '<path d="M26 46 h12 M32 40 v12" ' + LN + ' stroke-linecap="round"/>' +
      '<path d="M26 66 h12" ' + LN + ' stroke-linecap="round"/>' +
      /* 오른쪽 — 풀어 쓴 줄 */
      '<path d="M57 44 h20 M57 54 h20 M57 64 h12" ' + LN2 + '/>' +
      '<path d="M70 70 l4 4 l7 -9" stroke="' + C.gold +
        '" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
      '문제집');
  }

  /* 글쓰기 — 종이와 연필 */
  function write() {
    return wrap(
      '<rect x="18" y="18" width="48" height="64" rx="5" fill="' + C.white + '" ' + LN + '/>' +
      '<path d="M27 34 h30 M27 45 h30 M27 56 h30 M27 67 h18" ' + LN2 + '/>' +
      /* 연필 — 금색 몸통, 민트 지우개 */
      '<g transform="rotate(32 70 50)">' +
        '<rect x="63" y="20" width="14" height="46" rx="2" fill="' + C.gold + '" ' + LN + '/>' +
        '<path d="M63 66 h14 l-7 12 z" fill="' + C.white + '" ' + LN + '/>' +
        '<path d="M67.5 74 h5 l-2.5 4 z" fill="' + C.line + '"/>' +
        '<rect x="63" y="12" width="14" height="9" rx="2.5" fill="' + C.body + '" ' + LN + '/>' +
      '</g>',
      '글쓰기');
  }

  /* 책 읽기 — 펼친 책 */
  function read() {
    return wrap(
      '<path d="M50 30 q-14 -8 -32 -5 v44 q18 -3 32 5 z" fill="' + C.white + '" ' + LN +
        ' stroke-linejoin="round"/>' +
      '<path d="M50 30 q14 -8 32 -5 v44 q-18 -3 -32 5 z" fill="' + C.white + '" ' + LN +
        ' stroke-linejoin="round"/>' +
      '<path d="M50 30 v44" ' + LN + '/>' +
      '<path d="M26 38 h16 M26 47 h16 M26 56 h12" ' + LN2 + '/>' +
      '<path d="M58 38 h16 M58 47 h16 M58 56 h12" ' + LN2 + '/>' +
      /* 책갈피 */
      '<path d="M66 25 v18 l-5 -5 l-5 5 v-18 z" fill="' + C.rose + '" ' + LN +
        ' stroke-linejoin="round"/>',
      '책 읽기');
  }

  /* 만들기 — 색종이 두 장과 풀.
     가위는 작게 줄이면 날 두 개가 한 덩어리로 뭉쳐 안 읽혀서 쓰지 않는다. */
  function make() {
    return wrap(
      '<rect x="16" y="32" width="40" height="40" rx="3" fill="' + C.body + '" ' + LN +
        ' transform="rotate(-9 36 52)"/>' +
      '<rect x="26" y="22" width="40" height="40" rx="3" fill="' + C.white + '" ' + LN +
        ' transform="rotate(8 46 42)"/>' +
      /* 풀 — 금색 몸통에 흰 뚜껑 */
      '<g transform="rotate(12 70 52)">' +
        '<rect x="62" y="46" width="17" height="32" rx="3" fill="' + C.gold + '" ' + LN + '/>' +
        '<rect x="62" y="28" width="17" height="19" rx="3" fill="' + C.white + '" ' + LN + '/>' +
        '<path d="M62 60 h17" ' + LN + '/>' +
      '</g>',
      '만들기');
  }

  /* 외우기 — 낱말 카드 묶음 */
  function memo() {
    return wrap(
      '<rect x="20" y="34" width="52" height="38" rx="4" fill="' + C.white + '" ' + LN + '/>' +
      '<rect x="26" y="28" width="52" height="38" rx="4" fill="' + C.white + '" ' + LN + '/>' +
      '<rect x="32" y="22" width="52" height="38" rx="4" fill="' + C.white + '" ' + LN + '/>' +
      '<rect x="32" y="22" width="52" height="10" rx="4" fill="' + C.body + '" ' + LN + '/>' +
      '<path d="M32 32 h52" ' + LN + '/>' +
      '<path d="M40 42 h26 M40 51 h18" ' + LN2 + '/>' +
      '<circle cx="74" cy="48" r="5" fill="' + C.gold + '" ' + LN + '/>',
      '외우기');
  }

  /* 발표 준비 — 세운 보드와 말풍선 */
  function present() {
    return wrap(
      '<rect x="16" y="20" width="56" height="42" rx="4" fill="' + C.white + '" ' + LN + '/>' +
      '<path d="M24 32 h30 M24 42 h34 M24 52 h20" ' + LN2 + '/>' +
      '<path d="M30 62 l-6 18 M58 62 l6 18" ' + LN + ' stroke-linecap="round"/>' +
      /* 말풍선 — 금색 */
      '<path d="M58 60 h22 q5 0 5 5 v12 q0 5 -5 5 h-9 l-6 7 v-7 h-7 q-5 0 -5 -5 v-12 q0 -5 5 -5 z" ' +
        'fill="' + C.gold + '" ' + LN + ' stroke-linejoin="round"/>' +
      '<path d="M62 69 h14 M62 76 h9" ' + LN2 + '/>',
      '발표 준비');
  }

  var SUBJECT = {
    math: math, write: write, read: read, make: make, memo: memo, present: present
  };

  /* --- 큰 장면 하나 -------------------------------------------------------
     8장 들머리에 깔린다. 책상 위 — 공책, 연필, 그리고 아직 안 켠 스탠드.
     한 덩어리를 끝낼 때마다 불이 들어오는 것처럼 보이게 lit 단계를 받는다. */
  /* lit 은 0~1 이다 (true 는 1, false 는 0).
     걸음을 하나 끝낼 때마다 빛살이 한 줄씩 늘고, 다 끝내면 갓까지 금색이 된다.
     숫자 막대가 아니라 그림이 차오른다 — 경험치 바를 쓰지 않는 자리다. */
  var RAY = [
    'M50 48 L47 58',
    'M58 48 L58 59',
    'M66 48 L69 58'
  ];
  function desk(lit) {
    var p = lit === true ? 1 : (lit === false || lit == null ? 0 : Number(lit) || 0);
    if (p < 0) p = 0; if (p > 1) p = 1;
    var rays = p <= 0 ? 0 : Math.max(1, Math.round(p * RAY.length));
    return wrap(
      /* 스탠드 — 받침, 대, 갓 */
      '<rect x="64" y="72" width="20" height="6" rx="3" fill="' + C.line + '"/>' +
      '<path d="M74 72 V46 Q74 36 62 36" fill="none" ' + LN + ' stroke-linecap="round"/>' +
      '<path d="M44 30 h24 l9 14 h-42 z" fill="' + (p >= 1 ? C.gold : C.white) + '" ' + LN +
        ' stroke-linejoin="round"/>' +
      (rays
        ? '<path d="' + RAY.slice(0, rays).join(' ') + '" stroke="' + C.gold +
          '" stroke-width="3.4" stroke-linecap="round" fill="none"/>'
        : '') +
      /* 책상 면 — 물건보다 뒤에 깔린다 */
      '<path d="M12 78 h74" ' + LN + ' stroke-linecap="round"/>' +
      /* 공책 — 빛살 자리를 비우려고 왼쪽에 둔다 */
      '<rect x="13" y="58" width="33" height="20" rx="3" fill="' + C.white + '" ' + LN + '/>' +
      '<path d="M19 65 h21 M19 71 h12" ' + LN2 + '/>' +
      /* 연필 — 공책 위에 비스듬히 */
      '<g transform="rotate(-16 30 52)">' +
        '<rect x="14" y="48" width="26" height="7" rx="2" fill="' + C.body + '" ' + LN + '/>' +
        '<path d="M40 48 l9 3.5 l-9 3.5 z" fill="' + C.white + '" ' + LN +
          ' stroke-linejoin="round"/>' +
      '</g>',
      lit ? '불이 켜진 책상' : '책상');
  }

  w.Scene = {
    subject: function (id) { return (SUBJECT[id] || math)(); },
    desk: desk,
    SUBJECT_IDS: Object.keys(SUBJECT)
  };
})(window);
