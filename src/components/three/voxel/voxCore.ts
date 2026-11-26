import * as THREE from 'three';

export const VOXEL_UNIT = 0.25;

export const SCALE_FACTORS = {
  tiny: 0.4,
  small: 0.56,
  medium: 0.92,
  large: 1.14,
  colossal: 1.72,
} as const;

export type VoxelScaleClass = keyof typeof SCALE_FACTORS;

export function getWorldVoxelSize(scaleClass: VoxelScaleClass = 'medium'): number {
  return VOXEL_UNIT * (SCALE_FACTORS[scaleClass] ?? SCALE_FACTORS.medium);
}

/**
 * Combined Geminisland tactile palette + Editorial Dark Studio brand accents.
 */
export const VOXEL_PALETTE: Record<string, string> = {
  // Editorial Brand Accents
  emerald: '#76B900',
  emeraldDark: '#4D7C00',
  emeraldLight: '#A3E635',
  cyan: '#38BDF8',
  cyanDark: '#0284C7',
  cyanLight: '#7DD3FC',
  coral: '#F43F5E',
  coralDark: '#BE123C',
  coralLight: '#FDA4AF',
  gold: '#FBBF24',
  goldDark: '#B45309',
  goldLight: '#FDE68A',
  ice: '#E2E8F0',
  studioSlate: '#1E293B',
  studioDark: '#131823',
  studioDeep: '#0B0F17',

  // Geminisland Palette
  grass: '#86c864',
  grass2: '#78ba57',
  grass3: '#97d675',
  soil: '#8b5e3c',
  soilDark: '#70492c',
  path: '#e6d6b5',
  path2: '#d8c6a1',
  concrete: '#dcd6cb',
  stone: '#8e948c',
  concrete2: '#cfcac0',
  concreteDark: '#b4afa5',
  asphalt: '#585b63',
  slate: '#434854',
  slateLight: '#656d7d',
  brick: '#cc7a57',
  brick2: '#b96947',
  brickDark: '#945036',
  mortar: '#e5cbb0',
  plaster: '#f2eadb',
  cream: '#faf3e3',
  limestone: '#e8dfc8',
  marble: '#f5f2ec',
  marbleShade: '#e1ddd4',
  granite: '#7a7e85',
  wood: '#c9935b',
  woodLight: '#deb07c',
  woodDark: '#8f5e36',
  oak: '#a87444',
  crate: '#d4a366',
  leather: '#6e4328',
  terracotta: '#c86d49',
  steel: '#8c99a6',
  steelLight: '#b4c0cc',
  steelDark: '#59636e',
  iron: '#3b4048',
  chrome: '#d8e2eb',
  brass: '#d9a74a',
  copper: '#c8754b',
  hazard: '#f2be38',
  red: '#df5246',
  redDark: '#a8342b',
  crimson: '#be3438',
  orange: '#ec8438',
  amber: '#ffb642',
  yellow: '#f6d55c',
  busYellow: '#f5b82e',
  lime: '#96d65f',
  leaf: '#58ad52',
  leafDark: '#3e853b',
  leafLight: '#78c86c',
  teal: '#47b0a3',
  tealDark: '#2d7d74',
  sky: '#6fb7f0',
  water: '#4fa8de',
  blue: '#4c82d4',
  blueDark: '#2f5696',
  indigo: '#5b63b8',
  purple: '#9370cf',
  purpleDark: '#65469c',
  pink: '#ec8db0',
  magenta: '#d95ca3',
  white: '#fcfaf5',
  silver: '#c5ccd4',
  charcoal: '#262930',
  rubber: '#23252b',
  black: '#181a20',
  glass: '#b8e4f2',
  warmGlow: '#ffe29a',
  screenCyan: '#64f5df',
  screenGreen: '#5ef28c',
  fire: '#ff7426',
  lava: '#ff5a1f',
  basalt: '#363840',
  ash: '#6c6e75',
  sand: '#ead39c',
  moss: '#4b9645',
  snow: '#f3f7fc',
};

export type VoxelColor = keyof typeof VOXEL_PALETTE | (string & {});

const AO_LEVELS = [0.24, 0.5, 0.78, 1.0] as const;

interface VoxelFaceDef {
  n: [number, number, number];
  corners: [
    [number, number, number],
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ];
  aoDirs: [
    [[number, number, number], [number, number, number], [number, number, number]],
    [[number, number, number], [number, number, number], [number, number, number]],
    [[number, number, number], [number, number, number], [number, number, number]],
    [[number, number, number], [number, number, number], [number, number, number]],
  ];
  stepU: [number, number, number];
  stepV: [number, number, number];
}

const RAW_FACES: Array<Omit<VoxelFaceDef, 'stepU' | 'stepV'>> = [
  {
    n: [1, 0, 0],
    corners: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]],
    aoDirs: [
      [[1, -1, 0], [1, 0, 1], [1, -1, 1]],
      [[1, -1, 0], [1, 0, -1], [1, -1, -1]],
      [[1, 1, 0], [1, 0, -1], [1, 1, -1]],
      [[1, 1, 0], [1, 0, 1], [1, 1, 1]],
    ],
  },
  {
    n: [-1, 0, 0],
    corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]],
    aoDirs: [
      [[-1, -1, 0], [-1, 0, -1], [-1, -1, -1]],
      [[-1, -1, 0], [-1, 0, 1], [-1, -1, 1]],
      [[-1, 1, 0], [-1, 0, 1], [-1, 1, 1]],
      [[-1, 1, 0], [-1, 0, -1], [-1, 1, -1]],
    ],
  },
  {
    n: [0, 1, 0],
    corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]],
    aoDirs: [
      [[-1, 1, 0], [0, 1, 1], [-1, 1, 1]],
      [[1, 1, 0], [0, 1, 1], [1, 1, 1]],
      [[1, 1, 0], [0, 1, -1], [1, 1, -1]],
      [[-1, 1, 0], [0, 1, -1], [-1, 1, -1]],
    ],
  },
  {
    n: [0, -1, 0],
    corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
    aoDirs: [
      [[-1, -1, 0], [0, -1, -1], [-1, -1, -1]],
      [[1, -1, 0], [0, -1, -1], [1, -1, -1]],
      [[1, -1, 0], [0, -1, 1], [1, -1, 1]],
      [[-1, -1, 0], [0, -1, 1], [-1, -1, 1]],
    ],
  },
  {
    n: [0, 0, 1],
    corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
    aoDirs: [
      [[-1, 0, 1], [0, -1, 1], [-1, -1, 1]],
      [[1, 0, 1], [0, -1, 1], [1, -1, 1]],
      [[1, 0, 1], [0, 1, 1], [1, 1, 1]],
      [[-1, 0, 1], [0, 1, 1], [-1, 1, 1]],
    ],
  },
  {
    n: [0, 0, -1],
    corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]],
    aoDirs: [
      [[1, 0, -1], [0, -1, -1], [1, -1, -1]],
      [[-1, 0, -1], [0, -1, -1], [-1, -1, -1]],
      [[-1, 0, -1], [0, 1, -1], [-1, 1, -1]],
      [[1, 0, -1], [0, 1, -1], [1, 1, -1]],
    ],
  },
];

const FACES: VoxelFaceDef[] = RAW_FACES.map((f) => {
  const c0 = f.corners[0];
  const c1 = f.corners[1];
  const c3 = f.corners[3];
  return {
    ...f,
    stepU: [c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]],
    stepV: [c3[0] - c0[0], c3[1] - c0[1], c3[2] - c0[2]],
  };
});

