import type { Camera } from '../core/camera';
import { clamp } from '../core/utils';
import { bakePlayer, type PlayerSprites } from '../gfx/sprites';
import { drawSprite } from '../world/critters';

const WALK_SPEED = 165;
const ACCEL = 1400;
const GRAVITY = 1500;
const JUMP_V = -430;

export class Player {
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  facing = 1;
  grounded = true;
  /** Click-to-walk destination (world x), null when idle. */
  targetX: number | null = null;
  /** True while the pointer is held: target refreshes continuously. */
  wading = false;
  walked = 0;

  private sprites: PlayerSprites;
  private animT = 0;
  private keyDir = 0;
  private landImpact: ((speed: number, x: number, y: number) => void) | null = null;
  private groundAt: (x: number) => number;
  private waterAt: (x: number) => number | null;
  private worldW: number;

  constructor(
    spawnX: number,
    groundAt: (x: number) => number,
    waterAt: (x: number) => number | null,
    worldW: number,
  ) {
    this.groundAt = groundAt;
    this.waterAt = waterAt;
    this.worldW = worldW;
    this.x = spawnX;
    this.y = groundAt(spawnX);
    this.sprites = bakePlayer();
  }

  onLand(cb: (speed: number, x: number, y: number) => void): void {
    this.landImpact = cb;
  }

  /** Keyboard override: -1, 0, 1. Wins over mouse targets while active. */
  setKeyDir(dir: number): void {
    this.keyDir = dir;
    if (dir !== 0) this.targetX = null;
  }

  jump(): void {
    if (this.grounded) {
      this.vy = JUMP_V;
      this.grounded = false;
    }
  }

  stop(): void {
    this.targetX = null;
    this.vx = 0;
  }

  update(dt: number): void {
    // --- intent ------------------------------------------------------------
    let dir = 0;
    if (this.keyDir !== 0) {
      dir = this.keyDir;
    } else if (this.targetX !== null) {
      const dx = this.targetX - this.x;
      if (Math.abs(dx) < 4) {
        this.targetX = null;
        this.vx = 0;
      } else {
        dir = Math.sign(dx);
      }
    }

    // --- horizontal --------------------------------------------------------
    const surface = this.waterAt(this.x);
    this.wading = surface !== null && this.y > surface;
    const maxSpeed = WALK_SPEED * (this.wading ? 0.55 : 1);
    const want = dir * maxSpeed;
    const d = want - this.vx;
    const step = ACCEL * dt;
    this.vx += clamp(d, -step, step);
    if (dir === 0 && Math.abs(this.vx) < 8) this.vx = 0;
    const prevX = this.x;
    this.x = clamp(this.x + this.vx * dt, 16, this.worldW - 16);
    this.walked += Math.abs(this.x - prevX);
    if (this.vx !== 0) this.facing = this.vx > 0 ? 1 : -1;

    // --- vertical ------------------------------------------------------------
    const stand = this.standAt(this.x);
    if (this.grounded) {
      if (stand > this.y + 6) {
        this.grounded = false; // walked off a ledge
      } else {
        // climb/descend smoothly toward the (≤1 tile) step
        const diff = stand - this.y;
        const rate = 260 * dt;
        this.y += clamp(diff, -rate, rate);
      }
    }
    if (!this.grounded) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y >= stand && this.vy >= 0) {
        if (this.landImpact && this.vy > 320) this.landImpact(this.vy, this.x, stand);
        this.y = stand;
        this.vy = 0;
        this.grounded = true;
      }
    }

    this.animT += dt * (Math.abs(this.vx) > 20 ? 1 + Math.abs(this.vx) / WALK_SPEED : 1);
  }

  /** Terrain top under the player's feet, sampling both foot corners. */
  private standAt(x: number): number {
    return Math.min(this.groundAt(x - 5), this.groundAt(x + 5));
  }

  draw(g: CanvasRenderingContext2D, cam: Camera, time: number): void {
    let set = this.sprites.idle;
    let frame = 0;
    if (!this.grounded) {
      set = this.sprites.jump;
    } else if (Math.abs(this.vx) > 20) {
      set = this.sprites.walk;
      frame = Math.floor(this.animT * 9) % 4;
    } else {
      frame = Math.floor(time * 1.6) % 2;
    }
    drawSprite(g, cam, set, frame, this.x, this.y, this.facing < 0);
  }
}
