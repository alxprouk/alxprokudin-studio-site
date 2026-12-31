/* Lightweight EN/RU switcher for AlxProkudin Studio (default: EN for global Marketplace) */
(function () {
  var STORAGE_KEY = 'alx_studio_lang';

  function detectInitialLang() {
    var qp = new URLSearchParams(window.location.search).get('lang');
    if (qp === 'en' || qp === 'ru') return qp;
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'ru') return saved;
    } catch (e) {}
    var nav = (navigator.language || 'en').toLowerCase();
    return nav.indexOf('ru') === 0 ? 'ru' : 'en';
  }

  var INIT_DONE = false;

  function applyLang(lang, isManual) {
    var l = lang === 'ru' ? 'ru' : 'en';
    document.documentElement.lang = l;
    try { localStorage.setItem(STORAGE_KEY, l); } catch (e) {}

    var nodes = document.querySelectorAll('[data-lang-block]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      el.style.display = el.getAttribute('data-lang-block') === l ? '' : 'none';
    }

    var inlineNodes = document.querySelectorAll('[data-en][data-ru]');
    for (var j = 0; j < inlineNodes.length; j++) {
      var inEl = inlineNodes[j];
      inEl.textContent = inEl.getAttribute('data-' + l);
    }

    var btns = document.querySelectorAll('.lang-btn');
    for (var k = 0; k < btns.length; k++) {
      btns[k].classList.toggle('active', btns[k].getAttribute('data-set-lang') === l);
    }

    if (isManual && INIT_DONE && window.AlxTelemetry) {
      window.AlxTelemetry.track('lang_switch', l);
    }

    try {
      window.dispatchEvent(new CustomEvent('studio-lang-change', { detail: l }));
    } catch (e) {}
  }

  window.setStudioLang = function (lang) { applyLang(lang, true); };

  function bootTelemetry() {
    var initFn = function () {
      if (window.AlxTelemetry) {
        window.AlxTelemetry.init({
          project: 'alxprokudin-site',
          host: 'web',
          version: '1.0',
          getTier: function () { return 'web'; },
          getLang: function () { return document.documentElement.lang || 'en'; },
          autoWebClicks: true
        });
      }
    };
    if (window.AlxTelemetry) { initFn(); return; }
    var s = document.createElement('script');
    s.src = '/telemetry.js';
    s.async = true;
    s.onload = initFn;
    document.head.appendChild(s);
  }

  document.addEventListener('DOMContentLoaded', function () {
    applyLang(detectInitialLang(), false);
    INIT_DONE = true;
    bootTelemetry();
  });
})();