const rgbCache = new Map<string, [number, number, number]>();

export function resolveVoxelColorHex(hexOrName: string | undefined | null): string {
  const safeName = typeof hexOrName === 'string' ? hexOrName : '';
  if (safeName && Object.hasOwn(VOXEL_PALETTE, safeName)) {
    return VOXEL_PALETTE[safeName];
  }
  return safeName || '#eae4d7';
}

export function parseColorLinear(hexOrName: string): [number, number, number] {
  const key = resolveVoxelColorHex(hexOrName);
  let cached = rgbCache.get(key);
  if (!cached) {
    const c = new THREE.Color();
    try {
      c.set(key);
    } catch {
      c.set('#eae4d7');
    }
    const lum = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
    const sat = 1.12;
    cached = [
      Math.max(0, Math.min(1, lum + (c.r - lum) * sat)),
      Math.max(0, Math.min(1, lum + (c.g - lum) * sat)),
      Math.max(0, Math.min(1, lum + (c.b - lum) * sat)),
    ];
    rgbCache.set(key, cached);
  }
  return cached;
}

/**
 * Deterministic spatial integer hash in [0, 1].
 */
export function hashCoords(x: number, y: number, z: number, seed = 1): number {
  let n =
    Math.imul(x | 0, 73856093) ^
    Math.imul(y | 0, 19349663) ^
    Math.imul(z | 0, 83492791) ^
    Math.imul(seed | 0, 2654435761);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

const KEY_BIAS = 512;
const KEY_MASK = 1023;

export function packVoxKey(x: number, y: number, z: number): number {
  return (
    (((x + KEY_BIAS) & KEY_MASK) << 20) |
    (((y + KEY_BIAS) & KEY_MASK) << 10) |
    ((z + KEY_BIAS) & KEY_MASK)
  );
}

const styleKeyToId = new Map<string, number>();
const styleRgbs: Array<[number, number, number] | null> = [null];
const styleEmits: number[] = [0];

function internVoxStyle(colStr: string, emitVal: number): number {
  const numEmit = Number(emitVal) || 0;
  const k = numEmit === 0 ? colStr : `${colStr}|${numEmit}`;
  let id = styleKeyToId.get(k);
  if (!id) {
    id = styleRgbs.length;
    styleKeyToId.set(k, id);
    styleRgbs.push(parseColorLinear(colStr));
    styleEmits.push(numEmit);
  }
  return id;
}

export type VoxelColorInput =
  | VoxelColor
  | null
  | undefined
  | ((x: number, y: number, z: number) => VoxelColor | null | undefined);

export interface VoxelBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  count: number;
}

/**
 * Deterministic Micro-Voxel CSG Grid Builder (extracted from Geminisland `Vox`).
 */
export class Vox {
  public v: Map<number, number>;
  public seed: number;

  constructor(seed = 1) {
    this.v = new Map<number, number>();
    this.seed = seed;
  }

  get size(): number {
    return this.v.size;
  }

  hasCell(x: number, y: number, z: number): boolean {
    return this.v.has(packVoxKey(x | 0, y | 0, z | 0));
  }

  resolveColor(color: VoxelColorInput, x: number, y: number, z: number): string | null {
    const raw = typeof color === 'function' ? color(x, y, z) : color;
    if (!raw) return null;
    return VOXEL_PALETTE[raw] || raw;
  }

  put(x: number, y: number, z: number, color: VoxelColorInput, emit = 0): this {
    const xi = Math.round(x) | 0;
    const yi = Math.round(y) | 0;
    const zi = Math.round(z) | 0;
    const col = this.resolveColor(color, xi, yi, zi);
    const k = packVoxKey(xi, yi, zi);
    if (!col) {
      this.v.delete(k);
    } else {
      this.v.set(k, internVoxStyle(col, emit));
    }
    return this;
  }

  box(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    color: VoxelColorInput,
    emit = 0
  ): this {
    const ax0 = Math.round(Math.min(x0, x1)) | 0;
    const ax1 = Math.round(Math.max(x0, x1)) | 0;
    const ay0 = Math.round(Math.min(y0, y1)) | 0;
    const ay1 = Math.round(Math.max(y0, y1)) | 0;
    const az0 = Math.round(Math.min(z0, z1)) | 0;
    const az1 = Math.round(Math.max(z0, z1)) | 0;

    if (typeof color !== 'function') {
      const constCol = color ? VOXEL_PALETTE[color] || color : null;
      if (!constCol) {
        if (this.v.size === 0) return this;
        for (let x = ax0; x < ax1; x++) {
          const kx = ((x + KEY_BIAS) & KEY_MASK) << 20;
          for (let y = ay0; y < ay1; y++) {
            const kxy = kx | (((y + KEY_BIAS) & KEY_MASK) << 10);
            for (let z = az0; z < az1; z++) {
              this.v.delete(kxy | ((z + KEY_BIAS) & KEY_MASK));
            }
          }
        }
      } else {
        const styleId = internVoxStyle(constCol, emit);
        for (let x = ax0; x < ax1; x++) {
          const kx = ((x + KEY_BIAS) & KEY_MASK) << 20;
          for (let y = ay0; y < ay1; y++) {
            const kxy = kx | (((y + KEY_BIAS) & KEY_MASK) << 10);
            for (let z = az0; z < az1; z++) {
              this.v.set(kxy | ((z + KEY_BIAS) & KEY_MASK), styleId);
            }
          }
        }
      }
      return this;
    }

    for (let x = ax0; x < ax1; x++) {
      for (let y = ay0; y < ay1; y++) {
        for (let z = az0; z < az1; z++) {
          this.put(x, y, z, color, emit);
        }
      }
    }
    return this;
  }

  roundedBox(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    radius: number,
    color: VoxelColorInput,
    emit = 0
  ): this {
    const ax0 = Math.round(Math.min(x0, x1));
    const ax1 = Math.round(Math.max(x0, x1));
    const ay0 = Math.round(Math.min(y0, y1));
    const ay1 = Math.round(Math.max(y0, y1));
    const az0 = Math.round(Math.min(z0, z1));
    const az1 = Math.round(Math.max(z0, z1));
    const r = Math.max(
      0.5,
      Math.min(radius, (ax1 - ax0) / 2, (ay1 - ay0) / 2, (az1 - az0) / 2)
    );
    const ix0 = ax0 + r;
    const ix1 = ax1 - r;
    const iy0 = ay0 + r;
    const iy1 = ay1 - r;
    const iz0 = az0 + r;
    const iz1 = az1 - r;
    const r2 = (r + 0.15) * (r + 0.15);
    for (let x = ax0; x < ax1; x++) {
      const px = x + 0.5;
      const dx = px < ix0 ? ix0 - px : px > ix1 ? px - ix1 : 0;
      for (let y = ay0; y < ay1; y++) {
        const py = y + 0.5;
        const dy = py < iy0 ? iy0 - py : py > iy1 ? py - iy1 : 0;
        for (let z = az0; z < az1; z++) {
          const pz = z + 0.5;
          const dz = pz < iz0 ? iz0 - pz : pz > iz1 ? pz - iz1 : 0;
          if (dx * dx + dy * dy + dz * dz <= r2) {
            this.put(x, y, z, color, emit);
          }
        }
      }
    }
    return this;
  }

  clear(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): this {
    return this.box(x0, y0, z0, x1, y1, z1, null);
  }

