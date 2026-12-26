// GALEWRIGHT — Procedural Web Audio wind bed, sail snap, brass tower ratchet, and chimes.

export function createWindAudio() {
  let ctx = null, windGain = null, windFilter = null, muted = false, unlocked = false;

  function unlock() {
    if (unlocked) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), out = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { out[i] = (last + 0.03 * (Math.random() * 2 - 1)) / 1.03; last = out[i]; }
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 320; windFilter.Q.value = 1.6;
      windGain = ctx.createGain(); windGain.gain.value = 0.001;
      src.connect(windFilter); windFilter.connect(windGain); windGain.connect(ctx.destination);
      src.start(); unlocked = true;
    } catch { /* unavailable */ }
  }

  function updateWindBed(windKt, skiffSpeed) {
    if (!unlocked || !ctx || muted || !windGain || !windFilter) return;
    const now = ctx.currentTime, norm = Math.max(0.05, Math.min(1, windKt / 55));
    windFilter.frequency.setTargetAtTime(220 + norm * 560 + Math.min(180, skiffSpeed * 4), now, 0.15);
    windGain.gain.setTargetAtTime(0.02 + norm * 0.075, now, 0.2);
  }

  function playTowerRatchet() {
    if (!unlocked || !ctx || muted) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const osc = ctx.createOscillator(), g = ctx.createGain(), t = now + i * 0.085;
      osc.type = 'triangle'; osc.frequency.setValueAtTime(140 + i * 28, t); osc.frequency.exponentialRampToValueAtTime(68, t + 0.07);
      g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(g); g.connect(ctx.destination); osc.start(t); osc.stop(t + 0.085);
    }
  }

  function playDiscoveryChime() {
    if (!unlocked || !ctx || muted) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator(), g = ctx.createGain(), t = now + i * 0.1;
      osc.type = 'sine'; osc.frequency.value = freq;
      g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.08, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(g); g.connect(ctx.destination); osc.start(t); osc.stop(t + 0.7);
    });
  }

  function playSailSnap() {
    if (!unlocked || !ctx || muted) return;
    const now = ctx.currentTime, osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(95, now); osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
    g.gain.setValueAtTime(0.06, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g); g.connect(ctx.destination); osc.start(now); osc.stop(now + 0.15);
  }

  function toggleMute() {
    muted = !muted;
    if (windGain && ctx) windGain.gain.setTargetAtTime(muted ? 0 : 0.04, ctx.currentTime, 0.08);
    return muted;
  }

  return { unlock, updateWindBed, playTowerRatchet, playDiscoveryChime, playSailSnap, toggleMute };
}
