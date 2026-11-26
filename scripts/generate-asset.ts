import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';

function parseArgs(argv: string[]) {
  const args: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        args[key] = next;
        i++;
      } else {
        args[key] = 'true';
      }
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const prompt = args.prompt;
  const name = args.name || `asset-${Date.now()}`;
  const aspectRatio = (args.aspect || '16:9') as '16:9' | '1:1' | '4:3' | '3:4' | '9:16';

  if (!prompt) {
    console.error(
      'Usage: npm run generate:asset -- --name "chip-diagram" --prompt "Minimalist silicon wafer diagram" [--aspect 16:9]'
    );
    process.exit(1);
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    console.error('Error: Set GEMINI_API_KEY in your .env file before running generate-asset.');
    process.exit(1);
  }

  const stylePrefix =
    'Minimalist 2D editorial tech illustration on a clean warm alabaster paper background (#FAF9F5), crisp charcoal ink linework (#18181B), subtle electric blue (#2563EB) and warm amber (#D97706) flat accents, clean geometric vector aesthetic, zero text, zero watermark: ';

  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.IMAGEN_MODEL || 'imagen-3.0-generate-002';

  console.log(`Generating custom asset "${name}" with ${model}...`);

  const response = await ai.models.generateImages({
    model,
    prompt: `${stylePrefix}${prompt}`,
    config: {
      numberOfImages: 1,
      aspectRatio,
      outputMimeType: 'image/png',
    },
  });

  const generated = response.generatedImages?.[0];
  const base64 = generated?.image?.imageBytes;
  if (!base64) {
    throw new Error('Imagen did not return image bytes.');
  }

  const safeName = name.replace(/[^a-zA-Z0-9-_]/g, '-').toLowerCase();
  const outDir = path.resolve(process.cwd(), 'public/assets');
  await fs.mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, `${safeName}.png`);
  await fs.writeFile(outPath, Buffer.from(base64, 'base64'));

  console.log(`Saved asset to ${outPath}`);
  console.log(`Reference in storyboard visuals.customAssetPath as: "assets/${safeName}.png"`);
}

main().catch((err) => {
  console.error('Asset generation failed:', err);
  process.exit(1);
});
