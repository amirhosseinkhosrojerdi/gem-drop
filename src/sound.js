// Sound effects made with the Web Audio API: a few oscillator notes per effect,
// so the game needs no audio files. Browsers only allow sound after the first
// tap or key press; the AudioContext is created then.

let context = null;

function audio() {
  if (!context) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

// one note: frequency in Hz, length and delay in seconds, optional glide to another frequency
function note(ctx, frequency, length, { delay = 0, type = 'triangle', volume = 0.2, to } = {}) {
  const start = ctx.currentTime + delay;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (to) oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + length + 0.02);
}

const melody = (ctx, notes, step, options) =>
  notes.forEach((frequency, i) => note(ctx, frequency, step * 1.6, { ...options, delay: i * step }));

const EFFECTS = {
  start: (c) => melody(c, [392, 523, 659], 0.08),
  select: (c) => note(c, 880, 0.07, { volume: 0.18 }),
  clear: (c) => melody(c, [523, 659, 784], 0.05),
  bonus: (c) => melody(c, [784, 988, 1175, 1568], 0.06),
  gameover: (c) => melody(c, [392, 330, 262, 196], 0.14),
};

export function playSound(name) {
  try {
    const ctx = audio();
    if (ctx) EFFECTS[name]?.(ctx);
  } catch {
    // no sound available on this device
  }
}
