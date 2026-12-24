// GALEWRIGHT — Procedural Web Audio wind bed, sail snap, brass tower ratchet, and chimes.

export function createWindAudio() {
  let ctx = null;
  let windGain = null;
  let windFilter = null;
  let muted = false;
  let unlocked = false;

  function unlock() {
    if (unlocked) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const out = noiseBuf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        out[i] = (last + 0.03 * white) / 1.03;
        last = out[i];
      }
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;

      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 320;
      windFilter.Q.value = 1.6;

      windGain = ctx.createGain();
      windGain.gain.value = 0.001;

      src.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ctx.destination);
      src.start();
      unlocked = true;
    } catch {
      // Audio unavailable in headless / restricted contexts.
    }
  }

  function updateWindBed(windKt, skiffSpeed) {
    if (!unlocked || !ctx || muted || !windGain || !windFilter) return;
    const now = ctx.currentTime;
    const norm = Math.max(0.05, Math.min(1, windKt / 55));
    const freq = 220 + norm * 560 + Math.min(180, skiffSpeed * 4);
    const vol = 0.02 + norm * 0.075;
    windFilter.frequency.setTargetAtTime(freq, now, 0.15);
    windGain.gain.setTargetAtTime(vol, now, 0.2);
  }

  function playTowerRatchet() {
    if (!unlocked || !ctx || muted) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140 + i * 28, now + i * 0.085);
      osc.frequency.exponentialRampToValueAtTime(68, now + i * 0.085 + 0.07);
      gain.gain.setValueAtTime(0.09, now + i * 0.085);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.085 + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.085);
      osc.stop(now + i * 0.085 + 0.085);
    }
  }

  function playDiscoveryChime() {
    if (!unlocked || !ctx || muted) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, now + idx * 0.1);
      gain.gain.linearRampToValueAtTime(0.08, now + idx * 0.1 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 0.7);
    });
  }

  function playSailSnap() {
    if (!unlocked || !ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  function toggleMute() {
    muted = !muted;
    if (windGain && ctx) {
      windGain.gain.setTargetAtTime(muted ? 0 : 0.04, ctx.currentTime, 0.08);
    }
    return muted;
  }

  return { unlock, updateWindBed, playTowerRatchet, playDiscoveryChime, playSailSnap, toggleMute };
}
