/* =====================================================================
   AlxProkudin Studio — Material Design 3 Hero Carousel & Lightbox
   Zero dependencies · Scroll-snap + Peeking card + Filter Chips + EN/RU
   ===================================================================== */
(function () {
  var ICON_PREV = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 18l-6-6 6-6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_NEXT = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_FULL = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_CLOSE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function getLang() {
    return document.documentElement.lang === 'ru' ? 'ru' : 'en';
  }

  /* -------------------- Shared M3 Lightbox Dialog -------------------- */
  var lightbox = null;
  var lbState = { slides: [], index: 0, opener: null };

  function ensureLightbox() {
    if (lightbox) return lightbox;
    var el = document.createElement('div');
    el.className = 'm3-lightbox';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
      '<div class="m3-lightbox-backdrop" data-lb-close></div>' +
      '<div class="m3-lightbox-dialog">' +
        '<div class="m3-lightbox-top">' +
          '<div class="m3-lightbox-meta">' +
            '<span class="m3-carousel-counter" data-lb-counter>1 / 1</span>' +
            '<span class="m3-lightbox-caption" data-lb-caption></span>' +
          '</div>' +
          '<div class="m3-lightbox-tools">' +
            '<button type="button" class="m3-icon-btn" data-lb-prev aria-label="Previous">' + ICON_PREV + '</button>' +
            '<button type="button" class="m3-icon-btn" data-lb-next aria-label="Next">' + ICON_NEXT + '</button>' +
            '<button type="button" class="m3-icon-btn m3-icon-btn-close" data-lb-close aria-label="Close">' + ICON_CLOSE + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="m3-lightbox-stage">' +
          '<img class="m3-lightbox-img" data-lb-img alt="">' +
        '</div>' +
        '<div class="m3-lightbox-dots" data-lb-dots></div>' +
      '</div>';

    el.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-lb-close]')) closeLightbox();
      else if (ev.target.closest('[data-lb-prev]')) stepLightbox(-1);
      else if (ev.target.closest('[data-lb-next]')) stepLightbox(1);
    });

    // Touch swipe inside lightbox stage
    var touchX = null;
    el.addEventListener('touchstart', function (ev) {
      if (ev.touches && ev.touches.length === 1) touchX = ev.touches[0].clientX;
    }, { passive: true });
    el.addEventListener('touchend', function (ev) {
      if (touchX === null || !ev.changedTouches || !ev.changedTouches.length) return;
      var dx = ev.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 48) stepLightbox(dx < 0 ? 1 : -1);
    }, { passive: true });

    document.addEventListener('keydown', function (ev) {
      if (!lightbox || !lightbox.classList.contains('open')) return;
      if (ev.key === 'Escape') { ev.preventDefault(); closeLightbox(); }
      else if (ev.key === 'ArrowLeft') { ev.preventDefault(); stepLightbox(-1); }
      else if (ev.key === 'ArrowRight') { ev.preventDefault(); stepLightbox(1); }
    });

    document.body.appendChild(el);
    lightbox = el;
    return el;
  }

  function renderLightbox() {
    if (!lightbox || !lbState.slides.length) return;
    var slide = lbState.slides[lbState.index];
    var lang = getLang();
    var img = lightbox.querySelector('[data-lb-img]');
    var counter = lightbox.querySelector('[data-lb-counter]');
    var caption = lightbox.querySelector('[data-lb-caption]');
    var dots = lightbox.querySelector('[data-lb-dots]');
    var prevBtn = lightbox.querySelector('[data-lb-prev]');
    var nextBtn = lightbox.querySelector('[data-lb-next]');

    img.src = slide.src;
    img.alt = slide.alt || '';
    counter.textContent = (lbState.index + 1) + ' / ' + lbState.slides.length;
    caption.textContent = (lang === 'ru' ? (slide.ru || slide.en) : (slide.en || slide.ru)) || '';

    var multi = lbState.slides.length > 1;
    prevBtn.disabled = !multi;
    nextBtn.disabled = !multi;

    dots.innerHTML = '';
    if (multi) {
      for (var i = 0; i < lbState.slides.length; i++) {
        (function (idx) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'm3-carousel-dot' + (idx === lbState.index ? ' active' : '');
          b.setAttribute('aria-label', 'Slide ' + (idx + 1));
          b.addEventListener('click', function () {
            lbState.index = idx;
            renderLightbox();
          });
          dots.appendChild(b);
        })(i);
      }
    }
  }

  function openLightbox(slides, index, opener) {
    if (!slides || !slides.length) return;
    ensureLightbox();
    lbState.slides = slides;
    lbState.index = Math.max(0, Math.min(index || 0, slides.length - 1));
    lbState.opener = opener || document.activeElement;
    renderLightbox();
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    var closeBtn = lightbox.querySelector('[data-lb-close].m3-icon-btn');
    if (closeBtn) closeBtn.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lbState.opener && typeof lbState.opener.focus === 'function') {
      try { lbState.opener.focus(); } catch (e) {}
    }
  }

  function stepLightbox(delta) {
    if (!lbState.slides.length) return;
    lbState.index = (lbState.index + delta + lbState.slides.length) % lbState.slides.length;
    renderLightbox();
  }

  /* -------------------- M3 Carousel Instance -------------------- */
  var instances = [];

  function initCarousel(root) {
    if (root._m3Init) return;
    root._m3Init = true;

    var track = root.querySelector('.m3-carousel-track');
    var slides = Array.prototype.slice.call(root.querySelectorAll('.m3-carousel-slide'));
    if (!track || !slides.length) return;

    var slideData = slides.map(function (el) {
      var img = el.querySelector('img');
      return {
        src: img ? img.getAttribute('src') : '',
        alt: img ? img.getAttribute('alt') : '',
        en: el.getAttribute('data-caption-en') || '',
        ru: el.getAttribute('data-caption-ru') || ''
      };
    });

    // Inject expand badge inside each slide for obvious fullscreen affordance
    slides.forEach(function (slideEl, idx) {
      if (!slideEl.querySelector('.m3-slide-zoom')) {
        var badge = document.createElement('span');
        badge.className = 'm3-slide-zoom';
        badge.setAttribute('aria-hidden', 'true');
        badge.innerHTML = ICON_FULL;
        slideEl.appendChild(badge);
      }
      slideEl.setAttribute('tabindex', '0');
      slideEl.addEventListener('click', function () {
        if (idx === currentIndex) {
          openLightbox(slideData, idx, slideEl);
        } else {
          goTo(idx);
        }
      });
      slideEl.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          if (idx === currentIndex) openLightbox(slideData, idx, slideEl);
          else goTo(idx);
        }
      });
    });

    // Build M3 bottom control bar
    var bar = document.createElement('div');
    bar.className = 'm3-carousel-bar';
    bar.innerHTML =
      '<div class="m3-carousel-info">' +
        '<span class="m3-carousel-counter">1 / ' + slides.length + '</span>' +
        '<span class="m3-carousel-caption"></span>' +
      '</div>' +
      '<div class="m3-carousel-controls">' +
        '<div class="m3-carousel-dots" role="tablist"></div>' +
        '<div class="m3-carousel-btns">' +
          '<button type="button" class="m3-icon-btn" data-act="prev" aria-label="Previous slide">' + ICON_PREV + '</button>' +
          '<button type="button" class="m3-icon-btn" data-act="next" aria-label="Next slide">' + ICON_NEXT + '</button>' +
          '<button type="button" class="m3-icon-btn" data-act="full" aria-label="Fullscreen">' + ICON_FULL + '</button>' +
        '</div>' +
      '</div>';

    var shell = root.querySelector('.m3-carousel-shell') || root;
    shell.appendChild(bar);

    var counterEl = bar.querySelector('.m3-carousel-counter');
    var captionEl = bar.querySelector('.m3-carousel-caption');
    var dotsEl = bar.querySelector('.m3-carousel-dots');
    var prevBtn = bar.querySelector('[data-act="prev"]');
    var nextBtn = bar.querySelector('[data-act="next"]');
    var fullBtn = bar.querySelector('[data-act="full"]');

    var dotBtns = slides.map(function (_, idx) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'm3-carousel-dot';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-label', 'Slide ' + (idx + 1));
      b.addEventListener('click', function () { goTo(idx); });
      dotsEl.appendChild(b);
      return b;
    });

    var currentIndex = 0;
    var rafId = null;

    function updateUi(idx) {
      currentIndex = Math.max(0, Math.min(idx, slides.length - 1));
      var lang = getLang();
      counterEl.textContent = (currentIndex + 1) + ' / ' + slides.length;
      var item = slideData[currentIndex];
      captionEl.textContent = (lang === 'ru' ? (item.ru || item.en) : (item.en || item.ru)) || '';

      for (var i = 0; i < slides.length; i++) {
        var active = i === currentIndex;
        slides[i].setAttribute('data-active', active ? 'true' : 'false');
        dotBtns[i].classList.toggle('active', active);
        dotBtns[i].setAttribute('aria-selected', active ? 'true' : 'false');
      }
      prevBtn.disabled = currentIndex === 0;
      nextBtn.disabled = currentIndex === slides.length - 1;
    }

    function goTo(idx) {
      var targetIdx = Math.max(0, Math.min(idx, slides.length - 1));
      var slide = slides[targetIdx];
      var left = slide.offsetLeft - track.offsetLeft;
      // On last slide, align right edge nicely so previous slide peeks on the left
      if (targetIdx === slides.length - 1 && slides.length > 1) {
        left = track.scrollWidth - track.clientWidth;
      }
      track.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
      updateUi(targetIdx);
    }

    function syncFromScroll() {
      rafId = null;
      if (!track.clientWidth) return;
      // Check if scrolled near very end
      if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 16) {
        updateUi(slides.length - 1);
        return;
      }
      var bestIdx = 0;
      var bestDist = Infinity;
      var trackLeft = track.scrollLeft;
      for (var i = 0; i < slides.length; i++) {
        var slLeft = slides[i].offsetLeft - track.offsetLeft;
        var dist = Math.abs(slLeft - trackLeft);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      if (bestIdx !== currentIndex) updateUi(bestIdx);
    }

    track.addEventListener('scroll', function () {
      if (!rafId) rafId = window.requestAnimationFrame(syncFromScroll);
    }, { passive: true });

    prevBtn.addEventListener('click', function () { goTo(currentIndex - 1); });
    nextBtn.addEventListener('click', function () { goTo(currentIndex + 1); });
    fullBtn.addEventListener('click', function () { openLightbox(slideData, currentIndex, fullBtn); });

    updateUi(0);

    var api = {
      root: root,
      slides: slideData,
      refreshLang: function () { updateUi(currentIndex); },
      reset: function () { track.scrollTo({ left: 0, behavior: 'auto' }); updateUi(0); },
      openLightboxAt: function (idx, opener) { openLightbox(slideData, idx || 0, opener); }
    };
    root._m3Carousel = api;
    instances.push(api);
  }

  /* -------------------- Studio Home Showcase Tabs + Card Triggers -------------------- */
  function initShowcaseTabs() {
    var showcase = document.querySelector('[data-studio-showcase]');
    if (!showcase) return;
    var chips = Array.prototype.slice.call(showcase.querySelectorAll('[data-showcase-chip]'));
    var panels = Array.prototype.slice.call(showcase.querySelectorAll('[data-showcase-panel]'));
    var ctaLink = showcase.querySelector('[data-showcase-link]');

    function selectProduct(slug) {
      chips.forEach(function (c) {
        var on = c.getAttribute('data-showcase-chip') === slug;
        c.classList.toggle('active', on);
        c.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      panels.forEach(function (p) {
        var on = p.getAttribute('data-showcase-panel') === slug;
        p.hidden = !on;
        if (on) {
          if (p._m3Carousel) p._m3Carousel.reset();
          if (ctaLink) {
            var href = p.getAttribute('data-product-href');
            if (href) ctaLink.setAttribute('href', href);
          }
        }
      });
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        selectProduct(chip.getAttribute('data-showcase-chip'));
      });
    });

    // Card preview thumbnails on home page open the matching product's Lightbox directly!
    var triggers = document.querySelectorAll('[data-open-gallery]');
    for (var i = 0; i < triggers.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function (ev) {
          ev.preventDefault();
          var slug = btn.getAttribute('data-open-gallery');
          var panel = showcase.querySelector('[data-showcase-panel="' + slug + '"]');
          if (panel && panel._m3Carousel) {
            panel._m3Carousel.openLightboxAt(0, btn);
          }
        });
      })(triggers[i]);
    }
  }

  function boot() {
    var nodes = document.querySelectorAll('.m3-carousel');
    for (var i = 0; i < nodes.length; i++) initCarousel(nodes[i]);
    initShowcaseTabs();
  }

  window.addEventListener('studio-lang-change', function () {
    for (var i = 0; i < instances.length; i++) instances[i].refreshLang();
    if (lightbox && lightbox.classList.contains('open')) renderLightbox();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
