/* ==========================================================================
   ui.js — DOM 도우미
   문자열은 전부 escape 해서 넣는다. 아이가 쓴 글을 그대로 innerHTML 에 붙이지 않는다.
   ========================================================================== */
(function (w, d) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* 조수 이름은 아이가 고른다. 콘텐츠에는 {name} 으로 적고 여기서 한 번에 바꾼다 */
  function fmt(s) {
    s = String(s == null ? '' : s);
    if (s.indexOf('{name}') < 0) return s;
    var n = '모리';
    try { if (w.State && w.State.get) n = w.State.get().name || n; } catch (e) {}
    return s.split('{name}').join(n);
  }

  function el(tag, attrs, children) {
    var n = d.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') n.className = v;
      else if (k === 'html') n.innerHTML = fmt(v);
      else if (k === 'text') n.textContent = fmt(v);
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'style') n.setAttribute('style', v);
      else n.setAttribute(k, v);
    });
    (children || []).forEach(function (c) {
      if (c == null) return;
      n.appendChild(typeof c === 'string' ? d.createTextNode(c) : c);
    });
    return n;
  }

  function frag(nodes) {
    var f = d.createDocumentFragment();
    (nodes || []).forEach(function (n) { if (n) f.appendChild(n); });
    return f;
  }

  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); return node; }

  /* 진입 모션 — IntersectionObserver 없이, 다음 프레임에 .in 을 붙인다.
     화면 단위 구성이라 스크롤 관찰이 필요 없다. */
  function reveal(root) {
    var list = root.querySelectorAll('[data-motion]');
    w.requestAnimationFrame(function () {
      w.requestAnimationFrame(function () {
        for (var i = 0; i < list.length; i++) list[i].classList.add('in');
      });
    });
  }

  /* 안내 띠 — 전체 화면 플래시가 아니다. 상단에 조용히 붙는다 */
  var toastTimer = null;
  function toast(msg) {
    var box = d.getElementById('toast');
    if (!box) {
      box = el('div', { id: 'toast', class: 'toast', role: 'status', 'aria-live': 'polite' });
      d.body.appendChild(box);
    }
    box.textContent = msg;
    box.classList.add('is-on');
    if (toastTimer) w.clearTimeout(toastTimer);
    toastTimer = w.setTimeout(function () { box.classList.remove('is-on'); }, 2600);
  }

  /* 시트 — 아래에서 올라오는 안내. 안내 화면은 T19 스킨이다 */
  function sheet(buildBody, opts) {
    opts = opts || {};
    var back = el('div', { class: 'backdrop', 'data-skin': 'guide' });
    var box = el('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true' });
    var close = function () {
      back.classList.remove('is-on');
      w.setTimeout(function () { if (back.parentNode) back.parentNode.removeChild(back); }, 180);
      if (opts.onClose) opts.onClose();
    };
    box.appendChild(buildBody(close));
    if (opts.dismissable !== false) {
      back.addEventListener('click', function (e) { if (e.target === back) close(); });
    }
    back.appendChild(box);
    d.body.appendChild(back);
    w.requestAnimationFrame(function () { back.classList.add('is-on'); });
    return close;
  }

  function shuffle(arr, rnd) {
    var a = arr.slice(), r = rnd || Math.random;
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  w.UI = { esc: esc, fmt: fmt, el: el, frag: frag, clear: clear, reveal: reveal, toast: toast, sheet: sheet, shuffle: shuffle };
})(window, document);
