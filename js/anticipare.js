// Proiectul 11: Creativitatea în era anticipării (sesiune LTTi, AIESEC în Chișinău).
// Scenă fixă de 1920×1080, scalată pe orice ecran. Fiecare slide are animația lui de intrare
// și pașii lui (click / clicker / telecomandă): întâi întrebarea, la click răspunsul.
// Animațiile: GSAP (SplitText, Flip, DrawSVG, MotionPath, Physics2D, ScrambleText).
(function () {
  "use strict";
  if (!window.gsap) return;
  gsap.registerPlugin(SplitText, Flip, DrawSVGPlugin, MotionPathPlugin, Physics2DPlugin, ScrambleTextPlugin);

  var $ = function (s, r) {
    return (r || document).querySelector(s);
  };
  var $$ = function (s, r) {
    return [].slice.call((r || document).querySelectorAll(s));
  };
  var P = $("#p-an"),
    stage = $("#stage");
  if (!P || !stage) return;
  var slides = $$(".slide", stage),
    N = slides.length;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function pad(n) {
    return String(n).padStart(2, "0");
  }

  // ---------- scena se potrivește pe ecran ----------
  var SC = 1;
  function fit() {
    SC = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.transform =
      "translate(" + (innerWidth - 1920 * SC) / 2 + "px," + (innerHeight - 1080 * SC) / 2 + "px) scale(" + SC + ")";
  }
  fit();
  addEventListener("resize", fit);
  // un punct dintr-un element, în coordonatele scenei
  function at(el, fx, fy) {
    var r = el.getBoundingClientRect(),
      st = stage.getBoundingClientRect();
    return {
      x: (r.left - st.left) / SC + (r.width / SC) * (fx == null ? 0 : fx),
      y: (r.top - st.top) / SC + (r.height / SC) * (fy == null ? 0 : fy),
      w: r.width / SC,
      h: r.height / SC,
    };
  }

  // ---------- doodle-urile (desenate pe 120×120) ----------
  var IC = {
    factory:
      '<path d="M10 106H110"/><path d="M16 106V60L40 74V60L64 74V60L88 74V106"/><path d="M88 106V30H104V106"/><path d="M96 22c-9-5 5-11-1-19"/><path d="M28 90h12M52 90h12"/>',
    truck:
      '<path d="M8 30H70V84H8Z"/><path d="M70 46H92L110 66V84H70"/><path d="M78 52H90L100 66H78Z"/><circle cx="30" cy="88" r="10"/><circle cx="90" cy="88" r="10"/><path d="M-10 46H0M-14 62H0"/>',
    computer:
      '<rect x="14" y="22" width="92" height="62" rx="6"/><path d="M50 84V98H70V84"/><path d="M36 104H84"/><path d="M40 48c12-10 28-10 40 0"/><path d="M48 58c7-5 17-5 24 0"/><circle class="f" cx="60" cy="66" r="3"/>',
    target:
      '<circle cx="56" cy="64" r="44"/><circle cx="56" cy="64" r="28"/><circle cx="56" cy="64" r="12"/><path d="M56 64L104 16"/><path d="M104 16L88 18M104 16L102 32"/>',
    ball:
      '<circle cx="60" cy="52" r="40"/><path d="M28 100H92L84 114H36Z"/><path d="M42 92H78"/><path d="M48 32l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/><path d="M76 58l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>',
    phone:
      '<rect x="34" y="8" width="52" height="104" rx="10"/><path d="M52 18H68"/><circle cx="60" cy="98" r="4"/><circle cx="60" cy="56" r="12"/><path d="M60 56m-22 0a22 22 0 0 1 44 0"/>',
    buds:
      '<path d="M32 28c-12 0-20 10-20 21s8 19 20 19c7 0 10-5 10-5V34s-3-6-10-6z"/><path d="M38 64v34"/><path d="M88 28c12 0 20 10 20 21s-8 19-20 19c-7 0-10-5-10-5V34s3-6 10-6z"/><path d="M82 64v34"/><path d="M52 48c4 4 4 10 0 14M68 48c-4 4-4 10 0 14"/>',
    radio:
      '<rect x="10" y="40" width="100" height="62" rx="10"/><path d="M30 40L82 12"/><circle cx="40" cy="71" r="16"/><path d="M66 60H94M66 72H94M66 84H94"/>',
    money:
      '<path d="M44 18h32l-8 16H52z"/><path d="M52 34C26 46 16 74 22 90c4 12 16 18 38 18s34-6 38-18c6-16-4-44-30-56"/><path d="M60 56v36M70 62c-4-6-20-6-20 2s20 6 20 14-16 8-20 2"/>',
    laptop: '<rect x="22" y="22" width="76" height="52" rx="6"/><path d="M8 90H112L104 100H16Z"/><path d="M46 48l9 9 18-18"/>',
    bulb:
      '<path d="M60 12c-20 0-34 15-34 33 0 13 7 21 13 27 4 4 6 9 6 14h30c0-5 2-10 6-14 6-6 13-14 13-27 0-18-14-33-34-33z"/><path d="M46 98H74M50 108H70"/><path d="M60 86V62l-8-8M60 62l8-8"/>',
    flame:
      '<path d="M60 110c-24 0-38-16-38-36 0-22 18-30 22-52 12 8 18 20 18 30 4-6 6-12 6-18 14 10 30 26 30 42 0 20-14 34-38 34z"/><path d="M60 110c-10 0-16-7-16-16 0-10 8-14 12-24 10 8 20 16 20 26 0 8-6 14-16 14z"/>',
    hand: '<path d="M42 112c-10-8-16-20-18-34l-6-22c-2-6 6-10 10-4l8 16V26c0-8 10-8 10 0v32V16c0-8 10-8 10 0v42V22c0-8 10-8 10 0v38V34c0-8 10-8 10 0v44c0 16-6 26-14 34"/>',
    flask:
      '<path d="M46 12H74M50 12V44L18 98c-4 8 2 14 10 14H92c8 0 14-6 10-14L70 44V12"/><path d="M30 80H90"/><circle cx="50" cy="94" r="4"/><circle cx="68" cy="88" r="3"/>',
    spark:
      '<path d="M60 8C64 40 80 56 112 60C80 64 64 80 60 112C56 80 40 64 8 60C40 56 56 40 60 8Z"/><path d="M98 12l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>',
  };
  var STAR = '<svg viewBox="0 0 24 24"><path d="M12 0C13 7 17 11 24 12C17 13 13 17 12 24C11 17 7 13 0 12C7 11 11 7 12 0Z"/></svg>';

  // ---------- erele ----------
  var ERA = [
    { y: "1900", to: "→ 1960", n: "producție", name: "Era producției", c: "var(--or)", ic: "factory", pat: "radial-gradient(circle at 2px 2px, rgba(17,17,19,.2) 1.6px, transparent 2px) 0 0/1.25em 1.25em" },
    { y: "1960", to: "→ 1990", n: "distribuție", name: "Era distribuției", c: "var(--bl)", ic: "truck", pat: "repeating-linear-gradient(-45deg, rgba(17,17,19,.12) 0 .2em, transparent .2em 1em)" },
    { y: "1990", to: "→ 2010", n: "informație", name: "Era informației", c: "var(--li)", ic: "computer", pat: "linear-gradient(rgba(17,17,19,.13) 1px, transparent 1px) 0 0/1.4em 1.4em, linear-gradient(90deg, rgba(17,17,19,.13) 1px, transparent 1px) 0 0/1.4em 1.4em" },
    { y: "2010", to: "→ 2025", n: "consumator", name: "Era consumatorului", c: "var(--gr)", ic: "target", pat: "repeating-radial-gradient(circle at 50% 44%, rgba(17,17,19,.12) 0 .14em, transparent .14em 1.15em)" },
    { y: "2025", to: "→ ?", n: "anticipare", name: "Era anticipării", c: "var(--ye)", ic: "ball", pat: "repeating-conic-gradient(from 0deg at 50% 44%, rgba(17,17,19,.1) 0 6deg, transparent 6deg 18deg)" },
  ];

  // slide-urile erelor se construiesc din atributele lor
  $$(".slide.era").forEach(function (s) {
    var k = +s.dataset.era,
      e = ERA[k];
    s.style.setProperty("--c", e.c);
    var a = s.dataset.a.replace(/\[(.+?)\]/, '<span class="hl" style="--hc: var(--c)">$1</span>');
    var cc = s.dataset.who === "coloana dreaptă" ? "var(--ye)" : "var(--li)";
    var html =
      '<p class="lbl e-lab"><span>Era</span><b>' + pad(k + 1) + ' / 05</b><span class="e-nm">???</span></p>' +
      '<div class="e-yr"><div class="odo" data-y="' + e.y + (k === 4 ? "+" : "") + '"></div><span class="e-to">' + e.to + "</span></div>" +
      '<p class="e-q" data-words>' + s.dataset.q + "</p>" +
      '<div class="e-ans" data-step="1"><span class="lbl">Răspuns</span><p>' + a + "</p></div>" +
      '<div class="acard back" data-era="' + k + '" data-flip-id="c' + k + '"></div>' +
      '<figure class="meme" data-step="1" data-gif="' + s.dataset.meme + '" style="--mc: var(--c); --r: 8deg">' +
      '<figcaption class="mt">' + s.dataset.mt + '</figcaption><figcaption class="mb">' + s.dataset.mb + "</figcaption></figure>" +
      '<div class="cur" data-cur="' + s.dataset.who + '" style="--cc: ' + cc + '"></div>';
    s.insertAdjacentHTML("afterbegin", html);
  });

  // cardurile-poster
  $$(".acard").forEach(function (el) {
    var k = +el.dataset.era,
      e = ERA[k],
      yr = e.y + (k === 4 ? "+" : "");
    el.style.setProperty("--c", e.c);
    el.style.setProperty("--pat", e.pat);
    el.innerHTML =
      '<div class="acard-in"><div class="cf"><span class="cf-y">' + yr + '</span>' +
      '<svg class="doodle" viewBox="0 0 120 120">' + IC[e.ic] + '</svg><span class="cf-t">' + e.n + "</span></div>" +
      '<div class="cb"><i>' + yr + "</i><b>?</b><span>ghiciți</span></div></div>";
    gsap.set($(".acard-in", el), { rotationY: el.classList.contains("back") ? 180 : 0 });
  });

  // odometrul anilor: fiecare cifră e o bandă 0–9 (de trei ori, ca să se poată învârti)
  $$(".odo").forEach(function (o) {
    o.innerHTML = o.dataset.y
      .split("")
      .map(function (ch) {
        if (!/\d/.test(ch)) return '<span class="plus">' + ch + "</span>";
        var s = "";
        for (var r = 0; r < 3; r++) for (var d = 0; d < 10; d++) s += "<i>" + d + "</i>";
        return '<span class="dg" data-d="' + ch + '"><span>' + s + "</span></span>";
      })
      .join("");
  });

  // iconițe și cursoare
  $$(".ic[data-ic]").forEach(function (el) {
    el.innerHTML = IC[el.dataset.ic] || "";
  });
  $$(".cur").forEach(function (el) {
    el.innerHTML = '<svg viewBox="0 0 30 30"><path d="M4 2L4 25L10 19L14.5 28L18.5 26L14 17L22 17Z"/></svg><span>' + el.dataset.cur + "</span>";
  });

  // tastatura care cade (slide-ul cu tehnologia)
  (function () {
    var k = $("#an-tech .kbd");
    if (!k) return;
    var NS = "http://www.w3.org/2000/svg",
      rows = [10, 9, 7],
      W = 54,
      G = 10;
    k.setAttribute("viewBox", "0 0 640 270");
    rows.forEach(function (n, r) {
      var x0 = (640 - (n * W + (n - 1) * G)) / 2;
      for (var j = 0; j < n; j++) {
        var re = document.createElementNS(NS, "rect");
        re.setAttribute("x", x0 + j * (W + G));
        re.setAttribute("y", 10 + r * (W + G));
        re.setAttribute("width", W);
        re.setAttribute("height", W);
        re.setAttribute("rx", 12);
        k.appendChild(re);
      }
    });
    var sp = document.createElementNS(NS, "rect");
    sp.setAttribute("x", 170);
    sp.setAttribute("y", 10 + 3 * (W + G));
    sp.setAttribute("width", 300);
    sp.setAttribute("height", W);
    sp.setAttribute("rx", 12);
    sp.setAttribute("class", "kb");
    k.appendChild(sp);
  })();

  // banda care curge
  $$(".marq-in").forEach(function (m) {
    var w = ["imprevizibil", "nou", "neanticipat", "fără rețetă", "curaj", "experiment", "creativitate"];
    var one = w
      .map(function (t) {
        return "<span>" + t + STAR + "</span>";
      })
      .join("");
    m.innerHTML = one + one + one;
  });

  // Hero's Journey: 8 etape pe cerc + drumul pe care merge punctul
  (function () {
    var svg = $("#an-cinema .hj");
    if (!svg) return;
    var NS = "http://www.w3.org/2000/svg",
      g = $(".hj-st", svg),
      CX = 380,
      CY = 380,
      R = 250;
    var ST = ["Lumea obișnuită", "Chemarea", "Mentorul", "Pragul", "Încercările", "Criza", "Recompensa", "Întoarcerea"];
    ST.forEach(function (name, j) {
      var a = -Math.PI / 2 + (j / ST.length) * Math.PI * 2;
      var gg = document.createElementNS(NS, "g");
      var c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", (CX + R * Math.cos(a)).toFixed(1));
      c.setAttribute("cy", (CY + R * Math.sin(a)).toFixed(1));
      c.setAttribute("r", 15);
      var t = document.createElementNS(NS, "text");
      var lx = CX + (R + 40) * Math.cos(a),
        ly = CY + (R + 40) * Math.sin(a) + 8;
      t.setAttribute("x", lx.toFixed(1));
      t.setAttribute("y", ly.toFixed(1));
      t.setAttribute("text-anchor", Math.abs(Math.cos(a)) < 0.2 ? "middle" : Math.cos(a) > 0 ? "start" : "end");
      t.textContent = name;
      gg.appendChild(c);
      gg.appendChild(t);
      gg.dataset.a = j / ST.length;
      g.appendChild(gg);
    });
    var p = document.createElementNS(NS, "path");
    p.setAttribute("id", "hj-path");
    p.setAttribute("d", "M" + CX + "," + (CY - R) + " A" + R + "," + R + " 0 1,1 " + (CX - 0.01) + "," + (CY - R));
    p.setAttribute("fill", "none");
    svg.insertBefore(p, svg.firstChild);
  })();

  // codul QR de la final
  (function () {
    var box = $("#f-qr");
    if (!box || typeof qrcode === "undefined") return;
    var q = qrcode(0, "M");
    q.addData("https://university.sorinarseni.com/anticipare.html");
    q.make();
    box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  })();

  // ---------- GIF-urile (de pe GIPHY), cu fișiere locale ca rezervă ----------
  var GIFS = window.AN_GIFS || {};
  function gifSrc(v) {
    if (!v) return null;
    return /^https?:/.test(v) ? v : "https://media.giphy.com/media/" + v + "/giphy.mp4";
  }
  $$("[data-gif]").forEach(function (box) {
    var key = box.dataset.gif,
      list = [],
      g = gifSrc(GIFS[key]);
    if (g) list.push(g);
    ["mp4", "gif", "webp"].forEach(function (x) {
      list.push("img/meme/" + key + "." + x);
    });
    (function tryNext(k) {
      if (k >= list.length) {
        box.classList.add("no-gif");
        return;
      }
      var src = list[k],
        el;
      if (/\.mp4(\?|$)/.test(src)) {
        el = document.createElement("video");
        el.muted = el.loop = el.autoplay = el.playsInline = true;
        el.setAttribute("muted", "");
        el.setAttribute("playsinline", "");
        el.preload = "auto";
        el.addEventListener("loadeddata", function () {
          box.classList.add("has-gif");
          var pr = el.play();
          if (pr && pr.catch) pr.catch(function () {});
        });
      } else {
        el = new Image();
        el.alt = "";
        el.onload = function () {
          box.classList.add("has-gif");
        };
      }
      el.className = "gif";
      el.addEventListener("error", function () {
        el.remove();
        tryNext(k + 1);
      });
      box.insertBefore(el, box.firstChild);
      el.src = src;
    })(0);
  });

  // ---------- bucăți de animație folosite peste tot ----------
  var SPLIT = new Map();
  function split(el) {
    if (!SPLIT.has(el)) {
      var isHead = el.hasAttribute("data-split");
      SPLIT.set(el, new SplitText(el, isHead ? { type: "lines,words", mask: "lines", linesClass: "ln" } : { type: "words" }));
    }
    return SPLIT.get(el);
  }
  // titlurile urcă din mască, cuvânt cu cuvânt
  function rise(el, d) {
    var w = split(el).words;
    return gsap.fromTo(
      w,
      { yPercent: 145, rotation: 5 },
      { yPercent: 0, rotation: 0, duration: 1, ease: "power4.out", stagger: d || 0.045 },
    );
  }
  // textul „se citește”: cuvintele se aprind pe rând, ca în referință
  function read(el, dur) {
    var w = split(el).words;
    return gsap.fromTo(
      w,
      { opacity: 0.14 },
      { opacity: 1, duration: 0.25, ease: "none", stagger: (dur || 1.6) / Math.max(1, w.length) },
    );
  }
  function draw(els, dur, st) {
    return gsap.fromTo(els, { drawSVG: "0%" }, { drawSVG: "100%", duration: dur || 0.9, ease: "power2.inOut", stagger: st || 0.06 });
  }
  function fadeUp(els, y, st) {
    return gsap.fromTo(els, { autoAlpha: 0, y: y == null ? 30 : y }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: st || 0.08 });
  }
  // meme-ul „se lipește” pe slide, ca un sticker
  function slap(m) {
    var tl = gsap.timeline();
    var r = parseFloat(getComputedStyle(m).getPropertyValue("--r")) || 0;
    tl.fromTo(m, { autoAlpha: 0, scale: 1.9, rotation: r + 22 }, { autoAlpha: 1, scale: 1, rotation: r, duration: 0.55, ease: "back.out(2.2)" });
    tl.fromTo($$("figcaption", m), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.12 }, 0.25);
    return tl;
  }
  function hl(el) {
    return gsap.fromTo(el, { "--hs": "0%" }, { "--hs": "100%", duration: 0.8, ease: "power2.inOut" });
  }
  // cursorul cu nume zboară până la un punct, apoi „tremură” ușor, ca un om care ține mouse-ul
  function cursor(tl, idle, el, pt, from, t) {
    if (!el) return;
    tl.fromTo(
      el,
      { x: from[0], y: from[1], autoAlpha: 0 },
      { x: pt.x - 4, y: pt.y - 2, autoAlpha: 1, duration: 1.2, ease: "power3.out" },
      t,
    );
    idle.push(
      gsap.to(el, { x: "+=10", y: "+=7", duration: 1.7, ease: "sine.inOut", yoyo: true, repeat: -1, delay: (t || 0) + 1.25 }),
    );
  }
  function moveCursor(el, pt, dur) {
    gsap.killTweensOf(el);
    return gsap.to(el, { x: pt.x - 4, y: pt.y - 2, duration: dur || 0.9, ease: "power3.inOut" });
  }
  function float(els, amp, dur) {
    return gsap.to(els, {
      y: "-=" + (amp || 12),
      duration: dur || 2.2,
      ease: "sine.inOut",
      yoyo: true,
      repeat: -1,
      stagger: { each: 0.3, from: "random" },
    });
  }

  // ---------- fiecare slide: intrarea (tl), pașii (steps) și mișcările continue (idle) ----------
  var A = {};

  A["an-titlu"] = function (s, c) {
    var tl = gsap.timeline(),
      idle = [];
    var cards = $$(".acard", s),
      word = $(".t-h .ser", s);
    var pt = at(word, 0.96, 0.95);
    var F = [
      { x: -470, y: 92, r: -17 },
      { x: -236, y: 24, r: -8 },
      { x: 0, y: 0, r: 0 },
      { x: 236, y: 24, r: 8 },
      { x: 470, y: 92, r: 17 },
    ];
    gsap.set(cards, { zIndex: function (j) { return 3 - Math.abs(j - 2); } });
    tl.add(fadeUp($(".t-lbl", s), 16), 0.05);
    tl.add(rise($(".t-h", s)), 0.12);
    tl.add(read($(".t-sub", s), 1.1), 0.8);
    tl.fromTo(
      cards,
      { x: 0, y: 560, rotation: 0, scale: 0.86 },
      {
        x: function (j) { return F[j].x; },
        y: function (j) { return F[j].y; },
        rotation: function (j) { return F[j].r; },
        scale: 1,
        duration: 1.3,
        ease: "back.out(1.3)",
        stagger: { each: 0.07, from: "center" },
      },
      0.45,
    );
    idle.push(gsap.to(cards, { y: "-=16", duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: { each: 0.3, from: "center" }, delay: 2 }));
    cursor(tl, idle, $('.cur[data-cur="Sorin"]', s), pt, [2050, 160], 1.4);
    cursor(tl, idle, $('.cur[data-cur="voi"]', s), { x: 620, y: 700 }, [-160, 1000], 1.8);
    return { tl: tl, idle: idle };
  };

  A["an-nebun"] = function (s) {
    var tl = gsap.timeline(),
      idle = [];
    // cuvântul „nebună” (după SplitText, literele lui stau în cuvintele împărțite)
    var w = split($(".n-h", s)).words.filter(function (x) { return /nebun/.test(x.textContent); })[0] || $(".n-word", s),
      r = at(w),
      sc = $(".scrib", s);
    gsap.set(sc, { left: r.x - 44, top: r.y - 10, width: r.w + 88, height: r.h + 26 });
    var bubs = $$(".gb", s),
      pills = $$(".pill", s);
    tl.add(rise($(".n-h", s)), 0.12);
    tl.add(draw($("path", sc), 0.9), 1.1);
    tl.fromTo(bubs, { scale: 0, rotation: -30 }, { scale: 1, rotation: 0, duration: 0.9, ease: "back.out(1.9)", stagger: { each: 0.1, from: "random" } }, 0.5);
    idle.push(float(bubs, 16, 2.6));
    tl.add(fadeUp(pills, 20, 0.12), 1.3);
    var L = at(pills[0], 0.85, 0.85),
      R = at(pills[1], 0.85, 0.85);
    cursor(tl, idle, $('.cur[data-cur="coloana stângă"]', s), L, [-200, 1100], 1.7);
    cursor(tl, idle, $('.cur[data-cur="coloana dreaptă"]', s), R, [2100, 1100], 1.9);
    var m = $(".meme", s);
    gsap.set(m, { autoAlpha: 0 });
    var st1 = gsap.timeline({ paused: true }).add(slap(m));
    return { tl: tl, idle: idle, steps: [st1] };
  };

  A["an-eu"] = function (s) {
    var tl = gsap.timeline(),
      idle = [];
    var rows = $$(".e-rows li", s),
      cards = $$(".bbk", s),
      caps = $$(".bbk figcaption", s),
      cur = $(".cur", s);
    tl.add(rise($(".e-h", s)), 0.1);
    rows.forEach(function (li, j) {
      var t0 = 0.6 + j * 0.2;
      tl.fromTo(li, { "--ln": 0 }, { "--ln": 1, duration: 0.9, ease: "power3.inOut" }, t0);
      tl.fromTo(li.children, { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.06 }, t0 + 0.15);
    });
    // brandbook-urile vin ca două carduri aruncate pe masă
    tl.fromTo(
      cards,
      { x: 900, y: 260, rotation: function (j) { return j ? 28 : 18; }, autoAlpha: 0 },
      { x: 0, y: 0, rotation: function (j) { return j ? 2 : -3; }, autoAlpha: 1, duration: 1.2, ease: "power3.out", stagger: 0.22 },
      0.5,
    );
    // poza lui Sorin cade ca un polaroid lipit pe masă
    var pic = $(".me-pic", s);
    tl.fromTo(pic, { autoAlpha: 0, y: -260, rotation: -24 }, { autoAlpha: 1, y: 0, rotation: 5, duration: 1.1, ease: "back.out(1.5)" }, 0.9);
    idle.push(gsap.to(pic, { rotation: 3, duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 2.2 }));
    tl.fromTo(caps, { autoAlpha: 0, scale: 0.4, rotation: -8 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.6, ease: "back.out(2.4)", stagger: 0.2 }, 1.5);
    // plutesc împreună, ca să nu se apropie unul de altul
    idle.push(gsap.to(cards, { y: "-=10", duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 2 }));
    // cursorul „Sorin” arată întâi spre ARSENI, apoi spre MEDIYEAH
    var c0 = cards[0],
      c1 = cards[1],
      pa = { x: c0.offsetLeft + c0.offsetWidth * 0.88, y: c0.offsetTop + c0.offsetWidth * 0.2 },
      pm = { x: c1.offsetLeft + c1.offsetWidth * 0.62, y: c1.offsetTop + c1.offsetWidth * 0.4 };
    cursor(tl, idle, cur, pa, [2100, 120], 1.4);
    tl.add(function () {
      gsap.killTweensOf(cur);
      idle.push(gsap.to(cur, { x: pm.x - 4, y: pm.y - 2, duration: 1.1, ease: "power3.inOut", delay: 1.2 }));
      idle.push(gsap.fromTo(cur, { x: pm.x - 4, y: pm.y - 2 }, { x: pm.x + 6, y: pm.y + 5, duration: 1.7, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 2.3, immediateRender: false }));
    }, 2.7);
    var m = $(".meme", s);
    gsap.set(m, { autoAlpha: 0 });
    return { tl: tl, idle: idle, steps: [gsap.timeline({ paused: true }).add(slap(m))] };
  };

  // obiectivele sesiunii: trei carduri aruncate pe masă + traseul
  A["an-obiective"] = function (s) {
    var tl = gsap.timeline(),
      idle = [];
    var cards = $$(".ob-c", s);
    tl.add(rise($(".ob-h", s)), 0.1);
    tl.fromTo(
      cards,
      { autoAlpha: 0, y: 320, rotation: function (j) { return [16, -12, 14][j]; } },
      { autoAlpha: 1, y: 0, rotation: function (j) { return [-3, 2, -2][j]; }, duration: 0.9, ease: "back.out(1.5)", stagger: 0.16 },
      0.5,
    );
    tl.fromTo($$(".ob-c b", s), { yPercent: 70, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.6, ease: "power3.out", stagger: 0.16 }, 0.8);
    tl.fromTo($$(".ob-path > *", s), { autoAlpha: 0, x: -30 }, { autoAlpha: 1, x: 0, duration: 0.5, ease: "power3.out", stagger: 0.08 }, 1.5);
    idle.push(gsap.to(cards, { y: "-=8", duration: 3, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: 0.4, delay: 2.2 }));
    return { tl: tl, idle: idle };
  };

  A["an-ere"] = function (s, c) {
    var tl = gsap.timeline(),
      idle = [];
    var cards = $$(".acard", s),
      yrs = $$(".r-slot b", s);
    gsap.set(cards, { rotation: function (j) { return [-4, 3, -2, 4, -3][j]; } });
    $$(".acard-in", s).forEach(function (ci) { gsap.set(ci, { rotationY: 180 }); });
    tl.add(rise($(".r-h", s)), 0.12);
    tl.add(draw($(".r-line path", s), 1.4), 0.6);
    var fresh = cards.filter(function (k) { return !c.flipped[k.dataset.flipId]; });
    tl.fromTo(fresh, { y: -900, rotation: function () { return gsap.utils.random(-40, 40); } }, { y: 0, rotation: function (j) { return [-4, 3, -2, 4, -3][cards.indexOf(fresh[j])]; }, duration: 1.1, ease: "back.out(1.4)", stagger: 0.1 }, 0.7);
    yrs.forEach(function (b, j) {
      var t = b.textContent;
      tl.fromTo(b, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 1.3 + j * 0.1);
      tl.to(b, { duration: 0.9, scrambleText: { text: t, chars: "0123456789", speed: 0.6 } }, 1.3 + j * 0.1);
    });
    tl.add(fadeUp($$(".r-rules span", s), 20, 0.12), 2);
    idle.push(gsap.to(cards, { rotation: "+=2", duration: 1.8, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: { each: 0.25, from: "random" }, delay: 2.2 }));
    return { tl: tl, idle: idle };
  };

  // odometrul se învârte până la anul erei (de la anul erei de dinainte, dacă vii de acolo)
  function roll(odo, fromY, dly) {
    var tl = gsap.timeline({ delay: dly || 0 });
    var dg = $$(".dg", odo),
      f = (fromY || "0000").replace(/\D/g, "").padEnd(4, "0");
    dg.forEach(function (d, j) {
      var to = +d.dataset.d,
        st = $("span", d),
        a = +f[j] || 0;
      tl.fromTo(st, { yPercent: -(a * 100) / 30 }, { yPercent: -((20 + to) * 100) / 30, duration: 1.6 + j * 0.18, ease: "power4.inOut" }, 0);
    });
    return tl;
  }

  function eraSlide(s, c) {
    var k = +s.dataset.era,
      e = ERA[k];
    var tl = gsap.timeline(),
      idle = [];
    var card = $(".acard", s),
      ci = $(".acard-in", card),
      q = $(".e-q", s),
      ans = $(".e-ans", s),
      m = $(".meme", s),
      nm = $(".e-nm", s),
      cur = $(".cur", s),
      plus = $(".odo .plus", s);
    var prev = c.prevEl && c.prevEl.classList.contains("era") ? ERA[+c.prevEl.dataset.era].y : "0000";
    gsap.set(card, { rotation: -4 });
    gsap.set(ci, { rotationY: 180 });
    gsap.set([ans, m], { autoAlpha: 0 });
    nm.textContent = "???";
    tl.add(fadeUp($(".e-lab", s), 14), 0.05);
    tl.add(roll($(".odo", s), prev), 0.05);
    if (plus) tl.fromTo(plus, { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 0.6, ease: "back.out(2.4)" }, 1.4);
    tl.fromTo($(".e-to", s), { autoAlpha: 0, x: -30 }, { autoAlpha: 1, x: 0, duration: 0.8, ease: "power3.out" }, 1.1);
    tl.fromTo(q, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out" }, 0.5);
    tl.add(read(q, 2.2), 0.6);
    if (!c.flipped[card.dataset.flipId]) {
      tl.fromTo(card, { x: 700, y: -60, rotation: 24, autoAlpha: 0 }, { x: 0, y: 0, rotation: -4, autoAlpha: 1, duration: 1.2, ease: "power3.out" }, 0.15);
    }
    idle.push(gsap.to(card, { y: "-=14", rotation: "+=1.5", duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 1.6 }));
    // cursorul coloanei care răspunde stă lângă „→ 1960”, în spațiul liber de sub an
    var tp = at($(".e-to", s), 1, 0.35);
    cursor(tl, idle, cur, { x: tp.x + 34, y: tp.y }, [s.dataset.who === "coloana dreaptă" ? 2100 : -200, 1150], 1.2);

    var st = gsap.timeline({ paused: true });
    st.to(card, { scale: 1.07, duration: 0.3, ease: "power2.out" }, 0)
      .to(ci, { rotationY: 0, duration: 1, ease: "power3.inOut" }, 0.05)
      .to(card, { scale: 1, duration: 0.5, ease: "back.out(2)" }, 0.75)
      .add(draw($$(".cf .doodle > *", card), 1, 0.05), 0.55)
      .to(nm, { duration: 0.9, scrambleText: { text: e.name, chars: "abcdefghijklmnopqrstuvwxyz", speed: 0.5 } }, 0.2)
      .fromTo(ans, { autoAlpha: 0, y: 34 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out" }, 0.4)
      .add(hl($(".hl", ans)), 0.9)
      .add(slap(m), 1.05)
      .add(function () {
        // cursorul se mută lângă eticheta „Răspuns”, ca să nu acopere textul
        var lb = $(".lbl", ans);
        moveCursor(cur, { x: ans.offsetLeft + lb.offsetLeft + lb.offsetWidth + 22, y: ans.offsetTop + lb.offsetTop - 30 }, 0.9);
      }, 0.3);
    return { tl: tl, idle: idle, steps: [st] };
  }
  ["an-era1", "an-era2", "an-era3", "an-era4", "an-era5"].forEach(function (id) {
    A[id] = eraSlide;
  });

  A["an-reteta"] = function (s, c) {
    var tl = gsap.timeline(),
      idle = [];
    var cards = $$(".acard", s),
      caps = $$(".rc-it > span", s),
      none = $(".rc-none .acard", s),
      punch = $(".rc-punch", s),
      m = $(".meme", s),
      mq = $(".marq", s);
    gsap.set(cards, { rotation: function (j) { return [-3, 2, -2, 3, -4][j]; } });
    $$(".acard-in", s).forEach(function (ci) { gsap.set(ci, { rotationY: 0 }); });
    gsap.set([punch, m, mq], { autoAlpha: 0 });
    tl.add(rise($(".rc-h", s)), 0.1);
    var fresh = cards.filter(function (k) { return !c.flipped[k.dataset.flipId]; });
    tl.fromTo(fresh, { x: -1500, rotation: -30 }, { x: 0, rotation: function (j) { return [-3, 2, -2, 3, -4][cards.indexOf(fresh[j])]; }, duration: 1.2, ease: "power4.out", stagger: { each: 0.08, from: "end" } }, 0.25);
    tl.add(fadeUp(caps, 20, 0.08), 1.1);
    idle.push(gsap.to(none, { rotation: "+=4", duration: 0.09, yoyo: true, repeat: 5, repeatDelay: 0, ease: "none", repeatRefresh: false, delay: 2 }));
    idle.push(gsap.timeline({ repeat: -1, repeatDelay: 2.4, delay: 3 }).to(none, { rotation: "+=4", duration: 0.08, yoyo: true, repeat: 5, ease: "none" }));
    idle.push(gsap.to($(".marq-in", s), { xPercent: -33.333, duration: 22, ease: "none", repeat: -1 }));
    var st = gsap.timeline({ paused: true });
    st.fromTo(punch, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0)
      .add(read(punch, 1.1), 0)
      .add(slap(m), 0.5)
      .fromTo(mq, { autoAlpha: 0, yPercent: 160 }, { autoAlpha: 1, yPercent: 0, duration: 0.9, ease: "power3.out" }, 0.3);
    return { tl: tl, idle: idle, steps: [st] };
  };

  A["an-cinema"] = function (s) {
    var tl = gsap.timeline(),
      idle = [];
    var ask = $(".c-ask", s),
      ans = $(".c-ans", s),
      m = $(".meme", s),
      hj = $(".hj", s),
      ring = $(".hj-ring", s),
      stg = $$(".hj-st g", s),
      run = $(".hj-run", s),
      mid = $(".hj-mid", s),
      sub = $(".hj-sub", s),
      cur = $(".cur", s);
    var ap = at(ask, 0.9, 0.05);
    gsap.set([ans, m], { autoAlpha: 0 });
    gsap.set(stg, { x: 0, y: 0, rotation: 0, autoAlpha: 1 });
    gsap.set(run, { autoAlpha: 1, scale: 1 });
    mid.textContent = "Hero’s Journey";
    $$("circle", hj).forEach(function (ci) { ci.classList.remove("on"); });
    tl.add(rise($(".c-h", s)), 0.1);
    tl.fromTo(ask, { autoAlpha: 0, scale: 0.9, rotation: -2 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.8, ease: "back.out(1.6)" }, 0.7);
    tl.add(read($("p", ask), 1.6), 0.9);
    tl.fromTo(ring, { scale: 0.4, rotation: -120, autoAlpha: 0, transformOrigin: "50% 50%" }, { scale: 1, rotation: 0, autoAlpha: 1, duration: 1.3, ease: "power3.out" }, 0.4);
    tl.fromTo(stg, { scale: 0, autoAlpha: 0, transformOrigin: "50% 50%" }, { scale: 1, autoAlpha: 1, duration: 0.6, ease: "back.out(2)", stagger: 0.08 }, 0.9);
    tl.fromTo([mid, sub], { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.1 }, 1.3);
    cursor(tl, idle, cur, ap, [2100, 1100], 1.5);
    // punctul merge pe cerc la nesfârșit și aprinde etapele
    var loop = gsap.to(run, {
      motionPath: { path: "#hj-path", align: "#hj-path", alignOrigin: [0.5, 0.5] },
      duration: 7,
      ease: "none",
      repeat: -1,
      delay: 1.4,
      onUpdate: function () {
        var p = this.progress();
        stg.forEach(function (g) {
          $("circle", g).classList.toggle("on", +g.dataset.a <= p + 0.001);
        });
      },
    });
    idle.push(loop);
    var st = gsap.timeline({ paused: true });
    st.add(function () { loop.pause(); }, 0)
      .to(run, { x: "+=460", y: "-=420", scale: 2, duration: 0.9, ease: "power3.in" }, 0)
      .to(run, { autoAlpha: 0, duration: 0.2 }, 0.8)
      .to(stg, {
        physics2D: { velocity: function () { return gsap.utils.random(300, 700); }, angle: function () { return gsap.utils.random(-160, -20); }, gravity: 1400 },
        rotation: function () { return gsap.utils.random(-120, 120); },
        autoAlpha: 0,
        duration: 1.6,
        ease: "none",
        stagger: 0.03,
      }, 0.15)
      .to(ring, { scale: 1.25, autoAlpha: 0, duration: 0.9, ease: "power2.in" }, 0.2)
      .to(sub, { autoAlpha: 0, duration: 0.3 }, 0.2)
      .to(mid, { duration: 0.8, scrambleText: { text: "plot twist!", chars: "!?#%&", speed: 0.6 } }, 0.5)
      .fromTo(mid, { scale: 1, transformOrigin: "50% 50%" }, { scale: 1.6, duration: 0.6, ease: "back.out(2)" }, 0.7)
      .fromTo(ans, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out" }, 0.4)
      .add(hl($(".hl", ans)), 0.9)
      .add(slap(m), 1.1);
    return { tl: tl, idle: idle, steps: [st] };
  };

  A["an-tech"] = function (s) {
    var tl = gsap.timeline(),
      idle = [];
    var q = $(".bub.q", s),
      ty = $(".bub.typing", s),
      an = $(".bub.ans", s),
      keys = $$(".kbd rect", s),
      pio = $(".pio", s),
      m = $(".meme", s);
    gsap.set(keys, { x: 0, y: 0, rotation: 0, autoAlpha: 1 });
    gsap.set([pio, m], { autoAlpha: 0 });
    gsap.set(an, { display: "none" });
    gsap.set(ty, { display: "flex" });
    tl.add(rise($(".tc-h", s)), 0.1);
    tl.add(fadeUp($(".chat .chat-k", s), 14), 0.5);
    tl.fromTo(q, { autoAlpha: 0, scale: 0.6, transformOrigin: "0% 100%" }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: "back.out(2)" }, 0.7);
    tl.fromTo(ty, { autoAlpha: 0, scale: 0.6, transformOrigin: "100% 100%" }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: "back.out(2)" }, 1.2);
    tl.fromTo($$("i", ty), { y: 0 }, { y: -10, duration: 0.3, yoyo: true, repeat: 5, stagger: 0.1, ease: "sine.inOut" }, 1.3);
    tl.add(function () {
      gsap.set(ty, { display: "none" });
      gsap.set(an, { display: "block" });
    }, 3.1);
    tl.fromTo(an, { autoAlpha: 0, scale: 0.6, transformOrigin: "100% 100%" }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: "back.out(2)", immediateRender: false }, 3.1);
    tl.fromTo(keys, { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.4, ease: "back.out(2.4)", stagger: { each: 0.018, from: "random" } }, 0.8);
    var st = gsap.timeline({ paused: true });
    st.to(keys, {
      physics2D: { velocity: function () { return gsap.utils.random(250, 650); }, angle: function () { return gsap.utils.random(-150, -30); }, gravity: 2200 },
      rotation: function () { return gsap.utils.random(-260, 260); },
      duration: 1.8,
      ease: "none",
      stagger: { each: 0.01, from: "random" },
    }, 0)
      .to(keys, { autoAlpha: 0, duration: 0.4, stagger: 0.005 }, 1.3)
      .fromTo(pio, { autoAlpha: 0, x: 380, rotation: 8 }, { autoAlpha: 1, x: 0, rotation: 0, duration: 1, ease: "power4.out" }, 0.25)
      .add(draw($$(".pio .ic > *", s), 0.9, 0.04), 0.7)
      .add(fadeUp($$(".pio-it, .pio-n", s), 24, 0.12), 0.6)
      .add(slap(m), 1.2);
    return { tl: tl, idle: idle, steps: [st] };
  };

  A["an-muzica"] = function (s) {
    var tl = gsap.timeline(),
      idle = [];
    var radio = $(".radio", s),
      t = $("#radio-t"),
      bars = $$(".eq i", s),
      ph = $(".phone", s),
      feed = $(".ph-feed", s),
      cd = $("#ph-cd"),
      mn = $(".m-n", s),
      m = $(".meme", s);
    gsap.set([ph, mn, m], { autoAlpha: 0 });
    s._loops = false;
    t.textContent = "0:00";
    tl.add(rise($(".m-h", s)), 0.1);
    tl.fromTo(radio, { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: "power3.out" }, 0.5);
    tl.add(draw($$(".radio .ic > *", s), 1, 0.06), 0.8);
    var o = { v: 0 };
    tl.to(o, { v: 239, duration: 2, ease: "power2.inOut", onUpdate: function () { var v = Math.round(o.v); t.textContent = Math.floor(v / 60) + ":" + pad(v % 60); } }, 0.9);
    tl.fromTo(bars, { scaleY: 0 }, { scaleY: function () { return gsap.utils.random(0.25, 1); }, duration: 0.6, ease: "back.out(2)", stagger: 0.04 }, 1);
    bars.forEach(function (b, j) {
      idle.push(gsap.to(b, { scaleY: function () { return gsap.utils.random(0.15, 1); }, duration: gsap.utils.random(0.25, 0.5), ease: "sine.inOut", repeat: -1, repeatRefresh: true, yoyo: true, delay: 1.8 + j * 0.03 }));
    });
    var st = gsap.timeline({ paused: true });
    st.fromTo(ph, { autoAlpha: 0, y: 700, rotation: -8 }, { autoAlpha: 1, y: 0, rotation: 0, duration: 1.1, ease: "power4.out" }, 0)
      .fromTo(mn, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out" }, 0.5)
      .add(hl($(".hl", mn)), 1)
      .add(slap(m), 1.2)
      .add(function () {
        if (s._loops) return;
        s._loops = true;
        var c7 = { n: 7 };
        idle.push(gsap.fromTo(feed, { y: 0 }, { y: -222 * 5, duration: 9, ease: "none", repeat: -1 }));
        idle.push(gsap.fromTo(c7, { n: 7 }, { n: 0, duration: 7, ease: "none", repeat: -1, onUpdate: function () { cd.textContent = Math.ceil(c7.n); } }));
      }, 0.6);
    return { tl: tl, idle: idle, steps: [st] };
  };

  A["an-sansa"] = function (s) {
    var tl = gsap.timeline(),
      idle = [];
    var old = $$(".s-old .s-it", s),
      nw = $(".s-new", s),
      strikes = $$(".strike path", s),
      me = $(".s-me", s),
      m = $(".meme", s);
    gsap.set([nw, m, me], { autoAlpha: 0 });
    gsap.set(strikes, { drawSVG: "0%" });
    gsap.set($$("b", s), { opacity: 1 });
    tl.add(rise($(".s-h", s)), 0.1);
    tl.add(fadeUp($(".s-old .lbl", s), 14), 0.5);
    tl.fromTo(old, { autoAlpha: 0, x: -80 }, { autoAlpha: 1, x: 0, duration: 0.8, ease: "power3.out", stagger: 0.15 }, 0.6);
    tl.add(draw($$(".s-old .ic > *", s), 1, 0.03), 0.8);
    var st1 = gsap.timeline({ paused: true });
    st1.to(strikes, { drawSVG: "100%", duration: 0.45, ease: "power2.inOut", stagger: 0.22 }, 0)
      .to($$(".s-old b", s), { opacity: 0.35, duration: 0.3, stagger: 0.22 }, 0.2)
      .fromTo(nw, { autoAlpha: 0, x: 300, rotation: 6 }, { autoAlpha: 1, x: 0, rotation: 0, duration: 1, ease: "power4.out" }, 0.6)
      .add(fadeUp($$(".s-new .s-it", s), 24, 0.14), 0.9)
      .add(draw($$(".s-new .ic > *", s), 0.9, 0.03), 1)
      .add(slap(m), 1.4);
    var st2 = gsap.timeline({ paused: true });
    st2.fromTo(me, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0).add(read(me, 1.2), 0);
    return { tl: tl, idle: idle, steps: [st1, st2] };
  };

  A["an-culise"] = function (s) {
    var tl = gsap.timeline(),
      idle = [];
    var stop = $(".cu-stop", s),
      qs = $$(".cu-q", s),
      m = $(".meme", s);
    gsap.set(qs.concat([m]), { autoAlpha: 0 });
    tl.fromTo(stop, { autoAlpha: 0, scale: 2.6, rotation: -16 }, { autoAlpha: 1, scale: 1, rotation: -4, duration: 0.8, ease: "back.out(1.8)" }, 0);
    tl.to(stop, { scale: 0.18, x: -720, y: -440, rotation: 0, autoAlpha: 0, duration: 0.8, ease: "power3.inOut" }, 1.5);
    tl.add(rise($(".cu-h", s)), 1.8);
    var steps = qs.map(function (q, j) {
      var st = gsap.timeline({ paused: true });
      var r = [-3, 2, -2][j];
      st.fromTo(q, { autoAlpha: 0, y: 260, rotation: r + 18, scale: 0.85 }, { autoAlpha: 1, y: 0, rotation: r, scale: 1, duration: 0.8, ease: "back.out(1.6)" }, 0)
        .add(draw($$(".ic > *", q), 0.8, 0.04), 0.3)
        .fromTo($("b", q), { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.6, ease: "power3.out" }, 0.25)
        .fromTo($("p", q), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.6 }, 0.45);
      if (j === 2) st.add(slap(m), 0.8);
      return st;
    });
    return { tl: tl, idle: idle, steps: steps };
  };

  // finalul poveștii ARSENI: cardul brandbook-ului vine pe masă, apoi mesajul cheie
  A["an-poveste"] = function (s) {
    var tl = gsap.timeline(),
      idle = [];
    var card = $(".pv-card", s),
      cur = $(".cur", s),
      key = $(".pv-key", s);
    gsap.set(key, { autoAlpha: 0 });
    tl.add(rise($(".pv-h", s)), 0.1);
    tl.fromTo(card, { autoAlpha: 0, x: 700, y: 140, rotation: 22 }, { autoAlpha: 1, x: 0, y: 0, rotation: -3, duration: 1.2, ease: "power3.out" }, 0.4);
    tl.fromTo($(".pv-chip", s), { autoAlpha: 0, scale: 0.4, rotation: -10 }, { autoAlpha: 1, scale: 1, rotation: -2, duration: 0.6, ease: "back.out(2.4)" }, 1.2);
    idle.push(gsap.to(card, { y: "-=12", duration: 2.8, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 1.8 }));
    cursor(tl, idle, cur, { x: card.offsetLeft + 500, y: card.offsetTop + 290 }, [2100, 900], 1.6);
    // animația ARSENI: o dată cu sunet de la început, apoi în buclă fără sunet
    var v = $("video.pv-snd", s);
    function quiet() {
      if (!v || v.tagName !== "VIDEO") return;
      v.onended = null;
      v.muted = true;
      v.loop = true;
      var q = v.play();
      if (q && q.catch) q.catch(function () {});
    }
    tl.add(function () {
      if (exporting || !v || v.tagName !== "VIDEO") return;
      v.loop = false;
      v.muted = false;
      v.volume = 0.8;
      try {
        v.currentTime = 0;
      } catch (e) {}
      v.onended = quiet;
      var p = v.play();
      if (p && p.catch) p.catch(quiet); // browserul nu lasă sunet fără click: merge fără
    }, 0.5);
    idle.push({ kill: quiet }); // când pleci de pe slide, sunetul se oprește
    var st = gsap.timeline({ paused: true });
    st.fromTo(key, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0).add(read(key, 1.4), 0);
    return { tl: tl, idle: idle, steps: [st] };
  };

  A["an-final"] = function (s) {
    var tl = gsap.timeline(),
      idle = [];
    var pills = $$(".f-eq span", s),
      plus = $$(".f-eq i", s),
      qr = $(".f-qr", s),
      cur = $(".cur", s);
    var qp = at(qr, 0.12, 0.9);
    tl.fromTo(pills, { y: -260, rotation: function () { return gsap.utils.random(-30, 30); }, autoAlpha: 0 }, { y: 0, rotation: function (j) { return [-3, 2, -2][j]; }, autoAlpha: 1, duration: 1, ease: "bounce.out", stagger: 0.16 }, 0.05);
    tl.fromTo(plus, { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.4, ease: "back.out(3)", stagger: 0.16 }, 0.5);
    tl.add(rise($(".f-h", s)), 0.5);
    tl.fromTo($(".f-thx", s), { autoAlpha: 0, scale: 0.6, rotation: -6, transformOrigin: "0% 50%" }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 1, ease: "elastic.out(1, 0.55)" }, 1.3);
    tl.add(fadeUp($(".f-by", s), 20), 1.6);
    tl.fromTo(qr, { autoAlpha: 0, x: 400, rotation: 18 }, { autoAlpha: 1, x: 0, rotation: 3, duration: 1.1, ease: "power4.out" }, 0.9);
    cursor(tl, idle, cur, qp, [-200, 1200], 1.9);
    tl.add(confetti, 1.4);
    return { tl: tl, idle: idle };
  };

  // ---------- confetti ----------
  var cfRaf = 0;
  function confetti() {
    var cv = $("#confetti");
    if (!cv || reduce) return;
    var ctx = cv.getContext("2d"),
      parts = [];
    var COLS = ["#ffd84a", "#b6ec5a", "#b9a5ff", "#ff6a3d", "#5b8cff", "#111113"];
    for (var i = 0; i < 220; i++) {
      parts.push({
        x: 960 + gsap.utils.random(-120, 120),
        y: 1100,
        vx: gsap.utils.random(-13, 13),
        vy: gsap.utils.random(-34, -18),
        w: gsap.utils.random(10, 20),
        h: gsap.utils.random(14, 26),
        a: Math.random() * 6.3,
        va: gsap.utils.random(-0.25, 0.25),
        c: COLS[i % COLS.length],
      });
    }
    cancelAnimationFrame(cfRaf);
    var t0 = performance.now();
    (function frame(ts) {
      ctx.clearRect(0, 0, 1920, 1080);
      var alive = false;
      parts.forEach(function (p) {
        p.vy += 0.62;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.a += p.va;
        if (p.y < 1140) alive = true;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.a * 1.5)) + 2);
        ctx.restore();
      });
      if (alive && ts - t0 < 8000) cfRaf = requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, 1920, 1080);
    })(t0);
  }

  // ---------- motorul: slide-ul curent, pașii, trecerile ----------
  var exporting = false,
    cur = -1,
    maxStep = slides.map(function (s) {
      return +(s.dataset.steps || 0);
    }),
    step = slides.map(function () {
      return 0;
    }),
    live = null,
    hudN = $("#hud-n"),
    hudSec = $("#hud-sec"),
    hudBar = $("#hud-bar");
  function kill(l) {
    if (!l) return;
    [l.tl].concat(l.steps || [], l.idle || []).forEach(function (t) {
      if (t) t.kill();
    });
  }
  function go(n, toEnd) {
    n = Math.max(0, Math.min(N - 1, n));
    if (n === cur) return;
    var o = cur > -1 ? slides[cur] : null,
      s = slides[n];
    // cardurile care există și pe slide-ul vechi, și pe cel nou „zboară” dintr-o poziție în alta (Flip)
    var ids = $$(".acard[data-flip-id]", s).map(function (c) {
      return c.dataset.flipId;
    });
    var oldCards = o
      ? $$(".acard[data-flip-id]", o).filter(function (c) {
          return ids.indexOf(c.dataset.flipId) > -1;
        })
      : [];
    var state = oldCards.length && !exporting ? Flip.getState(oldCards) : null,
      flipped = {};
    oldCards.forEach(function (c) {
      flipped[c.dataset.flipId] = true;
    });
    kill(live);
    if (o) {
      gsap.killTweensOf(o);
      gsap.to(o, {
        autoAlpha: 0,
        duration: 0.35,
        ease: "power2.in",
        onComplete: function () {
          o.classList.remove("on");
        },
      });
    }
    var prevEl = o;
    cur = n;
    s.classList.add("on");
    gsap.killTweensOf(s);
    gsap.set(s, { autoAlpha: 1 });
    step[n] = 0;
    live = (A[s.id] || function () {
      return { tl: gsap.timeline() };
    })(s, { prevEl: prevEl, flipped: flipped });
    live.steps = live.steps || [];
    if (state) {
      var targets = $$(".acard[data-flip-id]", s).filter(function (c) {
        return flipped[c.dataset.flipId];
      });
      Flip.from(state, { targets: targets, duration: 1.1, ease: "power3.inOut", scale: true, absolute: false, zIndex: 20 });
    }
    if (toEnd && maxStep[n]) {
      live.steps.forEach(function (t) {
        t.progress(1);
      });
      step[n] = maxStep[n];
    }
    hud();
  }
  function hud() {
    hudN.textContent = pad(cur + 1) + "/" + pad(N);
    gsap.to(hudBar, { width: ((cur + 1) / N) * 100 + "%", duration: 0.8, ease: "power3.inOut" });
    var sec = slides[cur].dataset.sec || "";
    hudSec.style.textTransform = slides[cur].hasAttribute("data-keep-case") ? "none" : "";
    gsap.to(hudSec, { duration: 0.7, scrambleText: { text: sec, chars: "abcdefghijklmnopqrstuvwxyz", speed: 0.6 } });
  }
  function next() {
    startClock();
    if (step[cur] < maxStep[cur]) {
      var t = live.steps[step[cur]];
      step[cur]++;
      if (t) t.timeScale(1).play(0);
    } else if (cur < N - 1) go(cur + 1);
  }
  function prev() {
    if (step[cur] > 0) {
      step[cur]--;
      var t = live.steps[step[cur]];
      if (t) t.timeScale(2.5).reverse();
    } else if (cur > 0) go(cur - 1, true);
  }

  // ---------- clicker-ul și tastatura ----------
  var blank = $("#blank");
  function setBlank(kind) {
    if (!kind || (!blank.hidden && blank.classList.contains("white") === (kind === "white"))) {
      blank.hidden = true;
      return;
    }
    blank.hidden = false;
    blank.classList.toggle("white", kind === "white");
  }
  // pe ecran complet (din buton, din F sau din meniul browserului) ascundem butoanele din colț
  function markFs() {
    var api = !!(document.fullscreenElement || document.webkitFullscreenElement),
      whole = window.innerHeight >= screen.height - 2 && window.innerWidth >= screen.width - 2;
    document.documentElement.classList.toggle("is-fs", api || whole);
  }
  document.addEventListener("fullscreenchange", markFs);
  document.addEventListener("webkitfullscreenchange", markFs);
  addEventListener("resize", markFs);
  markFs();
  function fullscreen(force) {
    var fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (fs && !force) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else if (!fs) {
      var el = document.documentElement,
        fn = el.requestFullscreen || el.webkitRequestFullscreen;
      if (fn) {
        try {
          var pr = fn.call(el);
          if (pr && pr.catch) pr.catch(function () {});
        } catch (e) {}
      }
    }
  }
  var fsBtn = $("#hud-fs");
  if (fsBtn)
    fsBtn.addEventListener("click", function () {
      fullscreen();
      fsBtn.blur();
    });

  // ---------- PDF: fiecare slide pe o pagină, așa cum arată la final ----------
  var PDF_TITLE = "Creativitatea în era anticipării - Sorin Hodoroja",
    pageTitle = document.title,
    pdfBox = null;
  // un video (GIF-ul) se copiază în PDF ca un cadru oprit
  function freezeMedia(from, to) {
    var a = $$("video, canvas", from),
      b = $$("video, canvas", to);
    a.forEach(function (v, i) {
      var t = b[i];
      if (!t) return;
      if (v.classList.contains("confetti")) return t.remove();
      var isV = v.tagName === "VIDEO",
        w = isV ? v.videoWidth : v.width,
        h = isV ? v.videoHeight : v.height;
      // animația ARSENI intră în PDF cu coperta brandbook-ului, nu cu un cadru la întâmplare
      if (!w || !h || (isV && v.readyState < 2) || v.classList.contains("bbk-v")) {
        var poster = isV && v.getAttribute("poster");
        if (!poster) return t.remove();
        var im = new Image();
        im.src = poster;
        im.className = v.className;
        im.setAttribute("style", v.getAttribute("style") || "");
        return t.replaceWith(im);
      }
      var c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      c.className = v.className;
      c.setAttribute("style", v.getAttribute("style") || "");
      try {
        c.getContext("2d").drawImage(v, 0, 0, w, h);
      } catch (e) {}
      t.replaceWith(c);
    });
  }
  // termină tot ce se mișcă (în afară de buclele infinite)
  function finishTweens() {
    for (var r = 0; r < 3; r++)
      gsap.globalTimeline.getChildren(true, true, false).forEach(function (t) {
        if (t.repeat() !== -1 && t.progress() < 1) t.progress(1);
      });
  }
  function buildPdf() {
    if (pdfBox) return;
    var keep = { cur: Math.max(cur, 0), step: step[Math.max(cur, 0)] };
    exporting = true;
    pdfBox = document.createElement("div");
    pdfBox.id = "pdf-pages";
    slides.forEach(function (s, i) {
      go(i, true);
      if (live.tl) live.tl.progress(1);
      live.steps.forEach(function (t) {
        t.progress(1);
      });
      [].concat(live.idle || []).forEach(function (t) {
        if (t) t.kill();
      });
      finishTweens();
      var k = s.cloneNode(true);
      k.classList.add("on");
      k.style.visibility = "visible";
      k.style.opacity = "1";
      $$(".glitching", k).forEach(function (e) {
        e.classList.remove("glitching");
      });
      // cardurile întoarse: la tipar 3D-ul nu ține, așa că păstrăm doar fața care se vede
      var ins = $$(".acard-in", s);
      $$(".acard-in", k).forEach(function (ci, j) {
        var r = (((gsap.getProperty(ins[j], "rotationY") || 0) % 360) + 360) % 360,
          front = r < 90 || r > 270,
          hide = $(front ? ".cb" : ".cf", ci);
        if (hide) hide.remove();
        ci.style.transform = "none";
      });
      // odometrul: la tipar banda de cifre nu se taie, așa că rămâne doar cifra finală
      $$(".odo .dg", k).forEach(function (d) {
        d.innerHTML = "<span><i>" + d.dataset.d + "</i></span>";
      });
      freezeMedia(s, k);
      var pg = document.createElement("div"),
        st = document.createElement("div");
      pg.className = "pdf-pg";
      st.className = "stage pdf-st";
      st.appendChild(k);
      pg.appendChild(st);
      pdfBox.appendChild(pg);
    });
    // înapoi unde erai, cu aceiași pași
    go(keep.cur === 0 ? 1 : 0);
    go(keep.cur);
    for (var j = 0; j < keep.step; j++) if (live.steps[j]) live.steps[j].progress(1);
    step[cur] = keep.step;
    exporting = false;
    document.body.appendChild(pdfBox);
    document.title = PDF_TITLE;
  }
  function dropPdf() {
    if (pdfBox) pdfBox.remove();
    pdfBox = null;
    document.title = pageTitle;
  }
  function savePdf() {
    buildPdf();
    var wait = $$("img", pdfBox).map(function (im) {
      return im.decode ? im.decode().catch(function () {}) : null;
    });
    Promise.all(wait).then(function () {
      setTimeout(function () {
        window.print();
      }, 80);
    });
  }
  // și Cmd+P dă tot PDF-ul cu toate slide-urile
  addEventListener("beforeprint", buildPdf);
  addEventListener("afterprint", dropPdf);
  var pdfBtn = $("#hud-pdf");
  if (pdfBtn) pdfBtn.addEventListener("click", savePdf);

  // ---------- MEDIYEAH: glitch-ul de pe site, din când în când ----------
  $$(".mdy-logo").forEach(function (w) {
    var sv = w.querySelector("svg");
    ["gl-c gl-c1", "gl-c gl-c2"].forEach(function (cl) {
      var k = sv.cloneNode(true);
      k.setAttribute("class", cl);
      k.setAttribute("aria-hidden", "true");
      w.appendChild(k);
    });
    if (reduce) return;
    (function loop() {
      w.classList.remove("glitching");
      void w.offsetWidth;
      w.classList.add("glitching");
      setTimeout(function () { w.classList.remove("glitching"); }, 540);
      setTimeout(loop, 1600 + Math.random() * 2200);
    })();
  });

  // ---------- ARSENI: animația din Figma; dacă fișierul lipsește, rămâne coperta ----------
  $$("video.bbk-v").forEach(function (v) {
    v.addEventListener("error", function () {
      var im = new Image();
      im.src = v.getAttribute("poster");
      im.alt = "Brandbook ARSENI";
      v.replaceWith(im);
    });
    var pr = v.play && v.play();
    if (pr && pr.catch) pr.catch(function () {});
  });

  addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t.closest && t.closest("input,textarea,select,[contenteditable]")) return;
    if (document.querySelector(".rm-modal:not([hidden])")) return;
    var k = e.key,
      c = e.code;
    // după poziția tastei (e.code), ca F, B, W, N, P să meargă pe orice layout (RO, RU, EN)
    if (c === "KeyF") k = "f";
    else if (c === "KeyB") k = "b";
    else if (c === "KeyW") k = "w";
    else if (c === "KeyN") k = "n";
    else if (c === "KeyP") k = "p";
    if (k === "F5") {
      e.preventDefault();
      fullscreen(true);
      return;
    }
    if (k === "f" || k === "F") return fullscreen();
    if (k === "b" || k === "B" || k === ".") {
      e.preventDefault();
      return setBlank("black");
    }
    if (k === "w" || k === "W" || k === ",") {
      e.preventDefault();
      return setBlank("white");
    }
    var onBtn = t.closest && t.closest("button,a");
    var d = 0;
    if (k === "ArrowRight" || k === "ArrowDown" || k === "PageDown" || k === "n" || k === "N") d = 1;
    else if ((k === " " || k === "Enter") && !onBtn) d = 1;
    else if (k === "ArrowLeft" || k === "ArrowUp" || k === "PageUp" || k === "Backspace" || k === "p" || k === "P") d = -1;
    else if (k === "Home") {
      e.preventDefault();
      return go(0);
    } else if (k === "End") {
      e.preventDefault();
      return go(N - 1);
    }
    if (!d) return;
    e.preventDefault();
    if (!blank.hidden) return setBlank(null);
    d > 0 ? next() : prev();
  });
  // pe telefon: glisezi stânga / dreapta
  var tx = 0,
    ty = 0;
  addEventListener("touchstart", function (e) {
    tx = e.touches[0].clientX;
    ty = e.touches[0].clientY;
  }, { passive: true });
  addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - tx,
      dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) dx < 0 ? next() : prev();
  }, { passive: true });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("button");
    if (b && b.id !== "sn-rec") setTimeout(function () { b.blur(); }, 0);
  });

  // telecomanda: aceiași pași, același slide
  window.SRNStep = function (d) {
    if (!blank.hidden) setBlank(null);
    d > 0 ? next() : prev();
    return true;
  };
  window.SRNStepInfo = function (i) {
    return maxStep[i] ? " (pas " + (step[i] + 1) + "/" + (maxStep[i] + 1) + ")" : "";
  };
  window.SRNCurrent = function () {
    return Math.max(0, cur);
  };
  window.SRNGo = function (i) {
    go(i);
  };
  window.AN = { go: go, next: next, prev: prev, slides: slides, pdf: { build: buildPdf, drop: dropPdf, save: savePdf }, state: function () { return { cur: cur, step: step[cur] }; } };

  // ---------- cronometrul: pornește la primul click, portocaliu la 16 min, roșu la 18 ----------
  var recBtn = $("#sn-rec"),
    tcEl = $("#sn-tc"),
    WARN = +(P.dataset.warn || 960),
    LATE = +(P.dataset.late || 1080),
    t0 = 0;
  function tick() {
    var sec = t0 ? Math.max(0, Math.floor((Date.now() - t0) / 1000)) : 0;
    tcEl.textContent = pad(Math.floor(sec / 60)) + ":" + pad(sec % 60);
    recBtn.classList.toggle("warn", sec >= WARN && sec < LATE);
    recBtn.classList.toggle("late", sec >= LATE);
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

  // pornim după ce s-au încărcat fonturile (altfel liniile titlurilor se taie greșit)
  var started = false;
  // numele erei de pe card („consumator”, „anticipare”) se micșorează dacă nu încape
  function fitCards() {
    $$(".cf-t").forEach(function (t) {
      t.style.fontSize = "";
      t.style.whiteSpace = "nowrap";
      var w = t.clientWidth,
        sw = t.scrollWidth;
      if (w && sw > w) t.style.fontSize = (3.4 * (w / sw) * 0.97).toFixed(3) + "em";
    });
  }
  function start() {
    if (started) return;
    started = true;
    $$("[data-split],[data-words]").forEach(split);
    fitCards();
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", fitCards);
    go(0);
  }
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);
  setTimeout(start, 2500);
})();
