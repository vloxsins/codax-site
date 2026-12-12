/* Blog data + list renderer.
   Add a post: append an object here and create /blog/<slug>.html. */
window.POSTS = [
  {
    slug: "introduction",
    title: "My side of the internet",
    date: "August 25, 2026",
    readtime: "2 min",
    words: 222,
    pinned: true,
    teaser: "A mix of opinions, development notes, and\nideas - written down before they slip away."
  }
];

(function () {
  var host = document.querySelector("[data-blog]");
  if (!host || !window.POSTS) return;

  function year(date) {
    var m = date.match(/\d{4}/);
    return m ? m[0] : date;
  }

  function byDateDesc(a, b) {
    return new Date(b.date) - new Date(a.date);
  }

  var posts = window.POSTS.slice();
  var featured = posts
    .filter(function (p) { return p.pinned || p.featured; })
    .sort(function (a, b) {
      if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
      return byDateDesc(a, b);
    });
  var rest = posts.filter(function (p) { return !p.pinned && !p.featured; });

  var years = Array.from(new Set(rest.map(function (p) { return year(p.date); })));

  var pinIcon =
    '<svg viewBox="0 0 24 24" width="11" height="11" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M12 17v5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"></path>' +
    '<path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" fill="currentColor"></path>' +
    "</svg>";

  var html = "";
  html += '<div class="bloghold stagger" style="--seq-base:0.05s">';
  html += '<div><p class="blogwip">Blog.</p>';
  html += '<p class="blogwipsub">&quot;Writing is thinking on paper.&quot;</p></div>';

  if (!featured.length && !rest.length) {
    html += '<p class="gbempty">Nothing published yet.</p>';
  }

  featured.forEach(function (p) {
    var lines = (p.teaser || "").split("\n");
    var teaser = lines
      .map(function (line, i) {
        return line + (i < lines.length - 1 ? "<br>" : "");
      })
      .join("");

    html += '<div class="blogcardwrap">';
    html += '<div class="blogfeatured' + (p.pinned ? "" : " plain") + '">';
    html += '<div class="blogfeaturedmeta">';
    if (p.pinned) html += '<span class="blogpin">' + pinIcon + "pinned</span>";
    html += '<span class="blogitemmeta">' + p.date + "</span>";
    html += "</div>";
    html += '<div class="blogfeaturedbody">';
    html += '<a class="blogfeaturedtitle" href="blog/' + p.slug + '.html">' + p.title + "</a>";
    html += '<p class="blogitemintro">' + teaser + "</p>";
    html += "</div></div></div>";
  });

  years.forEach(function (y) {
    var group = rest.filter(function (p) { return year(p.date) === y; }).sort(byDateDesc);
    html += '<div class="blogyeargroup">';
    html += '<div class="blogyear"><span class="blogyeartitle">' + y + "</span>";
    html += '<span class="blogitemmeta">' + group.length + " " + (group.length === 1 ? "entry" : "entries") + "</span></div>";
    html += '<div class="bloglist">';
    group.forEach(function (p) {
      html += '<div class="blogitem">';
      html += '<span class="blogitemmeta">' + p.date + " \u00b7 " + p.readtime + " read</span>";
      html += '<a class="blogitemtitle" href="blog/' + p.slug + '.html">' + p.title + "</a>";
      html += '<p class="blogitemintro">' + (p.teaser || "") + "</p>";
      html += "</div>";
    });
    html += "</div></div>";
  });

  html += "</div>";
  host.innerHTML = html;
})();
