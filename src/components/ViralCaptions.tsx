import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../styles/theme';
import type { AccentColor, WordTimestamp } from '../types/storyboard';

export interface ViralCaptionsProps {
  words?: WordTimestamp[];
  fallbackNarration: string;
  sceneStartSec: number;
  durationInFrames: number;
  accent?: AccentColor;
}

interface CaptionPhrase {
  startSec: number;
  endSec: number;
  words: WordTimestamp[];
}

/**
 * Splits per-scene WordTimestamp[] into punchy 2–4 word phrases for high-retention
 * Shorts/Reels karaoke playback, breaking naturally on punctuation or 3-word cadence.
 */
function buildViralPhrases(
  words: WordTimestamp[] | undefined,
  fallbackNarration: string,
  sceneStartSec: number,
  durationSec: number
): CaptionPhrase[] {
  let sourceWords: WordTimestamp[];
  if (words && words.length > 0) {
    sourceWords = words;
  } else {
    const raw = fallbackNarration.trim().split(/\s+/).filter(Boolean);
    if (raw.length === 0) return [];
    const perWord = Math.max(0.18, durationSec / raw.length);
    sourceWords = raw.map((w, i) => ({
      word: w,
      startSec: sceneStartSec + i * perWord,
      endSec: sceneStartSec + (i + 1) * perWord,
    }));
  }

  const phrases: CaptionPhrase[] = [];
  let bucket: WordTimestamp[] = [];

  for (let i = 0; i < sourceWords.length; i++) {
    const w = sourceWords[i];
    bucket.push(w);
    const hasPunctuation = /[.,!?;:—]$/.test(w.word);
    const charCount = bucket.reduce((acc, item) => acc + item.word.length + 1, 0);
    const remaining = sourceWords.length - 1 - i;

    const shouldBreak =
      bucket.length >= 4 ||
      (bucket.length >= 3 && (charCount >= 16 || remaining !== 1)) ||
      (bucket.length >= 2 && (hasPunctuation || charCount >= 18));

    if (shouldBreak || i === sourceWords.length - 1) {
      phrases.push({
        startSec: bucket[0].startSec,
        endSec: bucket[bucket.length - 1].endSec,
        words: bucket,
      });
      bucket = [];
    }
  }

  return phrases;
}

/**
 * High-retention 2–4 word karaoke caption overlay for 1080×1920 vertical Shorts/Reels.
 * Strictly positioned within Reels/Shorts UI safe zones:
 * - Bottom clearance >= 400px (well above the bottom 360px unsafe zone)
 * - Right clearance >= 152px (well clear of the right 140px like/comment/share column)
 */
export const ViralCaptions: React.FC<ViralCaptionsProps> = ({
  words,
  fallbackNarration,
  sceneStartSec,
  durationInFrames,
  accent = 'emerald',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const durationSec = durationInFrames / fps;
  const absSec = sceneStartSec + frame / fps;

  const phrases = buildViralPhrases(
    words,
    fallbackNarration,
    sceneStartSec,
    durationSec
  );
  if (phrases.length === 0) return null;

  let activePhraseIdx = phrases.findIndex(
    (p) => absSec >= p.startSec - 0.06 && absSec <= p.endSec + 0.14
  );
  if (activePhraseIdx === -1) {
    if (absSec < phrases[0].startSec) {
      activePhraseIdx = 0;
    } else {
      for (let i = phrases.length - 1; i >= 0; i--) {
        if (absSec >= phrases[i].startSec) {
          activePhraseIdx = i;
          break;
        }
      }
      if (activePhraseIdx === -1) activePhraseIdx = phrases.length - 1;
    }
  }

  const phrase = phrases[activePhraseIdx];
  const phraseEnterFrame = Math.max(
    0,
    Math.round((phrase.startSec - sceneStartSec) * fps)
  );
  const phrasePop = spring({
    frame: Math.max(0, frame - phraseEnterFrame),
    fps,
    config: { damping: 13, stiffness: 210 },
  });

  const pal = THEME.accents[accent];

  // Determine the single active spoken word inside the phrase
  let activeWordIdx = phrase.words.findIndex(
    (w) => absSec >= w.startSec - 0.04 && absSec <= w.endSec + 0.08
  );
  if (activeWordIdx === -1) {
    if (absSec < phrase.words[0].startSec) {
      activeWordIdx = 0;
    } else {
      for (let i = phrase.words.length - 1; i >= 0; i--) {
        if (absSec >= phrase.words[i].startSec) {
          activeWordIdx = i;
          break;
        }
      }
      if (activeWordIdx === -1) activeWordIdx = phrase.words.length - 1;
    }
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: 48,
        right: 152, // Clears the right 140px Reels/Shorts action buttons
        bottom: 410, // Clears the bottom 360px Reels/Shorts description & audio UI
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        pointerEvents: 'none',
        zIndex: 20,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '12px 16px',
          padding: '18px 26px',
          borderRadius: 24,
          backgroundColor: 'rgba(11, 13, 18, 0.78)',
          border: `1.5px solid rgba(255, 255, 255, 0.14)`,
          boxShadow: '0 14px 40px rgba(0, 0, 0, 0.55)',
          transform: `translateY(${interpolate(phrasePop, [0, 1], [14, 0])}px) scale(${interpolate(
            phrasePop,
            [0, 1],
            [0.92, 1]
          )})`,
          opacity: interpolate(phrasePop, [0, 1], [0.2, 1]),
          maxWidth: 860,
        }}
      >
        {phrase.words.map((w, idx) => {
          const isCurrent = idx === activeWordIdx;
          const isPast = idx < activeWordIdx;
          const wordStartFrame = Math.max(
            0,
            Math.round((w.startSec - sceneStartSec) * fps)
          );
          const wordPop = isCurrent
            ? spring({
                frame: Math.max(0, frame - wordStartFrame),
                fps,
                config: { damping: 11, stiffness: 240 },
              })
            : 0;

          return (
            <span
              key={`${activePhraseIdx}-${idx}-${w.word}`}
              style={{
                display: 'inline-block',
                fontFamily: THEME.fonts.sans,
                fontSize: 56,
                fontWeight: 900,
                letterSpacing: '-0.025em',
                lineHeight: 1.12,
                padding: isCurrent ? '4px 16px' : '4px 4px',
                borderRadius: 14,
                backgroundColor: isCurrent ? pal.main : 'transparent',
                color: isCurrent
                  ? '#0B0D12'
                  : isPast
                    ? '#F8FAFC'
                    : 'rgba(248, 250, 252, 0.72)',
                textShadow: isCurrent
                  ? 'none'
                  : '0 4px 14px rgba(0, 0, 0, 0.75)',
                boxShadow: isCurrent ? `0 0 24px ${pal.main}66` : 'none',
                transform: isCurrent
                  ? `scale(${interpolate(wordPop, [0, 1], [0.94, 1.07])})`
                  : 'scale(1)',
              }}
            >
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};
