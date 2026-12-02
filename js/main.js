/* SYGNELS'26 — page logic */
(function () {
  'use strict';
/* ---------- PAGE LOADER ---------- 

var pageLoader = document.getElementById('page-loader');

function hidePageLoader() {
  if (!pageLoader) return;

  pageLoader.classList.add('hidden');

  setTimeout(function () {
    pageLoader.remove();
  }, 800);
}

if (document.readyState === 'complete') {
  hidePageLoader();
} else {
  window.addEventListener('load', hidePageLoader, { once: true });
} */
/* ---------- PAGE LOADER ---------- */

var pageLoader = document.getElementById('page-loader');
var startTime = Date.now();
var minDuration = 3000;

function hidePageLoader() {
  if (!pageLoader) return;

  var elapsed = Date.now() - startTime;
  var remaining = Math.max(0, minDuration - elapsed);

  setTimeout(function () {
    pageLoader.classList.add('hidden');

    setTimeout(function () {
      pageLoader.remove();
    }, 800);
  }, remaining);
}

if (document.readyState === 'complete') {
  hidePageLoader();
} else {
  window.addEventListener('load', hidePageLoader, { once: true });
}

/* Safety fallback: never keep loader forever */
setTimeout(hidePageLoader, 12000);

/* Safety fallback: never keep loader forever */

setTimeout(hidePageLoader, 12000);
  /* =====================================================================
     EDIT HERE — the only place that holds event-specific details.
     Nothing below is invented: empty values render as clear placeholders.
     ===================================================================== */
  var CONFIG = {
    eventDate: '2027-01-15T09:00:00+05:30',            // e.g. '2026-03-20T09:00:00+05:30'  (ISO 8601). null = "to be announced"
    eventDateLabel: '15 MAR 2027',         // optional display text, e.g. '20 MAR 2026'
    venue: 'ACGCET',            // verified from the project
    venueMapUrl: '',            // optional Google Maps link
    registerUrl: '',            // registration form URL. Empty = Register scrolls to Contact
    contacts: [                 // { role, name, phone, email }
      { role: 'STAFF COORDINATOR', name: '', phone: '', email: '' },
      { role: 'STUDENT COORDINATOR', name: '', phone: '', email: '' }
    ],
    social: { instagram: '', linkedin: '', youtube: '', whatsapp: '', email: '' }
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---------- registration links ---------- */
  var hasReg = /^https?:\/\//i.test(CONFIG.registerUrl);
  $$('[data-register]').forEach(function (a) {
    if (hasReg) { a.href = CONFIG.registerUrl; a.target = '_blank'; a.rel = 'noopener'; }
  });
  if (hasReg) { var rn = $('#reg-note'); if (rn) rn.hidden = true; }

  /* ---------- venue / date ---------- */
  $('#hero-venue').textContent = CONFIG.venue || 'TO BE ANNOUNCED';
  $('#loc-text').textContent = CONFIG.venue || 'To be announced';
  if (/^https?:\/\//i.test(CONFIG.venueMapUrl)) { var ml = $('#loc-link'); ml.href = CONFIG.venueMapUrl; ml.hidden = false; }

  /* ---------- nav: mobile menu, active link ---------- */
  var burger = $('#burger'), links = $('#navlinks');
  function setMenu(open) {
    links.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  burger.addEventListener('click', function () { setMenu(!links.classList.contains('open')); });
  $$('a', links).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setMenu(false); burger.focus(); } });
  window.addEventListener('resize', function () { if (window.innerWidth > 820) setMenu(false); }, { passive: true });
  document.addEventListener('click', function (e) { if (links.classList.contains('open') && !links.contains(e.target) && !burger.contains(e.target)) setMenu(false); });

  var navMap = {};

$$('.nav-link').forEach(function (a) {
  var href = a.getAttribute('href');

  if (href && href.charAt(0) === '#') {
    navMap[href.slice(1)] = a;
  }
});
  
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && navMap[e.target.id]) {
          $$('.nav-link').forEach(function (a) { a.classList.remove('on'); });
          navMap[e.target.id].classList.add('on');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['home', 'about', 'events', 'contact'].forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });

    var rv = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } });
    }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
    $$('[data-rv]').forEach(function (n, i) { n.style.transitionDelay = (i % 3) * 70 + 'ms'; rv.observe(n); });
  } else {
    $$('[data-rv]').forEach(function (n) { n.classList.add('in'); });
  }

  /* ---------- countdown ---------- */
  (function () {
    var panel = $('.cd-panel'), note = $('#cd-note');
    var cells = { d: $('#cd-d'), h: $('#cd-h2'), m: $('#cd-m'), s: $('#cd-s') };
    var target = CONFIG.eventDate ? new Date(CONFIG.eventDate).getTime() : NaN;
    function pad(n, l) { n = String(n); while (n.length < l) n = '0' + n; return n; }
    function setAll(v) { cells.d.textContent = cells.h.textContent = cells.m.textContent = cells.s.textContent = v; }
    if (isNaN(target)) { panel.classList.add('off'); setAll('--'); return; }
    var label = CONFIG.eventDateLabel || new Date(target).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
    $('#hero-date').textContent = label;
    var timer;
    function tick() {
      var diff = target - Date.now();
      if (diff <= 0) {
        panel.classList.add('off'); setAll('00');
        note.textContent = 'SYGNELS\'26 is live or has concluded.';
        clearInterval(timer); return;
      }
      var s = Math.floor(diff / 1000);
      cells.d.textContent = pad(Math.floor(s / 86400), 2);
      cells.h.textContent = pad(Math.floor(s % 86400 / 3600), 2);
      cells.m.textContent = pad(Math.floor(s % 3600 / 60), 2);
      cells.s.textContent = pad(s % 60, 2);
    }
    note.textContent = 'Counting down to ' + label + '.';
    tick(); timer = setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
  })();

  /* ---------- ANIMATED STAT COUNTERS ---------- */

