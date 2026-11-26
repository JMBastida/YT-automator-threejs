import React, { useLayoutEffect } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';

export type VoxelCameraMode = 'aerial' | 'pov';

export interface VoxelCameraKeyframe {
  atProgress: number;
  mode: VoxelCameraMode;
  position: [number, number, number];
  lookAt: [number, number, number];
  fov?: number;
  roll?: number;
  /** Subtle deterministic walking step bob in POV mode (0..1) */
  headBob?: number;
}

export interface VoxelWorldStageProps {
  children: React.ReactNode;
  durationInFrames: number;
  cameraKeyframes?: VoxelCameraKeyframe[];
  isVertical?: boolean;
  /** Multiplier pulled back during aerial mode for 9:16 Shorts safe zones */
  verticalAerialDistanceMultiplier?: number;
}

const DEFAULT_CAMERA_KEYFRAMES: VoxelCameraKeyframe[] = [
  {
    atProgress: 0,
    mode: 'aerial',
    position: [13.5, 11.2, 14.5],
    lookAt: [0, 1.3, 0],
    fov: 35,
    headBob: 0,
  },
  {
    atProgress: 0.22,
    mode: 'aerial',
    position: [7.5, 8.8, 13.8],
    lookAt: [0, 1.25, 1.2],
    fov: 38,
    headBob: 0,
  },
  {
    atProgress: 0.48,
    mode: 'pov',
    position: [0, 1.55, 11.2],
    lookAt: [0, 1.35, 0],
    fov: 64,
    headBob: 0.65,
  },
  {
    atProgress: 0.72,
    mode: 'pov',
    position: [0, 1.42, 3.5],
    lookAt: [0, 1.32, -8.5],
    fov: 66,
    headBob: 1,
  },
  {
    atProgress: 1.0,
    mode: 'pov',
    position: [0, 1.45, -5.8],
    lookAt: [0, 1.85, -16.5],
    fov: 68,
    headBob: 1,
  },
];

interface DeterministicVoxelCameraProps {
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  roll: number;
}

const DeterministicVoxelCamera: React.FC<DeterministicVoxelCameraProps> = ({
  position,
  lookAt,
  fov,
  roll,
}) => {
  const { camera } = useThree();

  const applyCamera = () => {
    camera.position.set(position[0], position[1], position[2]);
    if (camera instanceof THREE.PerspectiveCamera) {
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }
    camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    if (Math.abs(roll) > 1e-4) {
      camera.rotateZ(roll);
    }
    camera.updateMatrixWorld();
  };

  applyCamera();
  useLayoutEffect(() => {
    applyCamera();
  });

  return null;
};

