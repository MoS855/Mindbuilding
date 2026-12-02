// Lets a trainer tell the Mindbuilding shell what is happening, so your time
// and levels are recorded. Outside the app (opened on its own) it does nothing.
(function () {
  var inApp = window.parent && window.parent !== window;
  function send(msg) {
    if (!inApp) return;
    try { window.parent.postMessage(msg, location.origin); } catch (e) { /* ignore */ }
  }

  // Whenever the trainer saves anything, tell the shell (once per burst of
  // saves), so its progress is copied to your account for your other devices.
  var savedTimer = null;
  function savedSoon() {
    clearTimeout(savedTimer);
    savedTimer = setTimeout(function () { send({ type: 'mb:saved' }); }, 400);
  }
  try {
    var proto = Storage.prototype;
    ['setItem', 'removeItem', 'clear'].forEach(function (name) {
      var orig = proto[name];
      proto[name] = function () {
        var r = orig.apply(this, arguments);
        if (this === window.localStorage) savedSoon();
        return r;
      };
    });
  } catch (e) { /* storage not available */ }

  window.MB = {
    inApp: inApp,
    // For trainers that work in short rounds: everything until you leave the
    // trainer is one session, and the clock runs only while a round is on.
    sitting: function () { send({ type: 'mb:sitting' }); },
    start: function () { send({ type: 'mb:start' }); },
    pause: function () { send({ type: 'mb:pause' }); },
    resume: function () { send({ type: 'mb:resume' }); },
    level: function (level) { send({ type: 'mb:level', level: level }); },
    end: function (o) { o = o || {}; send({ type: 'mb:end', completed: o.completed !== false, level: o.level, meta: o.meta || {} }); },
    saved: savedSoon,
  };
})();
