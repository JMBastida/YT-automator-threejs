import React, { useMemo } from 'react';
import { Edges, Outlines, RoundedBox } from '@react-three/drei';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';

export const TOON_PALETTE = {
  emerald: '#76B900',
  cyan: '#38BDF8',
  coral: '#F43F5E',
  gold: '#FBBF24',
  ice: '#E2E8F0',
  slate: '#1E293B',
  ink: '#07090E',
} as const;

export type ToonBrandColor = keyof typeof TOON_PALETTE | (string & {});

function resolveToonColor(color: ToonBrandColor): string {
  if (color in TOON_PALETTE) {
    return TOON_PALETTE[color as keyof typeof TOON_PALETTE];
  }
  return color;
}

let cachedToonGradientMap: THREE.DataTexture | null = null;

/**
 * Shared 3-step DataTexture with NearestFilter for crisp editorial cel-shading
 * across MeshToonMaterial (rich shadow -> true brand midtone -> studio rim highlight).
 * Uses RGBAFormat for universal WebGL1/WebGL2/ANGLE headless compatibility.
 */
export function getToonGradientTexture(): THREE.DataTexture {
  if (cachedToonGradientMap) {
    return cachedToonGradientMap;
  }
  const steps = [108, 188, 255];
  const data = new Uint8Array(steps.length * 4);
  for (let i = 0; i < steps.length; i++) {
    const v = steps[i];
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedToonGradientMap = tex;
  return tex;
}

/**
 * Deterministic squash-and-stretch entrance scale driven strictly by
 * Remotion's `useCurrentFrame()` and `fps` (never R3F's `useFrame`).
 */
export function useToonEntranceScale(
  delayFrames = 0,
  baseScale: [number, number, number] = [1, 1, 1]
): [number, number, number] {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const localFrame = Math.max(0, frame - delayFrames);
  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 11, stiffness: 185, mass: 0.9 },
  });

  // Subtle squash-and-stretch impulse during the first 16 frames of entrance
  const impulse = interpolate(localFrame, [0, 5, 11, 18], [0, 0.16, -0.07, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const s = Math.max(0.001, pop);
  const sx = baseScale[0] * s * (1 - impulse * 0.55);
  const sy = baseScale[1] * s * (1 + impulse);
  const sz = baseScale[2] * s * (1 - impulse * 0.55);

  return [sx, sy, sz];
}

export interface ToonBoxProps {
  size?: [number, number, number];
  position?: [number, number, number];
  rotation?: [number, number, number];
  color?: ToonBrandColor;
  emissive?: ToonBrandColor;
  emissiveIntensity?: number;
  radius?: number;
  delayFrames?: number;
  outlineThickness?: number;
  showEdges?: boolean;
  opacity?: number;
  children?: React.ReactNode;
}

export const ToonBox: React.FC<ToonBoxProps> = ({
  size = [1, 1, 1],
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  color = 'slate',
  emissive,
  emissiveIntensity = 0,
  radius = 0.08,
  delayFrames = 0,
  outlineThickness = 0.035,
  showEdges = true,
  opacity = 1,
  children,
}) => {
  const gradientMap = useMemo(() => getToonGradientTexture(), []);
  const scale = useToonEntranceScale(delayFrames);
  const hex = resolveToonColor(color);
  const emissiveHex = emissive ? resolveToonColor(emissive) : '#000000';

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {radius > 0 ? (
        <RoundedBox args={size} radius={radius} smoothness={3}>
          <meshToonMaterial
            color={hex}
            gradientMap={gradientMap}
            emissive={emissiveHex}
            emissiveIntensity={emissiveIntensity}
            transparent={opacity < 1}
            opacity={opacity}
          />
          {outlineThickness > 0 ? (
            <Outlines thickness={outlineThickness} color={TOON_PALETTE.ink} />
          ) : null}
          {showEdges ? (
            <Edges threshold={22} color={TOON_PALETTE.ink} scale={1.005} />
          ) : null}
        </RoundedBox>
      ) : (
        <mesh>
          <boxGeometry args={size} />
          <meshToonMaterial
            color={hex}
            gradientMap={gradientMap}
            emissive={emissiveHex}
            emissiveIntensity={emissiveIntensity}
            transparent={opacity < 1}
            opacity={opacity}
          />
          {outlineThickness > 0 ? (
            <Outlines thickness={outlineThickness} color={TOON_PALETTE.ink} />
          ) : null}
          {showEdges ? (
            <Edges threshold={15} color={TOON_PALETTE.ink} scale={1.003} />
          ) : null}
        </mesh>
      )}
      {children}
    </group>
  );
};

export interface ToonCylinderProps {
  radiusTop?: number;
  radiusBottom?: number;
  height?: number;
  radialSegments?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  color?: ToonBrandColor;
  emissive?: ToonBrandColor;
  emissiveIntensity?: number;
  delayFrames?: number;
  outlineThickness?: number;
  showEdges?: boolean;
  children?: React.ReactNode;
}

