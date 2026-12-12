/* Contact form: markdown toolbar, attachments, 500-char counter,
   and submit to a form endpoint (Formspree / Worker) or mailto fallback. */
(function () {
  var form = document.querySelector("[data-contact]");
  if (!form) return;

  var nameEl = form.querySelector('[name="name"]');
  var emailEl = form.querySelector('[name="email"]');
  var subjectEl = form.querySelector('[name="subject"]');
  var msgEl = form.querySelector('[name="message"]');
  var countEl = form.querySelector("[data-charcount]");
  var sendBtn = form.querySelector("[data-send]");
  var errorEl = form.querySelector(".ctaerror");
  var okEl = form.querySelector(".ctaok");
  var filesEl = form.querySelector(".ctafiles");
  var fileInput = form.querySelector('input[type="file"]');
  var endpoint = form.getAttribute("data-endpoint") || "";
  var max = Number(msgEl.getAttribute("maxlength") || 500);
  var attachments = [];

  function wrapSelection(before, after) {
    var start = msgEl.selectionStart;
    var end = msgEl.selectionEnd;
    var value = msgEl.value;
    var selected = value.slice(start, end);
    msgEl.value = value.slice(0, start) + before + selected + after + value.slice(end);
    msgEl.focus();
    msgEl.selectionStart = start + before.length;
    msgEl.selectionEnd = start + before.length + selected.length;
    updateCount();
  }

  form.querySelectorAll("[data-md]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var kind = btn.getAttribute("data-md");
      if (kind === "bold") wrapSelection("**", "**");
      if (kind === "italic") wrapSelection("*", "*");
      if (kind === "link") {
        var url = prompt("Link URL", "https://");
        if (!url) return;
        var text = msgEl.value.slice(msgEl.selectionStart, msgEl.selectionEnd) || "text";
        wrapSelection("[" + text + "](" + url + ")", "");
      }
    });
  });

  function updateCount() {
    countEl.textContent = msgEl.value.length + "/" + max;
    countEl.classList.toggle("limit", msgEl.value.length >= max);
  }

  msgEl.addEventListener("input", updateCount);
  updateCount();

  function renderFiles() {
    filesEl.innerHTML = "";
    attachments.forEach(function (file, index) {
      var chip = document.createElement("span");
      chip.className = "ctafile";

      if (file.type && file.type.startsWith("image/")) {
        var img = document.createElement("img");
        img.className = "ctafilethumb";
        img.alt = file.name;
        img.src = URL.createObjectURL(file);
        chip.appendChild(img);
      } else {
        var icon = document.createElement("span");
        icon.className = "ctafilethumb ctafilethumbicon";
        icon.innerHTML =
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"></rect><circle cx="9" cy="9" r="2"></circle><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"></path></svg>';
        chip.appendChild(icon);
      }

      var label = document.createElement("span");
      label.textContent = file.name.length > 18 ? file.name.slice(0, 15) + "..." : file.name;
      chip.appendChild(label);

      var remove = document.createElement("button");
      remove.type = "button";
      remove.setAttribute("aria-label", "Remove " + file.name);
      remove.textContent = "\u00d7";
      remove.addEventListener("click", function () {
        attachments.splice(index, 1);
        renderFiles();
      });
      chip.appendChild(remove);

      filesEl.appendChild(chip);
    });
  }

  if (fileInput) {
    var attachBtn = form.querySelector("[data-attach]");
    if (attachBtn) {
      attachBtn.addEventListener("click", function () { fileInput.click(); });
    }

    fileInput.addEventListener("change", function () {
      Array.prototype.slice.call(fileInput.files).forEach(function (f) {
        if (attachments.length < 4) attachments.push(f);
      });
      fileInput.value = "";
      renderFiles();
    });
  }

  function fail(msg) {
    okEl.textContent = "";
    errorEl.textContent = msg;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    var name = nameEl.value.trim();
    var email = emailEl.value.trim();
    var subject = subjectEl.value.trim();
    var message = msgEl.value.trim();

    if (!name) return fail("Add your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("That email doesn't look right.");
    if (!message) return fail("Add a message.");

    errorEl.textContent = "";
    sendBtn.disabled = true;
    sendBtn.textContent = "sending...";

    var done = function (text) {
      sendBtn.disabled = false;
      sendBtn.textContent = "send message";
      okEl.textContent = text;
      form.reset();
      attachments = [];
      renderFiles();
      updateCount();
    };

    if (endpoint) {
      fetch(endpoint, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: (function () {
          var data = new FormData();
          data.append("name", name);
          data.append("email", email);
          data.append("subject", subject);
          data.append("message", message);
          attachments.forEach(function (f) { data.append("attachment", f); });
          return data;
        })()
      })
        .then(function (res) {
          if (!res.ok) throw new Error("bad status");
          done("Sent. I'll get back to you.");
        })
        .catch(function () {
          sendBtn.disabled = false;
          sendBtn.textContent = "send message";
          fail("Couldn't send that. Try again.");
        });
      return;
    }

    var body = message + "\n\nFrom: " + name + " <" + email + ">";
    var to = form.getAttribute("data-mailto") || "hello@example.dev";
    window.location.href =
      "mailto:" + to + "?subject=" + encodeURIComponent(subject || "Website enquiry") + "&body=" + encodeURIComponent(body);

    done("Opening your mail app...");
  });
})();
