import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../../../styles/theme';
import type { AccentColor, Language, LocalizedText } from '../../../types/storyboard';
import { VoxelCharacter, type VoxelCharacterProps } from './VoxelCharacter';
import { VoxelGround, type VoxelFloorZone } from './VoxelGround';
import { VoxelLogo, type VoxelLogoProps } from './VoxelLogo';
import {
  VoxelDataBlockStream,
  type VoxelPacketStreamSpec,
  VoxelStructureMesh,
  type VoxelStructureSpec,
} from './VoxelSetBuilder';
import { type VoxelCameraKeyframe, VoxelWorldStage } from './VoxelWorldStage';

export type VoxelWorldKind = 'server-campus' | 'procedural';

export interface VoxelHudLabel {
  text: LocalizedText;
  accent?: AccentColor;
}

export interface VoxelCharacterSpec extends Omit<VoxelCharacterProps, 'seed'> {
  id: string;
  seed?: number;
}

export interface VoxelLogoPlacement extends VoxelLogoProps {
  id: string;
}

export interface VoxelWorldSpec {
  kind?: VoxelWorldKind;
  theme?: 'studio' | 'meadow';
  cameraKeyframes?: VoxelCameraKeyframe[];
  floorZones?: VoxelFloorZone[];
  structures?: VoxelStructureSpec[];
  characters?: VoxelCharacterSpec[];
  packetStreams?: VoxelPacketStreamSpec[];
  logos?: VoxelLogoPlacement[];
  hudLabels?: VoxelHudLabel[];
}

const SERVER_CAMPUS_ZONES: VoxelFloorZone[] = [
  { x: 0, z: -13.5, radius: 5.5, color: 'emerald' },
  { x: -8.6, z: -2.0, radius: 4.8, color: 'cyan' },
  { x: 8.6, z: -2.0, radius: 4.8, color: 'gold' },
  { x: 0, z: 1.5, radius: 3.6, color: 'emerald' },
];

