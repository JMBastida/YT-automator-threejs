import 'dotenv/config';
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { GoogleGenAI, type Modality } from '@google/genai';
import type {
  AudioManifest,
  Language,
  SceneAudioTrackEntry,
  Storyboard,
  SubtitleCue,
  TimingsBundle,
  WordTimestamp,
} from '../src/types/storyboard';

const execFileAsync = promisify(execFile);

type TtsProvider =
  | 'gemini'
  | 'draft'
  | 'macos-say'
  | 'edge-tts'
  | 'placeholder'
  | 'elevenlabs'
  | 'google-cloud';

interface CliConfig {
  storyboardPath: string;
  provider: TtsProvider;
  model: string;
  style: string;
  voiceEn?: string;
  voiceEs?: string;
  sampleRate: number;
  fps: number;
  force: boolean;
  adoptDisk: boolean;
  targetScene?: string;
}

interface SynthesizedSceneClip {
  samples: Int16Array;
  sampleRate: number;
  words: WordTimestamp[]; // relative to clip start [0..durationSec]
}

const DEFAULT_SAMPLE_RATE = 24000;
const DEFAULT_GEMINI_TTS_MODEL = 'gemini-3.8-flash-tts';
const DEFAULT_GEMINI_TRANSCRIBE_MODEL = 'gemini-3.8-flash';
const DEFAULT_GEMINI_VOICE = 'es-es-assistant-3';
const DEFAULT_GEMINI_STYLE = 'podcast';
const SCENE_PADDING_SEC = 0.4;

function parseCliArgs(argv: string[]): CliConfig {
  let storyboardPath = '';
  let providerArg: string | undefined;
  let model = process.env.GEMINI_TTS_MODEL || DEFAULT_GEMINI_TTS_MODEL;
  let style = process.env.GEMINI_TTS_STYLE || DEFAULT_GEMINI_STYLE;
  let voiceEn: string | undefined;
  let voiceEs: string | undefined;
  let sampleRate = process.env.AUDIO_SAMPLE_RATE
    ? Number(process.env.AUDIO_SAMPLE_RATE)
    : DEFAULT_SAMPLE_RATE;
  let force = false;
  let adoptDisk = false;
  let targetScene: string | undefined;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === '--provider' && next) {
      providerArg = next;
      i++;
    } else if (arg === '--model' && next) {
      model = next;
      i++;
    } else if (arg === '--style' && next) {
      style = next;
      i++;
    } else if (arg === '--voice-en' && next) {
      voiceEn = next;
      i++;
    } else if (arg === '--voice-es' && next) {
      voiceEs = next;
      i++;
    } else if (arg === '--sample-rate' && next) {
      sampleRate = Number(next) || DEFAULT_SAMPLE_RATE;
      i++;
    } else if (arg === '--scene' && next) {
      targetScene = next;
      i++;
    } else if (arg === '--force') {
      force = true;
    } else if (arg === '--adopt-disk') {
      adoptDisk = true;
    } else if (!arg.startsWith('--')) {
      if (!storyboardPath && arg.endsWith('.json')) {
        storyboardPath = arg;
      } else if (!providerArg) {
        providerArg = arg;
      }
    }
  }

  const resolvedStoryboard = storyboardPath
    ? path.resolve(process.cwd(), storyboardPath)
    : path.resolve(process.cwd(), 'src/storyboards/ai-token-poc.storyboard.json');

  const provider = ((providerArg || process.env.TTS_PROVIDER || 'gemini').toLowerCase() ||
    'gemini') as TtsProvider;

  return {
    storyboardPath: resolvedStoryboard,
    provider,
    model,
    style,
    voiceEn,
    voiceEs,
    sampleRate,
    fps: 30,
    force,
    adoptDisk,
    targetScene,
  };
}

function resolveProviderConfig(
  cfg: CliConfig,
  lang: Language
): { voiceName: string; model: string; style: string } {
  if (cfg.provider === 'gemini') {
    return {
      voiceName:
        (lang === 'es'
          ? cfg.voiceEs || process.env.GEMINI_VOICE_ES
          : cfg.voiceEn || process.env.GEMINI_VOICE_EN) || DEFAULT_GEMINI_VOICE,
      model: cfg.model,
      style: cfg.style,
    };
  }
  if (cfg.provider === 'draft' || cfg.provider === 'macos-say') {
    return {
      voiceName:
        (lang === 'es' ? cfg.voiceEs : cfg.voiceEn) ||
        (lang === 'es'
          ? process.env.MACOS_VOICE_ES || 'com.apple.voice.premium.es-ES.Marisol'
          : process.env.MACOS_VOICE_EN || 'com.apple.voice.premium.en-US.Ava'),
      model: cfg.provider,
      style: 'draft',
    };
  }
  return {
    voiceName: (lang === 'es' ? cfg.voiceEs : cfg.voiceEn) || 'default',
    model: cfg.provider,
    style: cfg.style,
  };
}

function computeSceneHash(params: {
  narrationText: string;
  voiceName: string;
  model: string;
  style: string;
}): string {
  return crypto
    .createHash('sha256')
    .update(
      `${params.narrationText.trim()}|${params.voiceName}|${params.model}|${params.style}`
    )
    .digest('hex');
}

function estimateSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-záéíóúüñ0-9]/gi, '');
  if (!clean) return 1;
  const vowelGroups = clean.match(/[aeiouyáéíóúü]+/gi);
  return Math.max(1, vowelGroups ? vowelGroups.length : 1);
}

