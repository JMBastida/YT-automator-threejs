import React from 'react';
import { interpolate, useVideoConfig } from 'remotion';
import type { WorldCameraState } from './WorldCamera';

export interface ContinuousWorldStageProps {
  /** Unified world coordinate width (default 3840) */
  worldWidth?: number;
  /** Unified world coordinate height (default 2160) */
  worldHeight?: number;
  /** Current deterministic focal point & zoom in world space */
  camera: WorldCameraState;
  /** Native 1080×1920 vertical Shorts/Reels mode */
  isVertical?: boolean;
  /** Optional 0.85x subtle parallax blueprint / silhouette layer */
  backgroundLayer?: React.ReactNode;
  /** Main 1.0x cutaway architecture, rooms, pipes & procedural actors */
  children: React.ReactNode;
  /** Optional 1.05x foreground pipes / atmospheric sparks layer */
  foregroundLayer?: React.ReactNode;
}

/**
 * Large unified 2D canvas (default 3840×2160) with 3 deterministic parallax planes
 * (`0.85x` background, `1.0x` midground, `1.05x` foreground) and exact focal centering.
 *
 * When `isVertical={true}` (1080×1920 Shorts/Reels):
 * - Automatically adapts zoom scale so both close-up rooms and wide 3840px building
 *   reveals fit cleanly without horizontal clipping.
 * - Applies a `-120px` Y safe-zone bias (and `-34px` X right-button clearance) so the
 *   tracked subject stays centered above `ViralCaptions` and the bottom `360px` UI.
 */
export const ContinuousWorldStage: React.FC<ContinuousWorldStageProps> = ({
  worldWidth = 3840,
  worldHeight = 2160,
  camera,
  isVertical = false,
  backgroundLayer,
  children,
  foregroundLayer,
}) => {
  const { width, height } = useVideoConfig();

  // Smoothly adapt zoom for 1080px vertical width:
  // Wide shots (zoom ~0.48) scale by ~0.52 so all 3840px fit in 1080px (~998px);
  // Close-up tracking shots (zoom >= 1.05) scale by ~0.76 for crisp close framing.
  const verticalZoomMultiplier = interpolate(
    camera.zoom,
    [0.46, 1.1],
    [0.52, 0.76],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  );

  const effectiveZoom = isVertical
    ? camera.zoom * verticalZoomMultiplier
    : camera.zoom;

  // Screen-space anchor where `(camera.x, camera.y)` lands:
  // In 9:16: -120px Y bias above center + -34px X bias away from right 140px UI icons.
  const anchorX = isVertical ? width / 2 - 34 : width / 2;
  const anchorY = isVertical ? height / 2 - 120 : height / 2 - 16;

  const worldCenterX = worldWidth / 2;
  const worldCenterY = worldHeight / 2;

  const layerTransform = (parallaxFactor: number): string => {
    const camX = worldCenterX + (camera.x - worldCenterX) * parallaxFactor;
    const camY = worldCenterY + (camera.y - worldCenterY) * parallaxFactor;
    const tx = anchorX - camX * effectiveZoom;
    const ty = anchorY - camY * effectiveZoom;
    return `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${effectiveZoom.toFixed(
      4
    )})`;
  };

  const layerBaseStyle: React.CSSProperties = {
    position: 'absolute',
    left: 0,
    top: 0,
    width: worldWidth,
    height: worldHeight,
    transformOrigin: '0 0',
    willChange: 'transform',
    pointerEvents: 'none',
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
      }}
    >
      {backgroundLayer ? (
        <div style={{ ...layerBaseStyle, transform: layerTransform(0.85) }}>
          {backgroundLayer}
        </div>
      ) : null}

      <div style={{ ...layerBaseStyle, transform: layerTransform(1.0) }}>
        {children}
      </div>

      {foregroundLayer ? (
        <div style={{ ...layerBaseStyle, transform: layerTransform(1.05) }}>
          {foregroundLayer}
        </div>
      ) : null}
    </div>
  );
};
