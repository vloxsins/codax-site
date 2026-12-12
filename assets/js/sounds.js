/* Synthesised UI sounds — no audio files needed.
   pointerdown/up give a soft click; typing gives a quiet tick. */
(function () {
  var ctx = null;
  var enabled = true;

  try {
    if (localStorage.getItem("ui-sound") === "off") enabled = false;
  } catch (e) {}

  function audio() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function click(freq, gain, decay) {
    if (!enabled) return;
    var ac = audio();
    if (!ac) return;

    var osc = ac.createOscillator();
    var amp = ac.createGain();
    var filter = ac.createBiquadFilter();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.6, ac.currentTime + decay);

    filter.type = "lowpass";
    filter.frequency.value = 3200;

    amp.gain.setValueAtTime(0.0001, ac.currentTime);
    amp.gain.exponentialRampToValueAtTime(gain, ac.currentTime + 0.004);
    amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + decay);

    osc.connect(filter);
    filter.connect(amp);
    amp.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + decay + 0.02);
  }

  document.addEventListener(
    "pointerdown",
    function (e) {
      var t = e.target;
      if (t.closest("input, textarea")) return;
      click(320, 0.035, 0.045);
    },
    { passive: true }
  );

  document.addEventListener(
    "pointerup",
    function (e) {
      var t = e.target;
      if (t.closest("input, textarea")) return;
      click(240, 0.025, 0.035);
    },
    { passive: true }
  );

  document.addEventListener("keydown", function (e) {
    if (!e.target.closest("input, textarea")) return;
    if (e.repeat) return;
    if (e.key.length !== 1) return;
    click(1500 + Math.random() * 700, 0.012, 0.02);
  });

  window.__sound = {
    set: function (on) {
      enabled = !!on;
      try { localStorage.setItem("ui-sound", enabled ? "on" : "off"); } catch (e) {}
    },
    isOn: function () { return enabled; }
  };
})();