function buildWordTimestampsForWindow(
  text: string,
  startSec: number,
  speakingDurationSec: number
): WordTimestamp[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const weights = words.map((w) => {
    const base = estimateSyllables(w);
    const pauseBonus = /[.!?]$/.test(w) ? 1.4 : /[,;:]$/.test(w) ? 0.7 : 0;
    return base + pauseBonus;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  let cursor = startSec;
  return words.map((word, idx) => {
    const slice = (weights[idx] / totalWeight) * Math.max(0.3, speakingDurationSec);
    const wordStart = Number(cursor.toFixed(3));
    const wordEnd = Number((cursor + slice).toFixed(3));
    cursor += slice;
    return { word, startSec: wordStart, endSec: wordEnd };
  });
}

function formatSrtTime(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = Math.floor(clamped % 60);
  const millis = Math.round((clamped - Math.floor(clamped)) * 1000);

  const pad2 = (n: number) => String(n).padStart(2, '0');
  const pad3 = (n: number) => String(n).padStart(3, '0');
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)},${pad3(millis)}`;
}

function cuesToSrt(cues: SubtitleCue[]): string {
  const blocks: string[] = [];
  let idx = 1;

  for (const cue of cues) {
    const words = cue.words;
    if (words.length === 0) continue;

    const chunkSize = 7;
    for (let i = 0; i < words.length; i += chunkSize) {
      const slice = words.slice(i, i + chunkSize);
      const start = formatSrtTime(slice[0].startSec);
      const end = formatSrtTime(slice[slice.length - 1].endSec);
      const line = slice.map((w) => w.word).join(' ');
      blocks.push(`${idx}\n${start} --> ${end}\n${line}`);
      idx++;
    }
  }

  return `${blocks.join('\n\n')}\n`;
}

interface WavConversionOptions {
  numChannels: number;
  sampleRate: number;
  bitsPerSample: number;
}

function parseAudioMimeType(mimeType: string): WavConversionOptions {
  let bitsPerSample = 16;
  let sampleRate = DEFAULT_SAMPLE_RATE;
  let numChannels = 1;

  const parts = mimeType.split(';').map((s) => s.trim());
  for (const param of parts) {
    const lower = param.toLowerCase();
    if (lower.startsWith('rate=')) {
      const parsed = parseInt(lower.split('=')[1], 10);
      if (!Number.isNaN(parsed) && parsed > 0) sampleRate = parsed;
    } else if (lower.startsWith('channels=')) {
      const parsed = parseInt(lower.split('=')[1], 10);
      if (!Number.isNaN(parsed) && parsed > 0) numChannels = parsed;
    } else if (lower.startsWith('audio/l')) {
      const parsed = parseInt(lower.slice('audio/l'.length), 10);
      if (!Number.isNaN(parsed) && parsed > 0) bitsPerSample = parsed;
    }
  }

  return { numChannels, sampleRate, bitsPerSample };
}

function createWavHeader(
  dataLength: number,
  options: WavConversionOptions
): Buffer {
  const { numChannels, sampleRate, bitsPerSample } = options;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataLength, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataLength, 40);

  return header;
}

function convertPcmToWav(rawBuffer: Buffer, mimeType: string): {
  wavBuffer: Buffer;
  options: WavConversionOptions;
} {
  const options = parseAudioMimeType(mimeType);
  if (rawBuffer.length >= 12 && rawBuffer.toString('ascii', 0, 4) === 'RIFF') {
    return { wavBuffer: rawBuffer, options };
  }
  const header = createWavHeader(rawBuffer.length, options);
  return { wavBuffer: Buffer.concat([header, rawBuffer]), options };
}

function encodeMonoPcmWav(samples: Int16Array, sampleRate: number): Buffer {
  const dataSize = samples.length * 2;
  const header = createWavHeader(dataSize, {
    numChannels: 1,
    sampleRate,
    bitsPerSample: 16,
  });
  const pcm = Buffer.allocUnsafe(dataSize);
  for (let i = 0; i < samples.length; i++) {
    pcm.writeInt16LE(samples[i], i * 2);
  }
  return Buffer.concat([header, pcm]);
}

function extractWavInt16Pcm(
  wavBuffer: Buffer,
  fallbackSampleRate = 24000
): {
  samples: Int16Array;
  sampleRate: number;
} {
  if (wavBuffer.length >= 12 && wavBuffer.toString('ascii', 0, 4) === 'RIFF') {
    let offset = 12;
    let sampleRate = fallbackSampleRate;
    let channels = 1;
    let dataStart = -1;
    let dataSize = 0;

    while (offset + 8 <= wavBuffer.length) {
      const chunkId = wavBuffer.toString('ascii', offset, offset + 4);
      const chunkSize = wavBuffer.readUInt32LE(offset + 4);
      if (chunkId === 'fmt ') {
        channels = wavBuffer.readUInt16LE(offset + 10);
        sampleRate = wavBuffer.readUInt32LE(offset + 12);
      } else if (chunkId === 'data') {
        dataStart = offset + 8;
        dataSize = Math.min(chunkSize, wavBuffer.length - dataStart);
        break;
      }
      offset += 8 + chunkSize + (chunkSize % 2);
    }

    if (dataStart < 0 || dataSize <= 0) {
      throw new Error('Invalid WAV buffer: missing PCM data chunk.');
    }

    const totalFrames = Math.floor(dataSize / (2 * channels));
    const samples = new Int16Array(totalFrames);
    for (let i = 0; i < totalFrames; i++) {
      if (channels === 1) {
        samples[i] = wavBuffer.readInt16LE(dataStart + i * 2);
      } else {
        let sum = 0;
        for (let ch = 0; ch < channels; ch++) {
          sum += wavBuffer.readInt16LE(dataStart + (i * channels + ch) * 2);
        }
        samples[i] = Math.round(sum / channels);
      }
    }
    return { samples, sampleRate };
  }

  const numSamples = Math.floor(wavBuffer.length / 2);
  const samples = new Int16Array(numSamples);
  for (let i = 0; i < numSamples; i++) {
    samples[i] = wavBuffer.readInt16LE(i * 2);
  }
  return { samples, sampleRate: fallbackSampleRate };
}

function resampleLinear(
  samples: Int16Array,
  fromRate: number,
  toRate: number
): Int16Array {
  if (fromRate === toRate || samples.length === 0) return samples;
  const outLength = Math.max(1, Math.round((samples.length * toRate) / fromRate));
  const out = new Int16Array(outLength);
  const ratio = (samples.length - 1) / Math.max(1, outLength - 1);
  for (let i = 0; i < outLength; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = samples[idx];
    const s1 = samples[Math.min(samples.length - 1, idx + 1)];
    out[i] = Math.round(s0 + (s1 - s0) * frac);
  }
  return out;
}

function trimSilence(
  samples: Int16Array,
  sampleRate: number,
  threshold = 220
): Int16Array {
  if (samples.length === 0) return samples;
  let start = 0;
  let end = samples.length - 1;
  while (start < end && Math.abs(samples[start]) < threshold) start++;
  while (end > start && Math.abs(samples[end]) < threshold) end--;
  const pad = Math.round(sampleRate * 0.03);
  const s = Math.max(0, start - pad);
  const e = Math.min(samples.length, end + pad);
  return samples.subarray(s, e);
}

function computeFrameAmplitudes(
  samples: Int16Array,
  sampleRate: number,
  fps: number,
  totalDurationSec: number
): number[] {
  const totalFrames = Math.max(1, Math.ceil(totalDurationSec * fps));
  const samplesPerFrame = sampleRate / fps;
  const rawRms: number[] = new Array(totalFrames).fill(0);

  let peakRms = 0;
  for (let f = 0; f < totalFrames; f++) {
    const start = Math.floor(f * samplesPerFrame);
    const end = Math.min(samples.length, Math.floor((f + 1) * samplesPerFrame));
    if (end <= start) continue;

    let sumSq = 0;
    for (let i = start; i < end; i++) {
      const norm = samples[i] / 32768;
      sumSq += norm * norm;
    }
    const rms = Math.sqrt(sumSq / (end - start));
    rawRms[f] = rms;
    if (rms > peakRms) peakRms = rms;
  }

  if (peakRms < 0.005) {
    return new Array(totalFrames).fill(0);
  }

  const ref = Math.max(0.06, peakRms * 0.72);
  const smoothed: number[] = new Array(totalFrames).fill(0);
  let prev = 0;
  for (let f = 0; f < totalFrames; f++) {
    const gated = rawRms[f] < 0.012 ? 0 : Math.min(1, rawRms[f] / ref);
    const alpha = gated > prev ? 0.65 : 0.42;
    prev = prev + alpha * (gated - prev);
    smoothed[f] = Number((prev < 0.04 ? 0 : prev).toFixed(3));
  }
  return smoothed;
}

function detectActiveSpeechBounds(
  samples: Int16Array,
  sampleRate: number
): { startSec: number; endSec: number } {
  const windowSamples = Math.max(1, Math.round(sampleRate * 0.02));
  const totalWindows = Math.floor(samples.length / windowSamples);
  if (totalWindows === 0) return { startSec: 0, endSec: samples.length / sampleRate };

  let firstActive = -1;
  let lastActive = -1;
  for (let w = 0; w < totalWindows; w++) {
    const offset = w * windowSamples;
    let sumSq = 0;
    for (let i = 0; i < windowSamples; i++) {
      const v = samples[offset + i] / 32768;
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / windowSamples);
    if (rms > 0.015) {
      if (firstActive < 0) firstActive = w;
      lastActive = w;
    }
  }

  if (firstActive < 0) {
    return { startSec: 0, endSec: samples.length / sampleRate };
  }
  return {
    startSec: Number(((firstActive * windowSamples) / sampleRate).toFixed(3)),
    endSec: Number((((lastActive + 1) * windowSamples) / sampleRate).toFixed(3)),
  };
}

async function hasBinary(cmd: string): Promise<boolean> {
  try {
    await execFileAsync('which', [cmd]);
    return true;
  } catch {
    return false;
  }
}

async function extractWordTimestampsForClip(
  clipSamples: Int16Array,
  sampleRate: number,
  expectedText: string,
  lang: Language,
  tmpDir: string,
  tag: string,
  ai?: GoogleGenAI
): Promise<{ words: WordTimestamp[]; matchRatio: number }> {
  const clipDurationSec = clipSamples.length / sampleRate;
  const activeBounds = detectActiveSpeechBounds(clipSamples, sampleRate);
  const wavBuf = encodeMonoPcmWav(clipSamples, sampleRate);

  // 1. Optional local Whisper CLI
  if (await hasBinary('whisper')) {
    try {
      const wavPath = path.join(tmpDir, `${tag}-whisper.wav`);
      await fs.writeFile(wavPath, wavBuf);
      await execFileAsync('whisper', [
        wavPath,
        '--language',
        lang,
        '--word_timestamps',
        'True',
        '--output_format',
        'json',
        '--output_dir',
        tmpDir,
      ]);
      const jsonPath = path.join(tmpDir, `${tag}-whisper.json`);
      const rawJson = JSON.parse(await fs.readFile(jsonPath, 'utf-8')) as {
        segments?: Array<{
          words?: Array<{ word: string; start: number; end: number }>;
        }>;
      };
      const whisperWords: WordTimestamp[] = [];
      for (const seg of rawJson.segments ?? []) {
        for (const w of seg.words ?? []) {
          whisperWords.push({
            word: w.word.trim(),
            startSec: Number(Math.max(0, w.start).toFixed(3)),
            endSec: Number(Math.min(clipDurationSec, w.end).toFixed(3)),
          });
        }
      }
      if (whisperWords.length > 0) return { words: whisperWords, matchRatio: 1 };
    } catch {
      // Fall through to Gemini audio transcription
    }
  }

  // 2. Gemini audio transcription (gemini-3.8-flash)
  if (ai) {
    try {
      const transcribeModel =
        process.env.GEMINI_TRANSCRIBE_MODEL || DEFAULT_GEMINI_TRANSCRIBE_MODEL;
      const resp = await ai.models.generateContent({
        model: transcribeModel,
        contents: [
          {
            inlineData: {
              mimeType: 'audio/wav',
              data: wavBuf.toString('base64'),
            },
          },
          {
            text: `Listen to this ${clipDurationSec.toFixed(
              2
            )}s audio clip and transcribe EVERY spoken word verbatim in the EXACT language actually spoken in the audio (do NOT translate). Return ONLY a JSON array: [{"word":"...","startSec":0.0,"endSec":0.25}].`,
          },
        ],
        config: {
          abortSignal: AbortSignal.timeout(60000),
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      });

      const parsed = JSON.parse(resp.text || '[]') as Array<{
        word?: string;
        startSec?: number;
        endSec?: number;
      }>;

      const expectedWords = expectedText.trim().split(/\s+/).filter(Boolean);
      const cleaned: WordTimestamp[] = [];
      let prevEnd = activeBounds.startSec;
      for (const item of parsed) {
        const word = (item.word || '').trim();
        if (!word) continue;
        const start = Math.max(
          prevEnd,
          Math.min(clipDurationSec - 0.05, Number(item.startSec ?? prevEnd))
        );
        const end = Math.max(
          start + 0.06,
          Math.min(clipDurationSec, Number(item.endSec ?? start + 0.2))
        );
        cleaned.push({
          word,
          startSec: Number(start.toFixed(3)),
          endSec: Number(end.toFixed(3)),
        });
        prevEnd = end;
      }

      if (cleaned.length > 0) {
        const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9áéíóúüñ]/gi, '');
        const expectedSet = new Set(expectedWords.map(norm));
        const matchRatio =
          cleaned.filter((c) => expectedSet.has(norm(c.word))).length /
          Math.max(1, cleaned.length);

        if (cleaned.length === expectedWords.length && matchRatio >= 0.65) {
          return {
            words: cleaned.map((c, idx) => ({
              word: expectedWords[idx],
              startSec: c.startSec,
              endSec: c.endSec,
            })),
            matchRatio,
          };
        }
        if (matchRatio >= 0.75) {
          return { words: cleaned, matchRatio };
        }
        const alignedStart = cleaned[0].startSec;
        const alignedEnd = cleaned[cleaned.length - 1].endSec;
        return {
          words: buildWordTimestampsForWindow(
            expectedText,
            alignedStart,
            Math.max(0.3, alignedEnd - alignedStart)
          ),
          matchRatio,
        };
      }
    } catch (err) {
      console.warn(
        `    [warn] Gemini word timestamp alignment fallback for ${tag}:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  // 3. PCM audio-envelope + syllable-weighted fallback
  return {
    words: buildWordTimestampsForWindow(
      expectedText,
      activeBounds.startSec,
      Math.max(0.3, activeBounds.endSec - activeBounds.startSec)
    ),
    matchRatio: 1,
  };
}

