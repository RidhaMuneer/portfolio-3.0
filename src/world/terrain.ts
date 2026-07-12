import type { Camera } from '../core/camera';
import { FONT_BODY, TILE, hash2, makeCanvas } from '../core/utils';
import type { DecorSpec, WorldPlan } from './gen';

const CHUNK = 1024; // px per pre-rendered slice

const C = {
  grass: '#3fae4e',
  grassDark: '#2f8f3f',
  grassDeep: '#25703a',
  dirt: '#8a5a3b',
  dirtDark: '#7a4f34',
  dirtDeep: '#6b4227',
  stone: '#767681',
  stoneDark: '#63636e',
  wood: '#8a5a3b',
  woodDark: '#5e3f24',
  plank: '#9a6b42',
};

/** Set the body font at `px`, shrinking until `text` fits within `maxW`. */
function fitFont(g: CanvasRenderingContext2D, text: string, px: number, maxW: number): void {
  let size = px;
  g.font = `${size}px ${FONT_BODY}`;
  while (size > 8 && g.measureText(text).width > maxW) {
    size -= 1;
    g.font = `${size}px ${FONT_BODY}`;
  }
}

/**
 * The whole terrain (tiles + static decor) is baked once into chunk canvases,
 * then each frame is just a couple of drawImage calls.
 */
export class Terrain {
  private chunks: HTMLCanvasElement[] = [];
  private plan: WorldPlan;

  constructor(plan: WorldPlan) {
    this.plan = plan;
  }

  get chunkCount(): number {
    return Math.ceil(this.plan.wPx / CHUNK);
  }

  bakeAll(): void {
    for (let i = 0; i < this.chunkCount; i++) this.bake(i);
  }

  draw(g: CanvasRenderingContext2D, cam: Camera): void {
    const anchor = (0 - cam.x) * cam.zoom + cam.viewW / 2;
    const anchorY = (0 - cam.y) * cam.zoom + cam.viewH / 2;
    const w = CHUNK * cam.zoom;
    const first = Math.max(0, Math.floor(cam.left / CHUNK));
    const last = Math.min(this.chunkCount - 1, Math.floor(cam.right / CHUNK));
    for (let i = first; i <= last; i++) {
      g.drawImage(
        this.chunks[i],
        Math.floor(anchor + i * w),
        Math.floor(anchorY),
        Math.ceil(w) + 1,
        Math.ceil(this.plan.hPx * cam.zoom),
      );
    }
  }

  private bake(ci: number): void {
    const { plan } = this;
    const [cv, g] = makeCanvas(CHUNK, plan.hPx);
    const x0px = ci * CHUNK;
    const tx0 = Math.floor(x0px / TILE);
    const tx1 = Math.min(plan.wTiles - 1, Math.ceil((x0px + CHUNK) / TILE));

    // --- tiles ------------------------------------------------------------
    for (let tx = tx0; tx <= tx1; tx++) {
      const gy = plan.ground[tx];
      const lx = tx * TILE - x0px;
      const dirtDepth = 7 + Math.floor(hash2(tx, 999) * 3);
      for (let ty = gy; ty < plan.hTiles; ty++) {
        const depth = ty - gy;
        const y = ty * TILE;
        let base: string;
        if (depth < dirtDepth) base = hash2(tx, ty) < 0.5 ? C.dirt : C.dirtDark;
        else base = hash2(tx, ty) < 0.5 ? C.stone : C.stoneDark;
        g.fillStyle = base;
        g.fillRect(lx, y, TILE, TILE);
        // speckle noise
        for (let s = 0; s < 5; s++) {
          const hx = hash2(tx * 31 + s, ty * 17 + s);
          const hy = hash2(tx * 13 + s, ty * 71 + s);
          g.fillStyle = hash2(tx + s, ty - s) < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.06)';
          g.fillRect(lx + Math.floor(hx * 14), y + Math.floor(hy * 14), 2, 2);
        }
        // ore sparkle deep down
        if (depth >= dirtDepth && hash2(tx * 7, ty * 3) < 0.04) {
          const ore = hash2(tx, ty * 5) < 0.5 ? '#e6b83c' : '#5cd8ff';
          g.fillStyle = ore;
          const ox = lx + 3 + Math.floor(hash2(tx, ty + 1) * 9);
          const oy = y + 3 + Math.floor(hash2(tx + 1, ty) * 9);
          g.fillRect(ox, oy, 3, 2);
          g.fillRect(ox + 3, oy + 2, 2, 2);
        }
      }

      // grass cap
      const topY = gy * TILE;
      g.fillStyle = C.grassDark;
      g.fillRect(lx, topY, TILE, 6);
      g.fillStyle = C.grass;
      g.fillRect(lx, topY, TILE, 3);
      // ragged grass teeth hanging into the dirt
      for (let s = 0; s < 4; s++) {
        if (hash2(tx * 5 + s, gy) < 0.5) {
          g.fillStyle = C.grassDeep;
          g.fillRect(lx + s * 4 + 1, topY + 6, 2, 2 + Math.floor(hash2(tx + s, gy) * 3));
        }
      }
      // little blades above the surface
      for (let s = 0; s < 3; s++) {
        if (hash2(tx * 9 + s, gy * 3) < 0.4) {
          g.fillStyle = s % 2 ? C.grass : C.grassDark;
          g.fillRect(lx + 2 + s * 5, topY - 2 - Math.floor(hash2(tx, s) * 2), 1, 3);
        }
      }
      // side grass where a neighbor column is lower
      const gL = plan.ground[Math.max(0, tx - 1)];
      const gR = plan.ground[Math.min(plan.wTiles - 1, tx + 1)];
      if (gL > gy) {
        g.fillStyle = C.grassDark;
        g.fillRect(lx, topY, 2, Math.min(gL - gy, 1) * TILE);
      }
      if (gR > gy) {
        g.fillStyle = C.grassDark;
        g.fillRect(lx + TILE - 2, topY, 2, Math.min(gR - gy, 1) * TILE);
      }
    }

