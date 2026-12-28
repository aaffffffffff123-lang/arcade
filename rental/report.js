/* 오류 신고. 쓴 글 아래에 게임 이름과 파일 날짜, 기기, 오류 기록을 붙여 메일로 보내거나 복사한다. 붙는 글은 보내는 사람에게 그대로 보여 준다.
   메일 앱이 안 열리는 곳(메일 앱이 없는 컴퓨터, 새 창을 안 여는 앱 안의 브라우저)에서는 복사해서 보내라고 알려 준다.
   대여점과 파일 안의 창이 같이 쓴다. 모양은 쓰는 쪽에서 rp- 로 시작하는 이름에 입힌다. 옛날 브라우저에서도 돌아야 해서 옛날 문법으로 적었다.
     hgReport(box, { words, to, name, id, at, gpu, more, back })   words: report ask info send copy copied back help, to: 받는 주소 (쓰는 쪽 화면에 적힌 것)
     hgReportDate('2026-12-25 13:59') → '2026.12.25 13:59' (보는 사람의 시각. 적을 때는 한국 시각) */
(function () {
  var D = document;
  var two = function (n) { return ('0' + n).slice(-2); };
  window.hgReportDate = function (at, how) {
    var m = /(\d+)-(\d+)-(\d+)[ T](\d+):(\d+)/.exec(at || ''); if (!m) return '';
    var d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3], m[4] - 9, +m[5])), day = two(d.getMonth() + 1) + '.' + two(d.getDate());
    return how === 'md' ? day : d.getFullYear() + '.' + day + (how === 'day' ? '' : ' ' + two(d.getHours()) + ':' + two(d.getMinutes()));
  };
  // 그래픽 이름. 3D가 막혀 있으면 물어볼 수 없으므로 켜졌을 때 적어 둔 것(hg-gpu)을 쓴다. 게임이 어디까지 열다가 꺼졌는지도 거기 적혀 있으면 붙인다
  var gpu = function (saved) {
    var k = {}, n = '', d; try { k = JSON.parse(saved || localStorage.getItem('hg-gpu')) || {}; } catch (e) { }
    try {
      var g = D.createElement('canvas').getContext('webgl');
      if (g) { var x = g.getExtension('WEBGL_debug_renderer_info'), z = g.getExtension('WEBGL_lose_context'); n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)).slice(0, 90); if (z) z.loseContext(); }
      else n = 'WebGL ×' + (k.name ? ' (' + String(k.name).slice(0, 90) + ')' : '');
    } catch (e) { }
    if (k.off) { d = new Date(k.when); n += '\noff: ' + String(k.off).slice(0, 60) + ' ' + two(d.getMonth() + 1) + '.' + two(d.getDate()) + ' ' + two(d.getHours()) + ':' + two(d.getMinutes()); }
    return n;
  };
  window.hgReport = function (box, o) {
    var w = o.words, el = function (tag, name, say) { var e = D.createElement(tag); e.className = name; if (say) e.textContent = say; if (tag === 'button') e.type = 'button'; box.appendChild(e); return e; };
    var info = [o.name + (o.id ? ' [' + o.id + ']' : '') + (o.at ? ' ' + o.at + ' KST' : ''), navigator.userAgent,
      screen.width + '×' + screen.height + ' @' + Math.round((window.devicePixelRatio || 1) * 100) / 100 + ' / ' + innerWidth + '×' + innerHeight + ' / ' + navigator.language, gpu(o.gpu)].concat(o.more || []).filter(Boolean).join('\n');
    box.textContent = '';
    el('h2', 'rp-title', w.report);
    var t = el('textarea', 'rp-text'); t.placeholder = w.ask; t.setAttribute('aria-label', w.ask); t.rows = 4; t.setAttribute('maxlength', '1200');
    // 게임이 글쇠를 가로채지 않게
    ['keydown', 'keyup', 'keypress'].forEach(function (k) { t.addEventListener(k, function (e) { if (e.key !== 'Escape') e.stopPropagation(); }); });
    el('p', 'rp-with', w.info); el('pre', 'rp-info', info);
    var send = el('button', 'rp-send', w.send), help = el('p', 'rp-help', w.help), copy = el('button', 'rp-copy', w.copy), back = el('button', 'rp-back', w.back), timer = 0;
    var all = function () { return t.value.replace(/\s+$/, '') + '\n\n----\n' + info; };
    var go = function (u) { var a = D.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; D.body.appendChild(a); a.click(); a.remove(); };
    help.hidden = true; help.setAttribute('role', 'status');
    // 메일 앱이 열리면 이 화면은 가려지거나 초점을 잃는다. 그대로 있으면 안 열린 것이다
    var here = function () { return !D.hidden && (!D.hasFocus || D.hasFocus()); }, touch = false; try { touch = matchMedia('(pointer:coarse)').matches; } catch (e) { }
    send.addEventListener('click', function () {
      var u = 'mailto:' + o.to + '?subject=' + encodeURIComponent(w.report + ': ' + o.name + (o.id ? ' [' + o.id + ']' : '')) + '&body=' + encodeURIComponent(all().replace(/\n/g, '\r\n')); go(u);
      setTimeout(function () {
        if (!here()) return; if (!touch) { help.hidden = !w.help; return; }
        // 새 창을 안 여는 앱에서도 메일 주소는 받아 주는 일이 있다. 하던 화면이 날아가지 않게 안 보이는 창으로 한 번 더 불러 본다
        var f = D.createElement('iframe'); f.style.display = 'none'; D.body.appendChild(f); try { f.src = u; } catch (e) { }
        setTimeout(function () { f.remove(); if (here()) help.hidden = !w.help; }, 1500);
      }, 1300);
    });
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
