// Proiectul 10 · Tratarea acustică a unui spațiu: tot ce se aude și se mișcă în prezentare.
// Camerele sunt „simulate”: o bătaie din palme trece printr-o reverberație calculată (SNA.room),
// iar desenele (razele, peretele) sunt încetinite, ca să se vadă ce se întâmplă în câteva milisecunde.
(function () {
  "use strict";
  var P = document.getElementById("p-ac");
  if (!P || !window.SNA) return;
  var $ = function (s, r) {
    return (r || document).querySelector(s);
  };
  var $$ = function (s, r) {
    return [].slice.call((r || document).querySelectorAll(s));
  };
  var timers = [];
  function later(fn, sec) {
    var id = setTimeout(fn, Math.max(0, sec * 1000));
    timers.push(id);
    return id;
  }
  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }
  function onSlide(el) {
    var s = el.closest(".slide");
    return !s || s.classList.contains("active") || document.documentElement.classList.contains("sn-pdf");
  }
  function pick(btns, b) {
    btns.forEach(function (x) {
      x.classList.toggle("on", x === b);
    });
  }
  function fmt(x, d) {
    return x.toFixed(d == null ? 2 : d).replace(".", ",");
  }
  function cssVar(el, name) {
    return getComputedStyle(el).getPropertyValue(name).trim();
  }
  var INK = "#0d0d0d",
    MONO = '700 17px "Space Mono", monospace';

  // ---------- osciloscopul: cât de tare e sunetul în timp (în dB, ca să se vadă coada) ----------
  function Scope(cv) {
    this.cv = cv;
    this.c = cv.getContext("2d");
    this.pts = [];
    this.win = 5;
    this.col = "#c6f04d";
    this.run = false;
    this.draw();
  }
  // lvl: de unde citește nivelul (implicit: ce iese din boxe)
  Scope.prototype.trigger = function (win, col, lvl) {
    var me = this;
    this.lvl = lvl || SNA.level;
    this.pts = [];
    this.win = win || 5;
    this.col = col || this.col;
    this.t0 = performance.now();
    if (this.run) return;
    this.run = true;
    (function tick() {
      var t = (performance.now() - me.t0) / 1000;
      if (t > me.win || !onSlide(me.cv)) {
        me.run = false;
        me.draw();
        return;
      }
      var lv = me.lvl(),
        db = lv > 0 ? 20 * Math.log10(lv) : -100;
      me.pts.push([t, Math.max(0, Math.min(1, (db + 62) / 56))]);
      me.draw();
      requestAnimationFrame(tick);
    })();
  };
  Scope.prototype.draw = function () {
    var c = this.c,
      W = this.cv.width,
      H = this.cv.height,
      win = this.win;
    c.clearRect(0, 0, W, H);
    c.save();
    c.font = MONO;
    c.fillStyle = INK;
    c.strokeStyle = "rgba(13,13,13,.35)";
    c.setLineDash([6, 6]);
    c.lineWidth = 2;
    for (var s = 1; s < win; s++) {
      var x = (s / win) * W;
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, H);
      c.stroke();
      c.fillText(s + " s", x + 6, 22);
    }
    c.setLineDash([]);
    if (this.pts.length > 1) {
      var base = H - 6;
      c.beginPath();
      c.moveTo(0, base);
      this.pts.forEach(function (p) {
        c.lineTo((p[0] / win) * W, base - p[1] * (H - 34));
      });
      c.lineTo((this.pts[this.pts.length - 1][0] / win) * W, base);
      c.closePath();
      c.fillStyle = this.col;
      c.fill();
      c.lineWidth = 4;
      c.strokeStyle = INK;
      c.lineJoin = "round";
      c.stroke();
    } else {
      c.fillStyle = "rgba(13,13,13,.45)";
      c.fillText("aici se vede cât durează sunetul", 16, H - 20);
    }
    c.restore();
  };
  // pentru PDF: o curbă desenată, fără sunet
  Scope.prototype.fake = function (rt, col, win) {
    this.win = win || 5;
    this.col = col;
    this.pts = [];
    for (var t = 0; t <= Math.min(this.win, rt * 1.25 + 0.15); t += 0.03) {
      var db = t < 0.03 ? -8 : -14 - (60 * t) / rt + Math.sin(t * 37) * 1.6;
      this.pts.push([t, Math.max(0, Math.min(1, (db + 62) / 56))]);
    }
    this.draw();
  };
  var scopes = $$("[data-scope]").map(function (cv) {
    return new Scope(cv);
  });

  // ---------- camerele (slide 1 și 2) ----------
  var ROOMS = {
    studio: { rt: 0.25, rtLow: 0.3, bright: 0.25, early: 0, wet: 0.7, name: "Studio" },
    living: { rt: 0.6, rtLow: 0.7, bright: 0.45, early: 3, wet: 1, name: "Sufragerie" },
    clasa: { rt: 1.1, rtLow: 1.2, bright: 0.55, early: 5, wet: 1.15, name: "Sală de clasă" },
    baie: { rt: 1.8, rtLow: 1.5, bright: 0.9, early: 9, wet: 1.3, name: "Baie" },
    catedrala: { rt: 5, rtLow: 5.6, bright: 0.4, early: 2, wet: 1.5, name: "Catedrală" },
    gol: { rt: 1.96, rtLow: 1.96, bright: 0.8, early: 7, wet: 1.3, name: "Cameră goală" },
  };
  // o cameră prin care trece sunetul; coada (wet) crește cu RT, ca în camerele reale
  function place(r) {
    return SNA.room(r.rt, {
      rtLow: r.rtLow || r.rt,
      bright: r.bright,
      early: r.early || 0,
      wet: (r.wet || 1) * (1 + Math.min(r.rt, 2)),
      dry: r.dry || 0.85,
    });
  }
  function clapIn(r, t) {
    var g = SNA.ctx().createGain();
    g.gain.value = 3; // palma e un sunet scurt: o facem mai tare, ca să se audă coada
    g.connect(place(r));
    SNA.clap(t || SNA.now() + 0.03, g);
  }

  var poster = $(".ac-poster");
  $("[data-clap-here]").addEventListener("click", function () {
    clapIn(ROOMS.gol);
    if (poster) {
      poster.classList.remove("hit");
      void poster.offsetWidth;
      poster.classList.add("hit");
    }
  });

  var roomBtns = $$("[data-room]"),
    scope1 = scopes[0],
    scopeLabel = $("[data-scope-label]");
  roomBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      var r = ROOMS[b.dataset.room];
      pick(roomBtns, b);
      clapIn(r);
      scope1.trigger(5.5, cssVar(b, "--rc"));
      if (scopeLabel) scopeLabel.textContent = r.name + " · RT60 " + fmt(r.rt, r.rt < 1 ? 2 : 1) + " s";
    });
  });

  // ---------- razele (slide 3): camera văzută de sus ----------
  var rayCv = $("[data-rays]"),
    rc = rayCv.getContext("2d"),
    trail = document.createElement("canvas");
  trail.width = rayCv.width;
  trail.height = rayCv.height;
  var tc = trail.getContext("2d");
  var RW = 5,
    RH = 4,
    SC = 140,
    OX = (rayCv.width - RW * SC) / 2,
    OY = 40;
  var SRC = [1.1, 1.3],
    YOU = [3.7, 2.6],
    PANELS = [
      // [perete, de la, până la] (metri)
      ["L", 0.8, 3.2],
      ["R", 0.8, 3.2],
      ["T", 1.4, 3.6],
      ["B", 1.4, 3.6],
    ];
  var rays = [],
    walls = "bare",
    hits = 0,
    youFlash = 0,
    rayRun = false,
    rayT = 0,
    countEl = $("[data-ray-count]");
  function px(x) {
    return OX + x * SC;
  }
  function py(y) {
    return OY + y * SC;
  }
  function onPanel(w, pos) {
    if (walls !== "treated") return false;
    return PANELS.some(function (p) {
      return p[0] === w && pos >= p[1] && pos <= p[2];
    });
  }
  function shoot() {
    rays = [];
    hits = 0;
    rayT = 0;
    countEl.textContent = "0";
    tc.clearRect(0, 0, trail.width, trail.height);
    var N = 96;
    for (var k = 0; k < N; k++) {
      var a = (k / N) * Math.PI * 2 + 0.013;
      rays.push({ x: SRC[0], y: SRC[1], dx: Math.cos(a), dy: Math.sin(a), e: 1, b: 0, inYou: false });
    }
  }
  function bounce(r, w, pos) {
    r.b++;
    r.e *= onPanel(w, pos) ? 0.1 : 0.95;
  }
  function stepRays(dt) {
    var v = 2.1; // metri pe secundă: de ~160 de ori mai încet decât sunetul real
    rayT += dt;
    tc.save();
    tc.globalCompositeOperation = "destination-out";
    tc.fillStyle = "rgba(0,0,0,.035)";
    tc.fillRect(0, 0, trail.width, trail.height);
    tc.restore();
    tc.lineCap = "round";
    rays.forEach(function (r) {
      if (r.e < 0.03) return;
      var x0 = r.x,
        y0 = r.y;
      r.x += r.dx * v * dt;
      r.y += r.dy * v * dt;
      var pts = [[x0, y0]];
      if (r.x < 0) {
        r.x = -r.x;
        r.dx = -r.dx;
        pts.push([0, r.y]);
        bounce(r, "L", r.y);
      } else if (r.x > RW) {
        r.x = 2 * RW - r.x;
        r.dx = -r.dx;
        pts.push([RW, r.y]);
        bounce(r, "R", r.y);
      }
      if (r.y < 0) {
        r.y = -r.y;
        r.dy = -r.dy;
        pts.push([r.x, 0]);
        bounce(r, "T", r.x);
      } else if (r.y > RH) {
        r.y = 2 * RH - r.y;
        r.dy = -r.dy;
        pts.push([r.x, RH]);
        bounce(r, "B", r.x);
      }
      pts.push([r.x, r.y]);
      tc.strokeStyle = "rgba(13,13,13," + Math.max(0.06, r.e * 0.85).toFixed(3) + ")";
      tc.lineWidth = 2.5;
      tc.beginPath();
      tc.moveTo(px(pts[0][0]), py(pts[0][1]));
      for (var i = 1; i < pts.length; i++) tc.lineTo(px(pts[i][0]), py(pts[i][1]));
      tc.stroke();
      var d = Math.hypot(r.x - YOU[0], r.y - YOU[1]),
        inside = d < 0.24;
      if (inside && !r.inYou && r.b > 0 && r.e > 0.15) {
        hits++;
        youFlash = 1;
      }
      r.inYou = inside;
    });
    countEl.textContent = hits;
  }
  function drawRoom() {
    var c = rc,
      W = rayCv.width,
      H = rayCv.height;
    c.clearRect(0, 0, W, H);
    // grila de 1 m
    c.strokeStyle = "rgba(13,13,13,.1)";
    c.lineWidth = 1.5;
    for (var gx = 1; gx < RW; gx++) {
      c.beginPath();
      c.moveTo(px(gx), py(0));
      c.lineTo(px(gx), py(RH));
      c.stroke();
    }
    for (var gy = 1; gy < RH; gy++) {
      c.beginPath();
      c.moveTo(px(0), py(gy));
      c.lineTo(px(RW), py(gy));
      c.stroke();
    }
    c.drawImage(trail, 0, 0);
    // „capetele” razelor: unde e sunetul acum
    rays.forEach(function (r) {
      if (r.e < 0.03) return;
      c.fillStyle = "rgba(13,13,13," + Math.max(0.15, r.e).toFixed(3) + ")";
      c.beginPath();
      c.arc(px(r.x), py(r.y), 4.5, 0, 7);
      c.fill();
    });
    // pereții
    c.strokeStyle = INK;
    c.lineWidth = 10;
    c.strokeRect(px(0), py(0), RW * SC, RH * SC);
    if (walls === "treated") {
      c.fillStyle = "#ff7a1a";
      c.lineWidth = 3;
      PANELS.forEach(function (p) {
        var t = 16,
          r;
        if (p[0] === "L") r = [px(0) + 5, py(p[1]), t, (p[2] - p[1]) * SC];
        if (p[0] === "R") r = [px(RW) - 5 - t, py(p[1]), t, (p[2] - p[1]) * SC];
        if (p[0] === "T") r = [px(p[1]), py(0) + 5, (p[2] - p[1]) * SC, t];
        if (p[0] === "B") r = [px(p[1]), py(RH) - 5 - t, (p[2] - p[1]) * SC, t];
        c.fillRect(r[0], r[1], r[2], r[3]);
        c.strokeRect(r[0], r[1], r[2], r[3]);
      });
    }
    // boxa
    c.fillStyle = INK;
    c.fillRect(px(SRC[0]) - 18, py(SRC[1]) - 22, 36, 44);
    c.fillStyle = "#c6f04d";
    c.beginPath();
    c.arc(px(SRC[0]), py(SRC[1]) + 5, 10, 0, 7);
    c.fill();
    // tu
    var rr = 22 + youFlash * 12;
    c.fillStyle = youFlash > 0.05 ? "#ff4d3d" : "#c6f04d";
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(px(YOU[0]), py(YOU[1]), rr, 0, 7);
    c.fill();
    c.stroke();
    c.fillStyle = INK;
    c.font = MONO;
    c.textAlign = "center";
    c.fillText("TU", px(YOU[0]), py(YOU[1]) + 6);
    c.fillText("BOXA", px(SRC[0]), py(SRC[1]) - 32);
    c.textAlign = "left";
    c.fillStyle = "rgba(13,13,13,.6)";
    c.fillText(rayRun || rays.length ? "încetinit de ~160 de ori" : "apasă „Trimite un sunet”", px(0) + 18, py(RH) - 18);
    youFlash *= 0.86;
  }
  var lastT = 0;
  function rayFrame(ts) {
    if (!rayRun) return;
    if (!onSlide(rayCv)) {
      rayRun = false;
      return;
    }
    var dt = Math.min(0.05, (ts - (lastT || ts)) / 1000);
    lastT = ts;
    stepRays(dt);
    drawRoom();
    var alive = rays.some(function (r) {
      return r.e >= 0.03;
    });
    if (rayT < 9 && alive) requestAnimationFrame(rayFrame);
    else rayRun = false;
  }
  var wallBtns = $$("[data-walls]");
  wallBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      pick(wallBtns, b);
      walls = b.dataset.walls;
      if (!rayRun) drawRoom();
    });
  });
  $("[data-ray-go]").addEventListener("click", function () {
    shoot();
    clapIn(walls === "bare" ? ROOMS.gol : { rt: 0.45, rtLow: 0.8, bright: 0.3, early: 1, wet: 0.9 });
    lastT = 0;
    if (!rayRun) {
      rayRun = true;
      requestAnimationFrame(rayFrame);
    }
  });
  document.fonts && document.fonts.ready.then(drawRoom);
  drawRoom();

  // ---------- cele trei probleme (slide 4) ----------
  // o „voce de robot”: un ton cu armonici trecut prin două filtre (formanții vocalei)
  var VOW = { a: [800, 1250], e: [520, 1800], i: [310, 2300], o: [500, 900], u: [330, 820], ă: [560, 1450] };
  function syll(t, cons, vow, f0, dur, dest) {
    var a = SNA.ctx(),
      o = a.createOscillator(),
      g = a.createGain(),
      sum = a.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(f0, t);
    o.frequency.linearRampToValueAtTime(f0 * 0.94, t + dur);
    VOW[vow].forEach(function (F, k) {
      var bp = a.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = F;
      bp.Q.value = k ? 9 : 6;
      var bg = a.createGain();
      bg.gain.value = k ? 2.2 : 3;
      o.connect(bp);
      bp.connect(bg);
      bg.connect(sum);
    });
    sum.connect(g);
    g.connect(dest);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.025);
    g.gain.setValueAtTime(0.5, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t);
    o.stop(t + dur + 0.05);
    if (cons) SNA.noiseHit(t - 0.012, { freq: cons, q: 1.4, vel: 0.35, dur: 0.035, dest: dest });
    return o;
  }
  // „Bu-nă zi-ua tu-tu-ror” (ca ritm și vocale)
  var PHRASE = [
    [900, "u", 150],
    [0, "ă", 160],
    [4200, "i", 170],
    [0, "a", 150],
    [2600, "u", 155],
    [2600, "u", 150],
    [1800, "o", 135],
  ];
  function speak(dest, t0) {
    var t = t0 || SNA.now() + 0.05;
    PHRASE.forEach(function (p, k) {
      var d = k === 3 || k === 6 ? 0.26 : 0.16;
      syll(t, p[0], p[1], p[2], d, dest);
      t += d + 0.03;
    });
    return t;
  }
  function busy(card, sec) {
    card.classList.add("playing");
    later(function () {
      card.classList.remove("playing");
    }, sec);
  }
  var PROB = {
    flutter: function (fix) {
      var d = SNA.flutter({ time: 0.029, fb: fix ? 0.12 : 0.78 }),
        t = SNA.now() + 0.05;
      SNA.clap(t, d);
      SNA.clap(t + 1.1, d);
      return 2.2;
    },
    reverb: function (fix) {
      var d = place(fix ? { rt: 0.4, rtLow: 0.5, bright: 0.3, early: 1, wet: 0.6, dry: 0.75 } : { rt: 2.6, rtLow: 2.8, bright: 0.7, early: 6, wet: 0.9, dry: 0.75 });
      var end = speak(d);
      return end - SNA.now() + (fix ? 0.4 : 2.2);
    },
    bass: function (fix) {
      // un mod de cameră la ~130 Hz: nota Do3 (C3) „sare” din linia de bas
      var a = SNA.ctx(),
        pk = a.createBiquadFilter();
      pk.type = "peaking";
      pk.frequency.value = 130;
      pk.Q.value = fix ? 2 : 7;
      pk.gain.value = fix ? 2 : 16;
      pk.connect(SNA.out());
      var line = [45, 48, 50, 52, 48, 48, 47, 45],
        b = 60 / 104,
        t = SNA.now() + 0.05;
      line.forEach(function (m, k) {
        SNA.bass(m, t + k * b, b * 0.85, { type: "sawtooth", lp: 900, vel: 0.18, dest: pk });
        SNA.kick(t + k * b, pk);
      });
      return line.length * b + 0.3;
    },
  };
  $$("[data-prob]").forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.dataset.prob.split("-"),
        card = b.closest(".ac-card");
      SNA.stopAll();
      pick($$("[data-prob]", card), b);
      busy(card, PROB[k[0]](!!k[1]));
    });
  });

  // ---------- izolare ≠ tratare (slide 5) ----------
  var WALLS = {
    none: { w: 68, txt: "tare", note: "Perete simplu de gips-carton: oprește în jur de 33 dB. Basul trece prin el." },
    foam: { w: 65, txt: "la fel", note: "Spuma adaugă cam 1 dB. Schimbă cum sună camera ta, nu ce aude vecinul." },
    mass: { w: 7, txt: "aproape nimic", note: "Perete dublu, vată între ei, uși etanșe: în jur de 55 dB. Asta e izolare." },
  };
  var wallSel = "none",
    neighbor = false,
    music = null,
    wallIn = null,
    wallLp = null,
    nbBar = $("[data-nb-bar]"),
    nbPc = $("[data-nb-pc]"),
    nbNote = $("[data-nb-note]"),
    musicBtn = $("[data-music]"),
    nbBtn = $("[data-neighbor]");
  function wallChain() {
    var a = SNA.ctx();
    wallIn = a.createGain();
    wallLp = a.createBiquadFilter();
    wallLp.type = "lowpass";
    wallLp.Q.value = 0.8;
    wallIn.connect(wallLp);
    wallLp.connect(SNA.out());
    applyWall(true);
  }
  function applyWall(now) {
    var W = WALLS[wallSel];
    nbBar.style.width = W.w + "%";
    nbPc.textContent = W.txt;
    nbNote.textContent = W.note;
    if (!wallIn) return;
    var a = SNA.ctx(),
      tau = now ? 0.001 : 0.08,
      f = neighbor ? (wallSel === "mass" ? 260 : wallSel === "foam" ? 450 : 420) : 18000,
      g = neighbor ? (wallSel === "mass" ? 0.04 : wallSel === "foam" ? 0.25 : 0.28) : 1;
    wallLp.frequency.setTargetAtTime(f, a.currentTime, tau);
    wallIn.gain.setTargetAtTime(g, a.currentTime, tau);
  }
  function groove() {
    // La minor – Fa – Do – Sol, 112 BPM
    var CH = [
      [57, 60, 64],
      [53, 57, 60],
      [48, 52, 55],
      [55, 59, 62],
    ];
    return SNA.loop(
      function (i, t, dt) {
        var bar = Math.floor(i / 8) % 4,
          s = i % 8;
        if (s % 2 === 0) SNA.kick(t, wallIn);
        if (s % 2 === 1) SNA.noiseHit(t, { freq: 8000, q: 0.7, vel: 0.12, dur: 0.05, dest: wallIn, ftype: "highpass" });
        if (s === 2 || s === 6) SNA.noiseHit(t, { freq: 1800, q: 0.9, vel: 0.35, dur: 0.12, dest: wallIn });
        if (s === 0 || s === 3 || s === 6) SNA.bass(CH[bar][0] - 24, t, dt * 1.6, { type: "sawtooth", lp: 700, vel: 0.26, dest: wallIn });
        if (s === 0) SNA.chord(CH[bar].map(function (m) { return m + 12; }), t, dt * 7, { vel: 0.07, type: "square", lp: 5, dest: wallIn });
      },
      112,
      2,
    );
  }
  function musicStop() {
    if (music) music.stop();
    music = null;
    musicBtn.classList.remove("on");
    musicBtn.textContent = "🎵 Pornește muzica";
  }
  musicBtn.addEventListener("click", function () {
    if (music && music.on) return musicStop();
    if (!wallIn) wallChain();
    music = groove();
    musicBtn.classList.add("on");
    musicBtn.textContent = "■ Oprește muzica";
  });
  nbBtn.addEventListener("click", function () {
    neighbor = !neighbor;
    nbBtn.classList.toggle("on", neighbor);
    nbBtn.textContent = neighbor ? "🏠 Înapoi în camera ta" : "👂 Ascultă ca vecinul";
    if (!music) musicBtn.click();
    applyWall();
  });
  var wallBtns2 = $$("[data-wall]");
  wallBtns2.forEach(function (b) {
    b.addEventListener("click", function () {
      pick(wallBtns2, b);
      wallSel = b.dataset.wall;
      applyWall();
    });
  });
  applyWall(true);

  // ---------- reflectă / absoarbe / împrăștie (slide 6) ----------
  var surfCv = $("[data-surf-canvas]"),
    sc = surfCv.getContext("2d"),
    strail = document.createElement("canvas");
  strail.width = surfCv.width;
  strail.height = surfCv.height;
  var stc = strail.getContext("2d");
  var SURF = {
    reflect: { name: "Perete tare", small: "reflexie", hc: "var(--cyan)", room: { rt: 1.5, rtLow: 1.5, bright: 0.85, early: 6, wet: 1.2 } },
    absorb: { name: "Panou absorbant", small: "absorbție", hc: "var(--orange)", room: { rt: 0.28, rtLow: 0.5, bright: 0.2, early: 0, wet: 0.7 } },
    diffuse: { name: "Difuzor", small: "difuzie", hc: "var(--lime)", room: { rt: 0.8, rtLow: 0.9, bright: 0.5, early: 14, wet: 0.9 } },
  };
  var surf = "reflect",
    parts = [],
    surfRun = false,
    surfT = 0,
    WX = 690, // unde e peretele (px)
    SX = 150,
    SY = 280,
    surfName = $("[data-surf-name]");
  // difuzorul: trepte de adâncimi diferite (ca un difuzor QRD din lemn)
  var STEPS = [0, 3, 1, 1, 3, 0, 3, 1, 1, 3, 0, 3, 1, 1, 3, 0];
  function emit() {
    for (var k = 0; k < 46; k++) {
      var a = ((k / 45) * 2 - 1) * 0.42;
      parts.push({ x: SX + 30, y: SY, dx: Math.cos(a), dy: Math.sin(a), e: 1, hit: false });
    }
  }
  function stepSurf(dt) {
    surfT += dt;
    if (surfT > 2.6) {
      surfT = 0;
      emit();
    }
    stc.save();
    stc.globalCompositeOperation = "destination-out";
    stc.fillStyle = "rgba(0,0,0,.12)";
    stc.fillRect(0, 0, strail.width, strail.height);
    stc.restore();
    var v = 300;
    stc.lineCap = "round";
    stc.lineWidth = 4;
    parts.forEach(function (p) {
      if (p.e < 0.04) return;
      var x0 = p.x,
        y0 = p.y;
      p.x += p.dx * v * dt;
      p.y += p.dy * v * dt;
      var wall = surf === "absorb" ? WX - 30 : WX;
      if (!p.hit && p.x >= wall) {
        p.hit = true;
        p.x = wall - (p.x - wall);
        if (surf === "reflect") {
          p.dx = -p.dx;
          p.e *= 0.95;
        } else if (surf === "absorb") {
          p.dx = -p.dx;
          p.e *= 0.12;
        } else {
          var ang = Math.PI + (Math.random() * 2 - 1) * 1.25;
          p.dx = Math.cos(ang);
          p.dy = Math.sin(ang);
          p.e *= 0.6;
        }
      }
      if (p.x < 0 || p.y < 0 || p.y > surfCv.height) p.e = 0;
      stc.strokeStyle = "rgba(13,13,13," + p.e.toFixed(3) + ")";
      stc.beginPath();
      stc.moveTo(x0, y0);
      stc.lineTo(p.x, p.y);
      stc.stroke();
    });
    parts = parts.filter(function (p) {
      return p.e >= 0.04;
    });
  }
  function drawSurf() {
    var c = sc,
      W = surfCv.width,
      H = surfCv.height;
    c.clearRect(0, 0, W, H);
    c.drawImage(strail, 0, 0);
    c.lineWidth = 4;
    c.strokeStyle = INK;
    if (surf === "reflect") {
      c.fillStyle = "#cfcac0";
      c.fillRect(WX, 0, W - WX, H);
      c.strokeRect(WX, -4, W - WX + 4, H + 8);
      c.strokeStyle = "rgba(13,13,13,.3)";
      c.lineWidth = 2;
      for (var y = 0; y < H; y += 40) {
        c.beginPath();
        c.moveTo(WX, y);
        c.lineTo(W, y);
        c.stroke();
        var off = (y / 40) % 2 ? 40 : 0;
        for (var x = WX + off; x < W; x += 80) {
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x, y + 40);
          c.stroke();
        }
      }
    } else if (surf === "absorb") {
      c.fillStyle = "#cfcac0";
      c.fillRect(WX + 20, 0, W - WX, H);
      c.fillStyle = "#ff7a1a";
      c.beginPath();
      c.moveTo(WX + 20, -4);
      for (var yy = 0; yy <= H; yy += 40) {
        c.lineTo(WX - 30, yy + 20);
        c.lineTo(WX + 20, yy + 40);
      }
      c.lineTo(WX + 20, H + 4);
      c.closePath();
      c.fill();
      c.stroke();
    } else {
      c.fillStyle = "#cfcac0";
      c.fillRect(WX + 40, 0, W - WX, H);
      var h = H / STEPS.length;
      STEPS.forEach(function (d, k) {
        var x = WX + 40 - d * 22 - 10;
        c.fillStyle = d === 0 ? "#e8b36b" : d === 1 ? "#d79b4e" : "#b97a33";
        c.fillRect(x, k * h, WX + 40 - x, h);
        c.strokeRect(x, k * h, WX + 40 - x, h);
      });
    }
    // sursa
    c.fillStyle = INK;
    c.fillRect(SX - 30, SY - 36, 60, 72);
    c.fillStyle = "#c6f04d";
    c.beginPath();
    c.arc(SX, SY + 8, 16, 0, 7);
    c.fill();
    c.font = MONO;
    c.fillStyle = INK;
    c.textAlign = "center";
    c.fillText("SURSA", SX, SY - 48);
    c.textAlign = "left";
  }
  var sLast = 0;
  function surfFrame(ts) {
    if (!surfRun) return;
    if (!onSlide(surfCv)) {
      surfRun = false;
      return;
    }
    var dt = Math.min(0.05, (ts - (sLast || ts)) / 1000);
    sLast = ts;
    stepSurf(dt);
    drawSurf();
    requestAnimationFrame(surfFrame);
  }
  function surfStart() {
    if (surfRun) return;
    surfRun = true;
    sLast = 0;
    requestAnimationFrame(surfFrame);
  }
  var surfBtns = $$("[data-surf]");
  surfBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      pick(surfBtns, b);
      surf = b.dataset.surf;
      var S = SURF[surf];
      surfName.innerHTML = S.name + "<small>" + S.small + "</small>";
      surfName.style.setProperty("--hc", S.hc);
      parts = [];
      stc.clearRect(0, 0, strail.width, strail.height);
      surfT = 0;
      emit();
      clapIn(S.room);
      drawSurf();
      surfStart();
    });
  });
  drawSurf();

  // ---------- materialele (slide 7) ----------
  // cât absoarbe (0…1) la 125, 250, 500, 1000, 2000, 4000 Hz · valori orientative, din tabelele de acustică
  var MATS = [
    { n: "Beton", a: [0.01, 0.01, 0.02, 0.02, 0.02, 0.03] },
    { n: "Spumă 5 cm", a: [0.1, 0.25, 0.6, 0.85, 0.95, 0.95] },
    { n: "Vată minerală 10 cm", a: [0.6, 0.95, 1, 1, 1, 0.95] },
    { n: "Bass trap", a: [0.85, 0.95, 1, 1, 1, 0.95] },
    { n: "Perdea groasă", a: [0.14, 0.35, 0.55, 0.72, 0.7, 0.65] },
    { n: "Covor gros", a: [0.02, 0.06, 0.14, 0.37, 0.6, 0.65] },
  ];
  var cols = $$("[data-bars] .ac-col"),
    matName = $("[data-mat-name]"),
    matBtns = $$("[data-mat]"),
    mat = MATS[0];
  cols.forEach(function (c) {
    var em = document.createElement("em");
    c.insertBefore(em, c.firstChild);
  });
  function showMat(m) {
    mat = m;
    matName.textContent = m.n;
    cols.forEach(function (c, i) {
      $("i", c).style.setProperty("--v", Math.max(2, m.a[i] * 100) + "%");
      $("em", c).textContent = Math.round(m.a[i] * 100) + "%";
    });
  }
  matBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      pick(matBtns, b);
      showMat(MATS[+b.dataset.mat]);
    });
  });
  var listenBtn = $("[data-mat-listen]");
  listenBtn.addEventListener("click", function () {
    SNA.stopAll();
    var t = SNA.now() + 0.05;
    // întâi sunetul care lovește peretele, apoi ce se întoarce de la el
    SNA.bands([0, 0, 0, 0, 0, 0], t, 0.8);
    SNA.bands(
      mat.a.map(function (x) {
        return Math.max(-30, 20 * Math.log10(Math.max(0.001, 1 - x)));
      }),
      t + 1.05,
      1.4,
    );
    listenBtn.textContent = "▶ Sunetul care lovește…";
    later(function () {
      listenBtn.textContent = "◀ …și ce se întoarce";
    }, 1.05);
    later(function () {
      listenBtn.textContent = "▶ Ascultă ce se reflectă";
    }, 2.5);
  });
  showMat(MATS[0]);

  // ---------- tratează camera (slide 8): formula lui Sabine pe 6 benzi ----------
  var V = 5 * 4 * 2.7,
    S = 2 * (5 * 4 + 5 * 2.7 + 4 * 2.7),
    A0 = 0.05;
  var ITEMS = {
    rug: { m2: 8, a: [0.02, 0.06, 0.14, 0.37, 0.6, 0.65] },
    curtain: { m2: 8, a: [0.14, 0.35, 0.55, 0.72, 0.7, 0.65] },
    side: { m2: 4.32, a: [0.4, 0.9, 1, 1, 1, 0.95] },
    cloud: { m2: 2.16, a: [0.4, 0.9, 1, 1, 1, 0.95] },
    traps: { m2: 4.8, a: [0.85, 0.95, 1, 1, 1, 0.95] },
    diff: { m2: 2.4, a: [0.15, 0.2, 0.25, 0.3, 0.3, 0.3] },
    sofa: { m2: 2.5, a: [0.3, 0.4, 0.55, 0.65, 0.65, 0.6] },
    books: { m2: 3, a: [0.1, 0.15, 0.2, 0.25, 0.3, 0.3] },
  };
  var on = {},
    itemBtns = $$("[data-item]"),
    floorIts = $$("[data-floor] [data-it]"),
    rtMidEl = $("[data-rt-mid]"),
    rtLowEl = $("[data-rt-low]"),
    rtBar = $("[data-rt-bar]"),
    verdict = $("[data-rt-verdict]"),
    zone = $(".rt-zone"),
    codeRt2 = $("[data-code-rt2]"),
    RTMAX = 2.2;
  zone.style.left = (0.3 / RTMAX) * 100 + "%";
  zone.style.width = (0.2 / RTMAX) * 100 + "%";
  function rt(band) {
    var A = S * A0;
    Object.keys(on).forEach(function (k) {
      if (on[k]) A += ITEMS[k].m2 * (ITEMS[k].a[band] - A0);
    });
    return (0.161 * V) / A;
  }
  var cur = { mid: rt(2), low: rt(0), hi: rt(5) };
  function updRoom() {
    cur = { mid: rt(2), low: rt(0), hi: rt(5) };
    rtMidEl.textContent = fmt(cur.mid);
    rtLowEl.textContent = fmt(cur.low) + " s";
    rtBar.style.setProperty("--w", Math.min(100, (cur.mid / RTMAX) * 100) + "%");
    var v,
      good = false;
    if (cur.mid > 1.2) v = "Sună ca o sală goală";
    else if (cur.mid > 0.7) v = "Încă se aude ecou";
    else if (cur.mid > 0.55) v = "Aproape! Mai pune ceva";
    else if (cur.low > 1) v = "Vocea e bine, dar basul bubuie";
    else {
      v = "Perfect pentru voce ✓";
      good = true;
    }
    verdict.textContent = v;
    verdict.classList.toggle("good", good);
    rtBar.parentNode.classList.toggle("good", cur.mid <= 0.55);
    if (codeRt2 && cur.mid <= 0.7) codeRt2.textContent = "'" + cur.mid.toFixed(2) + " s'";
    itemBtns.forEach(function (b) {
      b.classList.toggle("on", !!on[b.dataset.item]);
    });
    floorIts.forEach(function (e) {
      e.classList.toggle("on", !!on[e.dataset.it]);
    });
  }
  function toggleItem(k) {
    on[k] = !on[k];
    updRoom();
  }
  itemBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      toggleItem(b.dataset.item);
    });
  });
  floorIts.forEach(function (e) {
    e.addEventListener("click", function () {
      toggleItem(e.dataset.it);
    });
  });
  $("[data-treat-clap]").addEventListener("click", function () {
    var n = Object.keys(on).filter(function (k) {
      return on[k];
    }).length;
    clapIn({
      rt: Math.round(cur.mid * 20) / 20,
      rtLow: Math.round(cur.low * 20) / 20,
      bright: Math.max(0.15, Math.min(0.85, cur.hi / 2.3)),
      early: Math.max(0, 7 - n * 2),
      wet: Math.min(1.3, 0.6 + cur.mid * 0.4),
    });
  });
  $("[data-treat-reset]").addEventListener("click", function () {
    on = {};
    updRoom();
  });
  updRoom();

  // ---------- microfonul (slide 9) ----------
  var micBtn = $("[data-mic-rec]"),
    micStatus = $("[data-mic-status]"),
    playBtns = $$("[data-mic-play]"),
    scope2 = scopes[1],
    voice = null,
    recording = false;
  function status(t, rec) {
    micStatus.textContent = t;
    micStatus.classList.toggle("rec", !!rec);
  }
  micBtn.addEventListener("click", function () {
    if (recording) return;
    var a = SNA.ctx();
    if (!a || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      status("Microfonul merge doar pe laptop (localhost)");
      return;
    }
    status("Permite microfonul pe laptop…");
    navigator.mediaDevices
      .getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
      .then(function (stream) {
        recording = true;
        var src = a.createMediaStreamSource(stream),
          proc = a.createScriptProcessor(4096, 1, 1),
          mute = a.createGain(),
          chunks = [],
          need = Math.floor(a.sampleRate * 3),
          got = 0,
          left = 3,
          micAn = a.createAnalyser(),
          md = new Float32Array(2048);
        mute.gain.value = 0;
        // vocea merge spre înregistrare și spre osciloscop, dar nu în boxe (altfel ar țiui)
        micAn.fftSize = 2048;
        src.connect(micAn);
        src.connect(proc);
        proc.connect(mute);
        mute.connect(a.destination);
        status("🔴 Vorbește acum… 3", true);
        scope2.trigger(3.2, "#ff4d3d", function () {
          micAn.getFloatTimeDomainData(md);
          var q = 0;
          for (var i = 0; i < md.length; i++) q += md[i] * md[i];
          return Math.sqrt(q / md.length) * 3;
        });
        var cd = setInterval(function () {
          left--;
          if (left > 0) status("🔴 Vorbește acum… " + left, true);
        }, 1000);
        proc.onaudioprocess = function (e) {
          if (got >= need) return;
          var d = e.inputBuffer.getChannelData(0);
          chunks.push(new Float32Array(d));
          got += d.length;
          if (got >= need) {
            clearInterval(cd);
            proc.disconnect();
            src.disconnect();
            stream.getTracks().forEach(function (t) {
              t.stop();
            });
            var buf = a.createBuffer(1, need, a.sampleRate),
              ch = buf.getChannelData(0),
              o = 0,
              peak = 0;
            chunks.forEach(function (c) {
              for (var i = 0; i < c.length && o < need; i++, o++) {
                ch[o] = c[i];
                peak = Math.max(peak, Math.abs(c[i]));
              }
            });
            // un pic de amplificare, ca vocea să se audă clar
            var gn = peak > 0.001 ? Math.min(8, 0.8 / peak) : 1;
            for (var j = 0; j < need; j++) ch[j] *= gn;
            voice = buf;
            recording = false;
            playBtns.forEach(function (b) {
              b.disabled = false;
            });
            status("Gata! Ascultă mai jos 👇");
          }
        };
      })
      .catch(function () {
        status("Fără microfon: apasă „Permite” pe laptop");
      });
  });
  playBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      if (!voice) return;
      SNA.stopAll();
      pick(playBtns, b);
      var a = SNA.ctx(),
        k = b.dataset.micPlay,
        dest;
      if (k === "empty") dest = place({ rt: 1.7, rtLow: 1.8, bright: 0.85, early: 8, wet: 0.9, dry: 0.7 });
      if (k === "blanket") {
        var lp = a.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 5000;
        lp.connect(place({ rt: 0.12, rtLow: 0.15, bright: 0.1, wet: 0.25, dry: 1 }));
        dest = lp;
      }
      SNA.playBuffer(voice, dest);
      scope2.trigger(k === "empty" ? 5 : 3.5, k === "empty" ? "#ff7a1a" : k === "blanket" ? "#c6f04d" : "#b6a4ff");
    });
  });

  // ---------- schimbarea slide-ului ----------
  P.addEventListener("sn:slide", function (e) {
    clearTimers();
    $$(".ac-card.playing").forEach(function (c) {
      c.classList.remove("playing");
    });
    musicStop();
    neighbor = false;
    nbBtn.classList.remove("on");
    nbBtn.textContent = "👂 Ascultă ca vecinul";
    applyWall(true);
    var id = e.detail.el.id;
    if (id === "ac-suprafete" && !document.documentElement.classList.contains("sn-pdf")) {
      if (!parts.length) emit();
      surfStart();
    }
    if (id === "ac-raze") drawRoom();
  });

  // pentru PDF: fiecare slide în starea „explicată”, fără sunet
  window.snFinal = function () {
    roomBtns[3].classList.add("on");
    scope1.fake(1.8, "#ff7a1a", 5.5);
    if (scopeLabel) scopeLabel.textContent = "Baie · RT60 1,8 s";
    shoot();
    for (var i = 0; i < 200; i++) stepRays(1 / 60);
    drawRoom();
    pick(wallBtns2, wallBtns2[0]);
    applyWall(true);
    pick(surfBtns, surfBtns[2]);
    surf = "diffuse";
    surfName.innerHTML = "Difuzor<small>difuzie</small>";
    surfName.style.setProperty("--hc", SURF.diffuse.hc);
    parts = [];
    stc.clearRect(0, 0, strail.width, strail.height);
    surfT = 0;
    emit();
    for (var j = 0; j < 150; j++) stepSurf(1 / 60);
    drawSurf();
    pick(matBtns, matBtns[1]);
    showMat(MATS[1]);
    on = { rug: true, curtain: true, side: true, traps: true };
    updRoom();
    scope2.fake(1.7, "#ff7a1a", 5);
  };
})();