    // --- water ------------------------------------------------------------
    for (const pond of plan.ponds) {
      if (pond.x1 < x0px || pond.x0 > x0px + CHUNK) continue;
      for (let tx = Math.floor(pond.x0 / TILE); tx < Math.ceil(pond.x1 / TILE); tx++) {
        const lx = tx * TILE - x0px;
        const bottom = plan.ground[tx] * TILE;
        if (bottom <= pond.surfacePx) continue;
        g.fillStyle = 'rgba(58,140,220,0.55)';
        g.fillRect(lx, pond.surfacePx, TILE, bottom - pond.surfacePx);
        g.fillStyle = 'rgba(190,230,255,0.7)';
        g.fillRect(lx, pond.surfacePx, TILE, 2);
      }
    }

    // --- static decor (with margin so wide props span chunk borders) -------
    const decors = plan.decor.filter((d) => {
      const dx = d.tx * TILE;
      return dx > x0px - 256 && dx < x0px + CHUNK + 256;
    });
    const order: Record<string, number> = { tree: 0, bush: 1 };
    decors.sort((a, b) => (order[a.type] ?? 2) - (order[b.type] ?? 2));
    for (const d of decors) {
      const lx = d.tx * TILE - x0px;
      const gy = plan.ground[d.tx] * TILE;
      this.paintDecor(g, d, lx, gy);
    }

    // --- depth fog toward the bottom ---------------------------------------
    const grad = g.createLinearGradient(0, plan.hPx * 0.62, 0, plan.hPx);
    grad.addColorStop(0, 'rgba(12,9,18,0)');
    grad.addColorStop(1, 'rgba(12,9,18,0.62)');
    g.fillStyle = grad;
    g.fillRect(0, plan.hPx * 0.62, CHUNK, plan.hPx * 0.38);

