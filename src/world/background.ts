import type { Camera } from '../core/camera';
import { clamp, hash2, lerp, lerpColor, smoothstep } from '../core/utils';

/** Full day-night cycle length, seconds. */
export const DAY_LEN = 180;

interface SkyStop {
  t: number;
  top: string;
  bottom: string;
}

/** Sky gradient keyframes across one cycle (0 = sunrise). */
const SKY: SkyStop[] = [
  { t: 0.0, top: '#e88b5f', bottom: '#ffd9a0' },
  { t: 0.08, top: '#6db3e8', bottom: '#b8e3f8' },
  { t: 0.3, top: '#5aa7e8', bottom: '#a8ddf8' },
  { t: 0.45, top: '#7fa3d8', bottom: '#ffc890' },
  { t: 0.52, top: '#4a4878', bottom: '#ff8a5c' },
  { t: 0.6, top: '#171736', bottom: '#3d3355' },
  { t: 0.75, top: '#0b0f24', bottom: '#1a2138' },
  { t: 0.9, top: '#171736', bottom: '#3d3355' },
  { t: 1.0, top: '#e88b5f', bottom: '#ffd9a0' },
];

export class Background {
  /** 0 = full day, 1 = full night. */
  nightFactor(time: number): number {
    const p = this.phase(time);
    const dusk = smoothstep(0.48, 0.62, p);
    const dawn = 1 - smoothstep(0.88, 1.0, p);
    return clamp(Math.min(dusk, dawn), 0, 1);
  }

  phase(time: number): number {
    return ((time / DAY_LEN) % 1 + 1) % 1;
  }

  draw(g: CanvasRenderingContext2D, cam: Camera, time: number): void {
    const { viewW: w, viewH: h } = cam;
    const p = this.phase(time);
    const night = this.nightFactor(time);

    // --- sky gradient -----------------------------------------------------
    let a = SKY[0];
    let b = SKY[SKY.length - 1];
    for (let i = 0; i < SKY.length - 1; i++) {
      if (p >= SKY[i].t && p <= SKY[i + 1].t) {
        a = SKY[i];
        b = SKY[i + 1];
        break;
      }
    }
    const f = (p - a.t) / Math.max(0.0001, b.t - a.t);
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, lerpColor(a.top, b.top, f));
    grad.addColorStop(1, lerpColor(a.bottom, b.bottom, f));
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    // --- stars -------------------------------------------------------------
    if (night > 0.05) {
      for (let i = 0; i < 130; i++) {
        const px = (hash2(i, 1) * 2600 - cam.x * 0.08 + 5200) % (w + 40) - 20;
        const py = hash2(i, 2) * h * 0.62;
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 2 + i * 1.7));
        g.fillStyle = `rgba(235,240,255,${(night * tw).toFixed(2)})`;
        const s = hash2(i, 3) < 0.15 ? 3 : 2;
        g.fillRect(px, py, s, s);
        if (s === 3) g.fillRect(px + 1, py - 1, 1, 5);
      }
    }

    // --- sun / moon --------------------------------------------------------
    const isDay = p < 0.5;
    const arc = isDay ? p / 0.5 : (p - 0.5) / 0.5;
    const cx = w * (0.06 + 0.88 * arc);
    const cy = h * 0.5 - Math.sin(arc * Math.PI) * h * 0.38;
    if (isDay) {
      g.fillStyle = 'rgba(255,236,150,0.25)';
      g.fillRect(cx - 26, cy - 26, 52, 52);
      g.fillStyle = '#ffe084';
      g.fillRect(cx - 17, cy - 17, 34, 34);
      g.fillStyle = '#fff3b8';
      g.fillRect(cx - 12, cy - 12, 24, 24);
    } else {
      g.fillStyle = 'rgba(220,228,255,0.15)';
      g.fillRect(cx - 22, cy - 22, 44, 44);
      g.fillStyle = '#d8ddf0';
      g.fillRect(cx - 15, cy - 15, 30, 30);
      g.fillStyle = '#b8c0dd';
      g.fillRect(cx - 8, cy - 6, 8, 8);
      g.fillRect(cx + 2, cy + 4, 6, 6);
      g.fillRect(cx + 4, cy - 10, 5, 5);
    }

    // --- far mountains -------------------------------------------------------
    const mBase = h * 0.78;
    const mColor = lerpColor('#7590b8', '#141a30', night);
    g.fillStyle = mColor;
    this.ridge(g, cam, w, mBase, 0.12, 90, 160, 11);
    // --- forest hills ---------------------------------------------------------
    const hColor = lerpColor('#4a8a5c', '#0f1c22', night);
    g.fillStyle = hColor;
    this.ridge(g, cam, w, h * 0.88, 0.28, 40, 90, 23);
    // tree bumps on the hills
    const tColor = lerpColor('#3a7a4c', '#0c161b', night);
    g.fillStyle = tColor;
    const toff = cam.x * 0.28;
    for (let i = 0; i < w / 46 + 2; i++) {
      const gx = Math.floor((toff + i * 46) / 46);
      if (hash2(gx, 77) < 0.55) {
        const bx = gx * 46 - toff;
        const bh = 18 + hash2(gx, 78) * 22;
        const by = h * 0.88 - 30 - hash2(gx, 79) * 50;
        g.fillRect(bx, by - bh, 20, bh);
        g.fillRect(bx + 4, by - bh - 8, 12, 10);
      }
    }

    // --- clouds -----------------------------------------------------------------
    const cAlpha = lerp(0.85, 0.2, night);
    for (let i = 0; i < 9; i++) {
      const speed = 6 + hash2(i, 5) * 10;
      const px = ((hash2(i, 4) * 3400 + time * speed - cam.x * 0.22) % (w + 360) + w + 360) % (w + 360) - 180;
      const py = 30 + hash2(i, 6) * h * 0.34;
      const s = 0.7 + hash2(i, 7) * 0.9;
      g.fillStyle = `rgba(255,255,255,${cAlpha.toFixed(2)})`;
      g.fillRect(px, py + 8 * s, 96 * s, 14 * s);
      g.fillRect(px + 14 * s, py, 52 * s, 12 * s);
      g.fillRect(px + 52 * s, py + 3 * s, 34 * s, 10 * s);
      g.fillStyle = `rgba(200,215,235,${(cAlpha * 0.7).toFixed(2)})`;
      g.fillRect(px, py + 18 * s, 96 * s, 4 * s);
    }
  }

  /** A parallax ridge silhouette built from deterministic noise. */
  private ridge(
    g: CanvasRenderingContext2D,
    cam: Camera,
    w: number,
    baseY: number,
    parallax: number,
    minH: number,
    maxH: number,
    seed: number,
  ): void {
    const step = 42;
    const off = cam.x * parallax;
    const first = Math.floor(off / step) - 1;
    g.beginPath();
    g.moveTo(-10, baseY + 200);
    for (let i = 0; i <= w / step + 2; i++) {
      const gi = first + i;
      const hgt = minH + hash2(gi, seed) * (maxH - minH);
      const x = gi * step - off;
      g.lineTo(x, baseY - hgt);
      g.lineTo(x + step * 0.55, baseY - hgt * (0.72 + hash2(gi, seed + 1) * 0.2));
    }
    g.lineTo(w + 10, baseY + 200);
    g.closePath();
    g.fill();
  }
}
