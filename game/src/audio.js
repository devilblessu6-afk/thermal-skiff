"use strict";
/* Thermal Skiff — tiny synthesized sound.
   No audio files: every cue is an oscillator envelope, created
   lazily on the first user gesture so browsers stay happy.
   Muting is remembered for the session only. */

var Sound = {
  ctx: null,
  muted: false,

  wake: function () {
    if (this.ctx || typeof window === "undefined") return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch (err) { this.ctx = null; }
  },

  tone: function (freq, dur, type, gain, slideTo, delay) {
    if (this.muted || !this.ctx) return;
    var t0 = this.ctx.currentTime + (delay || 0);
    var osc = this.ctx.createOscillator();
    var amp = this.ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(30, slideTo), t0 + dur);
    }
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  },

  launch: function () {
    this.tone(392, 0.35, "triangle", 0.10, 784);
    this.tone(587, 0.30, "sine", 0.06, 880, 0.08);
  },

  mote: function (combo) {
    var step = Math.min(combo || 0, 12);
    this.tone(880 * Math.pow(1.059, step), 0.16, "sine", 0.10);
    this.tone(1320 * Math.pow(1.059, step), 0.12, "sine", 0.05, null, 0.04);
  },

  hoop: function () {
    this.tone(659, 0.22, "triangle", 0.12);
    this.tone(988, 0.30, "triangle", 0.12, null, 0.09);
    this.tone(1319, 0.38, "sine", 0.08, null, 0.18);
  },

  thermal: function () {
    this.tone(220, 0.7, "sine", 0.05, 520);
  },

  bump: function () {
    this.tone(140, 0.28, "sawtooth", 0.10, 70);
    this.tone(90, 0.35, "square", 0.05, 55, 0.02);
  },

  thunder: function () {
    this.tone(70, 0.8, "sawtooth", 0.07, 38);
    this.tone(1200, 0.08, "square", 0.03, 300);
  },

  stall: function () {
    this.tone(520, 0.18, "square", 0.04, 390);
    this.tone(520, 0.18, "square", 0.04, 390, 0.22);
  },

  landed: function () {
    var notes = [523, 659, 784, 1047];
    for (var i = 0; i < notes.length; i++) {
      this.tone(notes[i], 0.42, "triangle", 0.11, null, i * 0.13);
    }
  },

  lost: function () {
    var notes = [440, 349, 262, 196];
    for (var i = 0; i < notes.length; i++) {
      this.tone(notes[i], 0.5, "triangle", 0.10, null, i * 0.18);
    }
  },

  toggleMute: function () {
    this.muted = !this.muted;
    return this.muted;
  }
};
