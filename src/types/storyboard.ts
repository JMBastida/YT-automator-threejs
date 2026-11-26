import type { VoxelWorldSpec } from '../components/three/voxel/VoxelWorlds';

export type Language = 'en' | 'es';

export type VisualEngine =
  | 'svg_world'
  | 'three_toon'
  | 'continuous_world'
  | 'voxel_world';

export type ThreeSceneKind =
  | 'gpu-rack-cluster'
  | 'tls-padlock-gateway'
  | 'tls-casefold-shield';

export type ContinuousWorldKind =
  | 'cutaway-pipeline-building'
  | 'php-stream-sniffer-pipeline';

export interface ContinuousCameraKeyframe {
  atProgress: number;
  x: number;
  y: number;
  zoom: number;
}

export interface ContinuousWorldSpec {
  worldId: string;
  kind?: ContinuousWorldKind;
  /** Normalized slice [0..1] of the master world timeline covered by this scene (enables seamless multi-scene continuity) */
  worldProgressRange?: [number, number];
  worldWidth?: number;
  worldHeight?: number;
  cameraKeyframes?: ContinuousCameraKeyframe[];
}

export interface ThreeHudLabel {
  text: LocalizedText;
  accent?: AccentColor;
}

export interface ThreeSceneSpec {
  kind?: ThreeSceneKind;
  cameraFrom?: [number, number, number];
  cameraTo?: [number, number, number];
  lookAt?: [number, number, number];
  hudLabels?: ThreeHudLabel[];
}

export type AccentColor = 'blue' | 'amber' | 'emerald' | 'rose' | 'slate';

export type CharacterExpression = 'neutral' | 'curious' | 'excited';

export type SceneType =
  | 'kinetic_hook'
  | 'full_canvas_metaphor'
  | 'split_versus'
  | 'timeline_track'
  | 'presenter_breakdown'
  | 'intro-concept'
  | 'token-split'
  | 'flow-pipeline'
  | 'comparison'
  | 'metric-breakdown'
  | 'custom-diagram';

export type DiagramKind =
  | 'price-paradox'
  | 'singapore-diversion'
  | 'circular-flow'
  | 'cycle-history'
  | 'moat-overview'
  | 'rack-vs-chip'
  | 'probability-math'
  | 'sovereign-network'
  | 'world-price-cliff'
  | 'world-valuation-scale'
  | 'world-four-layers'
  | 'world-helm-handoff'
  | 'world-founder-void'
  | 'world-supply-radar'
  | 'world-gap-columns'
  | 'world-neocloud-orbit'
  | 'world-cycle-storm'
  | 'world-fortress-core'
  | 'world-cuda-laser'
  | 'world-rack-blueprint'
  | 'world-cadence-gears'
  | 'world-hbm-pendulum'
  | 'world-sovereign-constellation'
  | 'world-probability-funnel'
  | 'world-tradeoff-magnet'
  | 'world-watch-radar'
  | 'world-comeback-surge'
  | 'world-market-shockwave'
  | 'world-ecosystem-web'
  | 'world-upstream-pipeline'
  | 'world-vera-rubin-10x'
  | 'world-neocloud-flywheel'
  | 'world-labs-and-rivals'
  | 'world-keystone-arch'
  | 'world-php-https-glitch'
  | 'world-php-tls-split'
  | 'world-php-c-source'
  | 'world-php-ftps-twin'
  | 'world-php-20yr-timeline'
  | 'world-php-rfc-debunk'
  | 'world-php-attacker-downgrade'
  | 'world-php-ai-vs-human'
  | 'world-php-final-lesson';

export interface CameraFocus {
  startSec: number;
  endSec: number;
  /** Target offset in px relative to stage center (e.g. [-240, 40]) */
  panTo: [number, number];
  zoomTo: number;
  blurBackground?: boolean;
}

export interface CameraSpec {
  driftScale?: number;
  driftPan?: [number, number];
  focuses?: CameraFocus[];
}

