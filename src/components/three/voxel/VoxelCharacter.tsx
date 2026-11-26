import React, { useEffect, useMemo } from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { getCharacterPreset } from '../../../characters/registry';
import {
  applyOps,
  buildVoxelGeometry,
  getVoxelMaterialForLayer,
  hashCoords,
  Vox,
  type VoxelOp,
} from './voxCore';

export const VOXEL_AVATAR_OPTIONS = {
  skinColors: [
    '#fae0cb',
    '#f4cba6',
    '#eab586',
    '#d99866',
    '#c27d4c',
    '#9e5e36',
    '#764226',
    '#c5d3de', // robot chrome
    '#8fe0be', // voxel mint
  ],
  hairStyles: [
    'short',
    'spiky',
    'parted',
    'pompadour',
    'long',
    'ponytail',
    'buns',
    'curly',
    'mohawk',
    'bob',
    'none',
  ] as const,
  hairColors: [
    '#242024',
    '#4a3121',
    '#7a4b2a',
    '#c9823b',
    '#e8c468',
    '#d8dce3',
    '#38BDF8',
    '#76B900',
  ],
  hatStyles: [
    'none',
    'cap',
    'beanie',
    'hard_hat',
    'headphones',
    'crown',
    'wizard',
    'beret',
  ] as const,
  hatColors: [
    '#FBBF24',
    '#38BDF8',
    '#76B900',
    '#F43F5E',
    '#E2E8F0',
    '#2d323b',
  ],
  eyeStyles: [
    'classic',
    'happy',
    'wink',
    'shades',
    'glasses',
    'visor',
    'starry',
  ] as const,
  facialHairs: ['none', 'stubble', 'goatee', 'beard', 'mustache'] as const,
  accessories: [
    'none',
    'backpack',
    'cape',
    'scarf',
    'jetpack',
  ] as const,
  accessoryColors: [
    '#38BDF8',
    '#76B900',
    '#FBBF24',
    '#F43F5E',
    '#2d323b',
  ],
  topStyles: [
    'tee',
    'hoodie',
    'jacket',
    'leather_jacket',
    'turtleneck',
    'overalls',
    'striped',
    'suit',
  ] as const,
  topColors: [
    '#38BDF8',
    '#76B900',
    '#FBBF24',
    '#F43F5E',
    '#4c82d4',
    '#2d323b',
    '#E2E8F0',
  ],
  bottomStyles: ['jeans', 'shorts', 'cuffed', 'cargo'] as const,
  bottomColors: ['#1E293B', '#364d73', '#2b303a', '#3d6b5e'],
  shoeColors: ['#181a20', '#fcfaf5', '#38BDF8', '#76B900', '#FBBF24'],
} as const;

export interface VoxelAppearance {
  skin: string;
  hairStyle: (typeof VOXEL_AVATAR_OPTIONS.hairStyles)[number];
  hairColor: string;
  hatStyle: (typeof VOXEL_AVATAR_OPTIONS.hatStyles)[number];
  hatColor: string;
  eyeStyle: (typeof VOXEL_AVATAR_OPTIONS.eyeStyles)[number];
  glassesColor?: string;
  facialHair?: (typeof VOXEL_AVATAR_OPTIONS.facialHairs)[number];
  accessory: (typeof VOXEL_AVATAR_OPTIONS.accessories)[number];
  accessoryColor: string;
  topStyle: (typeof VOXEL_AVATAR_OPTIONS.topStyles)[number];
  topColor: string;
  bottomStyle: (typeof VOXEL_AVATAR_OPTIONS.bottomStyles)[number];
  bottomColor: string;
  shoeColor: string;
  customHeadOps?: VoxelOp[];
  customTorsoOps?: VoxelOp[];
}

function pickDet<T>(arr: readonly T[], seed: number, salt: number): T {
  const h = hashCoords(seed, salt, seed * 7 + salt, 913);
  return arr[Math.floor(h * arr.length) % arr.length];
}

/**
 * 100% deterministic avatar generator replacing Geminisland's `Math.random()`.
 */
