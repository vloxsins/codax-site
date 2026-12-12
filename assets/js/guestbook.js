/* Guestbook: signature pad + write mode, persisted in localStorage.
   Static-site version. Swap the submit block for a fetch() to persist server-side. */
(function () {
  var host = document.querySelector("[data-guestbook]");
  if (!host) return;

  var STORE = "guestbook-entries";
  var MINE = "guestbook-mine";
  var PAD_W = 580;
  var PAD_H = 170;

  var state = {
    open: false,
    mode: "sign",
    name: "",
    note: "",
    strokes: [],
    drawing: false,
    posting: false,
    error: "",
    shown: 12
  };

  var formBox = host.querySelector("[data-gb-form]");
  var openBtn = host.querySelector("[data-gb-open]");
  var grid = host.querySelector("[data-gb-grid]");
  var tabPill = host.querySelector(".gbpill");
  var padSvg = host.querySelector("[data-gb-pad] svg");
  var padWrap = host.querySelector("[data-gb-pad]");
  var hint = host.querySelector(".gbhint");
  var clearBtn = host.querySelector(".gbclear");
  var nameInput = host.querySelector('[name="gbname"]');
  var nameField = host.querySelector("[data-gb-namefield]");
  var noteInput = host.querySelector('[name="gbnote"]');
  var nameCount = host.querySelector("[data-gb-namecount]");
  var noteCount = host.querySelector("[data-gb-notecount]");
  var postBtn = host.querySelector("[data-gb-post]");
  var errEl = host.querySelector(".ctaerror");
  var moreBtn = host.querySelector("[data-gb-more]");
  var noteLabel = host.querySelector("[data-gb-notelabel]");
  var drawGroup = host.querySelector("[data-gb-strokes]");

  function load() {
    try {
      return JSON.parse(localStorage.getItem(STORE) || "[]");
    } catch (e) {
      return [];
    }
  }

  function save(entries) {
    try { localStorage.setItem(STORE, JSON.stringify(entries)); } catch (e) {}
  }

  function clean(value, max) {
    return value.replace(/\s+/g, " ").replace(/(.)\1{3,}/gu, "$1$1$1").slice(0, max);
  }

  function paths(strokes) {
    return strokes.map(function (stroke) {
      var first = stroke[0];
      if (stroke.length === 1) return "M " + first[0] + " " + first[1] + " L " + first[0] + " " + (first[1] + 0.5);
      var d = "M " + stroke[0][0] + " " + stroke[0][1];
      for (var i = 1; i < stroke.length - 1; i++) {
        var a = stroke[i];
        var b = stroke[i + 1];
        d += " Q " + a[0] + " " + a[1] + " " + (a[0] + b[0]) / 2 + " " + (a[1] + b[1]) / 2;
      }
      var last = stroke[stroke.length - 1];
      return d + " L " + last[0] + " " + last[1];
    });
  }

  function bounds(strokes) {
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    strokes.forEach(function (stroke) {
      stroke.forEach(function (p) {
        if (p[0] < minX) minX = p[0];
        if (p[1] < minY) minY = p[1];
        if (p[0] > maxX) maxX = p[0];
        if (p[1] > maxY) maxY = p[1];
      });
    });
    var pad = 14;
    var x = Math.max(0, minX - pad);
    var y = Math.max(0, minY - pad);
    var w = Math.max(48, maxX - minX + pad * 2);
    var h = Math.max(36, maxY - minY + pad * 2);
    return { x: x, y: y, w: w, h: h };
  }

  function card(entry, mine) {
    var el = document.createElement("article");
    el.className = mine ? "gbcard mine" : "gbcard";

    if (entry.strokes && entry.strokes.length) {
      var b = bounds(entry.strokes);
      var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", b.x + " " + b.y + " " + b.w + " " + b.h);
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", "Signature");
      svg.setAttribute("fill", "none");
      svg.setAttribute("stroke", "currentColor");
      svg.setAttribute("stroke-width", "2.6");
      svg.setAttribute("stroke-linecap", "round");
      svg.setAttribute("stroke-linejoin", "round");
      svg.style.width = "100%";
      svg.style.height = "auto";
      svg.style.color = "var(--foreground)";
      svg.style.display = "block";
      svg.style.maxWidth = Math.round(b.w * 0.75) + "px";
      paths(entry.strokes).forEach(function (d) {
        var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
        p.setAttribute("d", d);
        svg.appendChild(p);
      });
      el.appendChild(svg);
    } else {
      var quote = document.createElement("p");
      quote.className = "gbquote";
      quote.textContent = "\u201c" + (entry.note || "") + "\u201d";
      el.appendChild(quote);
    }

    var foot = document.createElement("div");
    foot.className = "gbfoot";

    if (entry.strokes && entry.strokes.length && entry.note) {
      var note = document.createElement("p");
      note.className = "gbnote";
      note.textContent = entry.note;
      foot.appendChild(note);
    }

    var meta = document.createElement("div");
    meta.className = "gbmeta";
    var who = document.createElement("span");
    who.className = "gbwho";
    who.textContent = entry.name || "signed";
    var when = document.createElement("span");
    when.textContent = mine ? "waiting for approval" : entry.date;
    meta.appendChild(who);
    meta.appendChild(when);
    foot.appendChild(meta);

    if (mine) {
      var only = document.createElement("span");
      only.className = "gbonly";
      only.textContent = "Only you can see this for now.";
      foot.appendChild(only);
    }

    el.appendChild(foot);
    return el;
  }

  function render() {
    var entries = load();
    var mine = null;
    try {
      var raw = localStorage.getItem(MINE);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (!entries.some(function (e) { return e.id === parsed.id; })) mine = parsed;
      }
    } catch (e) {}

    grid.innerHTML = "";
    if (mine) grid.appendChild(card(mine, true));
    entries.slice(0, state.shown).forEach(function (entry) {
      grid.appendChild(card(entry, false));
    });

    if (!entries.length && !mine) {
      if (!host.querySelector(".gbempty")) {
        var empty = document.createElement("p");
        empty.className = "gbempty";
        empty.textContent = "No entries yet. Be the first.";
        host.appendChild(empty);
      }
    } else {
      var old = host.querySelector(".gbempty");
      if (old) old.remove();
    }

    if (entries.length > state.shown) {
      moreBtn.hidden = false;
    } else {
      moreBtn.hidden = true;
    }
  }

  /* --- pad --- */
  function toPad(e) {
    var rect = padSvg.getBoundingClientRect();
    var scale = PAD_W / rect.width;
    return [Math.round((e.clientX - rect.left) * scale), Math.round((e.clientY - rect.top) * scale)];
  }

  function renderStrokes() {
    if (!drawGroup) return;
    drawGroup.innerHTML = "";
    paths(state.strokes).forEach(function (d) {
      var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", d);
      drawGroup.appendChild(p);
    });
    hint.style.display = state.strokes.length ? "none" : "block";
    clearBtn.hidden = !state.strokes.length;
    updatePostState();
  }

  function updatePostState() {
    var valid = state.mode === "sign"
      ? state.strokes.length > 0
      : state.name.trim().length > 0 && state.note.trim().length > 0;
    postBtn.disabled = !valid || state.posting;
    postBtn.textContent = state.posting ? "posting..." : "post";
  }

  if (padSvg) {
    padSvg.addEventListener("pointerdown", function (e) {
      if (state.strokes.length >= 60) return;
      state.drawing = true;
      padSvg.setPointerCapture(e.pointerId);
      state.strokes.push([toPad(e)]);
      renderStrokes();
    });

    padSvg.addEventListener("pointermove", function (e) {
      if (!state.drawing) return;
      var point = toPad(e);
      var last = state.strokes[state.strokes.length - 1];
      var prev = last[last.length - 1];
      if (Math.hypot(point[0] - prev[0], point[1] - prev[1]) < 3) return;
      if (state.strokes.flat().length >= 4000) return;
      last.push(point);
      renderStrokes();
    });

    function end() { state.drawing = false; }
    padSvg.addEventListener("pointerup", end);
    padSvg.addEventListener("pointercancel", end);
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", function () {
      state.strokes = [];
      renderStrokes();
    });
  }

  /* --- tabs --- */
  host.querySelectorAll("[data-gb-tab]").forEach(function (tab) {
    tab.addEventListener("click", function () {
      state.mode = tab.getAttribute("data-gb-tab");
      host.querySelectorAll("[data-gb-tab]").forEach(function (t) {
        var on = t === tab;
        t.classList.toggle("on", on);
        t.setAttribute("aria-pressed", String(on));
      });
      tabPill.classList.toggle("right", state.mode === "write");
      padWrap.hidden = state.mode !== "sign";
      if (nameField) nameField.hidden = state.mode !== "write";
      noteLabel.textContent = state.mode === "sign" ? "note (optional)" : "note";
      updatePostState();
    });
  });

  if (nameInput) {
    nameInput.addEventListener("input", function () {
      state.name = clean(nameInput.value, 24);
      nameInput.value = state.name;
      nameCount.textContent = state.name.length + "/24";
      nameCount.classList.toggle("limit", state.name.length >= 24);
      updatePostState();
    });
  }

  if (noteInput) {
    noteInput.addEventListener("input", function () {
      state.note = clean(noteInput.value, 120);
      noteInput.value = state.note;
      noteCount.textContent = state.note.length + "/120";
      noteCount.classList.toggle("limit", state.note.length >= 120);
      updatePostState();
    });
  }

  /* --- open / close --- */
  if (openBtn) {
    openBtn.addEventListener("click", function () {
      state.open = true;
      formBox.hidden = false;
      openBtn.hidden = true;
      updatePostState();
    });
  }

  host.querySelector(".gbclose").addEventListener("click", function () {
    state.open = false;
    formBox.hidden = true;
    openBtn.hidden = false;
    errEl.textContent = "";
  });

  /* --- post --- */
  postBtn.addEventListener("click", function () {
    if (postBtn.disabled) return;
    errEl.textContent = "";
    state.posting = true;
    updatePostState();

    var entry = {
      id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
      name: state.mode === "write" ? state.name : "",
      note: state.note,
      strokes: state.mode === "sign" ? state.strokes : null,
      date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" })
    };

    setTimeout(function () {
      try {
        localStorage.setItem(MINE, JSON.stringify(Object.assign({}, entry, { at: Date.now() })));
      } catch (e) {}
      state.posting = false;
      state.strokes = [];
      state.name = "";
      state.note = "";
      if (nameInput) nameInput.value = "";
      if (noteInput) noteInput.value = "";
      if (nameCount) nameCount.textContent = "0/24";
      if (noteCount) noteCount.textContent = "0/120";
      renderStrokes();
      render();
      formBox.hidden = true;
      openBtn.hidden = false;
      state.open = false;
    }, 220);
  });

  if (moreBtn) {
    moreBtn.addEventListener("click", function () {
      state.shown += 12;
      var empty = host.querySelector(".gbempty");
      if (empty) empty.remove();
      render();
    });
  }

  render();
  renderStrokes();
})();
