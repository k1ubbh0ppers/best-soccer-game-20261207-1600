// audio.js — every sound is synthesized with WebAudio: no audio files at all.
// One job: whistle, kick thump, crowd cheer and UI click. Silence until the
// player first interacts, as browsers require.

let audioContext = null;
let crowdGain = null;

function ensureAudioContext() {
  if (audioContext !== null) return audioContext;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
    crowdGain = audioContext.createGain();
    crowdGain.gain.value = 0.0;
    crowdGain.connect(audioContext.destination);
    startCrowdBed();
  } catch {
    audioContext = null;
  }
  return audioContext;
}

/** A low crowd bed that swells after a goal and fades back to a murmur. */
function startCrowdBed() {
  if (audioContext === null || crowdGain === null) return;
  const length = audioContext.sampleRate * 2;
  const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * 0.35;
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = audioContext.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  source.connect(filter);
  filter.connect(crowdGain);
  source.start();
  crowdGain.gain.setTargetAtTime(0.015, audioContext.currentTime, 1);
}

/** Call once from the first user gesture; afterwards the other sounds may play. */
export function unlockAudio() {
  const ctx = ensureAudioContext();
  if (ctx !== null && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

/** A short thump for a kick or a pass. */
export function playKickSound(power) {
  const ctx = ensureAudioContext();
  if (ctx === null) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.25 + power * 0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.14);
  } catch {
    // Sound is garnish: a failed beep never stops the match.
  }
}

/** The referee's whistle: two blasts for a goal, three for full time. */
export function playWhistleSound(blasts) {
  const ctx = ensureAudioContext();
  if (ctx === null) return;
  try {
    for (let b = 0; b < blasts; b++) {
      const start = ctx.currentTime + b * 0.32;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 2350;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.06, start + 0.02);
      gain.gain.setValueAtTime(0.06, start + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    }
  } catch {
    // Sound is garnish: a failed whistle never stops the match.
  }
}

/** Swell the crowd bed for a few seconds after a goal. */
export function playCrowdCheer() {
  const ctx = ensureAudioContext();
  if (ctx === null || crowdGain === null) return;
  try {
    crowdGain.gain.setTargetAtTime(0.12, ctx.currentTime, 0.15);
    crowdGain.gain.setTargetAtTime(0.015, ctx.currentTime + 2.5, 1.2);
  } catch {
    // Sound is garnish: a failed cheer never stops the match.
  }
}

/** A soft click for buttons and kick-off. */
export function playClickSound() {
  const ctx = ensureAudioContext();
  if (ctx === null) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  } catch {
    // Sound is garnish: a failed click never stops the match.
  }
}
