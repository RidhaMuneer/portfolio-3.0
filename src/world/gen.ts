import type { ExhibitContent, NpcMeta } from '../content/types';
import { exhibits, kindStyle, npcMetas } from '../content/data';
import { TILE, mulberry32 } from '../core/utils';

export type DecorType =
  | 'tree'
  | 'bush'
  | 'flower'
  | 'tuft'
  | 'rock'
  | 'mushroom'
  | 'torch'
  | 'sign'
  | 'house'
  | 'office'
  | 'workbench'
  | 'antenna'
  | 'stall'
  | 'lighthouse'
  | 'arcade'
  | 'posttower'
  | 'anvil'
  | 'weaponrack'
  | 'academy'
  | 'mailbox'
  | 'balloons'
  | 'campfire'
  | 'tombstone'
  | 'billboard'
  | 'rock67';

export interface DecorSpec {
  type: DecorType;
  tx: number;
  /** Variant selector (tree height, flower color…). */
  v?: number;
  text?: string;
}

export interface Station {
  ex: ExhibitContent;
  meta: NpcMeta;
  centerTx: number;
  /** NPC feet position, world px. */
  npcX: number;
}

export interface Pond {
  x0: number;
  x1: number;
  /** Water surface, world px. */
  surfacePx: number;
}

/** A clickable world-space rectangle (secrets, tombstones). */
export interface HotRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  tip: string;
}

export interface WorldPlan {
  wTiles: number;
  hTiles: number;
  wPx: number;
  hPx: number;
  /** Top solid tile index per column. */
  ground: Uint16Array;
  stations: Station[];
  ponds: Pond[];
  decor: DecorSpec[];
  /** Animated flame anchors (world px). big=campfire. */
  flames: { x: number; y: number; big: boolean }[];
  /** Antenna tip for websocket zaps. */
  zapAnchor: { x: number; y: number } | null;
  /** Lighthouse lamp. */
  beaconAnchor: { x: number; y: number } | null;
  secret67: HotRect;
  tombstones: HotRect[];
  spawnX: number;
  slimeXs: number[];
  capyPos: { x: number; y: number } | null;
  catPos: { x: number; y: number } | null;
  pigeonXs: number[];
}

const BASE_GROUND = 34; // tile row of the surface at world average
const STATION_W = 26; // flat tiles per station
const POND_W = 12;
const EPITAPHS = [
  'RIP jQuery — a real one',
  "here lies 'works on my machine'",
  'RIP my sleep schedule (2021–2024)',
  'IE11 — finally at peace',
];

interface Span {
  kind: 'station' | 'pond';
  start: number;
  end: number;
  level: number;
  exhibitIdx?: number;
}

