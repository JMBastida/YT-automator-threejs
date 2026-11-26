import React, { useEffect, useMemo } from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import {
  applyOps,
  buildVoxelGeometry,
  getVoxelMaterialForLayer,
  getWorldVoxelSize,
  Vox,
  type VoxelColor,
  type VoxelOp,
  type VoxelScaleClass,
} from './voxCore';
import { VoxelLogo } from './VoxelLogo';

export type VoxelStructureKind =
  | 'server_rack'
  | 'data_wall'
  | 'memory_stack'
  | 'arch_gate'
  | 'bridge'
  | 'zone_pad'
  | 'power_core'
  | 'tls_padlock'
  | 'radar_dish'
  | 'logo_sign'
  | 'custom_ops';

export interface VoxelStructureSpec {
  id: string;
  kind: VoxelStructureKind;
  position: [number, number, number];
  rotationY?: number;
  scaleClass?: VoxelScaleClass;
  voxelSize?: number;
  accent?: VoxelColor;
  secondaryColor?: VoxelColor;
  baseColor?: VoxelColor;
  /** Optional grid size overrides in voxels */
  width?: number;
  height?: number;
  depth?: number;
  legoStuds?: boolean;
  delayFrames?: number;
  /** Optional logo preset ID (`src/logos/*.json`) mounted onto this structure or rendered as a `logo_sign` */
  logo?: string;
  logoFace?: 'front' | 'back' | 'both';
  logoVoxelSize?: number;
  /** Custom Geminisland-compatible CSG operations when kind === 'custom_ops' */
  ops?: VoxelOp[];
  palette?: Record<string, string>;
}

