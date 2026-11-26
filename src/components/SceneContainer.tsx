import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { THEME } from '../styles/theme';
import type {
  AccentColor,
  CameraSpec,
  DiagramKind,
  Language,
  WordTimestamp,
} from '../types/storyboard';
import { CameraRig } from './CameraRig';
import { ViralCaptions } from './ViralCaptions';

export interface SceneContainerProps {
  children: React.ReactNode;
  sectionTag?: string;
  headline?: string;
  subheadline?: string;
  sceneIndex: number;
  totalScenes: number;
  durationInFrames: number;
  language: Language;
  subtitleText?: string;
  backgroundStyle?: 'dots' | 'grid';
  camera?: CameraSpec;
  compactHeader?: boolean;
  ambientAccent?: AccentColor;
  /** Native 9:16 vertical Shorts/Reels mode */
  isVertical?: boolean;
  /** Diagram kind passed through to CameraRig for smart vertical pan-tracking */
  diagramKind?: DiagramKind;
  /** Punchy viral top hook banner for Shorts/Reels */
  hookTitle?: string;
  /** Word timestamps for dynamic karaoke ViralCaptions in vertical mode */
  subtitleWords?: WordTimestamp[];
  /** Scene start time in seconds (global within the composition) */
  sceneStartSec?: number;
  /** Raw narration string fallback for ViralCaptions */
  narration?: string;
  /** Whether captions are enabled */
  showSubtitles?: boolean;
  /** Bypass 2D CSS CameraRig when children manage their own native 3D/WebGL viewport */
  bypass2DCameraRig?: boolean;
  /** Suppress opening fade/scale cut when continuing from same continuous `worldId` */
  disableEnterTransition?: boolean;
  /** Suppress closing fade/scale cut when continuing into same continuous `worldId` */
  disableExitTransition?: boolean;
}

