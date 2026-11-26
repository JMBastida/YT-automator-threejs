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
  getTimingsByStoryboardId,
} from '../storyboards/registry';
import type { Language, Storyboard } from '../types/storyboard';

export const techExplainerSchema = z.object({
  storyboardId: z.string(),
  language: z.enum(['en', 'es']),
  showSubtitles: z.boolean(),
  enableAudio: z.boolean(),
  enableSfx: z.boolean(),
});

export type TechExplainerProps = z.infer<typeof techExplainerSchema> & {
  storyboard?: Storyboard;
};

export const TechExplainer: React.FC<TechExplainerProps> = ({
  storyboardId,
  language = 'en',
  showSubtitles = true,
  enableAudio = true,
  enableSfx = true,
  storyboard: storyboardOverride,
}) => {
  const { fps } = useVideoConfig();
  const storyboard = storyboardOverride ?? getStoryboardById(storyboardId);
  const manifest = getAudioManifestByStoryboardId(storyboard.id);
  const timings = getTimingsByStoryboardId(storyboard.id);
  const lang = language as Language;
  const fallbackAudioRelPath = storyboard.audioTracks?.[lang];
  const fallbackFrameAmplitudes = timings?.frameAmplitudes?.[lang];
  const fallbackSceneCues = timings?.[lang];

  const hasPerSceneAudio =
    Boolean(manifest) &&
    storyboard.scenes.some((s) => Boolean(manifest?.scenes[s.id]?.[lang]?.audioFile));

  let sceneStartFrame = 0;
  const scheduledSfx: Array<{
    key: string;
    from: number;
    src: string;
    volume: number;
  }> = [];

  const sceneEntries = storyboard.scenes.map((scene, idx) => {
    const manifestScene = manifest?.scenes[scene.id];
    const durationInFrames =
      manifestScene?.durationInFrames && manifestScene.durationInFrames > 0
        ? manifestScene.durationInFrames
        : Math.max(1, Math.round(scene.durationSeconds * fps));
    const startFrame = sceneStartFrame;
    const effectiveScene =
      Math.abs(durationInFrames / fps - scene.durationSeconds) > 0.01
        ? { ...scene, durationSeconds: durationInFrames / fps }
        : scene;

    for (let i = 0; i < scene.sfxCues.length; i++) {
      const cue = scene.sfxCues[i];
      scheduledSfx.push({
        key: `${scene.id}-${cue.name}-${i}`,
        from: Math.max(0, startFrame + Math.round(cue.offsetSeconds * fps)),
        src: `sfx/${cue.name}.wav`,
        volume: cue.volume ?? 0.35,
      });
    }

    const trackEntry = manifestScene?.[lang];
    const cue = fallbackSceneCues?.find((c) => c.sceneId === scene.id);

    // Offset relative scene word timestamps to global composition seconds when reading from manifest
    const sceneWords =
      trackEntry?.words && trackEntry.words.length > 0
        ? trackEntry.words.map((w) => ({
            word: w.word,
            startSec: startFrame / fps + w.startSec,
            endSec: startFrame / fps + w.endSec,
          }))
        : cue?.words;

    const sceneAmplitudes =
      trackEntry?.frameAmplitudes && trackEntry.frameAmplitudes.length > 0
        ? trackEntry.frameAmplitudes
        : fallbackFrameAmplitudes
          ? fallbackFrameAmplitudes.slice(startFrame, startFrame + durationInFrames)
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

  return (
    <AbsoluteFill>
      {/* Fallback monolithic audio track if no per-scene audio-manifest exists */}
      {enableAudio && !hasPerSceneAudio && fallbackAudioRelPath ? (
        <Audio src={staticFile(fallbackAudioRelPath)} volume={1} />
      ) : null}

      {/* Synthesized UI/Editorial SFX Cues */}
      {enableSfx
        ? scheduledSfx.map((sfx) => (
            <Sequence
              key={sfx.key}
              from={sfx.from}
              durationInFrames={Math.round(fps * 1.2)}
              name={`sfx:${sfx.src}`}
            >
              <Audio src={staticFile(sfx.src)} volume={sfx.volume} />
            </Sequence>
          ))
        : null}

      {/* Shared Visual Timeline with Per-Scene Audio Clips */}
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
              name={`${scene.id} (${scene.type})`}
            >
              {enableAudio && hasPerSceneAudio && audioFile ? (
                <Audio src={staticFile(audioFile)} volume={1} />
              ) : null}

              <DynamicScene
                scene={scene}
                sceneIndex={idx}
                totalScenes={storyboard.scenes.length}
                language={language}
                showSubtitles={showSubtitles}
                sceneStartSec={startFrame / fps}
                subtitleWords={sceneWords}
                sceneAmplitudes={sceneAmplitudes}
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