// ---------------------------------------------------------------------------
// Per-Scene Synthesizers
// ---------------------------------------------------------------------------

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function parseRetryDelayMs(err: unknown): number {
  const msg = err instanceof Error ? err.message : String(err);
  const match = msg.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"|retry in (\d+(?:\.\d+)?)s/i);
  const secs = Number(match?.[1] || match?.[2] || 22);
  return Math.ceil((secs + 2.5) * 1000);
}

let lastGeminiTtsCallAt = 0;

async function synthesizeGeminiScene(
  sceneId: string,
  text: string,
  lang: Language,
  cfg: CliConfig,
  voiceName: string,
  tmpDir: string,
  ai: GoogleGenAI
): Promise<SynthesizedSceneClip> {
  const speakerPrefix = lang === 'es' ? 'Español' : 'English';
  const prompt = `Style: ${cfg.style} — engaging, natural tech documentary and podcast pacing. Speak strictly in ${speakerPrefix}; read the transcript verbatim without translating.\n\n## Transcript:\n${speakerPrefix}: ${text}`;
  const minIntervalMs = Number(process.env.GEMINI_TTS_MIN_INTERVAL_MS || 6400);

  const runStream = async (temperature: number) => {
    let pcmChunks: Buffer[] = [];
    let detectedMimeType = 'audio/L16;rate=24000;channels=1';

    for (let attempt = 1; attempt <= 6; attempt++) {
      const elapsed = Date.now() - lastGeminiTtsCallAt;
      if (lastGeminiTtsCallAt > 0 && elapsed < minIntervalMs) {
        await sleep(minIntervalMs - elapsed);
      }
      lastGeminiTtsCallAt = Date.now();

      try {
        const stream = await ai.models.generateContentStream({
          model: cfg.model,
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          config: {
            abortSignal: AbortSignal.timeout(45000),
            temperature,
            responseModalities: ['audio' as unknown as Modality],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        });

        pcmChunks = [];
        for await (const chunk of stream) {
          for (const part of chunk.candidates?.[0]?.content?.parts ?? []) {
            if (part.inlineData?.data) {
              if (part.inlineData.mimeType) detectedMimeType = part.inlineData.mimeType;
              pcmChunks.push(Buffer.from(part.inlineData.data, 'base64'));
            }
          }
        }
        if (pcmChunks.length > 0) break;
      } catch (err) {
        const errStr = err instanceof Error ? err.message : String(err);
        const isDailyQuota =
          errStr.includes('GenerateRequestsPerDay') ||
          errStr.includes('requests_per_model_per_day');
        if (isDailyQuota) {
          throw err;
        }
        const isRateLimit =
          errStr.includes('429') || errStr.includes('RESOURCE_EXHAUSTED');
        if (attempt === 6) throw err;
        const waitMs = isRateLimit ? parseRetryDelayMs(err) : 3000 * attempt;
        console.log(
          `    [${sceneId}-${lang}] retry ${attempt}/5 after ${Math.round(
            waitMs / 1000
          )}s (${isRateLimit ? '429 rate limit' : 'transient error'})...`
        );
        await sleep(waitMs);
      }
    }

    if (pcmChunks.length === 0) {
      throw new Error(`Gemini TTS returned no audio chunks for ${sceneId} (${lang}).`);
    }

    const rawCombined = Buffer.concat(pcmChunks);
    const { wavBuffer, options } = convertPcmToWav(rawCombined, detectedMimeType);
    const extracted = extractWavInt16Pcm(wavBuffer, options.sampleRate);
    const trimmed = trimSilence(extracted.samples, extracted.sampleRate);
    const targetSamples =
      extracted.sampleRate !== cfg.sampleRate
        ? resampleLinear(trimmed, extracted.sampleRate, cfg.sampleRate)
        : trimmed;

    return { samples: targetSamples, sampleRate: cfg.sampleRate };
  };

  // Prepend 0.10s clean lead-in silence so scene entry animations breathe cleanly
  const leadInSamples = Math.round(cfg.sampleRate * 0.1);
  let clip = await runStream(1);
  let padded = new Int16Array(leadInSamples + clip.samples.length);
  padded.set(clip.samples, leadInSamples);

  let aligned = await extractWordTimestampsForClip(
    padded,
    cfg.sampleRate,
    text,
    lang,
    tmpDir,
    `${sceneId}-${lang}`,
    ai
  );

  // Guard against occasional cross-language drift on multilingual voice
  if (aligned.matchRatio < 0.6) {
    console.log(
      `    [${sceneId}-${lang}] language mismatch detected (${(
        aligned.matchRatio * 100
      ).toFixed(0)}%), regenerating verbatim in ${speakerPrefix}...`
    );
    clip = await runStream(0.4);
    padded = new Int16Array(leadInSamples + clip.samples.length);
    padded.set(clip.samples, leadInSamples);
    aligned = await extractWordTimestampsForClip(
      padded,
      cfg.sampleRate,
      text,
      lang,
      tmpDir,
      `${sceneId}-${lang}-retry`,
      ai
    );
  }

  return {
    samples: padded,
    sampleRate: cfg.sampleRate,
    words: aligned.words,
  };
}

async function ensureSwiftTtsBinary(): Promise<string> {
  const swiftSrc = path.resolve(process.cwd(), 'scripts/macos-tts.swift');
  const binDir = path.resolve(process.cwd(), '.remotion');
  const binPath = path.join(binDir, 'macos-tts');

  let needsBuild = true;
  try {
    const [srcStat, binStat] = await Promise.all([
      fs.stat(swiftSrc),
      fs.stat(binPath),
    ]);
    if (binStat.mtimeMs >= srcStat.mtimeMs) needsBuild = false;
  } catch {
    needsBuild = true;
  }

  if (needsBuild) {
    await fs.mkdir(binDir, { recursive: true });
    const sdkPath = '/Library/Developer/CommandLineTools/SDKs/MacOSX.sdk';
    const args = ['-O', '-module-cache-path', '/tmp/swift-module-cache'];
    try {
      await fs.access(sdkPath);
      args.push('-sdk', sdkPath);
    } catch {
      // System default
    }
    args.push(swiftSrc, '-o', binPath);
    await execFileAsync('swiftc', args);
  }
  return binPath;
}

async function synthesizeDraftScene(
  sceneId: string,
  text: string,
  lang: Language,
  cfg: CliConfig,
  voiceName: string,
  tmpDir: string
): Promise<SynthesizedSceneClip> {
  const sampleRate = cfg.sampleRate;
  const leadInSec = 0.1;
  const leadInSamples = Math.round(sampleRate * leadInSec);

  if (await hasBinary('edge-tts')) {
    const edgeVoice =
      (lang === 'es' ? cfg.voiceEs : cfg.voiceEn) ||
      (lang === 'es'
        ? process.env.EDGE_TTS_VOICE_ES || 'es-ES-AlvaroNeural'
        : process.env.EDGE_TTS_VOICE_EN || 'en-US-AndrewNeural');
    const mp3Path = path.join(tmpDir, `${sceneId}-${lang}.mp3`);
    const wavPath = path.join(tmpDir, `${sceneId}-${lang}.wav`);
    await execFileAsync('edge-tts', [
      '--voice',
      edgeVoice,
      '--text',
      text,
      '--write-media',
      mp3Path,
    ]);
    await execFileAsync('afconvert', [
      '-f',
      'WAVE',
      '-d',
      `LEI16@${sampleRate}`,
      '-c',
      '1',
      mp3Path,
      wavPath,
    ]);
    const wavBuf = await fs.readFile(wavPath);
    const trimmed = trimSilence(
      extractWavInt16Pcm(wavBuf, sampleRate).samples,
      sampleRate
    );
    const padded = new Int16Array(leadInSamples + trimmed.length);
    padded.set(trimmed, leadInSamples);
    return {
      samples: padded,
      sampleRate,
      words: buildWordTimestampsForWindow(
        text,
        leadInSec,
        trimmed.length / sampleRate
      ),
    };
  }

  if (await hasBinary('say')) {
    const swiftBin = await ensureSwiftTtsBinary();
    const cafPath = path.join(tmpDir, `${sceneId}-${lang}.caf`);
    const wavPath = path.join(tmpDir, `${sceneId}-${lang}.wav`);
    const wpm = Number(
      lang === 'es'
        ? process.env.MACOS_RATE_ES || 195
        : process.env.MACOS_RATE_EN || 195
    );
    const pitch = Number(process.env.MACOS_PITCH_MULTIPLIER || 1.08);
    const pause = Number(process.env.MACOS_SENTENCE_PAUSE_SEC || 1.0);

    const { stdout } = await execFileAsync(swiftBin, [
      '--voice',
      voiceName,
      '--lang',
      lang,
      '--wpm',
      String(wpm),
      '--pitch',
      String(pitch),
      '--sentence-pause',
      String(pause),
      '--text',
      text,
      '--out',
      cafPath,
    ]);
    const meta = JSON.parse(stdout.trim()) as {
      sentences: Array<{ text: string; startSec: number; endSec: number }>;
    };
    await execFileAsync('afconvert', [
      '-f',
      'WAVE',
      '-d',
      `LEI16@${sampleRate}`,
      '-c',
      '1',
      cafPath,
      wavPath,
    ]);
    const wavBuf = await fs.readFile(wavPath);
    const trimmed = trimSilence(
      extractWavInt16Pcm(wavBuf, sampleRate).samples,
      sampleRate
    );
    const padded = new Int16Array(leadInSamples + trimmed.length);
    padded.set(trimmed, leadInSamples);

    const words: WordTimestamp[] = [];
    for (const s of meta.sentences) {
      words.push(
        ...buildWordTimestampsForWindow(
          s.text,
          leadInSec + s.startSec,
          Math.max(0.25, s.endSec - s.startSec)
        )
      );
    }
    return { samples: padded, sampleRate, words };
  }

  // Pure placeholder fallback
  const estDur = Math.max(4, text.split(/\s+/).length / 2.5);
  return {
    samples: new Int16Array(Math.ceil(estDur * sampleRate)),
    sampleRate,
    words: buildWordTimestampsForWindow(text, leadInSec, estDur - 0.3),
  };
}

/**
 * Bootstraps `/public/audio/<slug>/audio-manifest.json` and per-scene `.wav` clips
 * from pre-existing monolithic `<slug>-en.wav` / `<slug>-es.wav` + `*-timings.json`
 * with ZERO Gemini API calls.
 */
async function tryBootstrapFromMonolithic(
  storyboard: Storyboard,
  cfg: CliConfig,
  sceneAudioDir: string
): Promise<AudioManifest | null> {
  const enWavPath = path.resolve(process.cwd(), `public/audio/${storyboard.id}-en.wav`);
  const esWavPath = path.resolve(process.cwd(), `public/audio/${storyboard.id}-es.wav`);
  const timingsPath = path.resolve(
    process.cwd(),
    `public/subtitles/${storyboard.id}-timings.json`
  );

  try {
    await Promise.all([
      fs.access(enWavPath),
      fs.access(esWavPath),
      fs.access(timingsPath),
    ]);
  } catch {
    return null;
  }

  console.log(
    `  Bootstrapping per-scene clips & audio-manifest.json from existing tracks (0 API calls)...`
  );

  const [enBuf, esBuf, timingsRaw] = await Promise.all([
    fs.readFile(enWavPath),
    fs.readFile(esWavPath),
    fs.readFile(timingsPath, 'utf-8'),
  ]);

  const enPcm = extractWavInt16Pcm(enBuf, cfg.sampleRate);
  const esPcm = extractWavInt16Pcm(esBuf, cfg.sampleRate);
  const timings = JSON.parse(timingsRaw) as TimingsBundle;
  const fps = storyboard.fps || timings.fps || 30;

  const manifest: AudioManifest = {
    storyboardId: storyboard.id,
    fps,
    updatedAt: new Date().toISOString(),
    scenes: {},
  };

  let sceneStartSec = 0;
  for (const scene of storyboard.scenes) {
    const durSec = scene.durationSeconds;
    const durFrames = Math.max(1, Math.round(durSec * fps));
    const startFrame = Math.round(sceneStartSec * fps);

    const buildMigratedEntry = async (
      lang: Language,
      pcm: { samples: Int16Array; sampleRate: number }
    ): Promise<SceneAudioTrackEntry> => {
      const startSample = Math.round(sceneStartSec * pcm.sampleRate);
      const endSample = Math.min(
        pcm.samples.length,
        Math.round((sceneStartSec + durSec) * pcm.sampleRate)
      );
      const rawSlice = pcm.samples.subarray(startSample, endSample);
      const trimmedEnd = trimSilence(rawSlice, pcm.sampleRate);
      // Keep clean lead-in relative to scene start
      let firstSound = 0;
      while (firstSound < rawSlice.length && Math.abs(rawSlice[firstSound]) < 220) {
        firstSound++;
      }
      const leadPad = Math.min(firstSound, Math.round(pcm.sampleRate * 0.14));
      const clipSamples =
        trimmedEnd.length > 0
          ? rawSlice.subarray(
            Math.max(0, firstSound - leadPad),
            Math.min(
              rawSlice.length,
              firstSound + trimmedEnd.length + Math.round(pcm.sampleRate * 0.04)
            )
          )
          : rawSlice;

      const clipDurSec = Number((clipSamples.length / pcm.sampleRate).toFixed(3));
      const clipRelPath = `audio/${storyboard.id}/${scene.id}-${lang}.wav`;
      const clipAbsPath = path.resolve(process.cwd(), 'public', clipRelPath);
      await fs.writeFile(clipAbsPath, encodeMonoPcmWav(clipSamples, pcm.sampleRate));

      const cue = timings[lang]?.find((c) => c.sceneId === scene.id);
      const offsetShift = Math.max(0, firstSound - leadPad) / pcm.sampleRate;
      const words: WordTimestamp[] = (cue?.words ?? []).map((w) => ({
        word: w.word,
        startSec: Number(Math.max(0, w.startSec - sceneStartSec - offsetShift).toFixed(3)),
        endSec: Number(Math.max(0.05, w.endSec - sceneStartSec - offsetShift).toFixed(3)),
      }));

      const amps =
        timings.frameAmplitudes?.[lang]?.slice(startFrame, startFrame + durFrames) ??
        computeFrameAmplitudes(clipSamples, pcm.sampleRate, fps, durSec);

      const { voiceName, model, style } = resolveProviderConfig(cfg, lang);
      return {
        hash: computeSceneHash({
          narrationText: scene.narration[lang],
          voiceName,
          model,
          style,
        }),
        durationSec: clipDurSec,
        durationInFrames: Math.max(1, Math.ceil(clipDurSec * fps)),
        audioFile: clipRelPath,
        sampleRate: pcm.sampleRate,
        words,
        frameAmplitudes: amps,
      };
    };

    const enEntry = await buildMigratedEntry('en', enPcm);
    const esEntry = await buildMigratedEntry('es', esPcm);

    manifest.scenes[scene.id] = {
      durationSec: durSec,
      durationInFrames: durFrames,
      en: enEntry,
      es: esEntry,
    };

    sceneStartSec += durSec;
  }

  const manifestPath = path.join(sceneAudioDir, 'audio-manifest.json');
  await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf-8');
  return manifest;
}

async function main() {
  const cfg = parseCliArgs(process.argv.slice(2));
  const raw = await fs.readFile(cfg.storyboardPath, 'utf-8');
  const storyboard = JSON.parse(raw) as Storyboard;
  cfg.fps = storyboard.fps || 30;

  const sceneAudioDir = path.resolve(process.cwd(), 'public/audio', storyboard.id);
  const subsDir = path.resolve(process.cwd(), 'public/subtitles');
  await fs.mkdir(sceneAudioDir, { recursive: true });
  await fs.mkdir(subsDir, { recursive: true });

  const manifestPath = path.join(sceneAudioDir, 'audio-manifest.json');
  let manifest: AudioManifest;

  try {
    manifest = JSON.parse(await fs.readFile(manifestPath, 'utf-8')) as AudioManifest;
  } catch {
    const bootstrapped = await tryBootstrapFromMonolithic(
      storyboard,
      cfg,
      sceneAudioDir
    );
    manifest = bootstrapped ?? {
      storyboardId: storyboard.id,
      fps: cfg.fps,
      updatedAt: new Date().toISOString(),
      scenes: {},
    };
  }

  let ai: GoogleGenAI | undefined;
  const getGeminiClient = () => {
    if (!ai) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'your_gemini_api_key_here') {
        throw new Error(
          'GEMINI_API_KEY is missing in .env. Add it or pass `--provider draft` for free local testing.'
        );
      }
      ai = new GoogleGenAI({
        apiKey,
        httpOptions: { apiVersion: 'v1beta' },
      });
    }
    return ai;
  };

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'yt-tech-audio-'));
  let apiCallsMade = 0;
  let storyboardModified = false;

  try {
    console.log(
      `[${cfg.provider}] Checking ${storyboard.scenes.length} scenes for "${storyboard.id}"...`
    );

    for (const scene of storyboard.scenes) {
      const existingSceneEntry = manifest.scenes[scene.id] ?? {
        durationSec: scene.durationSeconds,
        durationInFrames: Math.max(1, Math.round(scene.durationSeconds * cfg.fps)),
      };

      if (cfg.targetScene && scene.id !== cfg.targetScene) {
        if (!manifest.scenes[scene.id]) {
          manifest.scenes[scene.id] = existingSceneEntry;
        }
        continue;
      }

      let sceneTrackUpdated = false;

      for (const lang of ['en', 'es'] as const) {
        const { voiceName, model, style } = resolveProviderConfig(cfg, lang);
        const text = scene.narration[lang].trim();
        const expectedHash = computeSceneHash({
          narrationText: text,
          voiceName,
          model,
          style,
        });

        const prevTrack = existingSceneEntry[lang];
        const expectedRelPath = `audio/${storyboard.id}/${scene.id}-${lang}.wav`;
        const expectedAbsPath = path.resolve(process.cwd(), 'public', expectedRelPath);

        let diskExists = false;
        try {
          await fs.access(expectedAbsPath);
          diskExists = true;
        } catch {
          diskExists = false;
        }

        const shouldForceThis =
          cfg.force || (Boolean(cfg.targetScene) && cfg.targetScene === scene.id);

        const geminiVoiceName =
          (lang === 'es'
            ? cfg.voiceEs || process.env.GEMINI_VOICE_ES
            : cfg.voiceEn || process.env.GEMINI_VOICE_EN) || DEFAULT_GEMINI_VOICE;
        const geminiHash = computeSceneHash({
          narrationText: text,
          voiceName: geminiVoiceName,
          model: process.env.GEMINI_TTS_MODEL || DEFAULT_GEMINI_TTS_MODEL,
          style: process.env.GEMINI_TTS_STYLE || DEFAULT_GEMINI_STYLE,
        });

        const isCacheHit =
          !shouldForceThis &&
          Boolean(prevTrack) &&
          (prevTrack?.hash === expectedHash ||
            (cfg.provider !== 'gemini' && prevTrack?.hash === geminiHash)) &&
          diskExists;

        if (isCacheHit) {
          console.log(
            `  [cache hit] ${scene.id} (${lang.toUpperCase()}) -> ${prevTrack!.durationSec.toFixed(2)}s (0 API calls)`
          );
          continue;
        }

        if (cfg.adoptDisk) {
          if (!diskExists) {
            console.log(`  [adopt skip] ${scene.id} (${lang.toUpperCase()}) — no .wav on disk`);
            continue;
          }
          const wavBuf = await fs.readFile(expectedAbsPath);
          const { samples, sampleRate } = extractWavInt16Pcm(wavBuf, cfg.sampleRate);
          const clipDurSec = Number((samples.length / sampleRate).toFixed(3));
          const clipFrames = Math.max(1, Math.ceil(clipDurSec * cfg.fps));
          const amps = computeFrameAmplitudes(samples, sampleRate, cfg.fps, clipDurSec);
          const bounds = detectActiveSpeechBounds(samples, sampleRate);
          const words = buildWordTimestampsForWindow(
            text,
            bounds.startSec,
            Math.max(0.3, bounds.endSec - bounds.startSec)
          );
          existingSceneEntry[lang] = {
            hash: expectedHash,
            durationSec: clipDurSec,
            durationInFrames: clipFrames,
            audioFile: expectedRelPath,
            sampleRate,
            words,
            frameAmplitudes: amps,
          };
          sceneTrackUpdated = true;
          console.log(
            `  [adopted disk] ${scene.id} (${lang.toUpperCase()}) -> ${clipDurSec.toFixed(2)}s (0 API calls)`
          );
          continue;
        }

        sceneTrackUpdated = true;
        console.log(
          `  [synthesize] ${scene.id} (${lang.toUpperCase()}) via ${cfg.provider} (${voiceName})...`
        );

        let clip: SynthesizedSceneClip;
        if (cfg.provider === 'gemini') {
          apiCallsMade++;
          clip = await synthesizeGeminiScene(
            scene.id,
            text,
            lang,
            cfg,
            voiceName,
            tmpDir,
            getGeminiClient()
          );
        } else {
          clip = await synthesizeDraftScene(
            scene.id,
            text,
            lang,
            cfg,
            voiceName,
            tmpDir
          );
        }

        const clipDurSec = Number((clip.samples.length / clip.sampleRate).toFixed(3));
        const clipFrames = Math.max(1, Math.ceil(clipDurSec * cfg.fps));
        const amps = computeFrameAmplitudes(
          clip.samples,
          clip.sampleRate,
          cfg.fps,
          clipDurSec
        );

        await fs.writeFile(
          expectedAbsPath,
          encodeMonoPcmWav(clip.samples, clip.sampleRate)
        );

        existingSceneEntry[lang] = {
          hash: expectedHash,
          durationSec: clipDurSec,
          durationInFrames: clipFrames,
          audioFile: expectedRelPath,
          sampleRate: clip.sampleRate,
          words: clip.words,
          frameAmplitudes: amps,
        };

        // Checkpoint manifest immediately so partial runs never lose completed clips
        manifest.scenes[scene.id] = existingSceneEntry;
        manifest.updatedAt = new Date().toISOString();
        await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf-8');

        console.log(
          `    -> Saved ${expectedRelPath} (${clipDurSec.toFixed(2)}s, ${clipFrames} frames)`
        );
      }

      // Auto-sync scene duration = max(durationEN, durationES) + 0.4s padding
      const enDur = existingSceneEntry.en?.durationSec ?? scene.durationSeconds;
      const esDur = existingSceneEntry.es?.durationSec ?? scene.durationSeconds;
      const maxSpeechDur = Math.max(enDur, esDur);
      const paddedFrames = Math.max(
        1,
        Math.ceil((maxSpeechDur + SCENE_PADDING_SEC) * cfg.fps)
      );
      const paddedSec = Number((paddedFrames / cfg.fps).toFixed(2));

      if (sceneTrackUpdated || !manifest.scenes[scene.id]) {
        existingSceneEntry.durationSec = paddedSec;
        existingSceneEntry.durationInFrames = paddedFrames;
      }

      if (Math.abs(scene.durationSeconds - existingSceneEntry.durationSec) > 0.02) {
        scene.durationSeconds = existingSceneEntry.durationSec;
        storyboardModified = true;
      }

      manifest.scenes[scene.id] = existingSceneEntry;
    }
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }

  manifest.updatedAt = new Date().toISOString();
  await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf-8');

  if (storyboardModified) {
    await fs.writeFile(
      cfg.storyboardPath,
      `${JSON.stringify(storyboard, null, 2)}\n`,
      'utf-8'
    );
    console.log(
      `  -> Auto-synced scene durationSeconds in ${path.relative(
        process.cwd(),
        cfg.storyboardPath
      )}`
    );
  }

  // Rebuild unified .srt subtitles & timings bundle from per-scene manifest
  const timingsBundle: TimingsBundle = {
    fps: cfg.fps,
    en: [],
    es: [],
    frameAmplitudes: { en: [], es: [] },
  };

  let runningStartSec = 0;
  for (let idx = 0; idx < storyboard.scenes.length; idx++) {
    const scene = storyboard.scenes[idx];
    const mScene = manifest.scenes[scene.id];
    const sceneFrames = mScene.durationInFrames;
    const sceneDurSec = sceneFrames / cfg.fps;

    for (const lang of ['en', 'es'] as const) {
      const track = mScene[lang];
      const words: WordTimestamp[] = (track?.words ?? []).map((w) => ({
        word: w.word,
        startSec: Number((runningStartSec + w.startSec).toFixed(3)),
        endSec: Number((runningStartSec + w.endSec).toFixed(3)),
      }));

      timingsBundle[lang].push({
        index: idx + 1,
        sceneId: scene.id,
        startSec: Number(runningStartSec.toFixed(3)),
        endSec: Number((runningStartSec + sceneDurSec).toFixed(3)),
        text: scene.narration[lang],
        words,
      });

      const sceneAmps = track?.frameAmplitudes ?? [];
      const paddedAmps = new Array(sceneFrames).fill(0);
      for (let f = 0; f < Math.min(sceneFrames, sceneAmps.length); f++) {
        paddedAmps[f] = sceneAmps[f];
      }
      timingsBundle.frameAmplitudes![lang]!.push(...paddedAmps);
    }

    runningStartSec += sceneDurSec;
  }

  for (const lang of ['en', 'es'] as const) {
    const srtFile = path.join(subsDir, `${storyboard.id}-${lang}.srt`);
    await fs.writeFile(srtFile, cuesToSrt(timingsBundle[lang]), 'utf-8');
  }

  const timingsFile = path.join(subsDir, `${storyboard.id}-timings.json`);
  await fs.writeFile(timingsFile, `${JSON.stringify(timingsBundle, null, 2)}\n`, 'utf-8');

  console.log(
    `Done! Manifest: ${path.relative(process.cwd(), manifestPath)} | API calls: ${apiCallsMade}`
  );
}

main().catch((err) => {
  console.error('Audio generation failed:', err);
  process.exit(1);
});
