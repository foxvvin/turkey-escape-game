// All sound is synthesized with the Web Audio API: short oscillators and filtered
// noise, no audio files, no network. The context is created on the first user
// gesture (browsers block audio before one), so screenshots stay silent.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.4;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  /** A short tone that slides from `from` Hz to `to` Hz. */
  function tone(from, to, dur, type, vol, when = 0) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  /** A burst of filtered noise (thuds, rustles, pops). */
  function noise(dur, vol, freq, when = 0) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    /** Call from any user gesture so later sounds are allowed. */
    unlock() {
      ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone(320, 640, 0.12, 'sine', 0.25);
    },
    land() {
      noise(0.06, 0.12, 500);
    },
    pickup(golden) {
      tone(golden ? 880 : 660, golden ? 1320 : 990, 0.09, 'triangle', 0.22);
      tone(golden ? 1320 : 990, golden ? 1760 : 1320, 0.08, 'triangle', 0.15, 0.07);
    },
    hit() {
      noise(0.18, 0.4, 300);
      tone(180, 60, 0.25, 'sawtooth', 0.2);
    },
    spotted() {
      tone(520, 780, 0.1, 'square', 0.12);
      tone(520, 780, 0.1, 'square', 0.12, 0.13);
    },
    caught() {
      tone(392, 370, 0.16, 'triangle', 0.25);
      tone(370, 349, 0.16, 'triangle', 0.25, 0.16);
      tone(349, 262, 0.32, 'triangle', 0.25, 0.32);
    },
    escaped() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.22, i * 0.11));
    },
    click() {
      tone(700, 700, 0.05, 'sine', 0.15);
    },
    hide() {
      noise(0.14, 0.18, 900);
    },
  };
}
