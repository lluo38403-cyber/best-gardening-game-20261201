// Verdant Acres — tiny WebAudio synth: every sound is a few oscillators,
// no audio files, no network. The context is created on the first user
// gesture (browsers block audio before that) and every effect is guarded so
// a missing AudioContext never breaks the game.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = !!value;
}

export function isMuted() {
  return muted;
}

function audio() {
  if (muted) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

// One short tone: frequency slides from `from` to `to` over `seconds`.
function tone(from, to, seconds, type, volume, delay = 0) {
  const ac = audio();
  if (!ac) return;
  try {
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + seconds);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  } catch {
    // Sound is garnish; a failure here must never reach the game.
  }
}

// A soft filtered-noise burst, used for water.
function noise(seconds, volume, delay = 0) {
  const ac = audio();
  if (!ac) return;
  try {
    const t0 = ac.currentTime + delay;
    const length = Math.max(1, Math.floor(ac.sampleRate * seconds));
    const buffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ac.createBufferSource();
    source.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    source.start(t0);
  } catch {
    // See tone(): sound must never break the game.
  }
}

export const sfx = {
  click() { tone(660, 660, 0.06, 'sine', 0.12); },
  plant() { tone(300, 520, 0.14, 'triangle', 0.16); tone(520, 760, 0.12, 'triangle', 0.1, 0.07); },
  water() { noise(0.35, 0.18); tone(500, 240, 0.3, 'sine', 0.06); },
  fertilize() { tone(220, 440, 0.16, 'square', 0.07); },
  spray() { noise(0.16, 0.14); noise(0.14, 0.1, 0.14); },
  harvest() { tone(520, 780, 0.1, 'triangle', 0.16); tone(780, 1040, 0.12, 'triangle', 0.14, 0.08); },
  coin() { tone(988, 988, 0.09, 'sine', 0.16); tone(1319, 1319, 0.16, 'sine', 0.16, 0.08); },
  error() { tone(180, 120, 0.18, 'square', 0.08); },
  day() { tone(392, 392, 0.12, 'triangle', 0.12); tone(523, 523, 0.12, 'triangle', 0.12, 0.11); },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.16, i * 0.13));
  },
  lose() {
    [392, 330, 262].forEach((f, i) => tone(f, f * 0.94, 0.26, 'triangle', 0.12, i * 0.16));
  },
};
