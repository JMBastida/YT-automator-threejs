import React, { useLayoutEffect } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';

export interface ThreeToonStageProps {
  children: React.ReactNode;
  durationInFrames: number;
  cameraFrom?: [number, number, number];
  cameraTo?: [number, number, number];
  lookAt?: [number, number, number];
  fov?: number;
  isVertical?: boolean;
  /** Multiplier applied to camera distance when framing for 1080x1920 vertical Shorts */
  verticalDistanceMultiplier?: number;
}

interface DeterministicCameraProps {
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
}

/**
 * Strictly deterministic camera controller driven by Remotion's `useCurrentFrame()`.
 * Never uses R3F's `useFrame()` state accumulation — locks camera matrices before
 * `@remotion/three` renders the frame.
 */
const DeterministicCamera: React.FC<DeterministicCameraProps> = ({
  position,
  lookAt,
  fov,
}) => {
  const { camera } = useThree();

  const applyCamera = () => {
    camera.position.set(position[0], position[1], position[2]);
    if (camera instanceof THREE.PerspectiveCamera && camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    camera.updateMatrixWorld();
  };

  // Apply synchronously during render and again in layout phase so frame 0 stills
  // and timeline scrubbing always render from the exact deterministic pose.
  applyCamera();
  useLayoutEffect(() => {
    applyCamera();
  });

  return null;
};

/**
 * Opinionated Editorial Toon 3D Stage wrapping `@remotion/three`'s `<ThreeCanvas>`.
 * - Transparent WebGL alpha canvas (`gl={{ alpha: true, antialias: true }}`) so our
 *   `#0F1117` dark studio lighting, coordinate grid, and SVG film grain shine through.
 * - Deterministic keyframed isometric/editorial camera orbit (`cameraFrom` -> `cameraTo`).
 * - Automatic 9:16 Reels/Shorts vertical adaptation (`isVertical={true}`): pulls camera
 *   back and biases framing into the upper-middle safe zone away from right/bottom UI.
 */
export const ThreeToonStage: React.FC<ThreeToonStageProps> = ({
  children,
  durationInFrames,
  cameraFrom = [9.8, 7.4, 10.2],
  cameraTo = [6.9, 5.2, 7.7],
  lookAt = [0, 0.35, 0.2],
  fov = 34,
  isVertical = false,
  verticalDistanceMultiplier = 2.08,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const progress = interpolate(
    frame,
    [0, Math.max(1, durationInFrames - 1)],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.sin),
    }
  );

  // Subtle deterministic orbital arc between cameraFrom and cameraTo
  const baseX = interpolate(progress, [0, 1], [cameraFrom[0], cameraTo[0]]);
  const baseY = interpolate(progress, [0, 1], [cameraFrom[1], cameraTo[1]]);
  const baseZ = interpolate(progress, [0, 1], [cameraFrom[2], cameraTo[2]]);

  // Adapt camera distance and target offset for 1080x1920 vertical safe zones:
  // shifting target down (-0.95 Y) raises the 3D diorama into the upper-middle
  // hero stage (below top hook banner, cleanly above ViralCaptions & bottom 360px).
  const target: [number, number, number] = isVertical
    ? [lookAt[0] + 0.16, lookAt[1] - 0.95, lookAt[2]]
    : lookAt;

  const distScale = isVertical ? verticalDistanceMultiplier : 1;
  const camPos: [number, number, number] = [
    target[0] + (baseX - lookAt[0]) * distScale,
    target[1] + (baseY - lookAt[1]) * (isVertical ? distScale * 0.88 : 1),
    target[2] + (baseZ - lookAt[2]) * distScale,
  ];

  const effectiveFov = isVertical ? fov + 4 : fov;

  return (
    <ThreeCanvas
      width={width}
      height={height}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      camera={{
        fov: effectiveFov,
        near: 0.1,
        far: 200,
        position: camPos,
      }}
      style={{
        width: '100%',
        height: '100%',
      }}
    >
      <DeterministicCamera position={camPos} lookAt={target} fov={effectiveFov} />

      {/* Crisp Editorial Cel-Shading Lighting Rig */}
      <ambientLight intensity={0.85} color="#CBD5E1" />
      <hemisphereLight args={['#F8FAFC', '#0F172A', 0.6]} />
      <directionalLight position={[10, 16, 11]} intensity={2.35} color="#FFFFFF" />
      <directionalLight position={[-11, 7, -9]} intensity={1.05} color="#38BDF8" />
      <pointLight position={[0, 1.5, 3.5]} intensity={0.85} distance={14} color="#76B900" />

      {children}
    </ThreeCanvas>
  );
};
