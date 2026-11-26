import React, { useMemo } from 'react';
import { Outlines } from '@react-three/drei';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../../styles/theme';
import type {
  AccentColor,
  Language,
  ThreeHudLabel,
  ThreeSceneSpec,
} from '../../types/storyboard';
import { ThreeToonStage } from './ThreeToonStage';
import {
  getToonGradientTexture,
  TOON_PALETTE,
  ToonBox,
  ToonCylinder,
  ToonPacket,
  ToonPipe,
} from './ToonPrimitives';

export interface ThreeWorldSceneProps {
  spec?: ThreeSceneSpec;
  durationInFrames: number;
  language: Language;
  isVertical?: boolean;
}

/**
 * Stylized Isometric Cel-Shaded 3D AI GPU Server Rack Diorama:
 * Driven 100% deterministically by `useCurrentFrame()` (zero `useFrame` state).
 */
const GpuRackClusterDiorama: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const gradientMap = useMemo(() => getToonGradientTexture(), []);

  const hoverY = Math.sin((frame / fps) * 2.6) * 0.07;
  const bladePulse = 0.55 + Math.sin((frame / fps) * 4.2) * 0.25;

  const pipeCyan: Array<[number, number, number]> = useMemo(
    () => [
      [-0.72, 1.45, 0.42],
      [-1.55, 1.85, 0.95],
      [-2.45, 1.25, 1.48],
      [-3.15, 0.82, 1.85],
    ],
    []
  );

  const pipeGold: Array<[number, number, number]> = useMemo(
    () => [
      [0.72, 1.25, 0.42],
      [1.65, 1.72, 0.88],
      [2.5, 1.18, 1.38],
      [3.15, 0.82, 1.78],
    ],
    []
  );

  const pipeCoral: Array<[number, number, number]> = useMemo(
    () => [
      [0.0, 1.65, -0.68],
      [-0.08, 2.15, -1.65],
      [-0.14, 1.48, -2.55],
      [-0.18, 0.88, -3.25],
    ],
    []
  );

  const bladeOffsets = [0.48, 0.92, 1.36, 1.8, 2.24];

  return (
    <group position={[0, -0.1, 0]}>
      <ToonCylinder
        radiusTop={4.45}
        radiusBottom={4.65}
        height={0.28}
        radialSegments={8}
        position={[0, -0.14, 0]}
        rotation={[0, Math.PI / 8, 0]}
        color="#151C28"
        delayFrames={0}
        outlineThickness={0.03}
      />

      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.35, 2.5, 48]} />
        <meshBasicMaterial color={TOON_PALETTE.emerald} transparent opacity={0.55} />
      </mesh>
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.65, 3.73, 48]} />
        <meshBasicMaterial color={TOON_PALETTE.cyan} transparent opacity={0.32} />
      </mesh>

      <ToonCylinder
        radiusTop={1.35}
        radiusBottom={1.5}
        height={0.22}
        radialSegments={8}
        position={[0, 0.11, 0]}
        rotation={[0, Math.PI / 8, 0]}
        color="slate"
        delayFrames={2}
      />

      <ToonBox
        size={[1.56, 2.65, 1.36]}
        position={[0, 1.54, 0]}
        color="slate"
        radius={0.1}
        delayFrames={4}
        outlineThickness={0.04}
      >
        {bladeOffsets.map((by, idx) => {
          const localY = by - 1.36;
          const activeGlow =
            bladePulse + Math.sin((frame / fps) * 5 + idx * 0.9) * 0.2;
          return (
            <group key={by} position={[0, localY, 0]}>
              <mesh position={[0, 0, 0.66]}>
                <boxGeometry args={[1.26, 0.22, 0.08]} />
                <meshToonMaterial
                  color={TOON_PALETTE.emerald}
                  gradientMap={gradientMap}
                  emissive={TOON_PALETTE.emerald}
                  emissiveIntensity={activeGlow}
                />
                <Outlines thickness={0.018} color={TOON_PALETTE.ink} />
              </mesh>
              <mesh position={[0.76, 0, 0]}>
                <boxGeometry args={[0.07, 0.16, 0.96]} />
                <meshToonMaterial
                  color={TOON_PALETTE.emerald}
                  gradientMap={gradientMap}
                  emissive={TOON_PALETTE.emerald}
                  emissiveIntensity={activeGlow * 0.85}
                />
              </mesh>
              <mesh position={[-0.76, 0, 0]}>
                <boxGeometry args={[0.07, 0.16, 0.96]} />
                <meshToonMaterial
                  color={TOON_PALETTE.cyan}
                  gradientMap={gradientMap}
                  emissive={TOON_PALETTE.cyan}
                  emissiveIntensity={0.45}
                />
              </mesh>
            </group>
          );
        })}

        <group position={[0, 1.56 + hoverY, 0]}>
          <mesh>
            <cylinderGeometry args={[0.48, 0.58, 0.26, 16]} />
            <meshToonMaterial
              color={TOON_PALETTE.emerald}
              gradientMap={gradientMap}
              emissive={TOON_PALETTE.emerald}
              emissiveIntensity={0.65}
            />
            <Outlines thickness={0.028} color={TOON_PALETTE.ink} />
          </mesh>
        </group>
      </ToonBox>

      <group position={[-3.15, 0, 1.85]}>
        <ToonCylinder
          radiusTop={0.82}
          radiusBottom={0.92}
          height={0.32}
          position={[0, 0.16, 0]}
          color="slate"
          delayFrames={10}
        />
        {[0.46, 0.74, 1.02].map((hy, i) => (
          <ToonBox
            key={hy}
            size={[1.05, 0.2, 1.05]}
            position={[0, hy + hoverY * 0.35 * (i + 1), 0]}
            color="cyan"
            emissive="cyan"
            emissiveIntensity={0.38}
            radius={0.05}
            delayFrames={12 + i * 3}
            outlineThickness={0.028}
          />
        ))}
      </group>

      <group position={[3.15, 0, 1.78]}>
        <ToonCylinder
          radiusTop={0.82}
          radiusBottom={0.92}
          height={0.32}
          position={[0, 0.16, 0]}
          color="slate"
          delayFrames={14}
        />
        <ToonCylinder
          radiusTop={0.58}
          radiusBottom={0.64}
          height={0.86}
          position={[0, 0.75, 0]}
          color="gold"
          emissive="gold"
          emissiveIntensity={0.35}
          delayFrames={17}
          outlineThickness={0.032}
        />
        <ToonBox
          size={[0.72, 0.18, 0.72]}
          position={[0, 1.32 - hoverY * 0.5, 0]}
          rotation={[0, Math.PI / 4, 0]}
          color="ice"
          delayFrames={20}
          outlineThickness={0.025}
        />
      </group>

      <group position={[-0.18, 0, -3.25]}>
        <ToonCylinder
          radiusTop={0.86}
          radiusBottom={0.96}
          height={0.32}
          position={[0, 0.16, 0]}
          color="slate"
          delayFrames={16}
        />
        <ToonBox
          size={[1.12, 0.94, 0.98]}
          position={[0, 0.79, 0]}
          color="coral"
          emissive="coral"
          emissiveIntensity={0.3}
          radius={0.08}
          delayFrames={20}
          outlineThickness={0.032}
        />
        <ToonBox
          size={[0.76, 0.2, 0.68]}
          position={[0, 1.38 + hoverY * 0.5, 0]}
          color="ice"
          delayFrames={23}
          outlineThickness={0.025}
        />
      </group>

      <ToonPipe points={pipeCyan} color="cyan" radius={0.11} delayFrames={18} />
      <ToonPipe points={pipeGold} color="gold" radius={0.11} delayFrames={22} />
      <ToonPipe points={pipeCoral} color="coral" radius={0.11} delayFrames={26} />

      <ToonPacket points={pipeCyan} color="emerald" cycleFrames={48} phaseOffset={0.08} delayFrames={20} />
      <ToonPacket points={pipeCyan} color="cyan" cycleFrames={48} phaseOffset={0.58} reverse radius={0.14} delayFrames={20} />
      <ToonPacket points={pipeGold} color="emerald" cycleFrames={52} phaseOffset={0.25} delayFrames={24} />
      <ToonPacket points={pipeGold} color="gold" cycleFrames={52} phaseOffset={0.75} reverse radius={0.14} delayFrames={24} />
      <ToonPacket points={pipeCoral} color="emerald" cycleFrames={56} phaseOffset={0.4} delayFrames={28} />
      <ToonPacket points={pipeCoral} color="coral" cycleFrames={56} phaseOffset={0.9} reverse radius={0.14} delayFrames={28} />
    </group>
  );
};

