import React from 'react';
import {
  evolvePath,
  getLength,
  getPointAtLength,
  getTangentAtLength,
} from '@remotion/paths';
import { THEME } from '../../styles/theme';

export interface PathRunnerProps {
  /** Valid SVG path `d` string */
  pathD: string;
  /** Normalized progress along the path [0..1] */
  progress: number;
  /** Previous-frame progress used to compute deterministic velocity & motion streaks */
  prevProgress?: number;
  /** Render a translucent cutaway glass pipe housing around the path */
  showPipe?: boolean;
  /** Outer pipe diameter in world px */
  pipeWidth?: number;
  /** Accent hex color for pipe glow, trail, and default payload */
  color?: string;
  /** Rotate payload to align with instantaneous path tangent */
  autoRotate?: boolean;
  /** Built-in stylized payload shape (ignored if custom `children` provided) */
  payloadKind?: 'crate' | 'orb' | 'none';
  /** Payload scale multiplier */
  payloadScale?: number;
  /** Hide moving payload outside [0..1] (default true) */
  hideWhenInactive?: boolean;
  children?: React.ReactNode;
}

/**
 * Deterministic SVG path runner & translucent tube renderer powered by `@remotion/paths`.
 * Supports:
 * 1. Translucent cutaway glass tubes (`showPipe`) so objects visibly travel *inside* pipes.
 * 2. Automatic tangent alignment (`autoRotate`) via `getTangentAtLength`.
 * 3. Velocity-sensitive wake trails (`evolvePath`) and parallel speed streaks on fast bends.
 */
export const PathRunner: React.FC<PathRunnerProps> = ({
  pathD,
  progress,
  prevProgress,
  showPipe = true,
  pipeWidth = 64,
  color = THEME.accents.emerald.main,
  autoRotate = true,
  payloadKind = 'crate',
  payloadScale = 1,
  hideWhenInactive = true,
  children,
}) => {
  const isActive = progress >= 0 && progress <= 1;
  const clamped = Math.max(0, Math.min(1, progress));
  const totalLen = getLength(pathD);

  const dist = totalLen * clamped;
  const point = getPointAtLength(pathD, dist) ?? { x: 0, y: 0 };
  const tangent = getTangentAtLength(pathD, dist) ?? { x: 1, y: 0 };
  const angleDeg = autoRotate
    ? (Math.atan2(tangent.y, tangent.x) * 180) / Math.PI
    : 0;

  // Deterministic instantaneous velocity (world px / frame)
  const deltaP =
    typeof prevProgress === 'number' ? Math.max(0, clamped - Math.max(0, prevProgress)) : 0.014;
  const speedPxPerFrame = deltaP * totalLen;
  const streakIntensity = Math.max(
    0,
    Math.min(1, (speedPxPerFrame - 6) / 22)
  );

  const wakeBox = evolvePath(clamped, pathD);

  return (
    <g>
      {/* Translucent Cutaway Pipe Casing (Back Wall + Tinted Interior) */}
      {showPipe ? (
        <g>
          {/* Outer glowing rim */}
          <path
            d={pathD}
            fill="none"
            stroke={color}
            strokeWidth={pipeWidth + 8}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.42}
          />
          {/* Dark interior channel */}
          <path
            d={pathD}
            fill="none"
            stroke="#0D131F"
            strokeWidth={pipeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.92}
          />
          {/* Subtle center guide rail */}
          <path
            d={pathD}
            fill="none"
            stroke="rgba(148, 163, 184, 0.22)"
            strokeWidth={3}
            strokeDasharray="14 14"
            strokeLinecap="round"
          />
          {/* Illuminated energized path wake behind runner */}
          {isActive && clamped > 0.01 ? (
            <path
              d={pathD}
              fill="none"
              stroke={color}
              strokeWidth={10}
              strokeLinecap="round"
              strokeDasharray={wakeBox.strokeDasharray}
              strokeDashoffset={wakeBox.strokeDashoffset}
              opacity={0.55}
            />
          ) : null}
        </g>
      ) : null}

      {/* Moving Payload + Dynamic Tangent Speed Streaks */}
      {(!hideWhenInactive || isActive) && payloadKind !== 'none' ? (
        <g
          transform={`translate(${point.x.toFixed(2)}, ${point.y.toFixed(
            2
          )}) rotate(${angleDeg.toFixed(2)}) scale(${payloadScale})`}
        >
          {/* High-velocity speed streaks trailing behind (-X in local tangent frame) */}
          {streakIntensity > 0.08 ? (
            <g opacity={streakIntensity * 0.88}>
              <line
                x1={-28}
                y1={-15}
                x2={-28 - 68 * streakIntensity}
                y2={-15}
                stroke={color}
                strokeWidth={4}
                strokeLinecap="round"
              />
              <line
                x1={-34}
                y1={0}
                x2={-34 - 92 * streakIntensity}
                y2={0}
                stroke="#F8FAFC"
                strokeWidth={3.5}
                strokeLinecap="round"
              />
              <line
                x1={-28}
                y1={15}
                x2={-28 - 64 * streakIntensity}
                y2={15}
                stroke={color}
                strokeWidth={4}
                strokeLinecap="round"
              />
            </g>
          ) : null}

          {children ? (
            children
          ) : payloadKind === 'crate' ? (
            <g>
              <circle cx={0} cy={0} r={34} fill={color} opacity={0.24} />
              <rect
                x={-22}
                y={-22}
                width={44}
                height={44}
                rx={10}
                fill="#161E2E"
                stroke={color}
                strokeWidth={4.5}
              />
              <rect
                x={-10}
                y={-10}
                width={20}
                height={20}
                rx={4}
                fill={color}
              />
              <line x1={-22} y1={0} x2={-10} y2={0} stroke={color} strokeWidth={2.5} />
              <line x1={10} y1={0} x2={22} y2={0} stroke={color} strokeWidth={2.5} />
            </g>
          ) : (
            <g>
              <circle cx={0} cy={0} r={28} fill={color} opacity={0.28} />
              <circle
                cx={0}
                cy={0}
                r={15}
                fill="#F8FAFC"
                stroke={color}
                strokeWidth={5}
              />
            </g>
          )}
        </g>
      ) : null}

      {/* Front Glass Specular Highlight Overlay (makes payload visibly sit *inside* tube) */}
      {showPipe ? (
        <path
          d={pathD}
          fill="none"
          stroke="rgba(248, 250, 252, 0.16)"
          strokeWidth={pipeWidth - 14}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.35}
        />
      ) : null}
    </g>
  );
};
