/* Runs synchronously in <head> to paint the correct palette before first paint. */
(function () {
  var STOPS = [
    { hour: 0, period: "night", light: { bg: "#f2f2f4", ink: "#16171a", muted: "#5c6066", faint: "#d4d6da", tint: "#8a8d94" }, dark: { bg: "#1a1b1e", ink: "#f0f1f3", muted: "#9a9da3", faint: "#3a3c40", tint: "#6e7178" } },
    { hour: 2.5, period: "deep night", light: { bg: "#eeeef1", ink: "#131417", muted: "#54585f", faint: "#cccfd4", tint: "#82858d" }, dark: { bg: "#17181b", ink: "#edeef1", muted: "#94979e", faint: "#35373b", tint: "#66696f" } },
    { hour: 4.5, period: "pre-dawn", light: { bg: "#efefef", ink: "#161616", muted: "#5a5a5a", faint: "#d0d0d0", tint: "#888888" }, dark: { bg: "#191919", ink: "#eeeeee", muted: "#979797", faint: "#383838", tint: "#6c6c6c" } },
    { hour: 5.5, period: "sunrise", light: { bg: "#f3f1ee", ink: "#1a1815", muted: "#615c56", faint: "#d9d3cc", tint: "#948c82" }, dark: { bg: "#1c1a18", ink: "#f1efec", muted: "#9d9891", faint: "#3c3934", tint: "#726c63" } },
    { hour: 8.5, period: "morning", light: { bg: "#f1f2f1", ink: "#171917", muted: "#5a5f5a", faint: "#d1d5d1", tint: "#868c86" }, dark: { bg: "#191b19", ink: "#eff1ef", muted: "#999f99", faint: "#393d39", tint: "#6a706a" } },
    { hour: 12.5, period: "midday", light: { bg: "#f4f4f4", ink: "#131313", muted: "#5a5a5a", faint: "#d6d6d6", tint: "#8c8c8c" }, dark: { bg: "#171717", ink: "#f2f2f2", muted: "#9c9c9c", faint: "#373737", tint: "#6e6e6e" } },
    { hour: 16.5, period: "afternoon", light: { bg: "#f2f1ee", ink: "#191713", muted: "#605a52", faint: "#d8d3c9", tint: "#928a7d" }, dark: { bg: "#1a1917", ink: "#f0efec", muted: "#9e9890", faint: "#3b3833", tint: "#726c62" } },
    { hour: 19, period: "sunset", light: { bg: "#f3f0ef", ink: "#1b1615", muted: "#645a58", faint: "#ddd0cd", tint: "#998a86" }, dark: { bg: "#1d1918", ink: "#f1eeec", muted: "#a1968f", faint: "#3e3634", tint: "#786a64" } },
    { hour: 21.25, period: "post-sunset", light: { bg: "#f0f0f2", ink: "#151517", muted: "#57585f", faint: "#cfd0d4", tint: "#84868d" }, dark: { bg: "#18181b", ink: "#eeeef0", muted: "#95969e", faint: "#36373b", tint: "#68696f" } },
    { hour: 22.5, period: "night", light: { bg: "#f2f2f4", ink: "#16171a", muted: "#5c6066", faint: "#d4d6da", tint: "#8a8d94" }, dark: { bg: "#1a1b1e", ink: "#f0f1f3", muted: "#9a9da3", faint: "#3a3c40", tint: "#6e7178" } },
    { hour: 24, period: "night", light: { bg: "#f2f2f4", ink: "#16171a", muted: "#5c6066", faint: "#d4d6da", tint: "#8a8d94" }, dark: { bg: "#1a1b1e", ink: "#f0f1f3", muted: "#9a9da3", faint: "#3a3c40", tint: "#6e7178" } }
  ];

  var PROPS = { bg: "--background", ink: "--foreground", muted: "--muted-foreground", faint: "--border", tint: "--ring" };
  var KEYS = ["bg", "ink", "muted", "faint", "tint"];

  function hex2rgb(hex) {
    var v = parseInt(hex.slice(1), 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }

  function rgb2hex(rgb) {
    return "#" + rgb.map(function (x) { return Math.round(x).toString(16).padStart(2, "0"); }).join("");
  }

  function mix(a, b, t) {
    var A = hex2rgb(a), B = hex2rgb(b);
    return rgb2hex(A.map(function (v, i) { return v + (B[i] - v) * t; }));
  }

  function getOverride() {
    try {
      var o = sessionStorage.getItem("theme-hour-override");
      return o === null ? null : Number(o);
    } catch (e) { return null; }
  }

  function getMode() {
    var saved = null;
    try { saved = localStorage.getItem("theme-mode"); } catch (e) {}
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function resolve(hour, mode) {
    var idx = STOPS.findIndex(function (s) { return s.hour >= hour; });
    var next = STOPS[idx === -1 ? STOPS.length - 1 : idx];
    var prev = STOPS[Math.max(0, (idx === -1 ? STOPS.length : idx) - 1)];
    var span = next.hour - prev.hour || 1;
    var raw = Math.min(1, Math.max(0, (hour - prev.hour) / span));
    var amt = raw * raw * (3 - 2 * raw);
    var out = {};
    KEYS.forEach(function (k) { out[k] = mix(prev[mode][k], next[mode][k], amt); });
    return out;
  }

  function apply() {
    var now = new Date();
    var override = getOverride();
    var hour = override !== null ? override : now.getHours() + now.getMinutes() / 60;
    var mode = getMode();
    var palette = resolve(hour, mode);
    var root = document.documentElement;
    Object.keys(PROPS).forEach(function (k) {
      root.style.setProperty(PROPS[k], palette[k]);
    });
    root.style.colorScheme = mode;
    root.setAttribute("data-mode", mode);
  }

  apply();

  document.addEventListener("DOMContentLoaded", function () {
    apply();
    setInterval(apply, 60000);
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", apply);
    window.addEventListener("theme-mode-change", apply);
  });

  window.__theme = {
    stops: STOPS,
    apply: apply,
    getMode: getMode,
    getOverride: getOverride,
    setMode: function (mode) {
      try {
        if (mode) localStorage.setItem("theme-mode", mode);
        else localStorage.removeItem("theme-mode");
      } catch (e) {}
      window.dispatchEvent(new Event("theme-mode-change"));
    },
    setOverride: function (hour) {
      try {
        if (hour === null) sessionStorage.removeItem("theme-hour-override");
        else sessionStorage.setItem("theme-hour-override", String(hour));
      } catch (e) {}
      window.dispatchEvent(new Event("theme-mode-change"));
    }
  };
})();