/**
 * Stylized Isometric 3D TLS Padlock & Encryption Gateway (`tls-padlock-gateway`):
 * - Lowercase `https://` lane enters the central armored Emerald TLS Padlock Tower
 *   and emerges inside a shielded emerald tunnel.
 * - Uppercase `httpS://` lane slips right past the unguarded coral bypass channel
 *   completely unencrypted!
 * Driven 100% deterministically by `useCurrentFrame()` (zero `useFrame`).
 */
const TlsPadlockGatewayDiorama: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const gradientMap = useMemo(() => getToonGradientTexture(), []);

  const hoverY = Math.sin((frame / fps) * 2.5) * 0.06;
  const lockPulse = 0.55 + Math.sin((frame / fps) * 4.4) * 0.25;
  const alertPulse = 0.5 + Math.sin((frame / fps) * 6.2) * 0.35;

  // Shielded lowercase https:// lane: Left-back intake -> Central TLS Padlock -> Right-back Emerald Vault
  const pipeHttpsIn: Array<[number, number, number]> = useMemo(
    () => [
      [-3.35, 0.82, -0.95],
      [-2.15, 1.25, -0.68],
      [-1.05, 1.15, -0.35],
    ],
    []
  );

  const pipeTlsOut: Array<[number, number, number]> = useMemo(
    () => [
      [1.05, 1.15, -0.35],
      [2.15, 1.32, -0.72],
      [3.35, 0.88, -1.05],
    ],
    []
  );

  // Unencrypted uppercase httpS:// bypass lane: Front-left node -> Curves right around the padlock unshielded -> Front-right exposed dish
  const pipeHttpSBypass: Array<[number, number, number]> = useMemo(
    () => [
      [-3.15, 0.72, 1.65],
      [-1.35, 0.58, 2.45],
      [1.35, 0.58, 2.45],
      [3.15, 0.72, 1.65],
    ],
    []
  );

  return (
    <group position={[0, -0.1, 0]}>
      {/* Stepped Octagonal Studio Plinth */}
      <ToonCylinder
        radiusTop={4.55}
        radiusBottom={4.75}
        height={0.28}
        radialSegments={8}
        position={[0, -0.14, 0]}
        rotation={[0, Math.PI / 8, 0]}
        color="#151C28"
        delayFrames={0}
        outlineThickness={0.03}
      />

      {/* Emerald Shield Ring vs Coral Warning Outer Arc */}
      <mesh position={[0, 0.016, -0.25]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.65, 1.82, 48]} />
        <meshBasicMaterial color={TOON_PALETTE.emerald} transparent opacity={0.62} />
      </mesh>
      <mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.72, 3.84, 48]} />
        <meshBasicMaterial color={TOON_PALETTE.coral} transparent opacity={0.42} />
      </mesh>

      {/* Central Armored TLS Padlock Pedestal */}
      <ToonCylinder
        radiusTop={1.42}
        radiusBottom={1.58}
        height={0.24}
        radialSegments={8}
        position={[0, 0.12, -0.25]}
        rotation={[0, Math.PI / 8, 0]}
        color="slate"
        delayFrames={2}
      />

      {/* Central 3D Cel-Shaded TLS Padlock Body */}
      <ToonBox
        size={[1.92, 1.82, 1.18]}
        position={[0, 1.15, -0.25]}
        color="slate"
        radius={0.14}
        delayFrames={4}
        outlineThickness={0.042}
      >
        {/* Glowing Emerald Front Face Shield Plate */}
        <mesh position={[0, 0.02, 0.6]}>
          <boxGeometry args={[1.42, 1.32, 0.08]} />
          <meshToonMaterial
            color={TOON_PALETTE.emerald}
            gradientMap={gradientMap}
            emissive={TOON_PALETTE.emerald}
            emissiveIntensity={lockPulse * 0.65}
          />
          <Outlines thickness={0.022} color={TOON_PALETTE.ink} />
        </mesh>

        {/* Keyhole Cylinder + Vertical Slot */}
        <mesh position={[0, 0.16, 0.66]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.08, 20]} />
          <meshBasicMaterial color={TOON_PALETTE.ink} />
        </mesh>
        <mesh position={[0, -0.14, 0.66]}>
          <boxGeometry args={[0.16, 0.42, 0.08]} />
          <meshBasicMaterial color={TOON_PALETTE.ink} />
        </mesh>

        {/* 3D Steel Padlock U-Shackle on Top */}
        <group position={[0, 0.92 + hoverY * 0.4, 0]}>
          <mesh position={[-0.52, 0.34, 0]}>
            <cylinderGeometry args={[0.15, 0.15, 0.68, 18]} />
            <meshToonMaterial color={TOON_PALETTE.ice} gradientMap={gradientMap} />
            <Outlines thickness={0.026} color={TOON_PALETTE.ink} />
          </mesh>
          <mesh position={[0.52, 0.34, 0]}>
            <cylinderGeometry args={[0.15, 0.15, 0.68, 18]} />
            <meshToonMaterial color={TOON_PALETTE.ice} gradientMap={gradientMap} />
            <Outlines thickness={0.026} color={TOON_PALETTE.ink} />
          </mesh>
          <mesh position={[0, 0.66, 0]}>
            <torusGeometry args={[0.52, 0.15, 16, 32, Math.PI]} />
            <meshToonMaterial color={TOON_PALETTE.ice} gradientMap={gradientMap} />
            <Outlines thickness={0.026} color={TOON_PALETTE.ink} />
          </mesh>
        </group>
      </ToonBox>

      {/* BACK-LEFT NODE: Lowercase `https://` Client Emitter */}
      <group position={[-3.35, 0, -0.95]}>
        <ToonCylinder
          radiusTop={0.78}
          radiusBottom={0.88}
          height={0.3}
          position={[0, 0.15, 0]}
          color="slate"
          delayFrames={8}
        />
        <ToonBox
          size={[1.06, 0.92, 1.06]}
          position={[0, 0.76, 0]}
          color="cyan"
          emissive="cyan"
          emissiveIntensity={0.36}
          radius={0.08}
          delayFrames={10}
          outlineThickness={0.03}
        />
      </group>

      {/* BACK-RIGHT NODE: Encrypted TLS 443 Vault Server */}
      <group position={[3.35, 0, -1.05]}>
        <ToonCylinder
          radiusTop={0.84}
          radiusBottom={0.94}
          height={0.3}
          position={[0, 0.15, 0]}
          color="slate"
          delayFrames={12}
        />
        <ToonBox
          size={[1.15, 1.32, 1.15]}
          position={[0, 0.96, 0]}
          color="emerald"
          emissive="emerald"
          emissiveIntensity={0.44}
          radius={0.09}
          delayFrames={14}
          outlineThickness={0.032}
        />
      </group>

      {/* FRONT-LEFT NODE: Uppercase `httpS://` Unchecked Emitter */}
      <group position={[-3.15, 0, 1.65]}>
        <ToonCylinder
          radiusTop={0.78}
          radiusBottom={0.88}
          height={0.28}
          position={[0, 0.14, 0]}
          color="slate"
          delayFrames={14}
        />
        <ToonBox
          size={[1.02, 0.84, 1.02]}
          position={[0, 0.7, 0]}
          color="coral"
          emissive="coral"
          emissiveIntensity={alertPulse * 0.55}
          radius={0.08}
          delayFrames={16}
          outlineThickness={0.03}
        />
      </group>

      {/* FRONT-RIGHT NODE: Exposed Plaintext Port 80 / Sniffer Beacon */}
      <group position={[3.15, 0, 1.65]}>
        <ToonCylinder
          radiusTop={0.78}
          radiusBottom={0.88}
          height={0.28}
          position={[0, 0.14, 0]}
          color="slate"
          delayFrames={16}
        />
        <ToonCylinder
          radiusTop={0.56}
          radiusBottom={0.62}
          height={0.88}
          position={[0, 0.72, 0]}
          color="gold"
          emissive="coral"
          emissiveIntensity={alertPulse * 0.5}
          delayFrames={18}
          outlineThickness={0.03}
        />
        {/* Pulsing Warning Ring Above Exposed Receiver */}
        <mesh position={[0, 1.35 + hoverY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.38, 0.52, 32]} />
          <meshBasicMaterial color={TOON_PALETTE.coral} transparent opacity={0.85} />
        </mesh>
      </group>

      {/* Unguarded Open Gate Posts on Front Bypass Track */}
      <ToonBox
        size={[0.24, 1.05, 0.24]}
        position={[-0.85, 0.52, 2.45]}
        color="coral"
        delayFrames={18}
        outlineThickness={0.025}
      />
      <ToonBox
        size={[0.24, 1.05, 0.24]}
        position={[0.85, 0.52, 2.45]}
        color="coral"
        delayFrames={18}
        outlineThickness={0.025}
      />

      {/* 3D Conduits */}
      <ToonPipe points={pipeHttpsIn} color="cyan" radius={0.12} delayFrames={14} />
      <ToonPipe points={pipeTlsOut} color="emerald" radius={0.16} opacity={0.58} delayFrames={16} />
      <ToonPipe points={pipeHttpSBypass} color="coral" radius={0.11} opacity={0.34} delayFrames={20} />

      {/* Shielded `https://` Packets (Cyan in -> Emerald armored out) */}
      <ToonPacket points={pipeHttpsIn} color="cyan" cycleFrames={42} phaseOffset={0.05} delayFrames={16} />
      <ToonPacket points={pipeHttpsIn} color="cyan" cycleFrames={42} phaseOffset={0.55} delayFrames={16} />
      <ToonPacket points={pipeTlsOut} color="emerald" radius={0.19} cycleFrames={42} phaseOffset={0.28} delayFrames={18} />
      <ToonPacket points={pipeTlsOut} color="emerald" radius={0.19} cycleFrames={42} phaseOffset={0.78} delayFrames={18} />

      {/* Unencrypted `httpS://` Bypass Packets Racing Outside the Padlock */}
      <ToonPacket points={pipeHttpSBypass} color="coral" radius={0.18} cycleFrames={48} phaseOffset={0.0} delayFrames={22} />
      <ToonPacket points={pipeHttpSBypass} color="gold" radius={0.16} cycleFrames={48} phaseOffset={0.33} delayFrames={22} />
      <ToonPacket points={pipeHttpSBypass} color="coral" radius={0.18} cycleFrames={48} phaseOffset={0.66} delayFrames={22} />
    </group>
  );
};

