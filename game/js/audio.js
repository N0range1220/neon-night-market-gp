// All sound is synthesised with WebAudio: a little two-stroke engine hum
// that follows your speed, countdown beeps, pickup chimes, boost whooshes
// and a finish fanfare. No audio files, nothing fetched.
(function (global) {
  'use strict';

  var ctx = null, master = null, engineOsc = null, engineGain = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    // engine: sawtooth through a lowpass, pitch set every frame
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 60;
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 900;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(filter); filter.connect(engineGain); engineGain.connect(master);
    engineOsc.start();
    return true;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ctx) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, filterFreq, delay) {
    if (!ctx) return;
    var t0 = ctx.currentTime + (delay || 0);
    var len = Math.floor(ctx.sampleRate * dur);
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = filterFreq || 1200;
    var gain = ctx.createGain(); gain.gain.value = vol || 0.2;
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start(t0);
  }

  var api = {
    unlock: ensure,
    setMuted: function (m) {
      muted = !!m;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted: function () { return muted; },
    // speedRatio 0..1.5, revving raises pitch on the grid
    engine: function (speedRatio, running) {
      if (!ctx || !engineOsc) return;
      var target = running ? 55 + speedRatio * 165 : 0;
      engineOsc.frequency.setTargetAtTime(Math.max(40, target), ctx.currentTime, 0.06);
      engineGain.gain.setTargetAtTime(running ? 0.05 + Math.min(0.06, speedRatio * 0.05) : 0, ctx.currentTime, 0.09);
    },
    click: function () { tone(660, 0.07, 'triangle', 0.15); },
    countBeep: function (go) {
      if (go) { tone(880, 0.5, 'square', 0.16); tone(1320, 0.5, 'triangle', 0.12); }
      else tone(440, 0.22, 'square', 0.14);
    },
    pickup: function () { tone(880, 0.1, 'triangle', 0.2); tone(1318, 0.16, 'triangle', 0.2, null, 0.08); },
    coin: function () { tone(1568, 0.09, 'sine', 0.14); tone(2093, 0.14, 'sine', 0.12, null, 0.05); },
    boost: function () { noise(0.7, 0.22, 700); tone(220, 0.7, 'sawtooth', 0.07, 880); },
    shield: function () { tone(523, 0.35, 'sine', 0.16, 784); },
    drop: function () { tone(392, 0.18, 'triangle', 0.16, 196); },
    spin: function () { tone(720, 0.7, 'square', 0.1, 140); },
    crash: function () { noise(0.3, 0.3, 300); tone(90, 0.3, 'sine', 0.3, 45); },
    bump: function () { noise(0.12, 0.16, 500); },
    drift: function () { noise(0.25, 0.05, 2400); },
    close: function () { tone(1047, 0.12, 'triangle', 0.16); },
    lap: function () { tone(784, 0.14, 'triangle', 0.18); tone(1047, 0.22, 'triangle', 0.18, null, 0.12); },
    fanfare: function () {
      [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) {
        tone(f, 0.34, 'triangle', 0.2, null, i * 0.16);
      });
    }
  };

  global.NM = global.NM || {};
  global.NM.audio = api;
})(typeof window !== 'undefined' ? window : globalThis);
