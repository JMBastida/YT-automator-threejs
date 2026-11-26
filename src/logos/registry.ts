export interface VoxelLogoPaletteEntry {
  color: string;
  emit?: number;
}

export interface VoxelLogoPreset {
  id: string;
  displayName: string;
  brandColor: string;
  backingColor?: string;
  backingEmit?: number;
  borderColor?: string;
  /** Pixel-art rows from top to bottom; '.' renders backing/transparent */
  grid: string[];
  /** Maps single-char grid symbols to voxel color & emissive strength */
  palette: Record<string, VoxelLogoPaletteEntry>;
}

/**
 * Automatically discovers every `*.json` logo preset in `src/logos/`
 * via Webpack's `require.context` (matching `src/characters/` and `src/storyboards/`).
 */
const logoContext = require.context('.', false, /\.json$/);

export const LOGO_PRESETS: VoxelLogoPreset[] = logoContext
  .keys()
  .sort()
  .map((key) => {
    const mod = logoContext<VoxelLogoPreset | { default: VoxelLogoPreset }>(key);
    return 'default' in mod ? mod.default : mod;
  });

export const LOGO_PRESET_BY_ID: Record<string, VoxelLogoPreset> =
  Object.fromEntries(LOGO_PRESETS.map((p) => [p.id, p]));

export function getLogoPreset(id: string | undefined): VoxelLogoPreset | undefined {
  if (!id) return undefined;
  return LOGO_PRESET_BY_ID[id.toLowerCase()];
}