  pillars(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    color: VoxelColorInput
  ): this {
    const ax0 = Math.round(Math.min(x0, x1));
    const ax1 = Math.round(Math.max(x0, x1));
    const az0 = Math.round(Math.min(z0, z1));
    const az1 = Math.round(Math.max(z0, z1));
    for (const px of [ax0, ax1 - 1]) {
      for (const pz of [az0, az1 - 1]) {
        this.box(px, y0, pz, px + 1, y1, pz + 1, color);
      }
    }
    return this;
  }

  hollowBox(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    wall = 1,
    color: VoxelColorInput = 'plaster',
    trim: VoxelColorInput = null
  ): this {
    const ax0 = Math.round(Math.min(x0, x1));
    const ax1 = Math.round(Math.max(x0, x1));
    const ay0 = Math.round(Math.min(y0, y1));
    const ay1 = Math.round(Math.max(y0, y1));
    const az0 = Math.round(Math.min(z0, z1));
    const az1 = Math.round(Math.max(z0, z1));
    this.box(ax0, ay0, az0, ax1, ay1, az1, color);
    if (ax1 - ax0 > wall * 2 && az1 - az0 > wall * 2 && ay1 - ay0 > wall) {
      this.clear(ax0 + wall, ay0 + wall, az0 + wall, ax1 - wall, ay1, az1 - wall);
    }
    if (trim) {
      this.pillars(ax0, ay0, az0, ax1, ay1, az1, trim);
      this.box(ax0, ay1 - 1, az0, ax1, ay1, az0 + 1, trim);
      this.box(ax0, ay1 - 1, az1 - 1, ax1, ay1, az1, trim);
      this.box(ax0, ay1 - 1, az0, ax0 + 1, ay1, az1, trim);
      this.box(ax1 - 1, ay1 - 1, az0, ax1, ay1, az1, trim);
    }
    return this;
  }

  plinth(
    sizeX = 16,
    heightY = 2,
    sizeZ = 16,
    baseCol: VoxelColor = 'concrete2',
    topCol: VoxelColor = 'limestone',
    cornerCol: VoxelColor = 'brass'
  ): this {
    const hx = Math.floor(sizeX / 2);
    const hz = Math.floor(sizeZ / 2);
    this.box(-hx - 1, 0, -hz - 1, hx + 1, 1, hz + 1, baseCol);
    if (heightY >= 2) {
      this.box(-hx, 1, -hz, hx, heightY, hz, topCol);
      for (const [cx, cz] of [
        [-hx, -hz],
        [hx - 1, -hz],
        [-hx, hz - 1],
        [hx - 1, hz - 1],
      ]) {
        this.put(cx, heightY - 1, cz, cornerCol);
      }
    }
    return this;
  }

  cylinderAxis(
    axis: 'x' | 'y' | 'z',
    c1: number,
    c2: number,
    s0: number,
    s1: number,
    radius: number,
    color: VoxelColorInput,
    emit = 0
  ): this {
    const ri = Math.ceil(Math.max(0.5, radius)) + 1;
    const as0 = Math.round(Math.min(s0, s1));
    const as1 = Math.max(as0 + 1, Math.round(Math.max(s0, s1)));
    const r2 = radius * radius + 0.18;
    for (let u = Math.floor(c1 - ri); u <= Math.ceil(c1 + ri); u++) {
      for (let v = Math.floor(c2 - ri); v <= Math.ceil(c2 + ri); v++) {
        if ((u + 0.5 - c1) ** 2 + (v + 0.5 - c2) ** 2 <= r2) {
          for (let s = as0; s < as1; s++) {
            if (axis === 'y') this.put(u, s, v, color, emit);
            else if (axis === 'x') this.put(s, u, v, color, emit);
            else this.put(u, v, s, color, emit);
          }
        }
      }
    }
    return this;
  }

  ringAxis(
    axis: 'x' | 'y' | 'z',
    c1: number,
    c2: number,
    s0: number,
    s1: number,
    outerR: number,
    innerR: number,
    color: VoxelColorInput,
    emit = 0
  ): this {
    const ri = Math.ceil(Math.max(0.5, outerR)) + 1;
    const as0 = Math.round(Math.min(s0, s1));
    const as1 = Math.max(as0 + 1, Math.round(Math.max(s0, s1)));
    const o2 = outerR * outerR + 0.18;
    const i2 = innerR * innerR;
    for (let u = Math.floor(c1 - ri); u <= Math.ceil(c1 + ri); u++) {
      for (let v = Math.floor(c2 - ri); v <= Math.ceil(c2 + ri); v++) {
        const d2 = (u + 0.5 - c1) ** 2 + (v + 0.5 - c2) ** 2;
        if (d2 <= o2 && d2 >= i2) {
          for (let s = as0; s < as1; s++) {
            if (axis === 'y') this.put(u, s, v, color, emit);
            else if (axis === 'x') this.put(s, u, v, color, emit);
            else this.put(u, v, s, color, emit);
          }
        }
      }
    }
    return this;
  }

  cone(
    cx: number,
    y0: number,
    y1: number,
    cz: number,
    rBottom: number,
    rTop: number,
    color: VoxelColorInput,
    emit = 0
  ): this {
    const ay0 = Math.round(Math.min(y0, y1));
    const ay1 = Math.max(ay0 + 1, Math.round(Math.max(y0, y1)));
    const span = Math.max(1, ay1 - ay0);
    for (let y = ay0; y < ay1; y++) {
      const t = (y - ay0) / span;
      const r = rBottom + (rTop - rBottom) * t;
      this.cylinderAxis('y', cx, cz, y, y + 1, Math.max(0.45, r), color, emit);
    }
    return this;
  }

  sphere(
    cx: number,
    cy: number,
    cz: number,
    rx: number,
    ry = rx,
    rz = rx,
    color: VoxelColorInput = 'leaf',
    emit = 0
  ): this {
    const arx = Math.max(0.5, rx);
    const ary = Math.max(0.5, ry);
    const arz = Math.max(0.5, rz);
    for (let x = Math.floor(cx - arx) - 1; x <= Math.ceil(cx + arx) + 1; x++) {
      for (let y = Math.floor(cy - ary) - 1; y <= Math.ceil(cy + ary) + 1; y++) {
        for (let z = Math.floor(cz - arz) - 1; z <= Math.ceil(cz + arz) + 1; z++) {
          const d =
            ((x + 0.5 - cx) / arx) ** 2 +
            ((y + 0.5 - cy) / ary) ** 2 +
            ((z + 0.5 - cz) / arz) ** 2;
          if (d <= 1.0) this.put(x, y, z, color, emit);
        }
      }
    }
    return this;
  }

  dome(
    cx: number,
    yBase: number,
    cz: number,
    radius: number,
    color: VoxelColorInput,
    emit = 0
  ): this {
    const r = Math.max(0.5, radius);
    const yb = Math.round(yBase);
    for (let x = Math.floor(cx - r) - 1; x <= Math.ceil(cx + r) + 1; x++) {
      for (let y = yb; y <= Math.ceil(yb + r) + 1; y++) {
        for (let z = Math.floor(cz - r) - 1; z <= Math.ceil(cz + r) + 1; z++) {
          const d =
            ((x + 0.5 - cx) / r) ** 2 +
            ((y + 0.5 - yb) / r) ** 2 +
            ((z + 0.5 - cz) / r) ** 2;
          if (d <= 1.0) this.put(x, y, z, color, emit);
        }
      }
    }
    return this;
  }

