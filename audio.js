/* ============================================================
   シネマ音響エンジン（Web Audio）
   アプリ内のすべての音に、映画館向けの EQ・コンプ・残響・
   ラウドネス調整を「自動で」適用する。操作は不要。
   ============================================================ */
(function () {
  'use strict';
  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, input = null, master = null, analyser = null;
  var muted = false;
  var ambience = null, demoBus = null, demoEndTimer = null, demoEndCb = null;

  /* ---------- 大ホールの残響インパルス（2.4秒・ステレオ） ---------- */
  function makeReverb(seconds, decay) {
    var rate = ctx.sampleRate, len = Math.max(1, Math.floor(rate * seconds));
    var buf = ctx.createBuffer(2, len, rate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) {
        var t = i / len;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
      }
      var early = [0.008, 0.017, 0.027, 0.039, 0.052];
      for (var k = 0; k < early.length; k++) {
        var idx = Math.floor((early[k] + (ch ? 0.0025 : 0)) * rate);
        if (idx < len) d[idx] += (0.55 - k * 0.09) * (ch ? -1 : 1);
      }
    }
    return buf;
  }

  /* ---------- 初期化：チェーン全体を構築 ---------- */
  function init() {
    if (ctx) return true;
    if (!AC) return false;
    ctx = new AC();
    input = ctx.createGain();
    input.gain.value = 1;

    var low = ctx.createBiquadFilter();  low.type = 'lowshelf';  low.frequency.value = 80;    low.gain.value = 6;
    var sub = ctx.createBiquadFilter();  sub.type = 'peaking';   sub.frequency.value = 48;    sub.Q.value = 0.8; sub.gain.value = 4;
    var mud = ctx.createBiquadFilter();  mud.type = 'peaking';   mud.frequency.value = 320;   mud.Q.value = 1.1; mud.gain.value = -3;
    var pres = ctx.createBiquadFilter(); pres.type = 'peaking';  pres.frequency.value = 3000; pres.Q.value = 1.0; pres.gain.value = 3.5;
    var air = ctx.createBiquadFilter();  air.type = 'highshelf'; air.frequency.value = 11000; air.gain.value = 2;

    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 18; comp.ratio.value = 5;
    comp.attack.value = 0.004; comp.release.value = 0.24;

    var dry = ctx.createGain(); dry.gain.value = 0.86;
    var wet = ctx.createGain(); wet.gain.value = 0.3;
    var conv = ctx.createConvolver(); conv.normalize = true; conv.buffer = makeReverb(2.4, 2.7);

    master = ctx.createGain();
    master.gain.value = muted ? 0.0001 : 0.85;

    var limiter = ctx.createWaveShaper();
    var n = 1024, curve = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      var x = (i / (n - 1)) * 2 - 1;
      curve[i] = Math.tanh(x * 1.3) / Math.tanh(1.3);
    }
    limiter.curve = curve; limiter.oversample = '2x';

    analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.82;

    input.connect(low); low.connect(sub); sub.connect(mud); mud.connect(pres); pres.connect(air); air.connect(comp);
    comp.connect(dry); dry.connect(master);
    comp.connect(conv); conv.connect(wet); wet.connect(master);
    master.connect(analyser); analyser.connect(limiter); limiter.connect(ctx.destination);
    return true;
  }

  function ready() {
    if (!ctx) { if (!init()) return false; }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    return true;
  }

  function unlock() { ready(); }

  function setMuted(m) {
    muted = !!m;
    if (ctx) {
      var t = ctx.currentTime;
      try {
        master.gain.cancelScheduledValues(t);
        master.gain.setTargetAtTime(muted ? 0.0001 : 0.85, t, 0.04);
      } catch (e) {}
    }
  }
  function isMuted() { return muted; }

  /* ---------- 音の部品 ---------- */
  function tone(dest, type, f0, f1, t0, dur, peak, opt) {
    opt = opt || {};
    var o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(1, f0), t0);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
    var g = ctx.createGain();
    var a = opt.attack != null ? opt.attack : 0.008;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    var node = o;
    if (opt.lowpass) {
      var f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(opt.lowpass, t0);
      if (opt.lowpassTo) f.frequency.exponentialRampToValueAtTime(opt.lowpassTo, t0 + dur);
      o.connect(f); node = f;
    }
    node.connect(g);
    var out = g;
    if (opt.pan != null && ctx.createStereoPanner) {
      var p = ctx.createStereoPanner();
      p.pan.setValueAtTime(opt.pan, t0);
      if (opt.panTo != null) p.pan.linearRampToValueAtTime(opt.panTo, t0 + dur);
      g.connect(p); out = p;
    }
    out.connect(dest || input);
    o.start(t0); o.stop(t0 + dur + 0.06);
    return o;
  }

  function noise(dest, t0, dur, peak, filterType, freq, opt) {
    opt = opt || {};
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter();
    f.type = filterType || 'lowpass';
    f.frequency.setValueAtTime(freq || 800, t0);
    if (opt.freqTo) f.frequency.exponentialRampToValueAtTime(opt.freqTo, t0 + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + (opt.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g);
    var out = g;
    if (opt.pan != null && ctx.createStereoPanner) {
      var p = ctx.createStereoPanner();
      p.pan.setValueAtTime(opt.pan, t0);
      if (opt.panTo != null) p.pan.linearRampToValueAtTime(opt.panTo, t0 + dur);
      g.connect(p); out = p;
    }
    out.connect(dest || input);
    src.start(t0);
    return src;
  }

  /* ---------- 操作音（すべてチェーンを通る） ---------- */
  function uiMove() {
    if (!ready()) return;
    var t = ctx.currentTime;
    tone(input, 'triangle', 260, 190, t, 0.07, 0.05);
  }
  function uiConfirm() {
    if (!ready()) return;
    var t = ctx.currentTime;
    tone(input, 'sine', 110, 48, t, 0.32, 0.26);
    tone(input, 'triangle', 520, 660, t, 0.09, 0.03);
    noise(input, t, 0.05, 0.045, 'highpass', 1200);
  }
  function uiBack() {
    if (!ready()) return;
    var t = ctx.currentTime;
    tone(input, 'triangle', 220, 140, t, 0.09, 0.05);
  }
  function uiError() {
    if (!ready()) return;
    var t = ctx.currentTime;
    tone(input, 'sawtooth', 130, 110, t, 0.14, 0.035, { lowpass: 600 });
  }

  /* ---------- アンビエント（ホーム画面の低い空気感） ---------- */
  function startAmbience() {
    if (!ready() || ambience) return;
    var t = ctx.currentTime;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 3);
    g.connect(input);

    var o1 = ctx.createOscillator(); o1.type = 'sine'; o1.frequency.value = 55;
    var o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 82.5;
    var g1 = ctx.createGain(); g1.gain.value = 0.5;
    var g2 = ctx.createGain(); g2.gain.value = 0.25;
    o1.connect(g1); g1.connect(g);
    o2.connect(g2); g2.connect(g);

    var len = Math.floor(ctx.sampleRate * 5);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    var last = 0;
    for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    var ns = ctx.createBufferSource(); ns.buffer = buf; ns.loop = true;
    var nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 260;
    var ng = ctx.createGain(); ng.gain.value = 0.35;
    ns.connect(nf); nf.connect(ng); ng.connect(g);

    var lfo = ctx.createOscillator(); lfo.frequency.value = 0.06;
    var lg = ctx.createGain(); lg.gain.value = 0.02;
    lfo.connect(lg); lg.connect(g.gain);

    o1.start(); o2.start(); ns.start(); lfo.start();
    ambience = { g: g, o1: o1, o2: o2, ns: ns, lfo: lfo };
  }

  function stopAmbience() {
    if (!ambience) return;
    var a = ambience; ambience = null;
    var t = ctx.currentTime;
    try { a.g.gain.cancelScheduledValues(t); a.g.gain.setTargetAtTime(0.0001, t, 0.2); } catch (e) {}
    setTimeout(function () {
      [a.o1, a.o2, a.ns, a.lfo].forEach(function (n) { try { n.stop(); } catch (e) {} });
    }, 800);
  }

  /* ---------- シネマ音響デモ（約13秒の劇場サウンド） ---------- */
  function impact(bus, t, peak, dur) {
    tone(bus, 'sine', 95, 28, t, dur, peak, { attack: 0.006 });
    noise(bus, t, 0.3, peak * 0.5, 'lowpass', 180, { attack: 0.004 });
    noise(bus, t, 0.08, peak * 0.22, 'highpass', 1800, { attack: 0.002 });
  }
  function braam(bus, t, freqs, dur, peak) {
    freqs.forEach(function (f, i) {
      tone(bus, i % 2 ? 'sawtooth' : 'square', f, f * 0.985, t, dur, peak * (i === 0 ? 1 : 0.55),
        { attack: 0.09, lowpass: 520, lowpassTo: 160 });
    });
  }

  function stopDemo() {
    if (demoEndTimer) { clearTimeout(demoEndTimer); demoEndTimer = null; }
    demoEndCb = null;
    if (demoBus) {
      var b = demoBus; demoBus = null;
      var t = ctx.currentTime;
      try { b.gain.cancelScheduledValues(t); b.gain.setTargetAtTime(0.0001, t, 0.08); } catch (e) {}
      setTimeout(function () { try { b.disconnect(); } catch (e) {} }, 700);
    }
  }

  function playDemo(onEnd) {
    if (!ready()) return 0;
    stopDemo();
    var bus = ctx.createGain(); bus.gain.value = 1; bus.connect(input); demoBus = bus;
    var t = ctx.currentTime + 0.12;

    /* 立ち上がり：ライザー＋サブドローン */
    noise(bus, t, 2.6, 0.15, 'bandpass', 260, { freqTo: 3200, attack: 1.6, pan: -0.6, panTo: 0.4 });
    tone(bus, 'sine', 55, 38, t, 3.6, 0.4, { attack: 0.6 });

    /* 1発目 */
    impact(bus, t + 2.6, 0.8, 0.9);
    braam(bus, t + 2.6, [55, 55.6, 110], 2.4, 0.13);

    /* サラウンド・スイープ */
    noise(bus, t + 4.6, 1.6, 0.1, 'bandpass', 1400, { attack: 0.4, pan: -1, panTo: 1 });
    tone(bus, 'triangle', 330, 660, t + 4.6, 1.5, 0.05, { attack: 0.3, pan: 1, panTo: -1 });

    /* 2発目（最大） */
    impact(bus, t + 6.2, 0.92, 1.3);
    braam(bus, t + 6.2, [55, 82.5, 110, 138.6], 3.0, 0.11);

    /* 和太鼓の連打 */
    [0, 0.35, 0.7].forEach(function (dt, i) {
      tone(bus, 'sine', 130, 44, t + 8.3 + dt, 0.4, 0.48, { attack: 0.005, pan: i % 2 ? 0.35 : -0.35 });
      noise(bus, t + 8.3 + dt, 0.06, 0.11, 'bandpass', 900);
    });

    /* ラストの大爆発＋残響 */
    impact(bus, t + 9.9, 0.98, 2.4);
    tone(bus, 'sine', 1760, 880, t + 9.9, 2.2, 0.022, { attack: 0.4 });
    braam(bus, t + 9.9, [41.2, 55, 82.5], 3.2, 0.1);

    var total = 13.2;
    if (typeof onEnd === 'function') {
      demoEndCb = onEnd;
      demoEndTimer = setTimeout(function () {
        demoEndTimer = null;
        var cb = demoEndCb; demoEndCb = null;
        try { if (bus === demoBus) { demoBus = null; bus.disconnect(); } } catch (e) {}
        if (cb) cb();
      }, total * 1000);
    }
    return total;
  }

  window.CinemaAudio = {
    unlock: unlock,
    ready: ready,
    setMuted: setMuted,
    isMuted: isMuted,
    move: uiMove,
    confirm: uiConfirm,
    back: uiBack,
    error: uiError,
    startAmbience: startAmbience,
    stopAmbience: stopAmbience,
    playDemo: playDemo,
    stopDemo: stopDemo,
    getAnalyser: function () { return analyser; }
  };
})();
