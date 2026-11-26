import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../../styles/theme';
import type { ContinuousWorldSpec, Language } from '../../types/storyboard';
import { ContinuousWorldStage } from './ContinuousWorldStage';
import { PathRunner } from './PathRunner';
import { ProceduralActor } from './ProceduralActor';
import { evaluateWorldCameraTrack, type WorldCameraSegment } from './WorldCamera';

export interface ContinuousWorldSceneProps {
  spec?: ContinuousWorldSpec;
  durationInFrames: number;
  language: Language;
  isVertical?: boolean;
  /** Optional contiguous multi-scene frame offset when sharing `worldId` without explicit `worldProgressRange` */
  contiguousFrameOffset?: number;
  /** Optional contiguous multi-scene total frames when sharing `worldId` */
  contiguousTotalFrames?: number;
}

const CANONICAL_TOTAL_FRAMES = 240; // 8.0s canonical timeline (scales across multi-scene worldProgressRange)

const E = THEME.accents.emerald.main; // #76B900
const C = THEME.accents.blue.main; // #38BDF8
const G = THEME.accents.amber.main; // #FBBF24
const R = THEME.accents.rose.main; // #F43F5E
const INK = THEME.ink;

// ============================================================================
// WORLD 1: AI Data Factory (`cutaway-pipeline-building`)
// ============================================================================
const PIPE_1_D =
  'M 960 1245 C 1220 1245, 1190 735, 1455 735 C 1690 735, 1655 1110, 1845 1110';
const PIPE_2_TOP_D = 'M 2115 1045 C 2360 910, 2580 910, 2865 1185';
const PIPE_2_MID_D = 'M 2115 1110 C 2380 1110, 2590 1185, 2865 1185';
const PIPE_2_BOT_D = 'M 2115 1175 C 2360 1295, 2580 1295, 2865 1185';

const FACTORY_CAMERA_SEGMENTS: WorldCameraSegment[] = [
  {
    mode: 'zone',
    startFrame: 0,
    endFrame: 26,
    from: { x: 1180, y: 1080, zoom: 0.66 },
    to: { x: 830, y: 1180, zoom: 1.14 },
  },
  {
    mode: 'zone',
    startFrame: 26,
    endFrame: 46,
    from: { x: 830, y: 1180, zoom: 1.14 },
    to: { x: 950, y: 1215, zoom: 1.22 },
  },
  {
    mode: 'followPath',
    startFrame: 46,
    endFrame: 116,
    pathD: PIPE_1_D,
    progressRange: [0, 1],
    zoomFrom: 1.24,
    zoomTo: 1.16,
    lookAheadPx: 58,
    enterFrom: { x: 950, y: 1215, zoom: 1.22 },
    exitTo: { x: 1965, y: 1110, zoom: 1.08 },
  },
  {
    mode: 'zone',
    startFrame: 116,
    endFrame: 158,
    from: { x: 1965, y: 1110, zoom: 1.08 },
    to: { x: 2040, y: 1110, zoom: 1.02 },
  },
  {
    mode: 'followPath',
    startFrame: 158,
    endFrame: 192,
    pathD: PIPE_2_MID_D,
    progressRange: [0, 1],
    zoomFrom: 1.02,
    zoomTo: 1.12,
    lookAheadPx: 45,
    enterFrom: { x: 2040, y: 1110, zoom: 1.02 },
    exitTo: { x: 2955, y: 1215, zoom: 1.08 },
  },
  {
    mode: 'zone',
    startFrame: 192,
    endFrame: 204,
    from: { x: 2955, y: 1215, zoom: 1.08 },
    to: { x: 2955, y: 1200, zoom: 1.05 },
  },
  {
    mode: 'zone',
    startFrame: 204,
    endFrame: 236,
    from: { x: 2955, y: 1200, zoom: 1.05 },
    to: { x: 1920, y: 1065, zoom: 0.48 },
  },
];

// ============================================================================
// WORLD 2: PHP Hidden Wrappers -> C `scheme[4] == 's'` Gate -> Sniffer Pipe
// (`php-stream-sniffer-pipeline`, spans wFrame 0..82 | 82..163 | 163..240)
// ============================================================================
const PHP_INTAKE_PIPE_D =
  'M 1015 1250 C 1265 1250, 1235 765, 1485 765 C 1705 765, 1665 1110, 1845 1110';
const PHP_TLS_BLOCKED_D = 'M 2090 980 C 2280 830, 2520 820, 2720 820';
const PHP_RAW_TOP_D = 'M 2115 1155 C 2375 1155, 2595 1140, 2865 1185';
const PHP_RAW_MID_D = 'M 2115 1195 C 2380 1260, 2595 1245, 2865 1185';
const PHP_RAW_BOT_D = 'M 2115 1235 C 2375 1355, 2595 1335, 2865 1185';

