import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../styles/theme';
import type { AccentColor, IconName } from '../types/storyboard';
import { IconGlyph } from './IconMap';

export interface DiagramCardProps {
  title: string;
  subtitle?: string;
  badge?: string;
  icon: IconName;
  accent?: AccentColor;
  delayFrames?: number;
  width?: number | string;
  highlighted?: boolean;
  children?: React.ReactNode;
}

export const DiagramCard: React.FC<DiagramCardProps> = ({
  title,
  subtitle,
  badge,
  icon,
  accent = 'blue',
  delayFrames = 0,
  width = 360,
  highlighted = false,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const appear = spring({
    frame: Math.max(0, frame - delayFrames),
    fps,
    config: { damping: 17, stiffness: 165, mass: 0.85 },
  });

  const palette = THEME.accents[accent];
  const translateY = interpolate(appear, [0, 1], [28, 0]);
  const scale = interpolate(appear, [0, 1], [0.92, 1]);

  return (
    <div
      style={{
        width,
        backgroundColor: THEME.bgCard,
        border: `2.5px solid ${highlighted ? palette.main : THEME.ink}`,
        borderRadius: 20,
        padding: '24px 26px',
        boxShadow: highlighted
          ? `6px 6px 0px ${palette.main}`
          : `6px 6px 0px ${THEME.ink}`,
        transform: `translateY(${translateY}px) scale(${scale})`,
        opacity: appear,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      {/* Top Row: Icon + Optional Badge */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 14,
            backgroundColor: palette.soft,
            border: `2px solid ${palette.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <IconGlyph name={icon} size={28} color={palette.main} strokeWidth={2.3} />
        </div>

        {badge ? (
          <span
            style={{
              fontFamily: THEME.fonts.mono,
              fontSize: 15,
              fontWeight: 700,
              color: palette.text,
              backgroundColor: palette.soft,
              border: `1.5px solid ${palette.border}`,
              padding: '5px 12px',
              borderRadius: 999,
              letterSpacing: '0.04em',
            }}
          >
            {badge}
          </span>
        ) : null}
      </div>

      {/* Text Content */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div
          style={{
            fontSize: 27,
            fontWeight: 800,
            color: THEME.ink,
            letterSpacing: '-0.02em',
            lineHeight: 1.2,
          }}
        >
          {title}
        </div>
        {subtitle ? (
          <div
            style={{
              fontSize: 19,
              fontWeight: 500,
              color: THEME.inkMuted,
              lineHeight: 1.38,
            }}
          >
            {subtitle}
          </div>
        ) : null}
      </div>

      {children ? <div style={{ marginTop: 4 }}>{children}</div> : null}
    </div>
  );
};
