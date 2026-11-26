import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { Language, Storyboard } from '../src/types/storyboard';

interface RenderShortsOptions {
  storyboardId?: string;
  shortId?: string;
  lang: 'en' | 'es' | 'both';
  outDir: string;
}

function parseArgs(argv: string[]): RenderShortsOptions {
  let storyboardId: string | undefined;
  let shortId: string | undefined;
  let lang: 'en' | 'es' | 'both' = 'both';
  let outDir = path.resolve(process.cwd(), 'out/shorts');

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === '--storyboard' && next) {
      storyboardId = next;
      i++;
    } else if (arg === '--short' && next) {
      shortId = next;
      i++;
    } else if (arg === '--lang' && next) {
      if (next === 'en' || next === 'es' || next === 'both') {
        lang = next;
      }
      i++;
    } else if (arg === '--out' && next) {
      outDir = path.resolve(process.cwd(), next);
      i++;
    } else if (!arg.startsWith('--') && !storyboardId) {
      storyboardId = arg;
    }
  }

  return { storyboardId, shortId, lang, outDir };
}

function runRemotionRender(compositionId: string, outPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const args = ['remotion', 'render', 'src/index.ts', compositionId, outPath];
    const child = spawn('npx', args, { stdio: 'inherit' });
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`remotion render failed for ${compositionId} (exit ${code})`));
    });
    child.on('error', reject);
  });
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const storyboardsDir = path.resolve(process.cwd(), 'src/storyboards');
  const entries = await fs.readdir(storyboardsDir);
  const jsonFiles = entries.filter((f) => f.endsWith('.json')).sort();

  const targets: Array<{ compositionId: string; outPath: string }> = [];
  const langs: Language[] = opts.lang === 'both' ? ['en', 'es'] : [opts.lang];

  for (const file of jsonFiles) {
    const raw = await fs.readFile(path.join(storyboardsDir, file), 'utf-8');
    const sb = JSON.parse(raw) as Storyboard;
    if (opts.storyboardId && sb.id !== opts.storyboardId && sb.compositionPrefix !== opts.storyboardId) {
      continue;
    }
    if (!sb.shorts || sb.shorts.length === 0) continue;

    const compPrefix = sb.compositionPrefix ?? sb.id;
    for (const shortSpec of sb.shorts) {
      if (opts.shortId && shortSpec.id !== opts.shortId) continue;
      for (const l of langs) {
        const compositionId = `${compPrefix}-${shortSpec.id}-${l.toUpperCase()}`;
        const outPath = path.join(opts.outDir, `${sb.id}-${shortSpec.id}-${l}.mp4`);
        targets.push({ compositionId, outPath });
      }
    }
  }

  if (targets.length === 0) {
    console.log('No matching shorts found to render.');
    return;
  }

  await fs.mkdir(opts.outDir, { recursive: true });
  console.log(`Rendering ${targets.length} vertical 9:16 Short(s) into ${path.relative(process.cwd(), opts.outDir)}/...`);

  for (const t of targets) {
    console.log(`\n-> Rendering ${t.compositionId} -> ${path.relative(process.cwd(), t.outPath)}`);
    await runRemotionRender(t.compositionId, t.outPath);
  }

  console.log('\nAll Shorts rendered successfully!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