const SERVER_CAMPUS_STRUCTURES: VoxelStructureSpec[] = [
  // Left & Right Server Rack Corridors
  {
    id: 'rack-l1',
    kind: 'server_rack',
    position: [-4.5, 0, 4.2],
    rotationY: Math.PI / 2,
    accent: 'emerald',
    secondaryColor: 'cyan',
    delayFrames: 2,
  },
  {
    id: 'rack-l2',
    kind: 'server_rack',
    position: [-4.5, 0, 0.2],
    rotationY: Math.PI / 2,
    accent: 'cyan',
    secondaryColor: 'emerald',
    delayFrames: 4,
  },
  {
    id: 'rack-l3',
    kind: 'server_rack',
    position: [-4.5, 0, -3.8],
    rotationY: Math.PI / 2,
    accent: 'emerald',
    secondaryColor: 'gold',
    delayFrames: 6,
  },
  {
    id: 'rack-l4',
    kind: 'server_rack',
    position: [-4.5, 0, -7.8],
    rotationY: Math.PI / 2,
    accent: 'cyan',
    secondaryColor: 'emerald',
    delayFrames: 8,
  },
  {
    id: 'rack-r1',
    kind: 'server_rack',
    position: [4.5, 0, 4.2],
    rotationY: -Math.PI / 2,
    accent: 'cyan',
    secondaryColor: 'emerald',
    delayFrames: 3,
  },
  {
    id: 'rack-r2',
    kind: 'server_rack',
    position: [4.5, 0, 0.2],
    rotationY: -Math.PI / 2,
    accent: 'emerald',
    secondaryColor: 'gold',
    delayFrames: 5,
  },
  {
    id: 'rack-r3',
    kind: 'server_rack',
    position: [4.5, 0, -3.8],
    rotationY: -Math.PI / 2,
    accent: 'gold',
    secondaryColor: 'cyan',
    delayFrames: 7,
  },
  {
    id: 'rack-r4',
    kind: 'server_rack',
    position: [4.5, 0, -7.8],
    rotationY: -Math.PI / 2,
    accent: 'emerald',
    secondaryColor: 'cyan',
    delayFrames: 9,
  },

  // Corridor Arch Gates (POV camera flies straight through both!)
  {
    id: 'gate-entry',
    kind: 'arch_gate',
    position: [0, 0, 6.8],
    scaleClass: 'large',
    width: 24,
    height: 15,
    accent: 'cyan',
    secondaryColor: 'emerald',
    delayFrames: 4,
  },
  {
    id: 'gate-mid',
    kind: 'arch_gate',
    position: [0, 0, -2.0],
    scaleClass: 'large',
    width: 24,
    height: 15,
    accent: 'emerald',
    secondaryColor: 'gold',
    delayFrames: 8,
  },

  // Left Wing: HBM Memory Stack + Data Wall
  {
    id: 'mem-pad',
    kind: 'zone_pad',
    position: [-8.8, 0, -2.0],
    width: 14,
    depth: 14,
    accent: 'cyan',
    delayFrames: 4,
  },
  {
    id: 'mem-stack-left',
    kind: 'memory_stack',
    position: [-8.8, 0.45, -2.0],
    scaleClass: 'large',
    accent: 'cyan',
    secondaryColor: 'emerald',
    delayFrames: 10,
  },
  {
    id: 'data-wall-left',
    kind: 'data_wall',
    position: [-8.8, 0, -7.6],
    rotationY: Math.PI / 4,
    accent: 'cyan',
    secondaryColor: 'emerald',
    delayFrames: 12,
  },

  // Right Wing: Gold Power Core + Data Wall
  {
    id: 'power-pad',
    kind: 'zone_pad',
    position: [8.8, 0, -2.0],
    width: 14,
    depth: 14,
    accent: 'gold',
    delayFrames: 5,
  },
  {
    id: 'power-core-right',
    kind: 'power_core',
    position: [8.8, 0.45, -2.0],
    scaleClass: 'large',
    accent: 'gold',
    secondaryColor: 'coral',
    delayFrames: 11,
  },
  {
    id: 'data-wall-right',
    kind: 'data_wall',
    position: [8.8, 0, -7.6],
    rotationY: -Math.PI / 4,
    accent: 'gold',
    secondaryColor: 'cyan',
    delayFrames: 13,
  },

  // Far Hero: Central AI Compute Nexus
  {
    id: 'nexus-pad',
    kind: 'zone_pad',
    position: [0, 0, -13.5],
    scaleClass: 'large',
    width: 16,
    depth: 14,
    accent: 'emerald',
    delayFrames: 6,
  },
  {
    id: 'nexus-core',
    kind: 'power_core',
    position: [0, 0.55, -13.5],
    scaleClass: 'large',
    width: 10,
    height: 20,
    accent: 'emerald',
    secondaryColor: 'cyan',
    delayFrames: 10,
  },
  {
    id: 'nexus-mem-l',
    kind: 'memory_stack',
    position: [-3.4, 0.55, -13.5],
    width: 8,
    height: 13,
    depth: 8,
    accent: 'cyan',
    secondaryColor: 'emerald',
    delayFrames: 14,
  },
  {
    id: 'nexus-mem-r',
    kind: 'memory_stack',
    position: [3.4, 0.55, -13.5],
    width: 8,
    height: 13,
    depth: 8,
    accent: 'gold',
    secondaryColor: 'emerald',
    delayFrames: 15,
  },
];

const SERVER_CAMPUS_STREAMS: VoxelPacketStreamSpec[] = [
  {
    id: 'stream-left-inbound',
    points: [
      [-1.35, 1.35, 10.5],
      [-1.35, 1.35, 2.5],
      [-1.35, 1.35, -5.0],
      [-0.9, 1.85, -12.0],
    ],
    color: 'emerald',
    count: 5,
    cycleFrames: 68,
    blockSize: 0.34,
    delayFrames: 8,
  },
  {
    id: 'stream-right-outbound',
    points: [
      [1.35, 1.75, -12.0],
      [1.35, 1.65, -4.0],
      [1.35, 1.55, 3.0],
      [1.35, 1.55, 10.5],
    ],
    color: 'cyan',
    count: 5,
    cycleFrames: 72,
    blockSize: 0.32,
    delayFrames: 10,
  },
  {
    id: 'stream-power-arc',
    points: [
      [8.6, 2.2, -2.0],
      [5.5, 4.2, -6.2],
      [2.6, 3.8, -10.5],
      [0.6, 2.6, -13.0],
    ],
    color: 'gold',
    count: 4,
    cycleFrames: 64,
    blockSize: 0.3,
    delayFrames: 12,
  },
  {
    id: 'stream-mem-arc',
    points: [
      [-8.6, 2.2, -2.0],
      [-5.5, 4.1, -6.2],
      [-2.6, 3.7, -10.5],
      [-0.6, 2.6, -13.0],
    ],
    color: 'cyan',
    count: 4,
    cycleFrames: 64,
    blockSize: 0.3,
    delayFrames: 14,
  },
];

