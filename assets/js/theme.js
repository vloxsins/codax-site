/* Theme toggle + hour debug panel. Depends on theme-init.js (window.__theme). */
(function () {
  var theme = window.__theme;
  if (!theme) return;

  var btn = document.querySelector("[data-theme-toggle]");
  if (btn) {
    btn.addEventListener("click", function () {
      theme.setMode(theme.getMode() === "dark" ? "light" : "dark");
    });
    // keep aria state in sync
    var sync = function () {
      btn.setAttribute("aria-pressed", String(theme.getMode() === "dark"));
    };
    sync();
    window.addEventListener("theme-mode-change", sync);
  }

  /* --- debug panel: press shift+T to reveal, or ?debug in the URL --- */
  var panel = null;

  function buildPanel() {
    panel = document.createElement("div");
    panel.className = "debugpanel";

    var head = document.createElement("div");
    head.className = "debughead";
    head.innerHTML = '<span class="debuglabel">theme debug</span>';

    var close = document.createElement("button");
    close.className = "debugclose";
    close.type = "button";
    close.textContent = "x";
    close.addEventListener("click", function () {
      panel.remove();
      panel = null;
    });
    head.appendChild(close);
    panel.appendChild(head);

    var override = theme.getOverride();

    theme.stops.forEach(function (s) {
      var b = document.createElement("button");
      b.className = "debugopt" + (override === s.hour ? " on" : "");
      b.type = "button";
      b.textContent = s.period + " (" + s.hour + "h)";
      b.addEventListener("click", function () {
        theme.setOverride(s.hour);
        panel.remove();
        panel = null;
        buildPanel();
      });
      panel.appendChild(b);
    });

    var live = document.createElement("button");
    live.className = "debugopt live" + (override === null ? " on" : "");
    live.type = "button";
    live.textContent = "live time";
    live.addEventListener("click", function () {
      theme.setOverride(null);
      panel.remove();
      panel = null;
      buildPanel();
    });
    panel.appendChild(live);

    document.body.appendChild(panel);
  }

  function togglePanel() {
    if (panel) {
      panel.remove();
      panel = null;
    } else {
      buildPanel();
    }
  }

  document.addEventListener("keydown", function (e) {
    if (e.shiftKey && (e.key === "T" || e.key === "t")) {
      if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
      togglePanel();
    }
  });

  if (new URLSearchParams(location.search).has("debug")) togglePanel();
})();
