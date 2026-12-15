// Proiectul 11: Creativitatea în era anticipării.
// Motorul prezentării: slide-uri pe tot ecranul, pași în fiecare slide (întâi întrebarea, la click răspunsul),
// clicker-ul de prezentare (PageDown / PageUp / săgeți / B pentru ecran negru / F5 pentru ecran complet),
// telecomanda de pe telefon (aceleași pași), cronometrul, meme-urile și confetti la final.
(function () {
  "use strict";
  var P = document.getElementById("p-an");
  if (!P) return;
  var root = document.documentElement;
  var $ = function (s, r) {
    return (r || document).querySelector(s);
  };
  var $$ = function (s, r) {
    return [].slice.call((r || document).querySelectorAll(s));
  };
  var slides = $$(".slide", P);
  var N = slides.length;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function pad(n) {
    return String(n).padStart(2, "0");
  }

  // ---------- pașii din fiecare slide ----------
  var maxStep = slides.map(function (s) {
    return $$("[data-step]", s).reduce(function (m, el) {
      return Math.max(m, +el.dataset.step || 0);
    }, 0);
  });
  var step = slides.map(function () {
    return 0;
  });
  function applySteps(i) {
    var s = slides[i],
      k = step[i];
    $$("[data-step]", s).forEach(function (el) {
      el.classList.toggle("st-on", +el.dataset.step <= k);
    });
    for (var n = 1; n <= 4; n++) s.classList.toggle("s" + n, k >= n);
    s.dataset.s = k;
    s.dispatchEvent(new CustomEvent("an:step", { detail: { i: i, step: k } }));
  }

  // ---------- bara: progresul și contorul ----------
  var prog = $("#an-prog"),
    count = $("#an-count");
  var bars = slides.map(function (s, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", i + 1 + ": " + (s.dataset.name || ""));
    b.addEventListener("click", function () {
      go(i);
    });
    prog.appendChild(b);
    return b;
  });

  var cur = -1,
    navTo = -1,
    navAt = 0;
  function setActive(i) {
    if (i === cur) return;
    var prev = cur;
    cur = i;
    // ajuns aici cu rotița sau din bară (nu cu click / clicker): slide-ul pornește de la primul pas
    if (i !== navTo) {
      step[i] = 0;
      applySteps(i);
    }
    slides.forEach(function (s, j) {
      s.classList.toggle("active", j === i);
    });
    bars.forEach(function (b, j) {
      b.classList.toggle("on", j === i);
      b.classList.toggle("done", j < i);
    });
    count.textContent = pad(i + 1) + " / " + pad(N);
    P.dispatchEvent(new CustomEvent("an:slide", { detail: { i: i, prev: prev, el: slides[i] } }));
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

  // slide-ul la care suntem sau spre care mergem deja (clicker-ul poate fi apăsat repede)
  function here() {
    return navTo > -1 && Date.now() - navAt < 1000 ? navTo : cur;
  }
  function go(n, toEnd) {
    n = Math.max(0, Math.min(N - 1, n));
    navTo = n;
    navAt = Date.now();
    step[n] = toEnd ? maxStep[n] : 0;
    applySteps(n);
    slides[n].scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  }
  function next() {
    startClock();
    var i = here();
    if (step[i] < maxStep[i]) {
      step[i]++;
      applySteps(i);
    } else if (i < N - 1) go(i + 1);
  }
  function prev() {
    var i = here();
    if (step[i] > 0) {
      step[i]--;
      applySteps(i);
    } else if (i > 0) go(i - 1, true);
  }

  // ---------- clicker-ul și tastatura ----------
  var blank = $("#an-blank");
  function setBlank(kind) {
    if (!kind || (!blank.hidden && blank.classList.contains("white") === (kind === "white"))) {
      blank.hidden = true;
      return;
    }
    blank.hidden = false;
    blank.classList.toggle("white", kind === "white");
  }
  function fullscreen(force) {
    var fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (fs && !force) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else if (!fs) {
      var el = root;
      var fn = el.requestFullscreen || el.webkitRequestFullscreen;
      if (fn) {
        try {
          var p = fn.call(el);
          if (p && p.catch) p.catch(function () {});
        } catch (e) {}
      }
    }
  }
  addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t.closest && t.closest("input,textarea,select,[contenteditable]")) return;
    var k = e.key;
    // butonul de start al clicker-ului trimite F5: în browser ar reîncărca pagina, aici face ecran complet
    if (k === "F5") {
      e.preventDefault();
      fullscreen(true);
      return;
    }
    if (k === "f" || k === "F") {
      fullscreen();
      return;
    }
    if (k === "b" || k === "B" || k === ".") {
      e.preventDefault();
      setBlank("black");
      return;
    }
    if (k === "w" || k === "W" || k === ",") {
      e.preventDefault();
      setBlank("white");
      return;
    }
    var onBtn = t.closest && t.closest("button,a");
    var d = 0;
    if (k === "ArrowRight" || k === "ArrowDown" || k === "PageDown" || k === "n" || k === "N") d = 1;
    else if ((k === " " || k === "Enter") && !onBtn) d = 1;
    else if (k === "ArrowLeft" || k === "ArrowUp" || k === "PageUp" || k === "Backspace" || k === "p" || k === "P") d = -1;
    else if (k === "Home") {
      e.preventDefault();
      go(0);
      return;
    } else if (k === "End") {
      e.preventDefault();
      go(N - 1);
      return;
    }
    if (!d) return;
    e.preventDefault();
    // cu ecranul gol, primul click doar îl readuce
    if (!blank.hidden) {
      setBlank(null);
      return;
    }
    d > 0 ? next() : prev();
  });
  // după un click cu mouse-ul pe un buton, focusul nu mai „fură” tastele clicker-ului
  P.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("button");
    if (b && b.id !== "sn-rec") setTimeout(function () {
      b.blur();
    }, 0);
  });

  // telecomanda de pe telefon trece prin aceiași pași
  window.SRNStep = function (d) {
    if (!blank.hidden) setBlank(null);
    d > 0 ? next() : prev();
    return true;
  };
  window.SRNStepInfo = function (i) {
    return maxStep[i] ? " (pas " + (step[i] + 1) + "/" + (maxStep[i] + 1) + ")" : "";
  };
  window.AN = { go: go, next: next, prev: prev, slides: slides };

  // ---------- cronometrul: pornește la primul click, galben la 16 min, roșu la 18 ----------
  var recBtn = $("#sn-rec"),
    tcEl = $("#sn-tc"),
    WARN = +(P.dataset.warn || 960),
    LATE = +(P.dataset.late || 1080),
    t0 = 0;
  function tick() {
    var s = t0 ? Math.max(0, Math.floor((Date.now() - t0) / 1000)) : 0;
    tcEl.textContent = pad(Math.floor(s / 60)) + ":" + pad(s % 60);
    recBtn.classList.toggle("warn", s >= WARN && s < LATE);
    recBtn.classList.toggle("late", s >= LATE);
  }
  function startClock() {
    if (!t0) t0 = Date.now();
  }
  recBtn.addEventListener("click", function () {
    t0 = Date.now();
    tick();
  });
  setInterval(tick, 500);
  tick();

  // ---------- linia erelor (slide-urile 5–9) ----------
  var ERAS = [
    ["1900", "Producție", "var(--o)"],
    ["1960", "Distribuție", "var(--b)"],
    ["1990", "Informație", "var(--l)"],
    ["2010", "Consumator", "var(--g)"],
    ["2025+", "Anticipare", "var(--y)"],
  ];
  $$(".an-era").forEach(function (s) {
    var k = +s.dataset.era,
      tl = $(".an-tl", s);
    var items = ERAS.map(function (e, j) {
      var li = document.createElement("li");
      li.style.setProperty("--tc", e[2]);
      li.innerHTML = "<b>" + e[0] + "</b><span></span>";
      li.className = j < k ? "past" : j === k ? "now" : "next";
      tl.appendChild(li);
      return li;
    });
    function upd() {
      var shown = +(s.dataset.s || 0) >= 1;
      items.forEach(function (li, j) {
        li.lastChild.textContent = j < k || (j === k && shown) ? ERAS[j][1] : "?";
      });
    }
    s.addEventListener("an:step", upd);
    upd();
  });

  // ---------- Hero's Journey: un punct merge pe cerc, iar la pasul 2 „iese” din rețetă ----------
  var hero = $("#an-cinema");
  (function () {
    var svg = $(".hero-c", hero);
    if (!svg) return;
    var NS = "http://www.w3.org/2000/svg",
      g = $(".hc-dots", svg),
      CX = 200,
      CY = 200,
      R = 150;
    var STAGES = ["Lumea obișnuită", "Chemarea", "Mentorul", "Pragul", "Încercările", "Criza", "Recompensa", "Întoarcerea"];
    function el(tag, a) {
      var e = document.createElementNS(NS, tag);
      for (var k in a) e.setAttribute(k, a[k]);
      return e;
    }
    var dots = STAGES.map(function (name, j) {
      var a = -Math.PI / 2 + (j / STAGES.length) * Math.PI * 2,
        x = CX + R * Math.cos(a),
        y = CY + R * Math.sin(a);
      var c = el("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: 11 });
      g.appendChild(c);
      var lx = CX + (R + 26) * Math.cos(a),
        ly = CY + (R + 26) * Math.sin(a) + 5;
      var anchor = Math.abs(Math.cos(a)) < 0.2 ? "middle" : Math.cos(a) > 0 ? "start" : "end";
      var t = el("text", { x: lx.toFixed(1), y: ly.toFixed(1), "text-anchor": anchor });
      t.textContent = name;
      g.appendChild(t);
      return { c: c, a: j / STAGES.length };
    });
    var mid = el("text", { x: CX, y: CY - 4, "text-anchor": "middle", class: "hc-mid" });
    mid.textContent = "Hero’s Journey";
    var sub = el("text", { x: CX, y: CY + 24, "text-anchor": "middle", class: "hc-sub" });
    sub.textContent = "rețeta după care ghiceai finalul";
    g.appendChild(mid);
    g.appendChild(sub);
    var run = el("circle", { r: 9, class: "hc-runner", cx: CX, cy: CY - R });
    g.appendChild(run);
    var on = false,
      t0 = 0,
      away = 0;
    function frame(ts) {
      if (!on) return;
      if (!t0) t0 = ts;
      var p = ((ts - t0) / 7000) % 1,
        a = -Math.PI / 2 + p * Math.PI * 2;
      var x = CX + R * Math.cos(a),
        y = CY + R * Math.sin(a);
      if (+(hero.dataset.s || 0) >= 1) {
        // pasul 2: punctul sare din cerc, spre colț
        away = Math.min(1, away + 0.025);
      } else away = Math.max(0, away - 0.05);
      var e = away * away * (3 - 2 * away);
      x += e * (CX + 230 - x);
      y += e * (CY - 230 - y);
      run.setAttribute("cx", x.toFixed(1));
      run.setAttribute("cy", y.toFixed(1));
      dots.forEach(function (d) {
        d.c.classList.toggle("on", away < 0.5 && d.a <= p);
      });
      requestAnimationFrame(frame);
    }
    P.addEventListener("an:slide", function (ev) {
      var was = on;
      on = ev.detail.el === hero;
      if (on && !was) {
        t0 = 0;
        requestAnimationFrame(frame);
      }
    });
  })();

  // ---------- meme-urile: GIF-ul din img/meme/, altfel un emoji care se mișcă ----------
  var EXT = ["gif", "webp", "mp4"];
  $$(".meme[data-gif]").forEach(function (m) {
    var base = m.dataset.gif;
    var emo = document.createElement("span");
    emo.className = "emo";
    emo.setAttribute("aria-hidden", "true");
    emo.textContent = m.dataset.emo || "😄";
    m.insertBefore(emo, m.firstChild);
    m.classList.add("noimg");
    (function tryNext(k) {
      if (k >= EXT.length) return;
      var src = base + "." + EXT[k];
      if (EXT[k] === "mp4") {
        var v = document.createElement("video");
        v.muted = true;
        v.loop = true;
        v.autoplay = true;
        v.playsInline = true;
        v.setAttribute("playsinline", "");
        v.preload = "auto";
        v.addEventListener("loadeddata", function () {
          m.replaceChild(v, emo);
          m.classList.remove("noimg");
          var pr = v.play();
          if (pr && pr.catch) pr.catch(function () {});
        });
        v.addEventListener("error", function () {
          tryNext(k + 1);
        });
        v.src = src;
        return;
      }
      var img = new Image();
      img.alt = "";
      img.decoding = "async";
      img.onload = function () {
        m.replaceChild(img, emo);
        m.classList.remove("noimg");
      };
      img.onerror = function () {
        tryNext(k + 1);
      };
      img.src = src;
    })(0);
  });

  // ---------- codul QR de la final ----------
  (function () {
    var box = $("#an-qr");
    if (!box || typeof qrcode === "undefined") return;
    var q = qrcode(0, "M");
    q.addData("https://university.sorinarseni.com/anticipare.html");
    q.make();
    box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  })();

  // ---------- confetti când ajungi la final ----------
  (function () {
    var cv = $("#an-confetti"),
      fin = $("#an-final");
    if (!cv || !fin || reduce) return;
    var ctx = cv.getContext("2d"),
      parts = [],
      raf = 0;
    var COLS = ["#ffd23d", "#b6ec5a", "#b9a5ff", "#ff7a2f", "#4f8bff", "#111014"];
    function size() {
      var r = fin.getBoundingClientRect(),
        dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = r.width * dpr;
      cv.height = r.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function burst() {
      size();
      var W = cv.width / Math.min(2, devicePixelRatio || 1);
      parts = [];
      for (var i = 0; i < 170; i++) {
        parts.push({
          x: Math.random() * W,
          y: -20 - Math.random() * 300,
          vx: (Math.random() - 0.5) * 3,
          vy: 2 + Math.random() * 4,
          w: 7 + Math.random() * 8,
          h: 10 + Math.random() * 10,
          a: Math.random() * 6.3,
          va: (Math.random() - 0.5) * 0.3,
          c: COLS[i % COLS.length],
        });
      }
      cancelAnimationFrame(raf);
      var start = performance.now();
      (function frame(ts) {
        var H = cv.height / Math.min(2, devicePixelRatio || 1);
        ctx.clearRect(0, 0, cv.width, cv.height);
        var alive = false;
        parts.forEach(function (p) {
          p.vy += 0.06;
          p.x += p.vx + Math.sin(p.a) * 0.6;
          p.y += p.vy;
          p.a += p.va;
          if (p.y < H + 30) alive = true;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.a);
          ctx.fillStyle = p.c;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.a * 1.7)) + 2);
          ctx.restore();
        });
        if (alive && ts - start < 7000) raf = requestAnimationFrame(frame);
        else ctx.clearRect(0, 0, cv.width, cv.height);
      })(start);
    }
    P.addEventListener("an:slide", function (e) {
      if (e.detail.el === fin) setTimeout(burst, 350);
    });
  })();

  root.classList.add("an-ready");
  pick();
})();
