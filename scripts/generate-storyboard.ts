import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { GoogleGenAI, Type, type Schema } from '@google/genai';
import type { Storyboard } from '../src/types/storyboard';

const localizedTextSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    en: { type: Type.STRING },
    es: { type: Type.STRING },
  },
  required: ['en', 'es'],
};

const storyboardSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    id: {
      type: Type.STRING,
      description: 'URL-safe kebab-case slug for this video',
    },
    title: localizedTextSchema,
    fps: { type: Type.INTEGER, description: 'Always 30' },
    width: { type: Type.INTEGER, description: 'Always 1920' },
    height: { type: Type.INTEGER, description: 'Always 1080' },
    scenes: {
      type: Type.ARRAY,
      description: 'Array of 5 to 10 second scenes forming a cohesive educational explainer.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          type: {
            type: Type.STRING,
            enum: [
              'intro-concept',
              'token-split',
              'flow-pipeline',
              'comparison',
              'metric-breakdown',
            ],
          },
          durationSeconds: {
            type: Type.NUMBER,
            description: 'Duration in seconds (between 5 and 10). Shared identically by EN and ES tracks.',
          },
          narration: {
            type: Type.OBJECT,
            description:
              'Spoken voiceover scripts. Spanish and English MUST have closely matched syllable counts (~2.5-3.2 syllables/sec) so both tracks fit the exact same durationSeconds.',
            properties: {
              en: { type: Type.STRING },
              es: { type: Type.STRING },
            },
            required: ['en', 'es'],
          },
          sfxCues: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: {
                  type: Type.STRING,
                  enum: ['pop', 'whoosh', 'click', 'chime', 'type'],
                },
                offsetSeconds: { type: Type.NUMBER },
                volume: { type: Type.NUMBER },
              },
              required: ['name', 'offsetSeconds'],
            },
          },
          visuals: {
            type: Type.OBJECT,
            properties: {
              sectionTag: localizedTextSchema,
              headline: localizedTextSchema,
              subheadline: localizedTextSchema,
              visualMetaphor: {
                type: Type.STRING,
                description:
                  'Concise visual direction in minimalist Tradeoff Layer style (clean paper bg, diagrams, arrows, icon cards).',
              },
              character: {
                type: Type.OBJECT,
                properties: {
                  expression: {
                    type: Type.STRING,
                    enum: ['neutral', 'curious', 'excited'],
                  },
                  position: {
                    type: Type.STRING,
                    enum: ['left', 'right', 'bottom-left', 'bottom-right', 'hidden'],
                  },
                  speechBubble: localizedTextSchema,
                },
                required: ['expression', 'position'],
              },
              cards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: localizedTextSchema,
                    subtitle: localizedTextSchema,
                    badge: { type: Type.STRING },
                    icon: {
                      type: Type.STRING,
                      enum: [
                        'Cpu',
                        'Brain',
                        'Sparkles',
                        'Hash',
                        'Layers',
                        'MessageSquare',
                        'Terminal',
                        'Zap',
                        'Database',
                        'Coins',
                        'Smartphone',
                        'Binary',
                        'FileText',
                        'Gauge',
                        'Scale',
                      ],
                    },
                    accent: {
                      type: Type.STRING,
                      enum: ['blue', 'amber', 'emerald', 'rose', 'slate'],
                    },
                  },
                  required: ['id', 'title', 'icon'],
                },
              },
              tokens: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    text: { type: Type.STRING },
                    tokenId: { type: Type.INTEGER },
                    accent: {
                      type: Type.STRING,
                      enum: ['blue', 'amber', 'emerald', 'rose', 'slate'],
                    },
                  },
                  required: ['text', 'tokenId'],
                },
              },
              sourcePrompt: localizedTextSchema,
              metrics: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: localizedTextSchema,
                    value: { type: Type.NUMBER },
                    prefix: { type: Type.STRING },
                    suffix: { type: Type.STRING },
                    maxValue: { type: Type.NUMBER },
                    accent: {
                      type: Type.STRING,
                      enum: ['blue', 'amber', 'emerald', 'rose', 'slate'],
                    },
                    decimals: { type: Type.INTEGER },
                  },
                  required: ['label', 'value'],
                },
              },
            },
            required: ['headline', 'visualMetaphor'],
          },
        },
        required: ['id', 'type', 'durationSeconds', 'narration', 'sfxCues', 'visuals'],
      },
    },
  },
  required: ['id', 'title', 'fps', 'width', 'height', 'scenes'],
};

async function main() {
  const topic = process.argv.slice(2).join(' ').trim();
  if (!topic) {
    console.error('Usage: npm run generate:storyboard -- "Your tech topic here"');
    process.exit(1);
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    console.error('Error: Set GEMINI_API_KEY in your .env file before running generate-storyboard.');
    process.exit(1);
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

  const systemInstruction = `You are a technical video director creating minimalist 2D educational tech explainers in the style of "Tradeoff Layer".
Rules:
1. Produce 3 to 6 scenes, each 5 to 10 seconds long.
2. Both English (en) and Spanish (es) narration MUST share the exact same visual timeline and durationSeconds. Match syllable counts closely (within ~10%) and target ~13-16 spoken words per 5 seconds.
3. Keep headlines short (3-6 words) and punchy for 1920x1080 readability.
4. Pick varied scene types across the storyboard ('intro-concept', 'token-split', 'flow-pipeline', 'comparison', 'metric-breakdown').
5. Populate cards, metrics, or tokens appropriate to each scene type, plus subtle SFX cues ('whoosh' at scene entry, 'pop'/'click' on reveals, 'chime' on key takeaways).
6. Always output fps: 30, width: 1920, height: 1080.`;

  console.log(`Generating storyboard for topic: "${topic}" using ${model}...`);

  const response = await ai.models.generateContent({
    model,
    contents: `Create a crisp, engaging educational tech video storyboard explaining: ${topic}`,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: storyboardSchema,
      temperature: 0.4,
    },
  });

  const rawText = response.text;
  if (!rawText) {
    throw new Error('Gemini returned an empty response.');
  }

  const storyboard = JSON.parse(rawText) as Storyboard;
  storyboard.fps = 30;
  storyboard.width = 1920;
  storyboard.height = 1080;
  storyboard.audioTracks = {
    en: `audio/${storyboard.id}-en.wav`,
    es: `audio/${storyboard.id}-es.wav`,
  };
  storyboard.subtitles = {
    en: `subtitles/${storyboard.id}-en.srt`,
    es: `subtitles/${storyboard.id}-es.srt`,
  };

  const outDir = path.resolve(process.cwd(), 'src/storyboards');
  await fs.mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, `${storyboard.id}.storyboard.json`);
  await fs.writeFile(outPath, `${JSON.stringify(storyboard, null, 2)}\n`, 'utf-8');

  const totalSec = storyboard.scenes.reduce((acc, s) => acc + s.durationSeconds, 0);
  console.log(
    `Saved storyboard (${storyboard.scenes.length} scenes, ${totalSec}s total) to ${outPath}`
  );
}

main().catch((err) => {
  console.error('Storyboard generation failed:', err);
  process.exit(1);
});