export function deterministicAppearance(
  seed = 1,
  overrides: Partial<VoxelAppearance> = {}
): VoxelAppearance {
  const base: VoxelAppearance = {
    skin: pickDet(VOXEL_AVATAR_OPTIONS.skinColors, seed, 1),
    hairStyle: pickDet(VOXEL_AVATAR_OPTIONS.hairStyles, seed, 2),
    hairColor: pickDet(VOXEL_AVATAR_OPTIONS.hairColors, seed, 3),
    hatStyle: pickDet(VOXEL_AVATAR_OPTIONS.hatStyles, seed, 4),
    hatColor: pickDet(VOXEL_AVATAR_OPTIONS.hatColors, seed, 5),
    eyeStyle: pickDet(VOXEL_AVATAR_OPTIONS.eyeStyles, seed, 6),
    glassesColor: '#2c313b',
    facialHair: 'none',
    accessory: pickDet(VOXEL_AVATAR_OPTIONS.accessories, seed, 7),
    accessoryColor: pickDet(VOXEL_AVATAR_OPTIONS.accessoryColors, seed, 8),
    topStyle: pickDet(VOXEL_AVATAR_OPTIONS.topStyles, seed, 9),
    topColor: pickDet(VOXEL_AVATAR_OPTIONS.topColors, seed, 10),
    bottomStyle: pickDet(VOXEL_AVATAR_OPTIONS.bottomStyles, seed, 11),
    bottomColor: pickDet(VOXEL_AVATAR_OPTIONS.bottomColors, seed, 12),
    shoeColor: pickDet(VOXEL_AVATAR_OPTIONS.shoeColors, seed, 13),
  };
  return { ...base, ...overrides };
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.startsWith('#') ? hex.slice(1) : hex;
  const n = parseInt(h, 16);
  if (Number.isNaN(n)) return [220, 210, 200];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    ((1 << 24) | (clamp(r) << 16) | (clamp(g) << 8) | clamp(b))
      .toString(16)
      .slice(1)
  );
}

function shadeHex(hex: string, factor: number): string {
  const [r, g, b] = hexToRgb(hex);
  return rgbToHex(r * factor, g * factor, b * factor);
}

