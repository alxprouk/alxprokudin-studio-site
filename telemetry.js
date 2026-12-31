/* AlxProkudin Studio — First-Party Privacy-Safe Telemetry SDK (v1.0, ES5, zero-deps) */
(function (root) {
  'use strict';

  var DEFAULT_ENDPOINT = 'https://api.alxprokudin.com/v1/events';
  var ANON_KEY = 'alx_anon_id_v1';
  var SESS_KEY = 'alx_sess_id_v1';
  var OPTOUT_KEY = 'alx_telemetry_optout';

  var cfg = {
    project: '',
    endpoint: DEFAULT_ENDPOINT,
    version: '',
    host: '',
    getTier: null,
    getLang: null,
    autoWebClicks: false
  };
  var memAnon = '';
  var memSess = '';
  var webBound = false;

  function randId(prefix) {
    var out = prefix + '_';
    try {
      if (root.crypto && root.crypto.getRandomValues) {
        var arr = new Uint8Array(8);
        root.crypto.getRandomValues(arr);
        for (var i = 0; i < arr.length; i++) {
          out += ('0' + arr[i].toString(16)).slice(-2);
        }
        return out;
      }
    } catch (_) {}
    return out + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }

  function getAnonId() {
    if (memAnon) return memAnon;
    try {
      var v = root.localStorage && root.localStorage.getItem(ANON_KEY);
      if (v) { memAnon = v; return v; }
      memAnon = randId('u');
      if (root.localStorage) root.localStorage.setItem(ANON_KEY, memAnon);
      return memAnon;
    } catch (_) {
      memAnon = randId('u');
      return memAnon;
    }
  }

  function getSessionId() {
    if (memSess) return memSess;
    try {
      var v = root.sessionStorage && root.sessionStorage.getItem(SESS_KEY);
      if (v) { memSess = v; return v; }
      memSess = randId('s');
      if (root.sessionStorage) root.sessionStorage.setItem(SESS_KEY, memSess);
      return memSess;
    } catch (_) {
      memSess = randId('s');
      return memSess;
    }
  }

  function isOptOut() {
    try {
      return !!(root.localStorage && root.localStorage.getItem(OPTOUT_KEY) === '1');
    } catch (_) {
      return false;
    }
  }

  function setOptOut(flag) {
    try {
      if (!root.localStorage) return;
      if (flag) root.localStorage.setItem(OPTOUT_KEY, '1');
      else root.localStorage.removeItem(OPTOUT_KEY);
    } catch (_) {}
  }

  function detectLang() {
    try {
      if (typeof cfg.getLang === 'function') {
        var l = cfg.getLang();
        if (l) return String(l);
      }
      var docLang = root.document && root.document.documentElement && root.document.documentElement.lang;
      if (docLang) return String(docLang).slice(0, 8).toLowerCase();
      var navLang = root.navigator && (root.navigator.language || root.navigator.userLanguage);
      if (navLang) return String(navLang).slice(0, 8).toLowerCase();
    } catch (_) {}
    return 'en';
  }

  function detectTier() {
    try {
      if (typeof cfg.getTier === 'function') {
        var t = cfg.getTier();
        if (t) return String(t);
      }
    } catch (_) {}
    return cfg.host === 'web' ? 'web' : 'free';
  }

  function sendPayload(bodyStr) {
    var url = cfg.endpoint || DEFAULT_ENDPOINT;
    try {
      if (root.navigator && typeof root.navigator.sendBeacon === 'function') {
        if (root.navigator.sendBeacon(url, bodyStr)) return;
      }
    } catch (_) {}
    try {
      if (typeof root.fetch === 'function') {
        root.fetch(url, {
          method: 'POST',
          mode: 'cors',
          keepalive: true,
          headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          body: bodyStr
        }).catch(function () {});
      }
    } catch (_) {}
  }

  function track(eventName, target, meta) {
    if (!cfg.project || !eventName || isOptOut()) return;
    try {
      var payload = {
        project: cfg.project,
        event: String(eventName).toLowerCase().slice(0, 40),
        target: target != null ? String(target).slice(0, 80) : '',
        anonId: getAnonId(),
        sessionId: getSessionId(),
        tier: detectTier(),
        lang: detectLang(),
        version: cfg.version || '',
        host: cfg.host || ''
      };
      if (meta && typeof meta === 'object') payload.meta = meta;
      sendPayload(JSON.stringify(payload));
    } catch (_) {}
  }

  function collectPageMeta() {
    var meta = {};
    try {
      if (root.location && root.location.search) {
        var qs = root.location.search.slice(1).split('&');
        var allow = { utm_source: 1, utm_medium: 1, utm_campaign: 1, utm_content: 1 };
        for (var i = 0; i < qs.length; i++) {
          var pair = qs[i].split('=');
          var k = decodeURIComponent(pair[0] || '').toLowerCase();
          if (allow[k] && pair[1]) meta[k] = decodeURIComponent(pair[1]).slice(0, 60);
        }
      }
      if (root.document && root.document.referrer) {
        var m = root.document.referrer.match(/^https?:\/\/([^\/]+)/i);
        if (m && m[1] && (!root.location || m[1].toLowerCase() !== String(root.location.hostname || '').toLowerCase())) {
          meta.ref = m[1].toLowerCase().slice(0, 60);
        }
      }
    } catch (_) {}
    return Object.keys(meta).length ? meta : null;
  }

  function bindAutoWeb() {
    if (webBound || !root.document) return;
    webBound = true;
    var path = '/';
    try { path = (root.location && root.location.pathname) || '/'; } catch (_) {}
    track('pageview', path, collectPageMeta());

    root.document.addEventListener('click', function (ev) {
      try {
        var el = ev.target;
        var steps = 0;
        while (el && el !== root.document && steps < 6) {
          var dt = el.getAttribute && el.getAttribute('data-track');
          if (dt) {
            var evType = el.getAttribute('data-track-event') || 'cta_click';
            track(evType, dt, { page: path });
            return;
          }
          if (el.tagName === 'A' && el.getAttribute) {
            var href = el.getAttribute('href') || '';
            if (/lava\.top/i.test(href)) { track('cta_click', 'lava_checkout', { page: path }); return; }
            if (/t\.me\//i.test(href)) { track('cta_click', 'telegram_link', { page: path }); return; }
            if (/workspace\.google\.com/i.test(href)) { track('cta_click', 'gwm_store', { page: path }); return; }
            if (/chromewebstore\.google\.com/i.test(href)) { track('cta_click', 'cws_store', { page: path }); return; }
            if (/figma\.com\/community/i.test(href)) { track('cta_click', 'figma_store', { page: path }); return; }
            if (/^mailto:/i.test(href)) { track('cta_click', 'mailto_support', { page: path }); return; }
            if (/^tel:/i.test(href)) { track('cta_click', 'phone_call', { page: path }); return; }
          }
          el = el.parentNode;
          steps++;
        }
      } catch (_) {}
    }, true);
  }

  function init(opts) {
    if (!opts || typeof opts !== 'object') return;
    if (opts.project) cfg.project = String(opts.project);
    if (opts.endpoint) cfg.endpoint = String(opts.endpoint);
    if (opts.version != null) cfg.version = String(opts.version);
    if (opts.host != null) cfg.host = String(opts.host);
    if (typeof opts.getTier === 'function') cfg.getTier = opts.getTier;
    if (typeof opts.getLang === 'function') cfg.getLang = opts.getLang;
    if (opts.autoWebClicks) {
      cfg.autoWebClicks = true;
      bindAutoWeb();
    }
  }

  root.AlxTelemetry = {
    init: init,
    track: track,
    isOptOut: isOptOut,
    setOptOut: setOptOut
  };
})(typeof window !== 'undefined' ? window : this);