(function () {
  var counters = $$('.stat-number');

  if (!counters.length) return;

  function animateCounter(counter) {
    if (counter.dataset.started) return;
    counter.dataset.started = 'true';

    var target = Number(counter.dataset.count);
    var suffix = counter.dataset.suffix || '';
    var start = performance.now();
    var duration = 1400;

    function update(now) {
      var progress = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      var value = Math.floor(target * eased);

      counter.textContent = value.toLocaleString() +
        (progress === 1 ? suffix : '');

      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }

    requestAnimationFrame(update);
  }

  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: .4 });

    counters.forEach(function (counter) {
      observer.observe(counter);
    });
  } else {
    counters.forEach(animateCounter);
  }
})();
  /* ---------- contacts & social ---------- */
  (function () {
    var host = $('#people'), any = false;
    CONFIG.contacts.forEach(function (c) {
      var card = el('div', { 'class': 'person' });
      card.appendChild(el('span', { 'class': 'role' }, c.role));
      card.appendChild(el('h4', {}, c.name || 'Name to be added'));
      var phone = (c.phone || '').replace(/[^\d+]/g, '');
      if (phone) { card.appendChild(el('a', { href: 'tel:' + phone, 'data-k': 'TEL' }, c.phone)); any = true; }
      if (c.email) { card.appendChild(el('a', { href: 'mailto:' + c.email, 'data-k': 'MAIL' }, c.email)); any = true; }
      if (!phone && !c.email) card.appendChild(el('span', { 'class': 'na' }, 'Phone / email to be added'));
      host.appendChild(card);
    });
    var S = CONFIG.social, names = { instagram: 'Instagram', linkedin: 'LinkedIn', youtube: 'YouTube', whatsapp: 'WhatsApp', email: 'Email' };
    [$('#social'), $('#social-foot')].forEach(function (box) {
      var n = 0;
      Object.keys(names).forEach(function (k) {
        if (!S[k]) return;
        var href = k === 'email' ? 'mailto:' + S[k] : S[k];
        if (k !== 'email' && !/^https?:\/\//i.test(href)) return;
        var a = el('a', { href: href }, names[k]);
        if (k !== 'email') { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        box.appendChild(a); n++;
      });
      if (!n && box.id === 'social') box.appendChild(el('span', {}, 'Social links to be added'));
    });
  })();

  
/* ---------- RETRO PHOTO ARCHIVE ---------- */

(function () {
  var track = $('#archive-track');
  var prev = $('#archive-prev');
  var next = $('#archive-next');
  var count = $('#archive-count');

  if (!track || !prev || !next || !count) return;

  var slides = $$('.archive-slide', track);

  function updateArchive() {
    var center = track.scrollLeft + track.clientWidth / 2;
    var active = 0;
    var smallest = Infinity;

    slides.forEach(function (slide, i) {
      var slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
      var distance = Math.abs(center - slideCenter);

      if (distance < smallest) {
        smallest = distance;
        active = i;
      }
    });

    count.textContent =
      String(active + 1).padStart(2, '0') +
      ' / ' +
      String(slides.length).padStart(2, '0');

    prev.disabled = active === 0;
    next.disabled = active === slides.length - 1;
  }

  function goToSlide(direction) {
    var center = track.scrollLeft + track.clientWidth / 2;
    var active = 0;
    var smallest = Infinity;

    slides.forEach(function (slide, i) {
      var slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
      var distance = Math.abs(center - slideCenter);

      if (distance < smallest) {
        smallest = distance;
        active = i;
      }
    });

    var target = Math.max(
      0,
      Math.min(slides.length - 1, active + direction)
    );

    track.scrollTo({
      left: slides[target].offsetLeft -
        (track.clientWidth - slides[target].offsetWidth) / 2,
      behavior: 'smooth'
    });
  }

  prev.addEventListener('click', function () {
    goToSlide(-1);
  });

  next.addEventListener('click', function () {
    goToSlide(1);
  });

  track.addEventListener('scroll', updateArchive, {
    passive: true
  });

  window.addEventListener('resize', updateArchive);

  updateArchive();
})();

  /* ---------- hero: 3D scene with graceful fallback ---------- */
  (function () {
    var stage3d = $('#stage3d'), fb = $('#scope2d'), load = $('#stage-load'), status = $('#stage-status');
    var coarse = window.matchMedia('(pointer: coarse)').matches;
    var mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
    var tier = (mem <= 2 || cores <= 2) ? 'fallback' : (coarse || window.innerWidth < 820 || mem <= 4) ? 'low' : 'high';
    if (/[?&]tier=(high|low|fallback)/.test(location.search)) tier = RegExp.$1; // for testing

    var fbRaf = 0, fbCtx = null;
    function showFallback(msg) {
      stage3d.hidden = true; fb.hidden = false; load.classList.add('done');
      status.textContent = msg || 'SIGNAL LOCKED';
      var cv = $('#scope2d-cv'); fbCtx = cv.getContext('2d');
      var draw = function (ts) {
        window.SygnelsScene.drawScope(fbCtx, 640, 512, reduced ? 2.4 : ts / 1000);
        if (!reduced) fbRaf = requestAnimationFrame(draw);
      };
      draw(0);
      if (!reduced && 'IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
          cancelAnimationFrame(fbRaf);
          if (es[0].isIntersecting) fbRaf = requestAnimationFrame(draw);
        }).observe(cv);
      }
    }

    if (tier === 'fallback' || !window.THREE || !window.SygnelsScene) { showFallback('2D MODE'); return; }
    var canvasTest = document.createElement('canvas');
    var gl = null;
    try { gl = canvasTest.getContext('webgl2') || canvasTest.getContext('webgl'); } catch (e) {}
    if (!gl) { showFallback('2D MODE'); return; }

    // defer scene creation until the page has painted, so text is never delayed
    var go = function () {
       var res;

try {
  res = window.SygnelsScene.init(stage3d, {
    tier: tier,
    reduced: reduced,

    onSignalChange: function (signal) {
      var message = $('#crt-message');
      var text = $('#crt-message-text');

      if (!message || !text) return;

      text.textContent = signal;

      if (signal === 'SYNC LOST') {
        message.classList.add('unlocked');
        text.textContent = 'FREQUENCY FOUND // REGISTER NOW';
      }
    },

    onLost: function () {
      stage3d.hidden = true;
      showFallback('2D MODE');
    }
  });}
      catch (e) { console.error('Scene error:', e); res = { ok: false }; }
      if (!res || !res.ok) showFallback('2D MODE'); else load.classList.add('done');
    };
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 600 }); else setTimeout(go, 60);
  })();
  /* ---------- GAME PLACEHOLDER ---------- */

(function () {
  var play = $('#mission-play');
  var result = $('#mission-result');

  if (!play || !result) return;

  play.addEventListener('click', function () {
    result.textContent = 'GAME UNDER DEVELOPMENT // COMING SOON';

    play.textContent = 'MISSION LOCKED';
    play.disabled = true;
  });
})();
})();