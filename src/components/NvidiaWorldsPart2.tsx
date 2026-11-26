import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../styles/theme';
import type { WorldProps } from './NvidiaWorldsPart1';
import { FlowArrow } from './FlowArrow';
import { StickCharacter } from './StickCharacter';

const E = THEME.accents.emerald.main; // #76B900
const C = THEME.accents.blue.main; // #38BDF8
const R = THEME.accents.rose.main; // #F43F5E
const G = THEME.accents.amber.main; // #FBBF24
const S = THEME.accents.slate.main; // #94A3B8
const INK = THEME.ink;

export const NvidiaWorldsPart2: React.FC<WorldProps> = ({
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

  // 10. s10: Fortress Wall / 5 Interlocking Hex Armor Plates Locking Around GPU Core + Narrator
  if (kind === 'world-fortress-core') {
    const plates = [
      { angle: -90, label: 'CUDA', color: C, delay: 16 },
      { angle: -18, label: isEs ? 'RACKS IA' : 'AI RACKS', color: E, delay: 32 },
      { angle: 54, label: isEs ? 'RITMO 1A' : '1-YR CYCLE', color: C, delay: 48 },
      { angle: 126, label: 'HBM', color: G, delay: 64 },
      { angle: 198, label: isEs ? 'IA SOBERANA' : 'SOVEREIGN', color: E, delay: 80 },
    ];
    const corePulse = 1 + Math.sin((frame / fps) * 3.5) * 0.05;

    return (
      <div style={{ position: 'relative', width: 1920, height: 1080 }}>
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Outer dashed defense perimeter */}
          <circle cx="1140" cy="520" r="350" fill="none" stroke="rgba(118,185,0,0.16)" strokeWidth="2.5" strokeDasharray="16 12" />

          {/* Glowing GPU Core */}
          <g transform={`translate(1140, 520) scale(${corePulse})`}>
            <circle cx="0" cy="0" r="115" fill="rgba(118,185,0,0.16)" />
            <rect x="-74" y="-74" width="148" height="148" rx="22" fill={THEME.bgCard} stroke={E} strokeWidth="5" />
            <text x="0" y="10" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="34" fontWeight="900" fill={E}>
              GPU
            </text>
          </g>

          {/* 5 Armor Shield Plates flying inward & locking */}
          {plates.map((p) => {
            const lock = spring({
              frame: Math.max(0, frame - p.delay),
              fps,
              config: { damping: 12, stiffness: 185 },
            });
            const rad = (p.angle * Math.PI) / 180;
            const dist = interpolate(lock, [0, 1], [370, 238]);
            const x = 1140 + Math.cos(rad) * dist;
            const y = 520 + Math.sin(rad) * dist;

            return (
              <g key={p.label} transform={`translate(${x}, ${y}) scale(${lock})`} opacity={lock}>
                <polygon
                  points="0,-64 62,-32 62,32 0,64 -62,32 -62,-32"
                  fill={THEME.bgElevated}
                  stroke={p.color}
                  strokeWidth="4.5"
                />
                <text x="0" y="7" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="20" fontWeight="900" fill={INK}>
                  {p.label}
                </text>
              </g>
            );
          })}
        </svg>

        <div style={{ position: 'absolute', left: 130, bottom: 165 }}>
          <StickCharacter
            expression="curious"
            audioAmplitude={audioAmplitude}
            isSpeaking={isSpeaking}
            speechText={narration}
            speechBubble={isEs ? '¿5 Fosos?' : '5 Moats?'}
            crop="closeup"
            gesture="point-right"
            scale={1.28}
            accent="emerald"
          />
        </div>
      </div>
    );
  }

  // 11. s11: CUDA Software Wall Under AI Code Translation Laser Beams
  if (kind === 'world-cuda-laser') {
    const beamProgress = interpolate(frame, [52, 130], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        {/* Left: CUDA Core Fortress Wall */}
        <g transform="translate(480, 520)">
          <circle cx="0" cy="0" r="190" fill="rgba(56,189,248,0.12)" />
          <rect x="-32" y="-260" width="64" height="520" rx="16" fill={THEME.bgElevated} stroke={C} strokeWidth="5" />
          <text x="-135" y="12" textAnchor="end" fontFamily={THEME.fonts.mono} fontSize="64" fontWeight="900" fill={C}>
            CUDA
          </text>
          <text x="-135" y="54" textAnchor="end" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="800" fill={INK}>
            {isEs ? 'FOSO 01' : 'MOAT 01'}
          </text>
        </g>

        {/* Right: AI Code Translators firing plasma beams */}
        <g transform={`translate(1480, ${520 + floatY})`}>
          <circle cx="0" cy="0" r="118" fill={THEME.accents.amber.soft} stroke={G} strokeWidth="4.5" />
          <text x="0" y="-6" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="34" fontWeight="900" fill={G}>
            AI CODE
          </text>
          <text x="0" y="34" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="20" fontWeight="800" fill={INK}>
            {isEs ? 'TRADUCTORES' : 'TRANSLATORS'}
          </text>
        </g>

        {/* Three energetic AI translation laser beams */}
        {[-120, 0, 120].map((dy, idx) => {
          const hitX = interpolate(beamProgress, [0, 1], [1345, 515]);
          return (
            <g key={dy}>
              <line
                x1="1345"
                y1={520 + dy * 0.4}
                x2={hitX}
                y2={520 + dy}
                stroke={G}
                strokeWidth="5"
                strokeLinecap="round"
                opacity="0.88"
              />
              {beamProgress > 0.72 ? (
                <circle
                  cx={515}
                  cy={520 + dy}
                  r={18 + Math.sin(frame * 0.4 + idx) * 6}
                  fill={R}
                  opacity="0.65"
                />
              ) : null}
            </g>
          );
        })}
      </svg>
    );
  }

  // 12. s12: Full-Height Pre-Integrated AI Factory Rack Blueprint vs Floating ASICs
  if (kind === 'world-rack-blueprint') {
    const signalY = ((frame % 54) / 54) * 510;
    const tiers = ['BLACKWELL', 'NVLINK', 'INFINIBAND', 'CUDA'];

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        {/* Left: Disconnected Standalone ASICs */}
        <text x="480" y="230" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="24" fontWeight="800" fill={S}>
          {isEs ? 'CHIPS SUELTOS' : 'STANDALONE ASICS'}
        </text>
        <g transform={`translate(340, ${490 + floatY})`}>
          <rect x="-110" y="-110" width="220" height="220" rx="28" fill="rgba(148,163,184,0.08)" stroke={S} strokeWidth="3.5" strokeDasharray="12 10" />
          <text x="0" y="10" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="30" fontWeight="900" fill={INK}>
            TPU
          </text>
        </g>
        <g transform={`translate(640, ${550 - floatY})`}>
          <rect x="-110" y="-110" width="220" height="220" rx="28" fill="rgba(148,163,184,0.08)" stroke={S} strokeWidth="3.5" strokeDasharray="12 10" />
          <text x="0" y="10" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="28" fontWeight="900" fill={INK}>
            Trainium
          </text>
        </g>

        {/* Center subtle divider */}
        <line x1="910" y1="200" x2="910" y2="860" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />

        {/* Right: Glowing Full-Stack Nvidia AI Factory Rack */}
        <text x="1390" y="210" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="24" fontWeight="900" fill={E}>
          {isEs ? 'FÁBRICA IA INTEGRADA' : 'AI FACTORY RACK'}
        </text>
        <rect x="1110" y="245" width="560" height="600" rx="28" fill="rgba(118,185,0,0.06)" stroke={E} strokeWidth="4" />

        {/* Vertical Optical Spine */}
        <line x1="1185" y1="290" x2="1185" y2="800" stroke={C} strokeWidth="7" strokeLinecap="round" />
        <circle cx="1185" cy={290 + signalY} r="12" fill={C} />
        <circle cx="1185" cy={290 + signalY} r="24" fill={C} opacity="0.28" />

        {tiers.map((tier, idx) => {
          const p = spring({
            frame: Math.max(0, frame - (16 + idx * 14)),
            fps,
            config: { damping: 12, stiffness: 180 },
          });
          const ty = 290 + idx * 135;
          return (
            <g key={tier} transform={`translate(1240, ${ty}) scale(${p})`} opacity={p}>
              <rect x="0" y="0" width="385" height="96" rx="16" fill={THEME.bgElevated} stroke={idx % 2 === 0 ? E : C} strokeWidth="3" />
              <text x="34" y="58" fontFamily={THEME.fonts.mono} fontSize="30" fontWeight="900" fill={INK}>
                {tier}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  // 13. s13: Concentric Orbital Innovation Cadence (1-Gen Lead Ring Always Ahead)
  if (kind === 'world-cadence-gears') {
    const outerSpin = (frame / fps) * 42;
    const innerSpin = (frame / fps) * 42 - 95; // Always trailing 1 quarter-turn behind

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        {/* Background orbital tracks */}
        <circle cx="960" cy="520" r="320" fill="none" stroke="rgba(118,185,0,0.22)" strokeWidth="4" strokeDasharray="16 12" />
        <circle cx="960" cy="520" r="200" fill="none" stroke="rgba(148,163,184,0.22)" strokeWidth="3" strokeDasharray="12 10" />

        {/* Year Labels */}
        <text x="960" y="155" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="26" fontWeight="900" fill={E}>
          GEN N+1
        </text>
        <text x="1360" y="528" textAnchor="start" fontFamily={THEME.fonts.mono} fontSize="26" fontWeight="800" fill={C}>
          GEN N
        </text>
        <text x="960" y="905" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="26" fontWeight="800" fill={S}>
          GEN N-1
        </text>

        {/* Nvidia Leading Pulse Runner */}
        <g transform={`translate(960, 520) rotate(${outerSpin})`}>
          <circle cx="0" cy="-320" r="46" fill={THEME.accents.emerald.soft} stroke={E} strokeWidth="5" />
          <text x="0" y="-311" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="20" fontWeight="900" fill={INK}>
            NVDA
          </text>
        </g>

        {/* Trailing Rivals Runner */}
        <g transform={`translate(960, 520) rotate(${innerSpin})`}>
          <circle cx="0" cy="-200" r="38" fill={THEME.bgElevated} stroke={S} strokeWidth="4" />
          <text x="0" y="-192" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="16" fontWeight="800" fill={S}>
            {isEs ? 'RIVAL' : 'RIVAL'}
          </text>
        </g>

        {/* Center Hub */}
        <text x="960" y="508" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="48" fontWeight="900" fill={E}>
          1-GEN
        </text>
        <text x="960" y="550" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="800" fill={INK}>
          {isEs ? 'VENTAJA ANUAL' : 'YEARLY LEAD'}
        </text>
      </svg>
    );
  }

  // 14. s14: Pre-Paid HBM Memory Pendulum / Seesaw (Boom Moat vs Slowdown Liability)
  if (kind === 'world-hbm-pendulum') {
    const tipDeg = interpolate(frame, [20, 120, 180], [-10, -10, 12], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.cubic),
    });

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        <polygon points="915,790 1005,790 960,640" fill={S} opacity="0.4" />
        <g transform={`translate(960, 635) rotate(${tipDeg})`}>
          <line x1="-540" y1="0" x2="540" y2="0" stroke={INK} strokeWidth="9" strokeLinecap="round" />

          {/* Left: High Demand = Moat */}
          <g transform="translate(-390, -140)">
            {[0, 1, 2].map((i) => (
              <rect key={i} x="-110" y={i * 42 - 20} width="220" height="32" rx="8" fill={THEME.accents.emerald.soft} stroke={E} strokeWidth="3.5" />
            ))}
            <text x="0" y="-64" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="34" fontWeight="900" fill={E}>
              {isEs ? 'AUGE = FOSO' : 'BOOM = MOAT'}
            </text>
          </g>

          {/* Right: Slowdown = Fixed Liability */}
          <g transform="translate(390, -140)">
            {[0, 1, 2].map((i) => (
              <rect key={i} x="-110" y={i * 42 - 20} width="220" height="32" rx="8" fill={THEME.accents.rose.soft} stroke={R} strokeWidth="3.5" />
            ))}
            <text x="0" y="-64" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="34" fontWeight="900" fill={R}>
              {isEs ? 'FRENO = PASIVO' : 'SLOW = COST'}
            </text>
          </g>
        </g>
        <text x="960" y="865" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="28" fontWeight="900" fill={G}>
          {isEs ? 'MEMORIA HBM PREPAGADA' : 'PRE-PAID HBM SUPPLY'}
        </text>
      </svg>
    );
  }

  // 15. s15: Sovereign AI & Neocloud Constellation Network
  if (kind === 'world-sovereign-constellation') {
    const branchBeat = spring({
      frame: Math.max(0, frame - 48),
      fps,
      config: { damping: 12, stiffness: 180 },
    });

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        <FlowArrow from={[460, 530]} to={[835, 530]} label={isEs ? 'EXPANSIÓN' : 'EXPAND'} accent="blue" delayFrames={12} durationFrames={24} strokeWidth={6} pulseCount={3} />
        <FlowArrow from={[1065, 485]} to={[1420, 320]} label={isEs ? 'ORIENTE MEDIO' : 'MIDDLE EAST'} accent="emerald" delayFrames={40} durationFrames={26} curveOffset={-36} strokeWidth={6} pulseCount={3} />
        <FlowArrow from={[1065, 575]} to={[1420, 735]} label="NEOCLOUDS" accent="amber" delayFrames={56} durationFrames={26} curveOffset={36} strokeWidth={6} pulseCount={3} />

        {/* Legacy US Hyperscalers */}
        <g transform={`translate(340, ${530 + floatY * 0.4})`}>
          <circle cx="0" cy="0" r="115" fill={THEME.bgElevated} stroke={S} strokeWidth="4" />
          <text x="0" y="8" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="30" fontWeight="900" fill={INK}>
            {isEs ? 'Gigantes EE. UU.' : 'US Giants'}
          </text>
        </g>

        {/* Central Nvidia Node */}
        <g transform="translate(950, 530)">
          <circle cx="0" cy="0" r="112" fill={THEME.accents.blue.soft} stroke={C} strokeWidth="5" />
          <text x="0" y="12" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="36" fontWeight="900" fill={INK}>
            Nvidia AI
          </text>
        </g>

        {/* Sovereign AI */}
        <g transform={`translate(1545, ${300 - floatY * 0.4}) scale(${branchBeat})`} opacity={branchBeat}>
          <circle cx="0" cy="0" r="122" fill={THEME.accents.emerald.soft} stroke={E} strokeWidth="5" />
          <text x="0" y="10" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="32" fontWeight="900" fill={E}>
            {isEs ? 'IA Soberana' : 'Sovereign AI'}
          </text>
        </g>

        {/* Neoclouds */}
        <g transform={`translate(1545, ${750 + floatY * 0.4}) scale(${branchBeat})`} opacity={branchBeat}>
          <circle cx="0" cy="0" r="122" fill={THEME.accents.amber.soft} stroke={G} strokeWidth="5" />
          <text x="0" y="10" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="32" fontWeight="900" fill={G}>
            Neoclouds
          </text>
        </g>
      </svg>
    );
  }

  // 16. s16: Probability Funnel ($230 / $100 / $60 streams pouring into giant $125 ring)
  if (kind === 'world-probability-funnel') {
    const ringPop = spring({
      frame: Math.max(0, frame - 82),
      fps,
      config: { damping: 12, stiffness: 180 },
    });

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        <FlowArrow from={[460, 315]} to={[845, 590]} accent="emerald" delayFrames={16} durationFrames={28} curveOffset={-40} strokeWidth={6} pulseCount={3} />
        <FlowArrow from={[960, 315]} to={[960, 570]} accent="amber" delayFrames={28} durationFrames={24} strokeWidth={6} pulseCount={3} />
        <FlowArrow from={[1460, 315]} to={[1075, 590]} accent="rose" delayFrames={40} durationFrames={28} curveOffset={40} strokeWidth={6} pulseCount={3} />

        {/* Top 3 Weighted Price Streams (1-2 word labels only) */}
        <g transform={`translate(420, ${275 + floatY * 0.4})`}>
          <text x="0" y="0" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="64" fontWeight="900" fill={E}>
            $230
          </text>
          <text x="0" y="40" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="20" fontWeight="800" fill={INK}>
            {isEs ? 'RECUPERACIÓN' : 'RECOVERY'}
          </text>
        </g>

        <g transform={`translate(960, ${275 - floatY * 0.4})`}>
          <text x="0" y="0" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="64" fontWeight="900" fill={G}>
            $100
          </text>
          <text x="0" y="40" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="20" fontWeight="800" fill={INK}>
            {isEs ? 'FRENAZO' : 'SLOWDOWN'}
          </text>
        </g>

        <g transform={`translate(1500, ${275 + floatY * 0.4})`}>
          <text x="0" y="0" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="64" fontWeight="900" fill={R}>
            $60
          </text>
          <text x="0" y="40" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="20" fontWeight="800" fill={INK}>
            {isEs ? 'CRISIS' : 'FALLOUT'}
          </text>
        </g>

        {/* Equilibrium Ring: ~$125 */}
        <g transform={`translate(960, 725) scale(${ringPop})`} opacity={ringPop}>
          <circle cx="0" cy="0" r="142" fill={THEME.accents.blue.soft} stroke={C} strokeWidth="6" />
          <text x="0" y="14" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="74" fontWeight="900" fill={INK}>
            ~$125
          </text>
          <text x="0" y="56" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="20" fontWeight="800" fill={C}>
            {isEs ? 'PRECIO ACTUAL' : 'MARKET MATH'}
          </text>
        </g>
      </svg>
    );
  }

  // 17. s17: Magnetic Tradeoff Split (Engineering Edge vs Tail Risk)
  if (kind === 'world-tradeoff-magnet') {
    const sparkPulse = 0.6 + Math.sin((frame / fps) * 6) * 0.4;

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        <rect x="0" y="0" width="960" height="1080" fill="rgba(118, 185, 0, 0.06)" />
        <rect x="960" y="0" width="960" height="1080" fill="rgba(244, 63, 94, 0.06)" />

        {/* Left Pole: Engineering Lead */}
        <g transform={`translate(480, ${520 + floatY * 0.5})`}>
          <circle cx="0" cy="0" r="165" fill={THEME.accents.emerald.soft} stroke={E} strokeWidth="5" />
          <text x="0" y="-12" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="42" fontWeight="900" fill={E}>
            {isEs ? 'Ingeniería' : 'Tech Stack'}
          </text>
          <text x="0" y="34" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="800" fill={INK}>
            CUDA · RACKS · 1-YR
          </text>
        </g>

        {/* Tension Arc */}
        <path d="M 655 520 Q 960 390 1265 520" fill="none" stroke={C} strokeWidth="5" strokeDasharray="12 10" opacity={sparkPulse} />
        <circle cx="960" cy="455" r="56" fill={THEME.bgCard} stroke={C} strokeWidth="4" />
        <text x="960" y="466" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="30" fontWeight="900" fill={C}>
          9x
        </text>

        {/* Right Pole: Tail Risk */}
        <g transform={`translate(1440, ${520 - floatY * 0.5})`}>
          <circle cx="0" cy="0" r="165" fill={THEME.accents.rose.soft} stroke={R} strokeWidth="5" />
          <text x="0" y="-12" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="42" fontWeight="900" fill={R}>
            {isEs ? 'Riesgo' : 'Tail Risk'}
          </text>
          <text x="0" y="34" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="800" fill={INK}>
            CEO · DOJ · SEC
          </text>
        </g>
      </svg>
    );
  }

  // 18. s18: Watch Radar Beacons (Racks / HBM / Probes) + Narrator + Educational Tag
  const beacons = [
    { x: 960, y: 310, label: isEs ? 'RACKS IA' : 'AI RACKS', color: E, delay: 14 },
    { x: 1310, y: 450, label: 'HBM', color: G, delay: 34 },
    { x: 1080, y: 635, label: isEs ? 'PESQUISAS' : 'PROBES', color: R, delay: 54 },
  ];

  return (
    <div style={{ position: 'relative', width: 1920, height: 1080 }}>
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        {/* Radar circles */}
        <circle cx="1140" cy="470" r="290" fill="none" stroke="rgba(56,189,248,0.14)" strokeWidth="2.5" strokeDasharray="10 10" />
        <circle cx="1140" cy="470" r="165" fill="none" stroke="rgba(56,189,248,0.18)" strokeWidth="2" />

        {beacons.map((b) => {
          const pop = spring({
            frame: Math.max(0, frame - b.delay),
            fps,
            config: { damping: 12, stiffness: 185 },
          });
          return (
            <g key={b.label} transform={`translate(${b.x}, ${b.y + floatY * 0.4}) scale(${pop})`} opacity={pop}>
              <circle cx="0" cy="0" r="68" fill={THEME.bgElevated} stroke={b.color} strokeWidth="4.5" />
              <text x="0" y="8" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="900" fill={INK}>
                {b.label}
              </text>
            </g>
          );
        })}

        {/* Minimal 3-word educational disclaimer */}
        <text x="1140" y="855" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="22" fontWeight="700" fill={S}>
          {isEs ? 'EDUCATIVO · NO CONSEJO' : 'EDUCATIONAL · NOT ADVICE'}
        </text>
      </svg>

      <div style={{ position: 'absolute', left: 210, bottom: 175 }}>
        <StickCharacter
          expression="excited"
          audioAmplitude={audioAmplitude}
          isSpeaking={isSpeaking}
          speechText={narration}
          speechBubble={isEs ? '¡Señales clave!' : 'Key signals!'}
          crop="closeup"
          gesture="point-right"
          scale={1.28}
          accent="blue"
        />
      </div>
    </div>
  );
};
