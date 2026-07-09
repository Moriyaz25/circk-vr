"use client";

let audioContext = null;
let ambientNodes = null;

function getAudioContext() {
  if (typeof window === "undefined") return null;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  if (!audioContext) audioContext = new AudioContext();
  return audioContext;
}

export async function unlockAudio() {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") await ctx.resume();
  playTone({ frequency: 440, duration: 0.03, gain: 0.001, type: "sine" });
}

export function playSound(name, { enabled = true } = {}) {
  if (!enabled) return;
  if (typeof window === "undefined") return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") ctx.resume().catch(() => {});

  switch (name) {
    case "delivery":
      playWhoosh(0.18, 0.16);
      break;
    case "bounce":
      playTone({
        frequency: 115,
        duration: 0.055,
        gain: 0.12,
        type: "triangle",
      });
      break;
    case "ballRush":
      playWhoosh(0.28, 0.1);
      break;
    case "batSwing":
      playWhoosh(0.22, 0.08);
      break;
    case "batHit":
      playTone({ frequency: 185, duration: 0.08, gain: 0.24, type: "square" });
      playTone({
        frequency: 540,
        duration: 0.045,
        gain: 0.12,
        type: "triangle",
        delay: 0.01,
      });
      break;
    case "edge":
      playTone({
        frequency: 880,
        duration: 0.055,
        gain: 0.16,
        type: "sawtooth",
      });
      break;
    case "crowdCheer":
      playNoise(0.42, 0.08);
      break;
    case "crowdGroan":
      playTone({
        frequency: 150,
        duration: 0.25,
        gain: 0.08,
        type: "sawtooth",
      });
      break;
    case "appeal":
      playTone({
        frequency: 620,
        duration: 0.16,
        gain: 0.12,
        type: "triangle",
      });
      playTone({
        frequency: 740,
        duration: 0.12,
        gain: 0.08,
        type: "triangle",
        delay: 0.12,
      });
      break;
    case "uiClick":
    default:
      playTone({ frequency: 360, duration: 0.045, gain: 0.08, type: "sine" });
      break;
  }
}

export function startAmbient(enabled = true) {
  if (!enabled || typeof window === "undefined" || ambientNodes) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const hum = ctx.createOscillator();
  const gain = ctx.createGain();
  hum.type = "sine";
  hum.frequency.value = 72;
  gain.gain.value = 0.015;
  hum.connect(gain);
  gain.connect(ctx.destination);
  hum.start();
  ambientNodes = { hum, gain };
}

export function stopAmbient() {
  if (!ambientNodes) return;
  try {
    ambientNodes.hum.stop();
    ambientNodes.hum.disconnect();
    ambientNodes.gain.disconnect();
  } catch (_err) {
    // Already stopped.
  }
  ambientNodes = null;
}

function playTone({ frequency, duration, gain, type, delay = 0 }) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const volume = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  volume.gain.setValueAtTime(0.0001, start);
  volume.gain.exponentialRampToValueAtTime(
    Math.max(gain, 0.0001),
    start + 0.01,
  );
  volume.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(volume);
  volume.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function playWhoosh(duration, gain) {
  playNoise(duration, gain, { highpass: 700 });
}

function playNoise(duration, gain, { highpass = 120 } = {}) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const sampleRate = ctx.sampleRate;
  const buffer = ctx.createBuffer(
    1,
    Math.floor(sampleRate * duration),
    sampleRate,
  );
  const data = buffer.getChannelData(0);

  for (let i = 0; i < data.length; i += 1) {
    const fade = 1 - i / data.length;
    data[i] = (Math.random() * 2 - 1) * fade;
  }

  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const volume = ctx.createGain();
  filter.type = "highpass";
  filter.frequency.value = highpass;
  volume.gain.value = gain;

  source.buffer = buffer;
  source.connect(filter);
  filter.connect(volume);
  volume.connect(ctx.destination);
  source.start();
}
