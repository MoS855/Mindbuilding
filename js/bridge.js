// Lets a trainer tell the Mindbuilding shell what is happening, so your time
// and levels are recorded. Outside the app (opened on its own) it does nothing.
(function () {
  var inApp = window.parent && window.parent !== window;
  function send(msg) {
    if (!inApp) return;
    try { window.parent.postMessage(msg, location.origin); } catch (e) { /* ignore */ }
  }
  window.MB = {
    inApp: inApp,
    start: function () { send({ type: 'mb:start' }); },
    pause: function () { send({ type: 'mb:pause' }); },
    resume: function () { send({ type: 'mb:resume' }); },
    level: function (level) { send({ type: 'mb:level', level: level }); },
    end: function (o) { o = o || {}; send({ type: 'mb:end', completed: o.completed !== false, level: o.level, meta: o.meta || {} }); },
    saved: function () { send({ type: 'mb:saved' }); },
  };
})();
