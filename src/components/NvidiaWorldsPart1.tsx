import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../styles/theme';
import type { DiagramKind, Language } from '../types/storyboard';
import { FlowArrow } from './FlowArrow';
import { StickCharacter } from './StickCharacter';

export interface WorldProps {
  kind: DiagramKind;
  language: Language;
  audioAmplitude?: number;
  isSpeaking?: boolean;
  narration?: string;
  isVertical?: boolean;
}

const E = THEME.accents.emerald.main; // #76B900
const C = THEME.accents.blue.main; // #38BDF8
const R = THEME.accents.rose.main; // #F43F5E
const G = THEME.accents.amber.main; // #FBBF24
const S = THEME.accents.slate.main; // #94A3B8
const INK = THEME.ink; // #F8FAFC

export const NvidiaWorldsPart1: React.FC<WorldProps> = ({
  kind,
  language,
  audioAmplitude,
  isSpeaking = true,
  narration,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isEs = language === 'es';
  const floatY = Math.sin((frame / fps) * 2.1) * 6;

  // 1. s01: Full-screen glowing candlestick + cliff drop ($240 -> $125) + shattering dollar particles
  if (kind === 'world-price-cliff') {
    const revDraw = interpolate(frame, [10, 58], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    const cliffDraw = interpolate(frame, [52, 132], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.cubic),
    });
    const cliffTipPop = spring({
      frame: Math.max(0, frame - 125),
      fps,
      config: { damping: 12, stiffness: 180 },
    });
    const revPop = spring({
      frame: Math.max(0, frame - 42),
      fps,
      config: { damping: 12, stiffness: 180 },
    });

    // Shatter particles bursting off the $125 cliff landing
    const shardProgress = interpolate(frame, [120, 210], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.quad),
    });
    const shards = [
      [-90, -70], [-45, -110], [35, -95], [85, -55], [-75, 50], [65, 65], [120, 20], [-125, -15],
    ];

    const candles = [
      { x: 260, y: 420, h: 70, up: true },
      { x: 380, y: 390, h: 95, up: true },
      { x: 500, y: 350, h: 110, up: true },
      { x: 620, y: 310, h: 120, up: true },
      { x: 740, y: 260, h: 110, up: true },
      { x: 860, y: 240, h: 90, up: true },
      { x: 980, y: 290, h: 130, up: false },
      { x: 1110, y: 410, h: 165, up: false },
      { x: 1240, y: 540, h: 190, up: false },
      { x: 1370, y: 660, h: 155, up: false },
      { x: 1500, y: 740, h: 120, up: false },
    ];

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        <defs>
          <filter id="glow-rose" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="10" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="cliff-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={R} stopOpacity="0.28" />
            <stop offset="100%" stopColor={R} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Background layer: giant ghost price horizon lines */}
        <line x1="120" y1="260" x2="1800" y2="260" stroke="rgba(255,255,255,0.06)" strokeDasharray="10 12" strokeWidth="2" />
        <line x1="120" y1="530" x2="1800" y2="530" stroke="rgba(255,255,255,0.06)" strokeDasharray="10 12" strokeWidth="2" />
        <line x1="120" y1="800" x2="1800" y2="800" stroke="rgba(255,255,255,0.06)" strokeWidth="2" />

        {/* Background candlestick silhouettes */}
        {candles.map((c, idx) => {
          const cEnter = spring({
            frame: Math.max(0, frame - idx * 8),
            fps,
            config: { damping: 14, stiffness: 160 },
          });
          return (
            <g key={c.x} opacity={cEnter * 0.34}>
              <line x1={c.x} y1={c.y - c.h * 0.7} x2={c.x} y2={c.y + c.h * 0.7} stroke={c.up ? E : R} strokeWidth="3" />
              <rect x={c.x - 16} y={c.y - c.h * 0.4} width="32" height={c.h * 0.8} rx="5" fill={c.up ? E : R} />
            </g>
          );
        })}

        {/* Midground: Revenue rocket curve (+103% YoY) */}
        <path
          d="M 180 790 Q 450 670 670 480 T 980 250"
          fill="none"
          stroke={E}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray="1200"
          strokeDashoffset={1200 * (1 - revDraw)}
        />
        <g transform={`translate(980, 250) scale(${revPop})`} opacity={revPop}>
          <circle cx="0" cy="0" r="14" fill={E} />
          <circle cx="0" cy="0" r="28" fill={E} opacity="0.24" />
          <text x="34" y="-8" fontFamily={THEME.fonts.mono} fontSize="52" fontWeight="900" fill={E}>
            +103%
          </text>
          <text x="36" y="28" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="700" fill={THEME.accents.emerald.text}>
            {isEs ? 'INGRESOS' : 'REVENUE'}
          </text>
        </g>

        {/* Midground: Plummeting stock cliff ($240 -> $125) */}
        <path
          d="M 860 280 L 970 295 L 1110 450 L 1260 615 L 1420 755 L 1560 795 L 1560 800 L 860 800 Z"
          fill="url(#cliff-area)"
          opacity={cliffDraw}
        />
        <path
          d="M 860 280 L 970 295 L 1110 450 L 1260 615 L 1420 755 L 1560 795"
          fill="none"
          stroke={R}
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#glow-rose)"
          strokeDasharray="1100"
          strokeDashoffset={1100 * (1 - cliffDraw)}
        />

        {/* $240 Peak label */}
        <g transform="translate(830, 245)" opacity={interpolate(frame, [40, 60], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}>
          <text x="0" y="0" textAnchor="end" fontFamily={THEME.fonts.mono} fontSize="42" fontWeight="900" fill={INK}>
            $240
          </text>
        </g>

        {/* Foreground: Dollar shatter particles + $125 / -48% impact */}
        {shards.map(([dx, dy], idx) => (
          <text
            key={idx}
            x={1560 + dx * shardProgress * 1.4}
            y={795 + dy * shardProgress * 1.4}
            fontFamily={THEME.fonts.mono}
            fontSize="26"
            fontWeight="900"
            fill={idx % 2 === 0 ? G : R}
            opacity={shardProgress > 0.02 ? (1 - shardProgress) * 0.9 : 0}
          >
            $
          </text>
        ))}

        <g transform={`translate(1560, 795) scale(${cliffTipPop})`} opacity={cliffTipPop}>
          <circle cx="0" cy="0" r="16" fill={R} />
          <circle cx="0" cy="0" r="36" fill={R} opacity="0.25" />
          <text x="34" y="-12" fontFamily={THEME.fonts.mono} fontSize="64" fontWeight="900" fill={R}>
            -48%
          </text>
          <text x="36" y="34" fontFamily={THEME.fonts.mono} fontSize="40" fontWeight="900" fill={INK}>
            $125
          </text>
        </g>
      </svg>
    );
  }

  // 2. s02: Giant Balance Scale & P/E Gauge (9x vs 18x S&P, -$2.7T orb) + Bust Narrator pointing
  if (kind === 'world-valuation-scale') {
    const gaugeFill = interpolate(frame, [24, 90], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    const wipeOrb = spring({
      frame: Math.max(0, frame - 12),
      fps,
      config: { damping: 12, stiffness: 180 },
    });
    const tiltDeg = interpolate(frame, [20, 85], [0, -11], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });

    return (
      <div style={{ position: 'relative', width: 1920, height: 1080 }}>
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Evaporating -$2.7T Market Cap Sphere */}
          <g transform={`translate(620, ${340 + floatY}) scale(${wipeOrb})`} opacity={wipeOrb}>
            <circle cx="0" cy="0" r="158" fill="rgba(244, 63, 94, 0.14)" stroke={R} strokeWidth="4" strokeDasharray="12 10" />
            <circle cx="0" cy="0" r="120" fill="rgba(244, 63, 94, 0.22)" />
            <text x="0" y="6" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="64" fontWeight="900" fill={R}>
              -$2.7T
            </text>
            <text x="0" y="52" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="700" fill={THEME.accents.rose.text}>
              {isEs ? 'VALOR BORRADO' : 'WIPED OUT'}
            </text>
          </g>

          {/* Tilted Valuation Beam & Dial Gauges (9x NVDA vs 18x S&P) */}
          <g transform="translate(1310, 560)">
            {/* Fulcrum */}
            <polygon points="-24,180 24,180 0,90" fill={S} opacity="0.45" />
            <g transform={`rotate(${tiltDeg})`}>
              <line x1="-340" y1="88" x2="340" y2="88" stroke={INK} strokeWidth="7" strokeLinecap="round" />

              {/* Left Gauge: Nvidia 9x P/E */}
              <g transform="translate(-260, -85)">
                <circle cx="0" cy="0" r="118" fill={THEME.bgCard} stroke="rgba(255,255,255,0.12)" strokeWidth="14" />
                <circle
                  cx="0"
                  cy="0"
                  r="118"
                  fill="none"
                  stroke={G}
                  strokeWidth="14"
                  strokeDasharray="741"
                  strokeDashoffset={741 * (1 - 0.36 * gaugeFill)}
                  strokeLinecap="round"
                  transform="rotate(-90)"
                />
                <text x="0" y="8" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="56" fontWeight="900" fill={G}>
                  ~9x
                </text>
                <text x="0" y="48" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="20" fontWeight="800" fill={INK}>
                  NVDA P/E
                </text>
              </g>

              {/* Right Gauge: S&P 500 18x */}
              <g transform="translate(260, -85)">
                <circle cx="0" cy="0" r="118" fill={THEME.bgCard} stroke="rgba(255,255,255,0.12)" strokeWidth="14" />
                <circle
                  cx="0"
                  cy="0"
                  r="118"
                  fill="none"
                  stroke={C}
                  strokeWidth="14"
                  strokeDasharray="741"
                  strokeDashoffset={741 * (1 - 0.72 * gaugeFill)}
                  strokeLinecap="round"
                  transform="rotate(-90)"
                />
                <text x="0" y="8" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="56" fontWeight="900" fill={C}>
                  ~18x
                </text>
                <text x="0" y="48" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="20" fontWeight="800" fill={INK}>
                  S&P 500
                </text>
              </g>
            </g>
          </g>
        </svg>

        {/* Bust Narrator bottom-left pointing toward the valuation scale */}
        <div style={{ position: 'absolute', left: 145, bottom: 145 }}>
          <StickCharacter
            expression="curious"
            audioAmplitude={audioAmplitude}
            isSpeaking={isSpeaking}
            speechText={narration}
            speechBubble={isEs ? '¿Mitad del S&P?' : 'Half the S&P?'}
            crop="bust"
            gesture="point-right"
            scale={1.25}
            accent="amber"
          />
        </div>
      </div>
    );
  }

  // 3. s03: Four Concentric Shockwave Rings converging on a Glowing GPU Core
  if (kind === 'world-four-layers') {
    const layers = [
      { r: 410, color: S, label: isEs ? '04 · CICLO MACRO' : '04 · MACRO', angle: -150, delay: 92 },
      { r: 320, color: C, label: isEs ? '03 · CONTABILIDAD SEC' : '03 · SEC LOOP', angle: -30, delay: 66 },
      { r: 230, color: G, label: isEs ? '02 · SINGAPUR' : '02 · SINGAPORE', angle: 155, delay: 40 },
      { r: 140, color: R, label: isEs ? '01 · LIDERAZGO' : '01 · LEADERSHIP', angle: 28, delay: 14 },
    ];

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        {/* Background radial crosshairs */}
        <line x1="960" y1="90" x2="960" y2="950" stroke="rgba(255,255,255,0.06)" strokeWidth="2" />
        <line x1="420" y1="520" x2="1500" y2="520" stroke="rgba(255,255,255,0.06)" strokeWidth="2" />

        {layers.map((l, idx) => {
          const pop = spring({
            frame: Math.max(0, frame - l.delay),
            fps,
            config: { damping: 12, stiffness: 175 },
          });
          const rad = (l.angle * Math.PI) / 180;
          const ax = 960 + Math.cos(rad) * l.r;
          const ay = 520 + Math.sin(rad) * l.r;
          const isRight = Math.cos(rad) >= 0;
          const lx = ax + (isRight ? 160 : -160);
          const ly = ay + (Math.sin(rad) >= 0 ? 45 : -45);

          return (
            <g key={l.label} opacity={pop}>
              <circle
                cx="960"
                cy="520"
                r={l.r * interpolate(pop, [0, 1], [0.85, 1])}
                fill="none"
                stroke={l.color}
                strokeWidth={idx === 3 ? 6 : 4}
                strokeDasharray={idx % 2 === 0 ? '18 10' : undefined}
              />
              <line x1={ax} y1={ay} x2={lx} y2={ly} stroke={l.color} strokeWidth="3" />
              <circle cx={ax} cy={ay} r="9" fill={l.color} />
              <text
                x={lx + (isRight ? 14 : -14)}
                y={ly + 8}
                textAnchor={isRight ? 'start' : 'end'}
                fontFamily={THEME.fonts.mono}
                fontSize="28"
                fontWeight="900"
                fill={INK}
              >
                {l.label}
              </text>
            </g>
          );
        })}

        {/* Central glowing GPU Die */}
        <g transform="translate(960, 520)">
          <rect x="-56" y="-56" width="112" height="112" rx="18" fill={THEME.bgCard} stroke={E} strokeWidth="4" />
          <text x="0" y="9" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="28" fontWeight="900" fill={E}>
            NVDA
          </text>
        </g>
      </svg>
    );
  }

  // 4. s04: Executive Helm Handoff (Jensen 33y fading left -> Colette Kress taking helm right)
  if (kind === 'world-helm-handoff') {
    const beamProgress = interpolate(frame, [26, 84], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.cubic),
    });
    const rightPop = spring({
      frame: Math.max(0, frame - 74),
      fps,
      config: { damping: 12, stiffness: 180 },
    });

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        {/* Subtle 50/50 split wash */}
        <rect x="0" y="0" width="960" height="1080" fill="rgba(244, 63, 94, 0.05)" />
        <rect x="960" y="0" width="960" height="1080" fill="rgba(251, 191, 36, 0.05)" />
        <line x1="960" y1="140" x2="960" y2="900" stroke="rgba(255,255,255,0.12)" strokeWidth="2" strokeDasharray="10 10" />

        {/* Left: Departing Founder Emblem (Jensen · 33y) */}
        <g transform={`translate(480, ${500 + floatY * 0.5})`}>
          <circle cx="0" cy="0" r="175" fill="rgba(244, 63, 94, 0.10)" stroke={R} strokeWidth="4" strokeDasharray="14 10" />
          {/* Crown / Helm icon fading out */}
          <path d="M -52 10 L -36 -38 L 0 -10 L 36 -38 L 52 10 Z" fill="none" stroke={R} strokeWidth="5" strokeLinejoin="round" opacity="0.7" />
          <text x="0" y="70" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="42" fontWeight="900" fill={INK}>
            Jensen Huang
          </text>
          <text x="0" y="112" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="24" fontWeight="800" fill={R}>
            {isEs ? 'DIMITE · 33 AÑOS' : 'EXITS · 33 YRS'}
          </text>
        </g>

        {/* Transition beam */}
        <FlowArrow
          from={[680, 500]}
          to={[1240, 500]}
          label={isEs ? 'RELEVO' : 'HANDOFF'}
          accent="amber"
          delayFrames={30}
          durationFrames={34}
          strokeWidth={6}
          pulseCount={3}
        />

        {/* Right: Interim CEO (Colette Kress) */}
        <g transform={`translate(1440, ${500 - floatY * 0.5}) scale(${rightPop})`} opacity={rightPop}>
          <circle cx="0" cy="0" r="175" fill="rgba(251, 191, 36, 0.12)" stroke={G} strokeWidth="5" />
          <circle cx="0" cy="-34" r="24" fill="none" stroke={G} strokeWidth="5" />
          <path d="M -42 22 C -42 -4 42 -4 42 22" fill="none" stroke={G} strokeWidth="5" strokeLinecap="round" />
          <text x="0" y="70" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="42" fontWeight="900" fill={INK}>
            Colette Kress
          </text>
          <text x="0" y="112" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="24" fontWeight="800" fill={G}>
            {isEs ? 'CEO INTERINA' : 'INTERIM CEO'}
          </text>
        </g>

        {/* Subtle progress spark along centerline */}
        <circle cx={680 + 560 * beamProgress} cy="500" r="6" fill={G} opacity={beamProgress < 1 ? 0.9 : 0} />
      </svg>
    );
  }

  // 5. s05: Fractured Keystone Arch ("Founder Vision" lifted out -> Void) + Closeup Narrator
  if (kind === 'world-founder-void') {
    const liftY = interpolate(frame, [20, 88], [0, -145], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    const voidPulse = 0.45 + Math.sin((frame / fps) * 4) * 0.25;

    return (
      <div style={{ position: 'relative', width: 1920, height: 1080 }}>
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Architectural stone pillars */}
          <path d="M 330 780 L 330 470 Q 330 280 560 245 L 560 355 Q 435 385 435 490 L 435 780 Z" fill={THEME.bgElevated} stroke={C} strokeWidth="3" />
          <path d="M 1090 780 L 1090 470 Q 1090 280 860 245 L 860 355 Q 985 385 985 490 L 985 780 Z" fill={THEME.bgElevated} stroke={C} strokeWidth="3" />

          {/* Glowing empty void slot */}
          <polygon
            points="585,235 835,235 805,365 615,365"
            fill="rgba(244, 63, 94, 0.14)"
            stroke={R}
            strokeWidth="3.5"
            strokeDasharray="10 8"
            opacity={voidPulse + 0.3}
          />
          <text x="710" y="310" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="24" fontWeight="900" fill={R}>
            {isEs ? 'VACÍO' : 'VOID'}
          </text>

          {/* Lifted Keystone departing upward */}
          <g transform={`translate(0, ${liftY})`}>
            <polygon points="585,235 835,235 805,365 615,365" fill="rgba(56, 189, 248, 0.20)" stroke={C} strokeWidth="4" />
            <text x="710" y="308" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="24" fontWeight="900" fill={INK}>
              {isEs ? 'SIN RETORNO' : 'NO RETURN'}
            </text>
          </g>

          {/* Pillar Labels */}
          <text x="382" y="835" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="800" fill={C}>
            {isEs ? 'SILICIO' : 'SILICON'}
          </text>
          <text x="1038" y="835" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="800" fill={C}>
            {isEs ? 'ESTRATEGIA' : 'ROADMAP'}
          </text>
        </svg>

        <div style={{ position: 'absolute', right: 150, bottom: 165 }}>
          <StickCharacter
            expression="curious"
            audioAmplitude={audioAmplitude}
            isSpeaking={isSpeaking}
            speechText={narration}
            speechBubble={isEs ? '¿Y ahora?' : 'Who steers?'}
            flipX
            crop="closeup"
            gesture="shrug"
            scale={1.32}
            accent="rose"
          />
        </div>
      </div>
    );
  }

  // 6. s06: Pacific Supply-Chain Radar Map (US/TW -> Singapore 22% vs 2% -> China)
  if (kind === 'world-supply-radar') {
    const radarAngle = ((frame * 2.4) % 360);
    const alertPop = spring({
      frame: Math.max(0, frame - 90),
      fps,
      config: { damping: 12, stiffness: 180 },
    });

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        <defs>
          <radialGradient id="radar-sweep" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={R} stopOpacity="0.28" />
            <stop offset="100%" stopColor={R} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Stylized geographic contour arcs */}
        <ellipse cx="960" cy="520" rx="760" ry="340" fill="none" stroke="rgba(148,163,184,0.10)" strokeWidth="2" />
        <ellipse cx="960" cy="520" rx="520" ry="230" fill="none" stroke="rgba(148,163,184,0.08)" strokeDasharray="8 10" strokeWidth="2" />

        {/* Scanning radar cone centered on Singapore Hub */}
        <g transform={`translate(960, 510) rotate(${radarAngle})`}>
          <path d="M 0 0 L 340 -140 A 370 370 0 0 1 340 140 Z" fill="url(#radar-sweep)" />
          <line x1="0" y1="0" x2="340" y2="0" stroke={R} strokeWidth="2.5" opacity="0.7" />
        </g>

        {/* Glowing chip-crate shipping routes */}
        <FlowArrow
          from={[360, 480]}
          to={[820, 505]}
          label={isEs ? '22% FACT.' : '22% BILLED'}
          accent="amber"
          delayFrames={14}
          durationFrames={28}
          curveOffset={-65}
          strokeWidth={6}
          pulseCount={3}
        />
        <FlowArrow
          from={[1100, 480]}
          to={[1510, 355]}
          label={isEs ? 'DESVÍO' : 'DIVERTED'}
          accent="rose"
          delayFrames={54}
          durationFrames={28}
          curveOffset={-45}
          strokeWidth={6}
          dashed
          pulseCount={3}
        />
        <FlowArrow
          from={[960, 625]}
          to={[960, 775]}
          accent="blue"
          delayFrames={70}
          durationFrames={20}
          strokeWidth={4}
          pulseCount={1}
        />

        {/* Origin Node: US / Taiwan */}
        <g transform={`translate(260, ${475 + floatY * 0.4})`}>
          <circle cx="0" cy="0" r="102" fill={THEME.accents.blue.soft} stroke={C} strokeWidth="4" />
          <text x="0" y="-8" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="900" fill={C}>
            US / TW
          </text>
          <text x="0" y="28" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="26" fontWeight="800" fill={INK}>
            {isEs ? 'Chips IA' : 'AI Chips'}
          </text>
        </g>

        {/* Hub Node: Singapore */}
        <g transform="translate(960, 510)">
          <circle cx="0" cy="0" r="126" fill={THEME.accents.amber.soft} stroke={G} strokeWidth="4.5" />
          <text x="0" y="-26" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="20" fontWeight="800" fill={G}>
            SINGAPORE
          </text>
          <text x="0" y="24" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="54" fontWeight="900" fill={INK}>
            22%
          </text>
        </g>

        {/* Local 2% drop */}
        <g transform="translate(960, 815)" opacity={alertPop}>
          <circle cx="0" cy="0" r="34" fill={THEME.accents.blue.soft} stroke={C} strokeWidth="3" />
          <text x="58" y="8" fontFamily={THEME.fonts.mono} fontSize="28" fontWeight="900" fill={C}>
            {isEs ? '2% FÍSICO' : '2% PHYSICAL'}
          </text>
        </g>

        {/* Destination Node: China */}
        <g transform={`translate(1610, ${340 - floatY * 0.4})`}>
          <circle cx="0" cy="0" r="104" fill={THEME.accents.rose.soft} stroke={R} strokeWidth="4" strokeDasharray="10 8" />
          <text x="0" y="-6" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="34" fontWeight="900" fill={INK}>
            China
          </text>
          <text x="0" y="30" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="18" fontWeight="800" fill={R}>
            {isEs ? 'DOJ · TESORO' : 'DOJ · TREASURY'}
          </text>
        </g>
      </svg>
    );
  }

  // 7. s07: Towering Light Columns (22% Billing vs 2% Physical + Laser Scan)
  if (kind === 'world-gap-columns') {
    const colGrow = interpolate(frame, [16, 76], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    const scanY = 260 + Math.sin((frame / fps) * 2.2) * 190;

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        {/* Baseline */}
        <line x1="280" y1="830" x2="1640" y2="830" stroke="rgba(255,255,255,0.22)" strokeWidth="3" />

        {/* Left Towering Monolith: 22% Billed */}
        <rect x="470" y={830 - 540 * colGrow} width="260" height={540 * colGrow} rx="18" fill="rgba(251, 191, 36, 0.22)" stroke={G} strokeWidth="4" />
        <text x="600" y={830 - 540 * colGrow - 34} textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="64" fontWeight="900" fill={G}>
          22%
        </text>
        <text x="600" y="885" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="24" fontWeight="800" fill={INK}>
          {isEs ? 'FACTURADO' : 'BILLED'}
        </text>

        {/* Right Sliver: 2% Physical */}
        <rect x="1190" y={830 - 65 * colGrow} width="260" height={65 * colGrow} rx="12" fill="rgba(244, 63, 94, 0.30)" stroke={R} strokeWidth="4" />
        <text x="1320" y={830 - 65 * colGrow - 30} textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="64" fontWeight="900" fill={R}>
          2%
        </text>
        <text x="1320" y="885" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="24" fontWeight="800" fill={INK}>
          {isEs ? 'FÍSICO' : 'PHYSICAL'}
        </text>

        {/* Missing 20% Ghost Outline + Regulatory Scan Line */}
        <rect x="1190" y="290" width="260" height="465" rx="18" fill="rgba(244, 63, 94, 0.05)" stroke={R} strokeWidth="2.5" strokeDasharray="12 10" />
        <text x="1320" y="515" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="42" fontWeight="900" fill={R} opacity="0.85">
          20%?
        </text>

        {/* Sweeping laser line */}
        <line x1="360" y1={scanY} x2="1560" y2={scanY} stroke={C} strokeWidth="2.5" opacity="0.65" />
        <text x="960" y={scanY - 14} textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="18" fontWeight="800" fill={C}>
          {isEs ? 'ESCRUTINIO EXPORTACIÓN' : 'EXPORT SCAN'}
        </text>
      </svg>
    );
  }

  // 8. s08: Orbital Circular Neocloud Reactor + SEC Spotlight
  if (kind === 'world-neocloud-orbit') {
    const secBeam = spring({
      frame: Math.max(0, frame - 95),
      fps,
      config: { damping: 12, stiffness: 170 },
    });
    const spin = (frame / fps) * 18;

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        {/* Rotating orbital rings */}
        <circle cx="760" cy="540" r="300" fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="2" strokeDasharray="14 12" transform={`rotate(${spin} 760 540)`} />
        <circle cx="760" cy="540" r="220" fill="none" stroke="rgba(56,189,248,0.10)" strokeWidth="2" />

        {/* SEC Spotlight Cone from upper-right */}
        <g opacity={secBeam}>
          <polygon points="1540,260 660,720 880,820" fill="rgba(244, 63, 94, 0.12)" />
          <circle cx="1540" cy="260" r="96" fill="rgba(244, 63, 94, 0.18)" stroke={R} strokeWidth="4" />
          <text x="1540" y="254" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="34" fontWeight="900" fill={R}>
            SEC
          </text>
          <text x="1540" y="292" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="18" fontWeight="800" fill={INK}>
            {isEs ? 'AUDITORÍA' : 'SCRUTINY'}
          </text>
        </g>

        <FlowArrow from={[585, 345]} to={[935, 345]} label={isEs ? 'CAPITAL' : 'CAPITAL'} accent="amber" delayFrames={12} durationFrames={24} curveOffset={-45} strokeWidth={6} pulseCount={3} />
        <FlowArrow from={[1035, 455]} to={[860, 705]} label="GPUs" accent="blue" delayFrames={38} durationFrames={24} curveOffset={45} strokeWidth={6} pulseCount={3} />
        <FlowArrow from={[660, 705]} to={[485, 455]} label={isEs ? 'INGRESOS' : 'REVENUE'} accent="emerald" delayFrames={64} durationFrames={24} curveOffset={45} strokeWidth={6} pulseCount={3} />

        {/* Node: Nvidia */}
        <g transform={`translate(460, ${370 + floatY * 0.4})`}>
          <circle cx="0" cy="0" r="102" fill={THEME.accents.emerald.soft} stroke={E} strokeWidth="4" />
          <text x="0" y="10" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="34" fontWeight="900" fill={INK}>
            Nvidia
          </text>
        </g>

        {/* Node: Neoclouds */}
        <g transform={`translate(1060, ${370 - floatY * 0.4})`}>
          <circle cx="0" cy="0" r="102" fill={THEME.accents.amber.soft} stroke={G} strokeWidth="4" />
          <text x="0" y="10" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="30" fontWeight="900" fill={INK}>
            Neoclouds
          </text>
        </g>

        {/* Node: Demand Loop */}
        <g transform={`translate(760, ${745 + floatY * 0.3})`}>
          <circle cx="0" cy="0" r="96" fill={THEME.accents.blue.soft} stroke={C} strokeWidth="4" />
          <text x="0" y="10" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="26" fontWeight="900" fill={C}>
            {isEs ? 'VENTAS' : 'SALES'}
          </text>
        </g>
      </svg>
    );
  }

  // 9. s09: Full-Screen Semiconductor Cycle Waveform + Nasdaq -10% Storm Bars
  const waveDraw = interpolate(frame, [10, 96], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const markers = [
    { x: 430, y: 470, year: '2018', label: isEs ? 'CRIPTO' : 'CRYPTO', color: G, delay: 22 },
    { x: 930, y: 430, year: '2022', label: 'GAMING', color: G, delay: 52 },
    { x: 1450, y: 270, year: '2026?', label: 'NASDAQ -10%', color: R, delay: 82 },
  ];

  return (
    <svg width="1920" height="1080" viewBox="0 0 1920 1080">
      <line x1="140" y1="780" x2="1780" y2="780" stroke="rgba(255,255,255,0.16)" strokeWidth="2.5" />
      <path
        d="M 160 690 Q 320 340 430 470 T 680 650 Q 820 290 930 430 T 1200 630 Q 1340 160 1450 270 L 1720 590"
        fill="none"
        stroke={C}
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray="2400"
        strokeDashoffset={2400 * (1 - waveDraw)}
      />

      {markers.map((m) => {
        const p = spring({
          frame: Math.max(0, frame - m.delay),
          fps,
          config: { damping: 12, stiffness: 180 },
        });
        return (
          <g key={m.year} transform={`translate(${m.x}, ${m.y}) scale(${p})`} opacity={p}>
            <circle cx="0" cy="0" r="16" fill={m.color} />
            <circle cx="0" cy="0" r="34" fill={m.color} opacity="0.22" />
            <text x="0" y="-66" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="42" fontWeight="900" fill={m.color}>
              {m.year}
            </text>
            <text x="0" y="-32" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="800" fill={INK}>
              {m.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
