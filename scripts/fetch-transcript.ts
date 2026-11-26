import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

type VisualMode = 'auto' | 'chapters' | 'scene' | 'interval';

interface CliOptions {
  url: string;
  lang: string;
  slug?: string;
  visuals: boolean;
  visualMode: VisualMode;
  maxFrames: number;
  sceneThreshold: number;
}

interface YtDlpChapter {
  start_time: number;
  end_time?: number;
  title: string;
}

interface YtDlpMetadata {
  id?: string;
  title?: string;
  channel?: string;
  uploader?: string;
  duration?: number;
  duration_string?: string;
  upload_date?: string;
  webpage_url?: string;
  description?: string;
  chapters?: YtDlpChapter[];
  requested_subtitles?: Record<string, { ext?: string; name?: string }>;
}

export interface TimedCue {
  startSec: number;
  endSec: number;
  text: string;
}

export interface VisualBeat {
  index: number;
  timestampSec: number;
  timestampLabel: string;
  chapterTitle?: string;
  imageFile: string;
  transcriptSnippet: string;
}

function parseCliArgs(argv: string[]): CliOptions {
  let url = '';
  let lang = 'es,en';
  let slug: string | undefined;
  let visuals = false;
  let visualMode: VisualMode = 'auto';
  let maxFrames = 16;
  let sceneThreshold = 0.32;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === '--url' && next) {
      url = next;
      i++;
    } else if (arg === '--lang' && next) {
      lang = next;
      i++;
    } else if (arg === '--slug' && next) {
      slug = next;
      i++;
    } else if (arg === '--visuals' || arg === '--frames') {
      visuals = true;
    } else if (arg === '--mode' && next) {
      if (['auto', 'chapters', 'scene', 'interval'].includes(next)) {
        visualMode = next as VisualMode;
      }
      i++;
    } else if (arg === '--max-frames' && next) {
      const parsed = Number(next);
      if (Number.isFinite(parsed) && parsed >= 1) {
        maxFrames = Math.min(48, Math.round(parsed));
      }
      i++;
    } else if (arg === '--scene-threshold' && next) {
      const parsed = Number(next);
      if (Number.isFinite(parsed) && parsed > 0.05 && parsed < 0.95) {
        sceneThreshold = parsed;
      }
      i++;
    } else if (!arg.startsWith('--') && !url) {
      url = arg;
    }
  }

  if (!url) {
    console.error(
      'Usage: npm run fetch-transcript -- --url "<youtube_url>" [--lang es,en] [--slug custom-name] [--visuals] [--mode auto|chapters|scene|interval] [--max-frames 16]'
    );
    process.exit(1);
  }

  return { url, lang, slug, visuals, visualMode, maxFrames, sceneThreshold };
}

function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function parseVttTimestamp(raw: string): number {
  const clean = raw.trim().replace(',', '.');
  const parts = clean.split(':').map(Number);
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return 0;
}

function formatDuration(seconds?: number, fallback?: string): string {
  if (fallback) return fallback;
  if (typeof seconds !== 'number' || Number.isNaN(seconds)) return 'unknown';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  return hrs > 0
    ? `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
    : `${mins}:${String(secs).padStart(2, '0')}`;
}

function formatStampFile(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}m${String(secs).padStart(2, '0')}s`;
}

/**
 * Parses WebVTT cues with start/end timestamps so visual beats can be aligned
 * to the exact spoken transcript snippet at any second.
 */
