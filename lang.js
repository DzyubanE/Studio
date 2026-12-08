/* Studio · Copyright (C) 2026 · AGPL v3.0 · https://github.com/DzyubanE/studio/blob/main/LICENSE */
/* ═══ Interface language ══════════════════════════════════════════
   Loaded in <head> of every Studio page, before the page's own code.

   Languages: English, Russian, Spanish, French, Arabic (right to left).

   Choice order: ?lang=xx in the address (remembered, so a link can
   open Studio in the right language) → the language picked earlier
   → the browser's language → English.

   In code a string is written as a pair: L('Сохранено', 'Saved').
   Russian and English live right in the code; other languages are
   packs in i18n/xx.js keyed by the English string. A string missing
   from a pack falls back to English.

   Static markup stays in Russian and is translated once on load by
   STUDIO_I18N.apply(dictionary ru → en) — only the page's own markup,
   never user content, which is rendered later.

   Exported pages (hub, chart) carry a tiny L() inline with only the
   strings their scripts need: STUDIO_I18N.inline(lang, code). */
(function () {
  var KEY = 'studio-lang';
  var LANGS = ['en', 'ru', 'es', 'fr', 'ar'];
  var NAMES = { en: 'English', ru: 'Русский', es: 'Español', fr: 'Français', ar: 'العربية' };
  var RTL = { ar: 1 };
  var packs = window.STUDIO_PACKS = window.STUDIO_PACKS || {};

  function known(l) { return LANGS.indexOf(l) >= 0; }

  function pick() {
    try {
      var q = (location.search.match(/[?&]lang=([a-z]{2})\b/) || [])[1];
      if (known(q)) { localStorage.setItem(KEY, q); return q; }
      var s = localStorage.getItem(KEY);
      if (known(s)) return s;
    } catch (e) {}
    var list = navigator.languages || [navigator.language || ''];
    for (var i = 0; i < list.length; i++) {
      var p = String(list[i] || '').slice(0, 2).toLowerCase();
      if (known(p)) return p;
    }
    return 'en';
  }

  var lang = pick();     /* the interface language */
  var cur = lang;        /* the language L() answers in right now */

  /* lang.js sits next to the pages; packs sit in i18n/ beside it */
  var me = document.currentScript && document.currentScript.src;
  var base = me ? me.replace(/[^\/]*$/, '') : '';
  /* the pages load lang.js?v=…; packs get the same version, so a release
     is never mixed with copies the browser still holds in its cache */
  var ver = me ? (me.match(/\?v=[^#&]*/) || [''])[0] : '';
  function packUrl(l) { return base + 'i18n/' + l + '.js' + ver; }

  if (lang !== 'ru' && lang !== 'en' && !packs[lang]) {
    /* synchronous on purpose: the page's code must see the pack */
    document.write('<script src="' + packUrl(lang) + '"><\/script>');
  }

  /* Arabic letters get their own typefaces under the pages' own family
     names, limited to the Arabic range: Latin and Cyrillic keep Geist,
     Manrope and Unbounded, no font-family in the pages changes.
     Readex Pro sits next to Geist and Manrope (same height, same plain
     geometry); Alexandria, wide and dense, next to Unbounded headings. */
  /* Arabic pages. Self-contained: runs here and is copied as is into exported pages.
     Chrome joins faces of one family across unicode-range only when their
     weights match exactly, so the Arabic faces copy the weights of the
     page's own Google Fonts links (and run again once the page is parsed,
     for links that come after this script). */
  function arFonts() {
    var R = 'U+0600-06FF,U+0750-077F,U+0870-08FF,U+200C-200D,U+FB50-FDFF,U+FE70-FEFC';
    var RX = 'readexpro/v27/SLXYc1bJ7HE5YDoGPuzj_dh8uc7wUy8ZQQyX2Iw1ZEzMhQ.woff2';
    var F = { 'Geist': RX, 'Geist Mono': RX, 'Manrope': RX,
      'Unbounded': 'alexandria/v6/UMBXrPdDqW66y0Y2usFeaijdA4M5.woff2' };
    var done = {};
    function run() {
      /* Fields take their direction from what is typed in them: URLs,
         @handles, times and numbers run left to right, Arabic right to
         left. Arabic has no italics and no letter-spacing (it breaks the joins
         of a cursive script): slanted and spaced-out text is set plainly. */
      var css = done[''] ? '' : 'input,textarea,input::placeholder,textarea::placeholder{unicode-bidi:plaintext}' +
        '*{font-style:normal!important;letter-spacing:normal!important}', ls = document.querySelectorAll('link[href*="fonts.googleapis.com/css"]');
      for (var i = 0; i < ls.length; i++) {
        var fams = (ls[i].getAttribute('href') || '').match(/family=[^&]+/g) || [];
        for (var j = 0; j < fams.length; j++) {
          var m = decodeURIComponent(fams[j].slice(7)).replace(/\+/g, ' ').match(/^([^:]+)(?::.*@(.+))?$/);
          if (!m || !F[m[1]]) continue;
          var ws = (m[2] || '400').split(';');
          for (var k = 0; k < ws.length; k++) {
            var w = ws[k].split(',').pop().replace('..', ' ');
            if (done[m[1] + w]) continue;
            done[m[1] + w] = 1;
            css += "@font-face{font-family:'" + m[1] + "';font-style:normal;font-weight:" + w +
              ";font-display:swap;src:url(https://fonts.gstatic.com/s/" + F[m[1]] +
              ") format('woff2');unicode-range:" + R + '}';
          }
        }
      }
      done[''] = 1;
      if (!css) return;
      var st = document.createElement('style');
      st.textContent = css;
      (document.head || document.documentElement).appendChild(st);
    }
    run();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  }

  window.STUDIO_LANG = lang;
  document.documentElement.lang = lang;
  document.documentElement.dir = RTL[lang] ? 'rtl' : 'ltr';
  if (lang === 'ar') arFonts();

  function fromEn(en, l) {
    var p = packs[l];
    var v = p && Object.prototype.hasOwnProperty.call(p, en) ? p[en] : null;
    return v == null ? en : v;
  }

  /* L('по-русски', 'in English') */
  window.L = function (ru, en) {
    return cur === 'ru' ? ru : cur === 'en' ? en : fromEn(en, cur);
  };

  /* One/other plural for every language but Russian, which keeps its
     three forms. f = [one, few, many] in the current language. */
  function plural(n, f) {
    if (cur !== 'ru') return (cur === 'fr' ? n < 2 : n === 1) ? f[0] : f[2];
    var a = n % 10, b = n % 100;
    return f[a === 1 && b !== 11 ? 0 : a >= 2 && a <= 4 && (b < 10 || b >= 20) ? 1 : 2];
  }

  var ATTRS = ['title', 'placeholder', 'aria-label', 'data-tip', 'alt'];
  var SKIP = { TEXTAREA: 1, TEMPLATE: 1 };
  var CYR = /[А-Яа-яЁё]/;

  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }

  /* Translates the static markup under root by a { russian: english }
     dictionary. Text is matched whole, whitespace-insensitive; the
     surrounding spaces of a text node are kept. An element with
     data-en gets its innerHTML from that attribute instead (through
     the pack for other languages) — for paragraphs with inline markup. */
  function apply(dict, root) {
    if (cur === 'ru') return;
    root = root || document.body;
    var miss = [];
    function tr(s) {
      var k = norm(s);
      if (!k || !CYR.test(k)) return null;
      if (Object.prototype.hasOwnProperty.call(dict, k)) return cur === 'en' ? dict[k] : fromEn(dict[k], cur);
      miss.push(k);
      return null;
    }
    (function walk(el) {
      if (el.nodeType === 3) {
        var v = tr(el.nodeValue);
        if (v != null) {
          var m = el.nodeValue.match(/^(\s*)[\s\S]*?(\s*)$/);
          el.nodeValue = m[1] + v + m[2];
        }
        return;
      }
      if (el.nodeType !== 1 || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return;
      if (el.hasAttribute('data-en')) {
        var en = el.getAttribute('data-en');
        el.innerHTML = cur === 'en' ? en : fromEn(en, cur);
        el.removeAttribute('data-en');
        return;
      }
      for (var i = 0; i < ATTRS.length; i++) {
        var a = el.getAttribute(ATTRS[i]);
        if (a) { var t = tr(a); if (t != null) el.setAttribute(ATTRS[i], t); }
      }
      if (el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && el.value) {
        var tv = tr(el.value); if (tv != null) el.value = tv;
      }
      if (SKIP[el.tagName]) return;  /* attributes yes, contents no */
      for (var c = el.firstChild; c; c = c.nextSibling) walk(c);
    })(root);
    if (root === document.body) {
      var t = tr(document.title); if (t != null) document.title = t;
      var md = document.querySelector('meta[name="description"]');
      if (md) { var d = tr(md.content); if (d != null) md.content = d; }
    }
    if (miss.length && window.console) console.debug('[i18n] untranslated:', miss);
  }

  function set(next) {
    if (!known(next)) return;
    try { localStorage.setItem(KEY, next); } catch (e) {}
    /* drop ?lang= from the address, or it would win over the new choice */
    var u = location.href.replace(/([?&])lang=[a-z]{2}(&|(?=#)|$)/, '$1').replace(/[?&](?=#|$)/, '');
    if (u !== location.href) location.replace(u); else location.reload();
  }

  /* Loads a pack when it isn't here yet (a hub page in a language
     other than the interface's). cb runs once it's ready. */
  function need(l, cb) {
    if (l === 'ru' || l === 'en' || packs[l] || !known(l)) { cb(); return; }
    var s = document.createElement('script');
    s.src = packUrl(l);
    s.onload = s.onerror = function () { cb(); };
    document.head.appendChild(s);
  }

  /* Runs fn with L() answering in language l (strings the pack
     doesn't have, or a pack that isn't loaded, fall back to English). */
  function as(l, fn) {
    var was = cur;
    cur = known(l) ? l : was;
    try { return fn(); } finally { cur = was; }
  }

  /* Language picker. Switching reloads the page: every string is
     computed at render time, so a fresh load is the honest way. */
  var cssDone = false;
  function switcher() {
    if (!cssDone) {
      cssDone = true;
      var st = document.createElement('style');
      st.textContent =
        '.lang-switch{position:relative;display:inline-flex;flex-shrink:0}' +
        '.lang-switch select{appearance:none;-webkit-appearance:none;font:600 12px/1 inherit;font-family:inherit;' +
        'padding:7px 26px 7px 10px;border-radius:8px;border:1px solid var(--b2,rgba(0,0,0,.13));' +
        'background:var(--surface,#fff);color:var(--t1,#111);cursor:pointer}' +
        '[dir=rtl] .lang-switch select{padding:7px 10px 7px 26px}' +
        '.lang-switch svg{position:absolute;inset-inline-end:9px;top:50%;width:9px;height:9px;margin-top:-4.5px;pointer-events:none;' +
        'fill:none;stroke:var(--t2,#666);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}';
      document.head.appendChild(st);
    }
    var box = document.createElement('label');
    box.className = 'lang-switch';
    var sel = document.createElement('select');
    sel.setAttribute('aria-label', window.L('Язык интерфейса', 'Interface language'));
    LANGS.forEach(function (l) {
      var o = document.createElement('option');
      o.value = l;
      o.textContent = NAMES[l];
      o.lang = l;
      if (l === lang) o.selected = true;
      sel.appendChild(o);
    });
    sel.onchange = function () { set(sel.value); };
    box.appendChild(sel);
    box.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5 5 6.5 8 3.5"/></svg>');
    return box;
  }

  /* The same L() for an exported, self-contained page in language l.
     Only the pack entries whose English text occurs in code go along. */
  function inline(l, code) {
    l = known(l) ? l : lang;
    var sub = {};
    var p = packs[l];
    if (p && l !== 'ru' && l !== 'en') {
      code = String(code || '');
      Object.keys(p).forEach(function (en) {
        var forms = [en,
          en.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/'/g, "\\'"),
          en.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/"/g, '\\"')];
        for (var i = 0; i < forms.length; i++) if (code.indexOf(forms[i]) >= 0) { sub[en] = p[en]; break; }
      });
    }
    return 'var STUDIO_LANG=' + JSON.stringify(l) + ';' +
      'var STUDIO_PACK=' + JSON.stringify(sub).replace(/</g, '\\u003c') + ';' +
      'function L(ru,en){if(STUDIO_LANG==="ru")return ru;if(STUDIO_LANG==="en")return en;' +
      'var v=STUDIO_PACK[en];return v==null?en:v;}' +
      (l === 'ar' ? '(' + arFonts + ')();' : '');
  }

  window.STUDIO_I18N = {
    lang: lang, langs: LANGS, names: NAMES, rtl: function (l) { return !!RTL[l || cur]; },
    apply: apply, set: set, need: need, as: as, plural: plural,
    current: function () { return cur; },
    switcher: switcher, inline: inline
  };
})();
