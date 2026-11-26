import type { VoxelAppearance } from '../components/three/voxel/VoxelCharacter';

export interface VoxelCharacterPreset {
  id: string;
  displayName: string;
  notes?: string;
  seed?: number;
  appearance: Partial<VoxelAppearance>;
}

/**
 * Automatically discovers every `*.json` character preset in `src/characters/`
 * via Webpack `require.context` (matching `src/storyboards/registry.ts`).
 */
const presetContext = require.context('.', false, /\.json$/);

export const CHARACTER_PRESETS: VoxelCharacterPreset[] = presetContext
  .keys()
  .sort()
  .map((key) => {
    const mod = presetContext<VoxelCharacterPreset | { default: VoxelCharacterPreset }>(key);
    return 'default' in mod ? mod.default : mod;
  });

export const CHARACTER_PRESET_BY_ID: Record<string, VoxelCharacterPreset> =
  Object.fromEntries(CHARACTER_PRESETS.map((p) => [p.id, p]));

export function getCharacterPreset(
  id: string | undefined
): VoxelCharacterPreset | undefined {
  if (!id) return undefined;
  return CHARACTER_PRESET_BY_ID[id];
}
