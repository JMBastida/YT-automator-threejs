import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CameraSpec, DiagramKind } from '../types/storyboard';

export interface CameraRigProps {
  children: React.ReactNode;
  durationInFrames: number;
  camera?: CameraSpec;
  /** Optional subtle depth-of-field backdrop behind focal content */
  backdrop?: React.ReactNode;
  /** Enable native 9:16 vertical reframing & focal pan-tracking */
  isVertical?: boolean;
  /** Diagram kind used to pick optimal vertical pan-tracking choreography */
  diagramKind?: DiagramKind;
}

interface VerticalCameraProfile {
  scaleStart: number;
  scaleEnd: number;
  /** Pan offsets in 1920x1080 SVG coordinates: positive moves viewport LEFT (shows left side), negative shows RIGHT side */
  panXStart: number;
  panXEnd: number;
  panYStart: number;
  panYEnd: number;
}

const VERTICAL_PROFILES: Partial<Record<DiagramKind, VerticalCameraProfile>> = {
  'world-price-cliff': {
    scaleStart: 0.78,
    scaleEnd: 0.82,
    panXStart: 250,
    panXEnd: -360,
    panYStart: 10,
    panYEnd: -20,
  },
  'world-neocloud-orbit': {
    scaleStart: 0.74,
    scaleEnd: 0.79,
    panXStart: 200,
    panXEnd: -220,
    panYStart: 0,
    panYEnd: 0,
  },
  'world-comeback-surge': {
    scaleStart: 0.76,
    scaleEnd: 0.8,
    panXStart: 280,
    panXEnd: -440,
    panYStart: 10,
    panYEnd: -10,
  },
  'world-market-shockwave': {
    scaleStart: 0.76,
    scaleEnd: 0.66,
    panXStart: 260,
    panXEnd: -100,
    panYStart: 0,
    panYEnd: 10,
  },
  'world-ecosystem-web': {
    scaleStart: 0.86,
    scaleEnd: 0.88,
    panXStart: 390,
    panXEnd: -265,
    panYStart: 25,
    panYEnd: 15,
  },
  'world-upstream-pipeline': {
    scaleStart: 0.8,
    scaleEnd: 0.82,
    panXStart: 420,
    panXEnd: -430,
    panYStart: 10,
    panYEnd: -30,
  },
  'world-vera-rubin-10x': {
    scaleStart: 0.84,
    scaleEnd: 0.84,
    panXStart: 455,
    panXEnd: -460,
    panYStart: 10,
    panYEnd: 0,
  },
  'world-neocloud-flywheel': {
    scaleStart: 0.78,
    scaleEnd: 0.78,
    panXStart: 310,
    panXEnd: -320,
    panYStart: 0,
    panYEnd: 0,
  },
  'world-labs-and-rivals': {
    scaleStart: 0.82,
    scaleEnd: 0.84,
    panXStart: 380,
    panXEnd: -505,
    panYStart: 10,
    panYEnd: 10,
  },
  'world-keystone-arch': {
    scaleStart: 0.88,
    scaleEnd: 0.9,
    panXStart: 180,
    panXEnd: -275,
    panYStart: -15,
    panYEnd: -10,
  },
  'world-php-https-glitch': {
    scaleStart: 0.68,
    scaleEnd: 0.7,
    panXStart: 40,
    panXEnd: -40,
    panYStart: 20,
    panYEnd: 15,
  },
  'world-php-tls-split': {
    scaleStart: 0.8,
    scaleEnd: 0.8,
    panXStart: 420,
    panXEnd: -440,
    panYStart: 10,
    panYEnd: 10,
  },
  'world-php-c-source': {
    scaleStart: 0.75,
    scaleEnd: 0.76,
    panXStart: 280,
    panXEnd: -210,
    panYStart: 10,
    panYEnd: 0,
  },
  'world-php-ftps-twin': {
    scaleStart: 0.74,
    scaleEnd: 0.74,
    panXStart: 240,
    panXEnd: -220,
    panYStart: 5,
    panYEnd: 0,
  },
  'world-php-20yr-timeline': {
    scaleStart: 0.78,
    scaleEnd: 0.78,
    panXStart: 360,
    panXEnd: -390,
    panYStart: 10,
    panYEnd: 10,
  },
  'world-php-rfc-debunk': {
    scaleStart: 0.8,
    scaleEnd: 0.8,
    panXStart: 430,
    panXEnd: -415,
    panYStart: 10,
    panYEnd: 10,
  },
  'world-php-attacker-downgrade': {
    scaleStart: 0.78,
    scaleEnd: 0.78,
    panXStart: 360,
    panXEnd: -370,
    panYStart: 10,
    panYEnd: 10,
  },
  'world-php-ai-vs-human': {
    scaleStart: 0.8,
    scaleEnd: 0.8,
    panXStart: 390,
    panXEnd: -390,
    panYStart: 15,
    panYEnd: 15,
  },
  'world-php-final-lesson': {
    scaleStart: 0.75,
    scaleEnd: 0.76,
    panXStart: 270,
    panXEnd: -225,
    panYStart: 10,
    panYEnd: 5,
  },
};

