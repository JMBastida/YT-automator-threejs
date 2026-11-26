import 'dotenv/config';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import type { Language, Storyboard } from '../src/types/storyboard';

const execFileAsync = promisify(execFile);

/**
 * Post-processes a rendered voiceover track with ffmpeg:
 * 1. Normalizes voiceover loudness to YouTube standard (-16 LUFS, -1.5 dBTP).
 * 2. Mixes any matching SFX files from /public/sfx/<cue.name>.wav at exact storyboard offsets.
 */
async function main() {
  const storyboardPath =
    process.argv[2] ||
    path.resolve(process.cwd(), 'src/storyboards/ai-token-poc.storyboard.json');
  const lang = ((process.argv[3] as Language) || 'en') as Language;

  const raw = await fs.readFile(storyboardPath, 'utf-8');
  const storyboard = JSON.parse(raw) as Storyboard;

  const inputAudio = path.resolve(
    process.cwd(),
    'public',
    storyboard.audioTracks?.[lang] || `audio/${storyboard.id}-${lang}.wav`
  );
  const outDir = path.resolve(process.cwd(), 'out/audio');
  await fs.mkdir(outDir, { recursive: true });
  const outputAudio = path.join(outDir, `${storyboard.id}-${lang}-master.wav`);

  const sfxDir = path.resolve(process.cwd(), 'public/sfx');
  const sfxInputs: Array<{ file: string; delayMs: number; volume: number }> = [];

  let sceneStartSec = 0;
  for (const scene of storyboard.scenes) {
    for (const cue of scene.sfxCues) {
      const candidate = path.join(sfxDir, `${cue.name}.wav`);
      try {
        await fs.access(candidate);
        sfxInputs.push({
          file: candidate,
          delayMs: Math.round((sceneStartSec + cue.offsetSeconds) * 1000),
          volume: cue.volume ?? 0.35,
        });
      } catch {
        // SFX asset optional; skip if not present yet
      }
    }
    sceneStartSec += scene.durationSeconds;
  }

  const ffmpegArgs: string[] = ['-y', '-i', inputAudio];
  for (const sfx of sfxInputs) {
    ffmpegArgs.push('-i', sfx.file);
  }

  if (sfxInputs.length === 0) {
    ffmpegArgs.push(
      '-af',
      'loudnorm=I=-16:TP=-1.5:LRA=11',
      '-ar',
      '48000',
      outputAudio
    );
  } else {
    const filters: string[] = ['[0:a]loudnorm=I=-16:TP=-1.5:LRA=11[vo]'];
    const mixLabels: string[] = ['[vo]'];

    sfxInputs.forEach((sfx, idx) => {
      const streamIdx = idx + 1;
      const label = `[s${idx}]`;
      filters.push(
        `[${streamIdx}:a]adelay=${sfx.delayMs}|${sfx.delayMs},volume=${sfx.volume}${label}`
      );
      mixLabels.push(label);
    });

    filters.push(
      `${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=first:dropout_transition=0,alimiter=limit=0.95[out]`
    );

    ffmpegArgs.push(
      '-filter_complex',
      filters.join(';'),
      '-map',
      '[out]',
      '-ar',
      '48000',
      outputAudio
    );
  }

  console.log(`Running ffmpeg post-production (${sfxInputs.length} SFX cues)...`);
  await execFileAsync('ffmpeg', ffmpegArgs);
  console.log(`Mastered audio written to ${outputAudio}`);
}

main().catch((err) => {
  console.error(
    'Post-processing failed. Ensure ffmpeg is installed (e.g. `brew install ffmpeg`).',
    err
  );
  process.exit(1);
});
