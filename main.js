/* ------------------------------------------------------------------ *
   Ferrite site — vanilla, no dependencies.
   Contents scroll-spy, copy buttons, and a small highlighter.
 * ------------------------------------------------------------------ */
(function () {
  'use strict';

  /* ---------------------------- theme -----------------------------
     Dark by default. The button shows the theme it switches to, and
     the choice is kept in localStorage.
   ------------------------------------------------------------------ */

  var root = document.documentElement;
  var themeBtn = document.querySelector('.theme-btn');

  function syncThemeBtn() {
    var light = root.getAttribute('data-theme') === 'light';
    themeBtn.textContent = light ? 'Dark' : 'Light';
    themeBtn.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
  }

  if (themeBtn) {
    syncThemeBtn();
    themeBtn.addEventListener('click', function () {
      var light = root.getAttribute('data-theme') !== 'light';
      if (light) root.setAttribute('data-theme', 'light');
      else root.removeAttribute('data-theme');
      try { localStorage.setItem('ferrite-theme', light ? 'light' : 'dark'); } catch (e) {}
      syncThemeBtn();
    });
  }

  /* -------------------------- hero video ---------------------------
     Plays by itself unless the reader asks for reduced motion; then it
     waits on the poster until Play is pressed.
   ------------------------------------------------------------------ */

  var hero = document.querySelector('.hero-fig video');
  var heroBtn = document.querySelector('.hero-btn');
  if (hero && heroBtn) {
    var still = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var syncHero = function () {
      heroBtn.textContent = hero.paused ? 'Play' : 'Pause';
      heroBtn.setAttribute('aria-label', hero.paused ? 'Play the recording' : 'Pause the recording');
    };
    var holdHero = function () {
      if (!still || !still.matches) return;
      hero.removeAttribute('autoplay');
      hero.pause();
    };
    hero.addEventListener('play', syncHero);
    hero.addEventListener('pause', syncHero);
    heroBtn.addEventListener('click', function () {
      if (!hero.paused) { hero.pause(); return; }
      var started = hero.play();
      if (started && started.catch) started.catch(syncHero);
    });
    if (still && still.addEventListener) still.addEventListener('change', holdHero);
    holdHero();
    syncHero();
    heroBtn.hidden = false;
  }

  /* ------------------------ contents toggle -------------------------
     The contents list is always open beside the page on wide screens,
     and folded above it on narrow ones.
   ------------------------------------------------------------------ */

  var tocBox = document.querySelector('.toc-box');
  if (tocBox && window.matchMedia) {
    var wide = window.matchMedia('(min-width: 961px)');
    var fit = function () { tocBox.open = wide.matches; };
    fit();
    if (wide.addEventListener) wide.addEventListener('change', fit);
    tocBox.addEventListener('click', function (e) {
      if (e.target.tagName === 'A' && !wide.matches) tocBox.open = false;
    });
    tocBox.querySelector('summary').addEventListener('click', function (e) {
      if (wide.matches) e.preventDefault();
    });
  }

  /* --------------------------- scroll-spy --------------------------
     The contents list marks the section currently being read.
   ------------------------------------------------------------------ */

  var toc = document.querySelector('.toc');
  var links = {};
  Array.prototype.forEach.call(toc ? toc.querySelectorAll('a[href^="#"]') : [], function (a) {
    links[a.getAttribute('href').slice(1)] = a;
  });

  var watched = Object.keys(links)
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  if ('IntersectionObserver' in window && watched.length) {
    var visible = {};
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting; });
      var winner = null;
      for (var i = 0; i < watched.length; i++) {
        if (visible[watched[i].id]) { winner = watched[i].id; break; }
      }
      // At the very bottom the last section can't reach the marker line.
      var atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atEnd) winner = watched[watched.length - 1].id;
      if (!winner) return;
      Object.keys(links).forEach(function (id) {
        links[id].classList.toggle('active', id === winner);
      });
    }, { rootMargin: '-20% 0px -70% 0px' });

    watched.forEach(function (el) { spy.observe(el); });
    window.addEventListener('scroll', function () {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        var last = watched[watched.length - 1].id;
        Object.keys(links).forEach(function (id) {
          links[id].classList.toggle('active', id === last);
        });
      }
    }, { passive: true });
  }

  /* ------------------------- copy buttons -------------------------- */

  Array.prototype.forEach.call(document.querySelectorAll('pre:not(.plain)'), function (pre) {
    var code = pre.querySelector('code');
    if (!code) return;

    var raw = code.textContent;          // captured before highlighting
    var btn = document.createElement('button');
    btn.className = 'copy-btn';
    btn.type = 'button';
    btn.textContent = 'Copy';
    btn.setAttribute('aria-label', 'Copy code to clipboard');

    btn.addEventListener('click', function () {
      write(raw, function (ok) {
        btn.textContent = ok ? 'Copied' : 'Failed';
        btn.classList.toggle('done', ok);
        setTimeout(function () {
          btn.textContent = 'Copy';
          btn.classList.remove('done');
        }, 1500);
      });
    });

    pre.appendChild(btn);
  });

  function write(text, done) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text)
          .then(function () { done(true); })
          .catch(function () { done(fallback(text)); });
        return;
      }
    } catch (e) { /* fall through */ }
    done(fallback(text));
  }

  function fallback(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  /* -------------------------- highlighter --------------------------
     One escaped pass, one regex with alternation, so a match inside a
     comment or string can never be re-wrapped by a later rule.
     Blocks marked `pre.plain` (the ASCII demo output) are left alone.
   ------------------------------------------------------------------ */

  var C_KW = 'typedef|struct|static|const|return|sizeof|if|else|for|while|switch|case|break|enum|union|inline';
  var C_TY = 'void|int|char|float|double|long|short|unsigned|signed|bool|size_t|[A-Z][A-Za-z0-9]*_t|Fe[A-Za-z0-9]+|FERRITE_[A-Z_]+|FE_[A-Z_]+';

  var RULES = {
    c: new RegExp([
      '(&[a-z]+;|&#\\d+;)',                       // 1 pre-escaped entity
      '(/\\*[\\s\\S]*?\\*/|//[^\\n]*)',           // 2 comment
      '("(?:[^"\\\\\\n]|\\\\.)*")',               // 3 string
      '(#include\\b|\\b(?:' + C_KW + ')\\b)',   // 4 keyword or #include
      '\\b(' + C_TY + ')\\b',                     // 5 type
      '\\b(\\d+(?:\\.\\d+)?[fuUlL]?)\\b'          // 6 number
    ].join('|'), 'g'),

    sh: new RegExp([
      '(&[a-z]+;|&#\\d+;)',                       // 1 entity
      '(#[^\\n]*)',                               // 2 comment
      '("(?:[^"\\\\\\n]|\\\\.)*"|\'[^\'\\n]*\')', // 3 string
      '(^|\\s)(-{1,2}[A-Za-z][\\w.=-]*)',         // 4,5 flag
      '(^|\\n)(\\s*)([\\w./-]+)'                  // 6,7,8 leading command
    ].join('|'), 'g')
  };

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function highlight(text, lang) {
    var re = RULES[lang];
    if (!re) return esc(text);

    return esc(text).replace(re, function (m, ent, cmt, str, a, b, c, d, e) {
      if (ent) return ent;
      if (cmt) return '<span class="tk-cmt">' + cmt + '</span>';
      if (str) return '<span class="tk-str">' + str + '</span>';

      if (lang === 'c') {
        if (a) return '<span class="tk-kw">'  + a + '</span>';
        if (b) return '<span class="tk-typ">' + b + '</span>';
        if (c) return '<span class="tk-num">' + c + '</span>';
        return m;
      }

      // sh: (a = leading space, b = flag) or (c = newline, d = indent, e = command)
      if (b) return a + '<span class="tk-flg">' + b + '</span>';
      if (e) return c + d + '<span class="tk-cmd">' + e + '</span>';
      return m;
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('pre:not(.plain) > code'), function (code) {
    var cls  = code.className || '';
    var hit  = cls.match(/language-(\w+)/);
    if (!hit) return;
    code.innerHTML = highlight(code.textContent, hit[1]);
  });

})();
