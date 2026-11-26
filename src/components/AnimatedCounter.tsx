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

export interface AnimatedCounterProps {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  maxValue?: number;
  decimals?: number;
  accent?: AccentColor;
  delayFrames?: number;
  durationFrames?: number;
  width?: number | string;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  label,
  value,
  prefix = '',
  suffix = '',
  maxValue,
  decimals = 0,
  accent = 'blue',
  delayFrames = 0,
  durationFrames = 36,
  width = '100%',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame: Math.max(0, frame - delayFrames),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const countProgress = interpolate(
    frame,
    [delayFrames + 4, delayFrames + 4 + durationFrames],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    }
  );

  const currentValue = value * countProgress;
  const formatted =
    decimals > 0
      ? currentValue.toFixed(decimals)
      : Math.round(currentValue).toLocaleString('en-US');

  const fillFraction = maxValue
    ? Math.max(0, Math.min(1, currentValue / maxValue))
    : countProgress;

  const palette = THEME.accents[accent];

  return (
    <div
      style={{
        width,
        backgroundColor: THEME.bgCard,
        border: `2.5px solid ${THEME.ink}`,
        borderRadius: 18,
        padding: '20px 24px',
        boxShadow: `5px 5px 0px ${THEME.ink}`,
        transform: `translateY(${interpolate(enter, [0, 1], [20, 0])}px)`,
        opacity: enter,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        <span
          style={{
            fontSize: 21,
            fontWeight: 700,
            color: THEME.inkMuted,
          }}
        >
          {label}
        </span>

        <span
          style={{
            fontFamily: THEME.fonts.mono,
            fontSize: 38,
            fontWeight: 800,
            color: palette.main,
            letterSpacing: '-0.02em',
          }}
        >
          {prefix}
          {formatted}
          {suffix}
        </span>
      </div>

      {/* Progress Bar */}
      <div
        style={{
          position: 'relative',
          height: 16,
          borderRadius: 999,
          backgroundColor: palette.soft,
          border: `2px solid ${THEME.ink}`,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${fillFraction * 100}%`,
            height: '100%',
            backgroundColor: palette.main,
            borderRadius: 999,
          }}
        />
      </div>
    </div>
  );
};
