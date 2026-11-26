import type {
  AudioManifest,
  Storyboard,
  TimingsBundle,
} from '../types/storyboard';

/**
 * Automatically discovers every `*.json` storyboard dropped into `src/storyboards/`
 * via Webpack's `require.context` (used by Remotion Studio and Remotion Bundler).
 * Adding a new JSON file automatically registers `<slug>-EN` and `<slug>-ES`.
 */
const storyboardContext = require.context('.', false, /\.json$/);

/**
 * Discovers generated timing & lip-sync amplitude bundles (`<slug>-timings.json`)
 * inside `public/subtitles/` so Remotion renders frame-accurate subtitles and mouth movement.
 */
const timingsContext = require.context(
  '../../public/subtitles',
  false,
  /-timings\.json$/
);

/**
 * Discovers per-scene audio manifests (`public/audio/<slug>/audio-manifest.json`)
 * for per-scene audio playback and automatic scene duration synchronization.
 */
const audioManifestContext = require.context(
  '../../public/audio',
  true,
  /audio-manifest\.json$/
);

export const STORYBOARDS: Storyboard[] = storyboardContext
  .keys()
  .sort()
  .map((key) => {
    const mod = storyboardContext<Storyboard | { default: Storyboard }>(key);
    return 'default' in mod ? mod.default : mod;
  });

export const STORYBOARD_BY_ID: Record<string, Storyboard> = Object.fromEntries(
  STORYBOARDS.map((sb) => [sb.id, sb])
);

export const TIMINGS_BY_STORYBOARD_ID: Record<string, TimingsBundle> =
  Object.fromEntries(
    timingsContext.keys().map((key) => {
      const slug = key.replace(/^\.\//, '').replace(/-timings\.json$/, '');
      const mod = timingsContext<TimingsBundle | { default: TimingsBundle }>(
        key
      );
      return [slug, 'default' in mod ? mod.default : mod];
    })
  );

export const MANIFEST_BY_STORYBOARD_ID: Record<string, AudioManifest> =
  Object.fromEntries(
    audioManifestContext.keys().map((key) => {
      const mod = audioManifestContext<AudioManifest | { default: AudioManifest }>(
        key
      );
      const manifest = 'default' in mod ? mod.default : mod;
      return [manifest.storyboardId, manifest];
    })
  );

export function getStoryboardById(id: string): Storyboard {
  const found = STORYBOARD_BY_ID[id];
  if (!found) {
    const fallback = STORYBOARDS[0];
    if (!fallback) {
      throw new Error('No storyboard JSON files found in src/storyboards/.');
    }
    return fallback;
  }
  return found;
}

export function getTimingsByStoryboardId(
  id: string
): TimingsBundle | undefined {
  return TIMINGS_BY_STORYBOARD_ID[id];
}

export function getAudioManifestByStoryboardId(
  id: string
): AudioManifest | undefined {
  return MANIFEST_BY_STORYBOARD_ID[id];
}
