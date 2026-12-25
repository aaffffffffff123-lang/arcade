/* 오류 신고. 쓴 글 아래에 게임 이름과 파일 날짜, 기기, 오류 기록을 붙여 메일로 보내거나 복사한다. 붙는 글은 보내는 사람에게 그대로 보여 준다.
   대여점과 파일 안의 창이 같이 쓴다. 모양은 쓰는 쪽에서 rp- 로 시작하는 이름에 입힌다. 옛날 브라우저에서도 돌아야 해서 옛날 문법으로 적었다.
     hgReport(box, { words, to, name, id, at, more, back })   words: report ask info send copy copied back, to: 받는 주소 (쓰는 쪽 화면에 적힌 것)
     hgReportDate('2026-12-25 13:59') → '2026.12.25 13:59' (보는 사람의 시각. 적을 때는 한국 시각) */
(function () {
  var D = document;
  var two = function (n) { return ('0' + n).slice(-2); };
  window.hgReportDate = function (at, how) {
    var m = /(\d+)-(\d+)-(\d+)[ T](\d+):(\d+)/.exec(at || ''); if (!m) return '';
    var d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3], m[4] - 9, +m[5])), day = two(d.getMonth() + 1) + '.' + two(d.getDate());
    return how === 'md' ? day : d.getFullYear() + '.' + day + (how === 'day' ? '' : ' ' + two(d.getHours()) + ':' + two(d.getMinutes()));
  };
  var gpu = function () {
    try {
      var g = D.createElement('canvas').getContext('webgl'); if (!g) return 'WebGL ×';
      var x = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)), z = g.getExtension('WEBGL_lose_context'); if (z) z.loseContext(); return n.slice(0, 90);
    } catch (e) { return ''; }
  };
  window.hgReport = function (box, o) {
    var w = o.words, el = function (tag, name, say) { var e = D.createElement(tag); e.className = name; if (say) e.textContent = say; if (tag === 'button') e.type = 'button'; box.appendChild(e); return e; };
    var info = [o.name + (o.id ? ' [' + o.id + ']' : '') + (o.at ? ' ' + o.at + ' KST' : ''), navigator.userAgent,
      screen.width + '×' + screen.height + ' @' + Math.round((window.devicePixelRatio || 1) * 100) / 100 + ' / ' + innerWidth + '×' + innerHeight + ' / ' + navigator.language, gpu()].concat(o.more || []).filter(Boolean).join('\n');
    box.textContent = '';
    el('h2', 'rp-title', w.report);
    var t = el('textarea', 'rp-text'); t.placeholder = w.ask; t.setAttribute('aria-label', w.ask); t.rows = 4; t.setAttribute('maxlength', '1200');
    // 게임이 글쇠를 가로채지 않게
    ['keydown', 'keyup', 'keypress'].forEach(function (k) { t.addEventListener(k, function (e) { if (e.key !== 'Escape') e.stopPropagation(); }); });
    el('p', 'rp-with', w.info); el('pre', 'rp-info', info);
    var send = el('button', 'rp-send', w.send), copy = el('button', 'rp-copy', w.copy), back = el('button', 'rp-back', w.back), timer = 0;
    var all = function () { return t.value.replace(/\s+$/, '') + '\n\n----\n' + info; };
    var go = function (u) { var a = D.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; D.body.appendChild(a); a.click(); a.remove(); };
    send.addEventListener('click', function () { go('mailto:' + o.to + '?subject=' + encodeURIComponent(w.report + ': ' + o.name + (o.id ? ' [' + o.id + ']' : '')) + '&body=' + encodeURIComponent(all().replace(/\n/g, '\r\n'))); });
    copy.addEventListener('click', function () {
      var text = o.to + '\n\n' + all(), ok = function () { copy.textContent = w.copied; clearTimeout(timer); timer = setTimeout(function () { copy.textContent = w.copy; }, 1800); };
      var old = function () { var b = D.createElement('textarea'), y = false; b.value = text; b.readOnly = true; b.style.cssText = 'position:fixed;left:0;top:0;opacity:0;font-size:16px'; D.body.appendChild(b); b.select(); b.setSelectionRange(0, text.length); try { y = D.execCommand('copy'); } catch (e) { } b.remove(); if (y) ok(); else window.prompt('', text); };
      try { navigator.clipboard.writeText(text).then(ok, old); } catch (e) { old(); }
    });
    back.addEventListener('click', o.back);
    el('p', 'rp-to', o.to);
    return t;
  };
})();
