/* ==========================================================================
   sheet.js — "내가 기획한 앱" 한 장을 그림으로 만든다
   --------------------------------------------------------------------------
   아이가 쓴 글은 이 기기에서만 그려진다. 서버로 보내지 않는다.
   구도는 T19 를 그대로 따른다 — 좌 40 : 우 60, 첫 화면은 9:16, 여백 넉넉히.
   점수를 쓰지 않는다. 어른 앱과 비교하는 문구를 쓰지 않는다.
   "자격"·"인증"·"급수" 같은 말을 쓰지 않는다.
   ========================================================================== */
(function (w, d) {
  'use strict';

  var W = 1080, H = 1350, PAD = 72, GAP = 48;
  var C = {
    bg: '#F1F7FF', surface: '#FFFFFF', ink: '#1E2430', muted: '#656F80',
    accent: '#2C7BE5', accentInk: '#15539E', gold: '#FFC93C', line: '#D7E3F2'
  };
  var FONT = '"Pretendard", "Gothic A1", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

  function font(size, weight) { return (weight || 400) + ' ' + size + 'px ' + FONT; }

  function roundRect(g, x, y, wd, ht, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + wd, y, x + wd, y + ht, r);
    g.arcTo(x + wd, y + ht, x, y + ht, r);
    g.arcTo(x, y + ht, x, y, r);
    g.arcTo(x, y, x + wd, y, r);
    g.closePath();
  }

  /** 글을 폭에 맞춰 줄로 나눈다. 넘치면 줄 수를 제한하고 … 로 끊는다 */
  function wrap(g, text, maxW, maxLines) {
    var words = String(text || '').split(/(\s+)/);
    var lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var t = cur + words[i];
      if (g.measureText(t).width > maxW && cur) {
        lines.push(cur.replace(/\s+$/, ''));
        cur = words[i].replace(/^\s+/, '');
        if (maxLines && lines.length >= maxLines) break;
      } else cur = t;
    }
    if ((!maxLines || lines.length < maxLines) && cur.trim()) lines.push(cur.replace(/\s+$/, ''));
    if (maxLines && lines.length > maxLines) lines = lines.slice(0, maxLines);
    // 한 단어가 통째로 넘칠 때(공백 없는 긴 한글) 글자 단위로 다시 나눈다
    var out = [];
    for (var k = 0; k < lines.length; k++) {
      if (g.measureText(lines[k]).width <= maxW) { out.push(lines[k]); continue; }
      var buf = '';
      for (var c = 0; c < lines[k].length; c++) {
        if (g.measureText(buf + lines[k][c]).width > maxW) { out.push(buf); buf = lines[k][c]; }
        else buf += lines[k][c];
      }
      if (buf) out.push(buf);
    }
    if (maxLines && out.length > maxLines) {
      out = out.slice(0, maxLines);
      out[maxLines - 1] = out[maxLines - 1].slice(0, -1) + '…';
    }
    return out;
  }

  function drawLines(g, lines, x, y, lh, align) {
    for (var i = 0; i < lines.length; i++) {
      if (align === 'center') g.textAlign = 'center'; else g.textAlign = 'left';
      g.fillText(lines[i], x, y + i * lh);
    }
    g.textAlign = 'left';
    return y + lines.length * lh;
  }

  /* --- 첫 화면 목업 — 아이가 쌓은 블록을 그대로 그린다 ------------------- */
  function drawPhone(g, x, y, wd, ht, blocks) {
    g.save();
    g.shadowColor = 'rgba(30,36,48,.10)';
    g.shadowBlur = 20; g.shadowOffsetY = 6;
    g.fillStyle = C.surface;
    roundRect(g, x, y, wd, ht, 28);
    g.fill();
    g.restore();

    g.strokeStyle = C.line; g.lineWidth = 2;
    roundRect(g, x, y, wd, ht, 28); g.stroke();

    var p = 24, cx = x + p, cw = wd - p * 2, cy = y + p + 8;
    var gap = 16;

    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      var label = (b.text || '').trim() || Ch7.blockOf(b.id).sample;
      if (b.id === 'title') {
        g.fillStyle = C.ink; g.font = font(26, 700);
        var ls = wrap(g, label, cw, 2);
        cy = drawLines(g, ls, cx, cy + 22, 32) + gap;

      } else if (b.id === 'image') {
        var ih = Math.round(cw * 0.52);
        g.fillStyle = '#EDF3FB';
        roundRect(g, cx, cy, cw, ih, 14); g.fill();
        g.strokeStyle = '#C6D7EC'; g.lineWidth = 2; g.setLineDash([7, 6]);
        roundRect(g, cx, cy, cw, ih, 14); g.stroke(); g.setLineDash([]);
        g.fillStyle = C.muted; g.font = font(17, 500); g.textAlign = 'center';
        g.fillText(wrap(g, label, cw - 24, 1)[0] || '', cx + cw / 2, cy + ih / 2 + 6);
        g.textAlign = 'left';
        cy += ih + gap;

      } else if (b.id === 'input') {
        var eh = 54;
        g.fillStyle = '#F7FAFE';
        roundRect(g, cx, cy, cw, eh, 12); g.fill();
        g.strokeStyle = C.line; g.lineWidth = 2;
        roundRect(g, cx, cy, cw, eh, 12); g.stroke();
        g.fillStyle = C.muted; g.font = font(18, 400);
        g.fillText(wrap(g, label, cw - 28, 1)[0] || '', cx + 14, cy + 35);
        cy += eh + gap;

      } else if (b.id === 'button') {
        var bh = 56;
        g.fillStyle = C.accent;
        roundRect(g, cx, cy, cw, bh, 12); g.fill();
        g.fillStyle = '#FFFFFF'; g.font = font(20, 700); g.textAlign = 'center';
        g.fillText(wrap(g, label, cw - 28, 1)[0] || '', cx + cw / 2, cy + 36);
        g.textAlign = 'left';
        cy += bh + gap;

      } else { /* list */
        g.fillStyle = C.muted; g.font = font(16, 600);
        g.fillText(wrap(g, label, cw, 1)[0] || '', cx, cy + 14);
        cy += 26;
        for (var r = 0; r < 3; r++) {
          g.fillStyle = C.gold;
          g.beginPath(); g.arc(cx + 7, cy + 15, 5, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#E3EBF5';
          roundRect(g, cx + 22, cy + 9, cw - 22 - (r * 34), 12, 6); g.fill();
          cy += 30;
        }
        cy += gap - 6;
      }
      if (cy > y + ht - 40) break;   // 화면 밖으로 나가지 않는다
    }
  }

  /* --- 한 장 그리기 ------------------------------------------------------- */
  function draw(canvas, plan) {
    canvas.width = W; canvas.height = H;
    var g = canvas.getContext('2d');
    g.textBaseline = 'alphabetic';

    g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
    /* 금색 띠 — 액센트는 좁게 쓴다 */
    g.fillStyle = C.gold; g.fillRect(0, 0, W, 12);

    var y = PAD + 46;
    g.fillStyle = C.muted; g.font = font(26, 600);
    g.fillText('내가 기획한 앱', PAD, y);

    y += 24;
    g.fillStyle = C.ink; g.font = font(62, 800);
    var titleLines = wrap(g, plan.title || '이름 없는 앱', W - PAD * 2, 2);
    y = drawLines(g, titleLines, PAD, y + 48, 74);

    /* 누가 쓰는지 — 알약 하나 */
    y += 18;
    g.font = font(22, 700);
    var who = '누가 쓰나요 · ' + (plan.user || '');
    var pw = g.measureText(who).width + 36;
    g.fillStyle = '#E3EEFC';
    roundRect(g, PAD, y, pw, 46, 23); g.fill();
    g.fillStyle = C.accentInk;
    g.fillText(who, PAD + 18, y + 31);
    y += 46 + GAP;

    /* 본문 — 좌 40 : 우 60 */
    var innerW = W - PAD * 2;
    var leftW = Math.round((innerW - GAP) * 0.40);
    var rightW = innerW - GAP - leftW;
    var rightX = PAD + leftW + GAP;
    var phoneH = Math.round(leftW * 16 / 9);

    drawPhone(g, PAD, y, leftW, phoneH, plan.blocks || []);
    g.fillStyle = C.muted; g.font = font(18, 500); g.textAlign = 'center';
    g.fillText('첫 화면', PAD + leftW / 2, y + phoneH + 32);
    g.textAlign = 'left';

    /* 오른쪽 — 불편한 것 · 기능 세 개 */
    var ry = y + 8;
    g.fillStyle = C.muted; g.font = font(20, 700);
    g.fillText('이걸 고치려고 만들었어요', rightX, ry);
    ry += 32;
    g.fillStyle = C.ink; g.font = font(24, 500);
    ry = drawLines(g, wrap(g, plan.problem || '', rightW, 3), rightX, ry, 34) + 30;

    g.fillStyle = C.muted; g.font = font(20, 700);
    g.fillText('조수가 할 일 세 가지', rightX, ry);
    ry += 30;
    var tasks = (plan.tasks || []).slice(0, 3);
    for (var i = 0; i < tasks.length; i++) {
      g.fillStyle = C.gold;
      roundRect(g, rightX, ry, 34, 34, 10); g.fill();
      g.fillStyle = C.ink; g.font = font(19, 800); g.textAlign = 'center';
      g.fillText(String(i + 1), rightX + 17, ry + 24);
      g.textAlign = 'left';
      g.fillStyle = C.ink; g.font = font(22, 500);
      var tl = wrap(g, tasks[i], rightW - 48, 3);
      drawLines(g, tl, rightX + 48, ry + 24, 31);
      ry += Math.max(34, tl.length * 31) + 16;
    }

    /* 점검한 것 — 점수가 아니다. 무엇을 보고 넘겼는지 남기는 기록이다 */
    var checks = plan.checks || [];
    if (checks.length) {
      ry += 28;
      g.fillStyle = C.muted; g.font = font(20, 700);
      g.fillText('내놓기 전에 확인한 것', rightX, ry);
      ry += 30;
      for (var ci = 0; ci < checks.length; ci++) {
        g.fillStyle = C.accent;
        g.beginPath(); g.arc(rightX + 10, ry + 2, 10, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#FFFFFF'; g.lineWidth = 2.5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(rightX + 5, ry + 2); g.lineTo(rightX + 9, ry + 6);
        g.lineTo(rightX + 15, ry - 3); g.stroke();
        g.fillStyle = C.ink; g.font = font(19, 500);
        var cl = wrap(g, checks[ci], rightW - 34, 2);
        drawLines(g, cl, rightX + 34, ry + 8, 26);
        ry += Math.max(24, cl.length * 26) + 10;
      }
    }

    /* 아이가 쓴 한 줄 — 화면 아래, 전체 폭 */
    var qy = y + phoneH + 72;
    g.fillStyle = C.surface;
    g.save();
    g.shadowColor = 'rgba(30,36,48,.10)'; g.shadowBlur = 20; g.shadowOffsetY = 6;
    roundRect(g, PAD, qy, innerW, 136, 20); g.fill();
    g.restore();
    g.fillStyle = C.gold; roundRect(g, PAD, qy, 8, 136, 4); g.fill();
    g.fillStyle = C.muted; g.font = font(18, 600);
    g.fillText('만든 사람이 하고 싶은 말', PAD + 34, qy + 40);
    g.fillStyle = C.ink; g.font = font(26, 600);
    drawLines(g, wrap(g, '“' + (plan.line || '') + '”', innerW - 68, 2), PAD + 34, qy + 80, 36);

    /* 바닥 */
    g.fillStyle = C.muted; g.font = font(18, 500);
    g.fillText(plan.date || '', PAD, H - PAD + 8);
    g.textAlign = 'right';
    g.fillText('AI 조수 키우기', W - PAD, H - PAD + 8);
    g.textAlign = 'left';

    return canvas;
  }

  /** 저장 — 기기 안에서만 일어난다. 어디로도 올리지 않는다 */
  /* 파일 이름은 영문·숫자로 만든다. 한글 이름을 붙이면 확장자째 떨어져 나가
     "download" 라는 이름 없는 파일로 저장되는 브라우저가 있다 (크로미움). */
  function safeName(name) {
    var s = String(name || '').replace(/[^A-Za-z0-9가-힣\s-]/g, '').trim();
    var ascii = s.replace(/[^A-Za-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
    var d0 = new Date();
    var ymd = d0.getFullYear() + ('0' + (d0.getMonth() + 1)).slice(-2) + ('0' + d0.getDate()).slice(-2);
    return (ascii || 'my-app-plan') + '-' + ymd;
  }

  function download(canvas, name) {
    var file = safeName(name) + '.png';
    if (canvas.toBlob) {
      canvas.toBlob(function (blob) {
        if (!blob) return;
        var url = w.URL.createObjectURL(blob);
        var a = d.createElement('a');
        a.href = url; a.download = file;
        d.body.appendChild(a); a.click();
        /* 바로 지우면 파일 이름이 떨어져 나가는 브라우저가 있다. 잠시 뒤에 치운다 */
        w.setTimeout(function () {
          if (a.parentNode) a.parentNode.removeChild(a);
          w.URL.revokeObjectURL(url);
        }, 1500);
      }, 'image/png');
    } else {
      var a2 = d.createElement('a');
      a2.href = canvas.toDataURL('image/png'); a2.download = file; a2.click();
    }
  }

  w.Sheet = { draw: draw, download: download, W: W, H: H };
})(window, document);
