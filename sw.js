// Offline support. The app's own files are fetched fresh when online and
// served from this cache when offline. Supabase calls are never cached.
const CACHE = 'mindbuilding-v11';
const SHELL = [
  '404.html',
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/config.js', 'js/supa.js', 'js/store.js', 'js/tracker.js', 'js/trail.js', 'js/registry.js', 'js/util.js', 'js/bridge.js', 'js/insights.js', 'js/charts.js',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-192.png', 'icons/icon-maskable-512.png', 'icons/favicon-32.png',
  'trainers/aposner/index.html',
  'trainers/aposner/mb-skin.css',
  'trainers/cct/index.html',
  'trainers/cct/mb-skin.css',
  'trainers/exec-nback/exec.css',
  'trainers/exec-nback/exec.js',
  'trainers/exec-nback/index.html',
  'trainers/relational-nback/css/appearance.css',
  'trainers/relational-nback/css/base.css',
  'trainers/relational-nback/css/controls.css',
  'trainers/relational-nback/css/deck.css',
  'trainers/relational-nback/css/gizmo.css',
  'trainers/relational-nback/css/hud.css',
  'trainers/relational-nback/css/modal.css',
  'trainers/relational-nback/css/responsive.css',
  'trainers/relational-nback/css/scene.css',
  'trainers/relational-nback/css/settings.css',
  'trainers/relational-nback/index.html',
  'trainers/relational-nback/js/analysis.js',
  'trainers/relational-nback/js/appearance.js',
  'trainers/relational-nback/js/block.js',
  'trainers/relational-nback/js/boot.js',
  'trainers/relational-nback/js/constants.js',
  'trainers/relational-nback/js/deck.js',
  'trainers/relational-nback/js/geometry.js',
  'trainers/relational-nback/js/hud.js',
  'trainers/relational-nback/js/judgments.js',
  'trainers/relational-nback/js/ladder.js',
  'trainers/relational-nback/js/letter-audio.js',
  'trainers/relational-nback/js/model.js',
  'trainers/relational-nback/js/persistence.js',
  'trainers/relational-nback/js/settings-tidy.js',
  'trainers/relational-nback/js/settings-ui.js',
  'trainers/relational-nback/js/state.js',
  'trainers/relational-nback/js/trials.js',
  'trainers/relational-nback/js/wiring.js',
  'trainers/relational-nback/mb-skin.css',
  'trainers/semantic-ltmr/index.html',
  'trainers/semantic-ltmr/ltmr.css',
  'trainers/syllogimous/3rdpartylicenses.txt',
  'trainers/syllogimous/434.996a5bb8d2cec0cd.js',
  'trainers/syllogimous/android-chrome-192x192.png',
  'trainers/syllogimous/android-chrome-512x512.png',
  'trainers/syllogimous/apple-touch-icon.png',
  'trainers/syllogimous/assets/favicon.svg',
  'trainers/syllogimous/bootstrap-icons.70a9dee9e5ab72aa.woff',
  'trainers/syllogimous/bootstrap-icons.bfa90bda92a84a6a.woff2',
  'trainers/syllogimous/favicon-16x16.png',
  'trainers/syllogimous/favicon-32x32.png',
  'trainers/syllogimous/favicon.ico',
  'trainers/syllogimous/index.html',
  'trainers/syllogimous/main.da10d32713711c54.js',
  'trainers/syllogimous/mb-skin.css',
  'trainers/syllogimous/mb-syl.js',
  'trainers/syllogimous/polyfills.c891cb492ff3f4a9.js',
  'trainers/syllogimous/runtime.6f67abfc49a948ea.js',
  'trainers/syllogimous/scripts.024f6df6a826190c.js',
  'trainers/syllogimous/styles.5523976fb9b3fe34.css',
];

self.addEventListener('install', (e) => {
  // File by file, so one file that fails to download doesn't stop the rest
  // from working offline.
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(SHELL.map((f) => c.add(new Request(f, { cache: 'no-cache' })).catch(() => {}))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Fonts: cache first (they never change).
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(CACHE).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      c.put(req, res.clone());
      return res;
    }));
    return;
  }

  if (url.origin !== self.location.origin) return; // Supabase and anything else: straight to the network

  // App files: network first, cache as fallback.
  // cache: 'no-cache' makes the browser check GitHub for a newer file every time,
  // instead of reusing its own copy for up to 10 minutes after an update.
  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit
        // Offline reload of a Syllogimous screen (…/syllogimous/Start): its own page, not the app shell.
        || (url.pathname.includes('/trainers/syllogimous/') ? caches.match('trainers/syllogimous/index.html') : null)
        || caches.match('index.html'))),
  );
});
