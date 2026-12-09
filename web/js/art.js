/* ==========================================================================
   art.js — 조수 '모리' 외형
   --------------------------------------------------------------------------
   한 캐릭터, 한 스타일(2D 플랫). T19 anti_pattern '캐릭터 스타일 2종 혼용' 때문에
   게임 화면의 엠블럼과 안내 화면의 전신이 같은 도형·같은 색·같은 외곽선을 쓴다.

   세트를 세트로 만드는 것은 스타일이 아니라 규율이다.
   scenes.js 머리의 일곱 줄과 같은 규율을 캐릭터에도 적용한다.

     1. 키라인 — 모든 단계가 가로 x20~82 를 채운다. 1~8단계는 세로도 y2.5~108 로 같다.
        알만 짧다(y19~101). 단계가 올라가도 피사체가 커지지 않는다. 바뀌는 건 장비뿐이다.
     2. 선 굵기는 둘뿐 — 외곽 3px · 내부 2.6px. 캡과 조인은 전부 round
     3. 팔다리만 예외다. 선으로 그리지만 '면 + 외곽선'과 같아야 해서
        바깥 9.5px 어두운 선 + 안쪽 3.5px 몸 색으로 겹친다 (= 양쪽 외곽선 3px)
     4. 반투명을 쓰지 않는다. 그늘은 평면 색(C.shade) 한 겹이다. opacity 가 없다
     5. 모든 덩어리는 '면 + 외곽선'이다. 머리띠도 선이 아니라 채운 띠다 —
        외곽선 색(#10243A)이 게임 배경(#0D1B2A)과 거의 같아서 선만 그린 건 사라진다
     6. 고채도는 금색·장미색 둘뿐. 장미색은 7단계 모자 한 군데에만 쓴다
     7. 장비는 서로 겹치지 않는 자리를 하나씩 가진다 —
        왼어깨 방패 · 가슴 기억장치 · 허리 벨트 · 오른손 점검판 · 머리 모자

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

  /* 규율 2 — 굵기는 이 둘뿐이다. 새 값을 만들지 않는다 */
  var LN  = 'stroke="' + C.line + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
  var W2  = 'stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"';
  var LN2 = 'stroke="' + C.line + '" ' + W2;
  var GD2 = 'stroke="' + C.gold + '" ' + W2;
  var WH2 = 'stroke="' + C.white + '" ' + W2;

  function bodyColors(stage) {
    return stage === 0
      ? { fill: C.dormant, shade: C.dormantShade }
      : { fill: C.body,    shade: C.shade };
  }

  /* 규율 3 — 팔다리. 겹친 선 두 개가 면 + 외곽선 역할을 한다 */
  function limb(d, fill) {
    return '<path d="' + d + '" stroke="' + C.line + '" stroke-width="9.5" stroke-linecap="round" fill="none"/>' +
           '<path d="' + d + '" stroke="' + fill + '" stroke-width="3.5" stroke-linecap="round" fill="none"/>';
  }

  /* --- 얼굴 ------------------------------------------------------------- */
  function face(stage) {
    if (stage === 0) {
      /* 눈 감김 — 짧은 선 두 개 */
      return '<path d="M38 46 h9" ' + WH2 + '/><path d="M55 46 h9" ' + WH2 + '/>';
    }
    var eyes =
      '<circle cx="42" cy="46" r="6" fill="' + C.white + '"/>' +
      '<circle cx="60" cy="46" r="6" fill="' + C.white + '"/>' +
      '<circle cx="43.5" cy="47" r="2.8" fill="' + C.line + '"/>' +
      '<circle cx="61.5" cy="47" r="2.8" fill="' + C.line + '"/>';
    /* 4단계 — 한쪽 눈썹이 올라가고 그 눈에 돋보기 테가 생긴다.
       '아는 척'을 살피는 눈. 테는 바이저 안쪽에 들어가 키라인을 넓히지 않는다 */
    var look = stage >= 4
      ? '<path d="M36 36 l12 -3" ' + WH2 + '/>' +
        '<circle cx="61" cy="47" r="10" fill="none" ' + LN.replace(C.line, C.gold) + '/>'
      : '';
    var mouth = stage >= 1 ? '<path d="M46 58 q5 5 10 0" ' + WH2 + '/>' : '';
    return eyes + look + mouth;
  }

  /* --- 안테나 ----------------------------------------------------------- */
  function antenna(stage) {
    if (stage === 0) return '';
    var one =
      '<path d="M44 20 l-5 -11" ' + LN + ' fill="none"/>' +
      '<circle cx="38" cy="7" r="4.5" fill="' + C.gold + '" ' + LN + '/>';
    if (stage === 1) return one;
    return one +
      '<path d="M58 20 l5 -11" ' + LN + ' fill="none"/>' +
      '<circle cx="64" cy="7" r="4.5" fill="' + C.gold + '" ' + LN + '/>';
  }

  /* --- 가슴 장치 (2단계) ------------------------------------------------ */
  function chest(stage) {
    if (stage < 2) return '';
    var disc =
      '<circle cx="53" cy="80" r="9" fill="' + C.visor + '" ' + LN + '/>' +
      '<path d="M48 76 h10 M48 80 h10 M48 84 h6" ' + GD2 + '/>';
    /* 3단계 — 되묻는 표시. 8단계에서는 그 자리에 점검판이 오므로 비운다 (규율 7) */
    if (stage < 3 || stage >= 8) return disc;
    return disc +
      '<path d="M65 74 q4 -4 7 0 q2 3 -3 5 v2" ' + GD2 + '/>' +
      '<circle cx="69" cy="85" r="1.8" fill="' + C.gold + '"/>';
  }

  /* --- 헤드셋 (3단계) ---------------------------------------------------
     머리띠는 선이 아니라 채운 띠다 (규율 5). 선으로 그리면 배경에 묻힌다 */
  function headset(stage) {
    if (stage < 3) return '';
    return '<path d="M27 44 q0 -24 24 -24 q24 0 24 24 h-6 q0 -18 -18 -18 q-18 0 -18 18 z" ' +
             'fill="' + C.white + '" ' + LN + '/>' +
           '<rect x="20" y="40" width="11" height="17" rx="5" fill="' + C.gold + '" ' + LN + '/>' +
           '<rect x="71" y="40" width="11" height="17" rx="5" fill="' + C.gold + '" ' + LN + '/>';
  }

  /* --- 왼어깨 방패 (5단계) ---------------------------------------------- */
  function shield(stage) {
    if (stage < 5) return '';
    return '<path d="M22 68 l10 -4 l10 4 v8 q0 7 -10 12 q-10 -5 -10 -12 z" ' +
             'fill="' + C.gold + '" ' + LN + '/>' +
           '<path d="M32 70 v12" ' + LN2 + '/>';
  }

  /* --- 공구 벨트 (6단계) ------------------------------------------------ */
  function belt(stage) {
    if (stage < 6) return '';
    return '<rect x="26" y="96" width="50" height="9" rx="4" fill="#C98A2E" ' + LN + '/>' +
           '<rect x="44" y="93" width="14" height="15" rx="3" fill="' + C.gold + '" ' + LN + '/>';
  }

  /* --- 기획 모자 (7단계) ------------------------------------------------
     챙은 머리 중심(x51)에 대칭이어야 한다. 한쪽으로 밀리면 모자로 안 읽힌다 */
  function cap(stage) {
    if (stage < 7) return '';
    return '<path d="M23 24 q28 -18 56 0 z" fill="' + C.rose + '" ' + LN + '/>' +
           '<rect x="19" y="22" width="64" height="7" rx="3.5" fill="' + C.rose + '" ' + LN + '/>';
  }

  /* --- 점검판 (8단계) ----------------------------------------------------
     숙제를 덩어리로 쪼개 적어 주는 판. 한 칸은 이미 끝나 체크가 찍혀 있다.
     새 색을 들이지 않는다 — 판은 흰색, 집게와 체크만 금색이다.
     크기를 고정해 둔다. scale 로 줄이면 선 굵기가 같이 줄어 규율 2 를 어긴다 */
  function board(stage, x, y) {
    if (stage < 8) return '';
    function px(a) { return (x + a); }
    function py(a) { return (y + a); }
    return '' +
      '<rect x="' + px(0) + '" y="' + py(5) + '" width="22" height="28" rx="3" fill="' + C.white + '" ' + LN + '/>' +
      '<rect x="' + px(7) + '" y="' + py(0) + '" width="8" height="8" rx="2.5" fill="' + C.gold + '" ' + LN + '/>' +
      '<path d="M' + px(5) + ' ' + py(15) + ' l3 3 l5 -6" ' + GD2 + '/>' +
      '<rect x="' + px(5) + '" y="' + py(22) + '" width="5" height="5" rx="1.5" fill="none" ' + LN2 + '/>' +
      '<path d="M' + px(13) + ' ' + py(24.5) + ' h5" ' + LN2 + '/>';
  }

  /* --- 몸통 (엠블럼 흉상) -----------------------------------------------
     그늘은 평면 색 한 겹 (규율 4). opacity 를 쓰지 않는다 */
  function torso(stage) {
    var c = bodyColors(stage);
    return '<rect x="20" y="62" width="62" height="46" rx="18" fill="' + c.fill + '" ' + LN + '/>' +
           '<path d="M70 64 q12 4 12 20 v6 q0 18 -12 18 z" fill="' + c.shade + '"/>';
  }

  function head(stage) {
    var c = bodyColors(stage);
    return '<rect x="22" y="20" width="58" height="46" rx="20" fill="' + c.fill + '" ' + LN + '/>' +
           '<path d="M66 22 q14 6 14 22 q0 18 -14 22 z" fill="' + c.shade + '"/>' +
           '<rect x="31" y="33" width="40" height="28" rx="13" fill="' + C.visor + '" ' + LN + '/>';
  }

  /* --- 0단계: 알 ---------------------------------------------------------
     깨어난 뒤와 한눈에 구별돼야 한다. 알은 알처럼 그린다.
     가로는 몸통과 같은 x20~82 를 채우고 세로만 짧다 — 그래서 '자라는' 것으로 읽힌다 */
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
        ' '  + cx + ' ' + top + ' z" fill="' + C.dormant + '" ' + LN + '/>' +
      /* 오른쪽 그늘 — 평면 색 하나. 그라데이션도 반투명도 쓰지 않는다 */
      '<path d="M' + cx + ' ' + top +
        ' C' + (cx + rx) + ' ' + (top + ry * 0.35) +
        ' '  + (cx + rx) + ' ' + (bot - ry * 0.12) +
        ' '  + cx + ' ' + bot + ' z" fill="' + C.dormantShade + '"/>' +
      /* 금 */
      '<path d="M' + (cx - rx * 0.78) + ' ' + (cy + ry * 0.10) +
        ' l' + (rx * 0.34) + ' ' + (-ry * 0.12) +
        ' l' + (rx * 0.22) + ' ' + (ry * 0.16) +
        ' l' + (rx * 0.36) + ' ' + (-ry * 0.14) +
        ' l' + (rx * 0.26) + ' ' + (ry * 0.12) + '" ' + LN + ' fill="none"/>' +
      /* 자는 눈 */
      '<path d="M' + (cx - rx * 0.42) + ' ' + (cy - ry * 0.30) +
        ' q' + (rx * 0.16) + ' ' + (ry * 0.12) + ' ' + (rx * 0.32) + ' 0" ' + LN2 + '/>' +
      '<path d="M' + (cx + rx * 0.10) + ' ' + (cy - ry * 0.30) +
        ' q' + (rx * 0.16) + ' ' + (ry * 0.12) + ' ' + (rx * 0.32) + ' 0" ' + LN2 + '/>';
  }

  /* 쌓인 장비를 한 번에 — 엠블럼과 전신이 같은 순서로 그린다 */
  function gear(stage, boardX, boardY) {
    return antenna(stage) + head(stage) + headset(stage) + cap(stage) + face(stage) +
           torso(stage) + chest(stage) + shield(stage) + belt(stage) +
           board(stage, boardX, boardY);
  }

  /* ========================================================================
     엠블럼용 — 1:1, 피사체가 프레임의 70%를 채운다 (T11 imagery)
     ======================================================================== */
  function emblemArt(stage) {
    var inner = stage === 0 ? egg(51, 60, 32) : gear(stage, 58, 68);
    return '<svg viewBox="0 0 102 118" role="img" aria-label="내 조수">' +
      '<g>' + inner + '</g></svg>';
  }

  /* ========================================================================
     안내용 — 2:3, 무릎 위 크롭, 3/4 정면. 손만 흔든다(.char-hand)
     ======================================================================== */
  function guideArt(stage) {
    var c = bodyColors(stage);
    if (stage === 0) {
      /* 알 + 금에서 빠져나온 손 하나. 전신 애니메이션 없이 손만 돈다.
         팔 시작점은 알 안쪽(x88,y62)이어야 손이 알에 붙어 보인다 */
      return '<svg class="char__art" viewBox="0 0 110 150" role="img" aria-label="내 조수">' +
        '<g>' + egg(55, 76, 38) +
          '<g class="char-hand">' +
            limb('M88 62 l11 -12', C.dormant) +
            '<circle cx="101" cy="46" r="7.5" fill="' + C.dormant + '" ' + LN + '/>' +
          '</g>' +
        '</g></svg>';
    }
    /* 들어올린 손 — 회전 원점은 어깨. 전신은 움직이지 않는다 */
    var hand = '<g class="char-hand">' +
        limb('M84 74 l14 -16', c.fill) +
        '<circle cx="100" cy="55" r="8" fill="' + c.fill + '" ' + LN + '/>' +
        '<path d="M100 48 v-6" ' + LN2 + '/>' +
      '</g>';
    var armL = limb('M22 76 l-12 12', c.fill) +
      '<circle cx="9" cy="90" r="7" fill="' + c.fill + '" ' + LN + '/>';
    var legs =
      '<rect x="32" y="106" width="14" height="30" rx="7" fill="' + c.shade + '" ' + LN + '/>' +
      '<rect x="56" y="106" width="14" height="30" rx="7" fill="' + c.shade + '" ' + LN + '/>';
    return '<svg class="char__art" viewBox="0 0 110 150" role="img" aria-label="조수 모리">' +
      '<g>' + legs + armL + hand + gear(stage, 80, 100) + '</g></svg>';
  }

  /* 작은 아이콘 — '조수 한마디' 앞에 붙는 얼굴만.
     안테나 끝까지 들어가는 프레임이어야 머리가 잘려 보이지 않는다 */
  function faceOnly(stage) {
    var inner = stage === 0
      ? egg(51, 37, 23)
      : antenna(stage) + head(stage) + headset(stage) + cap(stage) + face(stage);
    return '<svg viewBox="12 0 78 74" role="img" aria-label="조수 모리">' + inner + '</svg>';
  }

  w.Art = { emblem: emblemArt, guide: guideArt, face: faceOnly, colors: C };
})(window);
