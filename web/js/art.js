/* ==========================================================================
   art.js — 조수 '모리' 외형
   --------------------------------------------------------------------------
   한 캐릭터, 한 스타일(2D 플랫). T19 anti_pattern '캐릭터 스타일 2종 혼용' 때문에
   게임 화면의 엠블럼과 안내 화면의 전신이 같은 도형·같은 색·같은 외곽선을 쓴다.
   외곽선 3px (T11 imagery: 고대비 외곽선 2~3px).

   단계는 숫자가 아니라 '달라진 모습'이다. 장비가 쌓인다.
     0 알        아직 말을 못 알아듣는다
     1 깨어남    말을 알아듣는다              (1장 클리어)
     2 기억      기억 장치가 생긴다            (2장)
     3 헤드셋    질문을 되묻는다               (3장)
     4 돋보기    모르면 모른다고 한다          (4장)
     5 방패      하지 말아야 할 일을 거절한다   (5장)
     6 공구벨트  지시를 받아 해낸다            (6장)
     7 기획 모자 기획서를 함께 쓴다            (7장)
     8 점검판    내 숙제를 쪼개 준다           (8장)
   ========================================================================== */
(function (w) {
  'use strict';

  var C = {
    line:   '#10243A',
    body:   '#57CBE8',
    shade:  '#35A9C6',
    dormant:'#9FB6C9',
    dormantShade: '#7E94A8',
    visor:  '#0E2237',
    white:  '#FFFFFF',
    gold:   '#FFC93C',
    blue:   '#2C7BE5',
    rose:   '#FF4D6D'
  };

  function bodyColors(stage) {
    return stage === 0
      ? { fill: C.dormant, shade: C.dormantShade }
      : { fill: C.body,    shade: C.shade };
  }

  /* --- 얼굴 ------------------------------------------------------------- */
  function face(stage) {
    if (stage === 0) {
      /* 눈 감김 — 짧은 선 두 개 */
      return '<path d="M38 46 h9" stroke="' + C.line + '" stroke-width="3" stroke-linecap="round"/>' +
             '<path d="M55 46 h9" stroke="' + C.line + '" stroke-width="3" stroke-linecap="round"/>';
    }
    var eyes =
      '<circle cx="42" cy="46" r="6" fill="' + C.white + '"/>' +
      '<circle cx="60" cy="46" r="6" fill="' + C.white + '"/>' +
      '<circle cx="43.5" cy="47" r="2.8" fill="' + C.line + '"/>' +
      '<circle cx="61.5" cy="47" r="2.8" fill="' + C.line + '"/>';
    /* 4단계부터 한쪽 눈썹이 올라간다 — '아는 척'을 살피는 눈 */
    var brow = stage >= 4
      ? '<path d="M36 36 l12 -3" stroke="' + C.white + '" stroke-width="2.6" stroke-linecap="round"/>'
      : '';
    var mouth = stage >= 1
      ? '<path d="M46 58 q5 5 10 0" stroke="' + C.white + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
      : '';
    return eyes + brow + mouth;
  }

  /* --- 안테나 ----------------------------------------------------------- */
  function antenna(stage) {
    if (stage === 0) return '';
    var one =
      '<path d="M44 20 l-5 -11" stroke="' + C.line + '" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="38" cy="7" r="4.5" fill="' + C.gold + '" stroke="' + C.line + '" stroke-width="3"/>';
    if (stage === 1) return one;
    return one +
      '<path d="M58 20 l5 -11" stroke="' + C.line + '" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="64" cy="7" r="4.5" fill="' + C.gold + '" stroke="' + C.line + '" stroke-width="3"/>';
  }

  /* --- 가슴 장치 -------------------------------------------------------- */
  function chest(stage) {
    if (stage < 2) return '';
    var disc =
      '<circle cx="51" cy="80" r="10" fill="#0E2237" stroke="' + C.line + '" stroke-width="3"/>' +
      '<path d="M46 80 h10 M46 76 h10 M46 84 h7" stroke="' + C.gold + '" stroke-width="2" stroke-linecap="round"/>';
    if (stage < 3) return disc;
    /* 3단계 — 되묻는 표시 */
    var ask = '<path d="M63 74 q4 -4 7 0 q2 3 -3 5 v2" stroke="' + C.gold +
              '" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
              '<circle cx="67" cy="85" r="1.6" fill="' + C.gold + '"/>';
    return disc + ask;
  }

  /* --- 헤드셋 (3단계) --------------------------------------------------- */
  function headset(stage) {
    if (stage < 3) return '';
    /* 머리띠는 어두운 선, 귀 쪽만 금색.
       T11 anti_pattern '채도 최대 6색' 때문에 게임 화면의 고채도 색을
       금색·장미색·민트색 셋으로 묶는다. 파랑을 추가하지 않는다. */
    return '<path d="M26 44 q0 -24 25 -24 q25 0 25 24" stroke="' + C.line +
           '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
           '<rect x="19" y="40" width="11" height="17" rx="5" fill="' + C.gold +
           '" stroke="' + C.line + '" stroke-width="3"/>' +
           '<rect x="72" y="40" width="11" height="17" rx="5" fill="' + C.gold +
           '" stroke="' + C.line + '" stroke-width="3"/>';
  }

  /* --- 어깨 방패 (5단계) ------------------------------------------------ */
  function shield(stage) {
    if (stage < 5) return '';
    return '<path d="M18 70 l11 -5 l11 5 v9 q0 8 -11 13 q-11 -5 -11 -13 z" ' +
           'fill="' + C.gold + '" stroke="' + C.line + '" stroke-width="3"/>' +
           '<path d="M29 72 v13" stroke="' + C.line + '" stroke-width="2.4" stroke-linecap="round"/>';
  }

  /* --- 공구 벨트 (6단계) ------------------------------------------------ */
  function belt(stage) {
    if (stage < 6) return '';
    return '<rect x="26" y="96" width="50" height="9" rx="4" fill="#C98A2E" ' +
           'stroke="' + C.line + '" stroke-width="3"/>' +
           '<rect x="44" y="93" width="14" height="15" rx="3" fill="' + C.gold +
           '" stroke="' + C.line + '" stroke-width="3"/>';
  }

  /* --- 기획 모자 (7단계) ------------------------------------------------ */
  function cap(stage) {
    if (stage < 7) return '';
    return '<path d="M24 24 q27 -16 54 0 z" fill="' + C.rose +
           '" stroke="' + C.line + '" stroke-width="3"/>' +
           '<path d="M24 24 h62 q4 0 4 4 h-66 z" fill="' + C.rose +
           '" stroke="' + C.line + '" stroke-width="3"/>';
  }

  /* --- 점검판 (8단계) ----------------------------------------------------
     숙제를 덩어리로 쪼개 적어 주는 판. 한 칸은 이미 지워져 있다.
     새 색을 들이지 않는다 — 판은 흰색, 집게와 체크만 금색이다. */
  function board(stage, x, y, k) {
    if (stage < 8) return '';
    return '<g transform="translate(' + x + ',' + y + ') scale(' + k + ')">' +
      '<rect x="0" y="6" width="26" height="32" rx="3" fill="' + C.white +
        '" stroke="' + C.line + '" stroke-width="3"/>' +
      '<rect x="8" y="0" width="10" height="9" rx="2.5" fill="' + C.gold +
        '" stroke="' + C.line + '" stroke-width="3"/>' +
      '<path d="M5 17 l3 3 l5 -6" stroke="' + C.gold +
        '" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M15 18 h7" stroke="' + C.line +
        '" stroke-width="2.4" stroke-linecap="round" opacity=".45"/>' +
      '<rect x="5" y="24" width="4.5" height="4.5" rx="1.2" fill="none" stroke="' +
        C.line + '" stroke-width="2.4"/>' +
      '<path d="M13 26 h9" stroke="' + C.line + '" stroke-width="2.4" stroke-linecap="round"/>' +
      '<rect x="5" y="31" width="4.5" height="4.5" rx="1.2" fill="none" stroke="' +
        C.line + '" stroke-width="2.4"/>' +
      '<path d="M13 33 h6" stroke="' + C.line + '" stroke-width="2.4" stroke-linecap="round"/>' +
      '</g>';
  }

  /* --- 몸통 (엠블럼 흉상) ----------------------------------------------- */
  function torso(stage) {
    var c = bodyColors(stage);
    return '<rect x="20" y="62" width="62" height="46" rx="18" fill="' + c.fill +
           '" stroke="' + C.line + '" stroke-width="3"/>' +
           '<path d="M70 64 q12 4 12 20 v6 q0 18 -12 18 z" fill="' + c.shade + '" opacity=".9"/>';
  }

  function head(stage) {
    var c = bodyColors(stage);
    return '<rect x="22" y="20" width="58" height="46" rx="20" fill="' + c.fill +
           '" stroke="' + C.line + '" stroke-width="3"/>' +
           '<path d="M66 22 q14 6 14 22 q0 18 -14 22 z" fill="' + c.shade + '" opacity=".85"/>' +
           '<rect x="31" y="33" width="40" height="28" rx="13" fill="' + C.visor +
           '" stroke="' + C.line + '" stroke-width="3"/>';
  }

  /* --- 0단계: 알 ---------------------------------------------------------
     깨어난 뒤와 한눈에 구별돼야 한다. 알은 알처럼 그린다.
     금이 가 있고, 손 하나가 빠져나와 있다. */
  function egg(cx, cy, rx) {
    var ry = rx * 1.26;
    var top = cy - ry, bot = cy + ry;
    return '' +
      '<path d="M' + cx + ' ' + top +
        ' C' + (cx + rx) + ' ' + (top + ry * 0.35) +
        ' '  + (cx + rx) + ' ' + (bot - ry * 0.12) +
        ' '  + cx + ' ' + bot +
        ' C' + (cx - rx) + ' ' + (bot - ry * 0.12) +
        ' '  + (cx - rx) + ' ' + (top + ry * 0.35) +
        ' '  + cx + ' ' + top + ' z" ' +
        'fill="' + C.dormant + '" stroke="' + C.line + '" stroke-width="3"/>' +
      /* 오른쪽 그늘 — 평면 색 하나. 그라데이션을 쓰지 않는다 */
      '<path d="M' + cx + ' ' + top +
        ' C' + (cx + rx) + ' ' + (top + ry * 0.35) +
        ' '  + (cx + rx) + ' ' + (bot - ry * 0.12) +
        ' '  + cx + ' ' + bot + ' z" fill="' + C.dormantShade + '" opacity=".75"/>' +
      /* 금 */
      '<path d="M' + (cx - rx * 0.78) + ' ' + (cy + ry * 0.10) +
        ' l' + (rx * 0.34) + ' ' + (-ry * 0.12) +
        ' l' + (rx * 0.22) + ' ' + (ry * 0.16) +
        ' l' + (rx * 0.36) + ' ' + (-ry * 0.14) +
        ' l' + (rx * 0.26) + ' ' + (ry * 0.12) + '" ' +
        'stroke="' + C.line + '" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"/>' +
      /* 자는 눈 */
      '<path d="M' + (cx - rx * 0.42) + ' ' + (cy - ry * 0.30) +
        ' q' + (rx * 0.16) + ' ' + (ry * 0.12) + ' ' + (rx * 0.32) + ' 0" ' +
        'stroke="' + C.line + '" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<path d="M' + (cx + rx * 0.10) + ' ' + (cy - ry * 0.30) +
        ' q' + (rx * 0.16) + ' ' + (ry * 0.12) + ' ' + (rx * 0.32) + ' 0" ' +
        'stroke="' + C.line + '" stroke-width="3" fill="none" stroke-linecap="round"/>';
  }

  /* ========================================================================
     엠블럼용 — 1:1, 피사체가 프레임의 70%를 채운다 (T11 imagery)
     ======================================================================== */
  function emblemArt(stage) {
    var inner = stage === 0
      ? egg(51, 60, 34)
      : antenna(stage) + cap(stage) + head(stage) + headset(stage) + face(stage) +
        torso(stage) + chest(stage) + shield(stage) + belt(stage) +
        board(stage, 64, 66, 1);
    return '<svg viewBox="0 0 102 118" role="img" aria-label="내 조수">' +
      '<g>' + inner + '</g></svg>';
  }

  /* ========================================================================
     안내용 — 2:3, 무릎 위 크롭, 3/4 정면. 손만 흔든다(.char-hand)
     ======================================================================== */
  function guideArt(stage) {
    var c = bodyColors(stage);
    if (stage === 0) {
      /* 알 + 빠져나온 손 하나. 전신 애니메이션 없이 손만 돈다 */
      return '<svg class="char__art" viewBox="0 0 110 150" role="img" aria-label="내 조수">' +
        '<g>' + egg(55, 78, 40) +
          '<g class="char-hand">' +
            '<path d="M90 70 l10 -12" stroke="' + C.line + '" stroke-width="7" stroke-linecap="round"/>' +
            '<path d="M90 70 l10 -12" stroke="' + C.dormant + '" stroke-width="3.5" stroke-linecap="round"/>' +
            '<circle cx="101" cy="56" r="7.5" fill="' + C.dormant +
            '" stroke="' + C.line + '" stroke-width="3"/>' +
          '</g>' +
        '</g></svg>';
    }
    /* 들어올린 손 — 회전 원점은 어깨. 전신은 움직이지 않는다 */
    var hand = '<g class="char-hand">' +
        '<path d="M84 74 l14 -16" stroke="' + C.line + '" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M84 74 l14 -16" stroke="' + c.fill + '" stroke-width="3.5" stroke-linecap="round"/>' +
        '<circle cx="100" cy="55" r="8" fill="' + c.fill + '" stroke="' + C.line + '" stroke-width="3"/>' +
        '<path d="M100 48 v-6" stroke="' + C.line + '" stroke-width="3" stroke-linecap="round"/>' +
      '</g>';
    var armL =
      '<path d="M22 76 l-12 12" stroke="' + C.line + '" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M22 76 l-12 12" stroke="' + c.fill + '" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="9" cy="90" r="7" fill="' + c.fill + '" stroke="' + C.line + '" stroke-width="3"/>';
    var legs =
      '<rect x="32" y="106" width="14" height="30" rx="7" fill="' + c.shade +
      '" stroke="' + C.line + '" stroke-width="3"/>' +
      '<rect x="56" y="106" width="14" height="30" rx="7" fill="' + c.shade +
      '" stroke="' + C.line + '" stroke-width="3"/>';
    return '<svg class="char__art" viewBox="0 0 110 150" role="img" aria-label="조수 모리">' +
      '<g>' + legs + armL + hand +
        antenna(stage) + cap(stage) + head(stage) + headset(stage) + face(stage) +
        torso(stage) + chest(stage) + shield(stage) + belt(stage) +
        board(stage, 1, 86, 0.85) +
      '</g></svg>';
  }

  /* 작은 아이콘 — '조수 한마디' 앞에 붙는 얼굴만 */
  function faceOnly(stage) {
    return '<svg viewBox="18 14 68 58" role="img" aria-label="조수 모리">' +
      antenna(stage) + head(stage) + headset(stage) + face(stage) + '</svg>';
  }

  w.Art = { emblem: emblemArt, guide: guideArt, face: faceOnly, colors: C };
})(window);