  roofGable(
    x0: number,
    yBase: number,
    z0: number,
    x1: number,
    z1: number,
    rise = 4,
    axis: 'x' | 'z' = 'x',
    roofCol: VoxelColor = 'terracotta',
    trimCol: VoxelColor | null = 'cream'
  ): this {
    const ax0 = Math.round(Math.min(x0, x1));
    const ax1 = Math.round(Math.max(x0, x1));
    const az0 = Math.round(Math.min(z0, z1));
    const az1 = Math.round(Math.max(z0, z1));
    for (let step = 0; step < rise; step++) {
      if (axis === 'x') {
        if (az0 + step >= az1 - step) break;
        this.box(ax0, yBase + step, az0 + step, ax1, yBase + step + 1, az1 - step, roofCol);
        if (trimCol) {
          this.box(ax0, yBase + step, az0 + step, ax0 + 1, yBase + step + 1, az1 - step, trimCol);
          this.box(ax1 - 1, yBase + step, az0 + step, ax1, yBase + step + 1, az1 - step, trimCol);
        }
      } else {
        if (ax0 + step >= ax1 - step) break;
        this.box(ax0 + step, yBase + step, az0, ax1 - step, yBase + step + 1, az1, roofCol);
        if (trimCol) {
          this.box(ax0 + step, yBase + step, az0, ax1 - step, yBase + step + 1, az0 + 1, trimCol);
          this.box(ax0 + step, yBase + step, az1 - 1, ax1 - step, yBase + step + 1, az1, trimCol);
        }
      }
    }
    return this;
  }

  roofPyramid(
    x0: number,
    yBase: number,
    z0: number,
    x1: number,
    z1: number,
    roofCol: VoxelColor = 'slate',
    trimCol: VoxelColor | null = 'gold'
  ): this {
    const ax0 = Math.round(Math.min(x0, x1));
    const ax1 = Math.round(Math.max(x0, x1));
    const az0 = Math.round(Math.min(z0, z1));
    const az1 = Math.round(Math.max(z0, z1));
    for (let s = 0; ax0 + s < ax1 - s && az0 + s < az1 - s; s++) {
      this.box(
        ax0 + s,
        yBase + s,
        az0 + s,
        ax1 - s,
        yBase + s + 1,
        az1 - s,
        s === 0 && trimCol ? trimCol : roofCol
      );
    }
    return this;
  }

  stairs(
    x0: number,
    y0: number,
    z0: number,
    steps: number,
    width: number,
    dir: '+z' | '-z' | '+x' | '-x' = '+z',
    color: VoxelColor = 'limestone'
  ): this {
    for (let i = 0; i < steps; i++) {
      if (dir === '+z') this.box(x0, y0, z0 + i, x0 + width, y0 + steps - i, z0 + i + 1, color);
      else if (dir === '-z') this.box(x0, y0, z0 - i, x0 + width, y0 + steps - i, z0 - i + 1, color);
      else if (dir === '+x') this.box(x0 + i, y0, z0, x0 + i + 1, y0 + steps - i, z0 + width, color);
      else this.box(x0 - i, y0, z0, x0 - i + 1, y0 + steps - i, z0 + width, color);
    }
    return this;
  }

  arch(
    cx: number,
    y0: number,
    cz: number,
    halfSpan = 3,
    height = 6,
    depth = 2,
    axis: 'x' | 'z' = 'z',
    color: VoxelColor = 'brick',
    emit = 0
  ): this {
    for (let u = -halfSpan; u <= halfSpan; u++) {
      const archTop = y0 + height - Math.round((u / Math.max(1, halfSpan)) ** 2 * 2);
      for (let y = y0; y <= archTop; y++) {
        const isPillar = Math.abs(u) >= halfSpan - 1;
        const isCrown = y >= archTop - 1;
        if (!isPillar && !isCrown) continue;
        if (axis === 'z') this.box(cx + u, y, cz, cx + u + 1, y + 1, cz + depth, color, emit);
        else this.box(cx, y, cz + u, cx + depth, y + 1, cz + u + 1, color, emit);
      }
    }
    return this;
  }

  line(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    radius = 0,
    color: VoxelColor = 'steel',
    emit = 0
  ): this {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dz = z1 - z0;
    const steps = Math.max(
      1,
      Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) * 1.6)
    );
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x0 + dx * t;
      const py = y0 + dy * t;
      const pz = z0 + dz * t;
      if (radius <= 0.5) {
        this.put(Math.floor(px), Math.floor(py), Math.floor(pz), color, emit);
      } else {
        this.sphere(px, py, pz, radius, radius, radius, color, emit);
      }
    }
    return this;
  }

  bounds(): VoxelBounds {
    if (!this.v.size) {
      return { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0, count: 0 };
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const k of this.v.keys()) {
      const x = ((k >> 20) & KEY_MASK) - KEY_BIAS;
      const y = ((k >> 10) & KEY_MASK) - KEY_BIAS;
      const z = (k & KEY_MASK) - KEY_BIAS;
      if (x < minX) minX = x;
      if (x + 1 > maxX) maxX = x + 1;
      if (y < minY) minY = y;
      if (y + 1 > maxY) maxY = y + 1;
      if (z < minZ) minZ = z;
      if (z + 1 > maxZ) maxZ = z + 1;
    }
    return { minX, maxX, minY, maxY, minZ, maxZ, count: this.v.size };
  }
}

