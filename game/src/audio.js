'use strict';
/* Spotlight Atelier — fully synthesized WebAudio sound (no audio files). */
const Sound = (() => {
  let ctx = null, master = null, padNodes = null;
  let muted = false, unlocked = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, type, vol, delay, glideTo) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol || 0.2, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  function noiseBurst(dur, vol, delay, freq) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = freq || 1800; filter.Q.value = 0.8;
    const gain = ctx.createGain(); gain.gain.value = vol || 0.12;
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() { unlocked = true; ensure(); },
    setMuted(m) {
      muted = !!m;
      if (master && ctx) master.gain.linearRampToValueAtTime(muted ? 0 : 0.5, ctx.currentTime + 0.08);
    },
    isMuted() { return muted; },
    uiClick() { tone(660, 0.07, 'triangle', 0.1); },
    good(streak) {
      const base = 523.25 * Math.pow(2, Math.min(streak || 0, 6) / 12);
      tone(base, 0.22, 'sine', 0.22);
      tone(base * 1.5, 0.3, 'sine', 0.18, 0.07);
      noiseBurst(0.12, 0.05, 0, 4200);
    },
    bad() {
      tone(150, 0.24, 'sawtooth', 0.12, 0, 96);
      tone(151, 0.24, 'square', 0.05, 0, 97);
    },
    hint() {
      tone(1046.5, 0.35, 'sine', 0.12);
      tone(1568, 0.45, 'sine', 0.1, 0.1);
      tone(2093, 0.5, 'sine', 0.07, 0.2);
    },
    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
      notes.forEach((n, i) => tone(n, 0.42, 'triangle', 0.2, i * 0.13));
      tone(261.63, 1.1, 'sine', 0.12, 0);
      tone(392, 1.1, 'sine', 0.1, 0.13);
      noiseBurst(0.5, 0.05, 0.1, 6000);
    },
    /* Gentle gallery ambience: two detuned sines through a low-pass, very quiet. */
    startPad(rootHz) {
      if (!unlocked || !ensure() || padNodes) return;
      const gain = ctx.createGain(); gain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 620;
      const o1 = ctx.createOscillator(); o1.type = 'sine'; o1.frequency.value = rootHz || 196;
      const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = (rootHz || 196) * 1.5 + 0.6;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.006;
      lfo.connect(lfoGain); lfoGain.connect(gain.gain);
      o1.connect(filter); o2.connect(filter); filter.connect(gain); gain.connect(master);
      o1.start(); o2.start(); lfo.start();
      gain.gain.linearRampToValueAtTime(0.016, ctx.currentTime + 2.5);
      padNodes = { gain, o1, o2, lfo };
    },
    stopPad() {
      if (!padNodes || !ctx) return;
      const p = padNodes; padNodes = null;
      p.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
      setTimeout(() => { try { p.o1.stop(); p.o2.stop(); p.lfo.stop(); } catch (e) { /* already stopped */ } }, 800);
    },
  };
})();
