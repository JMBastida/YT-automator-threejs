import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../styles/theme';
import type { DiagramKind, Language } from '../types/storyboard';
import { FlowArrow } from './FlowArrow';
import { StickCharacter } from './StickCharacter';

export interface PhpHttpsWorldProps {
  kind: DiagramKind;
  language: Language;
  audioAmplitude?: number;
  isSpeaking?: boolean;
  narration?: string;
  isVertical?: boolean;
}

const E = THEME.accents.emerald.main; // #76B900
const ET = THEME.accents.emerald.text; // #A3E635
const C = THEME.accents.blue.main; // #38BDF8
const CT = THEME.accents.blue.text; // #7DD3FC
const R = THEME.accents.rose.main; // #F43F5E
const RT = THEME.accents.rose.text; // #FDA4AF
const G = THEME.accents.amber.main; // #FBBF24
const GT = THEME.accents.amber.text; // #FDE68A
const S = THEME.accents.slate.main; // #94A3B8
const INK = THEME.ink;

/**
 * Bespoke 1920×1080 Editorial SVG Worlds for `php-https-bug`:
 * Strictly obeys Anti-PowerPoint rules (max 1–3 words per label, zero boxed text cards,
 * multi-layer depth, and snappy overshoot springs every 3–4 seconds).
 */
