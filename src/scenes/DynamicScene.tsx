import React from 'react';
import {
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  AnimatedCounter,
  ContinuousWorldScene,
  DiagramCard,
  FlowArrow,
  IconGlyph,
  NvidiaDiagram,
  NvidiaWorld,
  PhpHttpsWorld,
  SceneContainer,
  StickCharacter,
  ThreeWorldScene,
  VoxelWorldScene,
} from '../components';
import { THEME } from '../styles/theme';
import type {
  Language,
  LocalizedText,
  StoryboardScene,
  WordTimestamp,
} from '../types/storyboard';

export interface DynamicSceneProps {
  scene: StoryboardScene;
  sceneIndex: number;
  totalScenes: number;
  language: Language;
  showSubtitles: boolean;
  sceneStartSec?: number;
  subtitleWords?: WordTimestamp[];
  sceneAmplitudes?: number[];
  isVertical?: boolean;
  hookTitle?: string;
  disableEnterTransition?: boolean;
  disableExitTransition?: boolean;
  contiguousFrameOffset?: number;
  contiguousTotalFrames?: number;
}

function t(text: LocalizedText | undefined, lang: Language): string | undefined {
  return text ? text[lang] : undefined;
}

function getActiveSubtitleChunk(
  narration: string,
  frame: number,
  fps: number,
  durationInFrames: number,
  sceneStartSec: number,
  subtitleWords?: WordTimestamp[]
): string {
  if (subtitleWords && subtitleWords.length > 0) {
    const absSec = sceneStartSec + frame / fps;
    const chunkSize = 7;
    const chunks: Array<{ start: number; end: number; text: string }> = [];
    for (let i = 0; i < subtitleWords.length; i += chunkSize) {
      const slice = subtitleWords.slice(i, i + chunkSize);
      chunks.push({
        start: slice[0].startSec,
        end: slice[slice.length - 1].endSec,
        text: slice.map((w) => w.word).join(' '),
      });
    }

    const active = chunks.find((c) => absSec >= c.start - 0.08 && absSec <= c.end + 0.18);
    if (active) return active.text;
    if (absSec < chunks[0].start) return chunks[0].text;
    for (let i = chunks.length - 1; i >= 0; i--) {
      if (absSec >= chunks[i].start) return chunks[i].text;
    }
    return chunks[chunks.length - 1].text;
  }

  const words = narration.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';

  const chunks: string[] = [];
  const wordsPerChunk = 8;
  for (let i = 0; i < words.length; i += wordsPerChunk) {
    chunks.push(words.slice(i, i + wordsPerChunk).join(' '));
  }

  const progress = Math.max(
    0,
    Math.min(0.999, frame / Math.max(1, durationInFrames))
  );
  const idx = Math.floor(progress * chunks.length);
  return chunks[idx] ?? chunks[0];
}