export function parseVttTimedCues(vttRaw: string): TimedCue[] {
  const normalized = vttRaw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const blocks = normalized.split(/\n{2,}/);
  const cues: TimedCue[] = [];

  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;

    const tsLineIdx = lines.findIndex((l) =>
      /\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3}\s*-->\s*\d{1,2}:\d{2}/.test(l)
    );
    if (tsLineIdx === -1) continue;

    const tsMatch = lines[tsLineIdx].match(
      /(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3})\s*-->\s*(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3})/
    );
    if (!tsMatch) continue;

    const startSec = parseVttTimestamp(tsMatch[1]);
    const endSec = parseVttTimestamp(tsMatch[2]);
    const text = decodeHtmlEntities(
      lines
        .slice(tsLineIdx + 1)
        .join(' ')
        .replace(/<\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3}>/g, ' ')
        .replace(/<\/?[^>]+>/g, ' ')
    )
      .replace(/\s+/g, ' ')
      .trim();

    if (!text) continue;

    const prev = cues[cues.length - 1];
    if (prev && prev.text === text) continue;
    if (prev && text.startsWith(prev.text) && text.length > prev.text.length) {
      prev.text = text;
      prev.endSec = Math.max(prev.endSec, endSec);
      continue;
    }

    cues.push({ startSec, endSec, text });
  }

  return cues;
}

/**
 * Cleans a WebVTT (.vtt) file into readable paragraph prose.
 */
export function cleanVttToParagraphs(vttRaw: string): string {
  const normalized = vttRaw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rawLines = normalized.split('\n');

  const cleanedLines: string[] = [];
  let inHeaderOrNote = false;

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();

    if (!trimmed) {
      inHeaderOrNote = false;
      continue;
    }
    if (/^WEBVTT/i.test(trimmed) || /^(Kind|Language|STYLE|NOTE)\b/i.test(trimmed)) {
      inHeaderOrNote = /^(STYLE|NOTE)\b/i.test(trimmed);
      continue;
    }
    if (inHeaderOrNote) continue;

    if (/^\d+$/.test(trimmed)) continue;
    if (/\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3}\s*-->\s*\d{1,2}:\d{2}/.test(trimmed)) {
      continue;
    }

    const withoutTags = decodeHtmlEntities(
      trimmed
        .replace(/<\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3}>/g, ' ')
        .replace(/<\/?[^>]+>/g, ' ')
    )
      .replace(/\s+/g, ' ')
      .trim();

    if (!withoutTags) continue;

    const prev = cleanedLines[cleanedLines.length - 1];
    if (prev) {
      if (withoutTags === prev) continue;
      if (withoutTags.startsWith(prev) && withoutTags.length > prev.length) {
        cleanedLines[cleanedLines.length - 1] = withoutTags;
        continue;
      }
      if (prev.endsWith(withoutTags)) continue;
    }

    cleanedLines.push(withoutTags);
  }

  const tokens: string[] = [];
  for (const line of cleanedLines) {
    const words = line.split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;

    const maxOverlap = Math.min(6, tokens.length, words.length);
    let overlap = 0;
    for (let k = maxOverlap; k >= 1; k--) {
      const tail = tokens.slice(tokens.length - k).join(' ').toLowerCase();
      const head = words.slice(0, k).join(' ').toLowerCase();
      if (tail === head) {
        overlap = k;
        break;
      }
    }
    tokens.push(...words.slice(overlap));
  }

  const fullText = tokens.join(' ').replace(/\s+([.,!?;:])/g, '$1').trim();
  if (!fullText) return '';

  const sentences = fullText.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) ?? [fullText];
  const paragraphs: string[] = [];
  const sentencesPerPara = 5;
  for (let i = 0; i < sentences.length; i += sentencesPerPara) {
    const para = sentences
      .slice(i, i + sentencesPerPara)
      .map((s) => s.trim())
      .join(' ')
      .trim();
    if (para) paragraphs.push(para);
  }

  return paragraphs.join('\n\n');
}