function buildStructureVox(spec: VoxelStructureSpec, seed: number): Vox {
  const v = new Vox(seed);
  const accent = spec.accent ?? 'emerald';
  const secondary = spec.secondaryColor ?? 'cyan';
  const base = spec.baseColor ?? 'studioSlate';

  switch (spec.kind) {
    case 'server_rack': {
      const w = Math.max(6, Math.round(spec.width ?? 8));
      const h = Math.max(10, Math.round(spec.height ?? 18));
      const d = Math.max(6, Math.round(spec.depth ?? 8));
      const hx = Math.floor(w / 2);
      const hz = Math.floor(d / 2);

      // Plinth base
      v.box(-hx - 1, 0, -hz - 1, hx + 1, 1, hz + 1, 'iron');
      // Main dark chassis
      v.box(-hx, 1, -hz, hx, h - 1, hz, base);
      // Corner steel pillars
      v.pillars(-hx, 1, -hz, hx, h, hz, 'steelDark');
      // Top cap plate
      v.box(-hx, h - 1, -hz, hx, h, hz, 'steel');

      // Glowing server blade strips on front (+Z) & back (-Z)
      for (let y = 3; y < h - 2; y += 3) {
        const bladeCol = y % 6 === 0 ? secondary : accent;
        v.box(-hx + 1, y, hz - 1, hx - 1, y + 1, hz, bladeCol, 1.35);
        v.box(-hx + 1, y, -hz, hx - 1, y + 1, -hz + 1, bladeCol, 1.15);
        // Side status pips
        v.put(-hx, y, 0, accent, 1.2);
        v.put(hx - 1, y, 0, secondary, 1.2);
      }

      // Top beacon light
      v.box(-1, h, -1, 1, h + 1, 1, accent, 1.4);
      break;
    }

    case 'data_wall': {
      const w = Math.max(8, Math.round(spec.width ?? 14));
      const h = Math.max(8, Math.round(spec.height ?? 12));
      const d = Math.max(2, Math.round(spec.depth ?? 3));
      const hx = Math.floor(w / 2);
      const hz = Math.floor(d / 2);

      v.box(-hx, 0, -hz, hx, 1, hz + 1, 'iron');
      v.box(-hx, 1, -hz, hx, h - 1, hz + 1, base);
      v.box(-hx, h - 1, -hz, hx, h, hz + 1, 'steelDark');

      // Glowing matrix pattern across the wall
      for (let x = -hx + 2; x < hx - 2; x += 3) {
        for (let y = 2; y < h - 2; y += 2) {
          const isAlt = (Math.abs(x) + y) % 4 === 0;
          v.box(x, y, -hz, x + 2, y + 1, hz + 1, isAlt ? secondary : accent, 1.25);
        }
      }
      break;
    }

    case 'memory_stack': {
      const w = Math.max(6, Math.round(spec.width ?? 10));
      const h = Math.max(8, Math.round(spec.height ?? 14));
      const d = Math.max(6, Math.round(spec.depth ?? 10));
      const hx = Math.floor(w / 2);
      const hz = Math.floor(d / 2);

      // Interposer base
      v.box(-hx - 1, 0, -hz - 1, hx + 1, 2, hz + 1, 'steelDark');
      // Stacked HBM dies separated by glowing interconnect layers
      for (let y = 2; y < h - 1; y += 3) {
        v.box(-hx, y, -hz, hx, y + 2, hz, base);
        if (y + 2 < h - 1) {
          v.box(-hx + 1, y + 2, -hz + 1, hx - 1, y + 3, hz - 1, accent, 1.3);
        }
      }
      // Top heat spreader
      v.box(-hx, h - 1, -hz, hx, h, hz, 'steel');
      v.box(-1, h, -1, 1, h + 1, 1, secondary, 1.2);
      break;
    }

    case 'arch_gate': {
      const halfSpan = Math.max(5, Math.round((spec.width ?? 14) / 2));
      const h = Math.max(10, Math.round(spec.height ?? 14));
      const depth = Math.max(2, Math.round(spec.depth ?? 3));
      const hz = Math.floor(depth / 2);

      // Left & right structural columns
      v.box(-halfSpan - 2, 0, -hz, -halfSpan, h, hz + 1, base);
      v.box(halfSpan, 0, -hz, halfSpan + 2, h, hz + 1, base);
      // Column bases
      v.box(-halfSpan - 3, 0, -hz - 1, -halfSpan + 1, 2, hz + 2, 'steelDark');
      v.box(halfSpan - 1, 0, -hz - 1, halfSpan + 3, 2, hz + 2, 'steelDark');
      // Overhead beam
      v.box(-halfSpan - 2, h - 2, -hz, halfSpan + 2, h + 1, hz + 1, base);
      v.box(-halfSpan - 1, h + 1, -hz, halfSpan + 1, h + 2, hz + 1, 'steel');
      // Glowing inner archway trim
      v.box(-halfSpan, 2, 0, -halfSpan + 1, h - 2, 1, accent, 1.35);
      v.box(halfSpan - 1, 2, 0, halfSpan, h - 2, 1, accent, 1.35);
      v.box(-halfSpan, h - 3, 0, halfSpan, h - 2, 1, secondary, 1.4);
      break;
    }

    case 'bridge': {
      const w = Math.max(8, Math.round(spec.width ?? 16));
      const h = Math.max(4, Math.round(spec.height ?? 6));
      const d = Math.max(4, Math.round(spec.depth ?? 6));
      const hx = Math.floor(w / 2);
      const hz = Math.floor(d / 2);

      // Support piers
      v.box(-hx, 0, -hz, -hx + 2, h, hz, 'steelDark');
      v.box(hx - 2, 0, -hz, hx, h, hz, 'steelDark');
      // Deck
      v.box(-hx, h - 1, -hz, hx, h + 1, hz, base);
      // Glowing rail strips
      v.box(-hx, h + 1, -hz, hx, h + 2, -hz + 1, accent, 1.15);
      v.box(-hx, h + 1, hz - 1, hx, h + 2, hz, accent, 1.15);
      break;
    }

    case 'zone_pad': {
      const w = Math.max(6, Math.round(spec.width ?? 14));
      const h = Math.max(1, Math.round(spec.height ?? 2));
      const d = Math.max(6, Math.round(spec.depth ?? 14));
      const hx = Math.floor(w / 2);
      const hz = Math.floor(d / 2);

      v.box(-hx - 1, 0, -hz - 1, hx + 1, 1, hz + 1, 'iron');
      v.box(-hx, 1, -hz, hx, h, hz, base);
      // Corner glowing bollards
      for (const [cx, cz] of [
        [-hx, -hz],
        [hx - 1, -hz],
        [-hx, hz - 1],
        [hx - 1, hz - 1],
      ]) {
        v.box(cx, h, cz, cx + 1, h + 2, cz + 1, accent, 1.3);
      }
      break;
    }

    case 'power_core': {
      const r = Math.max(3, Math.round((spec.width ?? 8) / 2));
      const h = Math.max(8, Math.round(spec.height ?? 16));

      v.cylinderAxis('y', 0, 0, 0, 2, r + 1, 'iron');
      v.cylinderAxis('y', 0, 0, 2, h - 2, r, base);
      v.ringAxis('y', 0, 0, Math.floor(h * 0.3), Math.floor(h * 0.3) + 2, r + 0.6, r - 0.5, accent, 1.45);
      v.ringAxis('y', 0, 0, Math.floor(h * 0.65), Math.floor(h * 0.65) + 2, r + 0.6, r - 0.5, secondary, 1.45);
      v.cylinderAxis('y', 0, 0, h - 2, h, r + 0.5, 'steel');
      v.cone(0, h, h + 3, 0, r * 0.6, 0.5, accent, 1.25);
      break;
    }

    case 'tls_padlock': {
      const hx = Math.max(5, Math.round((spec.width ?? 12) / 2));
      const bodyH = Math.max(9, Math.round(spec.height ?? 12));
      const hz = Math.max(3, Math.round((spec.depth ?? 6) / 2));
      const isUnlocked = secondary === 'coral';

      // Stepped armored plinth
      v.box(-hx - 1, 0, -hz - 1, hx + 1, 2, hz + 1, 'iron');
      // Padlock body
      v.box(-hx, 2, -hz, hx, 2 + bodyH, hz, base);
      v.box(-hx, 1 + bodyH, -hz, hx, 2 + bodyH, hz, 'steel');

      // Glowing shield faceplates (front & back)
      v.box(-hx + 1, 3, hz, hx - 1, 1 + bodyH, hz + 1, accent, 1.35);
      v.box(-hx + 1, 3, -hz - 1, hx - 1, 1 + bodyH, -hz, accent, 1.15);

      // Dark keyhole cutout in center of faceplate
      const ky = Math.floor(2 + bodyH * 0.52);
      v.box(-1, ky, hz, 1, ky + 3, hz + 1, 'studioDeep', 0);
      v.box(-1, ky - 3, hz, 1, ky, hz + 1, 'studioDeep', 0);
      v.box(-1, ky - 3, -hz - 1, 1, ky + 3, -hz, 'studioDeep', 0);

      // 3D U-shackle on top (pops open on right leg when unlocked/bypassed!)
      const shackleTop = 2 + bodyH + 6;
      const sx = Math.max(3, hx - 2);
      v.box(-sx - 1, 2 + bodyH, -1, -sx + 1, shackleTop, 1, 'chrome');
      if (isUnlocked) {
        v.box(sx - 1, 2 + bodyH + 3, -1, sx + 1, shackleTop + 2, 1, 'chrome');
        v.box(-sx - 1, shackleTop, -1, sx + 1, shackleTop + 2, 1, 'chrome');
        v.box(sx - 1, 2 + bodyH + 1, -1, sx + 1, 2 + bodyH + 2, 1, 'coral', 1.45);
      } else {
        v.box(sx - 1, 2 + bodyH, -1, sx + 1, shackleTop, 1, 'chrome');
        v.box(-sx - 1, shackleTop, -1, sx + 1, shackleTop + 2, 1, 'chrome');
      }
      break;
    }

    case 'radar_dish': {
      const r = Math.max(4, Math.round((spec.width ?? 10) / 2));
      const mastH = Math.max(7, Math.round(spec.height ?? 10));

      v.box(-r, 0, -r, r, 2, r, 'iron');
      v.pillars(-3, 2, -3, 3, mastH, 3, 'steelDark');
      v.box(-2, mastH - 1, -2, 2, mastH + 1, 2, base);
      // Parabolic voxel dish bowl + glowing feed horn
      v.cone(0, mastH + 1, mastH + 5, 0, 2, r, 'steel', 0);
      v.ringAxis('y', 0, 0, mastH + 4, mastH + 6, r + 0.5, r - 1, accent, 1.4);
      v.box(-1, mastH + 3, -1, 1, mastH + 9, 1, 'chrome');
      v.box(-1, mastH + 9, -1, 1, mastH + 11, 1, accent, 1.5);
      break;
    }

    case 'custom_ops': {
      applyOps(v, spec.ops ?? [], spec.palette ?? {});
      break;
    }

    case 'logo_sign': {
      // Rendered directly via <VoxelLogo style="monument" />
      break;
    }
  }

  return v;
}