export const SceneContainer: React.FC<SceneContainerProps> = ({
  children,
  sectionTag,
  sceneIndex,
  totalScenes,
  durationInFrames,
  language,
  subtitleText,
  backgroundStyle = 'dots',
  camera,
  ambientAccent = 'blue',
  isVertical = false,
  diagramKind,
  hookTitle,
  subtitleWords,
  sceneStartSec = 0,
  narration = '',
  showSubtitles = true,
  bypass2DCameraRig = false,
  disableEnterTransition = false,
  disableExitTransition = false,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  // Snappier transitions in Shorts mode (6 frames vs 12 frames)
  const transFrames = isVertical ? 6 : 12;

  const enterProgress = disableEnterTransition
    ? 1
    : interpolate(frame, [0, transFrames], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      });
  const exitProgress = disableExitTransition
    ? 0
    : interpolate(
        frame,
        [Math.max(0, durationInFrames - transFrames), durationInFrames],
        [0, 1],
        {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.in(Easing.cubic),
        }
      );

  const sceneOpacity = Math.min(enterProgress, 1 - exitProgress);
  const transitionScale =
    interpolate(enterProgress, [0, 1], [0.97, 1]) *
    interpolate(exitProgress, [0, 1], [1, 1.035]);

  const progressPct = Math.min(
    1,
    (sceneIndex + frame / Math.max(1, durationInFrames)) / Math.max(1, totalScenes)
  );

  const glowColor = THEME.accents[ambientAccent].main;

  const hookPop = isVertical
    ? spring({
        frame: Math.max(0, frame - 2),
        fps,
        config: { damping: 13, stiffness: 190 },
      })
    : 1;

  const isOpeningHook = isVertical && sceneIndex === 0;

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse 85% 75% at 50% ${isVertical ? '42%' : '48%'}, ${THEME.bgStudio} 0%, ${THEME.bg} 100%)`,
        fontFamily: THEME.fonts.sans,
        color: THEME.ink,
        overflow: 'hidden',
      }}
    >
      {/* Subtle colored studio key-light glow behind focal zone */}
      <div
        style={{
          position: 'absolute',
          left: isVertical ? '46%' : '50%',
          top: isVertical ? '40%' : '48%',
          width: isVertical ? 940 : 1200,
          height: isVertical ? 840 : 760,
          transform: 'translate(-50%, -50%)',
          borderRadius: '50%',
          background: `radial-gradient(circle, ${glowColor}20 0%, transparent 68%)`,
          pointerEvents: 'none',
        }}
      />

      {/* Subtle architectural coordinate grid / dot matrix */}
      <svg
        width={width}
        height={height}
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
        }}
      >
        <defs>
          {backgroundStyle === 'dots' ? (
            <pattern
              id={`bg-dots-${sceneIndex}-${isVertical ? 'v' : 'h'}`}
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="2" cy="2" r="1.4" fill="rgba(148, 163, 184, 0.14)" />
            </pattern>
          ) : (
            <pattern
              id={`bg-grid-${sceneIndex}-${isVertical ? 'v' : 'h'}`}
              width="64"
              height="64"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 64 0 L 0 0 0 64"
                fill="none"
                stroke={THEME.gridLine}
                strokeWidth="1"
              />
            </pattern>
          )}

          {/* Global subtle editorial film-grain texture */}
          <filter id={`film-grain-${sceneIndex}-${isVertical ? 'v' : 'h'}`}>
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.78"
              numOctaves="2"
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>

        <rect
          width={width}
          height={height}
          fill={`url(#bg-${backgroundStyle}-${sceneIndex}-${isVertical ? 'v' : 'h'})`}
        />
        <rect
          width={width}
          height={height}
          filter={`url(#film-grain-${sceneIndex}-${isVertical ? 'v' : 'h'})`}
          opacity="0.042"
        />
      </svg>

      {/* Full-bleed Camera-driven Stage */}
      <AbsoluteFill
        style={{
          opacity: sceneOpacity,
          transform: `scale(${transitionScale.toFixed(4)})`,
          transformOrigin: 'center center',
        }}
      >
        {bypass2DCameraRig ? (
          children
        ) : (
          <CameraRig
            durationInFrames={durationInFrames}
            camera={camera}
            isVertical={isVertical}
            diagramKind={diagramKind}
          >
            {children}
          </CameraRig>
        )}
      </AbsoluteFill>

      {/* Top HUD: Compact for 16:9, Safe-Zone Top Bar + Editorial Hook Banner for 9:16 */}
      {isVertical ? (
        <div
          style={{
            position: 'absolute',
            top: 68,
            left: 48,
            right: 48,
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
            pointerEvents: 'none',
            zIndex: 15,
          }}
        >
          {/* Slim Top Progress & Meta Strip */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '7px 16px',
                borderRadius: 999,
                backgroundColor: 'rgba(15, 17, 23, 0.72)',
                border: `1px solid ${THEME.borderSoft}`,
              }}
            >
              <div
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 999,
                  backgroundColor: glowColor,
                  boxShadow: `0 0 10px ${glowColor}`,
                }}
              />
              {sectionTag ? (
                <span
                  style={{
                    fontFamily: THEME.fonts.mono,
                    fontSize: 16,
                    fontWeight: 700,
                    letterSpacing: '0.07em',
                    textTransform: 'uppercase',
                    color: THEME.inkMuted,
                  }}
                >
                  {sectionTag}
                </span>
              ) : null}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '7px 14px',
                borderRadius: 999,
                backgroundColor: 'rgba(15, 17, 23, 0.72)',
                border: `1px solid ${THEME.borderSoft}`,
              }}
            >
              <div
                style={{
                  width: 96,
                  height: 5,
                  borderRadius: 999,
                  backgroundColor: 'rgba(255,255,255,0.12)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${progressPct * 100}%`,
                    height: '100%',
                    backgroundColor: glowColor,
                    borderRadius: 999,
                  }}
                />
              </div>
              <span
                style={{
                  fontFamily: THEME.fonts.mono,
                  fontSize: 15,
                  fontWeight: 800,
                  color: THEME.inkMuted,
                }}
              >
                {language.toUpperCase()}
              </span>
            </div>
          </div>

          {/* Editorial Top Hook Banner (Bold on opening scene, sleek pinned header after) */}
          {hookTitle ? (
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                transform: isOpeningHook
                  ? `translateY(${interpolate(hookPop, [0, 1], [-18, 0])}px) scale(${interpolate(
                      hookPop,
                      [0, 1],
                      [0.94, 1]
                    )})`
                  : undefined,
                opacity: isOpeningHook ? hookPop : 0.92,
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 14,
                  padding: isOpeningHook ? '16px 28px' : '10px 22px',
                  borderRadius: 20,
                  backgroundColor: isOpeningHook
                    ? 'rgba(15, 17, 23, 0.88)'
                    : 'rgba(15, 17, 23, 0.72)',
                  border: `2px solid ${isOpeningHook ? glowColor : THEME.borderSoft}`,
                  boxShadow: isOpeningHook
                    ? `0 10px 30px rgba(0,0,0,0.5), 0 0 22px ${glowColor}33`
                    : '0 6px 18px rgba(0,0,0,0.35)',
                  maxWidth: 940,
                }}
              >
                <div
                  style={{
                    width: 6,
                    alignSelf: 'stretch',
                    borderRadius: 999,
                    backgroundColor: glowColor,
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    fontFamily: THEME.fonts.sans,
                    fontSize: isOpeningHook ? 38 : 26,
                    fontWeight: 900,
                    letterSpacing: '-0.025em',
                    lineHeight: 1.15,
                    color: THEME.ink,
                    textAlign: 'left',
                  }}
                >
                  {hookTitle}
                </span>
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <div
          style={{
            position: 'absolute',
            top: 28,
            left: 44,
            right: 44,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            pointerEvents: 'none',
            zIndex: 10,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '7px 16px',
              borderRadius: 999,
              backgroundColor: 'rgba(15, 17, 23, 0.65)',
              border: `1px solid ${THEME.borderSoft}`,
            }}
          >
            <div
              style={{
                width: 8,
                height: 8,
                borderRadius: 999,
                backgroundColor: glowColor,
                boxShadow: `0 0 10px ${glowColor}`,
              }}
            />
            {sectionTag ? (
              <span
                style={{
                  fontFamily: THEME.fonts.mono,
                  fontSize: 15,
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: THEME.inkMuted,
                }}
              >
                {sectionTag}
              </span>
            ) : null}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '7px 14px',
              borderRadius: 999,
              backgroundColor: 'rgba(15, 17, 23, 0.65)',
              border: `1px solid ${THEME.borderSoft}`,
            }}
          >
            <div
              style={{
                width: 130,
                height: 5,
                borderRadius: 999,
                backgroundColor: 'rgba(255,255,255,0.10)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${progressPct * 100}%`,
                  height: '100%',
                  backgroundColor: glowColor,
                  borderRadius: 999,
                }}
              />
            </div>

            <span
              style={{
                fontFamily: THEME.fonts.mono,
                fontSize: 14,
                fontWeight: 700,
                color: THEME.inkMuted,
              }}
            >
              {String(sceneIndex + 1).padStart(2, '0')}/{String(totalScenes).padStart(2, '0')} ·{' '}
              {language.toUpperCase()}
            </span>
          </div>
        </div>
      )}

      {/* Captions: Dynamic Karaoke ViralCaptions in 9:16 vs Lower-Third Subtitle Pill in 16:9 */}
      {isVertical ? (
        showSubtitles ? (
          <ViralCaptions
            words={subtitleWords}
            fallbackNarration={narration}
            sceneStartSec={sceneStartSec}
            durationInFrames={durationInFrames}
            accent={ambientAccent}
          />
        ) : null
      ) : subtitleText ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 34,
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: 'none',
            zIndex: 10,
          }}
        >
          <div
            style={{
              backgroundColor: 'rgba(11, 13, 18, 0.86)',
              color: '#F8FAFC',
              padding: '11px 26px',
              borderRadius: 14,
              border: '1px solid rgba(255, 255, 255, 0.14)',
              fontSize: 25,
              fontWeight: 500,
              lineHeight: 1.32,
              maxWidth: 1280,
              textAlign: 'center',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.42)',
            }}
          >
            {subtitleText}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
