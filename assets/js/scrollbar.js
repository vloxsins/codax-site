/* Custom fixed scrollbar (desktop / fine pointer only). */
(function () {
  var track = document.createElement("div");
  track.className = "customscroll";
  var thumb = document.createElement("div");
  thumb.className = "customscrollthumb";
  track.appendChild(thumb);
  document.body.appendChild(track);

  var visible = false;
  var drag = null;

  function measure() {
    var root = document.documentElement;
    var trackH = track.clientHeight || window.innerHeight;
    var scrollable = root.scrollHeight - root.clientHeight;

    if (scrollable <= 1) {
      visible = false;
      track.style.display = "none";
      return;
    }

    visible = true;
    track.style.display = "block";
    var h = Math.max((root.clientHeight / root.scrollHeight) * trackH, 32);
    var top = (root.scrollTop / scrollable) * (trackH - h);
    thumb.style.top = top + "px";
    thumb.style.height = h + "px";
  }

  function onScroll() {
    var root = document.documentElement;
    var trackH = track.clientHeight || window.innerHeight;
    var scrollable = root.scrollHeight - root.clientHeight;
    if (scrollable <= 1) return;
    var h = Math.max((root.clientHeight / root.scrollHeight) * trackH, 32);
    thumb.style.top = (root.scrollTop / scrollable) * (trackH - h) + "px";
  }

  function onDrag(e) {
    if (!drag) return;
    var root = document.documentElement;
    var trackH = track.clientHeight;
    var scrollable = root.scrollHeight - root.clientHeight;
    var moved = e.clientY - drag.startY;
    window.scrollTo({
      top: drag.startScroll + (moved / trackH) * scrollable,
      behavior: "instant"
    });
  }

  track.addEventListener("click", function (e) {
    if (e.target !== track) return;
    var rect = track.getBoundingClientRect();
    var ratio = (e.clientY - rect.top) / rect.height;
    var root = document.documentElement;
    window.scrollTo({
      top: ratio * (root.scrollHeight - root.clientHeight),
      behavior: "smooth"
    });
  });

  thumb.addEventListener("mousedown", function (e) {
    e.preventDefault();
    drag = { startY: e.clientY, startScroll: document.documentElement.scrollTop };
  });

  window.addEventListener("mousemove", onDrag);
  window.addEventListener("mouseup", function () {
    drag = null;
  });

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", measure);
  window.addEventListener("load", measure);

  if ("ResizeObserver" in window) new ResizeObserver(measure).observe(document.documentElement);

  measure();
  requestAnimationFrame(measure);
})();
