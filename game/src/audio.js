// Turkey Run — sound. One file, one job: every sound the game makes,
// synthesized with WebAudio. No audio files, no network, nothing to load.
// The context is created lazily on the first user gesture, so browsers
// that block audio before interaction never complain.

export function createAudio() {
  return {
    ctx: null,
    master: null,
    muted: false,
  };
}

function ensureContext(audio) {
  if (audio.ctx !== null) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return true;
  }
  const Ctor = window.AudioContext ?? window.webkitAudioContext;
  if (Ctor === undefined) return false;
  audio.ctx = new Ctor();
  audio.master = audio.ctx.createGain();
  audio.master.gain.value = 0.5;
  audio.master.connect(audio.ctx.destination);
  return true;
}

/** One oscillator note with a quick attack and an exponential fade. */
function tone(audio, freq, startAt, dur, type, vol) {
  const ctx = audio.ctx;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startAt);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(vol, startAt + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(startAt);
  osc.stop(startAt + dur + 0.05);
}

/** A short burst of filtered noise: the "gobble" body and the thud. */
function noiseBurst(audio, startAt, dur, vol, lowFreq) {
  const ctx = audio.ctx;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowFreq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(audio.master);
  src.start(startAt);
}

/** Play a named effect; silent when muted or when audio is unavailable. */
export function play(audio, name) {
  if (audio.muted) return;
  if (!ensureContext(audio)) return;
  const t = audio.ctx.currentTime;
  switch (name) {
    case 'gobble': // jump: two quick descending chirps over a soft gobble
      tone(audio, 520, t, 0.09, 'square', 0.10);
      tone(audio, 380, t + 0.07, 0.11, 'square', 0.10);
      noiseBurst(audio, t, 0.12, 0.06, 900);
      break;
    case 'jingle': // pickup: a bright three-note climb
      tone(audio, 660, t, 0.09, 'sine', 0.14);
      tone(audio, 880, t + 0.07, 0.09, 'sine', 0.14);
      tone(audio, 1320, t + 0.14, 0.14, 'sine', 0.12);
      break;
    case 'feather': // golden feather: a sparkle
      tone(audio, 990, t, 0.08, 'triangle', 0.14);
      tone(audio, 1480, t + 0.06, 0.16, 'triangle', 0.12);
      break;
    case 'sting': // spotted: a low dissonant hit
      tone(audio, 110, t, 0.35, 'sawtooth', 0.16);
      tone(audio, 116, t, 0.35, 'sawtooth', 0.16);
      break;
    case 'thud': // stumble: a soft low thump
      tone(audio, 90, t, 0.16, 'sine', 0.22);
      noiseBurst(audio, t, 0.1, 0.10, 400);
      break;
    case 'bark': // the dog: two short woofs
      tone(audio, 180, t, 0.08, 'square', 0.12);
      tone(audio, 150, t + 0.11, 0.09, 'square', 0.12);
      break;
    case 'fanfare': // escape: a rising major arpeggio
      [523, 659, 784, 1047].forEach((freq, i) => tone(audio, freq, t + i * 0.11, 0.22, 'triangle', 0.14));
      tone(audio, 1319, t + 0.48, 0.5, 'triangle', 0.12);
      break;
    case 'ding': // the farmer is about to look: freeze!
      tone(audio, 1175, t, 0.12, 'sine', 0.12);
      tone(audio, 1568, t + 0.1, 0.18, 'sine', 0.10);
      break;
    case 'click': // menu tap
      tone(audio, 700, t, 0.05, 'sine', 0.10);
      break;
    default:
      break;
  }
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