export const DynamicScene: React.FC<DynamicSceneProps> = ({
  scene,
  sceneIndex,
  totalScenes,
  language,
  showSubtitles,
  sceneStartSec = 0,
  subtitleWords,
  sceneAmplitudes,
  isVertical = false,
  hookTitle,
  disableEnterTransition = false,
  disableExitTransition = false,
  contiguousFrameOffset = 0,
  contiguousTotalFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const durationInFrames = Math.round(scene.durationSeconds * fps);
  const { visuals } = scene;
  const narration = scene.narration[language];

  const audioAmplitude =
    sceneAmplitudes && sceneAmplitudes.length > 0
      ? sceneAmplitudes[Math.min(frame, sceneAmplitudes.length - 1)]
      : undefined;

  const isSpeaking =
    typeof audioAmplitude === 'number'
      ? audioAmplitude > 0.06
      : frame >= 6 && frame <= durationInFrames - 14;

  const activeSubtitle = showSubtitles
    ? getActiveSubtitleChunk(
        narration,
        frame,
        fps,
        durationInFrames,
        sceneStartSec,
        subtitleWords
      )
    : undefined;

  // -------------------------------------------------------------------------
  // ARCHETYPE 1: kinetic_hook (Full-screen typography + marker sweep + big stat)
  // -------------------------------------------------------------------------
  const renderKineticHook = () => {
    const headline = visuals.headline[language];
    const highlight = t(visuals.highlightPhrase, language);
    const subheadline = t(visuals.subheadline, language);
    const bigStat = visuals.bigStat;
    const pills = visuals.cards ?? [];

    const titleEnter = spring({
      frame: Math.max(0, frame - 4),
      fps,
      config: { damping: 16, stiffness: 150 },
    });
    const markerSweep = interpolate(frame, [16, 42], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    const statBeat = spring({
      frame: Math.max(0, frame - 90), // ~3.0s beat
      fps,
      config: { damping: 14, stiffness: 165 },
    });
    const pillsBeat = spring({
      frame: Math.max(0, frame - 175), // ~5.8s beat
      fps,
      config: { damping: 16, stiffness: 155 },
    });

    const statPalette = THEME.accents[bigStat?.accent ?? 'rose'];
    const highlightParts =
      highlight && headline.includes(highlight)
        ? headline.split(highlight)
        : null;

    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          paddingBottom: 68,
          gap: 36,
          textAlign: 'center',
        }}
      >
        {/* Giant Kinetic Headline with Animated Highlighter Marker Sweep */}
        <div
          style={{
            maxWidth: 1480,
            transform: `translateY(${interpolate(titleEnter, [0, 1], [28, 0])}px)`,
            opacity: titleEnter,
          }}
        >
          <div
            style={{
              fontSize: 92,
              fontWeight: 900,
              letterSpacing: '-0.04em',
              lineHeight: 1.04,
              color: THEME.ink,
            }}
          >
            {highlightParts ? (
              <>
                {highlightParts[0]}
                <span style={{ position: 'relative', display: 'inline-block', padding: '0 12px' }}>
                  <span
                    style={{
                      position: 'absolute',
                      inset: '8px 0 4px 0',
                      backgroundColor: statPalette.soft,
                      borderBottom: `6px solid ${statPalette.main}`,
                      borderRadius: 10,
                      transformOrigin: 'left center',
                      transform: `scaleX(${markerSweep})`,
                      zIndex: 0,
                    }}
                  />
                  <span style={{ position: 'relative', zIndex: 1, color: statPalette.text }}>
                    {highlight}
                  </span>
                </span>
                {highlightParts[1]}
              </>
            ) : (
              headline
            )}
          </div>

          {subheadline ? (
            <div
              style={{
                marginTop: 18,
                fontSize: 32,
                fontWeight: 500,
                color: THEME.inkMuted,
              }}
            >
              {subheadline}
            </div>
          ) : null}
        </div>

        {/* Beat 2 (~3s): Giant Stat Callout */}
        {bigStat ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 44,
              transform: `scale(${interpolate(statBeat, [0, 1], [0.86, 1])})`,
              opacity: statBeat,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span
                style={{
                  fontFamily: THEME.fonts.mono,
                  fontSize: 108,
                  fontWeight: 900,
                  letterSpacing: '-0.03em',
                  lineHeight: 1,
                  color: statPalette.main,
                }}
              >
                {bigStat.value}
              </span>
              <span
                style={{
                  marginTop: 8,
                  fontFamily: THEME.fonts.mono,
                  fontSize: 20,
                  fontWeight: 700,
                  color: THEME.inkMuted,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                }}
              >
                {bigStat.label[language]}
              </span>
            </div>

            {bigStat.secondaryValue ? (
              <>
                <div style={{ width: 3, height: 110, backgroundColor: THEME.borderSoft }} />
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span
                    style={{
                      fontFamily: THEME.fonts.mono,
                      fontSize: 82,
                      fontWeight: 900,
                      lineHeight: 1,
                      color: THEME.ink,
                    }}
                  >
                    {bigStat.secondaryValue}
                  </span>
                  {bigStat.secondaryLabel ? (
                    <span
                      style={{
                        marginTop: 10,
                        fontFamily: THEME.fonts.mono,
                        fontSize: 19,
                        fontWeight: 700,
                        color: THEME.inkMuted,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                      }}
                    >
                      {bigStat.secondaryLabel[language]}
                    </span>
                  ) : null}
                </div>
              </>
            ) : null}
          </div>
        ) : null}

        {/* Beat 3 (~6s): Lightweight Floating Pills */}
        {pills.length > 0 ? (
          <div
            style={{
              display: 'flex',
              gap: 20,
              flexWrap: 'wrap',
              justifyContent: 'center',
              opacity: pillsBeat,
              transform: `translateY(${interpolate(pillsBeat, [0, 1], [16, 0])}px)`,
            }}
          >
            {pills.map((pill) => {
              const p = THEME.accents[pill.accent ?? 'slate'];
              return (
                <div
                  key={pill.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '12px 24px',
                    borderRadius: 999,
                    backgroundColor: p.soft,
                    border: `2px solid ${p.border}`,
                  }}
                >
                  <IconGlyph name={pill.icon} size={22} color={p.main} />
                  <span style={{ fontSize: 22, fontWeight: 700, color: THEME.ink }}>
                    {pill.title[language]}
                  </span>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    );
  };

  // -------------------------------------------------------------------------
  // ARCHETYPE 2: split_versus (50/50 contrasting split-screen + sliding divider)
  // -------------------------------------------------------------------------
  const renderSplitVersus = () => {
    const cards = visuals.cards ?? [];
    const left = cards[0];
    const right = cards[1];
    const dividerGrow = interpolate(frame, [8, 34], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    const leftSlide = spring({
      frame: Math.max(0, frame - 14),
      fps,
      config: { damping: 16, stiffness: 150 },
    });
    const rightSlide = spring({
      frame: Math.max(0, frame - 42),
      fps,
      config: { damping: 16, stiffness: 150 },
    });
    const subBeat = spring({
      frame: Math.max(0, frame - 105), // ~3.5s beat
      fps,
      config: { damping: 15, stiffness: 160 },
    });

    const leftPal = THEME.accents[left?.accent ?? 'blue'];
    const rightPal = THEME.accents[right?.accent ?? 'rose'];

    return (
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 610,
          display: 'flex',
          alignItems: 'stretch',
          borderRadius: 24,
          overflow: 'hidden',
          marginBottom: 48,
        }}
      >
        {/* Left Half */}
        {left ? (
          <div
            style={{
              flex: 1,
              backgroundColor: leftPal.soft,
              padding: '44px 54px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              position: 'relative',
              opacity: leftSlide,
              transform: `translateX(${interpolate(leftSlide, [0, 1], [-40, 0])}px)`,
            }}
          >
            <div style={{ position: 'absolute', right: 36, bottom: 28, opacity: 0.09, pointerEvents: 'none' }}>
              <IconGlyph name={left.icon} size={180} color={leftPal.main} strokeWidth={1.6} />
            </div>

            {left.badge ? (
              <span
                style={{
                  alignSelf: 'flex-start',
                  fontFamily: THEME.fonts.mono,
                  fontSize: 17,
                  fontWeight: 800,
                  color: leftPal.text,
                  backgroundColor: THEME.bgCard,
                  border: `2px solid ${leftPal.border}`,
                  padding: '6px 16px',
                  borderRadius: 999,
                  marginBottom: 20,
                }}
              >
                {left.badge}
              </span>
            ) : null}

            <div style={{ fontSize: 48, fontWeight: 900, letterSpacing: '-0.03em', color: THEME.ink, lineHeight: 1.1 }}>
              {left.title[language]}
            </div>

            {left.subtitle ? (
              <div
                style={{
                  marginTop: 18,
                  fontSize: 27,
                  fontWeight: 500,
                  color: THEME.inkMuted,
                  lineHeight: 1.4,
                  maxWidth: 620,
                  opacity: subBeat,
                  transform: `translateY(${interpolate(subBeat, [0, 1], [12, 0])}px)`,
                }}
              >
                {left.subtitle[language]}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Sliding Center Divider */}
        <div
          style={{
            width: 5,
            backgroundColor: THEME.ink,
            transformOrigin: 'top center',
            transform: `scaleY(${dividerGrow})`,
            position: 'relative',
            zIndex: 2,
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: `translate(-50%, -50%) scale(${dividerGrow})`,
              width: 68,
              height: 68,
              borderRadius: 999,
              backgroundColor: THEME.ink,
              color: THEME.bg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: THEME.fonts.mono,
              fontSize: 22,
              fontWeight: 900,
              boxShadow: '0 6px 18px rgba(24,24,27,0.22)',
            }}
          >
            VS
          </div>
        </div>

        {/* Right Half */}
        {right ? (
          <div
            style={{
              flex: 1,
              backgroundColor: rightPal.soft,
              padding: '44px 54px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              position: 'relative',
              opacity: rightSlide,
              transform: `translateX(${interpolate(rightSlide, [0, 1], [40, 0])}px)`,
            }}
          >
            <div style={{ position: 'absolute', right: 36, bottom: 28, opacity: 0.09, pointerEvents: 'none' }}>
              <IconGlyph name={right.icon} size={180} color={rightPal.main} strokeWidth={1.6} />
            </div>

            {right.badge ? (
              <span
                style={{
                  alignSelf: 'flex-start',
                  fontFamily: THEME.fonts.mono,
                  fontSize: 17,
                  fontWeight: 800,
                  color: rightPal.text,
                  backgroundColor: THEME.bgCard,
                  border: `2px solid ${rightPal.border}`,
                  padding: '6px 16px',
                  borderRadius: 999,
                  marginBottom: 20,
                }}
              >
                {right.badge}
              </span>
            ) : null}

            <div style={{ fontSize: 48, fontWeight: 900, letterSpacing: '-0.03em', color: THEME.ink, lineHeight: 1.1 }}>
              {right.title[language]}
            </div>

            {right.subtitle ? (
              <div
                style={{
                  marginTop: 18,
                  fontSize: 27,
                  fontWeight: 500,
                  color: THEME.inkMuted,
                  lineHeight: 1.4,
                  maxWidth: 620,
                  opacity: subBeat,
                  transform: `translateY(${interpolate(subBeat, [0, 1], [12, 0])}px)`,
                }}
              >
                {right.subtitle[language]}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    );
  };

  // -------------------------------------------------------------------------
  // ARCHETYPE 3: timeline_track (Horizontal panning milestone track)
  // -------------------------------------------------------------------------
  const renderTimelineTrack = () => {
    const nodes = visuals.cards ?? [];
    const count = Math.max(1, nodes.length);
    const activeFloat = interpolate(
      frame,
      [12, Math.max(24, durationInFrames - 36)],
      [0, count - 1],
      { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
    );
    const trackProgress = interpolate(
      frame,
      [10, Math.max(24, durationInFrames - 30)],
      [0, 1],
      { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) }
    );
    const panX = count > 3 ? interpolate(trackProgress, [0, 1], [120, -140]) : 0;

    return (
      <div
        style={{
          width: '100%',
          height: 610,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          paddingBottom: 60,
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            transform: `translateX(${panX}px)`,
          }}
        >
          {/* Continuous horizontal axis line */}
          <div
            style={{
              position: 'absolute',
              left: 80,
              right: 80,
              top: 72,
              height: 6,
              backgroundColor: THEME.borderSoft,
              borderRadius: 999,
            }}
          >
            <div
              style={{
                width: `${trackProgress * 100}%`,
                height: '100%',
                backgroundColor: THEME.ink,
                borderRadius: 999,
              }}
            />
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-around',
              alignItems: 'flex-start',
              gap: 28,
              padding: '0 40px',
            }}
          >
            {nodes.map((node, i) => {
              const distance = Math.abs(activeFloat - i);
              const isHighlighted = distance < 0.65;
              const nodePop = spring({
                frame: Math.max(0, frame - (10 + i * Math.round((durationInFrames * 0.68) / count))),
                fps,
                config: { damping: 14, stiffness: 170 },
              });
              const pal = THEME.accents[node.accent ?? 'blue'];

              return (
                <div
                  key={node.id}
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    opacity: interpolate(nodePop, [0, 1], [0.25, 1]),
                    transform: `scale(${isHighlighted ? 1.07 : 0.96})`,
                  }}
                >
                  {/* Badge above rail */}
                  <span
                    style={{
                      fontFamily: THEME.fonts.mono,
                      fontSize: 16,
                      fontWeight: 800,
                      color: isHighlighted ? '#FAF9F5' : pal.text,
                      backgroundColor: isHighlighted ? pal.main : pal.soft,
                      border: `2px solid ${pal.main}`,
                      padding: '5px 14px',
                      borderRadius: 999,
                      marginBottom: 16,
                    }}
                  >
                    {node.badge ?? `0${i + 1}`}
                  </span>

                  {/* Timeline Milestone Circle */}
                  <div
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: 999,
                      backgroundColor: THEME.bgCard,
                      border: `4px solid ${isHighlighted ? pal.main : THEME.ink}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: isHighlighted ? `0 0 0 10px ${pal.soft}` : undefined,
                      marginBottom: 24,
                      position: 'relative',
                      zIndex: 2,
                    }}
                  >
                    <IconGlyph name={node.icon} size={28} color={isHighlighted ? pal.main : THEME.ink} />
                  </div>

                  {/* Borderless Milestone Text */}
                  <div style={{ fontSize: 30, fontWeight: 900, color: THEME.ink, lineHeight: 1.15 }}>
                    {node.title[language]}
                  </div>
                  {node.subtitle ? (
                    <div style={{ marginTop: 10, fontSize: 20, fontWeight: 500, color: THEME.inkMuted, lineHeight: 1.38, maxWidth: 340 }}>
                      {node.subtitle[language]}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  // -------------------------------------------------------------------------
  // ARCHETYPE 4: presenter_breakdown (Close-up / bust presenter + borderless SVG)
  // -------------------------------------------------------------------------
  const renderPresenterBreakdown = () => {
    const metrics = visuals.metrics ?? [];
    const items = visuals.cards ?? [];
    const charSpec = visuals.character;
    const isRightChar = charSpec?.position === 'right' || charSpec?.position === 'bottom-right';
    const floatY = Math.sin((frame / fps) * 2.3) * 4;

    return (
      <div
        style={{
          width: '100%',
          height: 620,
          display: 'flex',
          flexDirection: isRightChar ? 'row-reverse' : 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 56,
          paddingBottom: 56,
        }}
      >
        {/* Expressive Presenter with Bust/Closeup Crop */}
        {charSpec && charSpec.position !== 'hidden' ? (
          <div style={{ width: 340, display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
            <StickCharacter
              expression={charSpec.expression}
              audioAmplitude={audioAmplitude}
              isSpeaking={isSpeaking}
              speechText={narration}
              speechBubble={t(charSpec.speechBubble, language)}
              flipX={isRightChar}
              crop={charSpec.crop ?? 'bust'}
              scale={1.18}
              accent="blue"
            />
          </div>
        ) : null}

        {/* Borderless Floating Graphics Stage */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 26,
          }}
        >
          {/* Floating borderless metric bars (no heavy box border) */}
          {metrics.map((m, idx) => {
            const p = spring({
              frame: Math.max(0, frame - (10 + idx * 24)),
              fps,
              config: { damping: 16, stiffness: 150 },
            });
            const fill = interpolate(
              frame,
              [14 + idx * 24, 52 + idx * 24],
              [0, 1],
              { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }
            );
            const pal = THEME.accents[m.accent ?? 'blue'];
            const currentVal = m.value * fill;
            const formatted =
              (m.decimals ?? 0) > 0
                ? currentVal.toFixed(m.decimals)
                : Math.round(currentVal).toLocaleString('en-US');
            const barPct = m.maxValue ? Math.min(100, (currentVal / m.maxValue) * 100) : fill * 100;

            return (
              <div
                key={m.label.en}
                style={{
                  opacity: p,
                  transform: `translateX(${interpolate(p, [0, 1], [24, 0])}px)`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span style={{ fontSize: 25, fontWeight: 700, color: THEME.ink }}>{m.label[language]}</span>
                  <span style={{ fontFamily: THEME.fonts.mono, fontSize: 44, fontWeight: 900, color: pal.main }}>
                    {m.prefix ?? ''}{formatted}{m.suffix ?? ''}
                  </span>
                </div>
                <div style={{ height: 14, borderRadius: 999, backgroundColor: THEME.bgSubtle, overflow: 'hidden' }}>
                  <div style={{ width: `${barPct}%`, height: '100%', backgroundColor: pal.main, borderRadius: 999 }} />
                </div>
              </div>
            );
          })}

          {/* Floating borderless callouts / shields */}
          {items.length > 0 ? (
            <div
              style={{
                display: items.length >= 4 ? 'grid' : 'flex',
                gridTemplateColumns: items.length >= 4 ? 'repeat(2, 1fr)' : undefined,
                flexDirection: items.length >= 4 ? undefined : 'column',
                gap: 20,
              }}
            >
              {items.map((item, idx) => {
                const p = spring({
                  frame: Math.max(0, frame - (16 + idx * 22)),
                  fps,
                  config: { damping: 15, stiffness: 165 },
                });
                const pal = THEME.accents[item.accent ?? 'blue'];
                return (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 20,
                      padding: '14px 20px',
                      borderLeft: `5px solid ${pal.main}`,
                      backgroundColor: pal.soft,
                      borderRadius: '0 16px 16px 0',
                      opacity: p,
                      transform: `translateY(${floatY * (idx % 2 === 0 ? 0.35 : -0.35)}px) translateX(${interpolate(
                        p,
                        [0, 1],
                        [24, 0]
                      )}px)`,
                    }}
                  >
                    <IconGlyph name={item.icon} size={32} color={pal.main} />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span style={{ fontSize: 26, fontWeight: 800, color: THEME.ink }}>
                          {item.title[language]}
                        </span>
                        {item.badge ? (
                          <span
                            style={{
                              fontFamily: THEME.fonts.mono,
                              fontSize: 13,
                              fontWeight: 800,
                              color: pal.text,
                              padding: '2px 10px',
                              borderRadius: 999,
                              backgroundColor: THEME.bgCard,
                            }}
                          >
                            {item.badge}
                          </span>
                        ) : null}
                      </div>
                      {item.subtitle ? (
                        <div style={{ fontSize: 19, color: THEME.inkMuted, marginTop: 4 }}>
                          {item.subtitle[language]}
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
    );
  };

  // -------------------------------------------------------------------------
  // Legacy / POC Scene Renderers (kept intact for ai-token-poc compatibility)
  // -------------------------------------------------------------------------
  const renderIntroConcept = () => {
    const cards = visuals.cards ?? [];
    const leftCard = cards[0];
    const rightCard = cards[1];
    const isTokenScene = scene.id.includes('token') || cards[0]?.id === 'human-text';
    const arrowLabel = isTokenScene
      ? language === 'es'
        ? 'TOKENIZAR'
        : 'TOKENIZE'
      : undefined;

    return (
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 640,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: 56,
        }}
      >
        {visuals.character && visuals.character.position !== 'hidden' ? (
          <div style={{ width: 320, display: 'flex', justifyContent: 'center' }}>
            <StickCharacter
              expression={visuals.character.expression}
              audioAmplitude={audioAmplitude}
              isSpeaking={isSpeaking}
              speechText={narration}
              speechBubble={t(visuals.character.speechBubble, language)}
              crop={visuals.character.crop ?? 'full'}
              accent="blue"
              scale={1.08}
            />
          </div>
        ) : null}

        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 24,
            paddingLeft: 24,
          }}
        >
          {leftCard ? (
            <DiagramCard
              title={leftCard.title[language]}
              subtitle={t(leftCard.subtitle, language)}
              badge={leftCard.badge}
              icon={leftCard.icon}
              accent={leftCard.accent ?? 'slate'}
              delayFrames={12}
              width={450}
            />
          ) : null}

          {leftCard && rightCard ? (
            <svg
              width={arrowLabel ? 240 : 140}
              height="120"
              viewBox={arrowLabel ? '0 0 240 120' : '0 0 140 120'}
              style={{ overflow: 'visible', flexShrink: 0 }}
            >
              <FlowArrow
                from={[12, 68]}
                to={[arrowLabel ? 224 : 126, 68]}
                label={arrowLabel}
                accent="blue"
                delayFrames={28}
                durationFrames={22}
                strokeWidth={4.5}
              />
            </svg>
          ) : null}

          {rightCard ? (
            <DiagramCard
              title={rightCard.title[language]}
              subtitle={t(rightCard.subtitle, language)}
              badge={rightCard.badge}
              icon={rightCard.icon}
              accent={rightCard.accent ?? 'blue'}
              delayFrames={46}
              width={450}
              highlighted
            />
          ) : null}
        </div>
      </div>
    );
  };

  const renderTokenSplit = () => {
    const tokens = visuals.tokens ?? [];
    const outputCard = visuals.cards?.[0];
    const promptText = t(visuals.sourcePrompt, language) ?? '"Understanding AI!"';

    const promptSpring = spring({
      frame: Math.max(0, frame - 6),
      fps,
      config: { damping: 16, stiffness: 165 },
    });

    return (
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 650,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-start',
          paddingTop: 12,
        }}
      >
        <div
          style={{
            backgroundColor: THEME.bgCard,
            border: `2.5px solid ${THEME.ink}`,
            borderRadius: 18,
            padding: '16px 40px',
            boxShadow: `6px 6px 0px ${THEME.ink}`,
            fontFamily: THEME.fonts.mono,
            fontSize: 38,
            fontWeight: 800,
            color: THEME.ink,
            transform: `scale(${interpolate(promptSpring, [0, 1], [0.9, 1])})`,
            opacity: promptSpring,
          }}
        >
          {promptText}
        </div>

        <svg width="320" height="92" viewBox="0 0 320 92" style={{ overflow: 'visible', flexShrink: 0 }}>
          <FlowArrow
            from={[160, 10]}
            to={[160, 82]}
            label={language === 'es' ? 'DIVIDIR' : 'SPLIT'}
            accent="amber"
            delayFrames={20}
            durationFrames={18}
          />
        </svg>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
          {tokens.map((tok, i) => {
            const tokSpring = spring({
              frame: Math.max(0, frame - (32 + i * 8)),
              fps,
              config: { damping: 14, stiffness: 190 },
            });
            const palette = THEME.accents[tok.accent ?? 'blue'];
            return (
              <div
                key={`${tok.text}-${tok.tokenId}`}
                style={{
                  backgroundColor: palette.soft,
                  border: `2.5px solid ${THEME.ink}`,
                  borderRadius: 18,
                  padding: '14px 26px',
                  boxShadow: `5px 5px 0px ${palette.main}`,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                  minWidth: 162,
                  transform: `translateY(${interpolate(tokSpring, [0, 1], [26, 0])}px) scale(${interpolate(
                    tokSpring,
                    [0, 1],
                    [0.85, 1]
                  )})`,
                  opacity: tokSpring,
                }}
              >
                <span style={{ fontFamily: THEME.fonts.mono, fontSize: 34, fontWeight: 800, color: THEME.ink, whiteSpace: 'pre' }}>
                  {tok.text}
                </span>
                <span
                  style={{
                    fontFamily: THEME.fonts.mono,
                    fontSize: 17,
                    fontWeight: 700,
                    color: palette.text,
                    backgroundColor: THEME.bgCard,
                    border: `1.5px solid ${palette.border}`,
                    padding: '3px 10px',
                    borderRadius: 999,
                  }}
                >
                  #{tok.tokenId}
                </span>
              </div>
            );
          })}
        </div>

        <svg width="320" height="92" viewBox="0 0 320 92" style={{ overflow: 'visible', flexShrink: 0 }}>
          <FlowArrow
            from={[160, 10]}
            to={[160, 82]}
            label={language === 'es' ? 'MAPEAR IDs' : 'MAP IDs'}
            accent="blue"
            delayFrames={74}
            durationFrames={18}
          />
        </svg>

        {outputCard ? (
          <div>
            <DiagramCard
              title={outputCard.title[language]}
              subtitle={t(outputCard.subtitle, language)}
              badge={outputCard.badge}
              icon={outputCard.icon}
              accent={outputCard.accent ?? 'blue'}
              delayFrames={84}
              width={660}
              highlighted
            />
          </div>
        ) : null}

        {visuals.character && visuals.character.position !== 'hidden' ? (
          <div style={{ position: 'absolute', right: 28, bottom: 66 }}>
            <StickCharacter
              expression={visuals.character.expression}
              audioAmplitude={audioAmplitude}
              isSpeaking={isSpeaking}
              speechText={narration}
              flipX
              scale={0.92}
              accent="amber"
            />
          </div>
        ) : null}
      </div>
    );
  };

  const renderMetricBreakdown = () => {
    const metrics = visuals.metrics ?? [];
    const summaryCard = visuals.cards?.[0];
    return (
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 640,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 56,
          paddingBottom: 56,
        }}
      >
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 880 }}>
          {metrics.map((metric, idx) => (
            <AnimatedCounter
              key={metric.label.en}
              label={metric.label[language]}
              value={metric.value}
              prefix={metric.prefix}
              suffix={metric.suffix}
              maxValue={metric.maxValue}
              decimals={metric.decimals}
              accent={metric.accent ?? 'blue'}
              delayFrames={10 + idx * 18}
              durationFrames={34}
            />
          ))}
        </div>

        <div style={{ width: 580, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 }}>
          {visuals.character && visuals.character.position !== 'hidden' ? (
            <StickCharacter
              expression={visuals.character.expression}
              audioAmplitude={audioAmplitude}
              isSpeaking={isSpeaking}
              speechText={narration}
              speechBubble={t(visuals.character.speechBubble, language)}
              flipX
              scale={0.94}
              accent="emerald"
            />
          ) : null}

          {summaryCard ? (
            <DiagramCard
              title={summaryCard.title[language]}
              subtitle={t(summaryCard.subtitle, language)}
              badge={summaryCard.badge}
              icon={summaryCard.icon}
              accent={summaryCard.accent ?? 'rose'}
              delayFrames={62}
              width={520}
              highlighted
            />
          ) : null}
        </div>
      </div>
    );
  };

  const renderFlowOrComparison = () => {
    const cards = visuals.cards ?? [];
    return (
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 620,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 28,
          paddingBottom: 56,
        }}
      >
        {visuals.customAssetPath ? (
          <Img
            src={staticFile(visuals.customAssetPath)}
            style={{
              width: 560,
              height: 360,
              objectFit: 'cover',
              borderRadius: 20,
              border: `2.5px solid ${THEME.ink}`,
              boxShadow: `6px 6px 0px ${THEME.ink}`,
            }}
          />
        ) : null}

        {cards.map((card, i) => (
          <DiagramCard
            key={card.id}
            title={card.title[language]}
            subtitle={t(card.subtitle, language)}
            badge={card.badge}
            icon={card.icon}
            accent={card.accent ?? 'blue'}
            delayFrames={10 + i * 18}
            width={cards.length >= 3 ? 440 : 540}
            highlighted={i === cards.length - 1}
          />
        ))}
      </div>
    );
  };

  const isThreeToon = scene.engine === 'three_toon';
  const isContinuousWorld = scene.engine === 'continuous_world';
  const isVoxelWorld = scene.engine === 'voxel_world';

  const renderBody = () => {
    if (isVoxelWorld) {
      return (
        <VoxelWorldScene
          spec={visuals.voxelWorld}
          durationInFrames={durationInFrames}
          language={language}
          isVertical={isVertical}
        />
      );
    }
    if (isContinuousWorld) {
      return (
        <ContinuousWorldScene
          spec={visuals.continuousWorld}
          durationInFrames={durationInFrames}
          language={language}
          isVertical={isVertical}
          contiguousFrameOffset={contiguousFrameOffset}
          contiguousTotalFrames={contiguousTotalFrames}
        />
      );
    }
    if (isThreeToon) {
      return (
        <ThreeWorldScene
          spec={visuals.threeSpec}
          durationInFrames={durationInFrames}
          language={language}
          isVertical={isVertical}
        />
      );
    }
    if (visuals.diagramKind?.startsWith('world-php-')) {
      return (
        <PhpHttpsWorld
          kind={visuals.diagramKind}
          language={language}
          audioAmplitude={audioAmplitude}
          isSpeaking={isSpeaking}
          narration={narration}
          isVertical={isVertical}
        />
      );
    }
    if (visuals.diagramKind?.startsWith('world-')) {
      return (
        <NvidiaWorld
          kind={visuals.diagramKind}
          language={language}
          audioAmplitude={audioAmplitude}
          isSpeaking={isSpeaking}
          narration={narration}
          isVertical={isVertical}
        />
      );
    }
    switch (scene.type) {
      case 'kinetic_hook':
        return renderKineticHook();
      case 'split_versus':
        return renderSplitVersus();
      case 'timeline_track':
        return renderTimelineTrack();
      case 'presenter_breakdown':
        return renderPresenterBreakdown();
      case 'full_canvas_metaphor':
      case 'custom-diagram':
        return (
          <NvidiaDiagram
            kind={visuals.diagramKind ?? 'singapore-diversion'}
            language={language}
          />
        );
      case 'intro-concept':
        return renderIntroConcept();
      case 'token-split':
        return renderTokenSplit();
      case 'metric-breakdown':
        return renderMetricBreakdown();
      case 'flow-pipeline':
      case 'comparison':
      default:
        return renderFlowOrComparison();
    }
  };

  const ambientAccent =
    visuals.bigStat?.accent ??
    visuals.cards?.[0]?.accent ??
    visuals.metrics?.[0]?.accent ??
    'blue';

  return (
    <SceneContainer
      sectionTag={t(visuals.sectionTag, language)}
      headline={visuals.headline[language]}
      subheadline={t(visuals.subheadline, language)}
      sceneIndex={sceneIndex}
      totalScenes={totalScenes}
      durationInFrames={durationInFrames}
      language={language}
      subtitleText={activeSubtitle}
      backgroundStyle={
        isContinuousWorld ? 'dots' : sceneIndex % 2 === 0 ? 'dots' : 'grid'
      }
      camera={visuals.camera}
      compactHeader={scene.type === 'kinetic_hook'}
      ambientAccent={ambientAccent}
      isVertical={isVertical}
      diagramKind={visuals.diagramKind}
      hookTitle={hookTitle}
      subtitleWords={subtitleWords}
      sceneStartSec={sceneStartSec}
      narration={narration}
      showSubtitles={showSubtitles}
      bypass2DCameraRig={isThreeToon || isContinuousWorld || isVoxelWorld}
      disableEnterTransition={disableEnterTransition}
      disableExitTransition={disableExitTransition}
    >
      {renderBody()}
    </SceneContainer>
  );
};