    this.chunks[ci] = cv;
  }

  // -------------------------------------------------------------------------
  // Decor painters. x = tile-left in chunk px, gy = surface y (chunk px).
  // -------------------------------------------------------------------------

  private paintDecor(g: CanvasRenderingContext2D, d: DecorSpec, x: number, gy: number): void {
    const r = (rx: number, ry: number, rw: number, rh: number, c: string): void => {
      g.fillStyle = c;
      g.fillRect(rx, ry, rw, rh);
    };
    const v = d.v ?? 0;

    switch (d.type) {
      case 'tree': {
        const h = 42 + v * 12;
        r(x + 5, gy - h, 6, h, '#6d4426');
        r(x + 5, gy - h, 2, h, '#5e3a20');
        for (let i = 1; i < 4; i++) r(x + 7, gy - (h * i) / 4, 1, 3, '#4a2f18');
        const cy = gy - h;
        const leaf = v === 1 ? '#2c8f5e' : '#2f8f3f';
        const leafHi = v === 1 ? '#3cae74' : '#3fae4e';
        r(x - 12, cy - 14, 40, 18, leaf);
        r(x - 6, cy - 24, 28, 14, leaf);
        r(x - 1, cy - 30, 18, 8, leaf);
        r(x - 8, cy - 21, 16, 6, leafHi);
        r(x + 8, cy - 12, 18, 5, leafHi);
        r(x - 2, cy - 28, 8, 3, leafHi);
        break;
      }
      case 'bush':
        r(x - 4, gy - 8, 24, 8, '#2f8f3f');
        r(x, gy - 12, 14, 6, '#3fae4e');
        if (v === 1) {
          r(x + 2, gy - 6, 2, 2, '#c94f4f');
          r(x + 10, gy - 8, 2, 2, '#c94f4f');
          r(x + 15, gy - 5, 2, 2, '#c94f4f');
        }
        break;
      case 'flower': {
        const colors = ['#ffd166', '#ef8354', '#c77dff', '#ff9fb2'];
        r(x + 7, gy - 6, 1, 6, '#2f8f3f');
        r(x + 5, gy - 9, 5, 4, colors[v % 4]);
        r(x + 6, gy - 8, 2, 2, '#fff3c4');
        break;
      }
      case 'tuft':
        for (let i = 0; i < 4 + v; i++) {
          r(x + 2 + i * 3, gy - 3 - Math.floor(hash2(x + i, gy) * 4), 1, 5, i % 2 ? '#3fae4e' : '#2f8f3f');
        }
        break;
      case 'rock':
        r(x + 2, gy - 6 - v * 2, 12 + v * 4, 6 + v * 2, '#8a8794');
        r(x + 3, gy - 7 - v * 2, 10 + v * 4, 2, '#a0a0ac');
        break;
      case 'mushroom':
        r(x + 6, gy - 4, 3, 4, '#e8dcbe');
        r(x + 3, gy - 8, 9, 4, '#c94f4f');
        r(x + 5, gy - 7, 2, 2, '#f4efe4');
        r(x + 9, gy - 6, 2, 1, '#f4efe4');
        break;
      case 'torch':
        r(x + 7, gy - 12, 3, 12, '#6d4426');
        r(x + 6, gy - 13, 5, 3, '#e6b83c');
        break;
      case 'campfire':
        r(x - 2, gy - 3, 24, 3, '#4a2f18');
        r(x + 2, gy - 6, 16, 4, '#6d4426');
        r(x - 4, gy - 2, 4, 2, '#8a8794');
        r(x + 20, gy - 2, 4, 2, '#8a8794');
        break;
      case 'sign': {
        r(x + 7, gy - 12, 3, 12, C.woodDark);
        // board sized to fit the label
        g.font = `12px ${FONT_BODY}`;
        const label = d.text ?? '';
        const bw = Math.max(46, Math.ceil(g.measureText(label).width) + 16);
        const bx = x + 9 - Math.floor(bw / 2);
        r(bx, gy - 26, bw, 16, C.plank);
        r(bx, gy - 26, bw, 2, '#b58455');
        r(bx, gy - 12, bw, 2, C.woodDark);
        g.textAlign = 'center';
        g.fillStyle = '#3a2413';
        g.fillText(label, x + 9, gy - 15);
        g.textAlign = 'left';
        break;
      }
      case 'house': {
        // walls
        r(x, gy - 48, 104, 48, C.plank);
        for (let i = 1; i < 6; i++) r(x, gy - 48 + i * 8, 104, 1, 'rgba(0,0,0,0.15)');
        r(x, gy - 48, 104, 2, C.woodDark);
        // roof
        r(x - 10, gy - 56, 124, 10, '#6d4426');
        r(x + 2, gy - 66, 100, 10, '#7a4f2e');
        r(x + 16, gy - 76, 72, 10, '#6d4426');
        r(x - 10, gy - 57, 124, 2, '#8a5f38');
        // chimney
        r(x + 78, gy - 88, 12, 22, '#8a8794');
        r(x + 76, gy - 90, 16, 4, '#63636e');
        // door
        r(x + 12, gy - 30, 18, 30, C.woodDark);
        r(x + 14, gy - 28, 14, 28, '#4a2f18');
        r(x + 25, gy - 16, 2, 2, '#e6b83c');
        // window, warm glow
        r(x + 56, gy - 34, 24, 18, C.woodDark);
        r(x + 58, gy - 32, 20, 14, '#ffd98a');
        r(x + 67, gy - 32, 2, 14, C.woodDark);
        r(x + 58, gy - 26, 20, 2, C.woodDark);
        break;
      }
      case 'office': {
        r(x, gy - 88, 96, 88, '#7c8794');
        r(x, gy - 88, 96, 2, '#55606c');
        r(x + 94, gy - 88, 2, 88, '#55606c');
        // window grid
        for (let row = 0; row < 3; row++) {
          for (let col = 0; col < 4; col++) {
            const lit = hash2(col, row) < 0.4;
            r(x + 8 + col * 22, gy - 78 + row * 20, 14, 12, lit ? '#ffe9a0' : '#bfe3ff');
            r(x + 8 + col * 22, gy - 78 + row * 20, 14, 2, 'rgba(255,255,255,0.5)');
          }
        }
        // entrance
        r(x + 36, gy - 26, 24, 26, '#2a3247');
        r(x + 38, gy - 24, 20, 24, '#9fc4e8');
        r(x + 47, gy - 24, 2, 24, '#2a3247');
        // rooftop sign
        r(x + 20, gy - 102, 56, 14, '#2a3247');
        g.font = `12px ${FONT_BODY}`;
        g.textAlign = 'center';
        g.fillStyle = '#ffd166';
        g.fillText('W L S', x + 48, gy - 92);
        g.textAlign = 'left';
        r(x + 80, gy - 96, 2, 8, '#55606c');
        break;
      }
      case 'workbench': {
        r(x, gy - 22, 48, 6, C.plank);
        r(x + 2, gy - 16, 4, 16, C.woodDark);
        r(x + 42, gy - 16, 4, 16, C.woodDark);
        // gear
        r(x + 8, gy - 34, 12, 12, '#8a8794');
        r(x + 12, gy - 38, 4, 4, '#8a8794');
        r(x + 12, gy - 26, 4, 4, '#63636e');
        r(x + 4, gy - 30, 4, 4, '#63636e');
        r(x + 20, gy - 30, 4, 4, '#63636e');
        r(x + 11, gy - 31, 6, 6, '#3a3f4a');
        // blueprint
        r(x + 26, gy - 28, 16, 6, '#4a7ab5');
        r(x + 28, gy - 27, 12, 1, '#bfe3ff');
        r(x + 28, gy - 25, 8, 1, '#bfe3ff');
        break;
      }
      case 'antenna': {
        r(x + 8, gy - 72, 4, 72, '#63636e');
        r(x + 2, gy - 50, 16, 3, '#8a8794');
        r(x + 4, gy - 30, 12, 3, '#8a8794');
        r(x, gy - 62, 8, 8, '#a0a0ac'); // dish
        r(x - 2, gy - 60, 2, 4, '#c94f4f');
        r(x + 7, gy - 78, 6, 6, '#c94f4f'); // beacon tip
        r(x + 8, gy - 77, 2, 2, '#ffb0b0');
        break;
      }
      case 'stall': {
        r(x + 2, gy - 46, 4, 46, C.woodDark);
        r(x + 58, gy - 46, 4, 46, C.woodDark);
        for (let i = 0; i < 8; i++) r(x - 2 + i * 9, gy - 54, 9, 10, i % 2 ? '#c94f4f' : '#f4efe4');
        r(x - 2, gy - 44, 68, 2, C.woodDark);
        r(x, gy - 20, 64, 12, C.plank);
        r(x, gy - 20, 64, 2, '#b58455');
        // coins on the counter
        r(x + 8, gy - 24, 6, 4, '#e6b83c');
        r(x + 16, gy - 26, 6, 6, '#ffe95c');
        r(x + 40, gy - 24, 8, 4, '#e6b83c');
        break;
      }
      case 'lighthouse': {
        r(x + 4, gy - 96, 40, 96, '#e8e2d4');
        r(x + 4, gy - 88, 40, 12, '#c94f4f');
        r(x + 4, gy - 56, 40, 12, '#c94f4f');
        r(x + 4, gy - 24, 40, 12, '#c94f4f');
        r(x + 40, gy - 96, 4, 96, 'rgba(0,0,0,0.15)');
        // lamp room
        r(x + 2, gy - 100, 44, 4, '#3a3f4a');
        r(x + 8, gy - 112, 32, 12, '#3a3f4a');
        r(x + 12, gy - 110, 24, 8, '#ffe95c');
        r(x + 6, gy - 118, 36, 6, '#c94f4f');
        r(x + 20, gy - 122, 8, 4, '#c94f4f');
        break;
      }
      case 'arcade': {
        r(x, gy - 52, 36, 52, '#3a3f4a');
        r(x, gy - 52, 36, 2, '#23252e');
        r(x + 34, gy - 52, 2, 52, '#23252e');
        r(x - 2, gy - 58, 40, 8, '#c94f4f'); // marquee
        r(x + 4, gy - 57, 4, 4, '#ffe95c');
        r(x + 12, gy - 57, 4, 4, '#5cd8ff');
        r(x + 20, gy - 57, 4, 4, '#98ff98');
        r(x + 28, gy - 57, 4, 4, '#ff98ff');
        // screen
        r(x + 4, gy - 46, 28, 20, '#10131c');
        r(x + 8, gy - 42, 4, 4, '#98ff98');
        r(x + 18, gy - 40, 4, 4, '#c94f4f');
        r(x + 24, gy - 34, 4, 4, '#ffe95c');
        r(x + 8, gy - 32, 12, 2, '#5cd8ff');
        // control panel
        r(x + 2, gy - 24, 32, 6, '#55606c');
        r(x + 8, gy - 26, 3, 3, '#c94f4f');
        r(x + 22, gy - 25, 6, 3, '#e6b83c');
        break;
      }
      case 'posttower': {
        r(x + 4, gy - 80, 6, 80, C.woodDark);
        r(x + 46, gy - 80, 6, 80, C.woodDark);
        r(x, gy - 84, 56, 6, '#6d4426');
        r(x + 2, gy - 64, 52, 24, C.plank);
        r(x + 2, gy - 34, 52, 20, C.plank);
        // pigeonholes
        for (let i = 0; i < 3; i++) {
          r(x + 8 + i * 15, gy - 60, 10, 10, '#2b2118');
          r(x + 8 + i * 15, gy - 30, 10, 10, '#2b2118');
        }
        // one resident pigeon
        r(x + 9 + 15, gy - 58, 8, 6, '#8494a0');
        r(x + 15 + 15, gy - 60, 4, 4, '#6d7a86');
        // flag
        r(x + 26, gy - 98, 2, 16, '#63636e');
        r(x + 28, gy - 98, 12, 7, '#95d5b2');
        break;
      }
      case 'anvil': {
        r(x - 2, gy - 8, 36, 8, '#6d4426');
        r(x + 2, gy - 22, 28, 6, '#3a3f4a');
        r(x + 24, gy - 20, 8, 4, '#3a3f4a');
        r(x + 10, gy - 16, 10, 4, '#23252e');
        r(x + 6, gy - 12, 18, 4, '#3a3f4a');
        r(x + 2, gy - 22, 28, 2, '#55606c');
        break;
      }
      case 'weaponrack': {
        r(x, gy - 36, 4, 36, C.woodDark);
        r(x + 36, gy - 36, 4, 36, C.woodDark);
        r(x - 2, gy - 40, 44, 5, C.plank);
        // sword
        r(x + 8, gy - 32, 3, 18, '#5cd8ff');
        r(x + 6, gy - 14, 7, 3, '#e6b83c');
        r(x + 9, gy - 11, 2, 5, '#6d4426');
        // staff with orb
        r(x + 19, gy - 30, 2, 22, '#6d4426');
        r(x + 17, gy - 34, 6, 6, '#c77dff');
        r(x + 18, gy - 33, 2, 2, '#e8ccff');
        // hammer
        r(x + 29, gy - 32, 3, 20, '#6d4426');
        r(x + 25, gy - 34, 11, 6, '#63636e');
        break;
      }
      case 'academy': {
        // steps
        r(x - 8, gy - 6, 128, 6, '#b0aca0');
        r(x - 4, gy - 10, 120, 4, '#c4c0b4');
        // pillars
        for (let i = 0; i < 4; i++) {
          r(x + 2 + i * 30, gy - 62, 12, 52, '#d8d3c8');
          r(x + 2 + i * 30, gy - 62, 3, 52, '#eae6dc');
          r(x + 2 + i * 30, gy - 12, 12, 2, '#b0aca0');
        }
        // pediment
        r(x - 6, gy - 70, 124, 10, '#c4c0b4');
        r(x + 8, gy - 78, 96, 8, '#d8d3c8');
        r(x + 24, gy - 86, 64, 8, '#c4c0b4');
        r(x + 40, gy - 92, 32, 6, '#d8d3c8');
        // doorway
        r(x + 44, gy - 48, 24, 38, '#2b2118');
        // banner
        r(x + 48, gy - 70, 16, 26, '#5c3a6e');
        r(x + 52, gy - 62, 8, 8, '#e6b83c');
        // flag
        r(x + 54, gy - 106, 2, 14, '#63636e');
        r(x + 56, gy - 106, 14, 6, '#c77dff');
        break;
      }
      case 'mailbox': {
        r(x + 10, gy - 20, 4, 20, C.woodDark);
        r(x + 2, gy - 34, 22, 14, '#c94f4f');
        r(x + 2, gy - 34, 22, 3, '#e07070');
        r(x + 20, gy - 30, 4, 6, '#2b2118');
        r(x + 24, gy - 40, 2, 10, '#e6b83c'); // flag up
        r(x + 22, gy - 40, 6, 3, '#e6b83c');
        // HIRE ME sign
        r(x + 40, gy - 30, 3, 30, C.woodDark);
        r(x + 28, gy - 44, 30, 16, '#ffd166');
        r(x + 28, gy - 44, 30, 2, '#b58455');
        g.font = `11px ${FONT_BODY}`;
        g.textAlign = 'center';
        g.fillStyle = '#5e3f24';
        g.fillText('HIRE', x + 43, gy - 37);
        g.fillText('ME!', x + 43, gy - 30);
        g.textAlign = 'left';
        break;
      }
      case 'balloons': {
        const cols = ['#c94f4f', '#ffe95c', '#5cd8ff'];
        for (let i = 0; i < 3; i++) {
          const bx = x + i * 8;
          const byy = gy - 44 - (i % 2) * 6;
          r(bx, byy, 8, 10, cols[i]);
          r(bx + 1, byy - 1, 6, 1, cols[i]);
          r(bx + 1, byy + 10, 6, 1, cols[i]);
          r(bx + 2, byy + 1, 2, 3, 'rgba(255,255,255,0.5)');
          r(bx + 3, byy + 11, 1, gy - 6 - (byy + 11), 'rgba(255,255,255,0.35)');
        }
        r(x + 8, gy - 8, 8, 8, '#8a8794'); // weight
        break;
      }
      case 'tombstone': {
        if (v % 2 === 0) {
          r(x, gy - 18, 16, 18, '#8a8794');
          r(x + 2, gy - 20, 12, 2, '#8a8794');
          r(x - 2, gy - 2, 20, 2, '#63636e');
          g.font = `10px ${FONT_BODY}`;
          g.textAlign = 'center';
          g.fillStyle = '#4a4a52';
          g.fillText('RIP', x + 8, gy - 9);
          g.textAlign = 'left';
        } else {
          r(x + 6, gy - 20, 4, 20, '#8a8794');
          r(x, gy - 14, 16, 4, '#8a8794');
          r(x + 6, gy - 20, 2, 20, '#a0a0ac');
        }
        break;
      }
      case 'billboard': {
        r(x + 8, gy - 56, 6, 56, '#4a3a2a');
        r(x + 134, gy - 56, 6, 56, '#4a3a2a');
        r(x - 4, gy - 116, 156, 64, '#23252e');
        r(x - 2, gy - 114, 152, 60, '#10131c');
        r(x - 4, gy - 116, 156, 3, '#ff71ce'); // vice-city trim
        r(x - 4, gy - 55, 156, 3, '#01cdfe');
        g.textAlign = 'center';
        fitFont(g, 'THIS PORTFOLIO SHIPPED', 16, 140);
        g.fillStyle = '#e8e2d4';
        g.fillText('THIS PORTFOLIO SHIPPED', x + 74, gy - 96);
        fitFont(g, 'BEFORE GTA VI', 26, 140);
        g.fillStyle = '#ffe95c';
        g.fillText('BEFORE GTA VI', x + 74, gy - 74);
        fitFont(g, '— certified 2026 moment —', 13, 140);
        g.fillStyle = '#8a8794';
        g.fillText('— certified 2026 moment —', x + 74, gy - 62);
        g.textAlign = 'left';
        break;
      }
      case 'rock67': {
        r(x - 4, gy - 12, 30, 12, '#8a8794');
        r(x - 2, gy - 14, 26, 3, '#a0a0ac');
        r(x + 2, gy - 6, 4, 2, '#63636e');
        r(x + 18, gy - 9, 4, 2, '#63636e');
        g.font = `12px ${FONT_BODY}`;
        g.textAlign = 'center';
        g.fillStyle = '#4a4a52';
        g.fillText('6 7', x + 11, gy - 4);
        g.textAlign = 'left';
        break;
      }
    }
  }
}
