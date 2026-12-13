// Original synth sounds, no files: card snap, kiln crackle, hit thud, chime.
let ctx = null; let enabled = true;
export function setSound(on) { enabled = on; }
function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
  if (!enabled) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  } catch (e) { /* sound is optional */ }
}
export const sfx = {
  card: () => tone(620, 0.08, 'triangle', 0.1, 240),
  hit: () => tone(150, 0.16, 'square', 0.14, -90),
  block: () => tone(330, 0.12, 'sine', 0.12, 60),
  fire: () => tone(220, 0.3, 'sawtooth', 0.07, 420),
  coin: () => { tone(990, 0.09, 'sine', 0.1); setTimeout(() => tone(1320, 0.14, 'sine', 0.1), 80); },
  hurt: () => tone(110, 0.25, 'square', 0.16, -50),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.12), i * 120)),
};
