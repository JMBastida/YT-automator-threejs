import React from 'react';
import { AbsoluteFill, Series, useVideoConfig } from 'remotion';
import { computeContinuousWorldMeta } from '../components';
import { DynamicScene } from '../scenes/DynamicScene';
import type {
  Language,
  StoryboardScene,
  WordTimestamp,
} from '../types/storyboard';

export interface ContinuousWorldDemoProps {
  isVertical?: boolean;
  language?: Language;
}

const DEMO_SCENES: Array<{
  scene: StoryboardScene;
  durationInFrames: number;
  wordsEn: WordTimestamp[];
}> = [
  {
    durationInFrames: 115, // 0.00s -> 3.83s (Zone 1 drop + curved S-pipe transit)
    scene: {
      id: 'cw-demo-s1-ingest-pipe',
      type: 'full_canvas_metaphor',
      engine: 'continuous_world',
      durationSeconds: 115 / 30,
      narration: {
        en: 'Raw data enters the intake chute and accelerates through high-speed optical tubes.',
        es: 'Los datos entran al conducto y aceleran por tubos ópticos de alta velocidad.',
      },
      sfxCues: [],
      visuals: {
        sectionTag: {
          en: '01 · INPUT & TRANSIT',
          es: '01 · ENTRADA Y TUBO',
        },
        headline: {
          en: 'Input Chute & Pipe Transit',
          es: 'Entrada y Tránsito Óptico',
        },
        visualMetaphor:
          'Zone 1 actor drops glowing data crate into curved translucent S-bend pipe tracked by followPath camera.',
        bigStat: {
          value: 'INGEST',
          label: { en: 'Zone 01', es: 'Zona 01' },
          accent: 'emerald',
        },
        continuousWorld: {
          worldId: 'demo-cutaway-factory',
          kind: 'cutaway-pipeline-building',
        },
      },
    },
    wordsEn: [
      { word: 'Raw', startSec: 0.12, endSec: 0.42 },
      { word: 'data', startSec: 0.42, endSec: 0.76 },
      { word: 'enters', startSec: 0.76, endSec: 1.15 },
      { word: 'the', startSec: 1.15, endSec: 1.32 },
      { word: 'chute', startSec: 1.32, endSec: 1.72 },
      { word: 'and', startSec: 1.78, endSec: 1.98 },
      { word: 'accelerates', startSec: 1.98, endSec: 2.68 },
      { word: 'through', startSec: 2.68, endSec: 3.05 },
      { word: 'optical', startSec: 3.05, endSec: 3.45 },
      { word: 'tubes.', startSec: 3.45, endSec: 3.78 },
    ],
  },
  {
    durationInFrames: 68, // 3.83s -> 6.10s (Zone 2 Tensor Core split)
    scene: {
      id: 'cw-demo-s2-core-split',
      type: 'full_canvas_metaphor',
      engine: 'continuous_world',
      durationSeconds: 68 / 30,
      narration: {
        en: 'Inside the tensor core, it splits into three parallel energy streams.',
        es: 'En el núcleo tensorial se divide en tres flujos paralelos de energía.',
      },
      sfxCues: [],
      visuals: {
        sectionTag: {
          en: '02 · TENSOR CORE',
          es: '02 · NÚCLEO IA',
        },
        headline: {
          en: 'Parallel Tensor Split',
          es: 'División Paralela',
        },
        visualMetaphor:
          'Crate bursts inside Zone 2 chamber into 3 glowing energy orbs with overshoot springs.',
        bigStat: {
          value: '3x',
          label: { en: 'Parallel Split', es: 'Flujo Triple' },
          accent: 'blue',
        },
        continuousWorld: {
          worldId: 'demo-cutaway-factory',
          kind: 'cutaway-pipeline-building',
        },
      },
    },
    wordsEn: [
      { word: 'Inside', startSec: 3.9, endSec: 4.22 },
      { word: 'the', startSec: 4.22, endSec: 4.38 },
      { word: 'core,', startSec: 4.38, endSec: 4.72 },
      { word: 'it', startSec: 4.76, endSec: 4.9 },
      { word: 'splits', startSec: 4.9, endSec: 5.25 },
      { word: 'into', startSec: 5.25, endSec: 5.48 },
      { word: 'three', startSec: 5.48, endSec: 5.75 },
      { word: 'streams.', startSec: 5.75, endSec: 6.05 },
    ],
  },
  {
    durationInFrames: 57, // 6.10s -> 8.00s (Zone 3 catch + full 3840px building reveal)
    scene: {
      id: 'cw-demo-s3-output-reveal',
      type: 'full_canvas_metaphor',
      engine: 'continuous_world',
      durationSeconds: 57 / 30,
      narration: {
        en: 'Then fuses at output across one connected AI factory.',
        es: 'Y se fusiona al salir por toda la fábrica conectada.',
      },
      sfxCues: [],
      visuals: {
        sectionTag: {
          en: '03 · OUTPUT REVEAL',
          es: '03 · SALIDA TOTAL',
        },
        headline: {
          en: 'Connected AI Data Factory',
          es: 'Fábrica Conectada de IA',
        },
        visualMetaphor:
          'Actor 2 catches fused output in Zone 3 as camera pulls back to reveal full 3-room building.',
        bigStat: {
          value: 'READY',
          label: { en: 'Full Pipeline', es: 'Flujo Completo' },
          accent: 'amber',
        },
        continuousWorld: {
          worldId: 'demo-cutaway-factory',
          kind: 'cutaway-pipeline-building',
        },
      },
    },
    wordsEn: [
      { word: 'Then', startSec: 6.15, endSec: 6.38 },
      { word: 'fuses', startSec: 6.38, endSec: 6.72 },
      { word: 'across', startSec: 6.72, endSec: 7.05 },
      { word: 'one', startSec: 7.05, endSec: 7.26 },
      { word: 'connected', startSec: 7.26, endSec: 7.65 },
      { word: 'factory.', startSec: 7.65, endSec: 7.95 },
    ],
  },
];

