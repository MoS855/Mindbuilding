/* Mindbuilding glue for Syllogimous. Runs before the app boots and never
   changes how Syllogimous works:
   - opens the app at its start screen,
   - gives it the Ascent theme the first time (through its own theme system,
     so it can still be changed in Appearance),
   - tells Mindbuilding when you are answering questions, and your tier. */
(function () {
  'use strict';

  // 1. Open at the app's own start: the page is loaded as .../index.html?v=…,
  //    which is not one of its screens.
  var dir = location.pathname.replace(/[^/]*$/, '');
  if (location.pathname !== dir) history.replaceState(null, '', dir + location.hash);

  // 2. The Ascent theme, unless a theme was already chosen.
  try {
    if (!localStorage.getItem('syllogimous-theme')) {
      localStorage.setItem('syllogimous-theme', JSON.stringify({
        bg: '#0E1116', bg2: '#161B22', panel: '#161B22',
        accent: '#E8A33D', accent2: '#F3BD66',
        text: '#E9ECF1', textDim: '#9AA4B2',
        ok: '#E8A33D', okInk: '#14100A', bad: '#9B4A44', badInk: '#F7E9E7',
        answerShape: 'none', answerFill: 100, dimStrength: 100,
        radius: 14, gap: 12, borderWidth: 1, panelAlpha: 0.94, blur: 0, glow: 0,
        fontSize: 15,
        font: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif',
        wallpaper: 'radial-gradient(900px 520px at 50% -12%, #1A202A 0%, transparent 62%)'
      }));
      localStorage.removeItem('syllogimous-theme-vars');
    }
  } catch (e) { /* storage unavailable */ }

  if (!window.MB) return;

  // 3. Time: the clock runs while a question screen is open and you have
  //    touched or typed in the last few minutes; menus and settings pause it.
  var IDLE_MS = 3 * 60 * 1000;
  var QUESTION_SCREENS = /\/(Game|Calibration)$/;
  var lastInput = Date.now();
  var running = false;
  var started = false;

  function onQuestionScreen() {
    return QUESTION_SCREENS.test(decodeURIComponent(location.pathname));
  }

  // The tier the app itself shows in its menu (name, or failing that the
  // score: tiers are 100 points wide). Nothing is reported when the app hides
  // its tier (progression turned off).
  var TIERS = ['Peasant', 'Turnip Farmer', 'Hedge Wizard', 'Apprentice', 'Squire', 'Adept', 'Scholar', 'Expert',
    'Genius', 'Visionary', 'Oracle', 'Sage', 'Philosopher', 'Mystic', 'Transcendent', 'Ascendant', 'Paragon', 'Archon',
    'Empyrean', 'Demiurge', 'Aeon', 'Eidolon', 'Numen', 'Ineffable', 'Absolute'];
  function tierFromScore() {
    var tierEl = document.querySelector('.nav-status__tier');
    if (tierEl) {
      var sigil = tierEl.querySelector('.tier-sigil');
      var name = tierEl.textContent.replace(sigil ? sigil.textContent : '', '').trim();
      var i = TIERS.indexOf(name);
      if (i >= 0) return i + 1;
    }
    var el = document.querySelector('.nav-status__score');
    var score = el ? parseInt(el.textContent, 10) : NaN;
    if (isNaN(score)) return null;
    return Math.max(1, Math.min(25, Math.floor(score / 100)));
  }

  var lastTier = null;
  function reportTier() {
    var t = tierFromScore();
    if (t != null && t !== lastTier) { lastTier = t; MB.level(t); }
  }

  function update() {
    var should = onQuestionScreen() && Date.now() - lastInput < IDLE_MS && document.visibilityState === 'visible';
    if (should && !running) {
      if (!started) { MB.sitting(); started = true; }
      MB.start(); // first time: a new session; afterwards: resume it
      running = true;
      lastTier = null; reportTier();
    } else if (!should && running) {
      MB.pause();
      running = false;
    }
  }

  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, function () { lastInput = Date.now(); update(); }, { capture: true, passive: true });
  });

  // Screen changes inside the app
  ['pushState', 'replaceState'].forEach(function (name) {
    var orig = history[name];
    history[name] = function () { var r = orig.apply(this, arguments); setTimeout(function () { update(); reportTier(); }, 0); return r; };
  });
  window.addEventListener('popstate', function () { update(); reportTier(); });
  document.addEventListener('visibilitychange', update);

  setInterval(function () { update(); if (running) reportTier(); }, 5000);
})();
