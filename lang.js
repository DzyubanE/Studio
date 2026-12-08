/* Studio · Copyright (C) 2026 · AGPL v3.0 · https://github.com/DzyubanE/studio/blob/main/LICENSE */
/* ═══ Interface language: English / Russian ═══════════════════════
   Loaded in <head> of every Studio page, before the page's own code.

   Choice order: ?lang=en|ru in the address (remembered, so a link
   can open Studio in the right language) → the language picked
   earlier → the browser's language (Russian for ru-*, otherwise
   English).

   In code a string is written as a pair: L('Сохранено', 'Saved').
   Static markup stays in Russian and is translated once on load by
   STUDIO_I18N.apply(dictionary) — only the page's own markup, never
   user content, which is rendered later.

   Exported pages (hub, chart) carry the same tiny L() inline, with
   the language baked in at the moment of export: STUDIO_I18N.inline(). */
(function () {
  var KEY = 'studio-lang';

  function pick() {
    try {
      var q = (location.search.match(/[?&]lang=(en|ru)\b/) || [])[1];
      if (q) { localStorage.setItem(KEY, q); return q; }
      var s = localStorage.getItem(KEY);
      if (s === 'en' || s === 'ru') return s;
    } catch (e) {}
    var nav = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    return /^ru\b/i.test(nav) ? 'ru' : 'en';
  }

  var lang = pick();
  window.STUDIO_LANG = lang;
  document.documentElement.lang = lang;

  /* L('по-русски', 'in English') */
  window.L = function (ru, en) { return lang === 'en' ? en : ru; };

  var ATTRS = ['title', 'placeholder', 'aria-label', 'data-tip', 'alt'];
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, TEMPLATE: 1 };
  var CYR = /[А-Яа-яЁё]/;

  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }

  /* Translates the static markup under root by a { russian: english }
     dictionary. Text is matched whole, whitespace-insensitive; the
     surrounding spaces of a text node are kept. An element with
     data-en gets its innerHTML from that attribute instead — for
     paragraphs with inline markup inside. */
  function apply(dict, root) {
    if (lang !== 'en') return;
    root = root || document.body;
    var miss = [];
    function tr(s) {
      var k = norm(s);
      if (!k || !CYR.test(k)) return null;
      if (Object.prototype.hasOwnProperty.call(dict, k)) return dict[k];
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
      if (el.hasAttribute('data-en')) { el.innerHTML = el.getAttribute('data-en'); el.removeAttribute('data-en'); return; }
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
    try { localStorage.setItem(KEY, next); } catch (e) {}
    /* drop ?lang= from the address, or it would win over the new choice */
    var u = location.href.replace(/([?&])lang=(en|ru)(&|(?=#)|$)/, '$1').replace(/[?&](?=#|$)/, '');
    if (u !== location.href) location.replace(u); else location.reload();
  }

  /* EN | RU toggle. Switching reloads the page: every string is
     computed at render time, so a fresh load is the honest way. */
  var cssDone = false;
  function switcher() {
    if (!cssDone) {
      cssDone = true;
      var st = document.createElement('style');
      st.textContent =
        '.lang-switch{display:inline-flex;gap:2px;padding:2px;border-radius:8px;border:1px solid var(--b1,rgba(0,0,0,.08));background:var(--bg,transparent);flex-shrink:0}' +
        '.lang-switch button{font:600 11px/1 inherit;font-family:inherit;letter-spacing:.04em;padding:5px 8px;border:0;border-radius:6px;background:transparent;color:var(--t2,#666);cursor:pointer}' +
        '.lang-switch button:hover{color:var(--t1,#111)}' +
        '.lang-switch button.on{background:var(--accent,#3730a3);color:#fff;cursor:default}';
      document.head.appendChild(st);
    }
    var box = document.createElement('div');
    box.className = 'lang-switch';
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', lang === 'en' ? 'Interface language' : 'Язык интерфейса');
    [['en', 'EN', 'English'], ['ru', 'RU', 'Русский']].forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = o[1];
      b.title = o[2];
      b.setAttribute('lang', o[0]);
      if (o[0] === lang) { b.className = 'on'; b.setAttribute('aria-pressed', 'true'); }
      else b.setAttribute('aria-pressed', 'false');
      b.onclick = function () { if (o[0] !== lang) set(o[0]); };
      box.appendChild(b);
    });
    return box;
  }

  /* The same L() for an exported, self-contained page: the language
     is fixed at the moment of export. */
  function inline() {
    return 'var STUDIO_LANG=' + JSON.stringify(lang) + ';' +
      'function L(ru,en){return STUDIO_LANG==="en"?en:ru;}';
  }

  window.STUDIO_I18N = { lang: lang, apply: apply, set: set, switcher: switcher, inline: inline };
})();