const SERVER_CAMPUS_CHARACTERS: VoxelCharacterSpec[] = [
  {
    id: 'worker-corridor-left',
    seed: 12,
    appearance: {
      hatStyle: 'hard_hat',
      hatColor: '#FBBF24',
      topStyle: 'hoodie',
      topColor: '#76B900',
      eyeStyle: 'classic',
      accessory: 'backpack',
      accessoryColor: '#38BDF8',
    },
    waypoints: [
      [-2.1, 0, 8.2],
      [-2.1, 0, 1.2],
      [-2.1, 0, -7.8],
      [-2.5, 0, -1.0],
    ],
    anim: 'run',
    speed: 3.1,
    phaseOffset: 0.22,
    scale: 0.16,
    delayFrames: 4,
  },
  {
    id: 'worker-corridor-right',
    seed: 27,
    appearance: {
      hatStyle: 'headphones',
      hatColor: '#38BDF8',
      topStyle: 'jacket',
      topColor: '#38BDF8',
      eyeStyle: 'visor',
      accessory: 'none',
    },
    waypoints: [
      [2.1, 0, -8.5],
      [2.1, 0, -0.5],
      [2.1, 0, 8.0],
      [2.5, 0, 0.5],
    ],
    anim: 'walk',
    speed: 2.6,
    phaseOffset: 0.38,
    scale: 0.16,
    delayFrames: 6,
  },
  {
    id: 'worker-greeter',
    seed: 41,
    appearance: {
      hatStyle: 'cap',
      hatColor: '#76B900',
      topStyle: 'overalls',
      topColor: '#E2E8F0',
      bottomColor: '#364d73',
      eyeStyle: 'happy',
    },
    position: [2.2, 0, 5.2],
    yaw: -0.55,
    anim: 'wave',
    phaseOffset: 0.1,
    scale: 0.16,
    delayFrames: 8,
  },
  {
    id: 'worker-mem-tech',
    seed: 64,
    appearance: {
      hatStyle: 'beanie',
      hatColor: '#38BDF8',
      topStyle: 'suit',
      topColor: '#2d323b',
      eyeStyle: 'glasses',
      accessory: 'jetpack',
      accessoryColor: '#FBBF24',
    },
    waypoints: [
      [-6.5, 0, 1.2],
      [-6.5, 0, -5.2],
      [-11.0, 0, -5.2],
      [-11.0, 0, 1.2],
    ],
    anim: 'walk',
    speed: 2.3,
    phaseOffset: 0.5,
    scale: 0.155,
    delayFrames: 10,
  },
  {
    id: 'worker-power-tech',
    seed: 88,
    appearance: {
      hatStyle: 'hard_hat',
      hatColor: '#F43F5E',
      topStyle: 'tee',
      topColor: '#FBBF24',
      eyeStyle: 'shades',
    },
    position: [6.7, 0, -0.4],
    yaw: -1.1,
    anim: 'wave',
    phaseOffset: 0.6,
    scale: 0.155,
    delayFrames: 12,
  },
];

const SERVER_CAMPUS_CAMERA: VoxelCameraKeyframe[] = [
  {
    atProgress: 0.0,
    mode: 'aerial',
    position: [15.8, 12.6, 16.2],
    lookAt: [0, 1.5, -2.5],
    fov: 35,
    headBob: 0,
  },
  {
    atProgress: 0.22,
    mode: 'aerial',
    position: [9.4, 9.6, 14.8],
    lookAt: [0, 1.45, -1.5],
    fov: 38,
    headBob: 0,
  },
  {
    atProgress: 0.46,
    mode: 'pov',
    position: [0, 1.68, 10.6],
    lookAt: [0, 1.45, -2.0],
    fov: 64,
    headBob: 0.65,
  },
  {
    atProgress: 0.67,
    mode: 'pov',
    position: [0, 1.48, 3.8],
    lookAt: [0, 1.4, -9.5],
    fov: 66,
    headBob: 1.0,
  },
  {
    atProgress: 1.0,
    mode: 'pov',
    position: [0, 1.52, -5.6],
    lookAt: [0, 1.85, -15.5],
    fov: 68,
    headBob: 1.0,
  },
];

