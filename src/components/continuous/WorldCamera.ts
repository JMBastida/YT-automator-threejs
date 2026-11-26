import { getLength, getPointAtLength, getTangentAtLength } from '@remotion/paths';
import { Easing } from 'remotion';
import type { StoryboardScene } from '../../types/storyboard';

export interface ContinuousSceneRunMeta {
  disableEnterTransition: boolean;
  disableExitTransition: boolean;
  contiguousFrameOffset: number;
  contiguousTotalFrames: number;
}

/**
 * Computes seamless multi-scene continuity metadata across consecutive scenes
 * that share `engine === 'continuous_world'` and the same `continuousWorld.worldId`.
 * Works identically for full 16:9 timelines and sliced `sceneIds` in 9:16 Shorts.
 */
export function computeContinuousWorldMeta(
  entries: ReadonlyArray<{ scene: StoryboardScene; durationInFrames: number }>
): ContinuousSceneRunMeta[] {
  const getWid = (idx: number): string | undefined => {
    if (idx < 0 || idx >= entries.length) return undefined;
    const s = entries[idx].scene;
    if (s.engine !== 'continuous_world') return undefined;
    return s.visuals.continuousWorld?.worldId ?? '__default_continuous_world__';
  };

  return entries.map((_, idx) => {
    const wid = getWid(idx);
    if (!wid) {
      return {
        disableEnterTransition: false,
        disableExitTransition: false,
        contiguousFrameOffset: 0,
        contiguousTotalFrames: entries[idx].durationInFrames,
      };
    }

    let runStart = idx;
    while (runStart > 0 && getWid(runStart - 1) === wid) {
      runStart--;
    }
    let runEnd = idx;
    while (runEnd < entries.length - 1 && getWid(runEnd + 1) === wid) {
      runEnd++;
    }

    let contiguousFrameOffset = 0;
    let contiguousTotalFrames = 0;
    for (let k = runStart; k <= runEnd; k++) {
      if (k < idx) {
        contiguousFrameOffset += entries[k].durationInFrames;
      }
      contiguousTotalFrames += entries[k].durationInFrames;
    }

    return {
      disableEnterTransition: idx > runStart,
      disableExitTransition: idx < runEnd,
      contiguousFrameOffset,
      contiguousTotalFrames,
    };
  });
}

export interface WorldCameraState {
  x: number;
  y: number;
  zoom: number;
}

export interface ZoneCameraSegment {
  mode: 'zone';
  startFrame: number;
  endFrame: number;
  from: WorldCameraState;
  to: WorldCameraState;
}

export interface FollowPathCameraSegment {
  mode: 'followPath';
  startFrame: number;
  endFrame: number;
  pathD: string;
  progressRange?: [number, number];
  zoomFrom: number;
  zoomTo: number;
  /** Velocity-aligned look-ahead distance in world px */
  lookAheadPx?: number;
  offsetY?: number;
  /** Optional smooth blend from previous camera pose at start and to target pose at end */
  enterFrom?: WorldCameraState;
  exitTo?: WorldCameraState;
}

export type WorldCameraSegment = ZoneCameraSegment | FollowPathCameraSegment;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpCamera(
  a: WorldCameraState,
  b: WorldCameraState,
  t: number
): WorldCameraState {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    zoom: lerp(a.zoom, b.zoom, t),
  };
}

/**
 * Computes a deterministic path-tracking camera pose along an SVG path `d` string
 * using `@remotion/paths` (`getLength`, `getPointAtLength`, `getTangentAtLength`),
 * with smooth tangent look-ahead.
 */
export function followPathCamera(params: {
  pathD: string;
  progress: number;
  zoom: number;
  lookAheadPx?: number;
  offsetY?: number;
}): WorldCameraState {
  const { pathD, progress, zoom, lookAheadPx = 48, offsetY = 0 } = params;
  const clamped = Math.max(0, Math.min(1, progress));
  const totalLen = getLength(pathD);
  const dist = totalLen * clamped;
  const pt = getPointAtLength(pathD, dist) ?? { x: 0, y: 0 };
  const tan = getTangentAtLength(pathD, dist) ?? { x: 1, y: 0 };
  const mag = Math.hypot(tan.x, tan.y) || 1;

  // Taper look-ahead smoothly near 0 and 1 so entry/exit handoffs stay C1-smooth
  const edgeTaper = Math.sin(clamped * Math.PI);
  const ahead = lookAheadPx * edgeTaper;

  return {
    x: pt.x + (tan.x / mag) * ahead,
    y: pt.y + (tan.y / mag) * ahead + offsetY,
    zoom,
  };
}

/**
 * Evaluates a multi-segment camera choreography (zone pan/zoom + `followPath` tracking)
 * deterministically at `worldFrame` with zero state accumulation.
 */
export function evaluateWorldCameraTrack(
  worldFrame: number,
  segments: WorldCameraSegment[],
  fallback: WorldCameraState = { x: 1920, y: 1080, zoom: 0.5 }
): WorldCameraState {
  if (segments.length === 0) return fallback;

  // Before first segment
  if (worldFrame <= segments[0].startFrame) {
    const first = segments[0];
    if (first.mode === 'zone') return first.from;
    return (
      first.enterFrom ??
      followPathCamera({
        pathD: first.pathD,
        progress: first.progressRange?.[0] ?? 0,
        zoom: first.zoomFrom,
        lookAheadPx: 0,
        offsetY: first.offsetY,
      })
    );
  }

  // Find active segment
  for (const seg of segments) {
    if (worldFrame >= seg.startFrame && worldFrame <= seg.endFrame) {
      const span = Math.max(1, seg.endFrame - seg.startFrame);
      const rawT = (worldFrame - seg.startFrame) / span;
      const easedT = Easing.inOut(Easing.cubic)(Math.max(0, Math.min(1, rawT)));

      if (seg.mode === 'zone') {
        return lerpCamera(seg.from, seg.to, easedT);
      }

      const [p0, p1] = seg.progressRange ?? [0, 1];
      const pathProgress = lerp(p0, p1, easedT);
      const zoom = lerp(seg.zoomFrom, seg.zoomTo, easedT);
      let tracked = followPathCamera({
        pathD: seg.pathD,
        progress: pathProgress,
        zoom,
        lookAheadPx: seg.lookAheadPx,
        offsetY: seg.offsetY,
      });

      if (seg.enterFrom && rawT < 0.22) {
        const w = Easing.out(Easing.cubic)(rawT / 0.22);
        tracked = lerpCamera(seg.enterFrom, tracked, w);
      }
      if (seg.exitTo && rawT > 0.78) {
        const w = Easing.in(Easing.cubic)((rawT - 0.78) / 0.22);
        tracked = lerpCamera(tracked, seg.exitTo, w);
      }
      return tracked;
    }
  }

  // After last segment
  const last = segments[segments.length - 1];
  if (last.mode === 'zone') return last.to;
  return (
    last.exitTo ??
    followPathCamera({
      pathD: last.pathD,
      progress: last.progressRange?.[1] ?? 1,
      zoom: last.zoomTo,
      lookAheadPx: 0,
      offsetY: last.offsetY,
    })
  );
}