const PHP_PIPELINE_CAMERA_SEGMENTS: WorldCameraSegment[] = [
  // Scene 09 (wFrame 0..82): Room 1 — 3 PHP Wrappers converging into shared stream intake
  {
    mode: 'zone',
    startFrame: 0,
    endFrame: 24,
    from: { x: 1120, y: 1060, zoom: 0.68 },
    to: { x: 805, y: 1045, zoom: 1.02 },
  },
  {
    mode: 'zone',
    startFrame: 24,
    endFrame: 58,
    from: { x: 805, y: 1045, zoom: 1.02 },
    to: { x: 855, y: 1145, zoom: 1.08 },
  },
  {
    mode: 'zone',
    startFrame: 58,
    endFrame: 82,
    from: { x: 855, y: 1145, zoom: 1.08 },
    to: { x: 1005, y: 1230, zoom: 1.18 },
  },
  // Scene 10 (wFrame 82..163): Track `httpS://` packet along curved pipe -> Room 2 C Gate (`scheme[4] == 's'`)
  {
    mode: 'followPath',
    startFrame: 82,
    endFrame: 126,
    pathD: PHP_INTAKE_PIPE_D,
    progressRange: [0, 1],
    zoomFrom: 1.2,
    zoomTo: 1.12,
    lookAheadPx: 54,
    enterFrom: { x: 1005, y: 1230, zoom: 1.18 },
    exitTo: { x: 1975, y: 1100, zoom: 1.04 },
  },
  {
    mode: 'zone',
    startFrame: 126,
    endFrame: 163,
    from: { x: 1975, y: 1100, zoom: 1.04 },
    to: { x: 2045, y: 1130, zoom: 1.02 },
  },
  // Scene 11 (wFrame 163..240): Track unencrypted cleartext stream -> Room 3 Sniffer -> Wide building reveal
  {
    mode: 'followPath',
    startFrame: 163,
    endFrame: 198,
    pathD: PHP_RAW_MID_D,
    progressRange: [0, 1],
    zoomFrom: 1.02,
    zoomTo: 0.98,
    lookAheadPx: 46,
    enterFrom: { x: 2045, y: 1130, zoom: 1.02 },
    exitTo: { x: 3025, y: 1085, zoom: 0.96 },
  },
  {
    mode: 'zone',
    startFrame: 198,
    endFrame: 212,
    from: { x: 3025, y: 1085, zoom: 0.96 },
    to: { x: 3035, y: 1080, zoom: 0.95 },
  },
  {
    mode: 'zone',
    startFrame: 212,
    endFrame: 238,
    from: { x: 3035, y: 1080, zoom: 0.95 },
    to: { x: 1920, y: 1065, zoom: 0.48 },
  },
];

interface InternalWorldProps {
  wFrame: number;
  prevWFrame: number;
  isEs: boolean;
  isVertical: boolean;
}