const DEFAULT_VERTICAL_PROFILE: VerticalCameraProfile = {
  scaleStart: 0.74,
  scaleEnd: 0.78,
  panXStart: 220,
  panXEnd: -220,
  panYStart: 0,
  panYEnd: 0,
};

/**
 * Virtual camera wrapper providing:
 * 1. In 16:9: Continuous Ken Burns editorial drift + targeted `panTo`/`zoomTo` focal beats + DoF blur.
 * 2. In 9:16 (`isVertical`): Smart vertical reframing of 1920x1080 SVG worlds with smooth pan-tracking
 *    across left/right focal elements while respecting Reels/Shorts UI safe zones (left-biased center x=495, y=760).
 */
export const CameraRig: React.FC<CameraRigProps> = ({
  children,
  durationInFrames,
  camera,
  backdrop,
  isVertical = false,
  diagramKind,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tSec = frame / fps;

  const progress = Math.max(0, Math.min(1, frame / Math.max(1, durationInFrames)));

  if (isVertical) {
    const profile =
      (diagramKind && VERTICAL_PROFILES[diagramKind]) || DEFAULT_VERTICAL_PROFILE;

    // Hold cleanly on opening focal side before smoothly panning to closing focal side
    const panProgress = interpolate(progress, [0.32, 0.76], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.cubic),
    });

    const scale = interpolate(panProgress, [0, 1], [profile.scaleStart, profile.scaleEnd]);
    const panX = interpolate(panProgress, [0, 1], [profile.panXStart, profile.panXEnd]);
    const panY = interpolate(panProgress, [0, 1], [profile.panYStart, profile.panYEnd]);

    // Safe-zone hero stage center inside 1080x1920:
    // Center X = 492 (leaves generous clearance from right 140px Reels/Shorts icon column)
    // Center Y = 755 (sits cleanly below top hook banner y=280 and above viral captions y=1260)
    const stageLeft = 492 - 960;
    const stageTop = 755 - 540;

    return (
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: stageLeft,
            top: stageTop,
            width: 1920,
            height: 1080,
            transform: `scale(${scale.toFixed(4)}) translate3d(${panX.toFixed(2)}px, ${panY.toFixed(
              2
            )}px, 0)`,
            transformOrigin: 'center center',
            willChange: 'transform',
          }}
        >
          {children}
        </div>
      </div>
    );
  }

  const driftEndScale = camera?.driftScale ?? 1.042;
  const [driftXEnd, driftYEnd] = camera?.driftPan ?? [0, -6];

  let scale = interpolate(progress, [0, 1], [1.0, driftEndScale], {
    easing: Easing.inOut(Easing.sin),
  });
  let tx = interpolate(progress, [0, 1], [0, driftXEnd]);
  let ty = interpolate(progress, [0, 1], [0, driftYEnd]);
  let dofAmount = 0;

  for (const focus of camera?.focuses ?? []) {
    const transitionSec = Math.min(0.65, (focus.endSec - focus.startSec) * 0.25);
    const enterW = interpolate(
      tSec,
      [focus.startSec, focus.startSec + transitionSec],
      [0, 1],
      {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      }
    );
    const exitW = interpolate(
      tSec,
      [focus.endSec - transitionSec, focus.endSec],
      [1, 0],
      {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.in(Easing.cubic),
      }
    );
    const weight = Math.min(enterW, exitW);
    if (weight > 0.001) {
      scale += (focus.zoomTo - 1) * weight;
      tx += focus.panTo[0] * weight;
      ty += focus.panTo[1] * weight;
      if (focus.blurBackground) {
        dofAmount = Math.max(dofAmount, weight);
      }
    }
  }

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(
          4
        )})`,
        transformOrigin: 'center center',
        willChange: 'transform',
      }}
    >
      {backdrop ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            filter: dofAmount > 0.05 ? `blur(${(dofAmount * 3.5).toFixed(2)}px)` : undefined,
            opacity: dofAmount > 0.05 ? 1 - dofAmount * 0.35 : 1,
            pointerEvents: 'none',
          }}
        >
          {backdrop}
        </div>
      ) : null}

      <div style={{ position: 'relative', width: '100%', height: '100%' }}>
        {children}
      </div>
    </div>
  );
};
