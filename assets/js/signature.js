/* Handwriting SVG that draws itself stroke by stroke.
   Usage: <svg data-signature data-paths="hand|mono" data-box="..."></svg> */
(function () {
  var HAND = [
    "M 12 16 C 22 9, 44 6, 60 9",
    "M 45 9 C 43 28, 39 50, 31 63 C 25 73, 12 75, 10 67 C 8 59, 24 52, 47 47",
    "M 47 47 C 52 46 57 40 63 37 C 59 37 57 45 60 47 C 64 49 69 44 67 39 C 66 37 63 36 63 38 C 65 41 69 41 72 40 C 77 38 81 34 78 33 C 74 32 70 40 74 45 C 77 49 83 46 87 40 C 88 38 89 36 90 35 C 89 40 87 46 91 47 C 95 48 99 40 102 34 C 101 45 97 60 92 70 C 88 78 79 76 82 68 C 86 59 113 52 153 47",
    "M 158.4 48.6 C 159 47.9 160.2 48.1 160.1 49 C 160 49.8 158.9 50 158.5 49.3"
  ];

  var MONO = [
    "M 55 53 A 23 23 0 1 0 9 53 A 23 23 0 1 0 55 53 L 55 68 C 55 90 44 100 30 100 C 22 100 16 97 12 93",
    "M 72 48 L 72 100",
    "M 88 48 L 88 100 M 88 72 C 88 57 98 48 112 48 C 126 48 134 57 134 70 L 134 100",
    "M 150 74 L 204 74 C 204 58 192 48 177 48 C 161 48 150 60 150 74 C 150 89 162 100 178 100 C 189 100 197 96 202 89",
    "M 254 55 C 249 50 242 48 236 48 C 226 48 220 53 220 60 C 220 76 256 68 256 86 C 256 95 248 100 237 100 C 229 100 221 97 217 92",
    "M 270 28 L 270 100 M 306 48 L 274 80 M 285 70 L 309 100",
    "M 322 48 L 322 78 C 322 92 330 100 345 100 C 360 100 368 92 368 78 M 368 48 L 368 100",
    "M 384 28 L 384 100",
    "M 400 28 L 400 100",
    "M 452 55 C 447 50 440 48 434 48 C 424 48 418 53 418 60 C 418 76 454 68 454 86 C 454 95 446 100 435 100 C 427 100 419 97 415 92"
  ];

  /* Cumulative "time weight" along a path: slows down on tight curves. */
  function weights(path, length) {
    var samples = Math.max(2, Math.ceil(length));
    var pts = [];
    for (var i = 0; i <= samples; i++) pts.push(path.getPointAtLength((length * i) / samples));

    var angles = [];
    for (var j = 1; j < pts.length; j++) {
      angles.push(Math.atan2(pts[j].y - pts[j - 1].y, pts[j].x - pts[j - 1].x));
    }

    var deltas = angles.map(function (a, k) {
      if (k === 0) return 0;
      var d = Math.abs(a - angles[k - 1]);
      return d > Math.PI ? 2 * Math.PI - d : d;
    });

    var out = [0];
    for (var s = 0; s < samples; s++) {
      var curl = 0;
      for (var w = Math.max(0, s - 3); w <= Math.min(samples - 1, s + 3); w++) curl += deltas[w];
      var len = (length * s) / samples;
      var speed = Math.min(1, 0.35 + len / 10, 0.35 + (length - len) / 14);
      out.push(out[s] + length / samples / (speed / (1 + 2.5 * curl)));
    }
    return out;
  }

  function draw(svg, speed) {
    var paths = Array.prototype.slice.call(svg.querySelectorAll("path"));
    if (!paths.length) return;

    var lengths = paths.map(function (p) { return p.getTotalLength(); });
    var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

    paths.forEach(function (p, i) {
      p.style.strokeDasharray = String(lengths[i]);
      p.style.strokeDashoffset = reduce ? "0" : String(lengths[i]);
    });
    svg.style.strokeOpacity = "1";

    if (reduce) {
      svg.dispatchEvent(new CustomEvent("signature:done"));
      return;
    }

    var cum = paths.map(function (p, i) { return weights(p, lengths[i]); });
    var totalWeight = cum.reduce(function (acc, arr) { return acc + arr[arr.length - 1]; }, 0);
    var unit = speed / (totalWeight || 1);
    var scale = speed / 3000;
    var animations = [];
    var delay = 0;

    paths.forEach(function (p, i) {
      var w = cum[i];
      var last = w[w.length - 1];
      var len = lengths[i];
      var duration = Math.max((len < 5 ? 120 : 380) * scale, last * unit);
      var frames = w.map(function (val, k) {
        return { offset: val / last, strokeDashoffset: len - (len * k) / (w.length - 1) };
      });
      animations.push(p.animate(frames, { duration: duration, delay: delay, fill: "both" }));
      delay += duration + (len < 5 ? 260 : 160) * scale;
    });

    if (animations.length) {
      animations[animations.length - 1].finished.then(
        function () { svg.dispatchEvent(new CustomEvent("signature:done")); },
        function () {}
      );
    } else {
      svg.dispatchEvent(new CustomEvent("signature:done"));
    }
  }

  function init() {
    document.querySelectorAll("svg[data-signature]").forEach(function (svg) {
      var kind = svg.getAttribute("data-paths") || "hand";
      var paths = kind === "mono" ? MONO : HAND;
      var box = svg.getAttribute("data-box") || (kind === "mono" ? "0 22 474 104" : "6 4 158 76");
      var speed = Number(svg.getAttribute("data-speed") || 1900);
      var go = svg.getAttribute("data-go");
      var stroke = svg.getAttribute("data-stroke") || (kind === "mono" ? "6" : "2.9");

      svg.setAttribute("viewBox", box);
      svg.setAttribute("fill", "none");
      svg.setAttribute("stroke", "currentColor");
      svg.setAttribute("stroke-width", stroke);
      svg.setAttribute("stroke-linecap", "round");
      svg.setAttribute("stroke-linejoin", "round");
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", svg.getAttribute("aria-label") || "Signature");
      svg.style.strokeOpacity = "0";

      paths.forEach(function (d) {
        var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
        p.setAttribute("d", d);
        svg.appendChild(p);
      });

      if (go === "manual") {
        svg.__draw = function () { draw(svg, speed); };
        return;
      }

      var seen = false;
      var observer = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting && !seen) {
          seen = true;
          observer.disconnect();
          setTimeout(function () { draw(svg, speed); }, 80);
        }
      }, { threshold: 0.6 });
      observer.observe(svg);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