export type VoxelOp =
  | {
      op: 'plinth';
      sizeX?: number;
      heightY?: number;
      sizeZ?: number;
      base?: VoxelColor;
      top?: VoxelColor;
      corner?: VoxelColor;
      emit?: number;
      mirrorX?: boolean;
    }
  | {
      op: 'box';
      x0: number;
      y0: number;
      z0: number;
      x1: number;
      y1: number;
      z1: number;
      color: VoxelColor | null;
      emit?: number;
      mirrorX?: boolean;
    }
  | {
      op: 'roundedBox';
      x0: number;
      y0: number;
      z0: number;
      x1: number;
      y1: number;
      z1: number;
      radius?: number;
      color: VoxelColor;
      emit?: number;
      mirrorX?: boolean;
    }
  | {
      op: 'clear';
      x0: number;
      y0: number;
      z0: number;
      x1: number;
      y1: number;
      z1: number;
      emit?: number;
      mirrorX?: boolean;
    }
  | {
      op: 'hollowBox';
      x0: number;
      y0: number;
      z0: number;
      x1: number;
      y1: number;
      z1: number;
      wall?: number;
      color?: VoxelColor;
      trim?: VoxelColor | null;
      emit?: number;
      mirrorX?: boolean;
    }
  | {
      op: 'pillars';
      x0: number;
      y0: number;
      z0: number;
      x1: number;
      y1: number;
      z1: number;
      color: VoxelColor;
      emit?: number;
      mirrorX?: boolean;
    }
  | {
      op: 'cylinder';
      axis?: 'x' | 'y' | 'z';
      cx?: number;
      cy?: number;
      cz?: number;
      x0?: number;
      x1?: number;
      y0?: number;
      y1?: number;
      z0?: number;
      z1?: number;
      radius?: number;
      color?: VoxelColor;
      carve?: boolean;
      emit?: number;
      mirrorX?: boolean;
    }
  | {
      op: 'ring';
      axis?: 'x' | 'y' | 'z';
      cx?: number;
      cy?: number;
      cz?: number;
      x0?: number;
      x1?: number;
      y0?: number;
      y1?: number;
      z0?: number;
      z1?: number;
      outerR?: number;
      innerR?: number;
      color: VoxelColor;
      emit?: number;
      mirrorX?: boolean;
    }
  | {
      op: 'cone';
      cx: number;
      y0: number;
      y1: number;
      cz: number;
      rBottom: number;
      rTop?: number;
      color: VoxelColor;
      emit?: number;
      mirrorX?: boolean;
    }
  | {
      op: 'sphere';
      cx: number;
      cy: number;
      cz: number;
      rx: number;
      ry?: number;
      rz?: number;
      color?: VoxelColor;
      carve?: boolean;
      emit?: number;
      mirrorX?: boolean;
    }
  | {
      op: 'dome';
      cx: number;
      yBase: number;
      cz: number;
      radius: number;
      color: VoxelColor;
      emit?: number;
      mirrorX?: boolean;
    }
  | {
      op: 'roofGable';
      x0: number;
      yBase: number;
      z0: number;
      x1: number;
      z1: number;
      rise?: number;
      axis?: 'x' | 'z';
      color?: VoxelColor;
      trim?: VoxelColor | null;
      emit?: number;
      mirrorX?: boolean;
    }
  | {
      op: 'roofPyramid';
      x0: number;
      yBase: number;
      z0: number;
      x1: number;
      z1: number;
      color?: VoxelColor;
      trim?: VoxelColor | null;
      emit?: number;
      mirrorX?: boolean;
    }
  | {
      op: 'stairs';
      x0: number;
      y0: number;
      z0: number;
      steps?: number;
      width?: number;
      dir?: '+z' | '-z' | '+x' | '-x';
      color?: VoxelColor;
      emit?: number;
      mirrorX?: boolean;
    }
  | {
      op: 'arch';
      cx: number;
      y0: number;
      cz: number;
      halfSpan?: number;
      height?: number;
      depth?: number;
      axis?: 'x' | 'z';
      color?: VoxelColor;
      emit?: number;
      mirrorX?: boolean;
    }
  | {
      op: 'line';
      x0: number;
      y0: number;
      z0: number;
      x1: number;
      y1: number;
      z1: number;
      radius?: number;
      color?: VoxelColor;
      emit?: number;
      mirrorX?: boolean;
    }
  | {
      op: 'voxels';
      list: Array<[number, number, number, VoxelColor, number?]>;
      emit?: number;
      mirrorX?: boolean;
    };

export function mirrorOpX(op: VoxelOp): VoxelOp | null {
  switch (op.op) {
    case 'box':
    case 'roundedBox':
    case 'clear':
      return { ...op, x0: -op.x1, x1: -op.x0, mirrorX: false };
    case 'cylinder':
    case 'ring': {
      const axis = op.axis ?? 'y';
      if (axis === 'x') {
        const s0 = op.x0 ?? -2;
        const s1 = op.x1 ?? 2;
        return { ...op, x0: -s1, x1: -s0, mirrorX: false };
      }
      return { ...op, cx: -(op.cx ?? 0), mirrorX: false };
    }
    case 'cone':
    case 'sphere':
    case 'dome':
      return { ...op, cx: -op.cx, mirrorX: false };
    case 'line':
      return { ...op, x0: -op.x0, x1: -op.x1, mirrorX: false };
    case 'voxels':
      return {
        ...op,
        list: (op.list || []).map(([x, y, z, c, e]) => [-(x + 1), y, z, c, e]),
        mirrorX: false,
      };
    default:
      return null;
  }
}

export function applyOps(
  vox: Vox,
  ops: VoxelOp[] = [],
  customPalette: Record<string, string> = {}
): Vox {
  const col = (c: VoxelColor | null | undefined): string => {
    if (!c) return '';
    if (customPalette && Object.hasOwn(customPalette, c)) return customPalette[c];
    if (Object.hasOwn(VOXEL_PALETTE, c)) return VOXEL_PALETTE[c];
    return c;
  };

  const runOne = (op: VoxelOp) => {
    const emit = Number(op.emit) || 0;
    switch (op.op) {
      case 'plinth':
        vox.plinth(
          op.sizeX ?? 16,
          op.heightY ?? 2,
          op.sizeZ ?? 16,
          col(op.base ?? 'concrete2'),
          col(op.top ?? 'limestone'),
          col(op.corner ?? 'brass')
        );
        break;
      case 'box':
        vox.box(op.x0, op.y0, op.z0, op.x1, op.y1, op.z1, op.color ? col(op.color) : null, emit);
        break;
      case 'roundedBox':
        vox.roundedBox(
          op.x0,
          op.y0,
          op.z0,
          op.x1,
          op.y1,
          op.z1,
          op.radius ?? 1.5,
          col(op.color),
          emit
        );
        break;
      case 'clear':
        vox.clear(op.x0, op.y0, op.z0, op.x1, op.y1, op.z1);
        break;
      case 'hollowBox':
        vox.hollowBox(
          op.x0,
          op.y0,
          op.z0,
          op.x1,
          op.y1,
          op.z1,
          op.wall ?? 1,
          col(op.color ?? 'plaster'),
          op.trim ? col(op.trim) : null
        );
        break;
      case 'pillars':
        vox.pillars(op.x0, op.y0, op.z0, op.x1, op.y1, op.z1, col(op.color));
        break;
      case 'cylinder': {
        const axis = op.axis ?? 'y';
        const c = op.carve ? null : col(op.color ?? 'steel');
        if (axis === 'x') {
          vox.cylinderAxis('x', op.cy ?? 0, op.cz ?? 0, op.x0 ?? -2, op.x1 ?? 2, op.radius ?? 2.5, c, emit);
        } else if (axis === 'z') {
          vox.cylinderAxis('z', op.cx ?? 0, op.cy ?? 2, op.z0 ?? -2, op.z1 ?? 2, op.radius ?? 2.5, c, emit);
        } else {
          vox.cylinderAxis('y', op.cx ?? 0, op.cz ?? 0, op.y0 ?? 0, op.y1 ?? 6, op.radius ?? 2.5, c, emit);
        }
        break;
      }
      case 'ring': {
        const axis = op.axis ?? 'y';
        if (axis === 'x') {
          vox.ringAxis('x', op.cy ?? 0, op.cz ?? 0, op.x0 ?? -2, op.x1 ?? 2, op.outerR ?? 3, op.innerR ?? 1.6, col(op.color), emit);
        } else if (axis === 'z') {
          vox.ringAxis('z', op.cx ?? 0, op.cy ?? 2, op.z0 ?? -2, op.z1 ?? 2, op.outerR ?? 3, op.innerR ?? 1.6, col(op.color), emit);
        } else {
          vox.ringAxis('y', op.cx ?? 0, op.cz ?? 0, op.y0 ?? 0, op.y1 ?? 2, op.outerR ?? 3, op.innerR ?? 1.6, col(op.color), emit);
        }
        break;
      }
      case 'cone':
        vox.cone(op.cx, op.y0, op.y1, op.cz, op.rBottom, op.rTop ?? 0.5, col(op.color), emit);
        break;
      case 'sphere':
        vox.sphere(
          op.cx,
          op.cy,
          op.cz,
          op.rx,
          op.ry ?? op.rx,
          op.rz ?? op.rx,
          op.carve ? null : col(op.color ?? 'leaf'),
          emit
        );
        break;
      case 'dome':
        vox.dome(op.cx, op.yBase, op.cz, op.radius, col(op.color), emit);
        break;
      case 'roofGable':
        vox.roofGable(
          op.x0,
          op.yBase,
          op.z0,
          op.x1,
          op.z1,
          op.rise ?? 4,
          op.axis ?? 'x',
          col(op.color ?? 'terracotta'),
          op.trim ? col(op.trim) : null
        );
        break;
      case 'roofPyramid':
        vox.roofPyramid(
          op.x0,
          op.yBase,
          op.z0,
          op.x1,
          op.z1,
          col(op.color ?? 'slate'),
          op.trim ? col(op.trim) : null
        );
        break;
      case 'stairs':
        vox.stairs(
          op.x0,
          op.y0,
          op.z0,
          op.steps ?? 2,
          op.width ?? 4,
          op.dir ?? '+z',
          col(op.color ?? 'limestone')
        );
        break;
      case 'arch':
        vox.arch(
          op.cx,
          op.y0,
          op.cz,
          op.halfSpan ?? 3,
          op.height ?? 6,
          op.depth ?? 2,
          op.axis ?? 'z',
          col(op.color ?? 'brick'),
          emit
        );
        break;
      case 'line':
        vox.line(
          op.x0,
          op.y0,
          op.z0,
          op.x1,
          op.y1,
          op.z1,
          op.radius ?? 0,
          col(op.color ?? 'steel'),
          emit
        );
        break;
      case 'voxels':
        for (const v of op.list || []) {
          vox.put(v[0], v[1], v[2], col(v[3]), v[4] || 0);
        }
        break;
    }
  };

  for (const op of ops) {
    runOne(op);
    if (op?.mirrorX) {
      const m = mirrorOpX(op);
      if (m) runOne(m);
    }
  }
  return vox;
}