export function generateWorld(): WorldPlan {
  const rng = mulberry32(0x67_67); // the sacred seed

  // --- lay out flat spans (stations + ponds) left → right ------------------
  const spans: Span[] = [];
  let cursor = 18; // spawn pad
  for (let i = 0; i < exhibits.length; i++) {
    if (i > 0) cursor += 13 + Math.floor(rng() * 8);
    const level = BASE_GROUND + Math.round((rng() - 0.5) * 6);
    spans.push({ kind: 'station', start: cursor, end: cursor + STATION_W, level, exhibitIdx: i });
    cursor += STATION_W;
    // a pond after the 3rd and 7th stations
    if (i === 2 || i === 6) {
      cursor += 8 + Math.floor(rng() * 5);
      spans.push({ kind: 'pond', start: cursor, end: cursor + POND_W, level });
      cursor += POND_W;
    }
  }
  const wTiles = cursor + 30; // end pad (world edge)
  const hTiles = 60;

  // --- heightmap: flat at spans, walkable ±1 random walk between -----------
  const ground = new Uint16Array(wTiles).fill(BASE_GROUND);
  fillPath(ground, 0, BASE_GROUND, spans[0].start, spans[0].level, rng);
  ground.fill(BASE_GROUND, 0, 1);
  for (let i = 0; i < spans.length; i++) {
    const s = spans[i];
    ground.fill(s.level, s.start, s.end);
    const next = spans[i + 1];
    if (next) fillPath(ground, s.end - 1, s.level, next.start, next.level, rng);
    else fillPath(ground, s.end - 1, s.level, wTiles - 1, BASE_GROUND - 2, rng);
  }

  // --- carve pond basins inside their flat spans (steps stay ≤ 1) ----------
  const ponds: Pond[] = [];
  for (const s of spans) {
    if (s.kind !== 'pond') continue;
    const dip = [1, 2, 2, 2, 2, 2, 2, 1];
    for (let i = 0; i < dip.length; i++) ground[s.start + 2 + i] = s.level + dip[i];
    ponds.push({
      x0: (s.start + 1) * TILE,
      x1: (s.end - 1) * TILE,
      surfacePx: s.level * TILE + 6,
    });
  }

  const groundPx = (tx: number): number => ground[Math.max(0, Math.min(wTiles - 1, tx))] * TILE;
  const stationSpans = spans.filter((s) => s.kind === 'station');

  // --- stations + their themed decor ---------------------------------------
  const stations: Station[] = [];
  const decor: DecorSpec[] = [];
  const flames: WorldPlan['flames'] = [];
  let zapAnchor: WorldPlan['zapAnchor'] = null;
  let beaconAnchor: WorldPlan['beaconAnchor'] = null;
  const pigeonXs: number[] = [];
  let catPos: WorldPlan['catPos'] = null;

  const torch = (tx: number): void => {
    decor.push({ type: 'torch', tx });
    flames.push({ x: tx * TILE + 8, y: groundPx(tx) - 16, big: false });
  };

  for (const span of stationSpans) {
    const ex = exhibits[span.exhibitIdx!];
    const meta = npcMetas.find((m) => m.exhibitId === ex.id)!;
    const c = Math.floor((span.start + span.end) / 2);
    stations.push({ ex, meta, centerTx: c, npcX: c * TILE + 8 });

    decor.push({ type: 'sign', tx: c - 6, text: kindStyle[ex.kind].label.toUpperCase() });
    torch(c - 9);
    torch(c + 9);

    switch (ex.kind) {
      case 'profile':
        decor.push({ type: 'house', tx: c + 2 });
        decor.push({ type: 'campfire', tx: c - 3 });
        flames.push({ x: (c - 3) * TILE + 10, y: groundPx(c - 3) - 10, big: true });
        catPos = { x: (c + 5) * TILE, y: groundPx(c + 2) - 78 };
        break;
      case 'experience':
        if (ex.id === 'wls') decor.push({ type: 'office', tx: c + 2 });
        else {
          decor.push({ type: 'lighthouse', tx: c + 3 });
          beaconAnchor = { x: (c + 3) * TILE + 28, y: groundPx(c + 3) - 102 };
        }
        break;
      case 'project':
        if (ex.id === 'dashboard-generator') decor.push({ type: 'workbench', tx: c + 2 });
        if (ex.id === 'realtime') {
          decor.push({ type: 'antenna', tx: c + 3 });
          zapAnchor = { x: (c + 3) * TILE + 10, y: groundPx(c + 3) - 78 };
        }
        if (ex.id === 'payments-search') decor.push({ type: 'stall', tx: c + 2 });
        if (ex.id === 'java-game') decor.push({ type: 'arcade', tx: c + 2 });
        if (ex.id === 'social-api') {
          decor.push({ type: 'posttower', tx: c + 3 });
          pigeonXs.push((c + 1) * TILE, (c + 6) * TILE);
        }
        break;
      case 'skills':
        decor.push({ type: 'anvil', tx: c + 2 });
        decor.push({ type: 'weaponrack', tx: c + 5 });
        decor.push({ type: 'campfire', tx: c + 8 });
        flames.push({ x: (c + 8) * TILE + 10, y: groundPx(c + 8) - 10, big: true });
        break;
      case 'education':
        decor.push({ type: 'academy', tx: c + 2 });
        break;
      case 'contact':
        decor.push({ type: 'mailbox', tx: c + 2 });
        decor.push({ type: 'balloons', tx: c + 5 });
        break;
    }
  }

  // --- tombstone graveyard in the gap after education -----------------------
  const tombstones: HotRect[] = [];
  {
    const eduSpan = stationSpans[stationSpans.length - 2];
    const start = eduSpan.end + 2;
    EPITAPHS.forEach((text, i) => {
      const tx = start + i * 3;
      decor.push({ type: 'tombstone', tx, v: i });
      tombstones.push({
        id: `tomb-${i}`,
        x: tx * TILE - 2,
        y: groundPx(tx) - 18,
        w: 20,
        h: 20,
        tip: text,
      });
    });
  }

  // --- billboard before the final station ------------------------------------
  decor.push({ type: 'billboard', tx: stationSpans[stationSpans.length - 1].start - 10 });

  // --- the sacred numbers, carved into a rock mid-world -----------------------
  const rock67tx = Math.floor((stationSpans[4].end + stationSpans[5].start) / 2) - 1;
  decor.push({ type: 'rock67', tx: rock67tx });
  const secret67: HotRect = {
    id: '67',
    x: rock67tx * TILE - 4,
    y: groundPx(rock67tx) - 14,
    w: 28,
    h: 16,
    tip: '…is that…?',
  };

  // --- ambient vegetation ------------------------------------------------------
  const stationCore = (tx: number): boolean =>
    stationSpans.some((s) => tx > s.start + 2 && tx < s.end - 2);
  const inPond = (tx: number): boolean =>
    ponds.some((p) => tx * TILE >= p.x0 - 2 * TILE && tx * TILE <= p.x1 + 2 * TILE);
  const nearLandmark = (tx: number): boolean =>
    Math.abs(tx - rock67tx) < 3 ||
    tombstones.some((t) => Math.abs(tx * TILE - t.x) < 40) ||
    Math.abs(tx - (stationSpans[stationSpans.length - 1].start - 10)) < 6;

  for (let tx = 4; tx < wTiles - 6; tx++) {
    if (inPond(tx) || nearLandmark(tx)) continue;
    const roll = rng();
    if (!stationCore(tx)) {
      if (roll < 0.055) {
        decor.push({ type: 'tree', tx, v: Math.floor(rng() * 3) });
        tx += 3;
        continue;
      }
      if (roll < 0.09) decor.push({ type: 'bush', tx, v: Math.floor(rng() * 2) });
    }
    if (roll >= 0.09 && roll < 0.16) decor.push({ type: 'flower', tx, v: Math.floor(rng() * 4) });
    else if (roll < 0.3) decor.push({ type: 'tuft', tx, v: Math.floor(rng() * 3) });
    else if (roll < 0.33) decor.push({ type: 'rock', tx, v: Math.floor(rng() * 2) });
    else if (roll < 0.35) decor.push({ type: 'mushroom', tx });
  }

  // --- critters ------------------------------------------------------------------
  const slimeXs = [1, 3, 5, 7, 9].map((si) => {
    const a = stationSpans[si].end;
    const b = stationSpans[si + 1] ? stationSpans[si + 1].start : a + 8;
    return Math.floor((a + b) / 2) * TILE;
  });
  const capyPos = ponds.length
    ? {
        x: ponds[0].x0 - 30,
        y: ground[Math.floor(ponds[0].x0 / TILE) - 2] * TILE,
      }
    : null;

  return {
    wTiles,
    hTiles,
    wPx: wTiles * TILE,
    hPx: hTiles * TILE,
    ground,
    stations,
    ponds,
    decor,
    flames,
    zapAnchor,
    beaconAnchor,
    secret67,
    tombstones,
    spawnX: 8 * TILE,
    slimeXs,
    capyPos,
    catPos,
    pigeonXs,
  };
}

/**
 * Random-walk the heightmap from (x0,level0) to (x1,level1) with |step| ≤ 1
 * per column so every slope stays walkable without jumping.
 */
function fillPath(
  ground: Uint16Array,
  x0: number,
  level0: number,
  x1: number,
  level1: number,
  rng: () => number,
): void {
  let level = level0;
  for (let x = x0 + 1; x < x1; x++) {
    const remaining = x1 - x;
    const diff = level1 - level;
    let step: number;
    if (Math.abs(diff) >= remaining) {
      step = Math.sign(diff);
    } else {
      const r = rng();
      step = r < 0.3 ? -1 : r < 0.6 ? 1 : 0;
      if (Math.abs(diff) > remaining - 3) step = Math.sign(diff);
    }
    level += step;
    ground[x] = level;
  }
}