export type IconName =
  | 'Cpu'
  | 'Brain'
  | 'Sparkles'
  | 'Hash'
  | 'Layers'
  | 'MessageSquare'
  | 'Terminal'
  | 'Zap'
  | 'Database'
  | 'Coins'
  | 'Smartphone'
  | 'Binary'
  | 'FileText'
  | 'Gauge'
  | 'Scale'
  | 'TrendingDown'
  | 'Shield'
  | 'AlertTriangle'
  | 'Building2'
  | 'Globe'
  | 'RefreshCw'
  | 'Server'
  | 'Lock'
  | 'UserMinus'
  | 'BarChart3'
  | 'FileWarning'
  | 'DollarSign'
  | 'CheckCircle2';

export interface LocalizedText {
  en: string;
  es: string;
}

export interface SfxCue {
  name: 'pop' | 'whoosh' | 'click' | 'chime' | 'type';
  offsetSeconds: number;
  volume?: number;
}

export interface CardSpec {
  id: string;
  title: LocalizedText;
  subtitle?: LocalizedText;
  badge?: string;
  icon: IconName;
  accent?: AccentColor;
}

export interface TokenChunk {
  text: string;
  tokenId: number;
  accent?: AccentColor;
}

export interface MetricSpec {
  label: LocalizedText;
  value: number;
  prefix?: string;
  suffix?: string;
  maxValue?: number;
  accent?: AccentColor;
  decimals?: number;
}

export interface CharacterSpec {
  expression: CharacterExpression;
  position: 'left' | 'right' | 'bottom-left' | 'bottom-right' | 'hidden';
  crop?: 'full' | 'bust' | 'closeup';
  gesture?: 'explain' | 'point-right' | 'point-left' | 'shrug' | 'alert';
  speechBubble?: LocalizedText;
}

export interface SceneVisuals {
  sectionTag?: LocalizedText;
  headline: LocalizedText;
  subheadline?: LocalizedText;
  visualMetaphor: string;
  diagramKind?: DiagramKind;
  camera?: CameraSpec;
  highlightPhrase?: LocalizedText;
  bigStat?: {
    value: string;
    label: LocalizedText;
    accent?: AccentColor;
    secondaryValue?: string;
    secondaryLabel?: LocalizedText;
  };
  character?: CharacterSpec;
  cards?: CardSpec[];
  tokens?: TokenChunk[];
  sourcePrompt?: LocalizedText;
  metrics?: MetricSpec[];
  customAssetPath?: string;
  threeSpec?: ThreeSceneSpec;
  continuousWorld?: ContinuousWorldSpec;
  voxelWorld?: VoxelWorldSpec;
}

export interface StoryboardScene {
  id: string;
  type: SceneType;
  /** Visual rendering engine (defaults to 'svg_world') */
  engine?: VisualEngine;
  durationSeconds: number;
  narration: LocalizedText;
  sfxCues: SfxCue[];
  visuals: SceneVisuals;
}

export interface ShortClipSpec {
  id: string;
  hookTitle: LocalizedText;
  sceneIds: string[];
}

export interface Storyboard {
  id: string;
  compositionPrefix?: string;
  title: LocalizedText;
  fps: number;
  width: number;
  height: number;
  audioTracks?: Partial<Record<Language, string>>;
  subtitles?: Partial<Record<Language, string>>;
  scenes: StoryboardScene[];
  shorts?: ShortClipSpec[];
}

export interface WordTimestamp {
  word: string;
  startSec: number;
  endSec: number;
}

export interface SubtitleCue {
  index: number;
  startSec: number;
  endSec: number;
  text: string;
  sceneId: string;
  words: WordTimestamp[];
}

export interface TimingsBundle {
  fps: number;
  en: SubtitleCue[];
  es: SubtitleCue[];
  frameAmplitudes?: Partial<Record<Language, number[]>>;
}

export interface SceneAudioTrackEntry {
  hash: string;
  durationSec: number;
  durationInFrames: number;
  audioFile: string;
  sampleRate: number;
  words: WordTimestamp[];
  frameAmplitudes: number[];
}

export interface SceneManifestEntry {
  durationSec: number;
  durationInFrames: number;
  en?: SceneAudioTrackEntry;
  es?: SceneAudioTrackEntry;
}

export interface AudioManifest {
  storyboardId: string;
  fps: number;
  updatedAt: string;
  scenes: Record<string, SceneManifestEntry>;
}
