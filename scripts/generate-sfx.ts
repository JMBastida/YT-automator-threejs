import fs from 'node:fs/promises';
import path from 'node:path';

const SAMPLE_RATE = 44100;

function encodeMonoWav(floatSamples: Float32Array): Buffer {
  const numSamples = floatSamples.length;
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, floatSamples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  return buffer;
}

/** Deterministic PRNG for reproducible filtered noise synthesis */
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return (state / 0xffffffff) * 2 - 1;
  };
}

/** Soft paper/air transition sweep (0.34s) */
function synthWhoosh(): Float32Array {
  const duration = 0.34;
  const length = Math.round(SAMPLE_RATE * duration);
  const out = new Float32Array(length);
  const rand = createRng(4201);

  let lp1 = 0;
  let lp2 = 0;

  for (let i = 0; i < length; i++) {
    const t = i / SAMPLE_RATE;
    const progress = t / duration;
    // Smooth bell envelope
    const env = Math.sin(Math.PI * progress) ** 1.6;
    // Sweep lowpass cutoff up then gently down
    const cutoffHz = 260 + 1850 * Math.sin(Math.PI * progress);
    const alpha = Math.min(0.85, (2 * Math.PI * cutoffHz) / (SAMPLE_RATE + 2 * Math.PI * cutoffHz));

    const noise = rand();
    lp1 += alpha * (noise - lp1);
    lp2 += alpha * (lp1 - lp2);

    // Add tiny warm airy sine undertone
    const air = Math.sin(2 * Math.PI * (140 + 180 * progress) * t) * 0.08;
    out[i] = (lp2 * 0.95 + air) * env * 0.55;
  }
  return out;
}

/** Clean minimalist bubble/card reveal pop (0.13s) */
function synthPop(): Float32Array {
  const duration = 0.13;
  const length = Math.round(SAMPLE_RATE * duration);
  const out = new Float32Array(length);

  let phase = 0;
  for (let i = 0; i < length; i++) {
    const t = i / SAMPLE_RATE;
    const progress = t / duration;
    const env = Math.min(1, t / 0.004) * Math.exp(-progress * 6.5);
    // Snappy pitch rise from 260Hz -> 640Hz
    const freq = 260 + 380 * (1 - Math.exp(-progress * 9));
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const body = Math.sin(phase);
    const overtone = Math.sin(phase * 2) * 0.18 * Math.exp(-progress * 10);
    out[i] = (body + overtone) * env * 0.62;
  }
  return out;
}

/** Subtle crisp editorial UI tick/click (0.055s) */
function synthClick(): Float32Array {
  const duration = 0.055;
  const length = Math.round(SAMPLE_RATE * duration);
  const out = new Float32Array(length);
  const rand = createRng(9917);

  let hpPrev = 0;
  for (let i = 0; i < length; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.0012) * Math.exp(-t * 95);
    const tone =
      Math.sin(2 * Math.PI * 1650 * t) * 0.55 +
      Math.sin(2 * Math.PI * 3100 * t) * 0.25;
    const rawNoise = rand();
    const hp = rawNoise - hpPrev * 0.85;
    hpPrev = rawNoise;
    out[i] = (tone + hp * 0.22) * env * 0.6;
  }
  return out;
}

/** Warm harmonic takeaway chime (0.58s, C6 + G6 soft editorial bell) */
function synthChime(): Float32Array {
  const duration = 0.58;
  const length = Math.round(SAMPLE_RATE * duration);
  const out = new Float32Array(length);

  const f1 = 1046.5; // C6
  const f2 = 1567.98; // G6
  const f3 = 2093.0; // C7 subtle shimmer

  for (let i = 0; i < length; i++) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.008);
    const env1 = attack * Math.exp(-t * 5.2);
    const env2 = Math.min(1, Math.max(0, t - 0.045) / 0.008) * Math.exp(-Math.max(0, t - 0.045) * 5.8);

    const note1 =
      Math.sin(2 * Math.PI * f1 * t) * 0.55 +
      Math.sin(2 * Math.PI * f3 * t) * 0.14;
    const note2 =
      t >= 0.045 ? Math.sin(2 * Math.PI * f2 * (t - 0.045)) * 0.42 : 0;

    out[i] = (note1 * env1 + note2 * env2) * 0.52;
  }
  return out;
}

/** Soft 3-tap keyboard/tokenizer typing burst (0.24s) */
function synthType(): Float32Array {
  const duration = 0.24;
  const length = Math.round(SAMPLE_RATE * duration);
  const out = new Float32Array(length);
  const tapOffsets = [0.0, 0.072, 0.145];
  const tapFreqs = [1350, 1520, 1410];
  const rand = createRng(7331);

  for (let tap = 0; tap < tapOffsets.length; tap++) {
    const startIdx = Math.round(tapOffsets[tap] * SAMPLE_RATE);
    const tapLen = Math.round(0.032 * SAMPLE_RATE);
    for (let i = 0; i < tapLen && startIdx + i < length; i++) {
      const t = i / SAMPLE_RATE;
      const env = Math.min(1, t / 0.001) * Math.exp(-t * 145);
      const sample =
        (Math.sin(2 * Math.PI * tapFreqs[tap] * t) * 0.5 + rand() * 0.35) *
        env *
        0.5;
      out[startIdx + i] += sample;
    }
  }
  return out;
}

async function main() {
  const outDir = path.resolve(process.cwd(), 'public/sfx');
  await fs.mkdir(outDir, { recursive: true });

  const pack: Record<string, Float32Array> = {
    whoosh: synthWhoosh(),
    pop: synthPop(),
    click: synthClick(),
    chime: synthChime(),
    type: synthType(),
  };

  for (const [name, samples] of Object.entries(pack)) {
    const wav = encodeMonoWav(samples);
    const outPath = path.join(outDir, `${name}.wav`);
    await fs.writeFile(outPath, wav);
    console.log(
      `Generated ${path.relative(process.cwd(), outPath)} (${(
        samples.length / SAMPLE_RATE
      ).toFixed(2)}s, ${wav.length} bytes)`
    );
  }
}

main().catch((err) => {
  console.error('SFX synthesis failed:', err);
  process.exit(1);
});
