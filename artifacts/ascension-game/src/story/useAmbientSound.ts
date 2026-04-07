// Procedural ambient sounds using Web Audio API — zero files, fully offline.
// Each scene gets its own atmospheric audio generated in real-time.

import { useEffect, useRef } from "react";

type SceneId = "library" | "mountain" | "cave" | "training" | "gordon" | "heist";

interface SoundLayer {
  stop: () => void;
}

function fade(gain: GainNode, from: number, to: number, dur: number, ctx: AudioContext) {
  gain.gain.setValueAtTime(from, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(to, ctx.currentTime + dur);
}

// ── Brown noise (warm, low rumble) ─────────────────────────────────────────
function makeBrownNoise(ctx: AudioContext, vol: number): SoundLayer {
  const bufferSize = ctx.sampleRate * 4;
  const buf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < bufferSize; i++) {
    const w = Math.random() * 2 - 1;
    last = (last + 0.02 * w) / 1.02;
    data[i] = last * 3.5;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  src.connect(gain);
  gain.connect(ctx.destination);
  src.start();
  fade(gain, 0, vol, 1.5, ctx);
  return { stop: () => { fade(gain, vol, 0, 1, ctx); setTimeout(() => { try { src.stop(); } catch(_) {} }, 1100); } };
}

// ── Wind sweep ─────────────────────────────────────────────────────────────
function makeWind(ctx: AudioContext, vol: number): SoundLayer {
  const bufSize = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass"; filter.frequency.value = 800; filter.Q.value = 0.5;
  const gain = ctx.createGain(); gain.gain.value = 0;
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.15; lfoGain.gain.value = 0.3;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  lfo.start(); src.connect(filter); filter.connect(gain); gain.connect(ctx.destination); src.start();
  fade(gain, 0, vol, 2, ctx);
  return { stop: () => { fade(gain, vol, 0, 1.5, ctx); setTimeout(() => { try { src.stop(); lfo.stop(); } catch(_) {} }, 1600); } };
}

// ── Heartbeat ──────────────────────────────────────────────────────────────
function makeHeartbeat(ctx: AudioContext, vol: number, bpm = 72): SoundLayer {
  let active = true;
  const interval = (60 / bpm) * 1000;
  const gain = ctx.createGain(); gain.gain.value = vol;
  gain.connect(ctx.destination);
  function beat(delay = 0) {
    if (!active) return;
    const t = ctx.currentTime + delay / 1000;
    // lub
    const o1 = ctx.createOscillator(); const g1 = ctx.createGain();
    o1.frequency.value = 55; o1.type = "sine";
    g1.gain.setValueAtTime(0, t); g1.gain.linearRampToValueAtTime(vol * 0.8, t + 0.04);
    g1.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o1.connect(g1); g1.connect(ctx.destination); o1.start(t); o1.stop(t + 0.2);
    // dub
    const o2 = ctx.createOscillator(); const g2 = ctx.createGain();
    o2.frequency.value = 48; o2.type = "sine";
    g2.gain.setValueAtTime(0, t + 0.12); g2.gain.linearRampToValueAtTime(vol * 0.5, t + 0.16);
    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    o2.connect(g2); g2.connect(ctx.destination); o2.start(t + 0.12); o2.stop(t + 0.32);
  }
  beat(200);
  const id = setInterval(() => beat(0), interval);
  return { stop: () => { active = false; clearInterval(id); } };
}

// ── Low drone (cave/ominous) ───────────────────────────────────────────────
function makeDrone(ctx: AudioContext, freq: number, vol: number): SoundLayer {
  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain(); gain.gain.value = 0;
  osc.type = "sine"; osc.frequency.value = freq;
  osc2.type = "sine"; osc2.frequency.value = freq * 1.007; // slight detune for thickness
  const g2 = ctx.createGain(); g2.gain.value = 0.6;
  osc.connect(gain); osc2.connect(g2); g2.connect(gain); gain.connect(ctx.destination);
  osc.start(); osc2.start();
  fade(gain, 0, vol, 2, ctx);
  return { stop: () => { fade(gain, vol, 0, 1.5, ctx); setTimeout(() => { try { osc.stop(); osc2.stop(); } catch(_) {} }, 1600); } };
}

// ── Water drip ────────────────────────────────────────────────────────────
function makeDrip(ctx: AudioContext, vol: number): SoundLayer {
  let active = true;
  function drip() {
    if (!active) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(900, t); osc.frequency.exponentialRampToValueAtTime(300, t + 0.12);
    osc.type = "sine";
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(gain); gain.connect(ctx.destination); osc.start(t); osc.stop(t + 0.18);
    const nextDelay = 1800 + Math.random() * 3000;
    setTimeout(drip, nextDelay);
  }
  drip();
  return { stop: () => { active = false; } };
}

// ── High tension pulse (heist) ────────────────────────────────────────────
function makeTensionPulse(ctx: AudioContext, vol: number): SoundLayer {
  let active = true;
  let idx = 0;
  const notes = [55, 58, 55, 52];
  function pulse() {
    if (!active) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = notes[idx % notes.length]; idx++;
    osc.type = "square";
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(vol * 0.4, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(gain); gain.connect(ctx.destination); osc.start(t); osc.stop(t + 0.35);
    setTimeout(pulse, 380 + (idx % 3 === 0 ? 200 : 0));
  }
  setTimeout(pulse, 500);
  return { stop: () => { active = false; } };
}

// ── City mechanical hum ───────────────────────────────────────────────────
function makeCityHum(ctx: AudioContext, vol: number): SoundLayer {
  const layers: SoundLayer[] = [
    makeDrone(ctx, 120, vol * 0.5),
    makeDrone(ctx, 180, vol * 0.25),
    makeBrownNoise(ctx, vol * 0.3),
  ];
  return { stop: () => layers.forEach(l => l.stop()) };
}

// ── Scene definitions ──────────────────────────────────────────────────────
function buildSceneSound(ctx: AudioContext, sceneId: SceneId): SoundLayer[] {
  switch (sceneId) {
    case "library":
      return [makeBrownNoise(ctx, 0.06), makeDrone(ctx, 40, 0.04)];
    case "mountain":
      return [makeWind(ctx, 0.18), makeBrownNoise(ctx, 0.04)];
    case "cave":
      return [makeDrone(ctx, 38, 0.09), makeDrip(ctx, 0.15), makeBrownNoise(ctx, 0.03)];
    case "training":
      return [makeWind(ctx, 0.1), makeHeartbeat(ctx, 0.12, 80), makeBrownNoise(ctx, 0.03)];
    case "gordon":
      return [makeCityHum(ctx, 0.08)];
    case "heist":
      return [makeDrone(ctx, 42, 0.07), makeHeartbeat(ctx, 0.18, 100), makeTensionPulse(ctx, 0.09)];
    default:
      return [];
  }
}

// ── React hook ────────────────────────────────────────────────────────────
export function useAmbientSound(sceneId: string, enabled: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  const layersRef = useRef<SoundLayer[]>([]);

  useEffect(() => {
    if (!enabled) return;
    // Lazily create AudioContext (browsers require user gesture)
    if (!ctxRef.current) {
      try {
        ctxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      } catch (_) { return; }
    }
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") ctx.resume();

    // Stop previous layers
    layersRef.current.forEach(l => l.stop());
    layersRef.current = [];

    // Build new layers for current scene
    const validScenes: SceneId[] = ["library","mountain","cave","training","gordon","heist"];
    const sid = validScenes.includes(sceneId as SceneId) ? (sceneId as SceneId) : "library";
    layersRef.current = buildSceneSound(ctx, sid);

    return () => {
      layersRef.current.forEach(l => l.stop());
      layersRef.current = [];
    };
  }, [sceneId, enabled]);

  function stop() {
    layersRef.current.forEach(l => l.stop());
    layersRef.current = [];
  }

  return { stop };
}
