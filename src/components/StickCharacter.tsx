import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../styles/theme';
import type { AccentColor, CharacterExpression } from '../types/storyboard';

export interface StickCharacterProps {
  expression?: CharacterExpression;
  /** Optional normalized 0..1 audio amplitude for real TTS lip-sync */
  audioAmplitude?: number;
  /** Whether the character is actively speaking */
  isSpeaking?: boolean;
  /** Narration text used for fallback cadence */
  speechText?: string;
  /** Ultra-short 1–3 word thought tag if needed */
  speechBubble?: string;
  /** Flip horizontally */
  flipX?: boolean;
  /** Framing crop: 'full' (whole body), 'bust' (waist-up), 'closeup' (head & shoulders) */
  crop?: 'full' | 'bust' | 'closeup';
  /** Articulated arm gesture */
  gesture?: 'explain' | 'point-right' | 'point-left' | 'shrug' | 'alert';
  /** Scale factor */
  scale?: number;
  delayFrames?: number;
  accent?: AccentColor;
}

function computeSimulatedMouthOpen(
  frame: number,
  fps: number,
  isSpeaking: boolean,
  speechText?: string
): number {
  if (!isSpeaking) return 0;
  const t = frame / fps;
  const seed = (speechText?.length ?? 24) * 0.37;
  const wave1 = Math.sin(t * 21 + seed);
  const wave2 = Math.sin(t * 13.5 + seed * 1.7);
  const wordPause = Math.sin(t * 3.8 + seed * 0.5) > -0.68 ? 1 : 0.08;
  const raw = ((wave1 * 0.55 + wave2 * 0.45 + 1) / 2) * wordPause;
  return Math.max(0, Math.min(1, raw));
}

/**
 * Sleek stylized vector narrator (Kurzgesagt / Vox editorial aesthetic):
 * articulated shoulder/elbow/hand joints, studio rim lighting, snappy overshoot springs,
 * expressive brows, and frame-locked audio amplitude lip-sync.
 */