function getTranscriptSnippetAt(cues: TimedCue[], targetSec: number, windowSec = 9): string {
  const nearby = cues.filter(
    (c) => c.endSec >= targetSec - windowSec * 0.5 && c.startSec <= targetSec + windowSec
  );
  if (nearby.length === 0) return '';

  const tokens: string[] = [];
  for (const cue of nearby) {
    const words = cue.text.split(/\s+/).filter(Boolean);
    const maxOverlap = Math.min(6, tokens.length, words.length);
    let overlap = 0;
    for (let k = maxOverlap; k >= 1; k--) {
      if (
        tokens.slice(tokens.length - k).join(' ').toLowerCase() ===
        words.slice(0, k).join(' ').toLowerCase()
      ) {
        overlap = k;
        break;
      }
    }
    tokens.push(...words.slice(overlap));
  }
  const merged = tokens.join(' ').replace(/\s+([.,!?;:])/g, '$1').trim();
  return merged.length > 260 ? `${merged.slice(0, 257)}...` : merged;
}

async function detectAvailableAssets(
  transcript: string,
  title: string
): Promise<{ logos: string[]; characters: string[] }> {
  const corpus = `${title}\n${transcript}`.toLowerCase();

  const scanDir = async (relDir: string): Promise<string[]> => {
    try {
      const absDir = path.resolve(process.cwd(), relDir);
      const entries = await fs.readdir(absDir);
      const matches: string[] = [];
      for (const file of entries) {
        if (!file.endsWith('.json')) continue;
        const id = file.replace(/\.json$/, '');
        const raw = await fs.readFile(path.join(absDir, file), 'utf-8');
        const parsed = JSON.parse(raw) as { id?: string; displayName?: string };
        const terms = [id, id.replace(/-/g, ' '), parsed.displayName ?? '']
          .map((s) => s.toLowerCase().trim())
          .filter((s) => s.length >= 3);
        if (terms.some((term) => corpus.includes(term))) {
          matches.push(parsed.id ?? id);
        }
      }
      return matches.sort();
    } catch {
      return [];
    }
  };

  const [logos, characters] = await Promise.all([
    scanDir('src/logos'),
    scanDir('src/characters'),
  ]);
  return { logos, characters };
}

async function detectSceneChangeTimestamps(
  videoPath: string,
  threshold: number,
  maxFrames: number
): Promise<number[]> {
  try {
    const { stderr } = await execFileAsync(
      'ffmpeg',
      [
        '-hide_banner',
        '-i',
        videoPath,
        '-vf',
        `select='gt(scene,${threshold})',showinfo`,
        '-f',
        'null',
        '-',
      ],
      { maxBuffer: 25 * 1024 * 1024 }
    );

    const times: number[] = [2];
    const re = /pts_time:([0-9.]+)/g;
    let match: RegExpExecArray | null;
    while ((match = re.exec(stderr)) !== null) {
      const t = Number(match[1]);
      if (Number.isFinite(t) && t >= 2) {
        const prev = times[times.length - 1];
        if (t - prev >= 4.0) {
          times.push(t);
        }
      }
    }

    if (times.length <= maxFrames) return times;
    const sampled: number[] = [];
    for (let i = 0; i < maxFrames; i++) {
      const idx = Math.round((i * (times.length - 1)) / Math.max(1, maxFrames - 1));
      sampled.push(times[idx]);
    }
    return sampled;
  } catch {
    return [];
  }
}

