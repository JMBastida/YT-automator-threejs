import React, { useEffect, useMemo } from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getLogoPreset, type VoxelLogoPreset } from '../../../logos/registry';
import {
  buildVoxelGeometry,
  getVoxelMaterialForLayer,
  Vox,
} from './voxCore';

export type VoxelLogoStyle = 'wall_plaque' | 'monument' | 'floating';

export interface VoxelLogoProps {
  /** Logo preset ID from `src/logos/*.json` (e.g. 'nvidia', 'google', 'openai', 'tsmc') */
  preset: string;
  position?: [number, number, number];
  rotationY?: number;
  /** World size per logo voxel (default: 0.11 for wall plaques, 0.16 for monuments) */
  voxelSize?: number;
  style?: VoxelLogoStyle;
  doubleSided?: boolean;
  delayFrames?: number;
}

function buildLogoVox(
  logo: VoxelLogoPreset,
  style: VoxelLogoStyle,
  doubleSided: boolean
): Vox {
  const v = new Vox(881);
  const rows = logo.grid;
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length), 1);

  const halfW = Math.floor(w / 2);
  const pad = style === 'floating' ? 0 : 1;
  const xMin = -halfW - pad;
  const xMax = xMin + w + pad * 2;
  const backing = logo.backingColor ?? '#131823';
  const backingEmit = logo.backingEmit ?? 0;
  const border = logo.borderColor ?? logo.brandColor;

  if (style === 'wall_plaque') {
    const yOff = -Math.floor(h / 2);
    const yMin = yOff - pad;
    const yMax = yOff + h + pad;

    // Backing slab + subtle border frame
    v.box(xMin, yMin, 0, xMax, yMax, 1, border);
    v.box(xMin + 1, yMin + 1, 0, xMax - 1, yMax - 1, 1, backing, backingEmit);

    for (let r = 0; r < h; r++) {
      const row = rows[r];
      const vy = yOff + (h - 1 - r);
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        const entry = logo.palette[ch];
        if (!entry) continue;
        const vx = -halfW + c;
        v.put(vx, vy, 1, entry.color, entry.emit ?? 0.9);
      }
    }
    return v;
  }

  if (style === 'monument') {
    const basePlinthH = 2;
    const pillarH = 4;
    const panelBottom = basePlinthH + pillarH;
    const yMin = panelBottom;
    const yMax = panelBottom + h + pad * 2;

    // Stepped plinth base
    v.box(xMin - 1, 0, -2, xMax + 1, 1, 3, 'iron');
    v.box(xMin, 1, -1, xMax, basePlinthH, 2, 'steelDark');
    // Twin support pillars
    v.box(xMin + 1, basePlinthH, 0, xMin + 3, panelBottom + 1, 1, 'steel');
    v.box(xMax - 3, basePlinthH, 0, xMax - 1, panelBottom + 1, 1, 'steel');
    // Framed panel
    v.box(xMin, yMin, -1, xMax, yMax, 2, border);
    v.box(xMin + 1, yMin + 1, -1, xMax - 1, yMax - 1, 2, backing, backingEmit);

    for (let r = 0; r < h; r++) {
      const row = rows[r];
      const vy = panelBottom + pad + (h - 1 - r);
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        const entry = logo.palette[ch];
        if (!entry) continue;
        const vx = -halfW + c;
        v.put(vx, vy, 2, entry.color, entry.emit ?? 0.95);
        if (doubleSided) {
          v.put(vx, vy, -2, entry.color, entry.emit ?? 0.95);
        }
      }
    }
    return v;
  }

  // 'floating': double-depth bare 3D voxel emblem
  const yOff = -Math.floor(h / 2);
  for (let r = 0; r < h; r++) {
    const row = rows[r];
    const vy = yOff + (h - 1 - r);
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      const entry = logo.palette[ch];
      if (!entry) continue;
      const vx = -halfW + c;
      v.box(vx, vy, -1, vx + 1, vy + 1, 1, entry.color, entry.emit ?? 1.0);
    }
  }
  return v;
}

/**
 * Renders a 3D Lego/voxel brand logo loaded from `src/logos/*.json`.
 */
export const VoxelLogo: React.FC<VoxelLogoProps> = ({
  preset,
  position = [0, 0, 0],
  rotationY = 0,
  voxelSize,
  style = 'wall_plaque',
  doubleSided = true,
  delayFrames = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logo = getLogoPreset(preset);
  const gridWidth = logo ? Math.max(...logo.grid.map((r) => r.length), 12) : 14;
  const widthScale = 14 / gridWidth;
  const baseUnit = voxelSize ?? (style === 'monument' ? 0.16 : 0.11);
  const unit = baseUnit * widthScale;

  const geometry = useMemo(() => {
    if (!logo) return null;
    const vox = buildLogoVox(logo, style, doubleSided);
    return buildVoxelGeometry(vox, {
      scale: unit,
      legoStuds: style === 'monument',
      studStep: 2,
      jitter: 0.02,
    });
  }, [logo, style, doubleSided, unit]);

  useEffect(() => {
    return () => {
      geometry?.dispose();
    };
  }, [geometry]);

  const mat = useMemo(() => getVoxelMaterialForLayer(1), []);

  if (!logo || !geometry) return null;

  const enter =
    delayFrames > 0
      ? spring({
          frame: Math.max(0, frame - delayFrames),
          fps,
          config: { damping: 13, stiffness: 185 },
        })
      : 1;

  if (delayFrames > 0 && (frame < delayFrames || enter <= 0.01)) {
    return null;
  }

  const floatY =
    style === 'floating' ? Math.sin((frame / fps) * 2.4) * 0.14 : 0;

  return (
    <mesh
      geometry={geometry}
      material={mat}
      position={[position[0], position[1] + floatY, position[2]]}
      rotation={[0, rotationY, 0]}
      scale={[enter, enter, enter]}
      castShadow
      receiveShadow
    />
  );
};