/**
 * Stylized Isometric 3D Case-Folding Patched TLS Shield (`tls-casefold-shield`):
 * - Both lowercase `https://` (cyan) and uppercase `httpS://` (coral) streams converge
 *   into a central rotating Cyan/Gold Case-Fold Prism (`tolower`), emerging unified
 *   into the locked Emerald TLS Fortress!
 * Driven 100% deterministically by `useCurrentFrame()` (zero `useFrame`).
 */
const TlsCasefoldShieldDiorama: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const gradientMap = useMemo(() => getToonGradientTexture(), []);

  const spinY = (frame / fps) * 0.95;
  const hoverY = Math.sin((frame / fps) * 2.7) * 0.07;
  const shieldGlow = 0.6 + Math.sin((frame / fps) * 4.0) * 0.22;

  const pipeLowerIn: Array<[number, number, number]> = useMemo(
    () => [
      [-3.25, 0.78, 1.55],
      [-1.95, 1.15, 0.92],
      [-0.65, 1.18, 0.18],
    ],
    []
  );

  const pipeUpperIn: Array<[number, number, number]> = useMemo(
    () => [
      [-3.25, 0.78, -1.55],
      [-1.95, 1.15, -0.92],
      [-0.65, 1.18, -0.18],
    ],
    []
  );

  const pipeUnifiedTls: Array<[number, number, number]> = useMemo(
    () => [
      [-0.15, 1.18, 0],
      [1.15, 1.38, 0],
      [2.45, 1.32, 0],
    ],
    []
  );

  return (
    <group position={[0, -0.1, 0]}>
      {/* Studio Plinth */}
      <ToonCylinder
        radiusTop={4.5}
        radiusBottom={4.7}
        height={0.28}
        radialSegments={8}
        position={[0, -0.14, 0]}
        rotation={[0, Math.PI / 8, 0]}
        color="#151C28"
        delayFrames={0}
        outlineThickness={0.03}
      />

      <mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.55, 2.72, 48]} />
        <meshBasicMaterial color={TOON_PALETTE.emerald} transparent opacity={0.55} />
      </mesh>
      <mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.68, 3.78, 48]} />
        <meshBasicMaterial color={TOON_PALETTE.cyan} transparent opacity={0.36} />
      </mesh>

      {/* Left-Front Intake: `https://` */}
      <group position={[-3.25, 0, 1.55]}>
        <ToonCylinder radiusTop={0.74} radiusBottom={0.84} height={0.28} position={[0, 0.14, 0]} color="slate" delayFrames={4} />
        <ToonBox
          size={[0.98, 0.86, 0.98]}
          position={[0, 0.71, 0]}
          color="cyan"
          emissive="cyan"
          emissiveIntensity={0.38}
          radius={0.08}
          delayFrames={6}
        />
      </group>

      {/* Left-Back Intake: `httpS://` */}
      <group position={[-3.25, 0, -1.55]}>
        <ToonCylinder radiusTop={0.74} radiusBottom={0.84} height={0.28} position={[0, 0.14, 0]} color="slate" delayFrames={6} />
        <ToonBox
          size={[0.98, 0.86, 0.98]}
          position={[0, 0.71, 0]}
          color="coral"
          emissive="coral"
          emissiveIntensity={0.35}
          radius={0.08}
          delayFrames={8}
        />
      </group>

      {/* Center-Left Case-Fold Normalizer Prism (`strncasecmp`) */}
      <group position={[-0.45, 0, 0]}>
        <ToonCylinder
          radiusTop={0.95}
          radiusBottom={1.08}
          height={0.24}
          position={[0, 0.12, 0]}
          color="slate"
          delayFrames={8}
        />
        <ToonBox
          size={[1.08, 1.08, 1.08]}
          position={[0, 1.18 + hoverY, 0]}
          rotation={[Math.PI / 6, spinY, Math.PI / 6]}
          color="cyan"
          emissive="cyan"
          emissiveIntensity={0.48}
          radius={0.1}
          delayFrames={10}
          outlineThickness={0.036}
        />
      </group>

      {/* Right Armored Emerald TLS Vault Tower */}
      <group position={[2.55, 0, 0]}>
        <ToonCylinder
          radiusTop={1.32}
          radiusBottom={1.46}
          height={0.24}
          radialSegments={8}
          position={[0, 0.12, 0]}
          color="slate"
          delayFrames={10}
        />
        <ToonBox
          size={[1.76, 2.25, 1.56]}
          position={[0, 1.36, 0]}
          color="slate"
          radius={0.12}
          delayFrames={12}
          outlineThickness={0.04}
        >
          {[-0.62, -0.1, 0.42].map((ly) => (
            <mesh key={ly} position={[-0.86, ly, 0]}>
              <boxGeometry args={[0.1, 0.28, 1.18]} />
              <meshToonMaterial
                color={TOON_PALETTE.emerald}
                gradientMap={gradientMap}
                emissive={TOON_PALETTE.emerald}
                emissiveIntensity={shieldGlow}
              />
              <Outlines thickness={0.018} color={TOON_PALETTE.ink} />
            </mesh>
          ))}

          {/* Locked Emerald Crown Shackle with Solid Vertical Legs */}
          <group position={[0, 1.12, 0]}>
            <mesh position={[-0.42, 0.18, 0]}>
              <cylinderGeometry args={[0.13, 0.13, 0.38, 16]} />
              <meshToonMaterial
                color={TOON_PALETTE.emerald}
                gradientMap={gradientMap}
                emissive={TOON_PALETTE.emerald}
                emissiveIntensity={0.65}
              />
              <Outlines thickness={0.025} color={TOON_PALETTE.ink} />
            </mesh>
            <mesh position={[0.42, 0.18, 0]}>
              <cylinderGeometry args={[0.13, 0.13, 0.38, 16]} />
              <meshToonMaterial
                color={TOON_PALETTE.emerald}
                gradientMap={gradientMap}
                emissive={TOON_PALETTE.emerald}
                emissiveIntensity={0.65}
              />
              <Outlines thickness={0.025} color={TOON_PALETTE.ink} />
            </mesh>
            <mesh position={[0, 0.36, 0]}>
              <torusGeometry args={[0.42, 0.13, 16, 28, Math.PI]} />
              <meshToonMaterial
                color={TOON_PALETTE.emerald}
                gradientMap={gradientMap}
                emissive={TOON_PALETTE.emerald}
                emissiveIntensity={0.65}
              />
              <Outlines thickness={0.025} color={TOON_PALETTE.ink} />
            </mesh>
          </group>
        </ToonBox>
      </group>

      {/* Isolated Back Legacy PHP 5/7 Warning Pedestal (Disconnected) */}
      <group position={[0.25, 0, -3.15]}>
        <ToonCylinder radiusTop={0.65} radiusBottom={0.74} height={0.24} position={[0, 0.12, 0]} color="slate" delayFrames={16} />
        <ToonCylinder
          radiusTop={0.46}
          radiusBottom={0.52}
          height={0.74}
          position={[0, 0.61, 0]}
          color="gold"
          emissive="gold"
          emissiveIntensity={0.34}
          delayFrames={18}
        />
      </group>

      {/* Converging Pipes -> Armored TLS Conduit */}
      <ToonPipe points={pipeLowerIn} color="cyan" radius={0.12} delayFrames={14} />
      <ToonPipe points={pipeUpperIn} color="coral" radius={0.12} delayFrames={16} />
      <ToonPipe points={pipeUnifiedTls} color="emerald" radius={0.18} opacity={0.62} delayFrames={18} />

      <ToonPacket points={pipeLowerIn} color="cyan" cycleFrames={40} phaseOffset={0.1} delayFrames={16} />
      <ToonPacket points={pipeUpperIn} color="coral" cycleFrames={40} phaseOffset={0.55} delayFrames={18} />
      <ToonPacket points={pipeUnifiedTls} color="emerald" radius={0.2} cycleFrames={36} phaseOffset={0.0} delayFrames={20} />
      <ToonPacket points={pipeUnifiedTls} color="emerald" radius={0.2} cycleFrames={36} phaseOffset={0.5} delayFrames={20} />
    </group>
  );
};

