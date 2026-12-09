/* ==========================================================================
   scenes.js — 8장에 깔리는 그림
   --------------------------------------------------------------------------
   이미지 생성을 호출하지 않는다. 전부 여기서 그린다.
   파일을 받아오지 않으므로 인터넷이 끊겨도 그대로 보이고, 늘려도 안 깨진다.

   T11 imagery 를 그대로 지킨다 —
     비율 1:1 · 피사체는 프레임의 70% · 정중앙 · 정사각 크롭 · 외곽선 3px.
   그래서 모든 그림은 viewBox "0 0 100 100" 안에서 15~85 범위에만 그린다.
   **SVG 에 인라인 width/height 를 넣지 않는다.** 넣으면 CSS 의 70% 를 덮어써서
   피사체가 프레임을 꽉 채우고, 그 순간 유형을 어긴 그림이 된다.

   --- 아이콘 세트 규율 (이게 '전문적'의 정체다) ---------------------------
   스타일을 바꾸는 것보다 규율을 맞추는 쪽이 세트를 세트로 만든다.

     1. 키라인    덩어리는 세 가지 크기만 쓴다
                  가로 70×54 · 세로 48×64 · 정사각 32×32 (겹침용)
     2. 기울기    0° / +20° / -20° 세 값만. 중간값을 새로 만들지 않는다
     3. 선        외곽 3px, 내부 2.6px. 캡과 조인은 전부 round 하나로 통일
                  (조수 캐릭터 art.js 가 둥근 도형이다. 직각 모서리를 섞지 않는다)
     4. 금색      타일마다 정확히 한 군데. 면적을 비슷하게 맞춘다
     5. 디테일    글줄은 세 줄. 길이를 다르게 해서 계단 리듬을 만든다
     6. 장미색    과목 타일에 쓰지 않는다. 조수의 포인트 색으로만 남긴다
     7. 면으로     선만으로 그린 것은 어두운 바탕(#0D1B2A)에서 사라진다.
                  외곽선 색(#10243A)은 바탕과 거의 같은 색이기 때문이다.
                  그래서 모든 덩어리는 '흰 면 + 외곽선'이다. 선은 면과 면을 가를 때만 쓴다

   색은 art.js 의 팔레트를 그대로 쓴다. 고채도 색을 새로 들이지 않는다.
   ========================================================================== */