export interface VoxelWorldSceneProps {
  spec?: VoxelWorldSpec;
  durationInFrames: number;
  language: Language;
  isVertical?: boolean;
}

/**
 * Multi-purpose Procedural Lego/Voxel 3D World Scene (`engine: 'voxel_world'`).
 * Renders either the flagship `server-campus` preset or any fully custom
 * declarative set (`structures`, `characters`, `packetStreams`, `floorZones`,
 * `cameraKeyframes`) with safe-zone 1–3 word HUD pills.
 */
export const VoxelWorldScene: React.FC<VoxelWorldSceneProps> = ({
  spec,
  durationInFrames,
  language,
  isVertical = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const kind = spec?.kind ?? 'server-campus';
  const isCampus = kind === 'server-campus';

  const cameraKeyframes =
    spec?.cameraKeyframes ?? (isCampus ? SERVER_CAMPUS_CAMERA : undefined);
  const floorZones =
    spec?.floorZones ?? (isCampus ? SERVER_CAMPUS_ZONES : []);
  const structures =
    spec?.structures ?? (isCampus ? SERVER_CAMPUS_STRUCTURES : []);
  const packetStreams =
    spec?.packetStreams ?? (isCampus ? SERVER_CAMPUS_STREAMS : []);
  const characters =
    spec?.characters ?? (isCampus ? SERVER_CAMPUS_CHARACTERS : []);
  const logos = spec?.logos ?? [];

  const defaultLabels: VoxelHudLabel[] = [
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
  ];
  const labels = spec?.hudLabels ?? defaultLabels;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <VoxelWorldStage
        durationInFrames={durationInFrames}
        cameraKeyframes={cameraKeyframes}
        isVertical={isVertical}
      >
        <VoxelGround
          theme={spec?.theme ?? 'studio'}
          zones={floorZones}
          size={110}
          tileSize={0.75}
          fadeRadius={42}
        />

        {structures.map((st, idx) => (
          <VoxelStructureMesh key={st.id} spec={st} index={idx} />
        ))}

        {packetStreams.map((stream) => (
          <VoxelDataBlockStream key={stream.id} stream={stream} />
        ))}

        {characters.map((ch, idx) => {
          const { id, seed, ...rest } = ch;
          return (
            <VoxelCharacter
              key={id}
              seed={seed ?? 10 + idx * 17}
              {...rest}
            />
          );
        })}

        {logos.map((lg) => {
          const { id, ...rest } = lg;
          return <VoxelLogo key={id} {...rest} />;
        })}
      </VoxelWorldStage>

      {/* Minimalist 1–3 Word 2D HUD Pills (Safe-Zone Aware) */}
      <div
        style={
          isVertical
            ? {
                position: 'absolute',
                left: 48,
                right: 48,
                top: 292,
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 12,
                pointerEvents: 'none',
              }
            : {
                position: 'absolute',
                left: 48,
                top: 98,
                display: 'flex',
                gap: 14,
                pointerEvents: 'none',
              }
        }
      >
        {labels.map((lbl, idx) => {
          const pop = spring({
            frame: Math.max(0, frame - (14 + idx * 10)),
            fps,
            config: { damping: 14, stiffness: 185 },
          });
          const pal = THEME.accents[(lbl.accent ?? 'emerald') as AccentColor];
          return (
            <div
              key={lbl.text.en}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: isVertical ? '8px 16px' : '10px 20px',
                borderRadius: 999,
                backgroundColor: 'rgba(15, 17, 23, 0.82)',
                border: `1.5px solid ${pal.border}`,
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
                opacity: pop,
                transform: `translateY(${interpolate(pop, [0, 1], [12, 0])}px)`,
              }}
            >
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 999,
                  backgroundColor: pal.main,
                  boxShadow: `0 0 10px ${pal.main}`,
                }}
              />
              <span
                style={{
                  fontFamily: THEME.fonts.mono,
                  fontSize: isVertical ? 17 : 18,
                  fontWeight: 800,
                  letterSpacing: '0.06em',
                  color: THEME.ink,
                }}
              >
                {lbl.text[language]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