/**
 * Multi-engine `three_toon` wrapper combining `<ThreeToonStage>` with
 * lightweight 1–3 word floating 2D editorial HUD callouts respecting safe zones.
 */
export const ThreeWorldScene: React.FC<ThreeWorldSceneProps> = ({
  spec,
  durationInFrames,
  language,
  isVertical = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const defaultLabels: ThreeHudLabel[] = [
    {
      text: { en: 'AI GPU RACK', es: 'RACK GPU IA' },
      accent: 'emerald',
    },
    {
      text: { en: 'HBM STACK', es: 'MEMORIA HBM' },
      accent: 'blue',
    },
    {
      text: { en: '3D DATA FLOW', es: 'FLUJO 3D' },
      accent: 'amber',
    },
  ];

  const labels = spec?.hudLabels ?? defaultLabels;
  const kind = spec?.kind ?? 'gpu-rack-cluster';

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <ThreeToonStage
        durationInFrames={durationInFrames}
        cameraFrom={spec?.cameraFrom ?? [9.8, 7.4, 10.2]}
        cameraTo={spec?.cameraTo ?? [6.9, 5.2, 7.7]}
        lookAt={spec?.lookAt ?? [0, 0.35, 0.2]}
        isVertical={isVertical}
      >
        {kind === 'tls-padlock-gateway' ? (
          <TlsPadlockGatewayDiorama />
        ) : kind === 'tls-casefold-shield' ? (
          <TlsCasefoldShieldDiorama />
        ) : (
          <GpuRackClusterDiorama />
        )}
      </ThreeToonStage>

      {/* Minimalist 1–3 Word 2D HUD Pills (Safe-Zone Aware) */}
      <div
        style={
          isVertical
            ? {
                position: 'absolute',
                left: 48,
                right: 152,
                top: 295,
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 12,
                pointerEvents: 'none',
              }
            : {
                position: 'absolute',
                left: 48,
                top: 98,
                display: 'flex',
                gap: 14,
                pointerEvents: 'none',
              }
        }
      >
        {labels.map((lbl, idx) => {
          const pop = spring({
            frame: Math.max(0, frame - (16 + idx * 10)),
            fps,
            config: { damping: 14, stiffness: 185 },
          });
          const pal = THEME.accents[(lbl.accent ?? 'emerald') as AccentColor];
          return (
            <div
              key={lbl.text.en}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: isVertical ? '8px 16px' : '10px 20px',
                borderRadius: 999,
                backgroundColor: 'rgba(15, 17, 23, 0.82)',
                border: `1.5px solid ${pal.border}`,
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
                opacity: pop,
                transform: `translateY(${interpolate(pop, [0, 1], [12, 0])}px)`,
              }}
            >
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 999,
                  backgroundColor: pal.main,
                  boxShadow: `0 0 10px ${pal.main}`,
                }}
              />
              <span
                style={{
                  fontFamily: THEME.fonts.mono,
                  fontSize: isVertical ? 17 : 18,
                  fontWeight: 800,
                  letterSpacing: '0.06em',
                  color: THEME.ink,
                }}
              >
                {lbl.text[language]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
