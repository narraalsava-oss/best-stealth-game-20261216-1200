// Synthesized WebAudio sound: soft footsteps that tell you where a guard is,
// a rising suspicion sting, pickup chimes and the alarm bell. No audio files,
// no network; the context only starts after the player's first key or click.

let ctx = null;
let master = null;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch (err) {
    ctx = null;
  }
}

function tone(freq, dur, type, gain, slideTo) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain || 0.15, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g); g.connect(master);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, gain, filterFreq) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq || 900;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t);
}

// Guard footsteps pan and fade with distance so you can hear a patrol coming.
export function guardFootstep(distance, pan) {
  if (!ctx) return;
  const gain = Math.max(0, 0.16 * (1 - distance / 520));
  if (gain <= 0.004) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * 0.07);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = gain;
  let out = g;
  if (ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan || 0));
    g.connect(p); out = p;
  }
  src.connect(filter); filter.connect(g); out.connect(master);
  src.start(t);
}

export const sfx = {
  step: (loud) => noiseBurst(0.05, loud ? 0.10 : 0.035, loud ? 1400 : 700),
  coinThrow: () => tone(1560, 0.16, 'triangle', 0.12, 2090),
  coinLand: () => { tone(1975, 0.10, 'triangle', 0.14); tone(2637, 0.14, 'triangle', 0.10); },
  pickup: () => { tone(880, 0.12, 'sine', 0.16); setTimeout(() => tone(1318, 0.18, 'sine', 0.16), 70); },
  keycard: () => { tone(1046, 0.10, 'square', 0.07); setTimeout(() => tone(1568, 0.16, 'square', 0.07), 80); },
  vault: () => { tone(392, 0.3, 'triangle', 0.18); setTimeout(() => tone(587, 0.35, 'triangle', 0.18), 120); setTimeout(() => tone(784, 0.5, 'triangle', 0.18), 260); },
  suspicious: () => tone(660, 0.18, 'sine', 0.10, 880),
  alert: () => { tone(1174, 0.22, 'sawtooth', 0.10, 880); setTimeout(() => tone(1174, 0.22, 'sawtooth', 0.10, 880), 180); },
  alarmBell: () => { tone(784, 0.5, 'triangle', 0.16); setTimeout(() => tone(784, 0.5, 'triangle', 0.16), 320); },
  caught: () => tone(220, 0.6, 'sawtooth', 0.14, 110),
  buy: () => { tone(1318, 0.1, 'triangle', 0.14); setTimeout(() => tone(1760, 0.16, 'triangle', 0.14), 70); },
  denied: () => tone(196, 0.2, 'square', 0.08),
  smoke: () => noiseBurst(0.4, 0.12, 600),
  hack: () => { tone(1568, 0.07, 'square', 0.06); setTimeout(() => tone(2093, 0.1, 'square', 0.06), 70); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.16), i * 140)),
};