const voxelLayerMaterials = new Map<number, THREE.MeshStandardMaterial>();

/**
 * Geminisland 3D Chamfered Bevel & Lego-Brick Seam Shader Material.
 */
function createVoxelStandardMaterial(layerIndex = 0): THREE.MeshStandardMaterial {
  const layer = Math.max(0, Math.min(7, layerIndex | 0));
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.68,
    metalness: 0.08,
    dithering: true,
    ...(layer > 0
      ? {
          polygonOffset: true,
          polygonOffsetFactor: -layer,
          polygonOffsetUnits: -layer * 1.5,
        }
      : {}),
  });

  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aEmit;
        attribute float aJitterSeed;
        varying float vEmit;
        varying float vJitterSeed;
        varying vec2 vVoxUv;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vEmit = aEmit;
        vJitterSeed = aJitterSeed;
        vVoxUv = uv;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vEmit;
        varying float vJitterSeed;
        varying vec2 vVoxUv;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float voxPx = max(fwidth(vVoxUv.x), fwidth(vVoxUv.y));
        float voxDetail = 1.0 - smoothstep(0.04, 0.14, voxPx);
        vec2 cellUv = fract(vVoxUv);
        if (vJitterSeed >= 0.0 && voxDetail > 0.005) {
          vec2 cellId = floor(vVoxUv);
          vec2 jq = fract(cellId * vec2(123.34, 456.21) + vJitterSeed);
          jq += dot(jq, jq + 45.32);
          float cellJ = fract(jq.x * jq.y) - 0.5;
          diffuseColor.rgb *= 1.0 + cellJ * 0.072 * voxDetail;
        }
        float edgeDist = min(min(cellUv.x, 1.0 - cellUv.x), min(cellUv.y, 1.0 - cellUv.y));
        float seam = smoothstep(0.0, max(0.085, voxPx * 1.45), edgeDist);
        float hi = smoothstep(0.14, 0.02, edgeDist) * (cellUv.y * 0.6 + 0.4);
        diffuseColor.rgb *= mix(1.0 - 0.24 * voxDetail, 1.0, seam);
        diffuseColor.rgb += hi * 0.055 * voxDetail;
        if (vEmit > 0.05) {
          diffuseColor.rgb *= 0.55;
        }`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        vec3 dPosX = dFdx(vViewPosition);
        vec3 dPosY = dFdy(vViewPosition);
        vec2 dUvX = dFdx(vVoxUv);
        vec2 dUvY = dFdy(vVoxUv);
        vec2 bevUv = fract(vVoxUv);
        float bevW = 0.115;
        float bx = smoothstep(bevW, 0.0, bevUv.x) - smoothstep(1.0 - bevW, 1.0, bevUv.x);
        float by = smoothstep(bevW, 0.0, bevUv.y) - smoothstep(1.0 - bevW, 1.0, bevUv.y);
        vec3 surfT = normalize(dPosX * dUvY.y - dPosY * dUvX.y + 1e-6);
        vec3 surfB = normalize(-dPosX * dUvY.x + dPosY * dUvX.x + 1e-6);
        normal = normalize(normal - (surfT * bx + surfB * by) * 0.26 * (1.0 - smoothstep(0.04, 0.14, max(fwidth(vVoxUv.x), fwidth(vVoxUv.y)))));`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * min(vEmit * 0.95, 1.45);`
      );
  };

  mat.customProgramCacheKey = () => `voxel-world-bevel-ao-v1-layer-${layer}`;
  return mat;
}

export function getVoxelMaterialForLayer(layerIndex = 0): THREE.MeshStandardMaterial {
  const layer = Math.max(0, Math.min(7, layerIndex | 0));
  let mat = voxelLayerMaterials.get(layer);
  if (!mat) {
    mat = createVoxelStandardMaterial(layer);
    voxelLayerMaterials.set(layer, mat);
  }
  return mat;
}

export function getSharedVoxelMaterial(): THREE.MeshStandardMaterial {
  return getVoxelMaterialForLayer(0);
}

export interface BuildVoxelOptions {
  jitter?: number;
  ao?: boolean;
  scale?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  depthLayer?: number;
  /** Add raised cylindrical Lego studs on exposed upward (+Y) non-emissive top faces */
  legoStuds?: boolean;
  /** Stud density step (1 = every top cell, 2 = every 2nd cell checkerboard) */
  studStep?: number;
}

interface FaceSliceBucket {
  minU: number;
  maxU: number;
  minV: number;
  maxV: number;
  items: number[];
}

let greedyMaskScratch = new Int32Array(4096);

/**
 * Compile a `Vox` grid into a greedy-meshed `THREE.BufferGeometry` with
 * 4-corner baked AO, directional face shading, Lego brick UVs, and optional raised top studs.
 */
export function buildVoxelGeometry(
  vox: Vox,
  options: BuildVoxelOptions = {}
): THREE.BufferGeometry {
  const {
    jitter = 0.036,
    ao = true,
    scale = 1,
    legoStuds = false,
    studStep = 2,
  } = options;

  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const emits: number[] = [];
  const jSeeds: number[] = [];
  const indices: number[] = [];

  const map = vox.v;
  const seedBase = (vox.seed & 1023) * 0.73;
  let vertCount = 0;

  const emitQuad = (
    x0: number,
    y0: number,
    z0: number,
    w: number,
    h: number,
    face: VoxelFaceDef,
    fi: number,
    sliceW: number,
    u0: number,
    v0: number,
    br: number,
    bg: number,
    bb: number,
    ao0: number,
    ao1: number,
    ao2: number,
    ao3: number,
    emit: number,
    dirShade: number
  ) => {
    const [nx, ny, nz] = face.n;
    const c0 = face.corners[0];
    const su = face.stepU;
    const sv = face.stepV;
    const bx = x0 + c0[0];
    const by = y0 + c0[1];
    const bz = z0 + c0[2];
    const wx = w * su[0];
    const wy = w * su[1];
    const wz = w * su[2];
    const hx = h * sv[0];
    const hy = h * sv[1];
    const hz = h * sv[2];

    positions.push(
      bx * scale,
      by * scale,
      bz * scale,
      (bx + wx) * scale,
      (by + wy) * scale,
      (bz + wz) * scale,
      (bx + wx + hx) * scale,
      (by + wy + hy) * scale,
      (bz + wz + hz) * scale,
      (bx + hx) * scale,
      (by + hy) * scale,
      (bz + hz) * scale
    );
    normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz);

    const s0 = ao0 * dirShade;
    const s1 = ao1 * dirShade;
    const s2 = ao2 * dirShade;
    const s3 = ao3 * dirShade;
    colors.push(
      Math.min(1, br * s0),
      Math.min(1, bg * s0),
      Math.min(1, bb * s0),
      Math.min(1, br * s1),
      Math.min(1, bg * s1),
      Math.min(1, bb * s1),
      Math.min(1, br * s2),
      Math.min(1, bg * s2),
      Math.min(1, bb * s2),
      Math.min(1, br * s3),
      Math.min(1, bg * s3),
      Math.min(1, bb * s3)
    );

    const uBase = u0 + 512;
    const vBase = v0 + 512;
    uvs.push(uBase, vBase, uBase + w, vBase, uBase + w, vBase + h, uBase, vBase + h);
    emits.push(emit, emit, emit, emit);

    const jSeed = jitter > 0 ? seedBase + fi * 13.1 + (sliceW + 512) * 2.3 : -1.0;
    jSeeds.push(jSeed, jSeed, jSeed, jSeed);

    if (ao0 + ao2 < ao1 + ao3) {
      indices.push(
        vertCount + 1,
        vertCount + 2,
        vertCount + 3,
        vertCount + 1,
        vertCount + 3,
        vertCount + 0
      );
    } else {
      indices.push(
        vertCount + 0,
        vertCount + 1,
        vertCount + 2,
        vertCount + 0,
        vertCount + 2,
        vertCount + 3
      );
    }
    vertCount += 4;
  };

  const faceSlices: Array<Map<number, FaceSliceBucket>> = [
    new Map(),
    new Map(),
    new Map(),
    new Map(),
    new Map(),
    new Map(),
  ];

  // Collect optional top stud positions while iterating exposed +Y cells
  const studCandidates: Array<{ x: number; y: number; z: number; rgb: [number, number, number] }> = [];

  for (const [k, styleId] of map.entries()) {
    const x = ((k >> 20) & KEY_MASK) - KEY_BIAS;
    const y = ((k >> 10) & KEY_MASK) - KEY_BIAS;
    const z = (k & KEY_MASK) - KEY_BIAS;
    const emit = styleEmits[styleId];
    const parsedRgb = styleRgbs[styleId] ?? [0.8, 0.8, 0.8];

    if (
      legoStuds &&
      emit < 0.05 &&
      !map.has(packVoxKey(x, y + 1, z)) &&
      Math.abs(x) % studStep === 0 &&
      Math.abs(z) % studStep === 0
    ) {
      studCandidates.push({ x, y, z, rgb: parsedRgb });
    }

    for (let fi = 0; fi < 6; fi++) {
      const face = FACES[fi];
      const [nx, ny, nz] = face.n;
      if (map.has(packVoxKey(x + nx, y + ny, z + nz))) continue;

      let ai0 = 3;
      let ai1 = 3;
      let ai2 = 3;
      let ai3 = 3;
      if (ao && emit < 0.5) {
        const dirs = face.aoDirs;
        {
          const [d1, d2, dc] = dirs[0];
          const s1 = map.has(packVoxKey(x + d1[0], y + d1[1], z + d1[2]));
          const s2 = map.has(packVoxKey(x + d2[0], y + d2[1], z + d2[2]));
          const sc = map.has(packVoxKey(x + dc[0], y + dc[1], z + dc[2]));
          ai0 = s1 && s2 ? 0 : 3 - ((s1 ? 1 : 0) + (s2 ? 1 : 0) + (sc ? 1 : 0));
        }
        {
          const [d1, d2, dc] = dirs[1];
          const s1 = map.has(packVoxKey(x + d1[0], y + d1[1], z + d1[2]));
          const s2 = map.has(packVoxKey(x + d2[0], y + d2[1], z + d2[2]));
          const sc = map.has(packVoxKey(x + dc[0], y + dc[1], z + dc[2]));
          ai1 = s1 && s2 ? 0 : 3 - ((s1 ? 1 : 0) + (s2 ? 1 : 0) + (sc ? 1 : 0));
        }
        {
          const [d1, d2, dc] = dirs[2];
          const s1 = map.has(packVoxKey(x + d1[0], y + d1[1], z + d1[2]));
          const s2 = map.has(packVoxKey(x + d2[0], y + d2[1], z + d2[2]));
          const sc = map.has(packVoxKey(x + dc[0], y + dc[1], z + dc[2]));
          ai2 = s1 && s2 ? 0 : 3 - ((s1 ? 1 : 0) + (s2 ? 1 : 0) + (sc ? 1 : 0));
        }
        {
          const [d1, d2, dc] = dirs[3];
          const s1 = map.has(packVoxKey(x + d1[0], y + d1[1], z + d1[2]));
          const s2 = map.has(packVoxKey(x + d2[0], y + d2[1], z + d2[2]));
          const sc = map.has(packVoxKey(x + dc[0], y + dc[1], z + dc[2]));
          ai3 = s1 && s2 ? 0 : 3 - ((s1 ? 1 : 0) + (s2 ? 1 : 0) + (sc ? 1 : 0));
        }
      }

      const su = face.stepU;
      const sv = face.stepV;
      const sliceW = x * nx + y * ny + z * nz;
      const u = x * su[0] + y * su[1] + z * su[2];
      const v = x * sv[0] + y * sv[1] + z * sv[2];

      const canMergeU = ai0 === ai1 && ai2 === ai3;
      const canMergeV = ai0 === ai3 && ai1 === ai2;
      if (canMergeU || canMergeV) {
        let bucket = faceSlices[fi].get(sliceW);
        if (!bucket) {
          bucket = { minU: u, maxU: u, minV: v, maxV: v, items: [] };
          faceSlices[fi].set(sliceW, bucket);
        } else {
          if (u < bucket.minU) bucket.minU = u;
          if (u > bucket.maxU) bucket.maxU = u;
          if (v < bucket.minV) bucket.minV = v;
          if (v > bucket.maxV) bucket.maxV = v;
        }
        const token = (styleId << 8) | (ai0 << 6) | (ai1 << 4) | (ai2 << 2) | ai3;
        bucket.items.push(u, v, token);
      } else {
        const dirShade =
          ny > 0 ? 1.04 : ny < 0 ? 0.64 : nz > 0 ? 0.96 : nx > 0 ? 0.89 : nx < 0 ? 0.83 : 0.79;
        emitQuad(
          x,
          y,
          z,
          1,
          1,
          face,
          fi,
          sliceW,
          u,
          v,
          parsedRgb[0],
          parsedRgb[1],
          parsedRgb[2],
          AO_LEVELS[ai0],
          AO_LEVELS[ai1],
          AO_LEVELS[ai2],
          AO_LEVELS[ai3],
          emit,
          dirShade
        );
      }
    }
  }

  for (let fi = 0; fi < 6; fi++) {
    const face = FACES[fi];
    const [nx, ny, nz] = face.n;
    const su = face.stepU;
    const sv = face.stepV;
    const dirShade =
      ny > 0 ? 1.04 : ny < 0 ? 0.64 : nz > 0 ? 0.96 : nx > 0 ? 0.89 : nx < 0 ? 0.83 : 0.79;

    for (const [sliceW, bucket] of faceSlices[fi].entries()) {
      const items = bucket.items;
      if (items.length === 3) {
        const u0 = items[0];
        const v0 = items[1];
        const token = items[2];
        const styleId = token >>> 8;
        const rgb = styleRgbs[styleId] ?? [0.8, 0.8, 0.8];
        const x0 = sliceW * nx + u0 * su[0] + v0 * sv[0];
        const y0 = sliceW * ny + u0 * su[1] + v0 * sv[1];
        const z0 = sliceW * nz + u0 * su[2] + v0 * sv[2];
        emitQuad(
          x0,
          y0,
          z0,
          1,
          1,
          face,
          fi,
          sliceW,
          u0,
          v0,
          rgb[0],
          rgb[1],
          rgb[2],
          AO_LEVELS[(token >>> 6) & 3],
          AO_LEVELS[(token >>> 4) & 3],
          AO_LEVELS[(token >>> 2) & 3],
          AO_LEVELS[token & 3],
          styleEmits[styleId],
          dirShade
        );
        continue;
      }

      const { minU, minV } = bucket;
      const spanU = bucket.maxU - minU + 1;
      const spanV = bucket.maxV - minV + 1;
      const area = spanU * spanV;
      if (area > greedyMaskScratch.length) {
        greedyMaskScratch = new Int32Array(Math.max(area, greedyMaskScratch.length * 2));
      }
      const mask = greedyMaskScratch;
      mask.fill(0, 0, area);

      for (let idx = 0; idx < items.length; idx += 3) {
        mask[(items[idx + 1] - minV) * spanU + (items[idx] - minU)] = items[idx + 2];
      }

      for (let dv = 0; dv < spanV; dv++) {
        const rowOff = dv * spanU;
        for (let du = 0; du < spanU; du++) {
          const token = mask[rowOff + du];
          if (token === 0) continue;

          const ai0 = (token >>> 6) & 3;
          const ai1 = (token >>> 4) & 3;
          const ai2 = (token >>> 2) & 3;
          const ai3 = token & 3;
          const allowU = ai0 === ai1 && ai2 === ai3;
          const allowV = ai0 === ai3 && ai1 === ai2;

          let w = 1;
          if (allowU) {
            while (du + w < spanU && mask[rowOff + du + w] === token) {
              w++;
            }
          }

          let h = 1;
          if (allowV) {
            outerH: while (dv + h < spanV) {
              const nextRow = (dv + h) * spanU + du;
              for (let k = 0; k < w; k++) {
                if (mask[nextRow + k] !== token) break outerH;
              }
              h++;
            }
          }

          for (let r = 0; r < h; r++) {
            const clrRow = (dv + r) * spanU + du;
            for (let k = 0; k < w; k++) {
              mask[clrRow + k] = 0;
            }
          }

          const u0 = minU + du;
          const v0 = minV + dv;
          const x0 = sliceW * nx + u0 * su[0] + v0 * sv[0];
          const y0 = sliceW * ny + u0 * su[1] + v0 * sv[1];
          const z0 = sliceW * nz + u0 * su[2] + v0 * sv[2];
          const styleId = token >>> 8;
          const rgb = styleRgbs[styleId] ?? [0.8, 0.8, 0.8];
          emitQuad(
            x0,
            y0,
            z0,
            w,
            h,
            face,
            fi,
            sliceW,
            u0,
            v0,
            rgb[0],
            rgb[1],
            rgb[2],
            AO_LEVELS[ai0],
            AO_LEVELS[ai1],
            AO_LEVELS[ai2],
            AO_LEVELS[ai3],
            styleEmits[styleId],
            dirShade
          );
        }
      }
    }
  }

  // Append crisp cylindrical Lego studs on top faces if enabled
  if (legoStuds && studCandidates.length > 0) {
    const segs = 10;
    const studR = 0.29 * scale;
    const studH = 0.22 * scale;
    for (const sc of studCandidates) {
      const cx = (sc.x + 0.5) * scale;
      const baseY = (sc.y + 1) * scale;
      const topY = baseY + studH;
      const cz = (sc.z + 0.5) * scale;
      const [r, g, b] = sc.rgb;

      // Top cap center
      const topCenterIdx = vertCount;
      positions.push(cx, topY, cz);
      normals.push(0, 1, 0);
      colors.push(Math.min(1, r * 1.06), Math.min(1, g * 1.06), Math.min(1, b * 1.06));
      uvs.push(0.5, 0.5);
      emits.push(0);
      jSeeds.push(-1);
      vertCount++;

      // Ring for top cap + side skirt
      const ringStart = vertCount;
      for (let i = 0; i <= segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);
        const vx = cx + cosA * studR;
        const vz = cz + sinA * studR;

        // Top rim vertex
        positions.push(vx, topY, vz);
        normals.push(0, 1, 0);
        colors.push(Math.min(1, r * 1.04), Math.min(1, g * 1.04), Math.min(1, b * 1.04));
        uvs.push(0.5, 0.5);
        emits.push(0);
        jSeeds.push(-1);

        // Side top vertex
        positions.push(vx, topY, vz);
        normals.push(cosA, 0, sinA);
        colors.push(Math.min(1, r * 0.94), Math.min(1, g * 0.94), Math.min(1, b * 0.94));
        uvs.push(0.5, 0.5);
        emits.push(0);
        jSeeds.push(-1);

        // Side bottom vertex
        positions.push(vx, baseY, vz);
        normals.push(cosA, 0, sinA);
        colors.push(Math.min(1, r * 0.72), Math.min(1, g * 0.72), Math.min(1, b * 0.72));
        uvs.push(0.5, 0.5);
        emits.push(0);
        jSeeds.push(-1);

        vertCount += 3;
      }

      for (let i = 0; i < segs; i++) {
        const cur = ringStart + i * 3;
        const nxt = ringStart + (i + 1) * 3;
        // Top fan
        indices.push(topCenterIdx, nxt, cur);
        // Side quad
        indices.push(cur + 1, nxt + 1, nxt + 2, cur + 1, nxt + 2, cur + 2);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aEmit', new THREE.Float32BufferAttribute(emits, 1));
  geo.setAttribute('aJitterSeed', new THREE.Float32BufferAttribute(jSeeds, 1));
  geo.setIndex(
    vertCount <= 65535
      ? new THREE.Uint16BufferAttribute(indices, 1)
      : new THREE.Uint32BufferAttribute(indices, 1)
  );
  geo.computeBoundingSphere();
  return geo;
}

export function buildVoxelMesh(vox: Vox, options: BuildVoxelOptions = {}): THREE.Mesh {
  const {
    castShadow = true,
    receiveShadow = true,
    depthLayer = 0,
  } = options;
  const geo = buildVoxelGeometry(vox, options);
  const mesh = new THREE.Mesh(geo, getVoxelMaterialForLayer(depthLayer));
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}