function getLogoMountOffsets(
  spec: VoxelStructureSpec,
  unit: number
): { y: number; zFront: number; zBack: number; defaultVoxSize: number } {
  switch (spec.kind) {
    case 'data_wall': {
      const h = Math.max(8, Math.round(spec.height ?? 12));
      const d = Math.max(2, Math.round(spec.depth ?? 3));
      const hz = Math.floor(d / 2);
      return {
        y: h * 0.52 * unit,
        zFront: (hz + 1.05) * unit,
        zBack: (-hz - 0.05) * unit,
        defaultVoxSize: unit * 0.56,
      };
    }
    case 'arch_gate': {
      const h = Math.max(10, Math.round(spec.height ?? 14));
      const d = Math.max(2, Math.round(spec.depth ?? 3));
      const hz = Math.floor(d / 2);
      return {
        y: (h - 0.4) * unit,
        zFront: (hz + 1.05) * unit,
        zBack: (-hz - 0.05) * unit,
        defaultVoxSize: unit * 0.42,
      };
    }
    case 'power_core': {
      const r = Math.max(3, Math.round((spec.width ?? 8) / 2));
      const h = Math.max(8, Math.round(spec.height ?? 16));
      return {
        y: h * 0.52 * unit,
        zFront: (r + 1.1) * unit,
        zBack: (-r - 0.1) * unit,
        defaultVoxSize: unit * 0.36,
      };
    }
    default: {
      const h = Math.max(8, Math.round(spec.height ?? 14));
      const d = Math.max(6, Math.round(spec.depth ?? 8));
      const hz = Math.floor(d / 2);
      return {
        y: h * 0.6 * unit,
        zFront: (hz + 0.08) * unit,
        zBack: (-hz - 0.08) * unit,
        defaultVoxSize: unit * 0.48,
      };
    }
  }
}

