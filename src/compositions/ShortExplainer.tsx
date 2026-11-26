import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  Series,
  staticFile,
  useVideoConfig,
} from 'remotion';
import { z } from 'zod';
import { computeContinuousWorldMeta } from '../components';
import { DynamicScene } from '../scenes/DynamicScene';
import {
  getAudioManifestByStoryboardId,
  getStoryboardById,
} from '../storyboards/registry';
import type {
  AudioManifest,
  Language,
  ShortClipSpec,
  Storyboard,
  StoryboardScene,
} from '../types/storyboard';

/** Tighter inter-scene padding (0.15s vs 0.40s in 16:9) for high-retention Shorts pacing */
export const SHORT_TRANSITION_PAD_SEC = 0.15;

export const shortExplainerSchema = z.object({
  storyboardId: z.string(),
  shortId: z.string(),
  language: z.enum(['en', 'es']),
  showSubtitles: z.boolean(),
  enableAudio: z.boolean(),
  enableSfx: z.boolean(),
});

export type ShortExplainerProps = z.infer<typeof shortExplainerSchema> & {
  storyboard?: Storyboard;
};

/**
 * Computes snappy per-scene frame duration for a Short clip by reading the cached
 * language audio duration from `audio-manifest.json` + `0.15s` tight padding.
 */
export function computeShortSceneFrames(
  scene: StoryboardScene,
  manifest: AudioManifest | undefined,
  language: Language,
  fps: number
): number {
  const manifestScene = manifest?.scenes[scene.id];
  const langTrack = manifestScene?.[language];
  if (langTrack && langTrack.durationSec > 0) {
    return Math.max(1, Math.ceil((langTrack.durationSec + SHORT_TRANSITION_PAD_SEC) * fps));
  }
  if (manifestScene?.durationInFrames && manifestScene.durationInFrames > 0) {
    return Math.max(1, manifestScene.durationInFrames - Math.round(0.25 * fps));
  }
  return Math.max(1, Math.round(scene.durationSeconds * fps));
}

export function computeShortTotalFrames(
  storyboard: Storyboard,
  shortSpec: ShortClipSpec,
  manifest: AudioManifest | undefined,
  language: Language
): number {
  const sceneById = new Map(storyboard.scenes.map((s) => [s.id, s]));
  return shortSpec.sceneIds.reduce((sum, id) => {
    const scene = sceneById.get(id);
    if (!scene) return sum;
    return sum + computeShortSceneFrames(scene, manifest, language, storyboard.fps);
  }, 0);
}

/**
 * Native 1080×1920 (9:16) Vertical Shorts / Reels composition.
 * Reuses cached per-scene `.wav` audio files and word timings (0 extra TTS API calls).
 */
export const ShortExplainer: React.FC<ShortExplainerProps> = ({
  storyboardId,
  shortId,
  language = 'en',
  showSubtitles = true,
  enableAudio = true,
  enableSfx = true,
  storyboard: storyboardOverride,
}) => {
  const { fps } = useVideoConfig();
  const storyboard = storyboardOverride ?? getStoryboardById(storyboardId);
  const manifest = getAudioManifestByStoryboardId(storyboard.id);
  const lang = language as Language;

  const shortSpec =
    storyboard.shorts?.find((s) => s.id === shortId) ?? storyboard.shorts?.[0];

  if (!shortSpec) {
    return null;
  }

  const sceneById = new Map(storyboard.scenes.map((s) => [s.id, s]));
  const selectedScenes = shortSpec.sceneIds
    .map((id) => sceneById.get(id))
    .filter((s): s is StoryboardScene => Boolean(s));

  let sceneStartFrame = 0;
  const scheduledSfx: Array<{
    key: string;
    from: number;
    src: string;
    volume: number;
  }> = [];

  const sceneEntries = selectedScenes.map((scene, idx) => {
    const durationInFrames = computeShortSceneFrames(scene, manifest, lang, fps);
    const startFrame = sceneStartFrame;
    const effectiveScene: StoryboardScene = {
      ...scene,
      durationSeconds: durationInFrames / fps,
    };

    for (let i = 0; i < scene.sfxCues.length; i++) {
      const cue = scene.sfxCues[i];
      if (cue.offsetSeconds * fps < durationInFrames) {
        scheduledSfx.push({
          key: `${shortId}-${scene.id}-${cue.name}-${i}`,
          from: Math.max(0, startFrame + Math.round(cue.offsetSeconds * fps)),
          src: `sfx/${cue.name}.wav`,
          volume: cue.volume ?? 0.32,
        });
      }
    }

    const trackEntry = manifest?.scenes[scene.id]?.[lang];
    const sceneWords =
      trackEntry?.words && trackEntry.words.length > 0
        ? trackEntry.words.map((w) => ({
            word: w.word,
            startSec: startFrame / fps + w.startSec,
            endSec: startFrame / fps + w.endSec,
          }))
        : undefined;

    const sceneAmplitudes =
      trackEntry?.frameAmplitudes && trackEntry.frameAmplitudes.length > 0
        ? trackEntry.frameAmplitudes
        : undefined;

    sceneStartFrame += durationInFrames;
    return {
      scene: effectiveScene,
      idx,
      startFrame,
      durationInFrames,
      audioFile: trackEntry?.audioFile,
      sceneWords,
      sceneAmplitudes,
    };
  });

  const continuityMeta = computeContinuousWorldMeta(sceneEntries);
  const hookTitle = shortSpec.hookTitle[lang];

  return (
    <AbsoluteFill>
      {/* Timed UI/Editorial SFX */}
      {enableSfx
        ? scheduledSfx.map((sfx) => (
            <Sequence
              key={sfx.key}
              from={sfx.from}
              durationInFrames={Math.round(fps * 1.1)}
              name={`sfx:${sfx.src}`}
            >
              <Audio src={staticFile(sfx.src)} volume={sfx.volume} />
            </Sequence>
          ))
        : null}

      {/* Snappy 9:16 Vertical Timeline Reusing Cached Per-Scene Audio */}
      <Series>
        {sceneEntries.map(
          ({
            scene,
            idx,
            startFrame,
            durationInFrames,
            audioFile,
            sceneWords,
            sceneAmplitudes,
          }) => (
            <Series.Sequence
              key={scene.id}
              durationInFrames={durationInFrames}
              name={`${scene.id} (9:16)`}
            >
              {enableAudio && audioFile ? (
                <Audio src={staticFile(audioFile)} volume={1} />
              ) : null}

              <DynamicScene
                scene={scene}
                sceneIndex={idx}
                totalScenes={selectedScenes.length}
                language={lang}
                showSubtitles={showSubtitles}
                sceneStartSec={startFrame / fps}
                subtitleWords={sceneWords}
                sceneAmplitudes={sceneAmplitudes}
                isVertical
                hookTitle={hookTitle}
                disableEnterTransition={continuityMeta[idx]?.disableEnterTransition}
                disableExitTransition={continuityMeta[idx]?.disableExitTransition}
                contiguousFrameOffset={continuityMeta[idx]?.contiguousFrameOffset}
                contiguousTotalFrames={continuityMeta[idx]?.contiguousTotalFrames}
              />
            </Series.Sequence>
          )
        )}
      </Series>
    </AbsoluteFill>
  );
};
