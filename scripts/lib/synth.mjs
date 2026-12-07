// Original, royalty-free audio generated procedurally (no samples, no downloads, no licences).
import fs from "node:fs";

export const SR = 44100;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function writeWav(file, samples) {
  const n = samples.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write("WAVE", 8); buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(file, buf);
}

const hz = (semi) => 261.6256 * 2 ** (semi / 12); // semitones from C4
const TAU = Math.PI * 2;

function pluck(buf, t0, dur, f, amp, { decay = 5, partials = [1, 0.35, 0.15], attack = 0.004 } = {}) {
  const s0 = Math.floor(t0 * SR), n = Math.floor(dur * SR);
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / SR;
    const env = Math.min(1, t / attack) * Math.exp(-decay * t);
    let v = 0;
    for (let k = 0; k < partials.length; k++) v += Math.sin(TAU * f * (k + 1) * t) * partials[k];
    buf[s0 + i] += v * env * amp;
  }
}
function pad(buf, t0, dur, f, amp) {
  const s0 = Math.floor(t0 * SR), n = Math.floor(dur * SR);
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / SR;
    const env = Math.min(1, t / 0.35) * Math.min(1, (dur - t) / 0.4);
    const v = Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * f * 1.004 * t) + 0.25 * Math.sin(TAU * f * 2 * t);
    buf[s0 + i] += v * env * amp;
  }
}
function kick(buf, t0, amp) {
  const s0 = Math.floor(t0 * SR), n = Math.floor(0.25 * SR);
  let ph = 0;
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / SR;
    ph += TAU * (45 + 90 * Math.exp(-t * 30)) / SR;
    buf[s0 + i] += Math.sin(ph) * Math.exp(-t * 16) * amp;
  }
}
function hat(buf, t0, amp, r) {
  const s0 = Math.floor(t0 * SR), n = Math.floor(0.05 * SR);
  let prev = 0;
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const w = r() * 2 - 1;
    buf[s0 + i] += (w - prev) * Math.exp(-(i / SR) * 70) * amp;
    prev = w;
  }
}

const MOOD = {
  funny:    { bpm: 124, prog: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], bass: [0, 6, 8, 14], drums: "bounce", arp: 2, pings: false },
  upbeat:   { bpm: 112, prog: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], bass: [0, 8, 10], drums: "four", arp: 2, pings: false },
  mystery:  { bpm: 78,  prog: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -2, 2]], bass: [0, 8], drums: "soft", arp: 0, pings: true },
  dramatic: { bpm: 92,  prog: [[0, 3, 7], [-4, 0, 3], [-7, -4, 0], [-2, 2, 5]], bass: [0, 6, 8], drums: "heavy", arp: 4, pings: false },
  calm:     { bpm: 72,  prog: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], bass: [0], drums: "none", arp: 4, pings: false },
};

export function renderMusic(mood, seconds, seed = 7) {
  const m = MOOD[mood] || MOOD.upbeat;
  const r = rng(seed);
  const buf = new Float32Array(Math.ceil(seconds * SR));
  const step = 60 / m.bpm / 4;
  const steps = Math.ceil(seconds / step);
  for (let s = 0; s < steps; s++) {
    const t = s * step, p = s % 16, chord = m.prog[Math.floor(s / 16) % m.prog.length];
    if (p === 0) for (const c of chord) pad(buf, t, step * 16, hz(c - 12), 0.05);
    if (m.bass.includes(p)) pluck(buf, t, step * 3, hz(chord[0] - 24), 0.28, { decay: 4, partials: [1, 0.4] });
    if (m.arp && p % m.arp === 0) {
      const note = chord[(s / m.arp) % chord.length | 0] + 12 + (((s / m.arp) | 0) % 8 > 5 ? 12 : 0);
      pluck(buf, t, 0.5, hz(note), 0.13, { decay: 7, partials: [1, 0.25, 0.1] });
    }
    if (m.pings && (p === 3 || p === 11) && r() < 0.55) pluck(buf, t, 2.2, hz(chord[(r() * chord.length) | 0] + 24), 0.07, { decay: 1.8, partials: [1, 0.2] });
    const d = m.drums;
    if ((d === "bounce" || d === "four") && p % 4 === 0) kick(buf, t, 0.45);
    if (d === "bounce" && (p === 6 || p === 14)) kick(buf, t, 0.25);
    if ((d === "bounce" || d === "four") && p % 2 === 0) hat(buf, t, p % 4 === 2 ? 0.1 : 0.05, r);
    if (d === "soft" && p === 0) kick(buf, t, 0.3);
    if (d === "soft" && p % 4 === 0) hat(buf, t, 0.03, r);
    if (d === "heavy" && (p === 0 || p === 8)) kick(buf, t, 0.7);
    if (d === "heavy" && p % 4 === 2) hat(buf, t, 0.05, r);
  }
  let peak = 0;
  for (const v of buf) peak = Math.max(peak, Math.abs(v));
  const g = peak ? 0.7 / peak : 1;
  const fi = 0.6 * SR, fo = 1.8 * SR;
  for (let i = 0; i < buf.length; i++) {
    let v = Math.tanh(buf[i] * g * 1.2);
    if (i < fi) v *= i / fi;
    if (i > buf.length - fo) v *= (buf.length - i) / fo;
    buf[i] = v;
  }
  return buf;
}