export interface VoxelStructureMeshProps {
  spec: VoxelStructureSpec;
  index?: number;
}

/**
 * Compiles and renders a single declarative `VoxelStructureSpec` with
 * deterministic spring pop-in animation, Lego top studs, and optional mounted logo plaques.
 */
export const VoxelStructureMesh: React.FC<VoxelStructureMeshProps> = ({
  spec,
  index = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const unit = spec.voxelSize ?? getWorldVoxelSize(spec.scaleClass ?? 'medium');
  const legoStuds = spec.legoStuds ?? true;

  const geometry = useMemo(() => {
    if (spec.kind === 'logo_sign') return null;
    const vox = buildStructureVox(spec, 301 + index * 37);
    return buildVoxelGeometry(vox, {
      scale: unit,
      legoStuds,
      studStep: 2,
    });
  }, [spec, index, unit, legoStuds]);

  useEffect(() => {
    return () => {
      geometry?.dispose();
    };
  }, [geometry]);

  const mat = useMemo(() => getVoxelMaterialForLayer(0), []);

  const delay = spec.delayFrames ?? 0;
  const pop =
    delay > 0
      ? spring({
          frame: Math.max(0, frame - delay),
          fps,
          config: { damping: 12, stiffness: 180, mass: 0.9 },
        })
      : 1;

  if (delay > 0 && (frame < delay || pop <= 0.01)) {
    return null;
  }

  if (spec.kind === 'logo_sign' && spec.logo) {
    return (
      <VoxelLogo
        preset={spec.logo}
        position={spec.position}
        rotationY={spec.rotationY ?? 0}
        voxelSize={spec.logoVoxelSize ?? unit * 0.72}
        style="monument"
        doubleSided
        delayFrames={delay}
      />
    );
  }

  const mount = spec.logo ? getLogoMountOffsets(spec, unit) : null;
  const face = spec.logoFace ?? 'front';

  return (
    <group
      position={spec.position}
      rotation={[0, spec.rotationY ?? 0, 0]}
      scale={[pop, pop, pop]}
    >
      {geometry ? (
        <mesh
          geometry={geometry}
          material={mat}
          castShadow
          receiveShadow
        />
      ) : null}

      {spec.logo && mount && (face === 'front' || face === 'both') ? (
        <VoxelLogo
          preset={spec.logo}
          position={[0, mount.y, mount.zFront]}
          voxelSize={spec.logoVoxelSize ?? mount.defaultVoxSize}
          style="wall_plaque"
          doubleSided={false}
        />
      ) : null}

      {spec.logo && mount && (face === 'back' || face === 'both') ? (
        <VoxelLogo
          preset={spec.logo}
          position={[0, mount.y, mount.zBack]}
          rotationY={Math.PI}
          voxelSize={spec.logoVoxelSize ?? mount.defaultVoxSize}
          style="wall_plaque"
          doubleSided={false}
        />
      ) : null}
    </group>
  );
};

export interface VoxelPacketStreamSpec {
  id: string;
  points: Array<[number, number, number]>;
  color?: VoxelColor;
  count?: number;
  cycleFrames?: number;
  blockSize?: number;
  reverse?: boolean;
  delayFrames?: number;
}

/**
 * Deterministic stream of glowing Lego/voxel data blocks gliding along a
 * 3D `CatmullRomCurve3` corridor or conduit path.
 */
export const VoxelDataBlockStream: React.FC<{ stream: VoxelPacketStreamSpec }> = ({
  stream,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const color = stream.color ?? 'cyan';
  const count = Math.max(1, stream.count ?? 4);
  const cycleFrames = Math.max(12, stream.cycleFrames ?? 75);
  const blockSize = stream.blockSize ?? 0.36;
  const delay = stream.delayFrames ?? 0;

  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        stream.points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
        false,
        'centripetal',
        0.5
      ),
    [stream.points]
  );

  const blockGeo = useMemo(() => {
    const v = new Vox(777);
    v.box(0, 0, 0, 2, 1, 2, color, 1.45);
    return buildVoxelGeometry(v, {
      scale: blockSize * 0.5,
      legoStuds: true,
      studStep: 1,
      jitter: 0,
      ao: false,
    });
  }, [color, blockSize]);

  useEffect(() => {
    return () => {
      blockGeo.dispose();
    };
  }, [blockGeo]);

  const mat = useMemo(() => getVoxelMaterialForLayer(1), []);

  const enter = spring({
    frame: Math.max(0, frame - delay),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  if (frame < delay || enter <= 0.01) return null;

  return (
    <group>
      {Array.from({ length: count }).map((_, idx) => {
        const phase = idx / count;
        const rawU = (((frame - delay) / cycleFrames) + phase) % 1;
        const u = stream.reverse ? 1 - rawU : rawU;
        const clampedU = Math.max(0.002, Math.min(0.998, u));
        const pos = curve.getPointAt(clampedU);
        const tan = curve.getTangentAt(clampedU);
        const yaw = Math.atan2(tan.x, tan.z);
        const bob = Math.sin(((frame - delay) / fps) * 6 + idx * 1.4) * 0.06;
        const pulse = enter * (0.94 + Math.sin(((frame - delay) / fps) * 7 + idx) * 0.06);

        return (
          <mesh
            key={`${stream.id}-${idx}`}
            geometry={blockGeo}
            material={mat}
            position={[pos.x - blockSize * 0.5, pos.y + bob, pos.z - blockSize * 0.5]}
            rotation={[0, yaw, 0]}
            scale={[pulse, pulse, pulse]}
          />
        );
      })}
    </group>
  );
};