export const ToonCylinder: React.FC<ToonCylinderProps> = ({
  radiusTop = 0.8,
  radiusBottom = 0.8,
  height = 1,
  radialSegments = 24,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  color = 'slate',
  emissive,
  emissiveIntensity = 0,
  delayFrames = 0,
  outlineThickness = 0.035,
  showEdges = true,
  children,
}) => {
  const gradientMap = useMemo(() => getToonGradientTexture(), []);
  const scale = useToonEntranceScale(delayFrames);
  const hex = resolveToonColor(color);
  const emissiveHex = emissive ? resolveToonColor(emissive) : '#000000';

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh>
        <cylinderGeometry args={[radiusTop, radiusBottom, height, radialSegments]} />
        <meshToonMaterial
          color={hex}
          gradientMap={gradientMap}
          emissive={emissiveHex}
          emissiveIntensity={emissiveIntensity}
        />
        {outlineThickness > 0 ? (
          <Outlines thickness={outlineThickness} color={TOON_PALETTE.ink} />
        ) : null}
        {showEdges ? (
          <Edges threshold={28} color={TOON_PALETTE.ink} scale={1.003} />
        ) : null}
      </mesh>
      {children}
    </group>
  );
};

export interface ToonPipeProps {
  points: Array<[number, number, number]>;
  radius?: number;
  tubularSegments?: number;
  color?: ToonBrandColor;
  opacity?: number;
  delayFrames?: number;
}

/**
 * Translucent cel-shaded 3D conduit built around a deterministic CatmullRomCurve3,
 * with dark cartoon silhouette outlines and an inner glowing core filament.
 */
export const ToonPipe: React.FC<ToonPipeProps> = ({
  points,
  radius = 0.12,
  tubularSegments = 56,
  color = 'cyan',
  opacity = 0.44,
  delayFrames = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const gradientMap = useMemo(() => getToonGradientTexture(), []);
  const hex = resolveToonColor(color);

  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
      ),
    [points]
  );

  const outerGeo = useMemo(
    () => new THREE.TubeGeometry(curve, tubularSegments, radius, 14, false),
    [curve, tubularSegments, radius]
  );
  const innerGeo = useMemo(
    () => new THREE.TubeGeometry(curve, tubularSegments, radius * 0.32, 8, false),
    [curve, tubularSegments, radius]
  );

  const reveal = spring({
    frame: Math.max(0, frame - delayFrames),
    fps,
    config: { damping: 16, stiffness: 140 },
  });

  if (reveal <= 0.01) return null;

  return (
    <group>
      {/* Inner luminous core wire */}
      <mesh geometry={innerGeo}>
        <meshBasicMaterial color={hex} transparent opacity={0.78 * reveal} />
      </mesh>

      {/* Outer translucent cel-shaded glass conduit */}
      <mesh geometry={outerGeo}>
        <meshToonMaterial
          color={hex}
          gradientMap={gradientMap}
          emissive={hex}
          emissiveIntensity={0.22}
          transparent
          opacity={opacity * reveal}
          depthWrite={false}
        />
        <Outlines thickness={0.022} color={TOON_PALETTE.ink} />
      </mesh>
    </group>
  );
};

export interface ToonPacketProps {
  points: Array<[number, number, number]>;
  color?: ToonBrandColor;
  radius?: number;
  /** Duration in frames for one full trip along the curve */
  cycleFrames?: number;
  /** Phase offset in [0..1] along the curve */
  phaseOffset?: number;
  /** Reverse travel direction (node -> hub) */
  reverse?: boolean;
  delayFrames?: number;
}

/**
 * Glowing cel-shaded data packet that travels deterministically along a 3D
 * CatmullRomCurve3 path driven strictly by `useCurrentFrame()`.
 */
export const ToonPacket: React.FC<ToonPacketProps> = ({
  points,
  color = 'emerald',
  radius = 0.17,
  cycleFrames = 54,
  phaseOffset = 0,
  reverse = false,
  delayFrames = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const gradientMap = useMemo(() => getToonGradientTexture(), []);
  const hex = resolveToonColor(color);

  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
      ),
    [points]
  );

  const enter = spring({
    frame: Math.max(0, frame - delayFrames),
    fps,
    config: { damping: 14, stiffness: 190 },
  });

  if (frame < delayFrames || enter <= 0.01) return null;

  const rawProgress =
    (((frame - delayFrames) / Math.max(1, cycleFrames)) + phaseOffset) % 1;
  const u = reverse ? 1 - rawProgress : rawProgress;
  const clampedU = Math.max(0.001, Math.min(0.999, u));

  const pos = curve.getPointAt(clampedU);
  const pulse = 1 + Math.sin(((frame - delayFrames) / fps) * 9) * 0.08;
  const s = enter * pulse;

  return (
    <group position={[pos.x, pos.y, pos.z]} scale={[s, s, s]}>
      {/* Solid cel-shaded core */}
      <mesh>
        <sphereGeometry args={[radius, 18, 18]} />
        <meshToonMaterial
          color="#FFFFFF"
          gradientMap={gradientMap}
          emissive={hex}
          emissiveIntensity={0.95}
        />
        <Outlines thickness={0.028} color={TOON_PALETTE.ink} />
      </mesh>

      {/* Soft additive aura */}
      <mesh>
        <sphereGeometry args={[radius * 1.65, 16, 16]} />
        <meshBasicMaterial color={hex} transparent opacity={0.32} depthWrite={false} />
      </mesh>
    </group>
  );
};