function evaluateVoxelCamera(
  keyframes: VoxelCameraKeyframe[],
  progress: number,
  tSec: number,
  isVertical: boolean,
  verticalAerialDistanceMultiplier: number
): {
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  roll: number;
} {
  const sorted =
    keyframes.length > 0
      ? [...keyframes].sort((a, b) => a.atProgress - b.atProgress)
      : DEFAULT_CAMERA_KEYFRAMES;

  const first = sorted[0];
  const last = sorted[sorted.length - 1];

  let segA = first;
  let segB = first;
  let localAlpha = 0;

  if (progress <= first.atProgress) {
    segA = first;
    segB = first;
    localAlpha = 0;
  } else if (progress >= last.atProgress) {
    segA = last;
    segB = last;
    localAlpha = 0;
  } else {
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      if (progress >= a.atProgress && progress <= b.atProgress) {
        segA = a;
        segB = b;
        const span = Math.max(1e-5, b.atProgress - a.atProgress);
        localAlpha = Easing.inOut(Easing.cubic)((progress - a.atProgress) / span);
        break;
      }
    }
  }

  const lerp = (a: number, b: number) => a + (b - a) * localAlpha;

  const fovA = segA.fov ?? (segA.mode === 'pov' ? 65 : 35);
  const fovB = segB.fov ?? (segB.mode === 'pov' ? 65 : 35);
  const baseFov = lerp(fovA, fovB);

  const povA = segA.mode === 'pov' ? 1 : 0;
  const povB = segB.mode === 'pov' ? 1 : 0;
  const povBlend = lerp(povA, povB);

  const bobA = segA.headBob ?? (segA.mode === 'pov' ? 0.8 : 0);
  const bobB = segB.headBob ?? (segB.mode === 'pov' ? 0.8 : 0);
  const bobStrength = lerp(bobA, bobB) * povBlend;

  const bobY = Math.sin(tSec * 9.5) * 0.032 * bobStrength;
  const bobX = Math.cos(tSec * 4.75) * 0.018 * bobStrength;

  const basePos: [number, number, number] = [
    lerp(segA.position[0], segB.position[0]) + bobX,
    lerp(segA.position[1], segB.position[1]) + bobY,
    lerp(segA.position[2], segB.position[2]),
  ];
  const baseLookAt: [number, number, number] = [
    lerp(segA.lookAt[0], segB.lookAt[0]),
    lerp(segA.lookAt[1], segB.lookAt[1]) + bobY * 0.35,
    lerp(segA.lookAt[2], segB.lookAt[2]),
  ];
  const roll = lerp(segA.roll ?? 0, segB.roll ?? 0);

  if (!isVertical) {
    return {
      position: basePos,
      lookAt: baseLookAt,
      fov: baseFov,
      roll,
    };
  }

  // 9:16 vertical Shorts adaptation:
  // - In aerial mode (povBlend -> 0), pull back so full campus fits between top hook & ViralCaptions.
  // - In POV mode (povBlend -> 1), keep camera inside the corridor (distMult -> 1.0) and widen FOV +10°.
  const aerialMult = verticalAerialDistanceMultiplier;
  const distMult = aerialMult + (1.0 - aerialMult) * povBlend;
  const targetYBias = -0.45 * (1 - povBlend) - 0.14 * povBlend;

  const adjustedTarget: [number, number, number] = [
    baseLookAt[0],
    baseLookAt[1] + targetYBias,
    baseLookAt[2],
  ];

  const adjustedPos: [number, number, number] = [
    adjustedTarget[0] + (basePos[0] - baseLookAt[0]) * distMult,
    adjustedTarget[1] + (basePos[1] - baseLookAt[1]) * (1 + (distMult - 1) * 0.86),
    adjustedTarget[2] + (basePos[2] - baseLookAt[2]) * distMult,
  ];

  const adjustedFov = baseFov + 5 * (1 - povBlend) + 10 * povBlend;

  return {
    position: adjustedPos,
    lookAt: adjustedTarget,
    fov: adjustedFov,
    roll,
  };
}

/**
 * Deterministic Dual-Camera Voxel World Stage (`engine: 'voxel_world'`).
 * - Supports seamless transitions between Isometric/Aerial Overview and
 *   First-Person / Low-Angle POV corridor walkthroughs.
 * - Uses transparent alpha WebGL canvas over SceneContainer's `#0F1117`
 *   dark studio lighting, grid, and SVG film grain.
 * - Driven 100% by Remotion's `useCurrentFrame()` and `fps` (zero `useFrame`).
 */
export const VoxelWorldStage: React.FC<VoxelWorldStageProps> = ({
  children,
  durationInFrames,
  cameraKeyframes = DEFAULT_CAMERA_KEYFRAMES,
  isVertical = false,
  verticalAerialDistanceMultiplier = 1.88,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const progress = interpolate(
    frame,
    [0, Math.max(1, durationInFrames - 1)],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  );
  const tSec = frame / fps;

  const cam = evaluateVoxelCamera(
    cameraKeyframes,
    progress,
    tSec,
    isVertical,
    verticalAerialDistanceMultiplier
  );

  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      camera={{
        fov: cam.fov,
        near: 0.12,
        far: 260,
        position: cam.position,
      }}
      style={{
        width: '100%',
        height: '100%',
      }}
    >
      <DeterministicVoxelCamera
        position={cam.position}
        lookAt={cam.lookAt}
        fov={cam.fov}
        roll={cam.roll}
      />

      {/* Geminisland-inspired Golden Key + Studio Cyan Rim Lighting Rig */}
      <ambientLight intensity={0.62} color="#CBD5E1" />
      <hemisphereLight args={['#EEF7FF', '#1E293B', 1.05]} />
      <directionalLight
        position={[16, 28, 18]}
        intensity={2.2}
        color="#FFF3DB"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-camera-near={2}
        shadow-camera-far={75}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-18, 12, -16]} intensity={0.95} color="#38BDF8" />
      <pointLight position={[0, 3.2, -10]} intensity={1.3} distance={24} color="#76B900" />

      {children}
    </ThreeCanvas>
  );
};
