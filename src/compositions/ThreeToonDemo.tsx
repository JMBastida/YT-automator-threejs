import React from 'react';
import { AbsoluteFill } from 'remotion';
import { DynamicScene } from '../scenes/DynamicScene';
import type { Language, StoryboardScene, WordTimestamp } from '../types/storyboard';

export interface ThreeToonDemoProps {
  isVertical?: boolean;
  language?: Language;
}

const DEMO_SCENE: StoryboardScene = {
  id: 'demo-three-toon-rack',
  type: 'full_canvas_metaphor',
  engine: 'three_toon',
  durationSeconds: 6,
  narration: {
    en: 'Inside an AI factory rack, high-speed optical pipes stream tensor packets across memory, power, and cloud nodes.',
    es: 'Dentro de un rack de IA, tuberías ópticas envían paquetes tensoriales entre nodos de memoria, energía y nube.',
  },
  sfxCues: [],
  visuals: {
    sectionTag: {
      en: '3D TOON ENGINE · DEMO',
      es: 'MOTOR 3D TOON · DEMO',
    },
    headline: {
      en: 'Stylized 3D AI Factory Rack',
      es: 'Rack de Fábrica IA en 3D Toon',
    },
    visualMetaphor:
      'Stylized isometric 3D cel-shaded GPU server rack connected via translucent CatmullRomCurve3 toon pipes to 3 satellite nodes with orbiting camera.',
    bigStat: {
      value: '3D TOON',
      label: {
        en: 'AI GPU Rack',
        es: 'Rack GPU IA',
      },
      accent: 'emerald',
    },
    threeSpec: {
      kind: 'gpu-rack-cluster',
      cameraFrom: [9.8, 7.4, 10.2],
      cameraTo: [6.9, 5.2, 7.7],
      lookAt: [0, 0.35, 0.2],
      hudLabels: [
        {
          text: { en: 'AI GPU RACK', es: 'RACK GPU IA' },
          accent: 'emerald',
        },
        {
          text: { en: 'HBM STACK', es: 'MEMORIA HBM' },
          accent: 'blue',
        },
        {
          text: { en: '3 NODE MESH', es: 'RED 3 NODOS' },
          accent: 'amber',
        },
      ],
    },
  },
};

const DEMO_WORDS_EN: WordTimestamp[] = [
  { word: 'Inside', startSec: 0.15, endSec: 0.48 },
  { word: 'an', startSec: 0.48, endSec: 0.62 },
  { word: 'AI', startSec: 0.62, endSec: 0.92 },
  { word: 'factory', startSec: 0.92, endSec: 1.38 },
  { word: 'rack,', startSec: 1.38, endSec: 1.82 },
  { word: 'optical', startSec: 1.9, endSec: 2.38 },
  { word: 'pipes', startSec: 2.38, endSec: 2.76 },
  { word: 'stream', startSec: 2.76, endSec: 3.16 },
  { word: 'tensor', startSec: 3.16, endSec: 3.62 },
  { word: 'packets', startSec: 3.62, endSec: 4.12 },
  { word: 'across', startSec: 4.12, endSec: 4.55 },
  { word: 'three', startSec: 4.55, endSec: 4.92 },
  { word: 'compute', startSec: 4.92, endSec: 5.38 },
  { word: 'nodes.', startSec: 5.38, endSec: 5.85 },
];

/**
 * Standalone 6-second (180 frames @ 30fps) verification composition for the
 * `three_toon` engine in both 16:9 (1920x1080) and 9:16 (1080x1920), using
 * 0 TTS API tokens.
 */
export const ThreeToonDemo: React.FC<ThreeToonDemoProps> = ({
  isVertical = false,
  language = 'en',
}) => {
  return (
    <AbsoluteFill>
      <DynamicScene
        scene={DEMO_SCENE}
        sceneIndex={0}
        totalScenes={1}
        language={language}
        showSubtitles
        sceneStartSec={0}
        subtitleWords={language === 'en' ? DEMO_WORDS_EN : undefined}
        isVertical={isVertical}
        hookTitle={
          language === 'es'
            ? 'Dentro de un Rack GPU en 3D'
            : 'Inside a 3D AI Factory Rack'
        }
      />
    </AbsoluteFill>
  );
};
