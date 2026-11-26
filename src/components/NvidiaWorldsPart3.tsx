import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../styles/theme';
import type { WorldProps } from './NvidiaWorldsPart1';
import { FlowArrow } from './FlowArrow';
import { StickCharacter } from './StickCharacter';

const E = THEME.accents.emerald.main; // #76B900
const ET = THEME.accents.emerald.text; // #A3E635
const C = THEME.accents.blue.main; // #38BDF8
const CT = THEME.accents.blue.text; // #7DD3FC
const R = THEME.accents.rose.main; // #F43F5E
const G = THEME.accents.amber.main; // #FBBF24
const GT = THEME.accents.amber.text; // #FDE68A
const S = THEME.accents.slate.main; // #94A3B8
const INK = THEME.ink;

export const NvidiaWorldsPart3: React.FC<WorldProps> = ({
  kind,
  language,
  audioAmplitude,
  isSpeaking = true,
  narration,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isEs = language === 'es';
  const floatY = Math.sin((frame / fps) * 2.2) * 6;

  // 19. s19: Comeback Surge (+31.5%, +$1T in 1 Day, Best Since 2003)
  if (kind === 'world-comeback-surge') {
    const crashFade = interpolate(frame, [0, 30], [0.15, 0.55], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const surgeDraw = interpolate(frame, [26, 108], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    const jensenPop = spring({
      frame: Math.max(0, frame - 14),
      fps,
      config: { damping: 12, stiffness: 185 },
    });
    const peakPop = spring({
      frame: Math.max(0, frame - 96),
      fps,
      config: { damping: 11, stiffness: 190 },
    });
    const trilPop = spring({
      frame: Math.max(0, frame - 140),
      fps,
      config: { damping: 12, stiffness: 180 },
    });
    const burstProgress = interpolate(frame, [96, 185], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.quad),
    });

    const surgeBars = [
      { x: 250, y: 420, h: 90, up: false },
      { x: 370, y: 530, h: 125, up: false },
      { x: 490, y: 650, h: 145, up: false },
      { x: 610, y: 740, h: 110, up: false },
      { x: 760, y: 680, h: 130, up: true },
      { x: 890, y: 550, h: 185, up: true },
      { x: 1020, y: 410, h: 215, up: true },
      { x: 1150, y: 295, h: 170, up: true },
    ];

    const sparks = [
      [-110, -70], [-50, -115], [55, -105], [115, -55], [95, 55], [-85, 45], [140, -15],
    ];

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        <defs>
          <filter id="glow-emerald-s19" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="12" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="surge-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={E} stopOpacity="0.34" />
            <stop offset="100%" stopColor={E} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Subtle horizon bands */}
        <line x1="140" y1="240" x2="1780" y2="240" stroke="rgba(255,255,255,0.06)" strokeDasharray="10 12" strokeWidth="2" />
        <line x1="140" y1="530" x2="1780" y2="530" stroke="rgba(255,255,255,0.06)" strokeDasharray="10 12" strokeWidth="2" />
        <line x1="140" y1="810" x2="1780" y2="810" stroke="rgba(255,255,255,0.08)" strokeWidth="2" />

        {/* Background candles */}
        {surgeBars.map((b, idx) => {
          const cSpring = spring({
            frame: Math.max(0, frame - (b.up ? 28 + (idx - 4) * 14 : idx * 5)),
            fps,
            config: { damping: 14, stiffness: 170 },
          });
          return (
            <g key={b.x} opacity={cSpring * (b.up ? 0.42 : 0.25)}>
              <line x1={b.x} y1={b.y - b.h * 0.65} x2={b.x} y2={b.y + b.h * 0.65} stroke={b.up ? E : R} strokeWidth="3.5" />
              <rect x={b.x - 18} y={b.y - b.h * 0.42} width="36" height={b.h * 0.84} rx="6" fill={b.up ? E : R} />
            </g>
          );
        })}

        {/* Ghosted Act 1 crash curve on left */}
        <path
          d="M 210 380 L 370 500 L 520 665 L 670 765"
          fill="none"
          stroke={R}
          strokeWidth="6"
          strokeDasharray="12 10"
          opacity={crashFade}
        />
        <text x="220" y="345" fontFamily={THEME.fonts.mono} fontSize="26" fontWeight="800" fill={R} opacity={crashFade + 0.15}>
          -48%
        </text>

        {/* Inflection Marker: JENSEN RETURNS */}
        <g transform={`translate(670, 765) scale(${jensenPop})`} opacity={jensenPop}>
          <circle cx="0" cy="0" r="36" fill="rgba(118,185,0,0.22)" />
          <circle cx="0" cy="0" r="14" fill={E} />
          <line x1="0" y1="-44" x2="0" y2="-115" stroke={E} strokeWidth="3" strokeDasharray="6 6" />
          <rect x="-132" y="-168" width="264" height="50" rx="25" fill={THEME.bgElevated} stroke={E} strokeWidth="3" />
          <text x="0" y="-136" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="21" fontWeight="900" fill={ET}>
            {isEs ? 'VUELVE JENSEN' : 'JENSEN RETURNS'}
          </text>
        </g>

        {/* Dramatic Vertical Emerald Comeback Curve */}
        <path
          d="M 670 765 Q 815 730 920 530 T 1185 245 L 1185 810 L 670 810 Z"
          fill="url(#surge-fill)"
          opacity={surgeDraw}
        />
        <path
          d="M 670 765 Q 815 730 920 530 T 1185 245"
          fill="none"
          stroke={E}
          strokeWidth="12"
          strokeLinecap="round"
          filter="url(#glow-emerald-s19)"
          strokeDasharray="1050"
          strokeDashoffset={1050 * (1 - surgeDraw)}
        />

        {/* Burst particles at apex */}
        {sparks.map(([dx, dy], idx) => (
          <circle
            key={idx}
            cx={1185 + dx * burstProgress * 1.4}
            cy={245 + dy * burstProgress * 1.4}
            r={7 - burstProgress * 4}
            fill={idx % 2 === 0 ? ET : G}
            opacity={burstProgress > 0.02 ? (1 - burstProgress) * 0.95 : 0}
          />
        ))}

        {/* Hero Right Callout: +31.5% / +$1T / BEST SINCE 2003 */}
        <g transform={`translate(1185, 245) scale(${peakPop})`} opacity={peakPop}>
          <circle cx="0" cy="0" r="36" fill="rgba(118,185,0,0.28)" />
          <circle cx="0" cy="0" r="15" fill={ET} />
        </g>

        <g transform={`translate(1505, 360) scale(${peakPop})`} opacity={peakPop}>
          <text x="0" y="0" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="126" fontWeight="900" fill={E} filter="url(#glow-emerald-s19)">
            +31.5%
          </text>
          <text x="0" y="48" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="24" fontWeight="800" fill={INK} letterSpacing="0.08em">
            {isEs ? 'EN UNA SESIÓN' : 'IN ONE DAY'}
          </text>
        </g>

        <g transform={`translate(1505, 600) scale(${trilPop})`} opacity={trilPop}>
          <rect x="-210" y="-76" width="420" height="156" rx="28" fill="rgba(28,34,48,0.88)" stroke={G} strokeWidth="3.5" />
          <text x="0" y="-8" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="76" fontWeight="900" fill={G}>
            +$1T
          </text>
          <text x="0" y="42" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="800" fill={GT}>
            {isEs ? 'MEJOR DESDE 2003' : 'BEST SINCE 2003'}
          </text>
        </g>
      </svg>
    );
  }

  // 20. s20: Market Shockwave (+$2.7T US Tech, Nasdaq +6.5%, Semi ETFs +15%, 0 Physical Change)
  if (kind === 'world-market-shockwave') {
    const pulsePhase = (frame % 75) / 75;
    const pulsePhase2 = ((frame + 38) % 75) / 75;
    const corePop = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 12, stiffness: 185 } });
    const b1 = spring({ frame: Math.max(0, frame - 34), fps, config: { damping: 12, stiffness: 180 } });
    const b2 = spring({ frame: Math.max(0, frame - 72), fps, config: { damping: 12, stiffness: 180 } });
    const b3 = spring({ frame: Math.max(0, frame - 110), fps, config: { damping: 12, stiffness: 180 } });
    const flatLineDraw = interpolate(frame, [155, 225], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });

    const beacons = [
      { x: 420, y: 390, val: '+$2.7T', sub: isEs ? 'TECH EE. UU.' : 'US TECH', color: G, p: b1 },
      { x: 1490, y: 345, val: '+6.5%', sub: 'NASDAQ', color: C, p: b2 },
      { x: 1490, y: 635, val: '+15%', sub: isEs ? 'ETFs CHIPS' : 'SEMI ETFs', color: E, p: b3 },
    ];

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        <defs>
          <radialGradient id="shockwave-bg" cx="50%" cy="46%" r="50%">
            <stop offset="0%" stopColor={E} stopOpacity="0.22" />
            <stop offset="55%" stopColor={C} stopOpacity="0.06" />
            <stop offset="100%" stopColor={C} stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="960" cy="485" r="500" fill="url(#shockwave-bg)" />

        {/* Expanding sonar shockwaves */}
        <circle
          cx="960"
          cy="485"
          r={110 + pulsePhase * 520}
          fill="none"
          stroke={E}
          strokeWidth="4"
          opacity={(1 - pulsePhase) * 0.65}
        />
        <circle
          cx="960"
          cy="485"
          r={110 + pulsePhase2 * 520}
          fill="none"
          stroke={C}
          strokeWidth="3"
          opacity={(1 - pulsePhase2) * 0.5}
        />
        <circle cx="960" cy="485" r="245" fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth="2" strokeDasharray="10 12" />
        <circle cx="960" cy="485" r="410" fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="2" strokeDasharray="12 14" />

        {/* Energy beams from NVDA center to market beacons */}
        <FlowArrow from={[840, 460]} to={[565, 410]} accent="amber" delayFrames={24} durationFrames={22} strokeWidth={4.5} />
        <FlowArrow from={[1080, 445]} to={[1335, 370]} accent="blue" delayFrames={62} durationFrames={22} strokeWidth={4.5} />
        <FlowArrow from={[1075, 535]} to={[1335, 610]} accent="emerald" delayFrames={100} durationFrames={22} strokeWidth={4.5} />

        {/* Central Epicenter: NVDA */}
        <g transform={`translate(960, 485) scale(${corePop})`} opacity={corePop}>
          <circle cx="0" cy="0" r="118" fill={THEME.bgElevated} stroke={E} strokeWidth="6" />
          <circle cx="0" cy="0" r="96" fill="rgba(118,185,0,0.14)" />
          <text x="0" y="-4" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="42" fontWeight="900" fill={E}>
            NVDA
          </text>
          <text x="0" y="34" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="800" fill={INK}>
            +$1T
          </text>
        </g>

        {/* Three Ripple Market Beacons */}
        {beacons.map((b) => (
          <g key={b.val} transform={`translate(${b.x}, ${b.y + floatY * 0.4}) scale(${b.p})`} opacity={b.p}>
            <circle cx="0" cy="0" r="126" fill={THEME.bgElevated} stroke={b.color} strokeWidth="5" />
            <text x="0" y="-2" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="54" fontWeight="900" fill={b.color}>
              {b.val}
            </text>
            <text x="0" y="42" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="800" fill={INK}>
              {b.sub}
            </text>
          </g>
        ))}

        {/* Bottom Contrasting Beat: Zero Physical Change */}
        <g opacity={flatLineDraw}>
          <line
            x1="560"
            y1="828"
            x2={560 + 800 * flatLineDraw}
            y2="828"
            stroke={S}
            strokeWidth="3.5"
            strokeDasharray="10 8"
          />
          <rect x="760" y="800" width="400" height="54" rx="27" fill={THEME.bgCard} stroke={R} strokeWidth="2.5" />
          <text x="960" y="835" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="21" fontWeight="900" fill={R}>
            {isEs ? '0 CAMBIO FÍSICO' : '0 PHYSICAL CHANGE'}
          </text>
        </g>
      </svg>
    );
  }

  // 21. s21: $24T 12-Company AI Ecosystem Web + Narrator
  if (kind === 'world-ecosystem-web') {
    const cx = 1210;
    const cy = 500;
    const corePop = spring({ frame: Math.max(0, frame - 12), fps, config: { damping: 12, stiffness: 185 } });
    const badgePop = spring({ frame: Math.max(0, frame - 115), fps, config: { damping: 12, stiffness: 180 } });

    const orbitNodes = [
      { label: 'MSFT', angle: -90, dist: 315, r: 58, color: C, delay: 18 },
      { label: 'GOOG', angle: -57, dist: 330, r: 54, color: C, delay: 24 },
      { label: 'AMZN', angle: -24, dist: 345, r: 54, color: C, delay: 30 },
      { label: 'META', angle: 9, dist: 335, r: 50, color: C, delay: 36 },
      { label: 'TSMC', angle: 42, dist: 325, r: 50, color: G, delay: 42 },
      { label: 'AVGO', angle: 75, dist: 315, r: 46, color: G, delay: 48 },
      { label: 'OpenAI', angle: 112, dist: 318, r: 52, color: E, delay: 54 },
      { label: 'Anthropic', angle: 148, dist: 348, r: 48, color: E, delay: 60 },
      { label: 'ORCL', angle: 182, dist: 335, r: 44, color: S, delay: 66 },
      { label: 'AMD', angle: 214, dist: 325, r: 42, color: R, delay: 72 },
      { label: 'SpaceX', angle: 244, dist: 325, r: 45, color: S, delay: 78 },
    ];

    const packetT = (frame % 60) / 60;

    return (
      <div style={{ position: 'relative', width: 1920, height: 1080 }}>
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Orbital radar web rings */}
          <circle cx={cx} cy={cy} r="335" fill="none" stroke="rgba(148,163,184,0.14)" strokeWidth="2" strokeDasharray="8 10" />
          <circle cx={cx} cy={cy} r="205" fill="none" stroke="rgba(118,185,0,0.18)" strokeWidth="2" />

          {/* Connecting web spokes + moving value pulses */}
          {orbitNodes.map((n, idx) => {
            const rad = (n.angle * Math.PI) / 180;
            const nx = cx + Math.cos(rad) * n.dist;
            const ny = cy + Math.sin(rad) * n.dist;
            const p = spring({
              frame: Math.max(0, frame - n.delay),
              fps,
              config: { damping: 13, stiffness: 175 },
            });
            const t = (packetT + idx * 0.13) % 1;
            const px = interpolate(t, [0, 1], [cx, nx]);
            const py = interpolate(t, [0, 1], [cy, ny]);
            return (
              <g key={n.label} opacity={p}>
                <line x1={cx} y1={cy} x2={nx} y2={ny} stroke={n.color} strokeWidth="2.4" strokeOpacity="0.48" />
                <circle cx={px} cy={py} r="5.5" fill={n.color} opacity="0.9" />
              </g>
            );
          })}

          {/* Cross-ecosystem faint mesh */}
          {orbitNodes.map((n, idx) => {
            const next = orbitNodes[(idx + 1) % orbitNodes.length];
            const r1 = (n.angle * Math.PI) / 180;
            const r2 = (next.angle * Math.PI) / 180;
            return (
              <line
                key={`mesh-${n.label}`}
                x1={cx + Math.cos(r1) * n.dist}
                y1={cy + Math.sin(r1) * n.dist}
                x2={cx + Math.cos(r2) * next.dist}
                y2={cy + Math.sin(r2) * next.dist}
                stroke="rgba(148,163,184,0.16)"
                strokeWidth="1.5"
              />
            );
          })}

          {/* Outer 11 Giant Nodes */}
          {orbitNodes.map((n, idx) => {
            const rad = (n.angle * Math.PI) / 180;
            const nx = cx + Math.cos(rad) * n.dist;
            const ny = cy + Math.sin(rad) * n.dist + Math.sin((frame / fps) * 2 + idx) * 4;
            const p = spring({
              frame: Math.max(0, frame - n.delay),
              fps,
              config: { damping: 12, stiffness: 185 },
            });
            return (
              <g key={`node-${n.label}`} transform={`translate(${nx}, ${ny}) scale(${p})`} opacity={p}>
                <circle cx="0" cy="0" r={n.r} fill={THEME.bgElevated} stroke={n.color} strokeWidth="3.5" />
                <text
                  x="0"
                  y="7"
                  textAnchor="middle"
                  fontFamily={THEME.fonts.mono}
                  fontSize={n.label.length > 6 ? '16' : '21'}
                  fontWeight="900"
                  fill={INK}
                >
                  {n.label}
                </text>
              </g>
            );
          })}

          {/* Central Dominant Hub: NVIDIA */}
          <g transform={`translate(${cx}, ${cy}) scale(${corePop})`} opacity={corePop}>
            <circle cx="0" cy="0" r="118" fill="rgba(118,185,0,0.18)" />
            <circle cx="0" cy="0" r="92" fill={THEME.bgCard} stroke={E} strokeWidth="6" />
            <text x="0" y="-2" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="34" fontWeight="900" fill={E}>
              NVIDIA
            </text>
            <text x="0" y="32" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="18" fontWeight="800" fill={ET}>
              {isEs ? 'NODO CENTRAL' : 'CORE NODE'}
            </text>
          </g>

          {/* Giant Stat Tag top-left above presenter */}
          <g transform={`translate(355, 290) scale(${badgePop})`} opacity={badgePop}>
            <text x="0" y="0" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="112" fontWeight="900" fill={G}>
              $24T
            </text>
            <text x="0" y="42" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="24" fontWeight="800" fill={INK} letterSpacing="0.06em">
              {isEs ? '12 GIGANTES IA' : '12 AI GIANTS'}
            </text>
          </g>
        </svg>

        <div style={{ position: 'absolute', left: 165, bottom: 155 }}>
          <StickCharacter
            expression="curious"
            audioAmplitude={audioAmplitude}
            isSpeaking={isSpeaking}
            speechText={narration}
            speechBubble={isEs ? '¿Red $24B?' : '$24T Web?'}
            crop="closeup"
            gesture="point-right"
            scale={1.24}
            accent="emerald"
          />
        </div>
      </div>
    );
  }

  // 22. s22: Upstream Suppliers Pipeline ($400B Orders, $100B+ HBM)
  if (kind === 'world-upstream-pipeline') {
    const railProgress = interpolate(frame, [16, 170], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.cubic),
    });
    const orderPop = spring({ frame: Math.max(0, frame - 155), fps, config: { damping: 12, stiffness: 185 } });
    const hbmPop = spring({ frame: Math.max(0, frame - 200), fps, config: { damping: 12, stiffness: 180 } });

    const stages = [
      { x: 290, title: 'TSMC', sub: isEs ? 'CHIPS' : 'SILICON', color: C, delay: 18 },
      { x: 650, title: 'HBM', sub: 'SK · SAM · MU', color: G, delay: 56 },
      { x: 1010, title: 'FOXCONN', sub: 'RACKS', color: S, delay: 94 },
      { x: 1350, title: 'CORNING', sub: isEs ? 'ÓPTICA' : 'OPTICS', color: C, delay: 126 },
    ];

    const packetX = interpolate((frame % 54) / 54, [0, 1], [290, 1650]);

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        {/* Horizontal glowing supply rail */}
        <line x1="290" y1="450" x2="1650" y2="450" stroke="rgba(148,163,184,0.18)" strokeWidth="10" strokeLinecap="round" />
        <line
          x1="290"
          y1="450"
          x2={290 + (1650 - 290) * railProgress}
          y2="450"
          stroke={G}
          strokeWidth="10"
          strokeLinecap="round"
        />

        {/* Animated supply flow pulses */}
        <circle cx={packetX} cy="450" r="12" fill={GT} opacity="0.92" />
        <circle cx={((packetX - 290 + 680) % 1360) + 290} cy="450" r="9" fill={E} opacity="0.85" />

        {/* 4 Supplier Nodes with bespoke vector iconography */}
        {stages.map((s, idx) => {
          const pop = spring({
            frame: Math.max(0, frame - s.delay),
            fps,
            config: { damping: 12, stiffness: 185 },
          });
          return (
            <g key={s.title} transform={`translate(${s.x}, ${450 + Math.sin((frame / fps) * 2 + idx) * 4}) scale(${pop})`} opacity={pop}>
              <circle cx="0" cy="0" r="102" fill={THEME.bgElevated} stroke={s.color} strokeWidth="5" />
              {/* Bespoke mini motif inside top of circle */}
              {idx === 0 ? (
                <rect x="-26" y="-62" width="52" height="30" rx="5" fill="none" stroke={s.color} strokeWidth="3" />
              ) : idx === 1 ? (
                <g stroke={s.color} strokeWidth="3" fill="none">
                  <rect x="-26" y="-64" width="52" height="10" rx="2" />
                  <rect x="-26" y="-50" width="52" height="10" rx="2" />
                  <rect x="-26" y="-36" width="52" height="10" rx="2" />
                </g>
              ) : idx === 2 ? (
                <g stroke={s.color} strokeWidth="3" fill="none">
                  <rect x="-22" y="-66" width="44" height="36" rx="4" />
                  <line x1="-14" y1="-54" x2="14" y2="-54" />
                  <line x1="-14" y1="-42" x2="14" y2="-42" />
                </g>
              ) : (
                <g stroke={s.color} strokeWidth="3" fill="none">
                  <path d="M -28 -48 Q 0 -68 28 -48" />
                  <path d="M -28 -38 Q 0 -58 28 -38" />
                </g>
              )}
              <text x="0" y="10" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="29" fontWeight="900" fill={INK}>
                {s.title}
              </text>
              <text x="0" y="44" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="17" fontWeight="800" fill={s.color}>
                {s.sub}
              </text>
            </g>
          );
        })}

        {/* Terminal Receiver: NVIDIA Intake Core */}
        <g transform="translate(1675, 450)">
          <circle cx="0" cy="0" r="118" fill="rgba(118,185,0,0.16)" />
          <rect x="-86" y="-86" width="172" height="172" rx="28" fill={THEME.bgCard} stroke={E} strokeWidth="6" />
          <text x="0" y="-4" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="34" fontWeight="900" fill={E}>
            NVIDIA
          </text>
          <text x="0" y="34" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="18" fontWeight="800" fill={INK}>
            {isEs ? 'FABLESS' : 'FABLESS'}
          </text>
        </g>

        {/* Bottom Commitment Callouts: $400B Total & $100B+ HBM */}
        <g transform={`translate(690, 745) scale(${orderPop})`} opacity={orderPop}>
          <text x="0" y="0" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="104" fontWeight="900" fill={G}>
            $400B
          </text>
          <text x="0" y="42" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="24" fontWeight="800" fill={INK} letterSpacing="0.06em">
            {isEs ? 'PEDIDOS A PROVEEDORES' : 'SUPPLIER COMMITMENTS'}
          </text>
        </g>

        <line x1="1030" y1="670" x2="1030" y2="800" stroke="rgba(255,255,255,0.14)" strokeWidth="3" opacity={hbmPop} />

        <g transform={`translate(1310, 745) scale(${hbmPop})`} opacity={hbmPop}>
          <text x="0" y="0" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="86" fontWeight="900" fill={E}>
            $100B+
          </text>
          <text x="0" y="42" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="24" fontWeight="800" fill={ET} letterSpacing="0.06em">
            {isEs ? 'MEMORIA HBM' : 'HBM CONTRACTS'}
          </text>
        </g>
      </svg>
    );
  }

  // 23. s23: Hyperscalers ($650B Capex, ~50% Sales) -> Vera Rubin 10x Perf/Watt
  if (kind === 'world-vera-rubin-10x') {
    const leftPop = spring({ frame: Math.max(0, frame - 12), fps, config: { damping: 14, stiffness: 170 } });
    const barOldGrow = interpolate(frame, [52, 92], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
    const barRubinGrow = interpolate(frame, [96, 165], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
    const tenXPop = spring({ frame: Math.max(0, frame - 150), fps, config: { damping: 11, stiffness: 190 } });

    const hyperNames = ['MSFT', 'AMZN', 'GOOG', 'META', 'ORCL'];

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        <defs>
          <linearGradient id="rubin-bar" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor={E} stopOpacity="0.45" />
            <stop offset="100%" stopColor={ET} stopOpacity="1" />
          </linearGradient>
        </defs>

        {/* Subtle split centerline */}
        <line x1="940" y1="170" x2="940" y2="850" stroke="rgba(148,163,184,0.2)" strokeWidth="3" strokeDasharray="10 12" />

        {/* LEFT HALF: Hyperscalers ($650B Capex / ~50% of Nvidia Sales) */}
        <g transform={`translate(0, ${interpolate(leftPop, [0, 1], [24, 0])})`} opacity={leftPop}>
          <text x="480" y="245" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="24" fontWeight="800" fill={CT} letterSpacing="0.08em">
            {isEs ? 'HIPERESCALADORES' : 'HYPERSCALERS'}
          </text>

          <text x="480" y="385" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="124" fontWeight="900" fill={C}>
            $650B
          </text>
          <text x="480" y="438" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="26" fontWeight="800" fill={INK}>
            {isEs ? 'CAPEX IA' : 'AI CAPEX'}
          </text>

          {/* 5 mini hyperscaler pills */}
          <g transform="translate(155, 500)">
            {hyperNames.map((name, idx) => (
              <g key={name} transform={`translate(${idx * 134}, 0)`}>
                <rect x="0" y="0" width="118" height="48" rx="24" fill={THEME.bgElevated} stroke={C} strokeWidth="2.5" />
                <text x="59" y="31" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="20" fontWeight="900" fill={INK}>
                  {name}
                </text>
              </g>
            ))}
          </g>

          {/* ~50% Nvidia Sales Share Bar */}
          <g transform="translate(200, 650)">
            <text x="0" y="0" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="800" fill={S}>
              {isEs ? 'VENTAS DE NVIDIA' : 'NVIDIA SALES SHARE'}
            </text>
            <text x="560" y="0" textAnchor="end" fontFamily={THEME.fonts.mono} fontSize="34" fontWeight="900" fill={G}>
              ~50%
            </text>
            <rect x="0" y="18" width="560" height="24" rx="12" fill="rgba(255,255,255,0.09)" />
            <rect x="0" y="18" width={280 * leftPop} height="24" rx="12" fill={G} />
          </g>
        </g>

        {/* Flow arrow bridging Capex -> Efficiency Leap */}
        <FlowArrow from={[830, 520]} to={[1035, 520]} accent="emerald" delayFrames={45} durationFrames={24} strokeWidth={5} />

        {/* RIGHT HALF: Vera Rubin 10x Perf / Watt Tower */}
        <text x="1430" y="245" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="24" fontWeight="800" fill={ET} letterSpacing="0.08em">
          VERA RUBIN
        </text>

        {/* Ground baseline */}
        <line x1="1080" y1="780" x2="1760" y2="780" stroke="rgba(255,255,255,0.18)" strokeWidth="3" />

        {/* Prior Gen 1x Column */}
        <g>
          <rect
            x="1105"
            y={780 - 72 * barOldGrow}
            width="136"
            height={72 * barOldGrow}
            rx="12"
            fill={THEME.bgElevated}
            stroke={S}
            strokeWidth="3.5"
          />
          <text x="1173" y={780 - 72 * barOldGrow - 18} textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="34" fontWeight="900" fill={S} opacity={barOldGrow}>
            1x
          </text>
          <text x="1173" y="822" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="20" fontWeight="800" fill={S}>
            {isEs ? 'PREVIO' : 'PRIOR GEN'}
          </text>
        </g>

        {/* Vera Rubin 10x Towering Glowing Rack Column */}
        <g>
          <rect
            x="1335"
            y={780 - 460 * barRubinGrow}
            width="180"
            height={460 * barRubinGrow}
            rx="18"
            fill="url(#rubin-bar)"
            stroke={ET}
            strokeWidth="4"
          />
          {/* Rack blade lines */}
          {[0, 1, 2, 3, 4, 5, 6].map((blade) => {
            const by = 740 - blade * 58;
            return by > 780 - 460 * barRubinGrow + 26 ? (
              <line key={blade} x1="1360" y1={by} x2="1490" y2={by} stroke="rgba(15,17,23,0.45)" strokeWidth="5" strokeLinecap="round" />
            ) : null;
          })}
          <text x="1425" y="822" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="900" fill={ET}>
            VERA RUBIN
          </text>
        </g>

        {/* Giant 10x / WATT Callout */}
        <g transform={`translate(1690, 415) scale(${tenXPop})`} opacity={tenXPop}>
          <text x="0" y="0" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="108" fontWeight="900" fill={E}>
            10x
          </text>
          <text x="0" y="42" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="900" fill={INK}>
            {isEs ? 'POR VATIO' : 'PER WATT'}
          </text>
        </g>
      </svg>
    );
  }

  // 24. s24: Neocloud Leveraged Circular Flywheel (CoreWeave, Nebius, Nscale, €32B, $102B)
  if (kind === 'world-neocloud-flywheel') {
    const cx = 960;
    const cy = 515;
    const topPop = spring({ frame: Math.max(0, frame - 10), fps, config: { damping: 12, stiffness: 185 } });
    const triadPop = spring({ frame: Math.max(0, frame - 36), fps, config: { damping: 12, stiffness: 180 } });
    const finPop = spring({ frame: Math.max(0, frame - 90), fps, config: { damping: 12, stiffness: 180 } });
    const rentPop = spring({ frame: Math.max(0, frame - 145), fps, config: { damping: 12, stiffness: 180 } });

    const orbitAngle = (frame / fps) * 0.95;
    const dot1X = cx + Math.cos(orbitAngle) * 320;
    const dot1Y = cy + Math.sin(orbitAngle) * 235;
    const dot2X = cx + Math.cos(orbitAngle + Math.PI) * 320;
    const dot2Y = cy + Math.sin(orbitAngle + Math.PI) * 235;

    const neoclouds = [
      { x: 670, y: 740, name: 'CoreWeave' },
      { x: 960, y: 765, name: 'Nebius' },
      { x: 1250, y: 740, name: 'Nscale' },
    ];

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        {/* Dual Orbital Circular Financing Ring */}
        <ellipse cx={cx} cy={cy} rx="320" ry="235" fill="none" stroke={C} strokeWidth="5" strokeDasharray="16 12" opacity="0.55" />
        <ellipse cx={cx} cy={cy} rx="368" ry="270" fill="none" stroke="rgba(118,185,0,0.22)" strokeWidth="2.5" />

        {/* Orbiting energy packets */}
        <circle cx={dot1X} cy={dot1Y} r="13" fill={G} />
        <circle cx={dot1X} cy={dot1Y} r="24" fill={G} opacity="0.25" />
        <circle cx={dot2X} cy={dot2Y} r="13" fill={E} />
        <circle cx={dot2X} cy={dot2Y} r="24" fill={E} opacity="0.25" />

        {/* Top Node: NVIDIA */}
        <g transform={`translate(${cx}, 270) scale(${topPop})`} opacity={topPop}>
          <rect x="-150" y="-64" width="300" height="128" rx="28" fill={THEME.bgCard} stroke={E} strokeWidth="6" />
          <text x="0" y="6" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="42" fontWeight="900" fill={E}>
            NVIDIA
          </text>
          <text x="0" y="40" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="18" fontWeight="800" fill={INK}>
            {isEs ? 'SOCIO + CLIENTE' : 'BACKER + CLIENT'}
          </text>
        </g>

        {/* Bottom Triad: CoreWeave / Nebius / Nscale */}
        {neoclouds.map((nc) => (
          <g key={nc.name} transform={`translate(${nc.x}, ${nc.y + floatY * 0.35}) scale(${triadPop})`} opacity={triadPop}>
            <rect x="-118" y="-44" width="236" height="88" rx="22" fill={THEME.bgElevated} stroke={C} strokeWidth="4" />
            <text x="0" y="10" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="28" fontWeight="900" fill={INK}>
              {nc.name}
            </text>
          </g>
        ))}

        {/* Left Wing: Capital + €32B Financing + Lease Guarantees */}
        <g transform={`translate(350, 480) scale(${finPop})`} opacity={finPop}>
          <text x="0" y="-70" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="900" fill={GT} letterSpacing="0.08em">
            {isEs ? 'CAPITAL Y AVALES' : 'EQUITY & GUARANTEES'}
          </text>
          <text x="0" y="25" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="96" fontWeight="900" fill={G}>
            €32B
          </text>
          <text x="0" y="72" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="23" fontWeight="800" fill={INK}>
            {isEs ? 'FINANCIACIÓN' : 'FINANCING'}
          </text>
        </g>

        {/* Right Wing: $102B Cloud Rental Commitments */}
        <g transform={`translate(1575, 480) scale(${rentPop})`} opacity={rentPop}>
          <text x="0" y="-70" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="900" fill={ET} letterSpacing="0.08em">
            {isEs ? 'ALQUILER PROPIO' : 'CLOUD RENTALS'}
          </text>
          <text x="0" y="25" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="96" fontWeight="900" fill={E}>
            $102B
          </text>
          <text x="0" y="72" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="23" fontWeight="800" fill={INK}>
            {isEs ? 'COMPROMETIDOS' : 'COMMITTED'}
          </text>
        </g>

        {/* Center Loop Iconography Label */}
        <g transform={`translate(${cx}, ${cy})`} opacity={finPop}>
          <text x="0" y="-6" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="24" fontWeight="900" fill={CT}>
            {isEs ? 'APALANCAMIENTO' : 'LEVERAGED LOOP'}
          </text>
          <text x="0" y="28" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="19" fontWeight="700" fill={S}>
            GPU ⇄ CAPEX
          </text>
        </g>
      </svg>
    );
  }

  // 25. s25: AI Labs (OpenAI $30B, Anthropic $10B, $100B+ Guarantees, 10x Token Cost) + Rivals (AMD, Broadcom)
  if (kind === 'world-labs-and-rivals') {
    const labsPop = spring({ frame: Math.max(0, frame - 12), fps, config: { damping: 12, stiffness: 180 } });
    const costDrop = interpolate(frame, [52, 118], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
    const guarPop = spring({ frame: Math.max(0, frame - 108), fps, config: { damping: 12, stiffness: 185 } });
    const rivalsPop = spring({ frame: Math.max(0, frame - 165), fps, config: { damping: 12, stiffness: 180 } });
    const waveShift = Math.sin((frame / fps) * 2.4) * 10;

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        {/* Vertical editorial split */}
        <line x1="1120" y1="165" x2="1120" y2="865" stroke="rgba(148,163,184,0.22)" strokeWidth="3" strokeDasharray="10 12" />

        {/* LEFT ZONE: AI LABS (OpenAI $30B, Anthropic $10B, 10x Token Drop, $100B+ Campus Guarantee) */}
        <g opacity={labsPop}>
          <text x="600" y="220" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="24" fontWeight="900" fill={ET} letterSpacing="0.08em">
            {isEs ? 'LABORATORIOS IA' : 'AI LABS'}
          </text>

          {/* OpenAI Node */}
          <g transform={`translate(340, ${380 + floatY * 0.4}) scale(${labsPop})`}>
            <circle cx="0" cy="0" r="108" fill={THEME.bgElevated} stroke={E} strokeWidth="5" />
            <text x="0" y="-12" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="28" fontWeight="900" fill={INK}>
              OpenAI
            </text>
            <text x="0" y="42" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="46" fontWeight="900" fill={E}>
              $30B
            </text>
          </g>

          {/* Anthropic Node */}
          <g transform={`translate(640, ${380 - floatY * 0.4}) scale(${labsPop})`}>
            <circle cx="0" cy="0" r="96" fill={THEME.bgElevated} stroke={G} strokeWidth="5" />
            <text x="0" y="-12" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="24" fontWeight="900" fill={INK}>
              Anthropic
            </text>
            <text x="0" y="38" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="42" fontWeight="900" fill={G}>
              ~$10B
            </text>
          </g>

          {/* 10x Token Cost Drop Curve */}
          <g transform="translate(910, 405)">
            <path
              d="M -78 -35 Q -22 -22 8 36 T 78 88"
              fill="none"
              stroke={C}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray="280"
              strokeDashoffset={280 * (1 - costDrop)}
            />
            <text x="8" y="-96" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="52" fontWeight="900" fill={C} opacity={costDrop}>
              ÷10
            </text>
            <text x="8" y="-60" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="19" fontWeight="800" fill={CT} opacity={costDrop}>
              {isEs ? 'COSTE TOKEN' : 'TOKEN COST'}
            </text>
          </g>

          {/* $100B+ Data Center Guarantee Bar */}
          <g transform={`translate(585, 695) scale(${guarPop})`} opacity={guarPop}>
            <rect x="-350" y="-72" width="700" height="144" rx="28" fill="rgba(28,34,48,0.9)" stroke={G} strokeWidth="3.5" />
            <text x="-135" y="20" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="72" fontWeight="900" fill={G}>
              $100B+
            </text>
            <text x="155" y="-4" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="26" fontWeight="900" fill={INK}>
              {isEs ? 'AVALES DATA CENTER' : 'CAMPUS GUARANTEES'}
            </text>
            <text x="155" y="34" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="20" fontWeight="700" fill={GT}>
              4.25 GW · OHIO
            </text>
          </g>
        </g>

        {/* RIGHT ZONE: RIVALS (AMD & Broadcom Riding Nvidia's AI Tide) */}
        <g opacity={rivalsPop}>
          <text x="1510" y="220" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="24" fontWeight="900" fill={R} letterSpacing="0.08em">
            {isEs ? 'INCLUSO RIVALES' : 'EVEN RIVALS'}
          </text>

          {/* Rising Nvidia AI Investment Tide Wave */}
          <path
            d={`M 1190 ${690 + waveShift} Q 1350 ${590 - waveShift} 1510 ${655 + waveShift} T 1810 ${590 - waveShift} L 1810 820 L 1190 820 Z`}
            fill="rgba(118,185,0,0.18)"
            stroke={E}
            strokeWidth="4.5"
          />

          {/* Floating Rival Ships on the Wave: AMD & Broadcom */}
          <g transform={`translate(1365, ${465 + waveShift * 0.6}) scale(${rivalsPop})`}>
            <circle cx="0" cy="0" r="88" fill={THEME.bgElevated} stroke={R} strokeWidth="5" />
            <text x="0" y="12" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="38" fontWeight="900" fill={INK}>
              AMD
            </text>
          </g>

          <g transform={`translate(1645, ${430 - waveShift * 0.6}) scale(${rivalsPop})`}>
            <circle cx="0" cy="0" r="94" fill={THEME.bgElevated} stroke={C} strokeWidth="5" />
            <text x="0" y="10" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="27" fontWeight="900" fill={INK}>
              Broadcom
            </text>
          </g>

          <text x="1510" y="758" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="28" fontWeight="900" fill={ET}>
            {isEs ? 'MISMO CICLO IA' : 'SAME AI TIDE'}
          </text>
        </g>
      </svg>
    );
  }

  // 26. s26: The Keystone Paradox — Architectural Stone Arch with Nvidia as Central Keystone + Narrator
  const stonesPop = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 14, stiffness: 165 } });
  const keystoneDrop = spring({ frame: Math.max(0, frame - 36), fps, config: { damping: 11, stiffness: 175 } });
  const layersPop = spring({ frame: Math.max(0, frame - 100), fps, config: { damping: 12, stiffness: 180 } });
  const paradoxPop = spring({ frame: Math.max(0, frame - 185), fps, config: { damping: 12, stiffness: 185 } });

  // Subtle structural tension tremor near end of scene when fragility is mentioned
  const tensionPhase = frame > 215 ? Math.sin((frame - 215) * 0.65) * 3.5 : 0;
  const keystoneY = interpolate(keystoneDrop, [0, 1], [-185, 0]);

  const archCx = 1230;
  const archCy = 660;
  const outerR = 375;
  const innerR = 235;

  // Build trapezoidal arch voussoir blocks around a semicircle (-168° to -12°)
  const archBlocks = [
    { startDeg: -172, endDeg: -148, label: 'TSMC', color: S },
    { startDeg: -145, endDeg: -122, label: 'HBM', color: G },
    { startDeg: -119, endDeg: -99, label: 'CLOUD', color: C },
    // Center keystone occupies -96° to -84° (rendered separately)
    { startDeg: -81, endDeg: -61, label: 'LABS', color: C },
    { startDeg: -58, endDeg: -35, label: 'CAPEX', color: G },
    { startDeg: -32, endDeg: -8, label: isEs ? 'RIVALES' : 'RIVALS', color: S },
  ];

  const polar = (deg: number, r: number): [number, number] => {
    const rad = (deg * Math.PI) / 180;
    return [archCx + Math.cos(rad) * r, archCy + Math.sin(rad) * r];
  };

  const makeStonePath = (a1: number, a2: number, rIn: number, rOut: number) => {
    const [x1, y1] = polar(a1, rOut);
    const [x2, y2] = polar(a2, rOut);
    const [x3, y3] = polar(a2, rIn);
    const [x4, y4] = polar(a1, rIn);
    return `M ${x1} ${y1} L ${x2} ${y2} L ${x3} ${y3} L ${x4} ${y4} Z`;
  };

  return (
    <div style={{ position: 'relative', width: 1920, height: 1080 }}>
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <filter id="keystone-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="12" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Supporting Stone Pillars left & right */}
        <g opacity={stonesPop}>
          <rect x={archCx - outerR - 6} y={archCy - 18} width={outerR - innerR + 12} height="92" rx="10" fill={THEME.bgElevated} stroke="rgba(148,163,184,0.35)" strokeWidth="3" />
          <rect x={archCx + innerR - 6} y={archCy - 18} width={outerR - innerR + 12} height="92" rx="10" fill={THEME.bgElevated} stroke="rgba(148,163,184,0.35)" strokeWidth="3" />
        </g>

        {/* Six Surrounding Voussoir Arch Stones */}
        {archBlocks.map((b, idx) => {
          const midDeg = (b.startDeg + b.endDeg) / 2;
          const [lx, ly] = polar(midDeg, (innerR + outerR) / 2);
          const jitter = idx < 3 ? -tensionPhase : tensionPhase;
          return (
            <g key={b.label} transform={`translate(${jitter}, 0)`} opacity={stonesPop}>
              <path
                d={makeStonePath(b.startDeg, b.endDeg, innerR, outerR)}
                fill={THEME.bgElevated}
                stroke={b.color}
                strokeWidth="3.5"
              />
              <text
                x={lx}
                y={ly + 7}
                textAnchor="middle"
                fontFamily={THEME.fonts.mono}
                fontSize="20"
                fontWeight="900"
                fill={INK}
              >
                {b.label}
              </text>
            </g>
          );
        })}

        {/* Central Radiant Keystone: NVIDIA */}
        <g transform={`translate(0, ${keystoneY + tensionPhase * 0.4})`} opacity={keystoneDrop}>
          <path
            d={makeStonePath(-99.5, -80.5, innerR - 14, outerR + 30)}
            fill="rgba(118,185,0,0.22)"
            stroke={E}
            strokeWidth="6"
            filter="url(#keystone-glow)"
          />
          <text
            x={archCx}
            y={archCy - (innerR + outerR) / 2 - 4}
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="24"
            fontWeight="900"
            fill={ET}
          >
            NVDA
          </text>
          <text
            x={archCx}
            y={archCy - (innerR + outerR) / 2 + 22}
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="13.5"
            fontWeight="800"
            fill={INK}
          >
            {isEs ? 'CLAVE' : 'KEYSTONE'}
          </text>
        </g>

        {/* Three Structural Pillars Inside the Arch Span */}
        <g opacity={layersPop} transform={`translate(0, ${interpolate(layersPop, [0, 1], [18, 0])})`}>
          {[
            { y: 525, label: isEs ? '01 · TECNOLOGÍA' : '01 · TECH', color: C },
            { y: 582, label: isEs ? '02 · COMERCIAL' : '02 · COMMERCE', color: E },
            { y: 639, label: isEs ? '03 · FINANCIERO' : '03 · FINANCE', color: G },
          ].map((row) => (
            <g key={row.label}>
              <rect x={archCx - 140} y={row.y - 22} width="280" height="42" rx="21" fill={THEME.bgCard} stroke={row.color} strokeWidth="2.5" />
              <text x={archCx} y={row.y + 5} textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="18" fontWeight="900" fill={INK}>
                {row.label}
              </text>
            </g>
          ))}
        </g>

        {/* Closing Paradox Callout Cleanly Below Arch Pillars: EFFICIENCY vs FRAGILITY */}
        <g transform={`translate(${archCx}, 796) scale(${paradoxPop})`} opacity={paradoxPop}>
          <text x="-76" y="0" textAnchor="end" fontFamily={THEME.fonts.mono} fontSize="34" fontWeight="900" fill={E}>
            {isEs ? 'EFICIENCIA' : 'EFFICIENCY'}
          </text>
          <text x="0" y="-2" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="800" fill={S}>
            VS
          </text>
          <text x="76" y="0" textAnchor="start" fontFamily={THEME.fonts.mono} fontSize="34" fontWeight="900" fill={R}>
            {isEs ? 'FRAGILIDAD' : 'FRAGILITY'}
          </text>
        </g>

        {/* Minimal Educational Disclaimer */}
        <text x={archCx} y="858" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="19" fontWeight="700" fill={S}>
          {isEs ? 'EDUCATIVO · NO CONSEJO' : 'EDUCATIONAL · NOT ADVICE'}
        </text>
      </svg>

      <div style={{ position: 'absolute', left: 165, bottom: 165 }}>
        <StickCharacter
          expression="neutral"
          audioAmplitude={audioAmplitude}
          isSpeaking={isSpeaking}
          speechText={narration}
          speechBubble={isEs ? 'Una pieza' : 'One keystone'}
          crop="closeup"
          gesture="explain"
          scale={1.26}
          accent="emerald"
        />
      </div>
    </div>
  );
};
