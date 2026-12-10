// Bazele sunetului · toate sunetele sunt făcute în browser (Web Audio), fără fișiere audio.
// Browserul pornește sunetul doar după primul click sau prima tastă pe laptop: de aceea în bară e „Pornește sunetul”.
// SNA.note(), SNA.chord(), SNA.loop() pentru muzică; SNA.clap(), SNA.room() pentru acustică.
(function () {
  "use strict";
  var AC = null,
    master = null,
    bus = null,
    an = null,
    muted = false,
    subs = [],
    playing = 0;

  function ctx() {
    if (!AC) {
      try {
        AC = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        return null;
      }
      var comp = AC.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 12;
      comp.ratio.value = 4;
      master = AC.createGain();
      master.gain.value = muted ? 0 : 0.9;
      bus = AC.createGain();
      bus.connect(comp);
      comp.connect(master);
      // „urechea” prezentării: desenele care se mișcă după sunet citesc de aici
      an = AC.createAnalyser();
      an.fftSize = 2048;
      an.smoothingTimeConstant = 0.6;
      master.connect(an);
      master.connect(AC.destination);
      AC.onstatechange = notify;
    }
    return AC;
  }
  function ready() {
    return !!AC && AC.state === "running";
  }
  function notify() {
    subs.forEach(function (f) {
      f({ ready: ready(), muted: muted, playing: playing > 0 });
    });
  }
  function unlock() {
    var a = ctx();
    if (a && a.state !== "running") a.resume().then(notify, notify);
    notify();
  }
  // wasReady: dacă sunetul mergea deja ÎNAINTE de click-ul ăsta (butonul de sunet are nevoie să știe)
  var wasReady = false;
  ["pointerdown", "keydown", "touchend"].forEach(function (ev) {
    addEventListener(
      ev,
      function () {
        if (ev !== "touchend") wasReady = ready();
        unlock();
      },
      { capture: true, passive: true },
    );
  });
  function setMuted(m) {
    muted = !!m;
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, AC.currentTime, 0.05);
    notify();
  }
  function out() {
    ctx();
    return bus;
  }
  function now() {
    var a = ctx();
    return a ? a.currentTime : 0;
  }
  function mtof(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  // ce sună acum: ca să le putem opri pe toate când schimbi slide-ul
  var live = [];
  function keep(n, end) {
    live.push(n);
    playing++;
    notify();
    n.onended = function () {
      var i = live.indexOf(n);
      if (i >= 0) live.splice(i, 1);
      playing = Math.max(0, playing - 1);
      notify();
    };
    return n;
  }

  // ---------- instrumente ----------
  // o notă „de pian electric”: atac scurt, se stinge singură
  function note(midi, t, dur, o) {
    o = o || {};
    var a = ctx();
    if (!a) return;
    t = Math.max(t || 0, a.currentTime);
    dur = dur || 0.5;
    var f = mtof(midi),
      v = o.vel == null ? 0.2 : o.vel,
      rel = o.rel == null ? 0.25 : o.rel;
    var g = a.createGain(),
      lp = a.createBiquadFilter(),
      o1 = a.createOscillator(),
      o2 = a.createOscillator(),
      g2 = a.createGain();
    o1.type = o.type || "triangle";
    o1.frequency.value = f;
    o2.type = "sine";
    o2.frequency.value = f * 2;
    g2.gain.value = o.bright == null ? 0.28 : o.bright;
    lp.type = "lowpass";
    lp.frequency.value = Math.min(12000, f * (o.lp || 7));
    o1.connect(lp);
    o2.connect(g2);
    g2.connect(lp);
    lp.connect(g);
    g.connect(o.dest || out());
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.att || 0.01));
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * (o.sus == null ? 0.35 : o.sus)), t + Math.max(0.05, dur * 0.9));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + rel + 0.05);
    o2.stop(t + dur + rel + 0.05);
    keep(o1);
    return o1;
  }
  // pad: sunet lung, moale (pentru filme)
  function pad(midis, t, dur, o) {
    o = o || {};
    var a = ctx();
    if (!a) return;
    t = Math.max(t || 0, a.currentTime);
    var g = a.createGain(),
      lp = a.createBiquadFilter(),
      v = o.vel == null ? 0.09 : o.vel;
    lp.type = "lowpass";
    lp.frequency.value = o.lp || 1600;
    lp.Q.value = 0.7;
    lp.connect(g);
    g.connect(o.dest || out());
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.att || 0.6));
    g.gain.setValueAtTime(v, t + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + (o.rel || 1.2));
    midis.forEach(function (m) {
      [-6, 6].forEach(function (det) {
        var osc = a.createOscillator();
        osc.type = o.type || "sawtooth";
        osc.frequency.value = mtof(m);
        osc.detune.value = det;
        osc.connect(lp);
        osc.start(t);
        osc.stop(t + dur + (o.rel || 1.2) + 0.1);
        keep(osc);
      });
    });
  }
  function chord(midis, t, dur, o) {
    midis.forEach(function (m, k) {
      note(m, (t || now()) + (o && o.strum ? k * o.strum : 0), dur, o);
    });
  }
  // zgomot alb (pentru palme, vânt, pași)
  var noiseBuf = null;
  function noise() {
    var a = ctx();
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }
  function noiseHit(t, o) {
    o = o || {};
    var a = ctx();
    if (!a) return;
    t = Math.max(t || 0, a.currentTime);
    var s = a.createBufferSource(),
      f = a.createBiquadFilter(),
      g = a.createGain();
    s.buffer = noise();
    f.type = o.ftype || "bandpass";
    f.frequency.value = o.freq || 1200;
    f.Q.value = o.q || 0.8;
    s.connect(f);
    f.connect(g);
    g.connect(o.dest || out());
    var v = o.vel || 0.6,
      d = o.dur || 0.12;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.start(t, Math.random() * 1.5);
    s.stop(t + d + 0.02);
    keep(s);
  }
  // o bătaie din palme: 3 pocnituri foarte apropiate + coada
  function clap(t, dest) {
    t = Math.max(t || 0, now());
    [0, 0.011, 0.022].forEach(function (dt, k) {
      noiseHit(t + dt, { freq: 1500, q: 1.1, vel: k === 2 ? 0.9 : 0.55, dur: k === 2 ? 0.16 : 0.03, dest: dest });
    });
  }
  function kick(t, dest) {
    var a = ctx();
    if (!a) return;
    t = Math.max(t || 0, a.currentTime);
    var o = a.createOscillator(),
      g = a.createGain();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
    g.gain.setValueAtTime(0.9, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    o.connect(g);
    g.connect(dest || out());
    o.start(t);
    o.stop(t + 0.45);
    keep(o);
  }
  function bass(midi, t, dur, o) {
    o = o || {};
    var a = ctx();
    if (!a) return;
    t = Math.max(t || 0, a.currentTime);
    var osc = a.createOscillator(),
      g = a.createGain(),
      lp = a.createBiquadFilter();
    osc.type = o.type || "triangle";
    osc.frequency.value = mtof(midi);
    lp.type = "lowpass";
    lp.frequency.value = o.lp || 600;
    osc.connect(lp);
    lp.connect(g);
    g.connect(o.dest || out());
    var v = o.vel || 0.32;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.015);
    g.gain.exponentialRampToValueAtTime(v * 0.6, t + dur * 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
    osc.start(t);
    osc.stop(t + dur + 0.15);
    keep(osc);
  }

  // ---------- camere: reverberația ----------
  // Răspunsul unei camere: zgomot care se stinge cu 60 dB în „rt” secunde (RT60).
  // rtLow: cât rezistă basul; bright: cât de „strălucitoare” sunt reflexiile (faianță = mult).
  var irCache = {};
  function impulse(rt, o) {
    o = o || {};
    var a = ctx(),
      rtLow = o.rtLow || rt,
      bright = o.bright == null ? 0.5 : o.bright,
      early = o.early || 0;
    var key = [rt, rtLow, bright, early].map(function (x) {
      return x.toFixed(2);
    }).join("|");
    if (irCache[key]) return irCache[key];
    var sr = a.sampleRate,
      len = Math.max(0.1, Math.max(rt, rtLow) * 1.15),
      n = Math.floor(sr * len),
      buf = a.createBuffer(2, n, sr);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch),
        lpState = 0,
        lpA = 0.12 + 0.6 * (1 - bright);
      for (var i = 0; i < n; i++) {
        var t = i / sr,
          w = Math.random() * 2 - 1;
        lpState += (w - lpState) * (1 - lpA);
        var hi = w - lpState,
          lo = lpState;
        var eHi = Math.exp((-6.91 * t) / rt),
          eLo = Math.exp((-6.91 * t) / rtLow);
        d[i] = (hi * eHi * (0.4 + bright) + lo * eLo * 1.1) * 0.5;
      }
      // primele reflexii (pereții apropiați), mai clare în camere mici și goale
      for (var k = 0; k < early; k++) {
        var at = Math.floor(sr * (0.004 + Math.random() * 0.03 + k * 0.004));
        if (at < n) d[at] += (Math.random() < 0.5 ? -1 : 1) * (0.9 - k * 0.07);
      }
    }
    irCache[key] = buf;
    return buf;
  }
  // un „loc” prin care trece sunetul: sec (direct) + cameră (reverberație)
  function room(rt, o) {
    o = o || {};
    var a = ctx();
    if (!a) return null;
    var input = a.createGain(),
      dry = a.createGain(),
      wet = a.createGain(),
      conv = a.createConvolver();
    conv.buffer = impulse(rt, o);
    dry.gain.value = o.dry == null ? 0.9 : o.dry;
    wet.gain.value = o.wet == null ? Math.min(1.1, 0.35 + rt * 0.35) : o.wet;
    input.connect(dry);
    input.connect(conv);
    conv.connect(wet);
    dry.connect(o.dest || out());
    wet.connect(o.dest || out());
    return input;
  }
  // ecou „flutter” între doi pereți paraleli: repetiții rapide, metalice
  function flutter(o) {
    o = o || {};
    var a = ctx();
    if (!a) return null;
    var input = a.createGain(),
      dl = a.createDelay(1),
      fb = a.createGain(),
      hp = a.createBiquadFilter();
    dl.delayTime.value = o.time || 0.028;
    fb.gain.value = o.fb || 0.72;
    hp.type = "highpass";
    hp.frequency.value = 700;
    input.connect(out());
    input.connect(dl);
    dl.connect(hp);
    hp.connect(fb);
    fb.connect(dl);
    hp.connect(out());
    return input;
  }

  // ---------- buclă (ritm) ----------
  // step(i, t, dt) e chemat pentru fiecare pas; pașii se programează puțin înainte, ca să nu sacadeze
  function loop(step, bpm, perBeat) {
    var a = ctx();
    if (!a) return { stop: function () {}, set: function () {} };
    var st = { bpm: bpm || 100, per: perBeat || 2, i: 0, next: a.currentTime + 0.06, on: true };
    playing++;
    notify();
    function dt() {
      return 60 / st.bpm / st.per;
    }
    var timer = setInterval(function () {
      if (!st.on) return;
      while (st.next < a.currentTime + 0.12) {
        step(st.i, st.next, dt());
        st.next += dt();
        st.i++;
      }
    }, 25);
    var ctl = {
      stop: function () {
        if (!st.on) return;
        st.on = false;
        clearInterval(timer);
        playing = Math.max(0, playing - 1);
        notify();
      },
      set: function (k, v) {
        st[k] = v;
      },
      get on() {
        return st.on;
      },
    };
    loops.push(ctl);
    return ctl;
  }
  var loops = [];

  // oprește tot ce sună (la schimbarea slide-ului)
  function stopAll() {
    loops.forEach(function (l) {
      l.stop();
    });
    loops = [];
    live.slice().forEach(function (n) {
      try {
        n.stop();
      } catch (e) {}
    });
  }

  // reda o melodie: notes = [[midi sau null, durată în bătăi], …]
  function melody(notes, bpm, o) {
    o = o || {};
    var t = now() + 0.05,
      b = 60 / (bpm || 110);
    notes.forEach(function (n) {
      if (n[0] != null) note(n[0], t, n[1] * b * (o.legato || 0.9), o);
      t += n[1] * b;
    });
    return t;
  }

  // nivelul sunetului acum (0…1), pentru vizualizări
  var tdata = null;
  function level() {
    if (!an) return 0;
    if (!tdata) tdata = new Float32Array(an.fftSize);
    an.getFloatTimeDomainData(tdata);
    var s = 0;
    for (var i = 0; i < tdata.length; i++) s += tdata[i] * tdata[i];
    return Math.sqrt(s / tdata.length);
  }
  // zgomot „roz” scurt, trecut prin 6 filtre (câte unul pe bandă: 125 Hz … 4 kHz); gains în dB
  function bands(gainsDb, t, dur, dest) {
    var a = ctx();
    if (!a) return;
    t = Math.max(t || 0, a.currentTime);
    var s = a.createBufferSource(),
      g = a.createGain(),
      last = s;
    s.buffer = noise();
    s.loop = true;
    [125, 250, 500, 1000, 2000, 4000].forEach(function (f, i) {
      var bq = a.createBiquadFilter();
      bq.type = i === 0 ? "lowshelf" : i === 5 ? "highshelf" : "peaking";
      bq.frequency.value = f;
      bq.Q.value = 1.1;
      bq.gain.value = gainsDb[i];
      last.connect(bq);
      last = bq;
    });
    // un pic de „roz”: mai puține înalte decât zgomotul alb
    var tilt = a.createBiquadFilter();
    tilt.type = "lowpass";
    tilt.frequency.value = 5000;
    last.connect(tilt);
    tilt.connect(g);
    g.connect(dest || out());
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.04);
    g.gain.setValueAtTime(0.5, t + dur - 0.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.start(t);
    s.stop(t + dur + 0.05);
    keep(s);
  }

  // redă un sunet înregistrat (ex. vocea de la microfon) prin dest
  function playBuffer(buf, dest) {
    var a = ctx();
    if (!a || !buf) return null;
    var src = a.createBufferSource();
    src.buffer = buf;
    src.connect(dest || out());
    src.start(a.currentTime + 0.03);
    keep(src);
    return src;
  }

  window.SNA = {
    ctx: ctx,
    now: now,
    ready: ready,
    unlock: unlock,
    mute: setMuted,
    get muted() {
      return muted;
    },
    get wasReady() {
      return wasReady;
    },
    on: function (f) {
      subs.push(f);
      f({ ready: ready(), muted: muted, playing: playing > 0 });
    },
    out: out,
    mtof: mtof,
    note: note,
    chord: chord,
    pad: pad,
    bass: bass,
    kick: kick,
    noiseHit: noiseHit,
    clap: clap,
    impulse: impulse,
    room: room,
    flutter: flutter,
    loop: loop,
    level: level,
    playBuffer: playBuffer,
    bands: bands,
    noise: noise,
    melody: melody,
    stopAll: stopAll,
  };
})();
