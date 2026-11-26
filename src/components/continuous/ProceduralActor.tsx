import React from 'react';
import { interpolate, spring, useVideoConfig } from 'remotion';
import { THEME } from '../../styles/theme';

export type ActorPoseState = 'idle' | 'push' | 'catch' | 'celebrate' | 'alert';

export interface ActorReactionWindow {
  startFrame: number;
  endFrame: number;
  state: ActorPoseState;
}

export interface ProceduralActorProps {
  /** World X coordinate (standing foot anchor) */
  x: number;
  /** World Y coordinate (floor baseline) */
  y: number;
  /** Deterministic world frame */
  worldFrame: number;
  facing?: 'left' | 'right';
  color?: string;
  scale?: number;
  /** Optional 1–2 word role tag above/below actor */
  label?: string;
  reactions?: ActorReactionWindow[];
}

function twoBoneLimb(
  ox: number,
  oy: number,
  len1: number,
  deg1: number,
  len2: number,
  deg2: number
): { mid: [number, number]; tip: [number, number] } {
  const r1 = (deg1 * Math.PI) / 180;
  const mx = ox + Math.cos(r1) * len1;
  const my = oy + Math.sin(r1) * len1;
  const r2 = ((deg1 + deg2) * Math.PI) / 180;
  const tx = mx + Math.cos(r2) * len2;
  const ty = my + Math.sin(r2) * len2;
  return { mid: [mx, my], tip: [tx, ty] };
}

/**
 * Stylized flat editorial geometric actor with deterministic squash-and-stretch
 * springs and 2-bone procedural arm/leg poses (`idle`, `push`, `catch`, `celebrate`, `alert`).
 */
