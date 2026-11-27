/* Procedural sound, no audio files: engine hum, ring chime,
   landing jingle and crash thud, all from the Web Audio API. */
'use strict';

var AudioSys = {
  ctx: null, master: null, eng: null, engGain: null, muted: false,
  init: function () {
    if (this.ctx) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
      this.eng = this.ctx.createOscillator();
      this.eng.type = 'sawtooth';
      this.eng.frequency.value = 70;
      var filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass'; filt.frequency.value = 420;
      this.engGain = this.ctx.createGain();
      this.engGain.gain.value = 0;
      this.eng.connect(filt); filt.connect(this.engGain);
      this.engGain.connect(this.master);
      this.eng.start();
    } catch (e) { this.ctx = null; }
  },
  update: function (speed, throttle, flying) {
    if (!this.ctx || this.muted) return;
    var f = 55 + (speed / CFG.MAX_SPEED) * 90 + throttle * 22;
    this.eng.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.08);
    this.engGain.gain.setTargetAtTime(flying ? 0.5 : 0.12,
      this.ctx.currentTime, 0.1);
  },
  blip: function (freq, dur, type, vol, when) {
    if (!this.ctx || this.muted) return;
    var t0 = this.ctx.currentTime + (when || 0);
    var o = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.5, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  },
  chime: function () {
    this.blip(880, 0.22, 'sine', 0.5);
    this.blip(1318, 0.3, 'sine', 0.4, 0.09);
  },
  thud: function () {
    this.blip(90, 0.5, 'triangle', 0.8);
    this.blip(55, 0.7, 'sine', 0.7, 0.05);
  },
  jingle: function () {
    var notes = [523, 659, 784, 1046];
    for (var i = 0; i < notes.length; i++) {
      this.blip(notes[i], 0.32, 'triangle', 0.45, i * 0.13);
    }
  }
};