function mixHex(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

const FULL_COVER_HATS = new Set(['cap', 'beanie', 'wizard', 'hard_hat', 'beret']);

function sculptTorsoVox(a: VoxelAppearance): Vox {
  const v = new Vox(311);
  const top = a.topColor;
  const topDark = shadeHex(top, 0.82);
  const topLight = shadeHex(top, 1.18);
  const acc = a.accessoryColor;
  const accDark = shadeHex(acc, 0.8);
  const accLight = shadeHex(acc, 1.16);
  const skinNeck = shadeHex(a.skin, 0.92);
  const bottom = a.bottomColor;

  v.box(-4, 0, -2, 4, 10, 3, top);
  v.box(-4, 0, -2, 4, 1, 3, topDark);

  if (a.topStyle === 'tee') {
    v.box(-2, 9, 1, 2, 10, 3, shadeHex(top, 0.88));
    v.box(-1, 9, 2, 1, 10, 3, skinNeck);
  } else if (a.topStyle === 'turtleneck') {
    v.box(-2, 9, -1, 2, 11, 2, topLight);
    v.box(-3, 8, 2, 3, 10, 3, topDark);
  } else if (a.topStyle === 'hoodie') {
    v.box(-3, 1, 2, 3, 4, 3, topDark);
    v.box(-2, 6, 2, -1, 9, 3, '#fcfaf5');
    v.box(1, 6, 2, 2, 9, 3, '#fcfaf5');
    v.box(-3, 8, -4, 3, 10, -1, topDark);
    v.box(-2, 9, -3, 2, 10, -1, topLight);
  } else if (a.topStyle === 'jacket') {
    v.box(-2, 1, 2, 2, 10, 3, '#f7f3e8');
    v.box(-4, 0, 2, -1, 10, 3, top);
    v.box(1, 0, 2, 4, 10, 3, top);
    v.box(-2, 6, 2, -1, 10, 3, topDark);
    v.box(1, 6, 2, 2, 10, 3, topDark);
    v.box(0, 1, 2, 1, 9, 3, '#b4c0cc');
  } else if (a.topStyle === 'leather_jacket') {
    const sheen = shadeHex(top, 1.38);
    // Inner dark crewneck tee + subtle collarbone
    v.box(-2, 1, 2, 2, 10, 3, '#12141a');
    v.box(-1, 9, 2, 1, 10, 3, skinNeck);
    // Jacket panels + notched leather lapels + diagonal silver zip
    v.box(-4, 0, 2, -1, 10, 3, top);
    v.box(1, 0, 2, 4, 10, 3, top);
    v.box(-3, 6, 2, -1, 10, 3, sheen);
    v.box(1, 6, 2, 3, 10, 3, sheen);
    v.box(-4, 9, -2, -2, 10, 3, sheen);
    v.box(2, 9, -2, 4, 10, 3, sheen);
    v.box(1, 1, 2, 2, 8, 3, '#c5ccd4');
    v.put(-3, 5, 2, '#94a3b8');
  } else if (a.topStyle === 'overalls') {
    const shirtUnder = top.toLowerCase() === bottom.toLowerCase() ? '#fcfaf5' : top;
    v.box(-4, 4, -2, 4, 10, 3, shirtUnder);
    v.box(-4, 0, -2, 4, 4, 3, bottom);
    v.box(-3, 4, 2, 3, 8, 3, bottom);
    v.box(-3, 7, -2, -2, 10, 3, bottom);
    v.box(2, 7, -2, 3, 10, 3, bottom);
    v.put(-3, 7, 2, '#f4c44e');
    v.put(2, 7, 2, '#f4c44e');
  } else if (a.topStyle === 'striped') {
    const stripeAlt = top === '#fcfaf5' ? '#2f5696' : '#fcfaf5';
    for (let y = 1; y < 9; y += 2) {
      v.box(-4, y, -2, 4, y + 1, 3, stripeAlt);
    }
    v.box(-2, 9, 1, 2, 10, 3, topDark);
  } else if (a.topStyle === 'suit') {
    v.box(-2, 3, 2, 2, 10, 3, '#fcfaf5');
    v.box(-1, 3, 2, 1, 9, 3, '#be3438');
    v.box(-4, 0, 2, -2, 10, 3, top);
    v.box(2, 0, 2, 4, 10, 3, top);
    v.box(-2, 0, 2, 2, 3, 3, top);
  }

  if (a.accessory === 'backpack') {
    v.box(-3, 2, -6, 3, 9, -2, acc);
    v.box(-3, 6, -6, 3, 9, -2, accLight);
    v.box(-2, 2, -7, 2, 5, -6, accDark);
    v.put(0, 6, -6, '#f4c44e');
    v.box(-4, 4, 2, -3, 10, 3, accDark);
    v.box(3, 4, 2, 4, 10, 3, accDark);
  } else if (a.accessory === 'cape') {
    v.box(-4, 9, -3, 4, 10, 3, accDark);
    v.box(-4, 3, -4, 4, 9, -2, acc);
    v.box(-5, -4, -4, 5, 3, -2, acc);
  } else if (a.accessory === 'scarf') {
    v.box(-4, 8, -3, 4, 10, 3, acc);
    v.box(1, 3, 2, 3, 9, 3, acc);
  } else if (a.accessory === 'jetpack') {
    v.box(-4, 3, -6, -1, 9, -2, acc);
    v.box(1, 3, -6, 4, 9, -2, acc);
    v.box(-1, 4, -5, 1, 8, -2, '#b4c0cc');
    v.box(-3, 1, -5, -2, 2, -3, '#ff7426', 1.35);
    v.box(2, 1, -5, 3, 2, -3, '#ff7426', 1.35);
  }

  if (a.customTorsoOps && a.customTorsoOps.length > 0) {
    applyOps(v, a.customTorsoOps);
  }

  return v;
}

function sculptHeadVox(a: VoxelAppearance): Vox {
  const v = new Vox(419);
  const skin = a.skin;
  const [sr, sg, sb] = hexToRgb(skin);
  const skinLum = (0.2126 * sr + 0.7152 * sg + 0.0722 * sb) / 255;
  const skinWarm = mixHex(skin, '#e86e62', skinLum < 0.36 ? 0.28 : 0.22);
  const hair = a.hairColor;
  const hairLight = shadeHex(hair, 1.14);
  const hairDark = shadeHex(hair, 0.82);
  const hat = a.hatColor;
  const hatDark = shadeHex(hat, 0.8);
  const hatLight = shadeHex(hat, 1.16);

  v.box(-2, -1, -2, 2, 0, 1, shadeHex(skin, 0.92));
  v.box(-4, 0, -4, 4, 8, 4, skin);
  v.box(-5, 2, -1, -4, 5, 1, skinWarm);
  v.box(4, 2, -1, 5, 5, 1, skinWarm);

  const fullCover = FULL_COVER_HATS.has(a.hatStyle);
  const topCrownHat = a.hatStyle === 'crown';
  const hasHeadphones = a.hatStyle === 'headphones';

  if (a.hairStyle !== 'none') {
    const capTopY = fullCover ? 7 : 9;
    if (a.hairStyle === 'mohawk') {
      v.box(-1, 3, -5, 1, 8, -4, hair);
      v.box(-1, 7, -4, 1, capTopY, 4, hair);
      if (!fullCover && !topCrownHat && !hasHeadphones) {
        v.box(-1, 8, -4, 1, 12, 4, hair);
        v.box(-1, 11, -3, 1, 13, 3, hairLight);
      }
    } else {
      v.box(-4, 6, -5, 4, capTopY, 2, hair);
      v.box(-4, 7, 2, 4, capTopY, 4, hair);
      v.box(-5, 4, -4, -4, capTopY - 1, 2, hair);
      v.box(4, 4, -4, 5, capTopY - 1, 2, hair);
      v.box(-4, 2, -5, 4, 6, -4, hairDark);

      if (a.hairStyle === 'short' && !fullCover) {
        v.box(-4, 8, -4, 4, 9, 4, hairLight);
        v.box(-3, 7, 3, 3, 8, 5, hair);
      } else if (a.hairStyle === 'parted' && !fullCover) {
        v.box(-4, 7, 3, 1, 9, 5, hairLight);
        v.box(2, 7, 3, 4, 8, 5, hair);
        v.box(-4, 8, -4, 2, 10, 4, hairLight);
        v.box(2, 8, -4, 4, 9, 4, hair);
      } else if (a.hairStyle === 'pompadour' && !fullCover) {
        // Sculpted swept-over pompadour crest with forward wave overhang
        v.box(-4, 8, -4, 4, 10, 4, hair);
        v.box(-4, 7, 3, 4, 9, 5, hair);
        v.box(-3, 8, 4, 4, 10, 6, hairLight);
        v.box(-2, 10, -2, 4, 11, 5, hairLight);
        v.put(-4, 7, 5, hair);
      } else if (a.hairStyle === 'spiky' && !fullCover && !topCrownHat) {
        v.box(-3, 8, -3, 3, 10, 3, hair);
        v.box(-3, 10, 1, -1, 11, 3, hairLight);
        v.box(1, 10, -1, 3, 11, 2, hairLight);
      } else if (a.hairStyle === 'long') {
        v.box(-4, -3, -5, 4, 6, -4, hair);
        v.box(-5, -2, -4, -4, 6, 3, hair);
        v.box(4, -2, -4, 5, 6, 3, hair);
        if (!fullCover) {
          v.box(-4, 7, 3, 4, 8, 5, hair);
          v.box(-4, 8, -4, 4, 10, 4, hairLight);
        }
      } else if (a.hairStyle === 'buns' && !fullCover && !hasHeadphones) {
        v.box(-6, 7, -2, -3, 11, 1, hairLight);
        v.box(3, 7, -2, 6, 11, 1, hairLight);
      } else if (a.hairStyle === 'curly' && !fullCover) {
        v.box(-5, 7, -5, 5, 10, 4, hair);
        v.box(-4, 10, -4, 4, 11, 3, hairLight);
      } else if (a.hairStyle === 'bob') {
        v.box(-5, 1, -4, -4, 7, 3, hair);
        v.box(4, 1, -4, 5, 7, 3, hair);
        if (!fullCover) {
          v.box(-4, 7, 3, 4, 8, 5, hairLight);
          v.box(-4, 8, -4, 4, 10, 4, hairLight);
        }
      } else if (!fullCover) {
        v.box(-4, 8, -4, 4, 9, 4, hairLight);
      }
    }
  }

  if (a.hatStyle === 'cap') {
    v.box(-4, 7, -4, 4, 10, 4, hat);
    v.box(-3, 10, -3, 3, 11, 3, hatLight);
    v.box(-4, 7, 4, 4, 8, 7, hatDark);
  } else if (a.hatStyle === 'beanie') {
    v.box(-5, 7, -5, 5, 9, 5, hatDark);
    v.box(-4, 9, -4, 4, 11, 4, hat);
    v.box(-1, 11, -1, 1, 13, 1, '#fcfaf5');
  } else if (a.hatStyle === 'wizard') {
    v.cylinderAxis('y', 0, 0, 7, 8, 6.8, hatDark);
    v.cylinderAxis('y', 0, 0, 8, 9, 4.5, '#f4c44e');
    v.cone(0, 9, 16, 0, 4.2, 0.7, hat);
  } else if (a.hatStyle === 'crown') {
    v.box(-4, 8, -4, 4, 10, 4, '#f4c44e');
    v.clear(-3, 9, -3, 3, 12, 3);
    for (const x of [-4, -1, 3]) {
      v.put(x, 10, 3, '#f4c44e');
      v.put(x, 10, -4, '#f4c44e');
    }
  } else if (a.hatStyle === 'headphones') {
    v.box(-5, 8, -1, 5, 10, 1, '#2d323b');
    v.box(-6, 4, -1, -5, 9, 1, '#2d323b');
    v.box(5, 4, -1, 6, 9, 1, '#2d323b');
    v.box(-7, 1, -2, -5, 6, 2, hat);
    v.box(5, 1, -2, 7, 6, 2, hat);
  } else if (a.hatStyle === 'hard_hat') {
    v.box(-5, 7, -5, 5, 9, 5, hat);
    v.box(-4, 9, -4, 4, 11, 4, hatLight);
    v.box(-1, 9, -4, 1, 12, 5, hat);
    v.box(-4, 7, 5, 4, 8, 6, hatDark);
    v.box(-1, 8, 4, 1, 10, 6, '#ffe29a', 1.1);
  } else if (a.hatStyle === 'beret') {
    v.box(-4, 7, -4, 4, 8, 4, hatDark);
    v.box(-5, 8, -4, 4, 10, 4, hat);
  }

  // Facial Hair (sculpted before eyes & mouth so smile/eyes remain legible)
  const beardCol = a.hairStyle === 'none' ? shadeHex(skin, 0.65) : hairDark;
  const stubbleCol = mixHex(skin, beardCol, 0.42);
  if (a.facialHair === 'stubble') {
    v.box(-4, 0, 3, 4, 2, 4, stubbleCol);
    v.box(-4, 0, 0, -3, 3, 3, stubbleCol);
    v.box(3, 0, 0, 4, 3, 3, stubbleCol);
  } else if (a.facialHair === 'mustache') {
    v.box(-2, 2, 3, 2, 3, 4, beardCol);
  } else if (a.facialHair === 'goatee') {
    v.box(-2, 0, 3, 2, 3, 4, beardCol);
  } else if (a.facialHair === 'beard') {
    v.box(-4, 0, 3, 4, 3, 4, beardCol);
    v.box(-5, 0, -1, -4, 4, 3, beardCol);
    v.box(4, 0, -1, 5, 4, 3, beardCol);
  }

  // Facial features sculpted last
  const darkEye = '#12141c';
  const whiteEye = '#ffffff';
  const mouthCol = skinLum < 0.34 ? '#100a0e' : '#26141a';
  const browCol = shadeHex(a.hairStyle === 'none' ? skin : hair, 0.72);
  const frameCol = a.glassesColor ?? '#2c313b';

  v.put(-4, 3, 3, skinWarm);
  v.put(3, 3, 3, skinWarm);

  if (a.eyeStyle === 'visor') {
    v.box(-5, 4, 2, 5, 6, 5, '#232730');
    v.box(-4, 4, 4, 4, 6, 5, '#38BDF8', 1.25);
    v.box(-2, 1, 3, 2, 2, 4, mouthCol);
  } else if (a.eyeStyle === 'shades') {
    v.box(-4, 5, 4, 4, 6, 5, '#15171d');
    v.box(-4, 4, 4, -1, 6, 5, '#232730');
    v.box(1, 4, 4, 4, 6, 5, '#232730');
    v.put(-3, 5, 4, '#6fb7f0');
    v.put(2, 5, 4, '#6fb7f0');
    v.box(-2, 1, 3, 2, 2, 4, mouthCol);
  } else if (a.eyeStyle === 'glasses') {
    // 2x2 eyes on face + 3D glasses frames and side temples
    v.box(-3, 4, 3, -2, 6, 4, whiteEye);
    v.box(-2, 4, 3, -1, 6, 4, darkEye);
    v.box(1, 4, 3, 2, 6, 4, darkEye);
    v.box(2, 4, 3, 3, 6, 4, whiteEye);
    v.box(-4, 6, 4, -1, 7, 5, frameCol);
    v.box(1, 6, 4, 4, 7, 5, frameCol);
    v.box(-1, 5, 4, 1, 6, 5, frameCol);
    v.box(-4, 4, 4, -3, 6, 5, frameCol);
    v.box(3, 4, 4, 4, 6, 5, frameCol);
    v.box(-5, 5, 0, -4, 6, 5, frameCol);
    v.box(4, 5, 0, 5, 6, 5, frameCol);
    v.box(-2, 1, 3, 2, 2, 4, mouthCol);
  } else if (a.eyeStyle === 'happy') {
    v.box(-3, 5, 3, -1, 6, 4, darkEye);
    v.box(1, 5, 3, 3, 6, 4, darkEye);
    v.box(-2, 2, 3, 2, 3, 4, whiteEye);
    v.box(-2, 1, 3, 2, 2, 4, mouthCol);
  } else if (a.eyeStyle === 'wink') {
    v.box(-3, 6, 3, -1, 7, 4, browCol);
    v.box(-3, 4, 3, -1, 5, 4, darkEye);
    v.box(1, 6, 3, 3, 7, 4, browCol);
    v.box(1, 4, 3, 2, 6, 4, darkEye);
    v.box(2, 4, 3, 3, 6, 4, whiteEye);
    v.box(-2, 1, 3, 2, 2, 4, mouthCol);
    v.put(1, 2, 3, whiteEye);
  } else if (a.eyeStyle === 'starry') {
    v.box(-3, 6, 3, -1, 7, 4, browCol);
    v.box(1, 6, 3, 3, 7, 4, browCol);
    v.box(-3, 4, 3, -1, 6, 4, '#1b1f33');
    v.box(1, 4, 3, 3, 6, 4, '#1b1f33');
    v.put(-2, 5, 3, '#f6d55c', 0.9);
    v.put(-3, 4, 3, whiteEye, 0.85);
    v.put(1, 5, 3, '#f6d55c', 0.9);
    v.put(2, 4, 3, whiteEye, 0.85);
    v.box(-2, 2, 3, 2, 3, 4, whiteEye);
    v.box(-2, 1, 3, 2, 2, 4, mouthCol);
  } else {
    v.box(-3, 6, 3, -1, 7, 4, browCol);
    v.box(1, 6, 3, 3, 7, 4, browCol);
    v.box(-3, 4, 3, -2, 6, 4, whiteEye);
    v.box(-2, 4, 3, -1, 6, 4, darkEye);
    v.box(1, 4, 3, 2, 6, 4, darkEye);
    v.box(2, 4, 3, 3, 6, 4, whiteEye);
    v.box(-2, 1, 3, 2, 2, 4, mouthCol);
  }

  if (a.customHeadOps && a.customHeadOps.length > 0) {
    applyOps(v, a.customHeadOps);
  }

  return v;
}

function sculptArmVox(a: VoxelAppearance, isLeft: boolean): Vox {
  const v = new Vox(isLeft ? 503 : 509);
  const top = a.topColor;
  const topDark = shadeHex(top, 0.84);
  const x0 = isLeft ? -1 : -2;
  const x1 = isLeft ? 2 : 1;
  v.box(x0, -5, -1, x1, 1, 2, top);
  v.box(x0, -6, -1, x1, -5, 2, topDark);
  v.box(x0, -8, -1, x1, -6, 2, a.skin);
  return v;
}

function sculptLegVox(a: VoxelAppearance, isLeft: boolean): Vox {
  const v = new Vox(isLeft ? 607 : 613);
  const pants = a.bottomColor;
  const pantsDark = shadeHex(pants, 0.84);
  const shoe = a.shoeColor;
  const shoeSole = shoe === '#fcfaf5' ? '#2d323b' : '#f2eadb';
  v.box(-1, -6, -2, 2, 0, 2, pants);
  v.box(-1, -1, -2, 2, 0, 2, pantsDark);
  v.box(-1, -7, -2, 2, -5, 3, shoe);
  v.put(0, -6, 2, '#fcfaf5');
  v.box(-1, -8, -2, 2, -7, 4, shoeSole);
  return v;
}

export type VoxelCharacterAnim = 'idle' | 'walk' | 'run' | 'wave' | 'sit' | 'jump';

export interface VoxelCharacterProps {
  /** Optional preset ID from `src/characters/*.json` (e.g. 'jensen-huang') */
  preset?: string;
  seed?: number;
  appearance?: Partial<VoxelAppearance>;
  /** Static position when `waypoints` is not provided */
  position?: [number, number, number];
  /** Static yaw (radians) when `waypoints` is not provided */
  yaw?: number;
  /** Optional spline waypoints for deterministic walking/running paths */
  waypoints?: Array<[number, number, number]>;
  closedPath?: boolean;
  anim?: VoxelCharacterAnim;
  /** World units per second along waypoints (or gait speed factor) */
  speed?: number;
  /** Normalized phase offset [0..1] along the path */
  phaseOffset?: number;
  scale?: number;
  delayFrames?: number;
}

/**
 * Articulated Geminisland Micro-Voxel Character driven 100% deterministically
 * by Remotion's `useCurrentFrame()` and `fps` (zero `useFrame` or `dt` accumulation).
 */
export const VoxelCharacter: React.FC<VoxelCharacterProps> = ({
  preset,
  seed = 1,
  appearance,
  position = [0, 0, 0],
  yaw = 0,
  waypoints,
  closedPath = true,
  anim = 'walk',
  speed = 2.6,
  phaseOffset = 0,
  scale = 0.145,
  delayFrames = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const resolvedAppearance = useMemo(() => {
    const presetEntry = getCharacterPreset(preset);
    const mergedOverrides: Partial<VoxelAppearance> = {
      ...(presetEntry?.appearance ?? {}),
      ...(appearance ?? {}),
    };
    return deterministicAppearance(presetEntry?.seed ?? seed, mergedOverrides);
  }, [preset, seed, appearance]);

  const s = scale;
  const vs = s * 0.5;

  const geos = useMemo(() => {
    return {
      torso: buildVoxelGeometry(sculptTorsoVox(resolvedAppearance), { scale: vs }),
      head: buildVoxelGeometry(sculptHeadVox(resolvedAppearance), { scale: vs }),
      leftArm: buildVoxelGeometry(sculptArmVox(resolvedAppearance, true), { scale: vs }),
      rightArm: buildVoxelGeometry(sculptArmVox(resolvedAppearance, false), { scale: vs }),
      leftLeg: buildVoxelGeometry(sculptLegVox(resolvedAppearance, true), { scale: vs }),
      rightLeg: buildVoxelGeometry(sculptLegVox(resolvedAppearance, false), { scale: vs }),
    };
  }, [resolvedAppearance, vs]);

  useEffect(() => {
    return () => {
      geos.torso.dispose();
      geos.head.dispose();
      geos.leftArm.dispose();
      geos.rightArm.dispose();
      geos.leftLeg.dispose();
      geos.rightLeg.dispose();
    };
  }, [geos]);

  const curve = useMemo(() => {
    if (!waypoints || waypoints.length < 2) return null;
    return new THREE.CatmullRomCurve3(
      waypoints.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      closedPath,
      'centripetal',
      0.5
    );
  }, [waypoints, closedPath]);

  const curveLen = useMemo(() => (curve ? Math.max(0.5, curve.getLength()) : 1), [curve]);

  const mat0 = useMemo(() => getVoxelMaterialForLayer(0), []);
  const mat1 = useMemo(() => getVoxelMaterialForLayer(1), []);
  const mat2 = useMemo(() => getVoxelMaterialForLayer(2), []);
  const mat3 = useMemo(() => getVoxelMaterialForLayer(3), []);

  const enter = spring({
    frame: Math.max(0, frame - delayFrames),
    fps,
    config: { damping: 12, stiffness: 185 },
  });

  if (frame < delayFrames || enter <= 0.01) return null;

  const t = Math.max(0, frame - delayFrames) / fps;

  let curPos = position;
  let curYaw = yaw;
  const hasPath = Boolean(curve);

  if (curve) {
    const rawU = (t * speed) / curveLen + phaseOffset;
    const u = closedPath
      ? ((rawU % 1) + 1) % 1
      : Math.max(0.002, Math.min(0.998, rawU));
    const pt = curve.getPointAt(u);
    const tan = curve.getTangentAt(u);
    curPos = [pt.x, pt.y, pt.z];
    curYaw = Math.atan2(tan.x, tan.z);
  }

  const effectiveAnim: VoxelCharacterAnim = hasPath && anim === 'idle' ? 'walk' : anim;
  const effSpeed =
    effectiveAnim === 'run'
      ? Math.max(speed, 4.2)
      : effectiveAnim === 'walk'
        ? Math.max(speed, 2.2)
        : 0;

  const gaitPhase = t * (6.8 + effSpeed * 0.85) + phaseOffset * Math.PI * 2;

  let bodyLift = 0;
  let torsoRx = 0;
  let leftLegRx = 0;
  let rightLegRx = 0;
  let leftArmRx = 0;
  let leftArmRz = 0.05;
  let rightArmRx = 0;
  let rightArmRy = 0;
  let rightArmRz = -0.05;
  let headRy = 0;

  if (effectiveAnim === 'walk' || effectiveAnim === 'run') {
    const isRun = effectiveAnim === 'run';
    const amp = isRun ? 0.85 : 0.62;
    const sw = Math.sin(gaitPhase);
    leftLegRx = sw * amp;
    rightLegRx = -sw * amp;
    leftArmRx = -sw * amp * (isRun ? 0.95 : 0.8);
    rightArmRx = sw * amp * (isRun ? 0.95 : 0.8);
    torsoRx = isRun ? 0.09 : 0.03;
    bodyLift = Math.abs(Math.cos(gaitPhase)) * (isRun ? 0.065 : 0.04);
  } else if (effectiveAnim === 'wave') {
    const waveOsc = Math.sin(t * 10.5 + phaseOffset * 4);
    rightArmRx = -2.45;
    rightArmRy = 0.2;
    rightArmRz = -0.28 + waveOsc * 0.34;
    bodyLift = Math.sin(t * 2.4) * 0.015;
    headRy = Math.sin(t * 2.0 + phaseOffset) * 0.16;
  } else if (effectiveAnim === 'jump') {
    const hop = Math.abs(Math.sin(t * 4.2 + phaseOffset * 3));
    bodyLift = interpolate(hop, [0, 1], [0, 0.45], { easing: Easing.out(Easing.quad) });
    leftLegRx = -0.45 * hop;
    rightLegRx = 0.3 * hop;
    leftArmRx = -0.9 * hop;
    rightArmRx = -0.9 * hop;
  } else if (effectiveAnim === 'sit') {
    bodyLift = -1.15 * s;
    leftLegRx = -1.35;
    rightLegRx = -1.35;
    leftArmRx = -0.42;
    rightArmRx = -0.42;
  } else {
    const breathe = Math.sin(t * 2.2 + phaseOffset * 5);
    bodyLift = breathe * 0.01;
    leftArmRz = 0.06 + breathe * 0.02;
    rightArmRz = -0.06 - breathe * 0.02;
    headRy = Math.sin(t * 1.4 + phaseOffset) * 0.18;
  }

  return (
    <group
      position={curPos}
      rotation={[0, curYaw, 0]}
      scale={[enter, enter, enter]}
    >
      <group position={[0, bodyLift, 0]}>
        <mesh
          geometry={geos.torso}
          material={mat0}
          position={[0, 4.0 * s, -0.25 * s]}
          rotation={[torsoRx, 0, 0]}
          castShadow
          receiveShadow
        />
        <group position={[0, 9.2 * s, 0]} rotation={[0, headRy, 0]}>
          <mesh
            geometry={geos.head}
            material={mat1}
            castShadow
            receiveShadow
          />
        </group>
        <group position={[2.35 * s, 8.7 * s, 0]} rotation={[leftArmRx, 0, leftArmRz]}>
          <mesh
            geometry={geos.leftArm}
            material={mat3}
            position={[0.18 * s, 0, -0.25 * s]}
            castShadow
          />
        </group>
        <group
          position={[-2.35 * s, 8.7 * s, 0]}
          rotation={[rightArmRx, rightArmRy, rightArmRz]}
        >
          <mesh
            geometry={geos.rightArm}
            material={mat3}
            position={[-0.18 * s, 0, -0.25 * s]}
            castShadow
          />
        </group>
        <group position={[1.12 * s, 4.1 * s, 0]} rotation={[leftLegRx, 0, 0]}>
          <mesh
            geometry={geos.leftLeg}
            material={mat2}
            position={[-0.25 * s, -0.1 * s, 0]}
            castShadow
          />
        </group>
        <group position={[-1.12 * s, 4.1 * s, 0]} rotation={[rightLegRx, 0, 0]}>
          <mesh
            geometry={geos.rightLeg}
            material={mat2}
            position={[-0.25 * s, -0.1 * s, 0]}
            castShadow
          />
        </group>
      </group>
    </group>
  );
};
