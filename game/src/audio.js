// audio.js — every sound in Dawnbanner Tactics is synthesised with WebAudio:
// sword clashes, bowstrings, ember bursts, heal chimes and phase horns.

let ctx = null;
function audio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const c = audio(); if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator(), g = c.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, delay = 0, lowpass = 2400) {
  const c = audio(); if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buffer = c.createBuffer(1, len, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buffer;
  const filter = c.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = lowpass;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(c.destination);
  src.start(t0);
}

export const sfx = {
  select()  { tone(660, 0.07, 'triangle', 0.06); },
  move()    { noise(0.12, 0.04, 0, 900); tone(220, 0.1, 'sine', 0.03, 180); },
  confirm() { tone(523, 0.09, 'triangle', 0.08); tone(784, 0.12, 'triangle', 0.08, null, 0.07); },
  cancel()  { tone(392, 0.09, 'triangle', 0.06, 330); },
  sword()   { noise(0.16, 0.14, 0, 5200); tone(1400, 0.14, 'square', 0.035, 500); },
  bow()     { tone(900, 0.16, 'sawtooth', 0.04, 240); noise(0.08, 0.05, 0.02, 3000); },
  magic()   { tone(320, 0.35, 'sawtooth', 0.05, 980); noise(0.3, 0.1, 0.05, 1600); },
  heal()    { [659, 880, 1318].forEach((f, i) => tone(f, 0.22, 'sine', 0.07, null, i * 0.09)); },
  hurt()    { tone(160, 0.16, 'square', 0.09, 90); noise(0.1, 0.08, 0, 1200); },
  miss()    { noise(0.14, 0.06, 0, 4200); tone(1100, 0.12, 'sine', 0.03, 700); },
  crit()    { tone(1046, 0.2, 'square', 0.07); tone(1568, 0.28, 'square', 0.07, null, 0.08); noise(0.2, 0.12, 0, 6000); },
  fall()    { tone(330, 0.5, 'triangle', 0.1, 82); noise(0.35, 0.08, 0.05, 700); },
  hornDawn()  { tone(392, 0.34, 'triangle', 0.11); tone(587, 0.42, 'triangle', 0.11, null, 0.16); },
  hornDusk()  { tone(311, 0.34, 'triangle', 0.11); tone(233, 0.5, 'triangle', 0.11, null, 0.16); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.16)); },
  defeat()  { [392, 370, 349, 311].forEach((f, i) => tone(f, 0.45, 'triangle', 0.1, null, i * 0.2)); },
};
