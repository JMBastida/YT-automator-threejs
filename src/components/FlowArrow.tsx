import React from 'react';
import {
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { THEME } from '../styles/theme';
import type { AccentColor } from '../types/storyboard';

export interface FlowArrowProps {
  from: [number, number];
  to: [number, number];
  /** Curve offset perpendicular to the line (px). 0 = straight arrow */
  curveOffset?: number;
  label?: string;
  accent?: AccentColor;
  delayFrames?: number;
  durationFrames?: number;
  strokeWidth?: number;
  dashed?: boolean;
  /** Number of traveling energy/data pulses gliding along the path (default 2) */
  pulseCount?: number;
}

function evalBezierPoint(
  t: number,
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number
): [number, number] {
  const u = 1 - t;
  return [
    u * u * x1 + 2 * u * t * cx + t * t * x2,
    u * u * y1 + 2 * u * t * cy + t * t * y2,
  ];
}

export const FlowArrow: React.FC<FlowArrowProps> = ({
  from,
  to,
  curveOffset = 0,
  label,
  accent = 'slate',
  delayFrames = 0,
  durationFrames = 20,
  strokeWidth = 4,
  dashed = false,
  pulseCount = 2,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const [x1, y1] = from;
  const [x2, y2] = to;

  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy) || 1;

  // Midpoint + perpendicular control point for smooth curve
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const nx = -dy / dist;
  const ny = dx / dist;
  const cx = mx + nx * curveOffset;
  const cy = my + ny * curveOffset;

  const pathD =
    curveOffset === 0
      ? `M ${x1} ${y1} L ${x2} ${y2}`
      : `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;

  // Approximate quadratic Bezier arc length
  const pathLength =
    curveOffset === 0
      ? dist
      : Math.hypot(cx - x1, cy - y1) + Math.hypot(x2 - cx, y2 - cy);

  const drawProgress = interpolate(
    frame,
    [delayFrames, delayFrames + durationFrames],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    }
  );

  // Tangent angle at the tip (end point)
  const tipAngleRad =
    curveOffset === 0 ? Math.atan2(dy, dx) : Math.atan2(y2 - cy, x2 - cx);
  const tipAngleDeg = (tipAngleRad * 180) / Math.PI;

  const headScale = spring({
    frame: Math.max(0, frame - (delayFrames + Math.round(durationFrames * 0.72))),
    fps,
    config: { damping: 14, stiffness: 210 },
  });

  const labelSpring = spring({
    frame: Math.max(0, frame - (delayFrames + Math.round(durationFrames * 0.5))),
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const color = accent === 'slate' ? THEME.ink : THEME.accents[accent].main;
  const palette = THEME.accents[accent];

  // Label sits on the curve midpoint (t = 0.5 of quadratic Bezier)
  const labelX = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
  const labelY = 0.25 * y1 + 0.5 * cy + 0.25 * y2;

  const pulseStartFrame = delayFrames + Math.round(durationFrames * 0.75);
  const pulseActive = pulseCount > 0 && frame >= pulseStartFrame;
  const pulsePeriodFrames = Math.max(30, Math.round(fps * 1.45));

  return (
    <g>
      <path
        d={pathD}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={dashed ? '10 10' : `${pathLength}`}
        strokeDashoffset={
          dashed
            ? interpolate(drawProgress, [0, 1], [pathLength, 0])
            : pathLength * (1 - drawProgress)
        }
        opacity={drawProgress > 0.01 ? 1 : 0}
      />

      {/* Traveling energy/data pulses gliding continuously along the arrow path */}
      {pulseActive
        ? Array.from({ length: pulseCount }, (_, idx) => {
            const rawPhase =
              ((frame - pulseStartFrame) / pulsePeriodFrames + idx / pulseCount) % 1;
            const [px, py] =
              curveOffset === 0
                ? [x1 + dx * rawPhase, y1 + dy * rawPhase]
                : evalBezierPoint(rawPhase, x1, y1, cx, cy, x2, y2);
            const edgeFade = Math.sin(Math.PI * rawPhase);
            return (
              <g key={idx} opacity={edgeFade * 0.95}>
                <circle cx={px} cy={py} r={strokeWidth * 2.2} fill={color} opacity={0.22} />
                <circle
                  cx={px}
                  cy={py}
                  r={strokeWidth * 1.15}
                  fill={THEME.bgCard}
                  stroke={color}
                  strokeWidth={2.5}
                />
              </g>
            );
          })
        : null}

      {/* Arrowhead */}
      <g
        transform={`translate(${x2}, ${y2}) rotate(${tipAngleDeg}) scale(${headScale})`}
        opacity={drawProgress > 0.65 ? 1 : 0}
      >
        <path
          d="M -14 -9 L 2 0 L -14 9"
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Optional Midpoint Label Pill */}
      {label ? (
        <g
          transform={`translate(${labelX}, ${labelY - 22}) scale(${interpolate(
            labelSpring,
            [0, 1],
            [0.85, 1]
          )})`}
          opacity={labelSpring}
        >
          <rect
            x={-Math.max(56, label.length * 6.4 + 22)}
            y={-18}
            width={Math.max(112, label.length * 12.8 + 44)}
            height={36}
            rx={18}
            fill={THEME.bgCard}
            stroke={palette.border}
            strokeWidth={2}
          />
          <text
            x={0}
            y={6}
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize={16}
            fontWeight={700}
            fill={palette.text}
          >
            {label}
          </text>
        </g>
      ) : null}
    </g>
  );
};
