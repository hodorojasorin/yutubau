// Proiectul 09 · Tonalitatea și starea emoțională: tot ce se aude și se apasă în prezentare.
// Muzica e scrisă aici, notă cu notă (Do4 = 60). Când se aude ceva în major, prezentarea devine „zi”; în minor, „noapte”.
(function () {
  "use strict";
  var P = document.getElementById("p-ton");
  if (!P || !window.SNA) return;
  var root = document.documentElement;
  var $ = function (s, r) {
    return (r || document).querySelector(s);
  };
  var $$ = function (s, r) {
    return [].slice.call((r || document).querySelectorAll(s));
  };
  var meta = $('meta[name="theme-color"]');

  // ---------- teoria, cât trebuie ----------
  var MAJ = [0, 2, 4, 5, 7, 9, 11],
    MIN = [0, 2, 3, 5, 7, 8, 10], // minorul natural
    HMIN = [0, 2, 3, 5, 7, 8, 11]; // minorul armonic (pentru acordul de Sol major de la final de frază)
  // treapta d dintr-o gamă, pornind de la nota base (treptele pot trece de octavă sau fi negative)
  function dg(sc, d, base) {
    var o = Math.floor(d / 7),
      i = ((d % 7) + 7) % 7;
    return base + sc[i] + 12 * o;
  }
  function setMode(m) {
    if (root.dataset.mode === m) return;
    root.dataset.mode = m;
    if (meta) meta.content = m === "major" ? "#3047ff" : "#16134d";
  }
  function later(fn, sec) {
    return setTimeout(fn, Math.max(0, sec * 1000));
  }
  var timers = [];
  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }
  function stop() {
    SNA.stopAll();
    clearTimers();
  }

  // „Frère Jacques” (melodie populară), în trepte: [treapta, bătăi]
  var FJ = [
    [0, 1], [1, 1], [2, 1], [0, 1], [0, 1], [1, 1], [2, 1], [0, 1],
    [2, 1], [3, 1], [4, 2], [2, 1], [3, 1], [4, 2],
    [4, 0.5], [5, 0.5], [4, 0.5], [3, 0.5], [2, 1], [0, 1],
    [4, 0.5], [5, 0.5], [4, 0.5], [3, 0.5], [2, 1], [0, 1],
    [0, 1], [-3, 1], [0, 2], [0, 1], [-3, 1], [0, 2],
  ];
  function tune(mode, beats, bpm) {
    stop();
    setMode(mode);
    var sc = mode === "major" ? MAJ : MIN,
      b = 60 / (bpm || 112),
      t0 = SNA.now() + 0.08,
      t = t0,
      used = 0;
    FJ.forEach(function (n) {
      if (used >= beats) return;
      SNA.note(dg(sc, n[0], 60), t, n[1] * b * 0.92, { vel: 0.22 });
      t += n[1] * b;
      used += n[1];
    });
    for (var k = 0; k < Math.round(used / 4); k++) {
      var tb = t0 + k * 4 * b;
      SNA.bass(36, tb, 4 * b * 0.95, { vel: 0.2 });
      SNA.chord([dg(sc, 0, 48), dg(sc, 2, 48), dg(sc, 4, 48)], tb, 4 * b * 0.9, { vel: 0.05, sus: 0.55 });
    }
    return { t0: t0, end: t, beat: b };
  }

  // ---------- 1 · titlul: soarele bate în ritm ----------
  var orb = $(".tn-orb");
  $$("[data-tune]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var r = tune(btn.dataset.tune, 16, btn.dataset.tune === "major" ? 116 : 100);
      for (var k = 0; k < 16; k++)
        timers.push(
          later(function () {
            orb.classList.remove("beat");
            void orb.offsetWidth;
            orb.classList.add("beat");
          }, r.t0 - SNA.now() + k * r.beat),
        );
    });
  });

  // ---------- 2 · experimentul A / B ----------
  var ab = $("[data-ab]");
  $$("[data-play]", ab).forEach(function (btn) {
    btn.addEventListener("click", function () {
      var v = btn.dataset.play,
        card = btn.closest(".ab-card");
      var r = tune(v === "a" ? "major" : "minor", 24, 116);
      $$(".ab-card", ab).forEach(function (c) {
        c.classList.toggle("now", c === card);
      });
      timers.push(
        later(function () {
          card.classList.remove("now");
        }, r.end - SNA.now()),
      );
    });
  });
  var reveal = $("[data-reveal]");
  reveal.addEventListener("click", function () {
    var on = !ab.classList.contains("shown");
    ab.classList.toggle("shown", on);
    $(".tn-ab-foot").classList.toggle("shown", on);
    reveal.classList.toggle("on", on);
  });

  // ---------- 3 · pianul ----------
  var piano = $("[data-piano]");
  var WHITE = [[60, "Do"], [62, "Re"], [64, "Mi"], [65, "Fa"], [67, "Sol"], [69, "La"], [71, "Si"], [72, "Do"]],
    BLACK = [[61, "Re♭", 1], [63, "Mi♭", 2], [66, "Fa♯", 4], [68, "La♭", 5], [70, "Si♭", 6]];
  var keys = {};
  WHITE.forEach(function (w) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "wk";
    b.setAttribute("aria-label", w[1]);
    b.innerHTML = "<span>" + w[1] + "</span>";
    piano.appendChild(b);
    keys[w[0]] = b;
  });
  BLACK.forEach(function (k) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "bk";
    b.setAttribute("aria-label", k[1]);
    b.style.left = "calc(14px + (100% - 28px) * " + k[2] / 8 + ")";
    b.innerHTML = "<span>" + k[1] + "</span>";
    piano.appendChild(b);
    keys[k[0]] = b;
  });
  function light(ms, third, dur) {
    Object.keys(keys).forEach(function (m) {
      keys[m].classList.toggle("on", ms.indexOf(+m) > -1);
      keys[m].classList.toggle("third", +m === third);
    });
    if (dur)
      timers.push(
        later(function () {
          light([], null);
        }, dur),
      );
  }
  Object.keys(keys).forEach(function (m) {
    keys[m].addEventListener("pointerdown", function () {
      SNA.note(+m, SNA.now(), 0.6, { vel: 0.24 });
      keys[m].classList.add("on");
      setTimeout(function () {
        keys[m].classList.remove("on");
      }, 260);
    });
  });
  var CH = { major: [60, 64, 67], minor: [60, 63, 67] };
  $$("[data-chord]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      stop();
      var m = btn.dataset.chord;
      setMode(m);
      SNA.chord(CH[m], SNA.now() + 0.03, 1.6, { vel: 0.2, sus: 0.5, rel: 0.6 });
      light(CH[m], CH[m][1], 2.2);
    });
  });
  $$("[data-arp]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      stop();
      var m = btn.dataset.arp,
        c = CH[m],
        seq = [c[0], c[1], c[2], 72, c[2], c[1], c[0]],
        t = SNA.now() + 0.05;
      setMode(m);
      seq.forEach(function (n, k) {
        SNA.note(n, t + k * 0.24, 0.3, { vel: 0.22 });
        timers.push(
          later(function () {
            light([n], n === c[1] ? n : null);
          }, t + k * 0.24 - SNA.now()),
        );
      });
      timers.push(
        later(function () {
          light([], null);
        }, t + seq.length * 0.24 + 0.3 - SNA.now()),
      );
    });
  });

  // ---------- 4 · harta emoțiilor ----------
  var map = $("[data-map]"),
    dot = $(".tn-dot", map),
    readMood = $("#tn-read-mood"),
    readTech = $("#tn-read-tech");
  var ms = { x: 0.5, y: 0.5 },
    mapLoop = null,
    PROG = [0, 3, 4, 0];
  function mood(x, y) {
    if (x >= 0.5) return y >= 0.5 ? "☀ Vesel · energic" : "☀ Calm · liniștit";
    return y >= 0.5 ? "☾ Tensionat · neliniștit" : "☾ Trist · melancolic";
  }
  function bpmOf(y) {
    return Math.round(56 + y * 112);
  }
  function triad(mode, d) {
    var sc = mode === "major" ? MAJ : HMIN;
    return [dg(sc, d, 60), dg(sc, d + 2, 60), dg(sc, d + 4, 60)];
  }
  function showMap() {
    var mode = ms.x >= 0.5 ? "major" : "minor";
    map.style.setProperty("--x", ms.x * 100 + "%");
    map.style.setProperty("--y", (1 - ms.y) * 100 + "%");
    map.style.setProperty("--pulse", (60 / bpmOf(ms.y)).toFixed(2) + "s");
    readMood.textContent = mood(ms.x, ms.y);
    readTech.textContent = "Do " + mode + " · " + bpmOf(ms.y) + " BPM";
    setMode(mode);
  }
  function startMap() {
    if (mapLoop && mapLoop.on) return;
    clearTimers();
    SNA.stopAll();
    map.classList.add("live");
    mapLoop = SNA.loop(
      function (i, t, dt) {
        var mode = ms.x >= 0.5 ? "major" : "minor",
          y = ms.y;
        mapLoop.set("bpm", bpmOf(y));
        var bar = Math.floor(i / 8) % 4,
          step = i % 8,
          tri = triad(mode, PROG[bar]),
          pat = [0, 1, 2, 3, 2, 1, 2, 1],
          m = pat[step] === 3 ? tri[0] + 12 : tri[pat[step]];
        SNA.note(m, t, dt * (0.4 + (1 - y) * 1.5), { vel: 0.1 + 0.09 * y, lp: 3 + ms.x * 6, sus: 0.4 });
        if (step === 0) {
          SNA.bass(tri[0] - 24, t, dt * 7.6, { vel: 0.24 });
          if (y < 0.5)
            SNA.pad(tri.map(function (n) {
              return n - 12;
            }), t, dt * 7.4, { vel: 0.035, att: 0.25, rel: 0.5, lp: 1200 });
        }
        if (y > 0.55 && step % 2 === 1) SNA.noiseHit(t, { ftype: "highpass", freq: 7000, vel: 0.1, dur: 0.04 });
        if (y > 0.72 && step % 4 === 0) SNA.kick(t);
      },
      bpmOf(ms.y),
      2,
    );
  }
  function stopMap() {
    if (mapLoop) mapLoop.stop();
    map.classList.remove("live");
  }
  var dragging = false;
  function fromEvent(e) {
    var r = map.getBoundingClientRect();
    ms.x = Math.max(0.02, Math.min(0.98, (e.clientX - r.left) / r.width));
    ms.y = Math.max(0.02, Math.min(0.98, 1 - (e.clientY - r.top) / r.height));
    showMap();
  }
  map.addEventListener("pointerdown", function (e) {
    dragging = true;
    map.setPointerCapture(e.pointerId);
    fromEvent(e);
    startMap();
  });
  map.addEventListener("pointermove", function (e) {
    if (dragging) fromEvent(e);
  });
  map.addEventListener("pointerup", function () {
    dragging = false;
  });
  $$("[data-quad]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var p = btn.dataset.quad.split(",");
      ms.x = +p[0];
      ms.y = +p[1];
      showMap();
      startMap();
    });
  });
  $("[data-stop]").addEventListener("click", stopMap);

  // ---------- 5 · modurile ----------
  var MODES = [
    [0, 2, 4, 6, 7, 9, 11],
    [0, 2, 4, 5, 7, 9, 11],
    [0, 2, 4, 5, 7, 9, 10],
    [0, 2, 3, 5, 7, 9, 10],
    [0, 2, 3, 5, 7, 8, 10],
    [0, 1, 3, 5, 7, 8, 10],
    [0, 1, 3, 5, 6, 8, 10],
  ];
  var NAMES = {
    0: "Do", 1: "Re♭", 2: "Re", 3: "Mi♭", 4: "Mi", 5: "Fa", 6: "Fa♯",
    7: "Sol", 8: "La♭", 9: "La", 10: "Si♭", 11: "Si", 12: "Do",
  };
  var scaleBox = $("[data-scale]");
  function drawScale(sc) {
    scaleBox.innerHTML = "";
    sc.concat([12]).forEach(function (s, k) {
      var el = document.createElement("span");
      el.textContent = NAMES[s];
      if (k < 7 && s !== MAJ[k]) el.classList.add("low");
      scaleBox.appendChild(el);
    });
  }
  drawScale(MAJ);
  var modeBtns = $$("[data-mode-i]");
  modeBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      stop();
      var k = +btn.dataset.modeI,
        sc = MODES[k],
        b = 60 / 132,
        t = SNA.now() + 0.06;
      setMode(k <= 2 ? "major" : "minor");
      modeBtns.forEach(function (x) {
        x.classList.toggle("on", x === btn);
      });
      drawScale(sc);
      var cells = $$("span", scaleBox);
      [0, 1, 2, 3, 4, 5, 6, 7, 4, 2, 0].forEach(function (d, j) {
        SNA.note(dg(sc, d, 60), t + j * b * 0.5, b * 0.46, { vel: 0.2 });
        timers.push(
          later(function () {
            cells.forEach(function (c, ci) {
              c.classList.toggle("hit", ci === d);
            });
          }, t + j * b * 0.5 - SNA.now()),
        );
      });
      var tc = t + 11 * b * 0.5;
      SNA.chord([dg(sc, 0, 48), dg(sc, 2, 48), dg(sc, 4, 48), dg(sc, 0, 60)], tc, b * 2.6, { vel: 0.13, strum: 0.03, sus: 0.5 });
      SNA.bass(36, tc, b * 2.6, { vel: 0.2 });
      timers.push(
        later(function () {
          cells.forEach(function (c) {
            c.classList.remove("hit");
          });
        }, tc + b * 2.6 - SNA.now()),
      );
    });
  });

  // ---------- 6 · aceeași scenă ----------
  var scene = $("[data-scene]"),
    cap = $("[data-cap]");
  var CAPS = {
    major: "…vine în vizită cineva drag. Urmează îmbrățișări.",
    minor: "…cineva vine. Nu ar trebui să fie aici.",
    none: "Fără muzică: doar un om care merge spre o ușă.",
  };
  function film(kind) {
    stop();
    scene.classList.remove("play", "major", "minor");
    void scene.offsetWidth;
    if (kind !== "none") scene.classList.add(kind);
    scene.classList.add("play");
    cap.textContent = CAPS[kind];
    $$("[data-film]").forEach(function (b) {
      b.classList.toggle("on", b.dataset.film === kind);
    });
    if (kind === "none") return;
    setMode(kind);
    var t0 = SNA.now() + 0.08;
    if (kind === "major") {
      var b = 60 / 116,
        MEL = [[2, 4, 7, 4], [3, 5, 7, 5], [4, 6, 8, 6], [7, 4, 2, 0]],
        ROOT = [0, 3, 4, 0];
      for (var rep = 0; rep < 2; rep++)
        for (var bar = 0; bar < 4; bar++) {
          var tb = t0 + (rep * 4 + bar) * 4 * b,
            r = ROOT[bar],
            tri = [dg(MAJ, r, 60), dg(MAJ, r + 2, 60), dg(MAJ, r + 4, 60)];
          MEL[bar].forEach(function (d, k) {
            SNA.note(dg(MAJ, d, 72), tb + k * b, b * 0.45, { vel: 0.17, bright: 0.45 });
          });
          // „um-pa”: basul pe 1 și 3, acordul scurt pe 2 și 4
          SNA.bass(dg(MAJ, r, 36), tb, b * 0.5, { vel: 0.3 });
          SNA.bass(dg(MAJ, r + 4, 36), tb + 2 * b, b * 0.5, { vel: 0.26 });
          SNA.chord(tri, tb + b, b * 0.25, { vel: 0.07, sus: 0.3 });
          SNA.chord(tri, tb + 3 * b, b * 0.25, { vel: 0.07, sus: 0.3 });
        }
    } else {
      var bm = 60 / 56;
      SNA.pad([48, 51, 55], t0, bm * 12, { vel: 0.07, att: 1.6, rel: 2, lp: 900 });
      SNA.bass(24, t0, bm * 12, { vel: 0.22, type: "sine", lp: 200 });
      for (var k = 0; k < 11; k++) {
        // bătăi de inimă: „bum-bum”
        SNA.kick(t0 + k * bm);
        SNA.kick(t0 + k * bm + bm * 0.28);
      }
      for (var j = 0; j < 6; j++) SNA.note(j % 2 ? 79 : 80, t0 + j * 2 * bm, 2 * bm, { vel: 0.045, type: "sine", sus: 0.8, att: 0.4 });
      // când se deschide ușa
      var ts = t0 + 9.9;
      SNA.chord([60, 61, 66, 72], ts, 2.4, { vel: 0.12, type: "sawtooth", lp: 3, sus: 0.6, rel: 1.4 });
      SNA.kick(ts);
      SNA.noiseHit(ts, { ftype: "lowpass", freq: 300, vel: 0.8, dur: 1.4 });
    }
  }
  $$("[data-film]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      film(btn.dataset.film);
    });
  });

  // ---------- 7 · sunetele din telefon ----------
  var toast = $("[data-toast]"),
    bars = $$("[data-wave] i");
  var UI = {
    ok: { c: "#34c759", i: "✓", b: "Plată reușită", s: "Ai plătit 45 lei la cafenea", m: "major" },
    msg: { c: "#0a84ff", i: "💬", b: "Mesaj nou", s: "Ana: ai ajuns?", m: "major" },
    err: { c: "#ff3b30", i: "✕", b: "Eroare", s: "Plata nu a putut fi procesată", m: "minor" },
    bat: { c: "#ff9f0a", i: "🔋", b: "Baterie descărcată", s: "Mai ai 5%", m: "minor" },
  };
  var waveT = null;
  function wave(ms) {
    clearInterval(waveT);
    var end = Date.now() + ms;
    waveT = setInterval(function () {
      var live = Date.now() < end;
      bars.forEach(function (b) {
        b.style.height = live ? 8 + Math.random() * 64 + "px" : "8px";
      });
      if (!live) clearInterval(waveT);
    }, 90);
  }
  $$("[data-ui]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      stop();
      var k = btn.dataset.ui,
        u = UI[k],
        t = SNA.now() + 0.03;
      setMode(u.m);
      toast.classList.remove("on");
      void toast.offsetWidth;
      toast.style.setProperty("--tc", u.c);
      $("i", toast).textContent = u.i;
      $("b", toast).textContent = u.b;
      $("span", toast).textContent = u.s;
      toast.classList.add("on");
      if (k === "ok") SNA.chord([72, 76, 79, 84], t, 0.4, { strum: 0.075, vel: 0.16, type: "sine", bright: 0.5 });
      if (k === "msg") {
        SNA.note(84, t, 0.12, { vel: 0.16, type: "sine", bright: 0.6 });
        SNA.note(88, t + 0.12, 0.4, { vel: 0.16, type: "sine", bright: 0.6 });
      }
      if (k === "err") {
        SNA.note(64, t, 0.16, { type: "square", lp: 3, vel: 0.08 });
        SNA.note(58, t + 0.18, 0.4, { type: "square", lp: 3, vel: 0.08 });
      }
      if (k === "bat") {
        SNA.note(67, t, 0.24, { vel: 0.18 });
        SNA.note(63, t + 0.26, 0.24, { vel: 0.18 });
        SNA.note(60, t + 0.52, 0.6, { vel: 0.18 });
      }
      wave(k === "bat" ? 1300 : 800);
      $$("[data-ui]").forEach(function (b) {
        b.classList.toggle("on", b === btn);
      });
    });
  });

  // ---------- 8 · intervalele ----------
  var intBox = $("[data-int]"),
    meter = $("[data-meter]"),
    tis = $$(".ti", intBox);
  function tension(v, shake) {
    meter.style.setProperty("--t", v + "%");
    meter.parentNode.style.setProperty("--t", v + "%");
    meter.style.width = v + "%";
    intBox.classList.toggle("shake", !!shake);
  }
  function dyad(a, b, t, dur) {
    [a, b].forEach(function (m) {
      SNA.note(m, t, dur, { type: "sawtooth", lp: 3.2, sus: 0.7, vel: 0.09, rel: 0.5, att: 0.03 });
    });
  }
  tis.forEach(function (btn) {
    btn.addEventListener("click", function () {
      stop();
      var iv = +btn.dataset.iv,
        tv = +btn.dataset.t;
      tis.forEach(function (x) {
        x.classList.toggle("on", x === btn);
      });
      setMode(iv === 12 || iv === 7 || iv === 4 ? "major" : "minor");
      dyad(60, 60 + iv, SNA.now() + 0.03, 1.7);
      tension(tv, tv >= 80);
      timers.push(
        later(function () {
          intBox.classList.remove("shake");
        }, 2),
      );
    });
  });
  $("[data-resolve]").addEventListener("click", function () {
    stop();
    var t = SNA.now() + 0.03;
    tis.forEach(function (x) {
      x.classList.toggle("on", x.dataset.iv === "6");
    });
    setMode("minor");
    dyad(59, 65, t, 1.3);
    SNA.bass(31, t, 1.3, { vel: 0.22 });
    tension(86, true);
    timers.push(
      later(function () {
        tis.forEach(function (x) {
          x.classList.toggle("on", x.dataset.iv === "4");
        });
        setMode("major");
        tension(18, false);
      }, 1.4),
    );
    dyad(60, 64, t + 1.4, 2);
    SNA.bass(36, t + 1.4, 2, { vel: 0.24 });
  });

  // ---------- 9 · din noapte în zi ----------
  $("[data-sunrise]").addEventListener("click", function () {
    stop();
    setMode("minor");
    var b = 60 / 72,
      t = SNA.now() + 0.06;
    var SEQ = [
      [[48, 55, 60, 63], 2],
      [[44, 56, 60, 63], 2],
      [[46, 58, 62, 65], 2],
      [[43, 55, 59, 62], 2],
      [[48, 55, 60, 64, 67], 4],
    ];
    var tt = t;
    SEQ.forEach(function (c, k) {
      SNA.pad(c[0].slice(1), tt, c[1] * b * 0.95, { vel: 0.05, att: 0.25, rel: 0.8, lp: 1400 });
      SNA.chord(c[0], tt, c[1] * b * 0.9, { vel: 0.12, strum: 0.04, sus: 0.45 });
      SNA.bass(c[0][0] - 12, tt, c[1] * b * 0.95, { vel: 0.24 });
      if (k === SEQ.length - 1) {
        timers.push(
          later(function () {
            setMode("major");
          }, tt - SNA.now()),
        );
        [72, 76, 79, 84, 88].forEach(function (n, j) {
          SNA.note(n, tt + 0.4 + j * 0.16, 0.6, { vel: 0.13, type: "sine", bright: 0.4 });
        });
      }
      tt += c[1] * b;
    });
  });

  // la schimbarea slide-ului: harta se oprește, cronometrele se curăță
  P.addEventListener("sn:slide", function () {
    clearTimers();
    map.classList.remove("live");
  });

  // pentru PDF: totul în starea „explicată”
  window.snFinal = function () {
    ab.classList.add("shown");
    $(".tn-ab-foot").classList.add("shown");
    light(CH.minor, 63);
    ms.x = 0.8;
    ms.y = 0.8;
    showMap();
    map.classList.add("live");
    modeBtns[4].classList.add("on");
    drawScale(MODES[4]);
    scene.classList.add("minor");
    cap.textContent = CAPS.minor;
    toast.style.setProperty("--tc", UI.ok.c);
    $("i", toast).textContent = UI.ok.i;
    $("b", toast).textContent = UI.ok.b;
    $("span", toast).textContent = UI.ok.s;
    toast.classList.add("on");
    tis[4].classList.add("on");
    tension(86);
    setMode("major");
  };
})();