export const PhpHttpsWorld: React.FC<PhpHttpsWorldProps> = ({
  kind,
  language,
  audioAmplitude,
  isSpeaking = true,
  narration,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isEs = language === 'es';
  const floatY = Math.sin((frame / fps) * 2.3) * 5;

  // =========================================================================
  // 1. s01: Capital 'S' URL Glitch (`world-php-https-glitch`)
  // =========================================================================
  if (kind === 'world-php-https-glitch') {
    const barEnter = spring({
      frame: Math.max(0, frame - 4),
      fps,
      config: { damping: 13, stiffness: 180 },
    });
    const glitchPop = spring({
      frame: Math.max(0, frame - 42),
      fps,
      config: { damping: 9, stiffness: 210 },
    });
    const statsBeat = spring({
      frame: Math.max(0, frame - 102),
      fps,
      config: { damping: 12, stiffness: 180 },
    });
    const packetDrop = interpolate(frame, [52, 165], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const pulse = 0.7 + Math.sin((frame / fps) * 5.2) * 0.3;

    const sparks = [
      [-95, -85],
      [-40, -120],
      [60, -110],
      [115, -60],
      [105, 70],
      [-85, 80],
    ];

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        <defs>
          <radialGradient id="php-s01-coral" cx="50%" cy="42%" r="48%">
            <stop offset="0%" stopColor={R} stopOpacity="0.26" />
            <stop offset="100%" stopColor={R} stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="960" cy="430" r="470" fill="url(#php-s01-coral)" />

        {/* Subtle Architectural Rings */}
        <circle
          cx="960"
          cy="430"
          r="330"
          fill="none"
          stroke="rgba(244, 63, 94, 0.16)"
          strokeWidth="2"
          strokeDasharray="12 14"
        />
        <circle
          cx="960"
          cy="430"
          r="460"
          fill="none"
          stroke="rgba(148, 163, 184, 0.1)"
          strokeWidth="2"
        />

        {/* Top Floating Fractured TLS Padlock */}
        <g
          transform={`translate(960, ${205 + floatY * 0.6}) scale(${barEnter})`}
          opacity={barEnter}
        >
          {/* Shackle pops open & tilts when capital S hits */}
          <path
            d="M -30 -8 L -30 -40 A 30 30 0 0 1 30 -40 L 30 -24"
            fill="none"
            stroke={frame >= 42 ? R : E}
            strokeWidth="9"
            strokeLinecap="round"
            transform={`translate(${glitchPop * 18}, ${-glitchPop * 14}) rotate(${
              glitchPop * 22
            })`}
          />
          <rect
            x="-46"
            y="-8"
            width="92"
            height="72"
            rx="16"
            fill="#161D2B"
            stroke={frame >= 42 ? R : E}
            strokeWidth="5"
          />
          {/* Lightning fracture across lock */}
          {frame >= 42 ? (
            <polyline
              points="-12,-2 6,24 -6,32 14,58"
              fill="none"
              stroke={R}
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <circle cx="0" cy="28" r="10" fill={E} />
          )}
        </g>

        {/* Giant Editorial Stream Address Bar */}
        <g
          transform={`translate(960, 430) scale(${interpolate(
            barEnter,
            [0, 1],
            [0.88, 1]
          )})`}
          opacity={barEnter}
        >
          <rect
            x="-620"
            y="-102"
            width="1240"
            height="204"
            rx="42"
            fill="rgba(18, 24, 36, 0.94)"
            stroke={frame >= 42 ? R : 'rgba(248, 250, 252, 0.25)'}
            strokeWidth="5"
          />

          {/* Lowercase `http` */}
          <text
            x="-495"
            y="38"
            fontFamily={THEME.fonts.mono}
            fontSize="124"
            fontWeight="800"
            fill={INK}
            letterSpacing="-0.02em"
          >
            http
          </text>

          {/* Giant Glowing Capital `S` Culprit */}
          <g
            transform={`translate(-135, 0) scale(${
              1 + glitchPop * 0.22 * pulse
            })`}
          >
            <rect
              x="-66"
              y="-84"
              width="132"
              height="168"
              rx="26"
              fill="rgba(244, 63, 94, 0.22)"
              stroke={R}
              strokeWidth="4.5"
            />
            <text
              x="0"
              y="46"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="138"
              fontWeight="900"
              fill={R}
            >
              S
            </text>
          </g>

          {/* `://api` suffix */}
          <text
            x="-45"
            y="38"
            fontFamily={THEME.fonts.mono}
            fontSize="116"
            fontWeight="700"
            fill={S}
          >
            ://api
          </text>

          {/* Sparks radiating from Capital S */}
          {sparks.map(([sx, sy], i) => (
            <circle
              key={i}
              cx={-135 + sx * glitchPop * 1.15}
              cy={sy * glitchPop * 1.15}
              r={6}
              fill={i % 2 === 0 ? R : G}
              opacity={glitchPop * 0.85}
            />
          ))}
        </g>

        {/* Falling Cleartext Stream Drops + Left/Right Impact Beacons */}
        <g opacity={glitchPop}>
          {[0.15, 0.5, 0.85].map((offset, idx) => {
            const p = (packetDrop + offset) % 1;
            const py = interpolate(p, [0, 1], [545, 790]);
            return (
              <circle
                key={idx}
                cx={825}
                cy={py}
                r={8}
                fill={R}
                opacity={1 - p * 0.8}
              />
            );
          })}
        </g>

        {/* Beat 3 (~3.4s): Left `20 YEARS` & Right `CVSS 8.2` + `PLAIN TEXT` Beacons */}
        <g
          transform={`translate(475, 725) scale(${statsBeat})`}
          opacity={statsBeat}
        >
          <text
            x="0"
            y="0"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="92"
            fontWeight="900"
            fill={G}
          >
            20+
          </text>
          <text
            x="0"
            y="44"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="24"
            fontWeight="800"
            fill={GT}
            letterSpacing="0.08em"
          >
            {isEs ? 'AÑOS OCULTO' : 'YEARS HIDDEN'}
          </text>
        </g>

        <g
          transform={`translate(960, 734) scale(${statsBeat})`}
          opacity={statsBeat}
        >
          <rect
            x="-145"
            y="-36"
            width="290"
            height="72"
            rx="36"
            fill="rgba(244, 63, 94, 0.18)"
            stroke={R}
            strokeWidth="3.5"
          />
          <text
            x="0"
            y="9"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="26"
            fontWeight="900"
            fill={RT}
            letterSpacing="0.08em"
          >
            {isEs ? 'TEXTO PLANO' : 'PLAIN TEXT'}
          </text>
        </g>

        <g
          transform={`translate(1445, 725) scale(${statsBeat})`}
          opacity={statsBeat}
        >
          <text
            x="0"
            y="0"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="92"
            fontWeight="900"
            fill={R}
          >
            8.2
          </text>
          <text
            x="0"
            y="44"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="24"
            fontWeight="800"
            fill={RT}
            letterSpacing="0.08em"
          >
            CVSS HIGH
          </text>
        </g>
      </svg>
    );
  }

  // =========================================================================
  // 2. s03: Encrypted vs Silent Plaintext Downgrade (`world-php-tls-split`)
  // =========================================================================
  if (kind === 'world-php-tls-split') {
    const leftPop = spring({
      frame: Math.max(0, frame - 8),
      fps,
      config: { damping: 13, stiffness: 175 },
    });
    const rightPop = spring({
      frame: Math.max(0, frame - 36),
      fps,
      config: { damping: 13, stiffness: 175 },
    });
    const zeroLogPop = spring({
      frame: Math.max(0, frame - 105),
      fps,
      config: { damping: 11, stiffness: 190 },
    });
    const streamShift = (frame * 3.2) % 240;

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        {/* Center Vertical Split Beam */}
        <line
          x1="960"
          y1="175"
          x2="960"
          y2="845"
          stroke="rgba(248, 250, 252, 0.24)"
          strokeWidth="4"
          strokeDasharray="12 12"
        />
        <circle cx="960" cy="505" r="38" fill="#161D2B" stroke={INK} strokeWidth="3.5" />
        <text
          x="960"
          y="514"
          textAnchor="middle"
          fontFamily={THEME.fonts.mono}
          fontSize="22"
          fontWeight="900"
          fill={INK}
        >
          VS
        </text>

        {/* LEFT ZONE: Lowercase `https://` -> Armored TLS 1.3 Cipher Stream */}
        <g
          transform={`translate(500, 490) scale(${leftPop})`}
          opacity={leftPop}
        >
          <circle cx="0" cy="0" r="290" fill="rgba(118, 185, 0, 0.09)" />

          {/* Header Pill */}
          <rect
            x="-175"
            y="-245"
            width="350"
            height="68"
            rx="34"
            fill="#132019"
            stroke={E}
            strokeWidth="4"
          />
          <text
            x="0"
            y="-201"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="36"
            fontWeight="900"
            fill={ET}
          >
            https://
          </text>

          {/* Armored Emerald Tunnel */}
          <rect
            x="-310"
            y="-78"
            width="620"
            height="156"
            rx="36"
            fill="#101B18"
            stroke={E}
            strokeWidth="6"
          />
          <line
            x1="-280"
            y1="-52"
            x2="280"
            y2="-52"
            stroke={E}
            strokeWidth="3"
            opacity="0.45"
          />
          <line
            x1="-280"
            y1="52"
            x2="280"
            y2="52"
            stroke={E}
            strokeWidth="3"
            opacity="0.45"
          />

          {/* Encrypted Cipher Hex Pills */}
          {[-185, 0, 185].map((cx, i) => (
            <g key={i} transform={`translate(${cx}, 0)`}>
              <rect
                x="-68"
                y="-34"
                width="136"
                height="68"
                rx="16"
                fill="rgba(118, 185, 0, 0.2)"
                stroke={E}
                strokeWidth="3"
              />
              <text
                x="0"
                y="9"
                textAnchor="middle"
                fontFamily={THEME.fonts.mono}
                fontSize="24"
                fontWeight="900"
                fill={ET}
              >
                {['0x9F·A4', 'TLS 1.3', '0xE7·2C'][i]}
              </text>
            </g>
          ))}

          <text
            x="0"
            y="148"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="28"
            fontWeight="900"
            fill={E}
            letterSpacing="0.08em"
          >
            {isEs ? 'PUERTO 443 · TLS' : 'PORT 443 · TLS'}
          </text>
        </g>

        {/* RIGHT ZONE: Uppercase `httpS://` -> Exposed Cleartext Leak + 0 Errors */}
        <g
          transform={`translate(1420, 490) scale(${rightPop})`}
          opacity={rightPop}
        >
          <circle cx="0" cy="0" r="290" fill="rgba(244, 63, 94, 0.1)" />

          {/* Header Pill */}
          <rect
            x="-175"
            y="-245"
            width="350"
            height="68"
            rx="34"
            fill="#24131B"
            stroke={R}
            strokeWidth="4"
          />
          <text
            x="0"
            y="-201"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="36"
            fontWeight="900"
            fill={RT}
          >
            httpS://
          </text>

          {/* Broken Open Dashed Wire */}
          <rect
            x="-310"
            y="-78"
            width="620"
            height="156"
            rx="36"
            fill="rgba(36, 17, 25, 0.55)"
            stroke={R}
            strokeWidth="4.5"
            strokeDasharray="18 14"
          />

          {/* Leaking Readable Tokens */}
          {[-185, 0, 185].map((cx, i) => (
            <g
              key={i}
              transform={`translate(${cx}, ${Math.sin(
                (streamShift / 240) * Math.PI * 2 + i
              ) * 8})`}
            >
              <rect
                x="-76"
                y="-34"
                width="152"
                height="68"
                rx="16"
                fill="rgba(244, 63, 94, 0.24)"
                stroke={R}
                strokeWidth="3"
              />
              <text
                x="0"
                y="9"
                textAnchor="middle"
                fontFamily={THEME.fonts.mono}
                fontSize="22"
                fontWeight="900"
                fill="#FFF"
              >
                {['API_KEY', 'BEARER', 'COOKIE'][i]}
              </text>
            </g>
          ))}

          {/* Beat 3: Silent `0 ERRORS` Stamp */}
          <g
            transform={`translate(0, 165) scale(${zeroLogPop})`}
            opacity={zeroLogPop}
          >
            <rect
              x="-165"
              y="-38"
              width="330"
              height="76"
              rx="20"
              fill="#1E1826"
              stroke={G}
              strokeWidth="3.5"
            />
            <text
              x="0"
              y="9"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="28"
              fontWeight="900"
              fill={G}
            >
              {isEs ? '0 ERRORES LOG' : '0 LOG ERRORS'}
            </text>
          </g>
        </g>
      </svg>
    );
  }

  // =========================================================================
  // 3. s04: C Source Code `scheme[4] == 's'` (`world-php-c-source`)
  // =========================================================================
  if (kind === 'world-php-c-source') {
    const cellsEnter = spring({
      frame: Math.max(0, frame - 10),
      fps,
      config: { damping: 13, stiffness: 175 },
    });
    const zoomIdx4 = spring({
      frame: Math.max(0, frame - 58),
      fps,
      config: { damping: 10, stiffness: 195 },
    });
    const falsePop = spring({
      frame: Math.max(0, frame - 125),
      fps,
      config: { damping: 11, stiffness: 190 },
    });

    const chars = ['h', 't', 't', 'p', 'S'];

    return (
      <div style={{ position: 'relative', width: 1920, height: 1080 }}>
        {/* Left Narrator Pointing Directly at C Memory Array */}
        <div
          style={{
            position: 'absolute',
            left: 135,
            top: 390,
            zIndex: 3,
          }}
        >
          <StickCharacter
            expression="curious"
            gesture="point-right"
            crop="bust"
            scale={1.22}
            accent="blue"
            audioAmplitude={audioAmplitude}
            isSpeaking={isSpeaking}
            speechText={narration}
            speechBubble={isEs ? '¡Posición [4]!' : 'Index [4]!'}
          />
        </div>

        <svg width="1920" height="1080" viewBox="0 0 1920 1080">
          {/* C Memory Byte Array `[0..4]` */}
          <g
            transform={`translate(610, 305) scale(${cellsEnter})`}
            opacity={cellsEnter}
          >
            {chars.map((ch, idx) => {
              const isTarget = idx === 4;
              const x = idx * 208;
              const lift = isTarget ? -18 * zoomIdx4 : 0;
              const scaleCell = isTarget ? 1 + 0.14 * zoomIdx4 : 1;
              return (
                <g
                  key={idx}
                  transform={`translate(${x + 84}, ${84 + lift}) scale(${scaleCell})`}
                >
                  {/* Array Index Tag */}
                  <text
                    x="0"
                    y="-108"
                    textAnchor="middle"
                    fontFamily={THEME.fonts.mono}
                    fontSize="26"
                    fontWeight="800"
                    fill={isTarget ? R : C}
                  >
                    [{idx}]
                  </text>

                  <rect
                    x="-82"
                    y="-84"
                    width="164"
                    height="168"
                    rx="26"
                    fill={isTarget ? 'rgba(244, 63, 94, 0.2)' : '#151D2C'}
                    stroke={isTarget ? R : 'rgba(56, 189, 248, 0.45)'}
                    strokeWidth={isTarget ? 5.5 : 3.5}
                  />
                  <text
                    x="0"
                    y="28"
                    textAnchor="middle"
                    fontFamily={THEME.fonts.mono}
                    fontSize="94"
                    fontWeight="900"
                    fill={isTarget ? R : INK}
                  >
                    &apos;{ch}&apos;
                  </text>
                  <text
                    x="0"
                    y="68"
                    textAnchor="middle"
                    fontFamily={THEME.fonts.mono}
                    fontSize="20"
                    fontWeight="800"
                    fill={isTarget ? RT : S}
                  >
                    {['0x68', '0x74', '0x74', '0x70', '0x53'][idx]}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Exact C Condition Spotlight Bar */}
          <g
            transform={`translate(1115, 610) scale(${zoomIdx4})`}
            opacity={zoomIdx4}
          >
            <rect
              x="-525"
              y="-58"
              width="1050"
              height="116"
              rx="28"
              fill="#111724"
              stroke={C}
              strokeWidth="4"
            />
            <text
              x="0"
              y="14"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="42"
              fontWeight="900"
              fill={INK}
            >
              namelen &gt; 4 &amp;&amp;{' '}
              <tspan fill={C}>scheme[4]</tspan> =={' '}
              <tspan fill={E}>&apos;s&apos;</tspan>
            </text>
          </g>

          {/* Beat 3: `0x53 != 0x73` -> `use_ssl = 0` */}
          <g
            transform={`translate(1115, 785) scale(${falsePop})`}
            opacity={falsePop}
          >
            <rect
              x="-340"
              y="-46"
              width="310"
              height="88"
              rx="22"
              fill="rgba(244, 63, 94, 0.2)"
              stroke={R}
              strokeWidth="4"
            />
            <text
              x="-185"
              y="10"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="32"
              fontWeight="900"
              fill={RT}
            >
              &apos;S&apos; != &apos;s&apos;
            </text>

            <FlowArrow
              from={[-10, -2]}
              to={[75, -2]}
              accent="rose"
              delayFrames={130}
              durationFrames={18}
              strokeWidth={5}
            />

            <rect
              x="95"
              y="-46"
              width="295"
              height="88"
              rx="22"
              fill="#26131C"
              stroke={R}
              strokeWidth="4"
            />
            <text
              x="242"
              y="10"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="34"
              fontWeight="900"
              fill={R}
            >
              use_ssl = 0
            </text>
          </g>
        </svg>
      </div>
    );
  }

  // =========================================================================
  // 4. s05: Twin Bug `https [4]` & `ftps [3]` (`world-php-ftps-twin`)
  // =========================================================================
  if (kind === 'world-php-ftps-twin') {
    const topEnter = spring({
      frame: Math.max(0, frame - 8),
      fps,
      config: { damping: 13, stiffness: 175 },
    });
    const botEnter = spring({
      frame: Math.max(0, frame - 46),
      fps,
      config: { damping: 12, stiffness: 180 },
    });
    const badgePop = spring({
      frame: Math.max(0, frame - 108),
      fps,
      config: { damping: 11, stiffness: 190 },
    });

    const httpChars = ['h', 't', 't', 'p', 'S'];
    const ftpChars = ['f', 't', 'p', 'S'];

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        {/* Top Row: httpS -> index [4] */}
        <g
          transform={`translate(240, 290) scale(${topEnter})`}
          opacity={topEnter}
        >
          {httpChars.map((ch, idx) => {
            const isS = idx === 4;
            return (
              <g key={idx} transform={`translate(${idx * 156}, 0)`}>
                <text
                  x="64"
                  y="-18"
                  textAnchor="middle"
                  fontFamily={THEME.fonts.mono}
                  fontSize="22"
                  fontWeight="800"
                  fill={isS ? R : S}
                >
                  [{idx}]
                </text>
                <rect
                  x="0"
                  y="0"
                  width="128"
                  height="128"
                  rx="22"
                  fill={isS ? 'rgba(244, 63, 94, 0.22)' : '#151D2C'}
                  stroke={isS ? R : 'rgba(148,163,184,0.35)'}
                  strokeWidth={isS ? 5 : 3}
                />
                <text
                  x="64"
                  y="84"
                  textAnchor="middle"
                  fontFamily={THEME.fonts.mono}
                  fontSize="68"
                  fontWeight="900"
                  fill={isS ? R : INK}
                >
                  {ch}
                </text>
              </g>
            );
          })}

          {/* Check Callout */}
          <g transform="translate(880, 64)">
            <rect
              x="0"
              y="-48"
              width="540"
              height="96"
              rx="24"
              fill="#131B2B"
              stroke={R}
              strokeWidth="3.5"
            />
            <text
              x="270"
              y="12"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="34"
              fontWeight="900"
              fill={INK}
            >
              scheme[<tspan fill={R}>4</tspan>] == &apos;s&apos; →{' '}
              <tspan fill={R}>OFF</tspan>
            </text>
          </g>
        </g>

        {/* Diagonal `-1 INDEX` Shift Connector from `[4]` (x = 240 + 4*156 + 64 = 928) to `[3]` (x = 240 + 3*156 + 64 = 772) */}
        <g opacity={botEnter}>
          <path
            d="M 928 435 C 928 495, 772 485, 772 545"
            fill="none"
            stroke={G}
            strokeWidth="5"
            strokeDasharray="10 8"
          />
          <rect
            x="785"
            y="468"
            width="165"
            height="44"
            rx="22"
            fill="#1F1B14"
            stroke={G}
            strokeWidth="3"
          />
          <text
            x="867"
            y="497"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="20"
            fontWeight="900"
            fill={G}
          >
            -1 CHAR
          </text>
        </g>

        {/* Bottom Row: ftpS -> index [3] */}
        <g
          transform={`translate(240, 585) scale(${botEnter})`}
          opacity={botEnter}
        >
          {ftpChars.map((ch, idx) => {
            const isS = idx === 3;
            return (
              <g key={idx} transform={`translate(${idx * 156}, 0)`}>
                <text
                  x="64"
                  y="-18"
                  textAnchor="middle"
                  fontFamily={THEME.fonts.mono}
                  fontSize="22"
                  fontWeight="800"
                  fill={isS ? G : S}
                >
                  [{idx}]
                </text>
                <rect
                  x="0"
                  y="0"
                  width="128"
                  height="128"
                  rx="22"
                  fill={isS ? 'rgba(251, 191, 36, 0.22)' : '#151D2C'}
                  stroke={isS ? G : 'rgba(148,163,184,0.35)'}
                  strokeWidth={isS ? 5 : 3}
                />
                <text
                  x="64"
                  y="84"
                  textAnchor="middle"
                  fontFamily={THEME.fonts.mono}
                  fontSize="68"
                  fontWeight="900"
                  fill={isS ? G : INK}
                >
                  {ch}
                </text>
              </g>
            );
          })}

          {/* FTPS Check Callout */}
          <g transform="translate(880, 64)">
            <rect
              x="0"
              y="-48"
              width="540"
              height="96"
              rx="24"
              fill="#1D1A14"
              stroke={G}
              strokeWidth="4"
            />
            <text
              x="270"
              y="12"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="34"
              fontWeight="900"
              fill={INK}
            >
              scheme[<tspan fill={G}>3</tspan>] == &apos;s&apos; →{' '}
              <tspan fill={R}>OFF</tspan>
            </text>
          </g>
        </g>

        {/* Beat 3: Twin Bug Summary Pill */}
        <g
          transform={`translate(960, 815) scale(${badgePop})`}
          opacity={badgePop}
        >
          <rect
            x="-210"
            y="-36"
            width="420"
            height="72"
            rx="36"
            fill="rgba(244, 63, 94, 0.18)"
            stroke={R}
            strokeWidth="3.5"
          />
          <text
            x="0"
            y="8"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="26"
            fontWeight="900"
            fill={RT}
            letterSpacing="0.06em"
          >
            {isEs ? 'HTTPS + FTPS EXPUESTOS' : 'HTTPS + FTPS EXPOSED'}
          </text>
        </g>
      </svg>
    );
  }

  // =========================================================================
  // 5. s06: 20-Year Span PHP 4.3 -> 8.5 + CVSS 8.2 (`world-php-20yr-timeline`)
  // =========================================================================
  if (kind === 'world-php-20yr-timeline') {
    const lineDraw = interpolate(frame, [10, 125], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    const gaugePop = spring({
      frame: Math.max(0, frame - 98),
      fps,
      config: { damping: 12, stiffness: 180 },
    });
    const gaugeFill = interpolate(frame, [104, 175], [0, 0.82], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });

    const milestones = [
      { x: 220, ver: 'PHP 4.3', sub: '2002', color: R },
      { x: 475, ver: 'PHP 5.x', sub: isEs ? 'SIN PARCHE' : 'UNPATCHED', color: G },
      { x: 730, ver: 'GIT BLAME', sub: isEs ? 'HACE 9 AÑOS' : '9Y AGO', color: C },
      { x: 985, ver: 'PHP 7.x', sub: isEs ? 'ACTIVO' : 'DORMANT', color: S },
      { x: 1240, ver: 'PHP 8.5', sub: isEs ? '20+ AÑOS' : '20+ YRS', color: R },
    ];

    const circumference = 2 * Math.PI * 138;

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        {/* Horizontal Timeline Spine */}
        <line
          x1="220"
          y1="520"
          x2="1240"
          y2="520"
          stroke="rgba(148, 163, 184, 0.22)"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <line
          x1="220"
          y1="520"
          x2={220 + 1020 * lineDraw}
          y2="520"
          stroke={R}
          strokeWidth="8"
          strokeLinecap="round"
        />

        {milestones.map((m, i) => {
          const pop = spring({
            frame: Math.max(0, frame - (12 + i * 22)),
            fps,
            config: { damping: 12, stiffness: 185 },
          });
          const up = i % 2 === 0;
          return (
            <g key={m.ver} transform={`translate(${m.x}, 520) scale(${pop})`} opacity={pop}>
              <line
                x1="0"
                y1="0"
                x2="0"
                y2={up ? -125 : 125}
                stroke={m.color}
                strokeWidth="3.5"
                strokeDasharray="7 7"
              />
              <circle cx="0" cy="0" r="22" fill="#131926" stroke={m.color} strokeWidth="5" />
              <circle cx="0" cy="0" r="8" fill={m.color} />

              <g transform={`translate(0, ${up ? -175 : 175})`}>
                <rect
                  x="-98"
                  y="-42"
                  width="196"
                  height="84"
                  rx="20"
                  fill="#151D2C"
                  stroke={m.color}
                  strokeWidth="3.5"
                />
                <text
                  x="0"
                  y="-4"
                  textAnchor="middle"
                  fontFamily={THEME.fonts.mono}
                  fontSize="26"
                  fontWeight="900"
                  fill={INK}
                >
                  {m.ver}
                </text>
                <text
                  x="0"
                  y="26"
                  textAnchor="middle"
                  fontFamily={THEME.fonts.mono}
                  fontSize="17"
                  fontWeight="800"
                  fill={m.color}
                >
                  {m.sub}
                </text>
              </g>
            </g>
          );
        })}

        {/* Right Focal Gauge: CVSS 8.2 / 10 HIGH */}
        <g
          transform={`translate(1595, 505) scale(${gaugePop})`}
          opacity={gaugePop}
        >
          <circle
            cx="0"
            cy="0"
            r="175"
            fill="rgba(244, 63, 94, 0.1)"
          />
          <circle
            cx="0"
            cy="0"
            r="138"
            fill="#121824"
            stroke="rgba(148, 163, 184, 0.2)"
            strokeWidth="22"
          />
          <circle
            cx="0"
            cy="0"
            r="138"
            fill="none"
            stroke={R}
            strokeWidth="22"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - gaugeFill)}
            transform="rotate(-90)"
          />
          <text
            x="0"
            y="12"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="84"
            fontWeight="900"
            fill={R}
          >
            8.2
          </text>
          <text
            x="0"
            y="54"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="22"
            fontWeight="900"
            fill={RT}
            letterSpacing="0.08em"
          >
            CVSS / 10
          </text>
          <text
            x="0"
            y="212"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="24"
            fontWeight="900"
            fill={G}
            letterSpacing="0.08em"
          >
            {isEs ? 'SEVERIDAD ALTA' : 'HIGH SEVERITY'}
          </text>
        </g>
      </svg>
    );
  }

  // =========================================================================
  // 6. s07: Social Myth vs RFC 3986 Normalization (`world-php-rfc-debunk`)
  // =========================================================================
  if (kind === 'world-php-rfc-debunk') {
    const mythPop = spring({
      frame: Math.max(0, frame - 8),
      fps,
      config: { damping: 13, stiffness: 175 },
    });
    const slashDraw = interpolate(frame, [48, 76], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    const rfcPop = spring({
      frame: Math.max(0, frame - 68),
      fps,
      config: { damping: 12, stiffness: 185 },
    });

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        {/* LEFT: "IT'S A FEATURE?" Myth Bubble Debunked */}
        <g
          transform={`translate(500, 495) scale(${mythPop})`}
          opacity={mythPop}
        >
          <rect
            x="-295"
            y="-155"
            width="590"
            height="310"
            rx="38"
            fill="#171E2E"
            stroke={S}
            strokeWidth="4"
          />
          <text
            x="0"
            y="-42"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="24"
            fontWeight="800"
            fill={S}
          >
            X / TWITTER
          </text>
          <text
            x="0"
            y="32"
            textAnchor="middle"
            fontFamily={THEME.fonts.sans}
            fontSize="60"
            fontWeight="900"
            fill={INK}
          >
            {isEs ? '«¿ES FEATURE?»' : '“A FEATURE?”'}
          </text>
          <text
            x="0"
            y="95"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="24"
            fontWeight="800"
            fill={R}
          >
            {isEs ? 'MITO FALSO' : 'FALSE EXCUSE'}
          </text>

          {/* Animated Coral Strike-Through & Rejected Stamp (keeps text 100% legible) */}
          {slashDraw > 0.01 ? (
            <g>
              <line
                x1="-235"
                y1="14"
                x2={-235 + 470 * slashDraw}
                y2="14"
                stroke={R}
                strokeWidth="10"
                strokeLinecap="round"
                opacity="0.82"
              />
              <g
                transform={`translate(185, -118) rotate(10) scale(${slashDraw})`}
              >
                <rect
                  x="-86"
                  y="-24"
                  width="172"
                  height="48"
                  rx="12"
                  fill="#28111A"
                  stroke={R}
                  strokeWidth="3.5"
                />
                <text
                  x="0"
                  y="7"
                  textAnchor="middle"
                  fontFamily={THEME.fonts.mono}
                  fontSize="20"
                  fontWeight="900"
                  fill={R}
                >
                  {isEs ? 'FALSO' : 'MYTH'}
                </text>
              </g>
            </g>
          ) : null}
        </g>

        {/* RIGHT: Official RFC 3986 URI Case Normalization */}
        <g
          transform={`translate(1365, 495) scale(${rfcPop})`}
          opacity={rfcPop}
        >
          <circle cx="0" cy="0" r="310" fill="rgba(118, 185, 0, 0.1)" />
          <rect
            x="-365"
            y="-225"
            width="730"
            height="450"
            rx="40"
            fill="#111C1B"
            stroke={E}
            strokeWidth="5"
          />

          {/* Top RFC Badge */}
          <rect
            x="-145"
            y="-262"
            width="290"
            height="68"
            rx="34"
            fill={E}
          />
          <text
            x="0"
            y="-218"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="30"
            fontWeight="900"
            fill="#0B0F14"
          >
            RFC 3986
          </text>

          {/* Equivalence Row 1 */}
          <g transform="translate(0, -68)">
            <text
              x="-190"
              y="14"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="44"
              fontWeight="900"
              fill={C}
            >
              HTTP://
            </text>
            <text
              x="0"
              y="18"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="54"
              fontWeight="900"
              fill={E}
            >
              ≡
            </text>
            <text
              x="190"
              y="14"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="44"
              fontWeight="900"
              fill={INK}
            >
              http://
            </text>
          </g>

          {/* Equivalence Row 2 */}
          <g transform="translate(0, 52)">
            <text
              x="-190"
              y="14"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="44"
              fontWeight="900"
              fill={G}
            >
              httpS://
            </text>
            <text
              x="0"
              y="18"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="54"
              fontWeight="900"
              fill={E}
            >
              ≡
            </text>
            <text
              x="190"
              y="14"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="44"
              fontWeight="900"
              fill={ET}
            >
              https://
            </text>
          </g>

          <text
            x="0"
            y="168"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="26"
            fontWeight="900"
            fill={ET}
            letterSpacing="0.08em"
          >
            {isEs ? 'INSENSIBLE A MAYÚSCULAS' : 'CASE INSENSITIVE'}
          </text>
        </g>
      </svg>
    );
  }

  // =========================================================================
  // 7. s08: Attacker Webhook Injection Downgrade (`world-php-attacker-downgrade`)
  // =========================================================================
  if (kind === 'world-php-attacker-downgrade') {
    const n1 = spring({
      frame: Math.max(0, frame - 6),
      fps,
      config: { damping: 12, stiffness: 180 },
    });
    const n2 = spring({
      frame: Math.max(0, frame - 48),
      fps,
      config: { damping: 12, stiffness: 180 },
    });
    const n3 = spring({
      frame: Math.max(0, frame - 98),
      fps,
      config: { damping: 11, stiffness: 190 },
    });

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        {/* Stage 1: Attacker Injects Mixed-Case URL */}
        <g transform={`translate(355, 505) scale(${n1})`} opacity={n1}>
          <circle cx="0" cy="0" r="165" fill="rgba(244, 63, 94, 0.14)" />
          <rect
            x="-185"
            y="-125"
            width="370"
            height="250"
            rx="32"
            fill="#22131B"
            stroke={R}
            strokeWidth="4.5"
          />
          <text
            x="0"
            y="-48"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="24"
            fontWeight="900"
            fill={RT}
          >
            {isEs ? 'ATACANTE' : 'ATTACKER'}
          </text>
          <text
            x="0"
            y="24"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="44"
            fontWeight="900"
            fill="#FFF"
          >
            http<tspan fill={R}>S</tspan>://
          </text>
          <text
            x="0"
            y="78"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="20"
            fontWeight="800"
            fill={G}
          >
            WEBHOOK / SSRF
          </text>
        </g>

        <FlowArrow
          from={[560, 505]}
          to={[745, 505]}
          accent="amber"
          delayFrames={32}
          durationFrames={20}
          strokeWidth={5}
        />

        {/* Stage 2: URL Validator Gate Passes (`strtolower` check!) */}
        <g transform={`translate(960, 505) scale(${n2})`} opacity={n2}>
          <rect
            x="-190"
            y="-145"
            width="380"
            height="290"
            rx="34"
            fill="#13211D"
            stroke={E}
            strokeWidth="4.5"
          />
          <circle cx="0" cy="-42" r="42" fill="rgba(118, 185, 0, 0.22)" stroke={E} strokeWidth="4" />
          <polyline
            points="-18,-42 -4,-26 22,-56"
            fill="none"
            stroke={E}
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x="0"
            y="45"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="30"
            fontWeight="900"
            fill={ET}
          >
            {isEs ? 'FILTRO OK' : 'FILTER OK'}
          </text>
          <text
            x="0"
            y="92"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="20"
            fontWeight="800"
            fill={S}
          >
            URL VALID
          </text>
        </g>

        <FlowArrow
          from={[1175, 505]}
          to={[1360, 505]}
          accent="rose"
          delayFrames={80}
          durationFrames={20}
          strokeWidth={5}
        />

        {/* Stage 3: PHP Stream Strips TLS -> Plaintext Leak */}
        <g transform={`translate(1565, 505) scale(${n3})`} opacity={n3}>
          <circle cx="0" cy="0" r="180" fill="rgba(244, 63, 94, 0.18)" />
          <rect
            x="-185"
            y="-125"
            width="370"
            height="250"
            rx="32"
            fill="#26121A"
            stroke={R}
            strokeWidth="5"
          />
          <text
            x="0"
            y="-38"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="24"
            fontWeight="900"
            fill={G}
          >
            PHP STREAM
          </text>
          <text
            x="0"
            y="26"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="42"
            fontWeight="900"
            fill={R}
          >
            {isEs ? 'SIN TLS' : 'NO TLS'}
          </text>
          <text
            x="0"
            y="78"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="22"
            fontWeight="900"
            fill="#FFF"
          >
            {isEs ? 'TEXTO PLANO' : 'PLAIN TEXT'}
          </text>
        </g>
      </svg>
    );
  }

  // =========================================================================
  // 8. s12: AI Security Spotlight vs Ignored Human Report (`world-php-ai-vs-human`)
  // =========================================================================
  if (kind === 'world-php-ai-vs-human') {
    const aiPop = spring({
      frame: Math.max(0, frame - 8),
      fps,
      config: { damping: 12, stiffness: 180 },
    });
    const humanPop = spring({
      frame: Math.max(0, frame - 48),
      fps,
      config: { damping: 12, stiffness: 180 },
    });
    const bridgePop = spring({
      frame: Math.max(0, frame - 102),
      fps,
      config: { damping: 11, stiffness: 190 },
    });

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        {/* Spotlight Cone on Left AI Node */}
        <polygon
          points="510,120 230,730 790,730"
          fill="rgba(56, 189, 248, 0.09)"
          opacity={aiPop}
        />

        {/* LEFT: Viral AI Audit Scanner */}
        <g transform={`translate(510, 510) scale(${aiPop})`} opacity={aiPop}>
          <circle cx="0" cy="0" r="195" fill="rgba(56, 189, 248, 0.14)" />
          <rect
            x="-210"
            y="-165"
            width="420"
            height="330"
            rx="38"
            fill="#111E2E"
            stroke={C}
            strokeWidth="5"
          />
          <circle cx="0" cy="-35" r="58" fill="#0B1522" stroke={C} strokeWidth="4.5" />
          <circle cx="0" cy="-35" r="22" fill={C} />
          <text
            x="0"
            y="68"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="40"
            fontWeight="900"
            fill={INK}
          >
            {isEs ? 'AUDITORÍA IA' : 'AI AUDIT'}
          </text>
          <text
            x="0"
            y="114"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="22"
            fontWeight="800"
            fill={CT}
          >
            {isEs ? 'FOCO VIRAL' : 'VIRAL HYPE'}
          </text>
        </g>

        {/* RIGHT: Earlier Ignored Human Report */}
        <g
          transform={`translate(1410, 510) scale(${humanPop})`}
          opacity={humanPop}
        >
          <rect
            x="-210"
            y="-165"
            width="420"
            height="330"
            rx="38"
            fill="#1B1922"
            stroke={G}
            strokeWidth="4"
          />
          {/* Stylized Document Icon */}
          <rect
            x="-42"
            y="-102"
            width="84"
            height="106"
            rx="12"
            fill="#12131A"
            stroke={G}
            strokeWidth="4"
          />
          <line x1="-22" y1="-68" x2="22" y2="-68" stroke={G} strokeWidth="4" strokeLinecap="round" />
          <line x1="-22" y1="-46" x2="22" y2="-46" stroke={S} strokeWidth="4" strokeLinecap="round" />
          <line x1="-22" y1="-24" x2="8" y2="-24" stroke={S} strokeWidth="4" strokeLinecap="round" />

          <text
            x="0"
            y="68"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="36"
            fontWeight="900"
            fill={INK}
          >
            {isEs ? 'REPORTE PREVIO' : 'PRIOR REPORT'}
          </text>
          <text
            x="0"
            y="114"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="22"
            fontWeight="900"
            fill={G}
          >
            {isEs ? 'CASI IGNORADO' : 'UNNOTICED'}
          </text>
        </g>

        {/* CENTER: Mystery Origin Bridge (`?`) */}
        <g transform={`translate(960, 510) scale(${bridgePop})`} opacity={bridgePop}>
          <path
            d="M 225 -40 Q 0 -175 -225 -40"
            fill="none"
            stroke={G}
            strokeWidth="5"
            strokeDasharray="12 10"
          />
          <circle cx="0" cy="-96" r="52" fill="#1F1A12" stroke={G} strokeWidth="4.5" />
          <text
            x="0"
            y="-76"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="56"
            fontWeight="900"
            fill={G}
          >
            ?
          </text>
          <rect
            x="-135"
            y="12"
            width="270"
            height="62"
            rx="31"
            fill="#161D2B"
            stroke={C}
            strokeWidth="3"
          />
          <text
            x="0"
            y="51"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="22"
            fontWeight="900"
            fill={INK}
          >
            {isEs ? '¿CÓDIGO O ARTÍCULO?' : 'CODE OR POST?'}
          </text>
        </g>
      </svg>
    );
  }

  // =========================================================================
  // 9. s14: Final Takeaway — 1 Byte Balance Scale (`world-php-final-lesson`)
  // =========================================================================
  const scaleEnter = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 12, stiffness: 180 },
  });
  const tiltDeg = Math.sin((frame / fps) * 2.1) * 5.5;
  const bitPop = spring({
    frame: Math.max(0, frame - 92),
    fps,
    config: { damping: 11, stiffness: 190 },
  });

  return (
    <div style={{ position: 'relative', width: 1920, height: 1080 }}>
      {/* Left Closeup Narrator */}
      <div
        style={{
          position: 'absolute',
          left: 145,
          top: 410,
          zIndex: 3,
        }}
      >
        <StickCharacter
          expression="excited"
          gesture="explain"
          crop="closeup"
          scale={1.25}
          accent="emerald"
          audioAmplitude={audioAmplitude}
          isSpeaking={isSpeaking}
          speechText={narration}
          speechBubble={isEs ? '¡1 mayúscula!' : '1 capital S!'}
        />
      </div>

      <svg width="1920" height="1080" viewBox="0 0 1920 1080">
        {/* Monumental Precision Scale at x = 1170 */}
        <g
          transform={`translate(1170, 560) scale(${scaleEnter})`}
          opacity={scaleEnter}
        >
          {/* Base & Pillar */}
          <rect
            x="-170"
            y="185"
            width="340"
            height="34"
            rx="17"
            fill="#1D2638"
            stroke={S}
            strokeWidth="3.5"
          />
          <rect
            x="-18"
            y="-150"
            width="36"
            height="335"
            rx="12"
            fill="#1D2638"
            stroke={C}
            strokeWidth="3.5"
          />

          {/* Tilting Balance Beam */}
          <g transform={`translate(0, -145) rotate(${tiltDeg.toFixed(2)})`}>
            <line
              x1="-360"
              y1="0"
              x2="360"
              y2="0"
              stroke={INK}
              strokeWidth="10"
              strokeLinecap="round"
            />
            <circle cx="0" cy="0" r="24" fill={C} stroke={INK} strokeWidth="4" />

            {/* Left Pan: `'s'` (0x73 -> TLS ON) */}
            <g transform={`translate(-340, 0) rotate(${(-tiltDeg).toFixed(2)})`}>
              <line x1="0" y1="0" x2="0" y2="95" stroke={E} strokeWidth="4" />
              <rect
                x="-135"
                y="95"
                width="270"
                height="168"
                rx="28"
                fill="#11211B"
                stroke={E}
                strokeWidth="5"
              />
              <text
                x="0"
                y="175"
                textAnchor="middle"
                fontFamily={THEME.fonts.mono}
                fontSize="68"
                fontWeight="900"
                fill={E}
              >
                &apos;s&apos;
              </text>
              <text
                x="0"
                y="228"
                textAnchor="middle"
                fontFamily={THEME.fonts.mono}
                fontSize="24"
                fontWeight="900"
                fill={ET}
              >
                0x73 · TLS ON
              </text>
            </g>

            {/* Right Pan: `'S'` (0x53 -> PLAIN TEXT) */}
            <g transform={`translate(340, 0) rotate(${(-tiltDeg).toFixed(2)})`}>
              <line x1="0" y1="0" x2="0" y2="95" stroke={R} strokeWidth="4" />
              <rect
                x="-135"
                y="95"
                width="270"
                height="168"
                rx="28"
                fill="#24131B"
                stroke={R}
                strokeWidth="5"
              />
              <text
                x="0"
                y="175"
                textAnchor="middle"
                fontFamily={THEME.fonts.mono}
                fontSize="68"
                fontWeight="900"
                fill={R}
              >
                &apos;S&apos;
              </text>
              <text
                x="0"
                y="228"
                textAnchor="middle"
                fontFamily={THEME.fonts.mono}
                fontSize="24"
                fontWeight="900"
                fill={RT}
              >
                {isEs ? '0x53 · PLANO' : '0x53 · RAW'}
              </text>
            </g>
          </g>

          {/* Beat 3: `1 BIT · 20 YEARS` Badge */}
          <g
            transform={`translate(0, -255) scale(${bitPop})`}
            opacity={bitPop}
          >
            <rect
              x="-185"
              y="-38"
              width="370"
              height="76"
              rx="38"
              fill="#151E2E"
              stroke={G}
              strokeWidth="4"
            />
            <text
              x="0"
              y="10"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="28"
              fontWeight="900"
              fill={G}
              letterSpacing="0.06em"
            >
              {isEs ? '1 LETRA · 20 AÑOS' : '1 LETTER · 20 YEARS'}
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
};
