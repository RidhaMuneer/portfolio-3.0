import type { Rarity } from '../content/types';

/** World unit: one tile is 16 world pixels. */
export const TILE = 16;

export function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(a: number, b: number, t: number): number {
  const x = clamp((t - a) / (b - a), 0, 1);
  return x * x * (3 - 2 * x);
}

export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/** Deterministic PRNG so the world generates identically every visit. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stateless 2D hash → [0,1). Used for per-tile noise without storing anything. */
export function hash2(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

/** Interpolate two #rrggbb colors. */
export function lerpColor(c1: string, c2: string, t: number): string {
  const a = parseInt(c1.slice(1), 16);
  const b = parseInt(c2.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
  const bl = Math.round(lerp(a & 255, b & 255, t));
  return `rgb(${r},${g},${bl})`;
}

/** Terraria-flavored rarity tints. */
export const RARITY_COLORS: Record<Exclude<Rarity, 'rainbow'>, string> = {
  white: '#ffffff',
  blue: '#9b9bff',
  green: '#98ff98',
  orange: '#ffc789',
  lightred: '#ff9595',
  pink: '#ff98ff',
  lightpurple: '#c9a0ff',
  lime: '#a8ff5c',
  yellow: '#ffe95c',
  cyan: '#5cd8ff',
};

export function rarityColor(r: Rarity, timeMs: number): string {
  if (r === 'rainbow') return `hsl(${(timeMs * 0.12) % 360}, 95%, 70%)`;
  return RARITY_COLORS[r];
}

/** Crisp pixel-style text: dark 4-way outline, then fill. */
export function outlineText(
  g: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fill: string,
  outline = 'rgba(0,0,0,0.85)',
  o = 2,
): void {
  g.fillStyle = outline;
  g.fillText(text, x - o, y);
  g.fillText(text, x + o, y);
  g.fillText(text, x, y - o);
  g.fillText(text, x, y + o);
  g.fillStyle = fill;
  g.fillText(text, x, y);
}

/** Word-wrap helper for canvas text. Returns the lines. */
export function wrapText(g: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (g.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return [cv, g];
}

export const FONT_PIXEL = '"Press Start 2P", monospace';
export const FONT_BODY = '"VT323", monospace';
