import React from 'react';
import { Composition } from 'remotion';
import { ContinuousWorldDemo } from './compositions/ContinuousWorldDemo';
import {
  computeShortTotalFrames,
  ShortExplainer,
  shortExplainerSchema,
} from './compositions/ShortExplainer';
import {
  TechExplainer,
  techExplainerSchema,
} from './compositions/TechExplainer';
import { ThreeToonDemo } from './compositions/ThreeToonDemo';
import { VoxelWorldDemo } from './compositions/VoxelWorldDemo';
import {
  getAudioManifestByStoryboardId,
  STORYBOARDS,
} from './storyboards/registry';

/**
 * Automatically registers:
 * 1. Main 16:9 compositions (`<CompPrefix>-EN` and `<CompPrefix>-ES`) for every storyboard JSON.
 * 2. Native 9:16 vertical Shorts/Reels compositions (`<CompPrefix>-<ShortId>-EN` and
 *    `<CompPrefix>-<ShortId>-ES` at 1080×1920, 30fps) for every entry in `storyboard.shorts`,
 *    reusing cached per-scene `.wav` files with 0 extra TTS calls.
 */
export const RemotionRoot: React.FC = () => {
  return (
    <>
      {STORYBOARDS.map((storyboard) => {
        const manifest = getAudioManifestByStoryboardId(storyboard.id);
        const totalDurationInFrames = storyboard.scenes.reduce((sum, scene) => {
          const manifestFrames = manifest?.scenes[scene.id]?.durationInFrames;
          const sceneFrames =
            manifestFrames && manifestFrames > 0
              ? manifestFrames
              : Math.max(1, Math.round(scene.durationSeconds * storyboard.fps));
          return sum + sceneFrames;
        }, 0);

        const compPrefix = storyboard.compositionPrefix ?? storyboard.id;

        return (
          <React.Fragment key={storyboard.id}>
            <Composition
              id={`${compPrefix}-EN`}
              component={TechExplainer}
              durationInFrames={totalDurationInFrames}
              fps={storyboard.fps}
              width={storyboard.width}
              height={storyboard.height}
              schema={techExplainerSchema}
              defaultProps={{
                storyboardId: storyboard.id,
                language: 'en',
                showSubtitles: true,
                enableAudio: true,
                enableSfx: true,
              }}
            />
            <Composition
              id={`${compPrefix}-ES`}
              component={TechExplainer}
              durationInFrames={totalDurationInFrames}
              fps={storyboard.fps}
              width={storyboard.width}
              height={storyboard.height}
              schema={techExplainerSchema}
              defaultProps={{
                storyboardId: storyboard.id,
                language: 'es',
                showSubtitles: true,
                enableAudio: true,
                enableSfx: true,
              }}
            />

            {(storyboard.shorts ?? []).map((shortSpec) => {
              const enFrames = Math.max(
                1,
                computeShortTotalFrames(storyboard, shortSpec, manifest, 'en')
              );
              const esFrames = Math.max(
                1,
                computeShortTotalFrames(storyboard, shortSpec, manifest, 'es')
              );

              return (
                <React.Fragment key={`${storyboard.id}-${shortSpec.id}`}>
                  <Composition
                    id={`${compPrefix}-${shortSpec.id}-EN`}
                    component={ShortExplainer}
                    durationInFrames={enFrames}
                    fps={storyboard.fps}
                    width={1080}
                    height={1920}
                    schema={shortExplainerSchema}
                    defaultProps={{
                      storyboardId: storyboard.id,
                      shortId: shortSpec.id,
                      language: 'en',
                      showSubtitles: true,
                      enableAudio: true,
                      enableSfx: true,
                    }}
                  />
                  <Composition
                    id={`${compPrefix}-${shortSpec.id}-ES`}
                    component={ShortExplainer}
                    durationInFrames={esFrames}
                    fps={storyboard.fps}
                    width={1080}
                    height={1920}
                    schema={shortExplainerSchema}
                    defaultProps={{
                      storyboardId: storyboard.id,
                      shortId: shortSpec.id,
                      language: 'es',
                      showSubtitles: true,
                      enableAudio: true,
                      enableSfx: true,
                    }}
                  />
                </React.Fragment>
              );
            })}
          </React.Fragment>
        );
      })}

      {/* Standalone 6s Stylized 3D Toon Engine Verification Demos (0 TTS API calls) */}
      <Composition
        id="ThreeToonDemo-16x9"
        component={ThreeToonDemo}
        durationInFrames={180}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          isVertical: false,
          language: 'en',
        }}
      />
      <Composition
        id="ThreeToonDemo-9x16"
        component={ThreeToonDemo}
        durationInFrames={180}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          isVertical: true,
          language: 'en',
        }}
      />

      {/* Standalone 8s Continuous 2D World + Path-Tracking Camera Demos (0 TTS API calls) */}
      <Composition
        id="ContinuousWorldDemo-16x9"
        component={ContinuousWorldDemo}
        durationInFrames={240}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          isVertical: false,
          language: 'en',
        }}
      />
      <Composition
        id="ContinuousWorldDemo-9x16"
        component={ContinuousWorldDemo}
        durationInFrames={240}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          isVertical: true,
          language: 'en',
        }}
      />

      {/* Standalone 6s Procedural Voxel/Lego 3D World Engine Demos (0 TTS API calls) */}
      <Composition
        id="VoxelWorldDemo-16x9"
        component={VoxelWorldDemo}
        durationInFrames={180}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          isVertical: false,
          language: 'en',
        }}
      />
      <Composition
        id="VoxelWorldDemo-9x16"
        component={VoxelWorldDemo}
        durationInFrames={180}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          isVertical: true,
          language: 'en',
        }}
      />
    </>
  );
};
