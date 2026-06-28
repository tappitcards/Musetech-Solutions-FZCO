/* ============================================================
   MUSETECH — motion engine
   parallax · scroll reveals · counters · nav · marquee · magnetic
   ============================================================ */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- animation-capability probe ----------
     This preview environment can PAUSE css @keyframe animations while
     still advancing document.timeline + running rAF/timers. Detect real
     animation playback by listening for animationstart on a probe element;
     if it never fires, drop html.anim so base (visible) styles apply and
     no reveal content is left stuck at its hidden start frame. */
  (function () {
    var probe = document.createElement('div');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;animation:omAnimProbe 60ms linear;';
    var ok = false;
    function pass() { ok = true; cleanup(); }
    function cleanup() { if (probe && probe.parentNode) probe.parentNode.removeChild(probe); }
    probe.addEventListener('animationstart', pass);
    probe.addEventListener('animationend', pass);
    (document.body || document.documentElement).appendChild(probe);
    setTimeout(function () { if (!ok) document.documentElement.classList.remove('anim'); cleanup(); }, 260);
  })();

  /* ---------- hero: cross-fading slideshow + theme cycling ---------- */
  (function () {
    var heroBg = document.getElementById('heroBg');
    var slideA = document.getElementById('slideA');
    var slideB = document.getElementById('slideB');
    var show = document.getElementById('heroSlideshow');
    if (!heroBg || !slideA || !slideB) return;

    var sets = {
      coral:    ['assets/creativemuse-1.webp', 'assets/creativemuse-2.webp'],
      amethyst: ['assets/auralis-1.webp', 'assets/auralis-2.webp', 'assets/auralis-3.webp', 'assets/auralis-4.webp'],
      azure:    ['assets/tappit-2.webp', 'assets/tappit-1.webp']
    };
    var posMap = {
      'assets/tappit-1.webp': 'center 40%',
      'assets/auralis-4.webp': 'center 30%'
    };
    // preload
    Object.keys(sets).forEach(function (k) {
      sets[k].forEach(function (u) { var i = new Image(); i.src = u; });
    });

    var order = ['amethyst', 'azure', 'coral'];
    var oi = 0;             // index into order
    var ii = 0;             // image index within current theme
    var usingA = true;
    var locked = null;      // hovered theme
    var timer = null;

    function curTheme() { return locked || order[oi]; }

    function paint(theme, url, instant) {
      var layer = usingA ? slideB : slideA;
      var other = usingA ? slideA : slideB;
      layer.style.backgroundImage = 'url("' + url + '")';
      layer.style.backgroundPosition = posMap[url] || 'center';
      if (show) { show.style.backgroundImage = 'url("' + url + '")'; show.style.backgroundPosition = posMap[url] || 'center'; }
      if (instant) { layer.style.transition = 'none'; void layer.offsetWidth; }
      layer.classList.add('show');
      other.classList.remove('show');
      if (instant) { void layer.offsetWidth; layer.style.transition = ''; }
      usingA = !usingA;
      heroBg.setAttribute('data-active', theme);
    }

    function advance() {
      var t = curTheme();
      var pool = sets[t];
      ii = (ii + 1) % pool.length;
      // when not locked, move to next theme after finishing a couple images
      if (!locked && ii === 0) { oi = (oi + 1) % order.length; t = order[oi]; pool = sets[t]; }
      paint(t, pool[ii]);
    }

    function start() {
      if (timer) return;
      timer = setInterval(function () {
        if (document.hidden) return;
        advance();
      }, 3600);
    }

    // hover / focus picks → lock to that brand, restart its slideshow
    document.querySelectorAll('.hero-pick .pick').forEach(function (p) {
      var t = p.getAttribute('data-theme');
      function on() { locked = t; ii = 0; paint(t, sets[t][0]); }
      function off() { locked = null; }
      p.addEventListener('pointerenter', on);
      p.addEventListener('focus', on);
      p.addEventListener('pointerleave', off);
      p.addEventListener('blur', off);
    });

    // first paint (instant so something is always visible)
    paint('amethyst', sets.amethyst[0], true);
    ii = 0; oi = 0;
    if (!reduced) start();
  })();

  /* ---------- pinned brand storytelling (scroll-driven) ---------- */
  (function () {
    var track = document.getElementById('bsTrack');
    if (!track) return;
    var panels = Array.prototype.slice.call(track.querySelectorAll('.bs-panel'));
    var n = panels.length;
    var railFill = document.getElementById('bsRailFill');
    var numEl = document.getElementById('bsNum');
    var horiz = window.matchMedia('(max-width: 900px)');

    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    function render() {
      var rect = track.getBoundingClientRect();
      var total = track.offsetHeight - window.innerHeight;
      var prog = clamp(-rect.top / (total || 1), 0, 1);
      var pos = prog * (n - 1);

      for (var i = 0; i < n; i++) {
        var t = pos - i;                       // 0 when this panel is centered
        var op = clamp(1 - Math.abs(t), 0, 1);
        var p = panels[i];
        p.style.opacity = op;
        p.style.zIndex = op > 0.5 ? 2 : 1;
        var img = p.querySelector('.bs-img');
        if (img) img.style.transform = 'scale(' + (1.16 - op * 0.06).toFixed(3) + ') translateY(' + (t * 4).toFixed(2) + '%)';
        var copy = p.querySelector('.bs-copy');
        if (copy) {
          copy.style.transform = 'translateY(' + (t * 34).toFixed(1) + 'px)';
          copy.style.opacity = clamp(1 - Math.abs(t) * 1.3, 0, 1);
        }
      }
      var active = clamp(Math.round(pos), 0, n - 1);
      if (numEl) numEl.textContent = ('0' + (active + 1)).slice(-2);
      if (railFill) {
        if (horiz.matches) railFill.style.transform = 'scaleX(' + prog + ')';
        else railFill.style.transform = 'scaleY(' + prog + ')';
      }
    }

    window.addEventListener('scroll', render, { passive: true });
    window.addEventListener('resize', render);
    render();
    setTimeout(render, 100);
  })();

  /* ---------- cursor glow ---------- */
  (function () {
    var glow = document.getElementById('cursorGlow');
    if (!glow || reduced || !window.matchMedia('(pointer:fine)').matches) return;
    var gx = window.innerWidth / 2, gy = window.innerHeight / 2, cx = gx, cy = gy, on = false;
    document.addEventListener('pointermove', function (e) {
      gx = e.clientX; gy = e.clientY;
      if (!on) { on = true; glow.classList.add('on'); }
    }, { passive: true });
    document.addEventListener('pointerleave', function () { on = false; glow.classList.remove('on'); });
    (function loop() {
      cx += (gx - cx) * 0.14; cy += (gy - cy) * 0.14;
      glow.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
      requestAnimationFrame(loop);
    })();
  })();

  /* ---------- scroll progress ---------- */
  var progress = document.querySelector('.progress');

  /* ---------- nav show/hide + scrolled ---------- */
  var nav = document.querySelector('.nav');
  var lastY = 0;

  /* ---------- parallax elements ---------- */
  var parallax = Array.prototype.slice.call(document.querySelectorAll('[data-speed]'));
  var vh = window.innerHeight;

  function onResize() { vh = window.innerHeight; }
  window.addEventListener('resize', onResize, { passive: true });

  /* ---------- reveal targets (scroll-position based, robust) ---------- */
  var revealTargets = Array.prototype.slice.call(document.querySelectorAll('.reveal, .lines'));
  var countTargets = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));

  function checkReveals() {
    var trigger = window.innerHeight * 0.90;
    var i;
    for (i = revealTargets.length - 1; i >= 0; i--) {
      var el = revealTargets[i];
      var top = el.getBoundingClientRect().top;
      if (top < trigger) {
        el.classList.add('in');
        revealTargets.splice(i, 1);
      }
    }
    for (i = countTargets.length - 1; i >= 0; i--) {
      var c = countTargets[i];
      if (c.getBoundingClientRect().top < trigger) {
        runCount(c);
        countTargets.splice(i, 1);
      }
    }
  }

  var ticking = false;
  function update() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset;
    var doc = document.documentElement.scrollHeight - window.innerHeight;

    checkReveals();

    // progress
    if (progress) progress.style.transform = 'scaleX(' + (doc > 0 ? y / doc : 0) + ')';

    // nav
    if (nav) {
      if (y > 40) nav.classList.add('scrolled'); else nav.classList.remove('scrolled');
      if (y > lastY && y > 480) nav.classList.add('hidden'); else nav.classList.remove('hidden');
      lastY = y;
    }

    // parallax (translate based on element center vs viewport center)
    if (!reduced) {
      for (var i = 0; i < parallax.length; i++) {
        var el = parallax[i];
        var rect = el.getBoundingClientRect();
        var center = rect.top + rect.height / 2;
        var off = (center - vh / 2);
        var speed = parseFloat(el.getAttribute('data-speed')) || 0;
        var axis = el.getAttribute('data-axis') || 'y';
        var move = -off * speed;
        if (axis === 'x') el.style.transform = 'translate3d(' + move + 'px,0,0)';
        else el.style.transform = 'translate3d(0,' + move + 'px,0)';
      }
    }
  }
  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  update();
  // a few delayed passes to catch late layout/fonts
  setTimeout(checkReveals, 60);
  setTimeout(checkReveals, 300);
  window.addEventListener('load', checkReveals);

  /* ---------- animated counters ---------- */
  function runCount(el) {
    if (reduced) { el.textContent = el.getAttribute('data-count'); return; }
    var target = el.getAttribute('data-count');
    var num = parseFloat(target.replace(/[^0-9.]/g, ''));
    var suffix = target.replace(/[0-9.,]/g, '');
    var dur = 1500, start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(num * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = target;
    }
    requestAnimationFrame(step);
  }

  /* ---------- (hero motion handled by slideshow + cursor glow) ---------- */

  /* ---------- marquee loop ---------- */
  document.querySelectorAll('.marquee .track').forEach(function (track) {
    var clone = track.innerHTML;
    track.innerHTML = clone + clone;
    var x = 0, speed = parseFloat(track.getAttribute('data-mspeed')) || 0.4;
    var half = 0;
    function measure() { half = track.scrollWidth / 2; }
    measure();
    window.addEventListener('resize', measure, { passive: true });
    if (!reduced) (function loop() {
      x -= speed;
      if (-x >= half) x = 0;
      track.style.transform = 'translate3d(' + x + 'px,0,0)';
      requestAnimationFrame(loop);
    })();
  });

  /* ---------- magnetic buttons ---------- */
  if (!reduced && window.matchMedia('(pointer:fine)').matches) {
    document.querySelectorAll('.mag').forEach(function (el) {
      var strength = 0.3;
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var mx = e.clientX - (r.left + r.width / 2);
        var my = e.clientY - (r.top + r.height / 2);
        el.style.transform = 'translate(' + mx * strength + 'px,' + my * strength + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* ---------- smooth anchor scroll ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var t = document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      var top = t.getBoundingClientRect().top + window.scrollY - 10;
      window.scrollTo({ top: top, behavior: reduced ? 'auto' : 'smooth' });
    });
  });

  /* ---------- hero brand-tint overlay (independent of WebGL) ---------- */
  (function () {
    var tint = document.getElementById('heroTint');
    if (!tint) return;
    var colors = {
      coral:    'rgba(201,168,76,0.2)',   // Creative Muse — warm gold
      amethyst: 'rgba(100,180,160,0.2)',  // Auralis — soft teal
      azure:    'rgba(241,191,79,0.18)'   // Tappit — amber gold
    };
    var DEF = 'rgba(0,0,0,0.5)';
    document.querySelectorAll('.hero-pick .pick').forEach(function (p) {
      var t = p.getAttribute('data-theme');
      function on() { tint.style.background = colors[t] || DEF; }
      function off() { tint.style.background = DEF; }
      p.addEventListener('pointerenter', on);
      p.addEventListener('focus', on);
      p.addEventListener('pointerleave', off);
      p.addEventListener('blur', off);
    });
  })();

  /* ---------- pillar-card spotlight (liquid glass) ---------- */
  document.querySelectorAll('.pcard').forEach(function (card) {
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });
  });

  /* ---------- hero hover image reveal (orbs ↔ brand photo) ---------- */
  (function () {
    var heroBg = document.getElementById('heroBg');
    if (!heroBg) return;
    document.querySelectorAll('.hero-pick .pick').forEach(function (p) {
      var t = p.getAttribute('data-theme');
      function on() { heroBg.setAttribute('data-active', t); }
      function off() { heroBg.removeAttribute('data-active'); }
      p.addEventListener('pointerenter', on);
      p.addEventListener('focus', on);
      p.addEventListener('pointerleave', off);
      p.addEventListener('blur', off);
    });
  })();

  /* ---------- brand sections: scroll-triggered entrance (once) ---------- */
  (function () {
    var secs = Array.prototype.slice.call(document.querySelectorAll('.bsec'));
    if (!secs.length) return;
    if (reduced || !('IntersectionObserver' in window)) {
      secs.forEach(function (s) { s.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.15 });
    secs.forEach(function (s) { io.observe(s); });
  })();

  /* ---------- data-scroll buttons (smooth scroll to target) ---------- */
  document.querySelectorAll('[data-scroll]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = document.querySelector(b.getAttribute('data-scroll'));
      if (!t) return;
      var top = t.getBoundingClientRect().top + window.scrollY - 10;
      window.scrollTo({ top: top, behavior: reduced ? 'auto' : 'smooth' });
    });
  });

  /* ---------- mobile: TAP a brand card → wash background (persistent) ----------
     Touch devices don't hover, so tapping latches data-active on the card's
     brand until another card is tapped (tapping the active card clears it). */
  (function () {
    var coarse = window.matchMedia('(hover: none), (pointer: coarse)').matches;
    if (!coarse) return;
    var heroBg = document.getElementById('heroBg');
    if (!heroBg) return;
    var picks = Array.prototype.slice.call(document.querySelectorAll('.hero-pick .pick'));
    picks.forEach(function (p) {
      p.addEventListener('click', function () {
        var t = p.getAttribute('data-theme');
        var cur = heroBg.getAttribute('data-active');
        if (cur === t) { heroBg.removeAttribute('data-active'); p.classList.remove('is-active'); }
        else {
          heroBg.setAttribute('data-active', t);
          picks.forEach(function (q) { q.classList.remove('is-active'); });
          p.classList.add('is-active');
        }
      });
    });
  })();

  /* ---------- year ---------- */
  var yr = document.getElementById('year');
  if (yr) yr.textContent = new Date().getFullYear();
})();
