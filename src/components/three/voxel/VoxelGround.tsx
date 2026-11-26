import React, { useEffect, useLayoutEffect, useMemo } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { resolveVoxelColorHex } from './voxCore';

export interface VoxelFloorZone {
  x: number;
  z: number;
  radius: number;
  color: string;
}

export interface VoxelGroundProps {
  size?: number;
  tileSize?: number;
  theme?: 'studio' | 'meadow';
  zones?: VoxelFloorZone[];
  fadeRadius?: number;
}

const MAX_ZONES = 12;

/**
 * Deterministic Tiled Voxel Baseplate Ground extracted from Geminisland's
 * `buildEndlessGrassMaterial` shader (`fwidth` anti-aliased seams, per-tile
 * deterministic hash variation, and color-coded shader zones).
 *
 * In `'studio'` mode (default), renders a dark editorial `#111622` Lego/voxel
 * baseplate with subtle glowing zone pads that blends radially into `#0F1117`.
 */
export const VoxelGround: React.FC<VoxelGroundProps> = ({
  size = 110,
  tileSize = 0.75,
  theme = 'studio',
  zones = [],
  fadeRadius = 42,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const { material, uniforms } = useMemo(() => {
    const zoneVecs: THREE.Vector4[] = [];
    const zoneCols: THREE.Color[] = [];
    for (let i = 0; i < MAX_ZONES; i++) {
      const z = zones[i];
      if (z) {
        zoneVecs.push(new THREE.Vector4(z.x, z.z, z.radius, 1));
        zoneCols.push(new THREE.Color(resolveVoxelColorHex(z.color)));
      } else {
        zoneVecs.push(new THREE.Vector4(0, 0, 0, 0));
        zoneCols.push(new THREE.Color('#38BDF8'));
      }
    }

    const u = {
      uTime: { value: 0 },
      uTileSize: { value: tileSize },
      uFadeRadius: { value: fadeRadius },
      uIsStudio: { value: theme === 'studio' ? 1.0 : 0.0 },
      uZones: { value: zoneVecs },
      uZoneColors: { value: zoneCols },
      uZoneCount: { value: Math.min(MAX_ZONES, zones.length) },
    };

    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: theme === 'studio' ? 0.78 : 0.88,
      metalness: theme === 'studio' ? 0.12 : 0.0,
      transparent: theme === 'studio',
      dithering: true,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 2,
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = u.uTime;
      shader.uniforms.uTileSize = u.uTileSize;
      shader.uniforms.uFadeRadius = u.uFadeRadius;
      shader.uniforms.uIsStudio = u.uIsStudio;
      shader.uniforms.uZones = u.uZones;
      shader.uniforms.uZoneColors = u.uZoneColors;
      shader.uniforms.uZoneCount = u.uZoneCount;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vWorldPos;`
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uTime;
          uniform float uTileSize;
          uniform float uFadeRadius;
          uniform float uIsStudio;
          uniform vec4 uZones[${MAX_ZONES}];
          uniform vec3 uZoneColors[${MAX_ZONES}];
          uniform int uZoneCount;
          varying vec3 vWorldPos;

          vec3 srgb2lin(float r, float g, float b) {
            return pow(vec3(r, g, b) / 255.0, vec3(2.2));
          }
          float vHash(vec2 p) {
            vec2 q = fract(p * vec2(123.34, 456.21));
            q += dot(q, q + 45.32);
            return fract(q.x * q.y);
          }
          float vNoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 f2 = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(vHash(i + vec2(0.0, 0.0)), vHash(i + vec2(1.0, 0.0)), f2.x),
              mix(vHash(i + vec2(0.0, 1.0)), vHash(i + vec2(1.0, 1.0)), f2.x),
              f2.y
            );
          }`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec2 wp = vWorldPos.xz;
          vec2 tileCoord = wp / max(0.2, uTileSize);
          vec2 cell = floor(tileCoord);
          vec2 cellUv = fract(tileCoord);
          vec2 cellCenter = (cell + 0.5) * uTileSize;

          float tilePx = max(fwidth(tileCoord.x), fwidth(tileCoord.y));
          float tileDetail = 1.0 - smoothstep(0.05, 0.22, tilePx);
          float cellH = vHash(cell);
          float cellH2 = vHash(cell + vec2(37.2, -91.7));
          vec2 macroBlock = floor(cell * 0.25);
          float checker = mod(macroBlock.x + macroBlock.y, 2.0);
          float macroN = vNoise(wp * 0.08);

          vec3 baseCol;
          if (uIsStudio > 0.5) {
            vec3 sDeep = srgb2lin(17.0, 22.0, 33.0);
            vec3 sMid  = srgb2lin(24.0, 31.0, 46.0);
            vec3 sHi   = srgb2lin(32.0, 41.0, 60.0);
            baseCol = mix(sDeep, sMid, smoothstep(0.25, 0.78, macroN));
            baseCol = mix(baseCol, sHi, checker * 0.28);
          } else {
            vec3 gDeep = srgb2lin(103.0, 174.0, 74.0);
            vec3 gBase = srgb2lin(116.0, 187.0, 84.0);
            vec3 gSun  = srgb2lin(140.0, 207.0, 103.0);
            baseCol = mix(gDeep, gBase, smoothstep(0.2, 0.7, macroN));
            baseCol = mix(baseCol, gSun, checker * 0.18);
          }

          float zoneEmit = 0.0;
          vec3 zoneEmitCol = vec3(0.0);
          float borderWarp = (vNoise(cellCenter * 0.35) - 0.5) * 0.85;

          for (int i = 0; i < ${MAX_ZONES}; i++) {
            if (i >= uZoneCount) break;
            vec4 zn = uZones[i];
            float d = length(cellCenter - zn.xy) + borderWarp;
            float w = 1.0 - smoothstep(zn.z * 0.76, zn.z * 1.02, d);
            if (w > 0.01) {
              vec3 zc = uZoneColors[i];
              float ringDist = abs(d - zn.z * 0.86);
              float ringMask = (1.0 - smoothstep(0.18, 0.52, ringDist)) * w;
              baseCol = mix(baseCol, zc * (uIsStudio > 0.5 ? 0.32 : 0.75), w * 0.65);
              if (ringMask > 0.02) {
                float pulse = 0.78 + 0.22 * sin(uTime * 3.2 + cellH * 4.0);
                zoneEmit = max(zoneEmit, ringMask * 0.55 * pulse);
                zoneEmitCol = max(zoneEmitCol, zc);
              }
            }
          }

          float blockTone = (floor(cellH * 4.0) / 3.0 - 0.5) * 0.085;
          baseCol *= 1.0 + blockTone * tileDetail;

          vec2 edgeDist = min(cellUv, 1.0 - cellUv);
          float minEdge = min(edgeDist.x, edgeDist.y);
          float seamW = max(0.045, tilePx * 1.35);
          float seam = smoothstep(0.0, seamW, minEdge);
          baseCol *= mix(1.0 - (uIsStudio > 0.5 ? 0.34 : 0.12) * tileDetail, 1.0, seam);

          float topLip = (1.0 - smoothstep(0.0, 0.15, cellUv.y)) * seam;
          baseCol += baseCol * topLip * 0.06 * tileDetail;

          // Subtle center Lego stud dot hint on studio baseplate tiles
          if (uIsStudio > 0.5 && tileDetail > 0.05) {
            float studD = length(cellUv - vec2(0.5, 0.5));
            float studRing = smoothstep(0.28, 0.22, studD) - smoothstep(0.19, 0.14, studD);
            baseCol += vec3(0.035, 0.048, 0.072) * studRing * tileDetail;
            if (cellH2 > 0.965 && zoneEmit < 0.05) {
              baseCol += vec3(0.02, 0.04, 0.06) * tileDetail;
            }
          }

          diffuseColor.rgb = baseCol;

          if (uIsStudio > 0.5) {
            float rDist = length(wp);
            float alphaFade = 1.0 - smoothstep(uFadeRadius * 0.58, uFadeRadius, rDist);
            diffuseColor.a *= alphaFade;
          }`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          if (zoneEmit > 0.01) {
            totalEmissiveRadiance += zoneEmitCol * zoneEmit;
          }`
        );
    };

    mat.customProgramCacheKey = () => `voxel-ground-${theme}-v1`;
    return { material: mat, uniforms: u };
  }, [theme, tileSize, fadeRadius, zones]);

  const applyTime = () => {
    uniforms.uTime.value = t;
  };
  applyTime();
  useLayoutEffect(() => {
    applyTime();
  });

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0, 0]}
      receiveShadow
      material={material}
    >
      <planeGeometry args={[size, size, 1, 1]} />
    </mesh>
  );
};