export const ProceduralActor: React.FC<ProceduralActorProps> = ({
  x,
  y,
  worldFrame,
  facing = 'right',
  color = THEME.accents.blue.main,
  scale = 1,
  label,
  reactions = [],
}) => {
  const { fps } = useVideoConfig();

  const activeWindow = reactions.find(
    (r) => worldFrame >= r.startFrame && worldFrame <= r.endFrame
  );
  const state: ActorPoseState = activeWindow?.state ?? 'idle';
  const localFrame = activeWindow ? Math.max(0, worldFrame - activeWindow.startFrame) : worldFrame;

  const reactSpring = spring({
    frame: localFrame,
    fps,
    config: { damping: 10, stiffness: 195 },
  });

  const idleBreath = Math.sin((worldFrame / fps) * 3.0);

  // Squash & stretch + torso lean + jump offset by state
  let squashX = 1 + idleBreath * 0.025;
  let stretchY = 1 - idleBreath * 0.025;
  let jumpY = 0;
  let torsoTilt = 0;

  // 2-bone arm angles in local facing-right coordinates (0 deg = right, 90 deg = down, -90 deg = up)
  let backArm1 = 68;
  let backArm2 = 22;
  let frontArm1 = 58 + idleBreath * 8;
  let frontArm2 = -28;

  if (state === 'push') {
    const thrust = interpolate(localFrame, [0, 10, 22, 32], [0, 1, 0.85, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    squashX = 1 - thrust * 0.08;
    stretchY = 1 + thrust * 0.09;
    torsoTilt = thrust * 14;
    frontArm1 = interpolate(thrust, [0, 1], [45, -18]);
    frontArm2 = interpolate(thrust, [0, 1], [-35, 8]);
    backArm1 = interpolate(thrust, [0, 1], [65, -8]);
    backArm2 = interpolate(thrust, [0, 1], [20, 14]);
  } else if (state === 'catch') {
    const impact = interpolate(localFrame, [0, 7, 18], [0, 1, 0.45], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    squashX = 1 + impact * 0.14;
    stretchY = 1 - impact * 0.13;
    torsoTilt = -impact * 9;
    frontArm1 = interpolate(reactSpring, [0, 1], [-10, -28]);
    frontArm2 = interpolate(reactSpring, [0, 1], [-15, -38]);
    backArm1 = interpolate(reactSpring, [0, 1], [10, -18]);
    backArm2 = interpolate(reactSpring, [0, 1], [-10, -32]);
  } else if (state === 'celebrate') {
    const hop = Math.abs(Math.sin((localFrame / fps) * 6.5));
    jumpY = -hop * 22 * reactSpring;
    squashX = 1 - hop * 0.08;
    stretchY = 1 + hop * 0.11;
    frontArm1 = interpolate(reactSpring, [0, 1], [30, -118]);
    frontArm2 = -18;
    backArm1 = interpolate(reactSpring, [0, 1], [50, -64]);
    backArm2 = 16;
  } else if (state === 'alert') {
    squashX = 0.94;
    stretchY = 1.08;
    jumpY = -8 * reactSpring;
    frontArm1 = -45 * reactSpring;
    frontArm2 = -55 * reactSpring;
    backArm1 = 42;
    backArm2 = 30;
  }

  const dir = facing === 'right' ? 1 : -1;
  const backArm = twoBoneLimb(-12, -112, 34, backArm1, 30, backArm2);
  const frontArm = twoBoneLimb(14, -112, 34, frontArm1, 32, frontArm2);
  const leftLeg = twoBoneLimb(-14, -52, 28, 94, 26, -4);
  const rightLeg = twoBoneLimb(14, -52, 28, 84, 26, 6);

  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${scale})`}>
      {/* Soft floor contact shadow */}
      <ellipse
        cx={0}
        cy={4}
        rx={38 * (1 + jumpY * 0.008)}
        ry={9}
        fill="rgba(0, 0, 0, 0.45)"
      />

      <g
        transform={`translate(0, ${jumpY.toFixed(1)}) scale(${(
          dir * squashX
        ).toFixed(3)}, ${stretchY.toFixed(3)})`}
      >
        {/* 2-Bone Legs */}
        <polyline
          points={`-14,-52 ${leftLeg.mid[0].toFixed(1)},${leftLeg.mid[1].toFixed(
            1
          )} ${leftLeg.tip[0].toFixed(1)},${leftLeg.tip[1].toFixed(1)}`}
          fill="none"
          stroke="#CBD5E1"
          strokeWidth={9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polyline
          points={`14,-52 ${rightLeg.mid[0].toFixed(1)},${rightLeg.mid[1].toFixed(
            1
          )} ${rightLeg.tip[0].toFixed(1)},${rightLeg.tip[1].toFixed(1)}`}
          fill="none"
          stroke="#F8FAFC"
          strokeWidth={9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Upper Body Group with Tilt */}
        <g transform={`translate(0, -54) rotate(${torsoTilt.toFixed(2)}) translate(0, 54)`}>
          {/* Back 2-Bone Arm */}
          <polyline
            points={`-12,-112 ${backArm.mid[0].toFixed(1)},${backArm.mid[1].toFixed(
              1
            )} ${backArm.tip[0].toFixed(1)},${backArm.tip[1].toFixed(1)}`}
            fill="none"
            stroke="#94A3B8"
            strokeWidth={8.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Rounded Geometric Torso Block */}
          <rect
            x={-28}
            y={-124}
            width={56}
            height={74}
            rx={18}
            fill="#1A2234"
            stroke={color}
            strokeWidth={4}
          />
          {/* Core Badge Stripe */}
          <rect
            x={-12}
            y={-104}
            width={24}
            height={10}
            rx={5}
            fill={color}
          />

          {/* Expressive Geometric Head + Visor */}
          <g transform="translate(0, -156)">
            <rect
              x={-24}
              y={-24}
              width={48}
              height={44}
              rx={16}
              fill="#0F172A"
              stroke="#F8FAFC"
              strokeWidth={3.5}
            />
            {/* Glowing Eyes (shifted right in local facing coords) */}
            <circle cx={5} cy={-3} r={4.2} fill={color} />
            <circle cx={16} cy={-3} r={4.2} fill={color} />
          </g>

          {/* Front 2-Bone Arm + Glowing Hand Node */}
          <polyline
            points={`14,-112 ${frontArm.mid[0].toFixed(1)},${frontArm.mid[1].toFixed(
              1
            )} ${frontArm.tip[0].toFixed(1)},${frontArm.tip[1].toFixed(1)}`}
            fill="none"
            stroke="#F8FAFC"
            strokeWidth={9}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx={frontArm.tip[0]}
            cy={frontArm.tip[1]}
            r={7}
            fill={color}
          />
        </g>

        {/* Alert / Celebrate Reaction Spark */}
        {state === 'alert' || state === 'celebrate' ? (
          <g transform="translate(0, -202)" opacity={reactSpring}>
            <line x1={0} y1={0} x2={0} y2={-16} stroke={color} strokeWidth={4} strokeLinecap="round" />
            <line x1={-14} y1={-4} x2={-22} y2={-14} stroke={color} strokeWidth={3.5} strokeLinecap="round" />
            <line x1={14} y1={-4} x2={22} y2={-14} stroke={color} strokeWidth={3.5} strokeLinecap="round" />
          </g>
        ) : null}
      </g>

      {label ? (
        <text
          x={0}
          y={34}
          textAnchor="middle"
          fontFamily={THEME.fonts.mono}
          fontSize={18}
          fontWeight={800}
          fill={THEME.inkMuted}
          letterSpacing="0.06em"
        >
          {label}
        </text>
      ) : null}
    </g>
  );
};
