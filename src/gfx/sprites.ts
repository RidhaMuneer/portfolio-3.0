import type { IconKind, NpcSkin } from '../content/types';
import { makeCanvas } from '../core/utils';

/**
 * Every sprite is hand-placed rectangles on a tiny offscreen canvas, drawn
 * once at boot and blitted with image smoothing off so the pixels stay fat.
 */
export interface SpriteSet {
  frames: HTMLCanvasElement[];
  w: number;
  h: number;
}

type R = (x: number, y: number, w: number, h: number, c: string) => void;

function painter(g: CanvasRenderingContext2D): R {
  return (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
}

// ---------------------------------------------------------------------------
// Player — a certified chill guy (dog, grey sweater, jeans, hands in pockets)
// ---------------------------------------------------------------------------

const DOG = {
  fur: '#c9985f',
  furDark: '#a87b48',
  furLight: '#dbb078',
  nose: '#2b2321',
  eye: '#241d18',
  sweater: '#929ba6',
  sweaterDark: '#747d88',
  pocket: '#67707a',
  jeans: '#4a6a9c',
  jeansDark: '#3a5580',
  shoe: '#2f2f36',
};

interface DogPose {
  backLegDx: number;
  frontLegDx: number;
  bodyDy: number;
  earDy: number;
  tailDy: number;
  legCrop: number; // shorten legs (jump tuck)
}

function drawDog(g: CanvasRenderingContext2D, p: DogPose): void {
  const r = painter(g);
  const by = p.bodyDy;

  // tail (wags behind)
  r(1, 14 + p.tailDy + by, 3, 3, DOG.fur);
  r(1, 14 + p.tailDy + by, 2, 1, DOG.furDark);

  // legs + shoes
  const legTop = 20;
  const legH = 5 - p.legCrop;
  r(8 + p.backLegDx, legTop, 3, legH, DOG.jeansDark);
  r(13 + p.frontLegDx, legTop, 3, legH, DOG.jeans);
  r(7 + p.backLegDx, legTop + legH, 4, 2, DOG.shoe);
  r(12 + p.frontLegDx, legTop + legH, 4, 2, DOG.shoe);

  // body — the sweater
  r(6, 12 + by, 12, 8, DOG.sweater);
  r(6, 12 + by, 12, 1, DOG.sweaterDark); // collar
  r(6, 19 + by, 12, 1, DOG.sweaterDark); // hem
  r(10, 16 + by, 5, 2, DOG.pocket); // hands-in-pocket
  // sleeves
  r(4, 13 + by, 2, 6, DOG.sweaterDark);
  r(18, 13 + by, 2, 6, DOG.sweaterDark);

  // head
  r(5, 2 + by, 12, 10, DOG.fur);
  r(5, 2 + by, 12, 1, DOG.furDark); // top shading
  r(5, 2 + by, 1, 1, 'rgba(0,0,0,0)');
  // snout
  r(16, 6 + by, 6, 4, DOG.furLight);
  r(20, 6 + by, 2, 2, DOG.nose);
  r(17, 9 + by, 3, 1, DOG.nose); // lil smile
  // floppy ear
  r(3, 1 + by + p.earDy, 4, 8, DOG.furDark);
  r(3, 1 + by + p.earDy, 4, 1, DOG.fur);
  // chill half-lidded eye
  r(13, 4 + by, 2, 1, DOG.furDark); // lid
  r(13, 5 + by, 2, 2, DOG.eye);
  r(13, 5 + by, 1, 1, '#f5efe4'); // glint
}

export interface PlayerSprites {
  idle: SpriteSet;
  walk: SpriteSet;
  jump: SpriteSet;
}

export function bakePlayer(): PlayerSprites {
  const W = 24;
  const H = 28;
  const bake = (poses: DogPose[]): SpriteSet => ({
    frames: poses.map((p) => {
      const [cv, g] = makeCanvas(W, H);
      drawDog(g, p);
      return cv;
    }),
    w: W,
    h: H,
  });
  const base: DogPose = { backLegDx: 0, frontLegDx: 0, bodyDy: 0, earDy: 0, tailDy: 0, legCrop: 0 };
  return {
    idle: bake([base, { ...base, tailDy: -1, earDy: 1, bodyDy: 1 }]),
    walk: bake([
      { ...base, backLegDx: -2, frontLegDx: 2 },
      { ...base, bodyDy: -1, earDy: 1, tailDy: -1 },
      { ...base, backLegDx: 2, frontLegDx: -2 },
      { ...base, bodyDy: -1, earDy: 1, tailDy: 1 },
    ]),
    jump: bake([{ ...base, backLegDx: -1, frontLegDx: 1, legCrop: 2, earDy: -1, tailDy: -2 }]),
  };
}

// ---------------------------------------------------------------------------
// NPCs — parametric humanoids from an NpcSkin (hair, outfit, hat, extras)
// ---------------------------------------------------------------------------

export const NPC_W = 24;
export const NPC_H = 38;

function drawNpc(g: CanvasRenderingContext2D, s: NpcSkin, bob: number, blink: boolean): void {
  const r = painter(g);
  const dark = '#241d18';

  // shoes + legs (never bob)
  r(7, 32, 4, 2, '#2f2f36');
  r(13, 32, 4, 2, '#2f2f36');
  r(7, 26, 4, 6, s.pants);
  r(13, 26, 4, 6, s.pants);

  const by = bob; // upper body breathing offset

  // torso
  r(6, 16 + by, 12, 10, s.outfit);
  r(16, 16 + by, 2, 10, s.outfitDark);
  r(6, 25 + by, 12, 1, s.outfitDark);
  // arms
  r(4, 17 + by, 2, 8, s.outfitDark);
  r(18, 17 + by, 2, 8, s.outfitDark);
  r(4, 24 + by, 2, 2, s.skin);
  r(18, 24 + by, 2, 2, s.skin);

  // head
  r(7, 6 + by, 10, 10, s.skin);
  // eye (side view, facing right)
  if (blink) {
    r(13, 10 + by, 2, 1, dark);
  } else {
    r(13, 9 + by, 2, 2, dark);
    r(13, 9 + by, 1, 1, '#ffffff');
  }
  r(15, 13 + by, 1, 1, dark); // mouth

  // hair
  const hairTop = 4 + by;
  switch (s.hairStyle) {
    case 'short':
      r(6, hairTop, 12, 3, s.hair);
      r(6, hairTop + 2, 2, 6, s.hair);
      break;
    case 'long':
      r(6, hairTop, 12, 3, s.hair);
      r(5, hairTop + 2, 3, 14, s.hair);
      break;
    case 'spiky':
      r(6, hairTop, 12, 2, s.hair);
      for (let i = 0; i < 6; i++) r(6 + i * 2, hairTop - 1 - (i % 2), 1, 2, s.hair);
      break;
    case 'bun':
      r(6, hairTop, 12, 3, s.hair);
      r(3, hairTop + 1, 3, 3, s.hair);
      break;
    case 'bald':
      r(6, hairTop + 3, 2, 5, s.hair);
      r(9, hairTop + 1, 2, 1, 'rgba(255,255,255,0.35)'); // shine
      break;
  }

  // accessories under the hat
  const acc = s.acc ?? [];
  if (acc.includes('beard')) {
    r(8, 13 + by, 8, 3, s.hair);
    r(9, 12 + by, 6, 1, s.hair);
  }
  if (acc.includes('glasses')) {
    r(12, 9 + by, 4, 3, 'rgba(20,20,25,0)');
    r(12, 9 + by, 4, 1, dark);
    r(12, 11 + by, 4, 1, dark);
    r(12, 9 + by, 1, 3, dark);
    r(15, 9 + by, 1, 3, dark);
    r(8, 10 + by, 4, 1, dark); // arm
  }
  if (acc.includes('tie')) {
    r(11, 16 + by, 2, 2, '#a83232');
    r(11, 18 + by, 2, 5, '#c14040');
  }
  if (acc.includes('apron')) {
    r(8, 18 + by, 8, 8, '#c9b28a');
    r(8, 17 + by, 8, 1, '#a89268');
    r(10, 21 + by, 4, 3, '#a89268');
  }
  if (acc.includes('scarf')) {
    r(6, 15 + by, 12, 2, '#b5563c');
    r(8, 17 + by, 2, 5, '#b5563c');
  }

  // hats
  const hc = s.hatColor ?? '#555';
  switch (s.hat) {
    case 'wizard':
      r(3, 5 + by, 18, 2, hc);
      r(6, 3 + by, 12, 2, hc);
      r(8, 1 + by, 8, 2, hc);
      r(10, -1 + by + 1, 4, 1, hc);
      r(9, 2 + by, 2, 2, '#ffe95c'); // star
      break;
    case 'grad':
      r(4, 3 + by, 16, 2, hc);
      r(11, 2 + by, 2, 1, hc);
      r(18, 4 + by, 2, 5, '#e6b83c'); // tassel
      break;
    case 'hardhat':
      r(6, 2 + by, 12, 4, hc);
      r(4, 5 + by, 16, 2, hc);
      r(8, 2 + by, 3, 1, '#f4e2a0');
      break;
    case 'crown':
      r(7, 3 + by, 10, 3, hc);
      r(7, 2 + by, 2, 1, hc);
      r(11, 2 + by, 2, 1, hc);
      r(15, 2 + by, 2, 1, hc);
      r(9, 4 + by, 2, 1, '#c94f4f'); // jewel
      break;
    case 'headset':
      r(7, 3 + by, 10, 2, hc);
      r(5, 8 + by, 2, 5, hc);
      r(17, 8 + by, 2, 5, hc);
      break;
    case 'beanie':
      r(6, 2 + by, 12, 4, hc);
      r(6, 5 + by, 12, 1, '#00000044');
      break;
    case 'cap':
      r(6, 2 + by, 12, 4, hc);
      r(15, 5 + by, 7, 2, hc);
      break;
    case 'hood':
      r(5, 2 + by, 14, 3, hc);
      r(5, 4 + by, 2, 12, hc);
      r(17, 4 + by, 2, 8, hc);
      break;
    case 'none':
      break;
  }
}

/** Bake [normal, bob, blink] frames for an NPC skin. */
export function bakeNpc(s: NpcSkin): SpriteSet {
  const frames = [
    { bob: 0, blink: false },
    { bob: 1, blink: false },
    { bob: 0, blink: true },
  ].map(({ bob, blink }) => {
    const [cv, g] = makeCanvas(NPC_W, NPC_H);
    drawNpc(g, s, bob, blink);
    return cv;
  });
  return { frames, w: NPC_W, h: NPC_H };
}

// ---------------------------------------------------------------------------
// Item icons — 16×16, one per hotbar drop
// ---------------------------------------------------------------------------

export function bakeItemIcon(kind: IconKind): HTMLCanvasElement {
  const [cv, g] = makeCanvas(16, 16);
  const r = painter(g);
  switch (kind) {
    case 'scroll':
      r(3, 2, 10, 12, '#e8dcbe');
      r(3, 2, 10, 1, '#c9b890');
      r(3, 13, 10, 1, '#c9b890');
      r(2, 1, 2, 14, '#d8c8a0');
      r(12, 1, 2, 14, '#d8c8a0');
      r(6, 5, 5, 1, '#8a7a58');
      r(6, 7, 5, 1, '#8a7a58');
      r(6, 9, 3, 1, '#8a7a58');
      r(5, 11, 6, 2, '#c94f4f');
      break;
    case 'briefcase':
      r(2, 5, 12, 8, '#7a4a2b');
      r(2, 5, 12, 1, '#94603c');
      r(6, 3, 4, 2, '#5e3820');
      r(7, 8, 2, 2, '#e6b83c');
      r(2, 9, 12, 1, '#5e3820');
      break;
    case 'dashboard':
      r(2, 3, 12, 9, '#2a3247');
      r(3, 4, 10, 7, '#1b2130');
      r(4, 8, 2, 2, '#4fc3f7');
      r(7, 6, 2, 4, '#95d5b2');
      r(10, 5, 2, 5, '#ffd166');
      r(6, 12, 4, 2, '#4a5568');
      break;
    case 'wand':
      for (let i = 0; i < 8; i++) r(3 + i, 12 - i, 2, 2, '#8a5a3b');
      r(10, 2, 4, 4, '#5cd8ff');
      r(11, 1, 2, 1, '#c8f2ff');
      r(11, 6, 2, 1, '#c8f2ff');
      r(9, 3, 1, 2, '#c8f2ff');
      r(14, 3, 1, 2, '#c8f2ff');
      break;
    case 'coinbag':
      r(4, 6, 9, 8, '#8a6b3c');
      r(5, 5, 7, 1, '#8a6b3c');
      r(6, 3, 5, 2, '#6d5430');
      r(6, 2, 5, 1, '#e6b83c');
      r(6, 9, 2, 2, '#e6b83c');
      r(9, 10, 2, 2, '#ffe95c');
      break;
    case 'lighthouse':
      r(6, 4, 5, 10, '#e8e2d4');
      r(6, 6, 5, 2, '#c94f4f');
      r(6, 10, 5, 2, '#c94f4f');
      r(5, 2, 7, 2, '#3a3f4a');
      r(6, 1, 5, 1, '#ffe95c');
      r(4, 14, 9, 1, '#8a8794');
      r(2, 2, 2, 1, '#ffe95c88');
      r(13, 2, 2, 1, '#ffe95c88');
      break;
    case 'coffee':
      r(4, 6, 8, 7, '#f4efe4');
      r(4, 6, 8, 2, '#5e3820');
      r(12, 7, 2, 4, '#f4efe4');
      r(5, 3, 1, 2, '#c8c2b4');
      r(8, 2, 1, 3, '#c8c2b4');
      r(6, 13, 5, 1, '#c8c2b4');
      break;
    case 'pigeon':
      r(4, 8, 8, 5, '#e8e2d4');
      r(3, 6, 5, 4, '#a8b6bf');
      r(6, 5, 4, 4, '#8494a0');
      r(5, 6, 1, 1, '#241d18');
      r(3, 7, 2, 1, '#e6b83c');
      r(9, 6, 4, 4, '#6d7a86');
      r(12, 9, 2, 2, '#8494a0');
      break;
    case 'sword':
      for (let i = 0; i < 8; i++) r(11 - i, 2 + i, 3, 2, '#5cd8ff');
      r(12, 1, 2, 2, '#c8f2ff');
      r(4, 10, 4, 2, '#e6b83c');
      r(3, 12, 2, 3, '#7a4a2b');
      break;
    case 'diploma':
      r(2, 6, 12, 4, '#e8dcbe');
      r(2, 6, 12, 1, '#c9b890');
      r(6, 7, 4, 2, '#9b9bff');
      r(4, 2, 8, 3, '#23252e');
      r(7, 1, 2, 1, '#23252e');
      r(11, 3, 1, 4, '#e6b83c');
      break;
    case 'envelope':
      r(2, 4, 12, 9, '#f4efe4');
      r(2, 4, 12, 1, '#c8c2b4');
      r(2, 4, 6, 5, '#e2dccc');
      r(8, 4, 6, 5, '#e2dccc');
      r(7, 8, 2, 1, '#c8c2b4');
      r(6, 9, 4, 3, '#c94f4f');
      r(7, 10, 2, 1, '#ffb0b0');
      break;
  }
  return cv;
}

// ---------------------------------------------------------------------------
// Critters
// ---------------------------------------------------------------------------

export function bakeSlime(): SpriteSet {
  const bake = (squish: boolean): HTMLCanvasElement => {
    const [cv, g] = makeCanvas(18, 13);
    const r = painter(g);
    const body = 'rgba(80,205,110,0.82)';
    const dark = 'rgba(45,150,75,0.9)';
    if (squish) {
      r(1, 7, 16, 5, body);
      r(2, 5, 14, 2, body);
      r(1, 11, 16, 1, dark);
      r(5, 7, 2, 2, '#1d3a26');
      r(10, 7, 2, 2, '#1d3a26');
      r(4, 6, 2, 1, 'rgba(230,255,235,0.8)');
    } else {
      r(3, 3, 12, 8, body);
      r(2, 5, 14, 6, body);
      r(4, 2, 8, 1, body);
      r(2, 10, 14, 1, dark);
      r(6, 5, 2, 2, '#1d3a26');
      r(11, 5, 2, 2, '#1d3a26');
      r(4, 3, 3, 2, 'rgba(230,255,235,0.8)');
    }
    return cv;
  };
  return { frames: [bake(false), bake(true)], w: 18, h: 13 };
}

export function bakeCapy(): SpriteSet {
  const bake = (blink: boolean): HTMLCanvasElement => {
    const [cv, g] = makeCanvas(24, 15);
    const r = painter(g);
    r(2, 4, 18, 8, '#9a6b42');
    r(3, 3, 16, 2, '#9a6b42');
    r(16, 2, 7, 7, '#9a6b42'); // head (faces right)
    r(21, 4, 2, 2, '#5e3f24'); // snoot
    r(17, 1, 2, 2, '#7d5433'); // ear
    r(3, 12, 3, 2, '#7d5433');
    r(9, 12, 3, 2, '#7d5433');
    r(15, 12, 3, 2, '#7d5433');
    // the emotional-support orange
    r(17, -1 + 1, 4, 3, '#ef8b2c');
    r(18, 0, 1, 1, '#3f7d2c');
    // sleepy eye
    if (blink) r(19, 4, 2, 1, '#241d18');
    else r(19, 3, 2, 2, '#241d18');
    return cv;
  };
  return { frames: [bake(false), bake(true)], w: 24, h: 15 };
}

export function bakeCat(): SpriteSet {
  const bake = (tailUp: boolean): HTMLCanvasElement => {
    const [cv, g] = makeCanvas(15, 13);
    const r = painter(g);
    const c = '#3a3f4a';
    r(3, 6, 8, 6, c); // body sitting
    r(4, 4, 6, 4, c);
    r(7, 1, 6, 6, c); // head
    r(7, 0, 2, 2, c); // ears
    r(11, 0, 2, 2, c);
    r(9, 3, 1, 1, '#8de05c'); // eyes
    r(12, 3, 1, 1, '#8de05c');
    if (tailUp) r(1, 3, 2, 8, c);
    else r(0, 8, 4, 2, c);
    return cv;
  };
  return { frames: [bake(false), bake(true)], w: 15, h: 13 };
}

export function bakeBird(tint: string): SpriteSet {
  const bake = (up: boolean): HTMLCanvasElement => {
    const [cv, g] = makeCanvas(12, 10);
    const r = painter(g);
    r(3, 4, 6, 3, tint);
    r(8, 3, 3, 3, tint);
    r(11, 4, 1, 1, '#e6b83c');
    r(9, 3, 1, 1, '#241d18');
    if (up) r(3, 1, 4, 3, tint);
    else r(3, 6, 4, 3, tint);
    return cv;
  };
  return { frames: [bake(false), bake(true)], w: 12, h: 10 };
}

export function bakePigeon(): SpriteSet {
  const bake = (peck: boolean): HTMLCanvasElement => {
    const [cv, g] = makeCanvas(11, 10);
    const r = painter(g);
    r(1, 4, 7, 4, '#8494a0');
    r(6, 2 + (peck ? 2 : 0), 4, 3, '#6d7a86');
    r(9, 3 + (peck ? 2 : 0), 2, 1, '#e6b83c');
    r(7, 3 + (peck ? 2 : 0), 1, 1, '#241d18');
    r(2, 8, 1, 2, '#c94f4f');
    r(5, 8, 1, 2, '#c94f4f');
    r(1, 4, 3, 2, '#5cbf8a44'); // neck shimmer
    return cv;
  };
  return { frames: [bake(false), bake(true)], w: 11, h: 10 };
}
