/* ==========================================================================
   guideline.js — T19 composition.alignment 구현
   "캐릭터 시선과 화면 요소를 잇는 선"
   캐릭터의 손끝(.char-hand)과 가리키는 버튼(.is-pointed)을 실제 좌표로 잇는다.
   선이 화면(패널)을 가리지 않도록 패널 왼쪽 바깥에서 끝낸다 —
   T19 overlap 규칙: 캐릭터가 화면을 절대 가리지 않는다.
   ========================================================================== */
(function (w, d) {
  'use strict';

  function draw(scope) {
    var guides = (scope || d).querySelectorAll('.guide');
    for (var i = 0; i < guides.length; i++) drawOne(guides[i]);
  }

  function drawOne(g) {
    var hand = g.querySelector('.char-hand');
    var target = g.querySelector('.is-pointed');
    var svg = g.querySelector('.guideline');

    if (!hand || !target) { if (svg) svg.innerHTML = ''; return; }
    if (!svg) {
      svg = d.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'guideline');
      svg.setAttribute('aria-hidden', 'true');
      g.insertBefore(svg, g.firstChild);
    }

    var gb = g.getBoundingClientRect();
    var hb = hand.getBoundingClientRect();
    var tb = target.getBoundingClientRect();
    if (!gb.width || !tb.width) return;

    svg.setAttribute('viewBox', '0 0 ' + Math.round(gb.width) + ' ' + Math.round(gb.height));
    svg.setAttribute('width', Math.round(gb.width));
    svg.setAttribute('height', Math.round(gb.height));

    // 손끝: 손 요소의 오른쪽 위 끝
    var x1 = hb.right - gb.left;
    var y1 = hb.top - gb.top + hb.height * 0.3;
    // 끝점: 버튼의 왼쪽 가장자리에서 6px 바깥 — 버튼을 덮지 않는다
    var x2 = tb.left - gb.left - 6;
    var y2 = tb.top - gb.top + tb.height / 2;

    if (x2 <= x1) { svg.innerHTML = ''; return; }   // 겹치면 아예 그리지 않는다

    var cx = x1 + (x2 - x1) * 0.55;
    var pathD = 'M' + x1.toFixed(1) + ' ' + y1.toFixed(1) +
                ' Q' + cx.toFixed(1) + ' ' + y1.toFixed(1) +
                ' '  + x2.toFixed(1) + ' ' + y2.toFixed(1);

    svg.innerHTML =
      '<path d="' + pathD + '"/>' +
      '<circle cx="' + x2.toFixed(1) + '" cy="' + y2.toFixed(1) + '" r="3.2"/>';
  }

  var raf = null;
  function schedule() {
    if (raf) w.cancelAnimationFrame(raf);
    raf = w.requestAnimationFrame(function () { raf = null; draw(); });
  }

  w.addEventListener('resize', schedule);
  w.addEventListener('orientationchange', schedule);
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(schedule).catch(function () {});

  w.GuideLine = { draw: draw, schedule: schedule };
})(window, document);
