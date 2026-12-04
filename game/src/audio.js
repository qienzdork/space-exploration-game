/* audio.js — synthesized sound effects with WebAudio. No audio files:
   every beep, ping and chime is built from oscillators at run time. */
(function () {
  'use strict';

  var ctx = null;
  var muted = false;
  var thrustOsc = null;
  var thrustGain = null;

  function ensureCtx() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    var c = ensureCtx();
    if (!c) return;
    var t = c.currentTime;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  /** Short UI click. */
  function click() { tone(880, 0.07, 'square', 0.05); }

  /** Sonar ping for a scan sweep. */
  function scanPing() {
    tone(520, 0.5, 'sine', 0.14, 1240);
    setTimeout(function () { tone(780, 0.35, 'sine', 0.08, 1560); }, 90);
  }

  /** Bright arpeggio when a site is charted. */
  function discovery() {
    tone(523, 0.16, 'triangle', 0.14);
    setTimeout(function () { tone(659, 0.16, 'triangle', 0.14); }, 110);
    setTimeout(function () { tone(784, 0.3, 'triangle', 0.16); }, 220);
    setTimeout(function () { tone(1046, 0.4, 'sine', 0.1); }, 330);
  }

  /** Low clunk when docking and harvesting. */
  function dock() {
    tone(180, 0.18, 'sawtooth', 0.1, 90);
    setTimeout(function () { tone(1200, 0.12, 'sine', 0.07); }, 120);
  }

  /** Warning buzz for low fuel or hull damage. */
  function alarm() {
    tone(220, 0.22, 'square', 0.09, 160);
    setTimeout(function () { tone(220, 0.22, 'square', 0.09, 160); }, 260);
  }

  /** Start the looping engine rumble while thrusting. */
  function thrustStart() {
    if (muted || thrustOsc) return;
    var c = ensureCtx();
    if (!c) return;
    thrustOsc = c.createOscillator();
    thrustGain = c.createGain();
    thrustOsc.type = 'sawtooth';
    thrustOsc.frequency.value = 52;
    thrustGain.gain.value = 0.045;
    var filter = c.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 320;
    thrustOsc.connect(filter); filter.connect(thrustGain); thrustGain.connect(c.destination);
    thrustOsc.start();
  }

  /** Stop the engine rumble. */
  function thrustStop() {
    if (!thrustOsc) return;
    try { thrustOsc.stop(); } catch (e) { /* already stopped */ }
    thrustOsc = null; thrustGain = null;
  }

  function toggleMute() {
    muted = !muted;
    if (muted) thrustStop();
    return muted;
  }

  function isMuted() { return muted; }

  window.HeliosAudio = {
    click: click, scanPing: scanPing, discovery: discovery, dock: dock,
    alarm: alarm, thrustStart: thrustStart, thrustStop: thrustStop,
    toggleMute: toggleMute, isMuted: isMuted, ensureCtx: ensureCtx
  };
})();
