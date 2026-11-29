// Tumbleworks — synthesized sound effects. One clear job: every sound the game makes,
// built with WebAudio oscillators and filtered noise. No audio files, no network.
// The context is created on the first user gesture, so it never blocks loading.

export function createAudio() {
  return { ctx: null, master: null, muted: false, unlocked: false };
}

function ensureContext(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return true;
  }
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return false;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.5;
    audio.master.connect(audio.ctx.destination);
    return true;
  } catch {
    return false;
  }
}

export function unlockAudio(audio) {
  audio.unlocked = true;
  ensureContext(audio);
}

export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.master) audio.master.gain.value = muted ? 0 : 0.5;
}

function noiseBuffer(ctx, seconds) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function playThud(audio, strength) {
  if (!audio.unlocked || !ensureContext(audio) || audio.muted) return;
  const ctx = audio.ctx;
  const t = ctx.currentTime;
  const vol = Math.min(0.6, 0.12 + strength / 900);
  // low sine drop: the weight of the hit
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(110, t);
  osc.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
  osc.connect(gain).connect(audio.master);
  osc.start(t);
  osc.stop(t + 0.18);
  // noise tap: the surface of the hit
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer(ctx, 0.08);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(vol * 0.7, t);
  ng.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
  noise.connect(filter).connect(ng).connect(audio.master);
  noise.start(t);
  noise.stop(t + 0.09);
}

export function playPop(audio) {
  if (!audio.unlocked || !ensureContext(audio) || audio.muted) return;
  const ctx = audio.ctx;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(520, t);
  osc.frequency.exponentialRampToValueAtTime(880, t + 0.07);
  gain.gain.setValueAtTime(0.22, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
  osc.connect(gain).connect(audio.master);
  osc.start(t);
  osc.stop(t + 0.11);
}

export function playBoom(audio) {
  if (!audio.unlocked || !ensureContext(audio) || audio.muted) return;
  const ctx = audio.ctx;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(70, t);
  osc.frequency.exponentialRampToValueAtTime(28, t + 0.5);
  gain.gain.setValueAtTime(0.8, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
  osc.connect(gain).connect(audio.master);
  osc.start(t);
  osc.stop(t + 0.62);
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer(ctx, 0.5);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2400, t);
  filter.frequency.exponentialRampToValueAtTime(120, t + 0.45);
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.55, t);
  ng.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
  noise.connect(filter).connect(ng).connect(audio.master);
  noise.start(t);
  noise.stop(t + 0.5);
}

export function playChime(audio) {
  if (!audio.unlocked || !ensureContext(audio) || audio.muted) return;
  const ctx = audio.ctx;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    const t = ctx.currentTime + i * 0.09;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    osc.connect(gain).connect(audio.master);
    osc.start(t);
    osc.stop(t + 0.36);
  });
}

export function playClick(audio) {
  if (!audio.unlocked || !ensureContext(audio) || audio.muted) return;
  const ctx = audio.ctx;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.value = 1400;
  gain.gain.setValueAtTime(0.08, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
  osc.connect(gain).connect(audio.master);
  osc.start(t);
  osc.stop(t + 0.06);
}

export function playThudForImpact(audio, strength) {
  if (strength > 420) playThud(audio, strength);
  else if (strength > 200) playThud(audio, strength * 0.6);
}
