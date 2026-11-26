import React from 'react';
import { AbsoluteFill } from 'remotion';
import { DynamicScene } from '../scenes/DynamicScene';
import type { Language, StoryboardScene, WordTimestamp } from '../types/storyboard';

export interface VoxelWorldDemoProps {
  isVertical?: boolean;
  language?: Language;
}

const DEMO_SCENE: StoryboardScene = {
  id: 'demo-voxel-server-campus',
  type: 'full_canvas_metaphor',
  engine: 'voxel_world',
  durationSeconds: 6,
  narration: {
    en: 'From an aerial campus view, dive straight down the server corridor past glowing memory blocks and workers.',
    es: 'Desde una vista aérea del campus, sumérgete por el pasillo de servidores junto a bloques de datos.',
  },
  sfxCues: [],
  visuals: {
    sectionTag: {
      en: 'VOXEL WORLD ENGINE · DEMO',
      es: 'MOTOR VOXEL 3D · DEMO',
    },
    headline: {
      en: 'Lego 3D AI Server Campus',
      es: 'Campus IA en Voxel 3D',
    },
    visualMetaphor:
      'Procedural Lego-style 3D server campus with isometric aerial establishing shot swooping down into a first-person POV corridor run past glowing voxel data blocks and animated workers.',
    bigStat: {
      value: 'VOXEL 3D',
      label: {
        en: 'Aerial → POV',
        es: 'Aérea → POV',
      },
      accent: 'emerald',
    },
    voxelWorld: {
      kind: 'server-campus',
      theme: 'studio',
      hudLabels: [
        {
          text: { en: 'VOXEL CAMPUS', es: 'CAMPUS VOXEL' },
          accent: 'emerald',
        },
        {
          text: { en: 'HBM MEMORY', es: 'MEMORIA HBM' },
          accent: 'blue',
        },
        {
          text: { en: 'POWER CORE', es: 'NÚCLEO ENERGÍA' },
          accent: 'amber',
        },
      ],
    },
  },
};

const DEMO_WORDS_EN: WordTimestamp[] = [
  { word: 'From', startSec: 0.12, endSec: 0.42 },
  { word: 'an', startSec: 0.42, endSec: 0.56 },
  { word: 'aerial', startSec: 0.56, endSec: 1.02 },
  { word: 'campus', startSec: 1.02, endSec: 1.48 },
  { word: 'view,', startSec: 1.48, endSec: 1.88 },
  { word: 'dive', startSec: 2.0, endSec: 2.38 },
  { word: 'straight', startSec: 2.38, endSec: 2.82 },
  { word: 'down', startSec: 2.82, endSec: 3.16 },
  { word: 'the', startSec: 3.16, endSec: 3.34 },
  { word: 'server', startSec: 3.34, endSec: 3.78 },
  { word: 'corridor', startSec: 3.78, endSec: 4.32 },
  { word: 'past', startSec: 4.32, endSec: 4.68 },
  { word: 'glowing', startSec: 4.68, endSec: 5.18 },
  { word: 'blocks.', startSec: 5.18, endSec: 5.85 },
];

/**
 * Standalone 6-second (180 frames @ 30fps) verification composition for the
 * `voxel_world` engine in both 16:9 (1920x1080) and 9:16 (1080x1920), using
 * 0 TTS API tokens.
 */
export const VoxelWorldDemo: React.FC<VoxelWorldDemoProps> = ({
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
            ? 'Campus IA en Lego 3D'
            : 'Inside a 3D Voxel AI Campus'
        }
      />
    </AbsoluteFill>
  );
};