const PhpStreamSnifferCutaway: React.FC<InternalWorldProps> = ({
  wFrame,
  prevWFrame,
  isEs,
  isVertical,
}) => {
  const { fps } = useVideoConfig();
  const camera = evaluateWorldCameraTrack(wFrame, PHP_PIPELINE_CAMERA_SEGMENTS);

  // Wrapper drops in Room 1 (wFrame 12..78)
  const drop1 = interpolate(wFrame, [16, 44], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });
  const drop2 = interpolate(wFrame, [32, 60], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });
  const dropMain = interpolate(wFrame, [52, 82], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });

  // Pipe 1 transit (wFrame 82..126)
  const mapIntakePipe = (f: number) => {
    if (f < 82) return -0.05;
    if (f > 126) return 1.05;
    return Easing.inOut(Easing.cubic)((f - 82) / (126 - 82));
  };
  const intakeProg = mapIntakePipe(wFrame);
  const intakePrev = mapIntakePipe(prevWFrame);

  // Room 2 C-Gate rejection shockwave & 3 exposed packet split (wFrame 126..163)
  const gateRejectSpring = spring({
    frame: Math.max(0, wFrame - 126),
    fps,
    config: { damping: 9, stiffness: 195 },
  });
  const gateDivert = interpolate(wFrame, [149, 163], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const showGateOrbs = wFrame >= 126 && wFrame <= 164;
  const rejectWaveR = interpolate(wFrame, [126, 152], [28, 205], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const rejectWaveOp =
    wFrame >= 126 && wFrame <= 152 ? interpolate(wFrame, [126, 152], [0.9, 0]) : 0;

  // Pipe 2 cleartext transit (wFrame 163..198)
  const mapRawPipe = (f: number) => {
    if (f < 163) return -0.05;
    if (f > 198) return 1.05;
    return Easing.inOut(Easing.cubic)((f - 163) / (198 - 163));
  };
  const rawProg = mapRawPipe(wFrame);
  const rawPrev = mapRawPipe(prevWFrame);

  // Room 3 Sniffer intercept pop (wFrame >= 198)
  const sniffPop = spring({
    frame: Math.max(0, wFrame - 198),
    fps,
    config: { damping: 10, stiffness: 200 },
  });
  const liftSniff = interpolate(wFrame, [206, 218], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const interceptedX = interpolate(liftSniff, [0, 1], [2940, 3030]);
  const interceptedY = interpolate(liftSniff, [0, 1], [1225, 1130]);

  const backgroundLayer = (
    <svg width="3840" height="2160" viewBox="0 0 3840 2160">
      <defs>
        <pattern
          id="php-cw-grid"
          width="120"
          height="120"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 120 0 L 0 0 0 120"
            fill="none"
            stroke="rgba(244, 63, 94, 0.06)"
            strokeWidth="1.5"
          />
        </pattern>
      </defs>
      <rect width="3840" height="2160" fill="url(#php-cw-grid)" />
      {[280, 620, 1120, 1580, 2260, 2800, 3290].map((bx, i) => {
        const bh = 360 + (i % 3) * 145;
        return (
          <rect
            key={bx}
            x={bx}
            y={1560 - bh}
            width={185}
            height={bh}
            rx={12}
            fill="rgba(22, 27, 38, 0.55)"
            stroke="rgba(148, 163, 184, 0.08)"
            strokeWidth={2}
          />
        );
      })}
      <line
        x1="200"
        y1="1540"
        x2="3640"
        y2="1540"
        stroke="rgba(148, 163, 184, 0.2)"
        strokeWidth="3"
      />
    </svg>
  );

  const foregroundLayer = (
    <svg width="3840" height="2160" viewBox="0 0 3840 2160">
      <circle cx="810" cy="585" r="12" fill={C} opacity="0.45" />
      <circle cx="1980" cy="580" r="13" fill={G} opacity="0.45" />
      <circle cx="3045" cy="585" r="13" fill={R} opacity="0.52" />
    </svg>
  );

  const wrappers = [
    { x: 540, label: 'file_get_contents', color: C },
    { x: 795, label: 'exif_read_data', color: G },
    { x: 1050, label: 'simplexml_load_file', color: E },
  ];

  return (
    <ContinuousWorldStage
      worldWidth={3840}
      worldHeight={2160}
      camera={camera}
      isVertical={isVertical}
      backgroundLayer={backgroundLayer}
      foregroundLayer={foregroundLayer}
    >
      <svg width="3840" height="2160" viewBox="0 0 3840 2160">
        <g>
          {/* Roof Truss Header */}
          <polygon
            points="340,560 440,485 3400,485 3500,560"
            fill="#141A26"
            stroke="rgba(148, 163, 184, 0.28)"
            strokeWidth="4"
          />
          <text
            x="1920"
            y="535"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="26"
            fontWeight="900"
            fill={THEME.inkMuted}
            letterSpacing="0.18em"
          >
            {isEs ? 'MOTOR INTERNO DE STREAMS PHP' : 'PHP INTERNAL STREAM PIPELINE'}
          </text>

          {/* Main Cutaway Shell */}
          <rect
            x="360"
            y="560"
            width="3120"
            height="960"
            rx="26"
            fill="rgba(17, 22, 33, 0.93)"
            stroke="rgba(248, 250, 252, 0.24)"
            strokeWidth="6"
          />
          <rect
            x="310"
            y="1520"
            width="3220"
            height="58"
            rx="14"
            fill="#1E2638"
            stroke="rgba(148, 163, 184, 0.32)"
            strokeWidth="4"
          />

          {/* ============================================================= */}
          {/* ROOM 1: HIDDEN PHP WRAPPERS (x = 400 .. 1230)                 */}
          {/* ============================================================= */}
          <rect
            x="400"
            y="630"
            width="830"
            height="830"
            rx="22"
            fill="#151C2B"
            stroke={C}
            strokeWidth="4"
          />
          <text
            x="448"
            y="694"
            fontFamily={THEME.fonts.mono}
            fontSize="28"
            fontWeight="900"
            fill={C}
            letterSpacing="0.08em"
          >
            {isEs ? '01 · WRAPPERS PHP' : '01 · PHP WRAPPERS'}
          </text>

          {/* 3 Overhead Wrapper Funnels Converging Into Shared Stream Collector */}
          {wrappers.map((w) => (
            <g key={w.label}>
              <rect
                x={w.x - 112}
                y={745}
                width={224}
                height={58}
                rx={14}
                fill="#0E1420"
                stroke={w.color}
                strokeWidth={3.5}
              />
              <text
                x={w.x}
                y={781}
                textAnchor="middle"
                fontFamily={THEME.fonts.mono}
                fontSize="17"
                fontWeight="800"
                fill={INK}
              >
                {w.label}
              </text>
              <polygon
                points={`${w.x - 44},808 ${w.x + 44},808 ${w.x + 22},890 ${w.x - 22},890`}
                fill="#1B2538"
                stroke={w.color}
                strokeWidth={3}
              />
              {/* Feeder chute curving into shared collector at (1015, 1250) */}
              <path
                d={`M ${w.x} 890 C ${w.x} 1065, 1015 1045, 1015 1185`}
                fill="none"
                stroke={w.color}
                strokeWidth="12"
                strokeDasharray="14 10"
                opacity="0.45"
              />
            </g>
          ))}

          {/* Animated Wrapper Mini-Orbs Converging into Shared Intake */}
          {wFrame >= 14 && wFrame <= 46 ? (
            <circle
              cx={interpolate(drop1, [0, 1], [795, 1015])}
              cy={interpolate(drop1, [0, 1], [890, 1205])}
              r="18"
              fill={G}
              stroke="#FFF"
              strokeWidth="4"
            />
          ) : null}
          {wFrame >= 30 && wFrame <= 62 ? (
            <circle
              cx={interpolate(drop2, [0, 1], [1050, 1015])}
              cy={interpolate(drop2, [0, 1], [890, 1205])}
              r="18"
              fill={E}
              stroke="#FFF"
              strokeWidth="4"
            />
          ) : null}

          {/* Shared Stream Intake Hopper at (1015, 1250) */}
          <polygon
            points="945,1185 1085,1185 1055,1295 975,1295"
            fill="#1E293B"
            stroke={R}
            strokeWidth="4.5"
          />
          <text
            x="1015"
            y="1340"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="20"
            fontWeight="900"
            fill={R}
          >
            httpS://
          </text>

          {/* App Developer Actor */}
          <ProceduralActor
            x={645}
            y={1445}
            worldFrame={wFrame}
            facing="right"
            color={C}
            scale={1.15}
            label="PHP APP"
            reactions={[
              { startFrame: 42, endFrame: 78, state: 'push' },
              { startFrame: 198, endFrame: 240, state: 'alert' },
            ]}
          />

          {/* Main `httpS://` Crate Tossed Into Shared Hopper */}
          {wFrame >= 46 && wFrame < 82 ? (
            <g
              transform={`translate(${interpolate(dropMain, [0, 1], [715, 1015]).toFixed(
                1
              )}, ${(
                interpolate(dropMain, [0, 1], [1290, 1245]) -
                Math.sin(dropMain * Math.PI) * 115
              ).toFixed(1)})`}
            >
              <circle cx="0" cy="0" r="36" fill={R} opacity="0.28" />
              <rect
                x="-26"
                y="-24"
                width="52"
                height="48"
                rx="10"
                fill="#1A1523"
                stroke={R}
                strokeWidth="4.5"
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
                S
              </text>
            </g>
          ) : null}

          {/* ============================================================= */}
          {/* ROOM 2: C SOURCE GATE `scheme[4] == 's'` (x = 1520 .. 2410)   */}
          {/* ============================================================= */}
          <rect
            x="1520"
            y="605"
            width="890"
            height="855"
            rx="24"
            fill="#151C2B"
            stroke={G}
            strokeWidth="4.5"
          />
          <text
            x="1965"
            y="672"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="30"
            fontWeight="900"
            fill={G}
            letterSpacing="0.06em"
          >
            02 · C GATE: scheme[4] == &apos;s&apos;
          </text>

          {/* Upper Blocked TLS 443 Pipe Stub (Slammed Shut) */}
          <path
            d={PHP_TLS_BLOCKED_D}
            fill="none"
            stroke="rgba(118, 185, 0, 0.24)"
            strokeWidth="52"
            strokeLinecap="round"
          />
          <g transform="translate(2265, 865)">
            <rect
              x="-95"
              y="-36"
              width="190"
              height="72"
              rx="16"
              fill="#0E171D"
              stroke={E}
              strokeWidth="3.5"
            />
            <text
              x="0"
              y="8"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="22"
              fontWeight="900"
              fill={E}
            >
              TLS 443
            </text>
            {/* Red X Gate Barrier */}
            <g transform="translate(-145, 25)">
              <circle cx="0" cy="0" r="28" fill="#2A1219" stroke={R} strokeWidth="4" />
              <line x1="-11" y1="-11" x2="11" y2="11" stroke={R} strokeWidth="5" strokeLinecap="round" />
              <line x1="11" y1="-11" x2="-11" y2="11" stroke={R} strokeWidth="5" strokeLinecap="round" />
            </g>
          </g>

          {/* Central C-Check Switching Chamber */}
          <g transform="translate(1980, 1110)">
            {/* Clean Status Readout Mounted Above Chamber (Zero Orb Overlap) */}
            <g transform="translate(-145, -248)">
              <rect
                x="-145"
                y="-38"
                width="290"
                height="76"
                rx="20"
                fill="#111726"
                stroke={wFrame >= 126 ? R : G}
                strokeWidth="3.5"
              />
              <text
                x="0"
                y="-4"
                textAnchor="middle"
                fontFamily={THEME.fonts.mono}
                fontSize="24"
                fontWeight="900"
                fill={INK}
              >
                {wFrame >= 126 ? "'S' != 's'" : "[4] == 's'?"}
              </text>
              <text
                x="0"
                y="24"
                textAnchor="middle"
                fontFamily={THEME.fonts.mono}
                fontSize="20"
                fontWeight="900"
                fill={wFrame >= 126 ? R : G}
              >
                {wFrame >= 126 ? 'SSL = 0' : 'C CHECK'}
              </text>
            </g>

            <circle
              cx="0"
              cy="0"
              r="205"
              fill="rgba(244, 63, 94, 0.08)"
              stroke="rgba(251, 191, 36, 0.35)"
              strokeWidth="3"
              strokeDasharray="16 12"
            />
            <circle
              cx="0"
              cy="0"
              r="142"
              fill="#0E1420"
              stroke={wFrame >= 126 ? R : G}
              strokeWidth="5"
            />
            {/* Central Hub Core Node */}
            <circle
              cx="0"
              cy="0"
              r="34"
              fill={wFrame >= 126 ? 'rgba(244,63,94,0.22)' : 'rgba(251,191,36,0.18)'}
              stroke={wFrame >= 126 ? R : G}
              strokeWidth="4"
            />
            <circle cx="0" cy="0" r="12" fill={wFrame >= 126 ? R : G} />

            {rejectWaveOp > 0.01 ? (
              <circle
                cx="0"
                cy="0"
                r={rejectWaveR}
                fill="none"
                stroke={R}
                strokeWidth="7"
                opacity={rejectWaveOp}
              />
            ) : null}
          </g>

          {/* Stream Gate Guard Actor */}
          <ProceduralActor
            x={1665}
            y={1445}
            worldFrame={wFrame}
            facing="right"
            color={G}
            scale={1.1}
            label="C STREAM"
            reactions={[{ startFrame: 124, endFrame: 240, state: 'alert' }]}
          />

          {/* ============================================================= */}
          {/* ROOM 3: TRANSPARENT WIRE & NETWORK SNIFFER (x = 2640 .. 3440) */}
          {/* ============================================================= */}
          <rect
            x="2640"
            y="630"
            width="800"
            height="830"
            rx="22"
            fill="#191320"
            stroke={R}
            strokeWidth="4.5"
          />
          <text
            x="3390"
            y="694"
            textAnchor="end"
            fontFamily={THEME.fonts.mono}
            fontSize="28"
            fontWeight="900"
            fill={R}
            letterSpacing="0.08em"
          >
            {isEs ? '03 · SNIFFER RED' : '03 · WIRE SNIFFER'}
          </text>

          {/* Upper Packet Sniffer Capture Monitor inside Room 3 */}
          <g transform="translate(3040, 865)">
            <rect
              x="-290"
              y="-95"
              width="580"
              height="190"
              rx="22"
              fill="#110D18"
              stroke="rgba(244, 63, 94, 0.55)"
              strokeWidth="3.5"
            />
            <circle cx="-238" cy="-46" r="9" fill={R} />
            <text
              x="-212"
              y="-38"
              fontFamily={THEME.fonts.mono}
              fontSize="21"
              fontWeight="900"
              fill={R}
            >
              {isEs ? 'CAPTURA EN CLARO' : 'RAW CAPTURE'}
            </text>
            <text
              x="-248"
              y="14"
              fontFamily={THEME.fonts.mono}
              fontSize="23"
              fontWeight="800"
              fill={INK}
            >
              GET /feed.xml · <tspan fill={G}>Authorization</tspan>
            </text>
            <text
              x="-248"
              y="58"
              fontFamily={THEME.fonts.mono}
              fontSize="21"
              fontWeight="800"
              fill="#FDA4AF"
            >
              Bearer sk_live_9f8a...
            </text>
          </g>

          {/* Exposed Port 80 & Legacy Warning Pedestal */}
          <g transform="translate(3255, 1300)">
            <rect
              x="-105"
              y="-75"
              width="210"
              height="205"
              rx="20"
              fill="#120E18"
              stroke={wFrame >= 196 ? R : 'rgba(148,163,184,0.3)'}
              strokeWidth="4"
            />
            <text
              x="0"
              y="-6"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="40"
              fontWeight="900"
              fill={wFrame >= 196 ? R : THEME.inkMuted}
            >
              PORT 80
            </text>
            <text
              x="0"
              y="40"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="20"
              fontWeight="900"
              fill={G}
            >
              {isEs ? 'TEXTO PLANO' : 'PLAIN TEXT'}
            </text>
            <text
              x="0"
              y="82"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="17"
              fontWeight="800"
              fill={INK}
            >
              PHP 4 → 8.5
            </text>
          </g>

          {/* Red Coral Network Sniffer Actor */}
          <ProceduralActor
            x={3025}
            y={1445}
            worldFrame={wFrame}
            facing="left"
            color={R}
            scale={1.18}
            label="SNIFFER"
            reactions={[
              { startFrame: 182, endFrame: 205, state: 'catch' },
              { startFrame: 206, endFrame: 240, state: 'celebrate' },
            ]}
          />

          {/* ============================================================= */}
          {/* PIPES & MOVING CLEARTEXT PAYLOADS                             */}
          {/* ============================================================= */}
          <PathRunner
            pathD={PHP_INTAKE_PIPE_D}
            progress={intakeProg}
            prevProgress={intakePrev}
            showPipe
            pipeWidth={66}
            color={R}
            autoRotate
            payloadKind="crate"
          />

          {/* Transparent Unencrypted Glass Pipes (Zone 2 -> Zone 3) */}
          <PathRunner
            pathD={PHP_RAW_TOP_D}
            progress={rawProg}
            prevProgress={rawPrev}
            showPipe
            pipeWidth={42}
            color={R}
            payloadKind="orb"
          />
          <PathRunner
            pathD={PHP_RAW_BOT_D}
            progress={rawProg}
            prevProgress={rawPrev}
            showPipe
            pipeWidth={42}
            color={G}
            payloadKind="orb"
          />
          <PathRunner
            pathD={PHP_RAW_MID_D}
            progress={rawProg}
            prevProgress={rawPrev}
            showPipe
            pipeWidth={48}
            color={R}
            payloadKind="crate"
          />

          {/* 3 Exposed Orbs Inside Gate Chamber Before Diverting Down Raw Pipe */}
          {showGateOrbs ? (
            <g transform="translate(1980, 1110)">
              {[
                { angle: -70, targetY: 45, color: R },
                { angle: 40, targetY: 85, color: G },
                { angle: 155, targetY: 125, color: R },
              ].map((orb, idx) => {
                const rad =
                  ((orb.angle + (wFrame - 126) * 2.4) * Math.PI) / 180;
                const spreadR = 82 * gateRejectSpring;
                const ox = interpolate(
                  gateDivert,
                  [0, 1],
                  [Math.cos(rad) * spreadR, 135]
                );
                const oy = interpolate(
                  gateDivert,
                  [0, 1],
                  [Math.sin(rad) * spreadR, orb.targetY]
                );
                return (
                  <g
                    key={idx}
                    transform={`translate(${ox.toFixed(1)}, ${oy.toFixed(
                      1
                    )}) scale(${Math.max(0.1, gateRejectSpring).toFixed(3)})`}
                  >
                    <circle cx="0" cy="0" r="30" fill={orb.color} opacity="0.32" />
                    <circle
                      cx="0"
                      cy="0"
                      r="16"
                      fill="#F8FAFC"
                      stroke={orb.color}
                      strokeWidth="5"
                    />
                  </g>
                );
              })}
            </g>
          ) : null}

          {/* Sniffed Cleartext Credential Crate in Room 3 */}
          {wFrame >= 198 ? (
            <g
              transform={`translate(${interceptedX.toFixed(
                1
              )}, ${interceptedY.toFixed(1)}) scale(${sniffPop.toFixed(3)})`}
            >
              <circle cx="0" cy="0" r="52" fill={R} opacity="0.3" />
              <rect
                x="-48"
                y="-28"
                width="96"
                height="56"
                rx="14"
                fill="#1D121B"
                stroke={R}
                strokeWidth="5"
              />
              <text
                x="0"
                y="7"
                textAnchor="middle"
                fontFamily={THEME.fonts.mono}
                fontSize="20"
                fontWeight="900"
                fill="#FDA4AF"
              >
                {isEs ? 'CLAVES' : 'TOKENS'}
              </text>
            </g>
          ) : null}
        </g>
      </svg>
    </ContinuousWorldStage>
  );
};

/**
 * Stylized 3840×2160 Cutaway 3-Room Tech Building (`continuous_world` engine).
 * Routes between `'cutaway-pipeline-building'` (default) and `'php-stream-sniffer-pipeline'`.
 */
export const ContinuousWorldScene: React.FC<ContinuousWorldSceneProps> = ({
  spec,
  durationInFrames,
  language,
  isVertical = false,
  contiguousFrameOffset = 0,
  contiguousTotalFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isEs = language === 'es';

  let normalizedWorldProgress: number;
  if (spec?.worldProgressRange) {
    const [r0, r1] = spec.worldProgressRange;
    const localT = frame / Math.max(1, durationInFrames);
    normalizedWorldProgress = r0 + (r1 - r0) * Math.max(0, Math.min(1, localT));
  } else if (contiguousTotalFrames && contiguousTotalFrames > durationInFrames) {
    normalizedWorldProgress =
      (contiguousFrameOffset + frame) / Math.max(1, contiguousTotalFrames);
  } else {
    normalizedWorldProgress = frame / Math.max(1, durationInFrames - 1);
  }

  const wFrame = Math.max(
    0,
    Math.min(CANONICAL_TOTAL_FRAMES, normalizedWorldProgress * CANONICAL_TOTAL_FRAMES)
  );
  const prevWFrame = Math.max(
    0,
    wFrame - CANONICAL_TOTAL_FRAMES / Math.max(1, durationInFrames)
  );

  if (spec?.kind === 'php-stream-sniffer-pipeline') {
    return (
      <PhpStreamSnifferCutaway
        wFrame={wFrame}
        prevWFrame={prevWFrame}
        isEs={isEs}
        isVertical={isVertical}
      />
    );
  }

  const camera = evaluateWorldCameraTrack(wFrame, FACTORY_CAMERA_SEGMENTS);

  const dropProgress = interpolate(wFrame, [22, 46], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  });
  const showDropCrate = wFrame >= 16 && wFrame < 46;
  const dropX = interpolate(dropProgress, [0, 1], [735, 960]);
  const dropY =
    interpolate(dropProgress, [0, 1], [1285, 1245]) -
    Math.sin(dropProgress * Math.PI) * 125;

  const mapPipe1 = (f: number) => {
    if (f < 46) return -0.05;
    if (f > 116) return 1.05;
    return Easing.inOut(Easing.cubic)((f - 46) / (116 - 46));
  };
  const pipe1Progress = mapPipe1(wFrame);
  const pipe1Prev = mapPipe1(prevWFrame);

  const splitSpring = spring({
    frame: Math.max(0, wFrame - 117),
    fps,
    config: { damping: 9, stiffness: 190 },
  });
  const splitMerge = interpolate(wFrame, [146, 158], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const showChamberOrbs = wFrame >= 116 && wFrame <= 159;

  const shockwaveR = interpolate(wFrame, [116, 144], [24, 195], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shockwaveOpacity =
    wFrame >= 116 && wFrame <= 144
      ? interpolate(wFrame, [116, 144], [0.85, 0])
      : 0;

  const mapPipe2 = (f: number) => {
    if (f < 158) return -0.05;
    if (f > 190) return 1.05;
    return Easing.inOut(Easing.cubic)((f - 158) / (190 - 158));
  };
  const pipe2Progress = mapPipe2(wFrame);
  const pipe2Prev = mapPipe2(prevWFrame);

  const catchPop = spring({
    frame: Math.max(0, wFrame - 190),
    fps,
    config: { damping: 10, stiffness: 200 },
  });
  const celebrateLift = interpolate(wFrame, [202, 214], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const outputCoreX = interpolate(celebrateLift, [0, 1], [2945, 3035]);
  const outputCoreY = interpolate(celebrateLift, [0, 1], [1235, 1145]);

  const backgroundLayer = (
    <svg width="3840" height="2160" viewBox="0 0 3840 2160">
      <defs>
        <pattern
          id="cw-blueprint-grid"
          width="120"
          height="120"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 120 0 L 0 0 0 120"
            fill="none"
            stroke="rgba(56, 189, 248, 0.07)"
            strokeWidth="1.5"
          />
        </pattern>
      </defs>
      <rect width="3840" height="2160" fill="url(#cw-blueprint-grid)" />
      {[260, 580, 1080, 1520, 2240, 2760, 3260].map((bx, i) => {
        const bh = 380 + (i % 3) * 140;
        return (
          <rect
            key={bx}
            x={bx}
            y={1560 - bh}
            width={190}
            height={bh}
            rx={12}
            fill="rgba(22, 27, 38, 0.55)"
            stroke="rgba(148, 163, 184, 0.08)"
            strokeWidth={2}
          />
        );
      })}
      <line
        x1="200"
        y1="620"
        x2="3640"
        y2="620"
        stroke="rgba(148, 163, 184, 0.12)"
        strokeDasharray="16 14"
        strokeWidth="2"
      />
      <line
        x1="200"
        y1="1540"
        x2="3640"
        y2="1540"
        stroke="rgba(148, 163, 184, 0.18)"
        strokeWidth="3"
      />
    </svg>
  );

  const foregroundLayer = (
    <svg width="3840" height="2160" viewBox="0 0 3840 2160">
      <circle cx="800" cy="585" r="12" fill={C} opacity="0.45" />
      <circle cx="1965" cy="580" r="13" fill={E} opacity="0.45" />
      <circle cx="3040" cy="585" r="12" fill={G} opacity="0.45" />
    </svg>
  );

  return (
    <ContinuousWorldStage
      worldWidth={3840}
      worldHeight={2160}
      camera={camera}
      isVertical={isVertical}
      backgroundLayer={backgroundLayer}
      foregroundLayer={foregroundLayer}
    >
      <svg width="3840" height="2160" viewBox="0 0 3840 2160">
        <g>
          <polygon
            points="340,560 440,485 3400,485 3500,560"
            fill="#141A26"
            stroke="rgba(148, 163, 184, 0.28)"
            strokeWidth="4"
          />
          <text
            x="1920"
            y="535"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="26"
            fontWeight="900"
            fill={THEME.inkMuted}
            letterSpacing="0.18em"
          >
            {isEs ? 'FÁBRICA DE DATOS IA' : 'AI DATA FACTORY'}
          </text>

          <rect
            x="360"
            y="560"
            width="3120"
            height="960"
            rx="26"
            fill="rgba(17, 22, 33, 0.92)"
            stroke="rgba(248, 250, 252, 0.24)"
            strokeWidth="6"
          />
          <rect
            x="310"
            y="1520"
            width="3220"
            height="58"
            rx="14"
            fill="#1E2638"
            stroke="rgba(148, 163, 184, 0.32)"
            strokeWidth="4"
          />

          <rect
            x="410"
            y="640"
            width="780"
            height="820"
            rx="22"
            fill="#151C2B"
            stroke={C}
            strokeWidth="4"
          />
          <text
            x="460"
            y="705"
            fontFamily={THEME.fonts.mono}
            fontSize="30"
            fontWeight="900"
            fill={C}
            letterSpacing="0.08em"
          >
            {isEs ? '01 · ENTRADA' : '01 · INPUT'}
          </text>

          <g opacity="0.45">
            <rect x="455" y="920" width="135" height="500" rx="12" fill="#0F1420" stroke={C} strokeWidth="2.5" />
            {[970, 1040, 1110, 1180, 1250].map((ry) => (
              <rect key={ry} x="475" y={ry} width="95" height="18" rx="4" fill={C} opacity="0.55" />
            ))}
          </g>

          <polygon
            points="900,1190 1020,1190 995,1285 925,1285"
            fill="#1E293B"
            stroke={E}
            strokeWidth="4"
          />

          <ProceduralActor
            x={695}
            y={1445}
            worldFrame={wFrame}
            facing="right"
            color={C}
            scale={1.18}
            label={isEs ? 'INGESTA' : 'INGEST'}
            reactions={[
              { startFrame: 16, endFrame: 48, state: 'push' },
              { startFrame: 205, endFrame: 240, state: 'celebrate' },
            ]}
          />

          <rect
            x="1530"
            y="605"
            width="860"
            height="855"
            rx="24"
            fill="#151C2B"
            stroke={E}
            strokeWidth="4.5"
          />
          <text
            x="1960"
            y="672"
            textAnchor="middle"
            fontFamily={THEME.fonts.mono}
            fontSize="32"
            fontWeight="900"
            fill={E}
            letterSpacing="0.08em"
          >
            {isEs ? '02 · NÚCLEO IA' : '02 · CORE'}
          </text>

          <g transform="translate(1980, 1110)">
            <circle
              cx="0"
              cy="0"
              r="210"
              fill="rgba(118, 185, 0, 0.08)"
              stroke="rgba(118, 185, 0, 0.35)"
              strokeWidth="3"
              strokeDasharray="16 12"
            />
            <circle cx="0" cy="0" r="138" fill="#0E1420" stroke={E} strokeWidth="4" />
            {shockwaveOpacity > 0.01 ? (
              <circle
                cx="0"
                cy="0"
                r={shockwaveR}
                fill="none"
                stroke={E}
                strokeWidth="7"
                opacity={shockwaveOpacity}
              />
            ) : null}
          </g>

          <ProceduralActor
            x={1660}
            y={1445}
            worldFrame={wFrame}
            facing="right"
            color={E}
            scale={1.1}
            label="CUDA"
            reactions={[
              { startFrame: 114, endFrame: 145, state: 'alert' },
              { startFrame: 146, endFrame: 240, state: 'celebrate' },
            ]}
          />

          <rect
            x="2640"
            y="640"
            width="790"
            height="820"
            rx="22"
            fill="#151C2B"
            stroke={G}
            strokeWidth="4"
          />
          <text
            x="3380"
            y="705"
            textAnchor="end"
            fontFamily={THEME.fonts.mono}
            fontSize="30"
            fontWeight="900"
            fill={G}
            letterSpacing="0.08em"
          >
            {isEs ? '03 · SALIDA' : '03 · OUTPUT'}
          </text>

          <g transform="translate(3255, 1320)">
            <rect
              x="-95"
              y="-65"
              width="190"
              height="190"
              rx="20"
              fill="#0F1522"
              stroke={wFrame >= 190 ? G : 'rgba(148,163,184,0.3)'}
              strokeWidth="4"
            />
            <text
              x="0"
              y="8"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="54"
              fontWeight="900"
              fill={wFrame >= 190 ? G : THEME.inkMuted}
            >
              {wFrame >= 190 ? '3x' : '--'}
            </text>
            <text
              x="0"
              y="52"
              textAnchor="middle"
              fontFamily={THEME.fonts.mono}
              fontSize="20"
              fontWeight="800"
              fill={INK}
            >
              {isEs ? 'LISTO' : 'READY'}
            </text>
          </g>

          <ProceduralActor
            x={3035}
            y={1445}
            worldFrame={wFrame}
            facing="left"
            color={G}
            scale={1.18}
            label={isEs ? 'ENTREGA' : 'DEPLOY'}
            reactions={[
              { startFrame: 175, endFrame: 202, state: 'catch' },
              { startFrame: 203, endFrame: 240, state: 'celebrate' },
            ]}
          />

          {showDropCrate ? (
            <g
              transform={`translate(${dropX.toFixed(1)}, ${dropY.toFixed(
                1
              )}) rotate(${(dropProgress * 90).toFixed(1)})`}
            >
              <circle cx="0" cy="0" r="34" fill={E} opacity="0.26" />
              <rect
                x="-22"
                y="-22"
                width="44"
                height="44"
                rx="10"
                fill="#161E2E"
                stroke={E}
                strokeWidth="4.5"
              />
              <rect x="-10" y="-10" width="20" height="20" rx="4" fill={E} />
            </g>
          ) : null}

          <PathRunner
            pathD={PIPE_1_D}
            progress={pipe1Progress}
            prevProgress={pipe1Prev}
            showPipe
            pipeWidth={66}
            color={E}
            autoRotate
            payloadKind="crate"
          />

          <PathRunner
            pathD={PIPE_2_TOP_D}
            progress={pipe2Progress}
            prevProgress={pipe2Prev}
            showPipe
            pipeWidth={44}
            color={C}
            payloadKind="orb"
          />
          <PathRunner
            pathD={PIPE_2_BOT_D}
            progress={pipe2Progress}
            prevProgress={pipe2Prev}
            showPipe
            pipeWidth={44}
            color={R}
            payloadKind="orb"
          />
          <PathRunner
            pathD={PIPE_2_MID_D}
            progress={pipe2Progress}
            prevProgress={pipe2Prev}
            showPipe
            pipeWidth={48}
            color={G}
            payloadKind="orb"
          />

          {showChamberOrbs ? (
            <g transform="translate(1980, 1110)">
              {[
                { angle: -90, targetY: -65, color: C },
                { angle: 30, targetY: 0, color: G },
                { angle: 150, targetY: 65, color: R },
              ].map((orb, idx) => {
                const rad =
                  ((orb.angle + (wFrame - 116) * 2.2) * Math.PI) / 180;
                const spreadR = 78 * splitSpring;
                const ox = interpolate(
                  splitMerge,
                  [0, 1],
                  [Math.cos(rad) * spreadR, 135]
                );
                const oy = interpolate(
                  splitMerge,
                  [0, 1],
                  [Math.sin(rad) * spreadR, orb.targetY]
                );
                return (
                  <g
                    key={idx}
                    transform={`translate(${ox.toFixed(1)}, ${oy.toFixed(
                      1
                    )}) scale(${Math.max(0.1, splitSpring).toFixed(3)})`}
                  >
                    <circle cx="0" cy="0" r="32" fill={orb.color} opacity="0.3" />
                    <circle
                      cx="0"
                      cy="0"
                      r="17"
                      fill="#F8FAFC"
                      stroke={orb.color}
                      strokeWidth="5"
                    />
                  </g>
                );
              })}
            </g>
          ) : null}

          {wFrame >= 190 ? (
            <g
              transform={`translate(${outputCoreX.toFixed(
                1
              )}, ${outputCoreY.toFixed(1)}) scale(${catchPop.toFixed(3)})`}
            >
              <circle cx="0" cy="0" r="46" fill={G} opacity="0.28" />
              <rect
                x="-26"
                y="-26"
                width="52"
                height="52"
                rx="14"
                fill="#161E2E"
                stroke={G}
                strokeWidth="5"
              />
              <circle cx="0" cy="0" r="12" fill={E} />
            </g>
          ) : null}
        </g>
      </svg>
    </ContinuousWorldStage>
  );
};
