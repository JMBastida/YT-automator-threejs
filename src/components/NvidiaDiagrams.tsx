import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../styles/theme';
import type { DiagramKind, Language } from '../types/storyboard';
import { FlowArrow } from './FlowArrow';
import { IconGlyph } from './IconMap';

export interface NvidiaDiagramProps {
  kind: DiagramKind;
  language: Language;
}

/**
 * Borderless, full-canvas animated 2D SVG metaphors (Vox / Tradeoff Layer editorial style).
 * Zero heavy boxed card grids — elements float directly on warm paper with traveling signal pulses
 * and staggered 3–4s visual sub-beats.
 */
export const NvidiaDiagram: React.FC<NvidiaDiagramProps> = ({ kind, language }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isEs = language === 'es';
  const floatY = Math.sin((frame / fps) * 2.1) * 5;

  if (kind === 'singapore-diversion') {
    const beat2 = spring({
      frame: Math.max(0, frame - 90),
      fps,
      config: { damping: 14, stiffness: 160 },
    });
    const beat3 = spring({
      frame: Math.max(0, frame - 190),
      fps,
      config: { damping: 15, stiffness: 150 },
    });
    const pulseRing = 1 + Math.sin((frame / fps) * 4.5) * 0.08;

    return (
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 620,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          paddingBottom: 56,
        }}
      >
        <svg width="1640" height="440" viewBox="0 0 1640 440" style={{ overflow: 'visible' }}>
          {/* Subtle geographic meridian rings in background */}
          <ellipse cx="820" cy="220" rx="700" ry="185" fill="none" stroke={THEME.gridLine} strokeWidth="1.5" strokeDasharray="8 10" />
          <ellipse cx="820" cy="220" rx="430" ry="130" fill="none" stroke={THEME.gridLine} strokeWidth="1.5" />

          {/* Animated supply-chain paths with traveling chip pulses */}
          <FlowArrow
            from={[305, 195]}
            to={[675, 195]}
            label={isEs ? '22% FACTURACIÓN' : '22% BILLING'}
            accent="amber"
            delayFrames={16}
            durationFrames={26}
            strokeWidth={5}
            curveOffset={-28}
            pulseCount={3}
          />
          <FlowArrow
            from={[965, 175]}
            to={[1325, 130]}
            label={isEs ? 'PRESUNTO DESVÍO' : 'ALLEGED DIVERSION'}
            accent="rose"
            delayFrames={54}
            durationFrames={28}
            strokeWidth={5}
            curveOffset={-24}
            dashed
            pulseCount={3}
          />
          <FlowArrow
            from={[820, 265]}
            to={[820, 365]}
            accent="slate"
            delayFrames={80}
            durationFrames={20}
            strokeWidth={3.5}
            pulseCount={1}
          />

          {/* Node 1: US / Taiwan Fab */}
          <g transform={`translate(190, ${195 + floatY * 0.4})`}>
            <circle cx="0" cy="0" r="88" fill={THEME.accents.blue.soft} stroke={THEME.accents.blue.main} strokeWidth="3.5" />
            <text x="0" y="-12" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="17" fontWeight="800" fill={THEME.accents.blue.text}>
              US / TAIWAN
            </text>
            <text x="0" y="18" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="24" fontWeight="800" fill={THEME.ink}>
              {isEs ? 'GPUs Nvidia' : 'Nvidia GPUs'}
            </text>
          </g>

          {/* Node 2: Singapore Hub (22% vs 2% mismatch) */}
          <g transform={`translate(820, ${190 - floatY * 0.3})`}>
            <circle cx="0" cy="0" r={104 * pulseRing} fill="none" stroke={THEME.accents.amber.border} strokeWidth="2" opacity={0.7} />
            <circle cx="0" cy="0" r="94" fill={THEME.accents.amber.soft} stroke={THEME.accents.amber.main} strokeWidth="4" />
            <text x="0" y="-26" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="16" fontWeight="800" fill={THEME.accents.amber.text}>
              SINGAPORE
            </text>
            <text x="0" y="10" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="34" fontWeight="900" fill={THEME.ink}>
              22%
            </text>
            <text x="0" y="38" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="18" fontWeight="600" fill={THEME.inkMuted}>
              {isEs ? 'Facturado' : 'Billed Share'}
            </text>
          </g>

          {/* Tiny 2% Physical Delivery Node below Singapore */}
          <g transform="translate(820, 392)" opacity={beat2}>
            <rect x="-155" y="-26" width="310" height="52" rx="26" fill={THEME.bgCard} stroke={THEME.ink} strokeWidth="2.5" />
            <text x="0" y="7" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="20" fontWeight="800" fill={THEME.accents.rose.text}>
              {isEs ? 'SOLO 2% ENTREGA FÍSICA' : 'ONLY 2% PHYSICAL DELIVERY'}
            </text>
          </g>

          {/* Node 3: China AI Clusters */}
          <g transform={`translate(1430, ${125 + floatY * 0.5})`}>
            <circle cx="0" cy="0" r="88" fill={THEME.accents.rose.soft} stroke={THEME.accents.rose.main} strokeWidth="3.5" strokeDasharray="8 6" />
            <text x="0" y="-12" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="16" fontWeight="800" fill={THEME.accents.rose.text}>
              {isEs ? 'RUTA PRESUNTA' : 'ALLEGED END'}
            </text>
            <text x="0" y="18" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="24" fontWeight="800" fill={THEME.ink}>
              {isEs ? 'China IA' : 'China AI'}
            </text>
          </g>

          {/* Beat 3: US Treasury & DOJ Probe Ring */}
          <g transform="translate(1430, 330)" opacity={beat3}>
            <rect x="-150" y="-34" width="300" height="68" rx="16" fill={THEME.ink} />
            <text x="0" y="-4" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="16" fontWeight="700" fill="#FDA4AF">
              {isEs ? 'INVESTIGACIÓN ACTIVA' : 'ACTIVE INQUIRY'}
            </text>
            <text x="0" y="20" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="20" fontWeight="800" fill="#FAF9F5">
              {isEs ? 'Tesoro + DOJ EE. UU.' : 'US Treasury & DOJ'}
            </text>
          </g>
        </svg>
      </div>
    );
  }

  if (kind === 'circular-flow') {
    const secBeat = spring({
      frame: Math.max(0, frame - 105),
      fps,
      config: { damping: 14, stiffness: 165 },
    });
    const loopRotate = (frame / fps) * 14;

    return (
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 620,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          paddingBottom: 56,
        }}
      >
        <svg width="1560" height="500" viewBox="0 0 1560 500" style={{ overflow: 'visible' }}>
          {/* Ambient orbital ring */}
          <circle
            cx="620"
            cy="255"
            r="205"
            fill="none"
            stroke={THEME.gridLine}
            strokeWidth="2"
            strokeDasharray="10 10"
            transform={`rotate(${loopRotate} 620 255)`}
          />

          {/* Three orbiting FlowArrows with continuous traveling pulses */}
          <FlowArrow
            from={[475, 110]}
            to={[775, 110]}
            label={isEs ? 'CAPITAL + RECOMPRA' : 'CAPITAL + BUYBACKS'}
            accent="amber"
            delayFrames={14}
            durationFrames={24}
            curveOffset={-36}
            strokeWidth={5}
            pulseCount={3}
          />
          <FlowArrow
            from={[865, 220]}
            to={[705, 390]}
            label={isEs ? 'COMPRA GPUs' : 'BUY GPUs'}
            accent="blue"
            delayFrames={42}
            durationFrames={24}
            curveOffset={36}
            strokeWidth={5}
            pulseCount={3}
          />
          <FlowArrow
            from={[535, 390]}
            to={[375, 220]}
            label={isEs ? 'INGRESOS RÉCORD' : 'BOOK REVENUE'}
            accent="emerald"
            delayFrames={70}
            durationFrames={24}
            curveOffset={36}
            strokeWidth={5}
            pulseCount={3}
          />

          {/* Floating Node 1: Nvidia */}
          <g transform={`translate(350, ${135 + floatY * 0.4})`}>
            <circle cx="0" cy="0" r="88" fill={THEME.accents.emerald.soft} stroke={THEME.accents.emerald.main} strokeWidth="3.5" />
            <text x="0" y="-6" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="28" fontWeight="900" fill={THEME.ink}>
              Nvidia
            </text>
            <text x="0" y="24" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="15" fontWeight="700" fill={THEME.accents.emerald.text}>
              {isEs ? 'INVERSOR' : 'BACKER'}
            </text>
          </g>

          {/* Floating Node 2: Neocloud Startups */}
          <g transform={`translate(890, ${135 - floatY * 0.4})`}>
            <circle cx="0" cy="0" r="88" fill={THEME.accents.amber.soft} stroke={THEME.accents.amber.main} strokeWidth="3.5" />
            <text x="0" y="-6" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="24" fontWeight="900" fill={THEME.ink}>
              Neoclouds
            </text>
            <text x="0" y="24" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="15" fontWeight="700" fill={THEME.accents.amber.text}>
              {isEs ? 'CLIENTES IA' : 'AI BUYERS'}
            </text>
          </g>

          {/* Floating Node 3: Reported Demand */}
          <g transform={`translate(620, ${412 + floatY * 0.3})`}>
            <circle cx="0" cy="0" r="78" fill={THEME.accents.blue.soft} stroke={THEME.accents.blue.main} strokeWidth="3.5" />
            <text x="0" y="-4" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="22" fontWeight="900" fill={THEME.ink}>
              {isEs ? 'Demanda' : 'Reported'}
            </text>
            <text x="0" y="22" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="22" fontWeight="900" fill={THEME.accents.blue.text}>
              {isEs ? 'Circular' : 'Growth'}
            </text>
          </g>

          {/* Beat 2 (3.5s): SEC Audit Spotlight on the right */}
          <g transform="translate(1285, 245)" opacity={secBeat}>
            <line x1="-220" y1="0" x2="-580" y2="140" stroke={THEME.accents.rose.main} strokeWidth="3" strokeDasharray="8 8" />
            <circle cx="0" cy="0" r="145" fill={THEME.accents.rose.soft} stroke={THEME.accents.rose.main} strokeWidth="4" />
            <text x="0" y="-42" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="20" fontWeight="900" fill={THEME.accents.rose.text}>
              SEC REVIEW
            </text>
            <text x="0" y="-4" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="28" fontWeight="900" fill={THEME.ink}>
              {isEs ? '¿Contabilidad' : 'Circular'}
            </text>
            <text x="0" y="30" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="28" fontWeight="900" fill={THEME.ink}>
              {isEs ? 'Circular?' : 'Accounting?'}
            </text>
            <text x="0" y="66" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="15" fontWeight="700" fill={THEME.inkMuted}>
              {isEs ? 'Criterios bajo lupa' : 'Media scrutiny'}
            </text>
          </g>
        </svg>
      </div>
    );
  }

  if (kind === 'rack-vs-chip') {
    const layers = isEs
      ? ['GPUs Blackwell / Rubin', 'Interconexión NVLink', 'Redes InfiniBand / Spectrum', 'Software CUDA']
      : ['Blackwell / Rubin GPUs', 'NVLink Interconnect', 'InfiniBand / Spectrum Net', 'CUDA Software Stack'];
    const signalY = ((frame % 54) / 54) * 310;

    return (
      <div
        style={{
          width: '100%',
          height: 620,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around',
          paddingBottom: 56,
        }}
      >
        {/* Left: Disconnected Standalone Chips */}
        <div style={{ width: 540, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 }}>
          <span style={{ fontFamily: THEME.fonts.mono, fontSize: 18, fontWeight: 800, color: THEME.inkMuted, letterSpacing: '0.06em' }}>
            {isEs ? 'CHIPS AISLADOS (ASICS)' : 'STANDALONE SILICON (ASICS)'}
          </span>

          <div style={{ display: 'flex', gap: 36, alignItems: 'center' }}>
            {['Google TPU', 'AWS Trainium'].map((chip, idx) => {
              const p = spring({
                frame: Math.max(0, frame - (12 + idx * 14)),
                fps,
                config: { damping: 14, stiffness: 170 },
              });
              return (
                <div
                  key={chip}
                  style={{
                    width: 220,
                    height: 220,
                    borderRadius: 28,
                    backgroundColor: THEME.bgSubtle,
                    border: `3px dashed ${THEME.borderSoft}`,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 14,
                    opacity: p,
                    transform: `translateY(${floatY * (idx === 0 ? 0.5 : -0.5)}px) scale(${interpolate(p, [0, 1], [0.85, 1])})`,
                  }}
                >
                  <IconGlyph name="Cpu" size={44} color={THEME.inkMuted} />
                  <span style={{ fontFamily: THEME.fonts.mono, fontSize: 21, fontWeight: 800, color: THEME.ink }}>
                    {chip}
                  </span>
                </div>
              );
            })}
          </div>

          <div style={{ fontSize: 22, fontWeight: 600, color: THEME.inkMuted, textAlign: 'center', maxWidth: 460 }}>
            {isEs
              ? 'Requiere integrar red, refrigeración y software aparte'
              : 'Requires separate networking, rack & software integration'}
          </div>
        </div>

        {/* Animated divider */}
        <div style={{ width: 2, height: 390, backgroundColor: THEME.borderSoft }} />

        {/* Right: Borderless Pre-Integrated AI Factory Stack with live spine pulses */}
        <div style={{ width: 640, position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <span style={{ fontFamily: THEME.fonts.mono, fontSize: 18, fontWeight: 800, color: THEME.accents.blue.text, letterSpacing: '0.06em' }}>
            {isEs ? 'FÁBRICA DE IA INTEGRADA NVIDIA' : 'NVIDIA PRE-INTEGRATED AI FACTORY'}
          </span>

          <div style={{ position: 'relative', width: 560, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Live vertical interconnect bus running behind the 4 stack layers */}
            <svg
              width="560"
              height="340"
              viewBox="0 0 560 340"
              style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
            >
              <line x1="54" y1="22" x2="54" y2="318" stroke={THEME.accents.blue.main} strokeWidth="5" strokeLinecap="round" />
              <circle cx="54" cy={22 + signalY} r="9" fill={THEME.accents.blue.main} />
              <circle cx="54" cy={22 + signalY} r="17" fill={THEME.accents.blue.main} opacity="0.22" />
            </svg>

            {layers.map((layer, idx) => {
              const p = spring({
                frame: Math.max(0, frame - (30 + idx * 14)),
                fps,
                config: { damping: 15, stiffness: 180 },
              });
              return (
                <div
                  key={layer}
                  style={{
                    marginLeft: 96,
                    padding: '18px 26px',
                    borderRadius: 16,
                    backgroundColor: THEME.accents.blue.soft,
                    borderBottom: `4px solid ${THEME.accents.blue.main}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    opacity: p,
                    transform: `translateX(${interpolate(p, [0, 1], [32, 0])}px)`,
                  }}
                >
                  <span style={{ fontFamily: THEME.fonts.mono, fontSize: 22, fontWeight: 800, color: THEME.ink }}>
                    {layer}
                  </span>
                  <span style={{ fontFamily: THEME.fonts.mono, fontSize: 15, fontWeight: 800, color: THEME.accents.blue.text }}>
                    L{idx + 1}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 'sovereign-network'
  const branchBeat = spring({
    frame: Math.max(0, frame - 70),
    fps,
    config: { damping: 15, stiffness: 160 },
  });

  return (
    <div
      style={{
        width: '100%',
        height: 620,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        paddingBottom: 56,
      }}
    >
      <svg width="1600" height="480" viewBox="0 0 1600 480" style={{ overflow: 'visible' }}>
        <FlowArrow
          from={[380, 240]}
          to={[750, 240]}
          label={isEs ? 'DIVERSIFICAR' : 'DIVERSIFY'}
          accent="blue"
          delayFrames={16}
          durationFrames={22}
          strokeWidth={5}
          pulseCount={2}
        />
        <FlowArrow
          from={[950, 210]}
          to={[1245, 118]}
          label={isEs ? 'ESTADOS' : 'SOVEREIGN'}
          accent="emerald"
          delayFrames={46}
          durationFrames={24}
          curveOffset={-24}
          strokeWidth={5}
          pulseCount={3}
        />
        <FlowArrow
          from={[950, 270]}
          to={[1245, 362]}
          label="NEOCLOUDS"
          accent="amber"
          delayFrames={62}
          durationFrames={24}
          curveOffset={24}
          strokeWidth={5}
          pulseCount={3}
        />

        {/* Legacy Core: US Hyperscalers */}
        <g transform={`translate(240, ${240 + floatY * 0.3})`}>
          <circle cx="0" cy="0" r="115" fill={THEME.bgSubtle} stroke={THEME.ink} strokeWidth="3.5" />
          <text x="0" y="-12" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="16" fontWeight="800" fill={THEME.inkMuted}>
            CORE
          </text>
          <text x="0" y="18" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="24" fontWeight="800" fill={THEME.ink}>
            {isEs ? 'Gigantes EE. UU.' : 'US Hyperscalers'}
          </text>
        </g>

        {/* Nvidia Routing Hub */}
        <g transform="translate(850, 240)">
          <circle cx="0" cy="0" r="96" fill={THEME.accents.blue.soft} stroke={THEME.accents.blue.main} strokeWidth="4" />
          <text x="0" y="8" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="30" fontWeight="900" fill={THEME.accents.blue.text}>
            Nvidia AI
          </text>
        </g>

        {/* Destination 1: Sovereign AI */}
        <g transform={`translate(1380, ${118 - floatY * 0.4})`} opacity={branchBeat}>
          <circle cx="0" cy="0" r="102" fill={THEME.accents.emerald.soft} stroke={THEME.accents.emerald.main} strokeWidth="4" />
          <text x="0" y="-16" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="15" fontWeight="800" fill={THEME.accents.emerald.text}>
            {isEs ? 'ORIENTE MEDIO' : 'MIDDLE EAST'}
          </text>
          <text x="0" y="16" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="26" fontWeight="900" fill={THEME.ink}>
            {isEs ? 'IA Soberana' : 'Sovereign AI'}
          </text>
        </g>

        {/* Destination 2: Independent Neoclouds */}
        <g transform={`translate(1380, ${362 + floatY * 0.4})`} opacity={branchBeat}>
          <circle cx="0" cy="0" r="102" fill={THEME.accents.amber.soft} stroke={THEME.accents.amber.main} strokeWidth="4" />
          <text x="0" y="-16" textAnchor="middle" fontFamily={THEME.fonts.mono} fontSize="15" fontWeight="800" fill={THEME.accents.amber.text}>
            {isEs ? 'NUBES GPU' : 'GPU CLOUDS'}
          </text>
          <text x="0" y="16" textAnchor="middle" fontFamily={THEME.fonts.sans} fontSize="26" fontWeight="900" fill={THEME.ink}>
            {isEs ? 'Red Neocloud' : 'Neoclouds'}
          </text>
        </g>
      </svg>
    </div>
  );
};