function mk(sec) { return new Float32Array(Math.floor(sec * SR)); }

export const SFX_BUILDERS = {
  pop() { const b = mk(0.15); let ph = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; ph += TAU * (250 + 900 * Math.exp(-t * 40)) / SR; b[i] = Math.sin(ph) * Math.exp(-t * 28) * 0.8; } return b; },
  whoosh() { const r = rng(3), b = mk(0.5); let lp = 0; for (let i = 0; i < b.length; i++) { const t = i / SR, u = t / 0.5, a = 0.04 + 0.5 * Math.sin(Math.PI * u) ** 1.5; lp += (r() * 2 - 1 - lp) * (0.02 + 0.5 * u); b[i] = lp * a * 2.2; } return b; },
  ding() { const b = mk(1.2); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = (Math.sin(TAU * 1318.5 * t) + 0.3 * Math.sin(TAU * 2637 * t)) * Math.exp(-t * 4.5) * 0.5; } return b; },
  boing() { const b = mk(0.6); let ph = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; ph += TAU * (160 + 520 * Math.exp(-t * 5) + 40 * Math.sin(TAU * 13 * t)) / SR; b[i] = Math.sin(ph) * Math.exp(-t * 5) * 0.7; } return b; },
  sting() { const b = mk(1.0); for (let i = 0; i < b.length; i++) { const t = i / SR; let v = 0; for (const f of [440, 466.2, 220]) for (let k = 1; k <= 4; k++) v += Math.sin(TAU * f * k * t) / k; b[i] = v * Math.min(1, t / 0.02) * Math.exp(-t * 3.2) * (0.8 + 0.2 * Math.sin(TAU * 9 * t)) * 0.16; } return b; },
  buzz() { const b = mk(0.45); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = (Math.sign(Math.sin(TAU * 110 * t)) + Math.sign(Math.sin(TAU * 117 * t))) * 0.14 * Math.min(1, (0.45 - t) / 0.05); } return b; },
  cash() { const b = mk(0.8); for (const [t0, f] of [[0, 2093], [0.09, 2794]]) for (let i = 0; i < b.length - Math.floor(t0 * SR); i++) { const t = i / SR; b[i + Math.floor(t0 * SR)] += (Math.sin(TAU * f * t) + 0.4 * Math.sin(TAU * f * 2.76 * t)) * Math.exp(-t * 6) * 0.3; } return b; },
  tada() { const b = mk(1.1); [[0, 0], [0.1, 4], [0.2, 7], [0.3, 12]].forEach(([t0, st], idx) => { const f = hz(st + 12), s0 = Math.floor(t0 * SR); for (let i = 0; s0 + i < b.length; i++) { const t = i / SR; b[s0 + i] += (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * f * 2 * t)) * Math.exp(-t * (idx === 3 ? 2.5 : 8)) * 0.25; } }); return b; },
  thud() { const r = rng(5), b = mk(0.4); let ph = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; ph += TAU * (40 + 60 * Math.exp(-t * 20)) / SR; b[i] = (Math.sin(ph) * 0.9 + (r() * 2 - 1) * 0.15 * Math.exp(-t * 40)) * Math.exp(-t * 9); } return b; },
  drumroll() { const r = rng(9), b = mk(1.0); for (let h = 0; h < 40; h++) { const t0 = h / 40, s0 = Math.floor(t0 * SR), amp = 0.15 + 0.5 * t0; for (let i = 0; i < 0.04 * SR && s0 + i < b.length; i++) b[s0 + i] += (r() * 2 - 1) * Math.exp(-(i / SR) * 70) * amp; } return b; },
};

export function renderSfx(name) { return SFX_BUILDERS[name]?.() ?? null; }

/** Offline mock "voice": a babble of tones, one burst per word. Used only by --mock / selftest. */
export function babble(words, seconds) {
  const r = rng(11), b = new Float32Array(Math.ceil(seconds * SR));
  for (const w of words) {
    const f0 = 105 + r() * 70, s0 = Math.floor(w.start * SR), n = Math.floor((w.end - w.start) * SR * 0.88);
    for (let i = 0; i < n && s0 + i < b.length; i++) {
      const t = i / SR, u = i / n;
      let v = 0;
      for (let h = 1; h <= 8; h++) v += Math.sin(TAU * f0 * h * t) * Math.exp(-h * 0.35);
      b[s0 + i] += v * Math.sin(Math.PI * u) ** 0.7 * (0.8 + 0.2 * Math.sin(TAU * 5 * t)) * 0.18;
    }
  }
  return b;
}