/**
 * Standalone 8-second (240 frames @ 30fps) verification composition for the
 * `continuous_world` engine + multi-scene `worldId` continuity (0 TTS API calls).
 */
export const ContinuousWorldDemo: React.FC<ContinuousWorldDemoProps> = ({
  isVertical = false,
  language = 'en',
}) => {
  const { fps } = useVideoConfig();
  const continuityMeta = computeContinuousWorldMeta(DEMO_SCENES);

  let runningStartFrame = 0;

  return (
    <AbsoluteFill>
      <Series>
        {DEMO_SCENES.map((entry, idx) => {
          const startFrame = runningStartFrame;
          runningStartFrame += entry.durationInFrames;

          return (
            <Series.Sequence
              key={entry.scene.id}
              durationInFrames={entry.durationInFrames}
              name={entry.scene.id}
            >
              <DynamicScene
                scene={entry.scene}
                sceneIndex={idx}
                totalScenes={DEMO_SCENES.length}
                language={language}
                showSubtitles
                sceneStartSec={startFrame / fps}
                subtitleWords={language === 'en' ? entry.wordsEn : undefined}
                isVertical={isVertical}
                hookTitle={
                  language === 'es'
                    ? 'Cómo Viaja un Dato por la Fábrica IA'
                    : 'Inside a Connected AI Data Factory'
                }
                disableEnterTransition={continuityMeta[idx].disableEnterTransition}
                disableExitTransition={continuityMeta[idx].disableExitTransition}
                contiguousFrameOffset={continuityMeta[idx].contiguousFrameOffset}
                contiguousTotalFrames={continuityMeta[idx].contiguousTotalFrames}
              />
            </Series.Sequence>
          );
        })}
      </Series>
    </AbsoluteFill>
  );
};
