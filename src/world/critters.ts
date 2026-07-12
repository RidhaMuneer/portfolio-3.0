import type { Camera } from '../core/camera';
import { bakeBird, bakeCapy, bakeCat, bakePigeon, bakeSlime, type SpriteSet } from '../gfx/sprites';
import type { WorldPlan } from './gen';

export type CritterKind = 'slime' | 'capy' | 'cat' | 'bird' | 'pigeon';

export interface Critter {
  kind: CritterKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  homeX: number;
  grounded: boolean;
  timer: number;
  squishT: number;
  dir: number;
  sprites: SpriteSet;
  /** Fixed altitude for birds. */
  flyY: number;
}

/** Draw a baked sprite at world feet-position, optionally x-flipped. */
export function drawSprite(
  g: CanvasRenderingContext2D,
  cam: Camera,
  s: SpriteSet,
  frame: number,
  feetX: number,
  feetY: number,
  flip: boolean,
  scale = 1,
): void {
  const img = s.frames[frame % s.frames.length];
  const w = Math.round(s.w * cam.zoom * scale);
  const h = Math.round(s.h * cam.zoom * scale);
  const sx = cam.sx(feetX) - Math.round(w / 2);
  const sy = cam.sy(feetY) - h;
  if (flip) {
    g.save();
    g.scale(-1, 1);
    g.drawImage(img, -sx - w, sy, w, h);
    g.restore();
  } else {
    g.drawImage(img, sx, sy, w, h);
  }
}

export class Critters {
  list: Critter[] = [];
  private groundAt: (x: number) => number;

  constructor(plan: WorldPlan, groundAt: (x: number) => number) {
    this.groundAt = groundAt;
    const slime = bakeSlime();
    for (const x of plan.slimeXs) {
      this.list.push({
        kind: 'slime',
        x,
        y: groundAt(x),
        vx: 0,
        vy: 0,
        homeX: x,
        grounded: true,
        timer: 1 + Math.random() * 2,
        squishT: 0,
        dir: 1,
        sprites: slime,
        flyY: 0,
      });
    }
    if (plan.capyPos) {
      this.list.push({
        kind: 'capy',
        x: plan.capyPos.x,
        y: plan.capyPos.y,
        vx: 0,
        vy: 0,
        homeX: plan.capyPos.x,
        grounded: true,
        timer: 0,
        squishT: 0,
        dir: 1,
        sprites: bakeCapy(),
        flyY: 0,
      });
    }
    if (plan.catPos) {
      this.list.push({
        kind: 'cat',
        x: plan.catPos.x,
        y: plan.catPos.y,
        vx: 0,
        vy: 0,
        homeX: plan.catPos.x,
        grounded: true,
        timer: 0,
        squishT: 0,
        dir: -1,
        sprites: bakeCat(),
        flyY: 0,
      });
    }
    const pigeon = bakePigeon();
    for (const x of plan.pigeonXs) {
      this.list.push({
        kind: 'pigeon',
        x,
        y: groundAt(x),
        vx: 0,
        vy: 0,
        homeX: x,
        grounded: true,
        timer: Math.random() * 2,
        squishT: 0,
        dir: 1,
        sprites: pigeon,
        flyY: 0,
      });
    }
    // ambient birds
    const tints = ['#5a8fd8', '#c96a6a', '#d8b45a'];
    for (let i = 0; i < 3; i++) {
      const x = Math.random() * plan.wPx;
      this.list.push({
        kind: 'bird',
        x,
        y: 0,
        vx: 40 + Math.random() * 35,
        vy: 0,
        homeX: 0,
        grounded: false,
        timer: 0,
        squishT: 0,
        dir: 1,
        sprites: bakeBird(tints[i]),
        flyY: 120 + Math.random() * 160,
      });
    }
  }

  update(dt: number, worldW: number): void {
    for (const c of this.list) {
      c.squishT = Math.max(0, c.squishT - dt);
      switch (c.kind) {
        case 'slime': {
          if (c.grounded) {
            c.timer -= dt;
            c.vx = 0;
            if (c.timer <= 0) {
              c.grounded = false;
              c.vy = -170;
              const away = c.x - c.homeX;
              c.dir = Math.abs(away) > 70 ? -Math.sign(away) : Math.random() < 0.5 ? -1 : 1;
              c.vx = c.dir * (30 + Math.random() * 30);
              c.timer = 1 + Math.random() * 2.2;
            }
          } else {
            c.vy += 560 * dt;
            c.x += c.vx * dt;
            c.y += c.vy * dt;
            const gy = this.groundAt(c.x);
            if (c.y >= gy && c.vy > 0) {
              c.y = gy;
              c.grounded = true;
              c.vy = 0;
              c.squishT = Math.max(c.squishT, 0.18);
            }
          }
          break;
        }
        case 'pigeon': {
          if (c.grounded) {
            c.timer -= dt;
            if (c.timer <= 0) {
              c.grounded = false;
              c.vy = -90;
              c.dir = Math.abs(c.x - c.homeX) > 30 ? -Math.sign(c.x - c.homeX) : Math.random() < 0.5 ? -1 : 1;
              c.vx = c.dir * 26;
              c.timer = 0.8 + Math.random() * 2.4;
            }
          } else {
            c.vy += 500 * dt;
            c.x += c.vx * dt;
            c.y += c.vy * dt;
            const gy = this.groundAt(c.x);
            if (c.y >= gy && c.vy > 0) {
              c.y = gy;
              c.grounded = true;
              c.vy = 0;
              c.vx = 0;
            }
          }
          break;
        }
        case 'bird': {
          c.x += c.vx * dt;
          c.y = c.flyY + Math.sin(c.x * 0.02) * 12;
          if (c.x > worldW + 60) {
            c.x = -50;
            c.flyY = 100 + Math.random() * 180;
          }
          break;
        }
        case 'capy':
        case 'cat':
          c.timer += dt;
          break;
      }
    }
  }

  draw(g: CanvasRenderingContext2D, cam: Camera, time: number): void {
    for (const c of this.list) {
      if (c.x < cam.left - 60 || c.x > cam.right + 60) continue;
      let frame = 0;
      switch (c.kind) {
        case 'slime':
          frame = c.grounded || c.squishT > 0 ? 1 : 0;
          break;
        case 'capy':
          frame = Math.sin(time * 0.8 + 1) > 0.86 ? 1 : 0;
          break;
        case 'cat':
          frame = Math.sin(time * 1.4) > 0.4 ? 1 : 0;
          break;
        case 'bird':
          frame = Math.floor(time * 7 + c.flyY) % 2;
          break;
        case 'pigeon':
          frame = c.grounded && Math.sin(time * 5 + c.homeX) > 0.5 ? 1 : 0;
          break;
      }
      drawSprite(g, cam, c.sprites, frame, c.x, c.y, c.dir < 0);
    }
  }

  /** Topmost critter whose box contains the world point. */
  hitTest(wx: number, wy: number): Critter | null {
    for (const c of this.list) {
      if (c.kind === 'bird') continue;
      const hw = c.sprites.w / 2 + 4;
      const h = c.sprites.h + 6;
      if (wx > c.x - hw && wx < c.x + hw && wy > c.y - h && wy < c.y + 4) return c;
    }
    return null;
  }
}
