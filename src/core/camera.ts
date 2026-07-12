import { clamp, lerp } from './utils';

/**
 * A camera looking at world-space (px). Zoom is the world→screen scale.
 * All world drawing goes through toScreen so pixels land on integers.
 */
export class Camera {
  x = 0;
  y = 0;
  zoom = 2;
  targetZoom = 2;
  viewW = 0;
  viewH = 0;

  private shakeAmp = 0;
  private worldW: number;
  private worldH: number;

  constructor(worldW: number, worldH: number) {
    this.worldW = worldW;
    this.worldH = worldH;
  }

  resize(viewW: number, viewH: number): void {
    this.viewW = viewW;
    this.viewH = viewH;
    // Keep enough world visible on tiny screens, chunky pixels on big ones.
    const base = viewH < 760 ? 2 : viewH < 1100 ? 2.5 : 3;
    this.targetZoom = clamp(this.targetZoom, Math.max(1.75, base - 0.75), 3.5);
    if (this.zoom === 2 && base !== 2) this.zoom = this.targetZoom = base;
    this.clampToWorld();
  }

  adjustZoom(steps: number): void {
    this.targetZoom = clamp(this.targetZoom - steps * 0.25, 1.75, 3.5);
  }

  follow(px: number, py: number, lookAhead: number, dt: number): void {
    const t = 1 - Math.pow(0.001, dt);
    this.x = lerp(this.x, px + lookAhead, t);
    this.y = lerp(this.y, py, t * 0.8);
    this.zoom = lerp(this.zoom, this.targetZoom, 1 - Math.pow(0.005, dt));
    this.clampToWorld();
  }

  snapTo(px: number, py: number): void {
    this.x = px;
    this.y = py;
    this.clampToWorld();
  }

  shake(amp: number): void {
    this.shakeAmp = Math.max(this.shakeAmp, amp);
  }

  update(dt: number): void {
    this.shakeAmp = Math.max(0, this.shakeAmp - dt * 24);
  }

  private clampToWorld(): void {
    const hw = this.viewW / 2 / this.zoom;
    const hh = this.viewH / 2 / this.zoom;
    this.x = clamp(this.x, hw, this.worldW - hw);
    // Allow looking up into the sky but never below the world floor.
    this.y = clamp(this.y, hh * 0.25, this.worldH - hh);
  }

  /** World px → screen px (integer-rounded to keep pixel art crisp). */
  sx(wx: number): number {
    const shake = this.shakeAmp > 0 ? (Math.random() - 0.5) * this.shakeAmp : 0;
    return Math.round((wx - this.x) * this.zoom + this.viewW / 2 + shake);
  }

  sy(wy: number): number {
    const shake = this.shakeAmp > 0 ? (Math.random() - 0.5) * this.shakeAmp : 0;
    return Math.round((wy - this.y) * this.zoom + this.viewH / 2 + shake);
  }

  /** Screen px → world px. */
  wx(sx: number): number {
    return (sx - this.viewW / 2) / this.zoom + this.x;
  }

  wy(sy: number): number {
    return (sy - this.viewH / 2) / this.zoom + this.y;
  }

  /** Visible world-space rect. */
  get left(): number {
    return this.x - this.viewW / 2 / this.zoom;
  }
  get right(): number {
    return this.x + this.viewW / 2 / this.zoom;
  }
  get top(): number {
    return this.y - this.viewH / 2 / this.zoom;
  }
  get bottom(): number {
    return this.y + this.viewH / 2 / this.zoom;
  }
}