export const StickCharacter: React.FC<StickCharacterProps> = ({
  expression = 'neutral',
  audioAmplitude,
  isSpeaking = true,
  speechText,
  speechBubble,
  flipX = false,
  crop = 'full',
  gesture = 'explain',
  scale = 1,
  delayFrames = 2,
  accent = 'blue',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Snappy overshoot spring entrance
  const enter = spring({
    frame: Math.max(0, frame - delayFrames),
    fps,
    config: { damping: 12, stiffness: 180, mass: 0.85 },
  });

  const bubbleEnter = spring({
    frame: Math.max(0, frame - delayFrames - 8),
    fps,
    config: { damping: 12, stiffness: 190 },
  });

  const breathe = Math.sin((frame / fps) * 2.6) * 2.8;
  const talkBob = isSpeaking ? Math.sin((frame / fps) * 10.5) * 1.8 : 0;

  const blinkCycle = frame % Math.round(fps * 3.1);
  const isBlinking = blinkCycle >= 70 && blinkCycle <= 74;

  const mouthOpen =
    typeof audioAmplitude === 'number'
      ? Math.max(0, Math.min(1, audioAmplitude))
      : computeSimulatedMouthOpen(frame, fps, isSpeaking, speechText);

  const headTilt =
    expression === 'curious'
      ? -6 + Math.sin((frame / fps) * 2.4) * 2.2
      : expression === 'excited'
        ? 4 + Math.sin((frame / fps) * 5.2) * 2.5
        : Math.sin((frame / fps) * 2) * 1.6;

  const wave = Math.sin((frame / fps) * (expression === 'excited' ? 6.5 : 3.4)) * 9;
  const accentColor = THEME.accents[accent].main;
  const accentSoft = THEME.accents[accent].soft;

  const mouthHeight = interpolate(mouthOpen, [0, 1], [2.5, 15]);
  const mouthWidth = interpolate(mouthOpen, [0, 1], [17, 22]);

  // Articulated right-arm pointer coordinates
  const isPointing = gesture === 'point-right' || gesture === 'point-left';
  const elbowX = isPointing ? 174 : gesture === 'alert' ? 168 : 162;
  const elbowY = isPointing ? 150 : gesture === 'alert' ? 122 : 162;
  const handX = isPointing ? 228 : gesture === 'alert' ? 188 : 196;
  const handY = isPointing ? 132 - wave * 0.4 : gesture === 'alert' ? 84 + wave * 0.5 : 138 - wave * 0.6;

  const leftElbowX = gesture === 'shrug' ? 68 : expression === 'curious' ? 76 : 74;
  const leftElbowY = gesture === 'shrug' ? 152 : expression === 'curious' ? 158 : 172;
  const leftHandX = gesture === 'shrug' ? 46 : expression === 'curious' ? 92 : 66;
  const leftHandY = gesture === 'shrug' ? 122 - wave * 0.5 : expression === 'curious' ? 114 : 204 + wave * 0.2;

  return (
    <div
      style={{
        position: 'relative',
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        transform: `translateY(${interpolate(enter, [0, 1], [34, 0])}px) scale(${
          interpolate(enter, [0, 1], [0.84, 1]) * scale
        })`,
        opacity: Math.max(0, Math.min(1, enter)),
      }}
    >
      {/* Ultra-minimal floating studio tag */}
      {speechBubble ? (
        <div
          style={{
            marginBottom: 14,
            backgroundColor: 'rgba(22, 27, 38, 0.94)',
            border: `2px solid ${accentColor}`,
            borderRadius: 999,
            padding: '8px 20px',
            fontFamily: THEME.fonts.mono,
            fontSize: 18,
            fontWeight: 800,
            color: THEME.ink,
            boxShadow: `0 0 22px ${accentSoft}`,
            transform: `scale(${interpolate(bubbleEnter, [0, 1], [0.75, 1])})`,
            opacity: Math.max(0, Math.min(1, bubbleEnter)),
            whiteSpace: 'nowrap',
          }}
        >
          {speechBubble}
        </div>
      ) : null}

      <svg
        width={crop === 'closeup' ? 270 : crop === 'bust' ? 270 : 260}
        height={crop === 'closeup' ? 178 : crop === 'bust' ? 226 : 320}
        viewBox={
          crop === 'closeup'
            ? '-15 -22 270 185'
            : crop === 'bust'
              ? '-15 -18 270 228'
              : '-10 -15 260 325'
        }
        style={{
          overflow: crop === 'full' ? 'visible' : 'hidden',
          transform: flipX ? 'scaleX(-1)' : undefined,
        }}
      >
        <defs>
          <radialGradient id="narrator-head-grad" cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#2A3347" />
            <stop offset="100%" stopColor="#161B26" />
          </radialGradient>
          <linearGradient id="narrator-torso-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#252D40" />
            <stop offset="100%" stopColor="#151A25" />
          </linearGradient>
        </defs>

        {/* Ground shadow (only in full crop) */}
        {crop === 'full' ? (
          <ellipse cx="120" cy="296" rx="54" ry="9" fill="rgba(0,0,0,0.45)" />
        ) : null}

        {/* Stylized tapered legs */}
        <path d="M 106 212 L 94 288" stroke="#CBD5E1" strokeWidth="10" strokeLinecap="round" />
        <path d="M 134 212 L 146 288" stroke="#CBD5E1" strokeWidth="10" strokeLinecap="round" />
        <path d="M 94 288 L 78 291" stroke={accentColor} strokeWidth="9" strokeLinecap="round" />
        <path d="M 146 288 L 164 291" stroke={accentColor} strokeWidth="9" strokeLinecap="round" />

        {/* Upper body group */}
        <g transform={`translate(0, ${breathe})`}>
          {/* Left articulated arm (behind torso) */}
          <path
            d={`M 96 138 Q ${leftElbowX} ${leftElbowY} ${leftHandX} ${leftHandY}`}
            fill="none"
            stroke="#94A3B8"
            strokeWidth="11"
            strokeLinecap="round"
          />
          <circle cx={leftHandX} cy={leftHandY} r="7.5" fill="#F8FAFC" />

          {/* Geometric stylized jacket torso */}
          <path
            d="M 88 134 Q 120 124 152 134 L 144 214 Q 120 220 96 214 Z"
            fill="url(#narrator-torso-grad)"
            stroke="#475569"
            strokeWidth="2.5"
          />
          {/* Glowing collar lapel accent */}
          <path
            d="M 100 132 L 120 156 L 140 132"
            fill="none"
            stroke={accentColor}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Right articulated pointing arm */}
          <path
            d={`M 146 138 Q ${elbowX} ${elbowY} ${handX} ${handY}`}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="11"
            strokeLinecap="round"
          />
          <circle cx={handX} cy={handY} r="8" fill="#F8FAFC" stroke={accentColor} strokeWidth="2.5" />

          {/* Stylized Head */}
          <g transform={`translate(120, ${74 + talkBob}) rotate(${headTilt})`}>
            {/* Ambient halo behind head */}
            <circle cx="0" cy="0" r="54" fill={accentSoft} />

            {expression === 'excited' ? (
              <g stroke={accentColor} strokeWidth="4" strokeLinecap="round">
                <line x1="-54" y1="-42" x2="-66" y2="-54" />
                <line x1="0" y1="-58" x2="0" y2="-74" />
                <line x1="54" y1="-42" x2="66" y2="-54" />
              </g>
            ) : null}

            {expression === 'curious' ? (
              <text
                x="50"
                y="-32"
                fontSize="32"
                fontWeight="900"
                fontFamily={THEME.fonts.mono}
                fill={accentColor}
              >
                ?
              </text>
            ) : null}

            {/* Smooth shaded sphere head with studio rim light */}
            <circle
              cx="0"
              cy="0"
              r="46"
              fill="url(#narrator-head-grad)"
              stroke="#E2E8F0"
              strokeWidth="3.5"
            />
            <path
              d="M -32 -28 A 40 40 0 0 1 28 -32"
              fill="none"
              stroke={accentColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.7"
            />

            {/* Eyebrows */}
            {expression === 'curious' ? (
              <>
                <path d="M -22 -18 Q -13 -24 -4 -18" fill="none" stroke="#F8FAFC" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M 6 -24 Q 16 -32 26 -22" fill="none" stroke="#F8FAFC" strokeWidth="3.5" strokeLinecap="round" />
              </>
            ) : expression === 'excited' ? (
              <>
                <path d="M -23 -22 Q -13 -30 -4 -22" fill="none" stroke="#F8FAFC" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M 5 -22 Q 15 -30 25 -22" fill="none" stroke="#F8FAFC" strokeWidth="3.5" strokeLinecap="round" />
              </>
            ) : (
              <>
                <line x1="-21" y1="-19" x2="-6" y2="-19" stroke="#F8FAFC" strokeWidth="3.2" strokeLinecap="round" />
                <line x1="7" y1="-19" x2="22" y2="-19" stroke="#F8FAFC" strokeWidth="3.2" strokeLinecap="round" />
              </>
            )}

            {/* Eyes */}
            {isBlinking ? (
              <>
                <line x1="-19" y1="-6" x2="-7" y2="-6" stroke="#F8FAFC" strokeWidth="4" strokeLinecap="round" />
                <line x1="9" y1="-6" x2="21" y2="-6" stroke="#F8FAFC" strokeWidth="4" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx="-13" cy="-6" r="5" fill="#F8FAFC" />
                <circle cx="15" cy="-6" r="5" fill="#F8FAFC" />
                <circle cx="-11.5" cy="-7.5" r="1.7" fill={accentColor} />
                <circle cx="16.5" cy="-7.5" r="1.7" fill={accentColor} />
              </>
            )}

            {/* Lip-sync mouth */}
            {mouthOpen < 0.14 ? (
              expression === 'excited' ? (
                <path d="M -13 14 Q 1 26 15 14" fill="none" stroke="#F8FAFC" strokeWidth="4" strokeLinecap="round" />
              ) : expression === 'curious' ? (
                <path d="M -10 17 Q 1 13 11 18" fill="none" stroke="#F8FAFC" strokeWidth="3.8" strokeLinecap="round" />
              ) : (
                <path d="M -11 16 Q 1 21 13 16" fill="none" stroke="#F8FAFC" strokeWidth="3.8" strokeLinecap="round" />
              )
            ) : (
              <rect
                x={1 - mouthWidth / 2}
                y={16 - mouthHeight / 2}
                width={mouthWidth}
                height={mouthHeight}
                rx={mouthHeight / 2}
                fill="#F8FAFC"
              />
            )}
          </g>
        </g>
      </svg>
    </div>
  );
};