(function (w) {
  'use strict';

  var C = w.Art.colors;

  /* 3번 규율 — 선은 두 굵기, 끝 처리는 하나 */
  var LN  = 'stroke="' + C.line + '" stroke-width="3" stroke-linecap="round"' +
            ' stroke-linejoin="round"';
  var LN2 = 'stroke="' + C.line + '" stroke-width="2.6" stroke-linecap="round"';

  function wrap(inner, label) {
    return '<svg viewBox="0 0 100 100" role="img" aria-label="' + label + '">' +
           '<g>' + inner + '</g></svg>';
  }
  function R(x, y, wd, h, fill, extra) {
    return '<rect x="' + x + '" y="' + y + '" width="' + wd + '" height="' + h +
           '" rx="4" fill="' + fill + '" ' + LN + (extra || '') + '/>';
  }
  /* 2번 규율 — 기울기는 이 함수를 거친 값만 쓴다 */
  function tilt(deg, cx, cy) {
    return ' transform="rotate(' + deg + ' ' + cx + ' ' + cy + ')"';
  }

  /* --- 과목 그림 여섯 ----------------------------------------------------
     전부 책상 위에 놓인 물건이다. 한 가지 물건, 정면, 평면.
     그림자를 넣지 않는다 (T11 depth: 정면 평면, 2겹). */

  /* 문제집 — 가로 키라인 70×54. 금색 한 군데: 머리띠 */
  function math() {
    return wrap(
      R(15, 23, 70, 54, C.white) +
      '<path d="M19 23 h62 q4 0 4 4 v8 h-70 v-8 q0 -4 4 -4 z" fill="' + C.gold + '" ' +
        LN + '/>' +
      '<path d="M50 35 v42" ' + LN + '/>' +
      /* 왼쪽 — 더하기와 빼기 */
      '<path d="M26 51 h13 M32.5 44.5 v13 M26 65 h13" ' + LN + '/>' +
      /* 오른쪽 — 세 줄, 계단 리듬 */
      '<path d="M58 47 h19 M58 56 h19 M58 65 h12" ' + LN2 + '/>',
      '문제집');
  }

  /* 글쓰기 — 세로 키라인 48×64 + 연필 +20°. 금색 한 군데: 연필 몸통 */
  function write() {
    return wrap(
      R(15, 18, 48, 64, C.white) +
      '<path d="M24 34 h30 M24 46 h30 M24 58 h19" ' + LN2 + '/>' +
      '<g' + tilt(20, 70, 50) + '>' +
        R(64, 24, 12, 9, C.body) +
        R(64, 32, 12, 36, C.gold) +
        '<path d="M64 68 h12 l-6 12 z" fill="' + C.white + '" ' + LN + '/>' +
        '<path d="M66.8 74 h6.4 l-3.2 6 z" fill="' + C.line + '"/>' +
      '</g>',
      '글쓰기');
  }

  /* 책 읽기 — 가로 키라인. 금색 한 군데: 책갈피 */
  function read() {
    return wrap(
      '<path d="M50 31 q-15 -8 -34 -6 v43 q19 -2 34 6 z" fill="' + C.white + '" ' + LN + '/>' +
      '<path d="M50 31 q15 -8 34 -6 v43 q-19 -2 -34 6 z" fill="' + C.white + '" ' + LN + '/>' +
      '<path d="M50 31 v44" ' + LN + '/>' +
      '<path d="M26 41 h17 M26 50 h17 M26 59 h11" ' + LN2 + '/>' +
      '<path d="M57 41 h17 M57 50 h17 M57 59 h11" ' + LN2 + '/>' +
      '<path d="M64 24 v18 l-5 -5 l-5 5 v-18 z" fill="' + C.gold + '" ' + LN + '/>',
      '책 읽기');
  }

  /* 만들기 — 정사각 32×32 두 장을 ±20° 로 겹치고 풀은 0°.
     금색 한 군데: 풀 몸통. 가위는 쓰지 않는다 —
     작게 줄이면 날 두 개가 한 덩어리로 뭉쳐 안 읽힌다. */
  function make() {
    return wrap(
      R(27, 22, 28, 28, C.white, tilt(20, 41, 36)) +
      R(20, 44, 30, 30, C.body,  tilt(-20, 35, 59)) +
      R(62, 26, 20, 16, C.white) +
      R(62, 42, 20, 34, C.gold),
      '만들기');
  }

  /* 외우기 — 가로 키라인 카드 세 장. 금색 한 군데: 표시 */
  function memo() {
    return wrap(
      R(15, 38, 50, 36, C.white) +
      R(22, 30, 50, 36, C.white) +
      R(29, 22, 52, 36, C.white) +
      R(29, 22, 52, 11, C.body) +
      '<path d="M29 33 h52" ' + LN + '/>' +
      '<path d="M37 44 h24 M37 53 h15" ' + LN2 + '/>' +
      R(68, 45, 9, 9, C.gold),
      '외우기');
  }

  /* 발표 준비 — 세운 보드와 말풍선. 금색 한 군데: 말풍선 */
  function present() {
    return wrap(
      /* 다리 — 선으로 그리면 어두운 바탕에서 사라진다. 흰 면으로 그린다 */
      '<path d="M24 50 h7 l-5 28 h-7 z" fill="' + C.white + '" ' + LN + '/>' +
      '<path d="M43 50 h7 l5 28 h-7 z" fill="' + C.white + '" ' + LN + '/>' +
      R(15, 16, 44, 36, C.white) +
      '<path d="M23 26 h28 M23 35 h23 M23 44 h14" ' + LN2 + '/>' +
      '<path d="M57 52 h20 q4 0 4 4 v12 q0 4 -4 4 h-8 l-5 6 v-6 h-7 q-4 0 -4 -4 ' +
        'v-12 q0 -4 4 -4 z" fill="' + C.gold + '" ' + LN + '/>' +
      '<path d="M61 60 h12 M61 67 h8" ' + LN2 + '/>',
      '발표 준비');
  }

  var SUBJECT = {
    math: math, write: write, read: read, make: make, memo: memo, present: present
  };

  /* --- 큰 장면 하나 -------------------------------------------------------
     8장 들머리와 걸음 화면에 깔린다. 책상 위 — 공책, 연필, 스탠드.

     lit 은 0~1 이다 (true 는 1, false 는 0).
     걸음을 하나 끝낼 때마다 빛살이 한 줄씩 늘고, 다 끝내면 갓까지 금색이 된다.
     숫자 막대가 아니라 그림이 차오른다 — 경험치 바를 쓰지 않는 자리다.

     책상 면은 선이 아니라 채운 판이다. 어두운 바탕 위에서 선 한 줄은 묻힌다. */
  var RAY = [
    'M50 48 L47 58',
    'M58 48 L58 59',
    'M64 48 L67 58'
  ];
  function desk(lit) {
    var p = lit === true ? 1 : (lit === false || lit == null ? 0 : Number(lit) || 0);
    if (p < 0) p = 0; if (p > 1) p = 1;
    var rays = p <= 0 ? 0 : Math.max(1, Math.round(p * RAY.length));
    return wrap(
      /* 스탠드 — 받침은 외곽선 없는 어두운 판. 흰 책상 면 위라 그대로 읽힌다 */
      '<path d="M63 78 h20 l-5 -9 h-10 z" fill="' + C.white + '" ' + LN + '/>' +
      /* 대 — 갓 밑으로 들어가는 흰 기둥. 선으로 그리면 바탕에 묻힌다 */
      R(69, 40, 8, 31, C.white) +
      '<path d="M44 30 h24 l9 14 h-42 z" fill="' + (p >= 1 ? C.gold : C.white) + '" ' + LN + '/>' +
      (rays
        ? '<path d="' + RAY.slice(0, rays).join(' ') + '" stroke="' + C.gold +
          '" stroke-width="3.4" stroke-linecap="round" fill="none"/>'
        : '') +
      /* 책상 면 — 채운 판. 물건보다 뒤에 깔린다 */
      R(13, 77, 74, 7, C.white) +
      /* 공책 — 빛살 자리를 비우려고 왼쪽에 둔다 */
      R(14, 57, 33, 20, C.white) +
      '<path d="M20 64 h21 M20 70 h12" ' + LN2 + '/>' +
      /* 연필 — 과목 타일과 같은 -20° */
      '<g' + tilt(-20, 30, 51) + '>' +
        R(16, 47, 25, 7, C.body) +
        '<path d="M41 47 l9 3.5 l-9 3.5 z" fill="' + C.white + '" ' + LN + '/>' +
      '</g>',
      lit ? '불이 켜진 책상' : '책상');
  }

  w.Scene = {
    subject: function (id) { return (SUBJECT[id] || math)(); },
    desk: desk,
    SUBJECT_IDS: Object.keys(SUBJECT)
  };
})(window);
