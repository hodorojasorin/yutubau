// Bazele sunetului · motorul comun al prezentărilor 09 și 10:
// slide-uri pe tot ecranul, contorul din dreapta, cronometrul, butonul de sunet, săgețile / telecomanda.
// Fiecare slide anunță când devine activ (evenimentul „sn:slide”), ca jucăriile lui să pornească sau să se oprească.
(function () {
  "use strict";
  var P = document.querySelector(".snd-deck");
  if (!P) return;
  var root = document.documentElement;
  var $ = function (id) {
    return document.getElementById(id);
  };
  var slides = [].slice.call(P.querySelectorAll(".slide"));
  var wipe = $("sn-wipe"),
    pager = $("sn-pager");
  var links = [].slice.call(P.querySelectorAll(".recbar nav a"));
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cur = -1;
  function pad(n) {
    return String(n).padStart(2, "0");
  }

  // ---------- contorul ----------
  var dots = slides.map(function (s, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", i + 1 + " · " + s.dataset.name);
    b.addEventListener("click", function () {
      s.scrollIntoView({ behavior: "smooth" });
    });
    pager.appendChild(b);
    return b;
  });
  var count = document.createElement("span");
  count.className = "count";
  pager.appendChild(count);

  function setActive(i) {
    if (i === cur) return;
    var first = cur === -1,
      prev = cur;
    cur = i;
    slides.forEach(function (s, j) {
      s.classList.toggle("active", j === i);
    });
    dots.forEach(function (d, j) {
      d.classList.toggle("on", j === i);
    });
    count.textContent = pad(i + 1) + " / " + pad(slides.length);
    var id = slides[i].id;
    links.forEach(function (a) {
      a.classList.toggle("on", a.getAttribute("href") === "#" + id);
    });
    if (!first) {
      wipe.classList.remove("go");
      void wipe.offsetWidth;
      wipe.classList.add("go");
      // ce suna pe slide-ul vechi se oprește
      if (window.SNA) SNA.stopAll();
    }
    P.dispatchEvent(new CustomEvent("sn:slide", { detail: { i: i, prev: prev, el: slides[i] } }));
  }
  function pick() {
    var best = 0,
      bi = 0;
    slides.forEach(function (s, j) {
      var r = s.getBoundingClientRect();
      var vis = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
      if (vis > best) {
        best = vis;
        bi = j;
      }
    });
    setActive(bi);
  }
  var ticking = false;
  addEventListener(
    "scroll",
    function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        pick();
      });
    },
    { passive: true },
  );
  addEventListener("resize", pick);
  function go(n) {
    n = Math.max(0, Math.min(slides.length - 1, n));
    slides[n].scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  }
  addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      location.href = "index.html";
      return;
    }
    if (e.target.closest && e.target.closest("input,textarea,select")) return;
    var k = e.key,
      d = 0;
    // telecomanda de prezentare trimite PageDown / PageUp sau săgețile
    if (k === "ArrowDown" || k === "PageDown" || k === " " || k === "ArrowRight") d = 1;
    if (k === "ArrowUp" || k === "PageUp" || k === "ArrowLeft") d = -1;
    if (!d) return;
    if (e.target.closest && e.target.closest("button") && k === " ") return;
    e.preventDefault();
    go(cur + d);
  });
  links.forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var t = document.querySelector(a.getAttribute("href"));
      if (t) t.scrollIntoView({ behavior: "smooth" });
    });
  });

  // ---------- cronometrul: după 8 minute se colorează ----------
  var recBtn = $("sn-rec"),
    tcEl = $("sn-tc"),
    recStart = Date.now(),
    LATE = +(P.dataset.late || 480);
  function tick() {
    var s = Math.max(0, Math.floor((Date.now() - recStart) / 1000));
    tcEl.textContent = pad(Math.floor(s / 60)) + ":" + pad(s % 60);
    recBtn.classList.toggle("late", s >= LATE);
  }
  recBtn.addEventListener("click", function () {
    recStart = Date.now();
    tick();
  });
  setInterval(tick, 250);
  tick();

  // ---------- butonul de sunet ----------
  var snd = $("sn-sound");
  if (snd && window.SNA) {
    var lbl = snd.querySelector("span");
    SNA.on(function (s) {
      snd.classList.toggle("on", s.ready && !s.muted);
      snd.classList.toggle("mute", s.ready && s.muted);
      snd.classList.toggle("playing", s.ready && !s.muted && s.playing);
      lbl.textContent = !s.ready ? "Pornește sunetul" : s.muted ? "Sunet oprit" : "Sunet pornit";
      snd.setAttribute("aria-pressed", s.ready && !s.muted ? "true" : "false");
    });
    // primul click doar pornește sunetul; următoarele îl opresc / pornesc
    snd.addEventListener("click", function () {
      if (!SNA.wasReady) {
        SNA.unlock();
        // un mic „ding”, ca să știi că merge
        setTimeout(function () {
          SNA.chord([72, 76, 79], SNA.now() + 0.02, 0.25, { vel: 0.12, strum: 0.05 });
        }, 60);
      } else SNA.mute(!SNA.muted);
    });
  }

  // ---------- final ----------
  var toast = $("sn-toast"),
    tt;
  function say(t) {
    if (!toast) return;
    toast.textContent = t;
    clearTimeout(tt);
    tt = setTimeout(function () {
      toast.textContent = "";
    }, 2600);
  }
  if ($("sn-again"))
    $("sn-again").addEventListener("click", function () {
      say("De la capăt!");
      go(0);
    });
  if ($("sn-share"))
    $("sn-share").addEventListener("click", function () {
      var url = location.href.split("#")[0];
      if (navigator.clipboard && navigator.clipboard.writeText)
        navigator.clipboard.writeText(url).then(
          function () {
            say("Linkul a fost copiat");
          },
          function () {
            say(url);
          },
        );
      else say(url);
    });
  if ($("sn-pdf"))
    $("sn-pdf").addEventListener("click", function () {
      say("Se descarcă PDF-ul");
    });
  if ($("sn-back"))
    $("sn-back").addEventListener("click", function () {
      location.href = "index.html";
    });

  window.SN = {
    go: go,
    get cur() {
      return cur;
    },
    slides: slides,
    say: say,
  };
  root.classList.add("in-project", "snd");
  requestAnimationFrame(function () {
    requestAnimationFrame(pick);
  });
})();