async function extractVisualBeats(params: {
  url: string;
  tmpDir: string;
  beatsDir: string;
  durationSec: number;
  chapters: YtDlpChapter[];
  cues: TimedCue[];
  mode: VisualMode;
  maxFrames: number;
  sceneThreshold: number;
}): Promise<{ beats: VisualBeat[]; contactSheetFile?: string }> {
  const {
    url,
    tmpDir,
    beatsDir,
    durationSec,
    chapters,
    cues,
    mode,
    maxFrames,
    sceneThreshold,
  } = params;

  console.log(`Downloading lightweight video (<=480p) for visual beat extraction...`);
  const videoOut = path.join(tmpDir, 'ref-video.%(ext)s');
  await execFileAsync(
    'yt-dlp',
    [
      '-f',
      'bv*[height<=480][ext=mp4]/b[height<=480]/worst',
      '--no-warnings',
      '-o',
      videoOut,
      url,
    ],
    { maxBuffer: 25 * 1024 * 1024 }
  );

  const tmpFiles = await fs.readdir(tmpDir);
  const videoFile = tmpFiles.find((f) => f.startsWith('ref-video.'));
  if (!videoFile) {
    throw new Error('Failed to locate downloaded reference video for frame extraction.');
  }
  const videoPath = path.join(tmpDir, videoFile);

  let effectiveDuration = durationSec;
  if (!effectiveDuration || effectiveDuration <= 0) {
    try {
      const { stdout } = await execFileAsync('ffprobe', [
        '-v',
        'error',
        '-show_entries',
        'format=duration',
        '-of',
        'default=noprint_wrappers=1:nokey=1',
        videoPath,
      ]);
      effectiveDuration = Math.max(1, Number(stdout.trim()) || 60);
    } catch {
      effectiveDuration = 60;
    }
  }

  let targetTimestamps: Array<{ sec: number; chapterTitle?: string }> = [];

  const useChapters =
    mode === 'chapters' || (mode === 'auto' && chapters.length >= 3);

  if (useChapters && chapters.length > 0) {
    console.log(`Selecting visual beats from ${chapters.length} YouTube chapters...`);
    const selected = chapters.slice(0, maxFrames);
    targetTimestamps = selected.map((ch) => {
      const end = ch.end_time ?? effectiveDuration;
      const offset = Math.min(4, Math.max(1, (end - ch.start_time) * 0.2));
      return {
        sec: Math.min(effectiveDuration - 0.5, ch.start_time + offset),
        chapterTitle: ch.title,
      };
    });
  } else if (mode === 'scene' || mode === 'auto') {
    console.log(`Detecting visual scene changes (threshold: ${sceneThreshold})...`);
    const detected = await detectSceneChangeTimestamps(
      videoPath,
      sceneThreshold,
      maxFrames
    );
    if (detected.length >= 3) {
      targetTimestamps = detected.map((sec) => ({ sec }));
    }
  }

  if (targetTimestamps.length === 0) {
    const count = Math.min(maxFrames, Math.max(4, Math.round(effectiveDuration / 15)));
    console.log(`Sampling ${count} uniform visual beats across ${formatDuration(effectiveDuration)}...`);
    for (let i = 0; i < count; i++) {
      const frac = (i + 0.5) / count;
      targetTimestamps.push({ sec: Math.max(1, Math.min(effectiveDuration - 0.5, frac * effectiveDuration)) });
    }
  }

  await fs.mkdir(beatsDir, { recursive: true });
  const beats: VisualBeat[] = [];
  const extractedPaths: string[] = [];

  for (let i = 0; i < targetTimestamps.length; i++) {
    const { sec, chapterTitle } = targetTimestamps[i];
    const idxStr = String(i + 1).padStart(2, '0');
    const stampFile = formatStampFile(sec);
    const filename = `beat-${idxStr}_${stampFile}.jpg`;
    const absImgPath = path.join(beatsDir, filename);

    await execFileAsync('ffmpeg', [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-ss',
      sec.toFixed(2),
      '-i',
      videoPath,
      '-frames:v',
      '1',
      '-vf',
      'scale=960:-2',
      '-q:v',
      '3',
      absImgPath,
    ]);

    extractedPaths.push(absImgPath);
    beats.push({
      index: i + 1,
      timestampSec: Number(sec.toFixed(1)),
      timestampLabel: formatDuration(sec),
      chapterTitle,
      imageFile: filename,
      transcriptSnippet: getTranscriptSnippetAt(cues, sec),
    });
  }

  // Build a single scannable 4-column contact sheet (`contact-sheet.jpg`)
  let contactSheetFile: string | undefined;
  if (extractedPaths.length > 0) {
    const cols = Math.min(4, extractedPaths.length);
    const rows = Math.ceil(extractedPaths.length / cols);
    const listFile = path.join(tmpDir, 'frames.txt');
    await fs.writeFile(
      listFile,
      extractedPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'),
      'utf-8'
    );
    const sheetPath = path.join(beatsDir, 'contact-sheet.jpg');
    try {
      await execFileAsync('ffmpeg', [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        listFile,
        '-vf',
        `scale=480:270:force_original_aspect_ratio=decrease,pad=480:270:(ow-iw)/2:(oh-ih)/2:color=#0f1117,tile=${cols}x${rows}:padding=8:margin=8:color=#0f1117`,
        '-frames:v',
        '1',
        '-q:v',
        '3',
        sheetPath,
      ]);
      contactSheetFile = 'contact-sheet.jpg';
    } catch {
      // Non-fatal if contact sheet tiling fails
    }
  }

  return { beats, contactSheetFile };
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'yt-tech-transcript-'));

  try {
    console.log(
      `Fetching subtitles & metadata for ${opts.url} (langs: ${opts.lang}${
        opts.visuals ? `, visuals: ${opts.visualMode}` : ''
      })...`
    );

    const outputTemplate = path.join(tmpDir, '%(id)s.%(ext)s');
    const { stdout } = await execFileAsync(
      'yt-dlp',
      [
        '--write-auto-sub',
        '--write-sub',
        '--sub-lang',
        opts.lang,
        '--sub-format',
        'vtt',
        '--skip-download',
        '--print-json',
        '--no-warnings',
        '-o',
        outputTemplate,
        opts.url,
      ],
      { maxBuffer: 25 * 1024 * 1024 }
    );

    const jsonLine = stdout
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.startsWith('{'))
      .pop();

    const meta: YtDlpMetadata = jsonLine ? (JSON.parse(jsonLine) as YtDlpMetadata) : {};
    const files = await fs.readdir(tmpDir);
    const vttFiles = files.filter((f) => f.endsWith('.vtt'));

    if (vttFiles.length === 0) {
      throw new Error(
        `No .vtt subtitles found for languages "${opts.lang}". Try passing "--lang en" or check if subtitles are disabled on this video.`
      );
    }

    const preferredLangs = opts.lang
      .split(',')
      .map((l) => l.trim().toLowerCase())
      .filter(Boolean);

    let chosenVtt = vttFiles[0];
    let chosenLang = 'unknown';
    for (const pref of preferredLangs) {
      const match = vttFiles.find(
        (f) => f.toLowerCase().includes(`.${pref}.`) || f.toLowerCase().endsWith(`.${pref}.vtt`)
      );
      if (match) {
        chosenVtt = match;
        chosenLang = pref;
        break;
      }
    }
    if (chosenLang === 'unknown') {
      const langMatch = chosenVtt.match(/\.([a-zA-Z0-9-]+)\.vtt$/);
      if (langMatch) chosenLang = langMatch[1];
    }

    const vttRaw = await fs.readFile(path.join(tmpDir, chosenVtt), 'utf-8');
    const cleanTranscript = cleanVttToParagraphs(vttRaw);
    const timedCues = parseVttTimedCues(vttRaw);
    if (!cleanTranscript) {
      throw new Error(`Parsed transcript from ${chosenVtt} was empty.`);
    }

    const title = meta.title || 'youtube-video';
    const channel = meta.channel || meta.uploader || 'Unknown Channel';
    const duration = formatDuration(meta.duration, meta.duration_string);
    const videoId = meta.id || 'video';
    const slug = opts.slug ? slugify(opts.slug) : `${slugify(title)}-${videoId}`;
    const chapters = Array.isArray(meta.chapters) ? meta.chapters : [];

    const researchDir = path.resolve(process.cwd(), 'research');
    await fs.mkdir(researchDir, { recursive: true });
    const outPath = path.join(researchDir, `${slug}.txt`);

    const detected = await detectAvailableAssets(cleanTranscript, title);

    let visualBeats: VisualBeat[] = [];
    let contactSheetFile: string | undefined;
    const beatsDirName = `${slug}-beats`;
    const beatsDir = path.join(researchDir, beatsDirName);

    if (opts.visuals) {
      const extracted = await extractVisualBeats({
        url: opts.url,
        tmpDir,
        beatsDir,
        durationSec: meta.duration ?? 0,
        chapters,
        cues: timedCues,
        mode: opts.visualMode,
        maxFrames: opts.maxFrames,
        sceneThreshold: opts.sceneThreshold,
      });
      visualBeats = extracted.beats;
      contactSheetFile = extracted.contactSheetFile;

      await fs.writeFile(
        path.join(beatsDir, 'beats.json'),
        `${JSON.stringify(
          {
            slug,
            title,
            url: meta.webpage_url || opts.url,
            contactSheet: contactSheetFile ? `${beatsDirName}/${contactSheetFile}` : undefined,
            detectedLogos: detected.logos,
            detectedCharacters: detected.characters,
            beats: visualBeats,
          },
          null,
          2
        )}\n`,
        'utf-8'
      );
    }

    const sections: string[] = [
      `# ${title}`,
      `Channel: ${channel}`,
      `URL: ${meta.webpage_url || opts.url}`,
      `Duration: ${duration}`,
      `Upload Date: ${meta.upload_date || 'unknown'}`,
      `Subtitle Language: ${chosenLang} (source: ${chosenVtt})`,
      `Matched Voxel Logos (src/logos/): ${detected.logos.length > 0 ? detected.logos.join(', ') : '(none)'}`,
      `Matched Voxel Characters (src/characters/): ${detected.characters.length > 0 ? detected.characters.join(', ') : '(none)'}`,
    ];

    if (chapters.length > 0) {
      sections.push(
        '',
        '## Chapters',
        ...chapters.map((ch) => `- [${formatDuration(ch.start_time)}] ${ch.title}`)
      );
    }

    if (visualBeats.length > 0) {
      sections.push(
        '',
        '## Visual Beats',
        ...(contactSheetFile
          ? [`Contact Sheet: research/${beatsDirName}/${contactSheetFile}`]
          : []),
        ...visualBeats.map((b) => {
          const heading = b.chapterTitle
            ? `[${b.timestampLabel}] ${b.chapterTitle}`
            : `[${b.timestampLabel}] Beat ${String(b.index).padStart(2, '0')}`;
          return `- **${heading}** -> \`research/${beatsDirName}/${b.imageFile}\`${
            b.transcriptSnippet ? `\n  > ${b.transcriptSnippet}` : ''
          }`;
        })
      );
    }

    sections.push(
      '',
      '## Description',
      (meta.description || '(No description)').trim(),
      '',
      '## Clean Transcript',
      cleanTranscript,
      ''
    );

    await fs.writeFile(outPath, sections.join('\n'), 'utf-8');

    const wordCount = cleanTranscript.split(/\s+/).filter(Boolean).length;
    console.log('');
    console.log(`Title:      ${title}`);
    console.log(`Channel:    ${channel}`);
    console.log(`Duration:   ${duration}`);
    console.log(`Language:   ${chosenLang}`);
    console.log(`Words:      ${wordCount}`);
    if (detected.logos.length > 0) {
      console.log(`Logos:      ${detected.logos.join(', ')}`);
    }
    if (detected.characters.length > 0) {
      console.log(`Characters: ${detected.characters.join(', ')}`);
    }
    console.log(`Saved to:   ${path.relative(process.cwd(), outPath)}`);
    if (visualBeats.length > 0) {
      console.log(
        `Visuals:    ${visualBeats.length} beats in research/${beatsDirName}/${
          contactSheetFile ? ` (+ ${contactSheetFile})` : ''
        }`
      );
    }
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isDirectRun) {
  main().catch((err) => {
    console.error('Transcript extraction failed:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
