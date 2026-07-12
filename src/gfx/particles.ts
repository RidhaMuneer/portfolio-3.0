import type { Camera } from '../core/camera';
import { FONT_BODY, outlineText } from '../core/utils';

interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
  fade: boolean;
}

export class Particles {
  private arr: P[] = [];

  private push(p: P): void {
    if (this.arr.length > 600) this.arr.shift();
    this.arr.push(p);
  }

  dust(x: number, y: number, n = 5): void {
    for (let i = 0; i < n; i++) {
      this.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y - Math.random() * 4,
        vx: (Math.random() - 0.5) * 40,
        vy: -Math.random() * 30,
        life: 0.5,
        maxLife: 0.5,
        size: 2 + Math.random() * 2,
        color: '#b89b72',
        gravity: 40,
        fade: true,
      });
    }
  }

  confetti(x: number, y: number, n = 40): void {
    const colors = ['#c94f4f', '#ffe95c', '#5cd8ff', '#98ff98', '#ff98ff', '#ffc789'];
    for (let i = 0; i < n; i++) {
      this.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 260,
        vy: -80 - Math.random() * 220,
        life: 1.4 + Math.random() * 0.8,
        maxLife: 2,
        size: 3,
        color: colors[i % colors.length],
        gravity: 320,
        fade: true,
      });
    }
  }

  splash(x: number, y: number, n = 10): void {
    for (let i = 0; i < n; i++) {
      this.push({
        x: x + (Math.random() - 0.5) * 12,
        y,
        vx: (Math.random() - 0.5) * 90,
        vy: -60 - Math.random() * 120,
        life: 0.6,
        maxLife: 0.6,
        size: 2,
        color: '#9fd0f5',
        gravity: 420,
        fade: true,
      });
    }
  }

  sparkle(x: number, y: number, color: string, n = 8): void {
    for (let i = 0; i < n; i++) {
      this.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 50,
        vy: -20 - Math.random() * 40,
        life: 0.7,
        maxLife: 0.7,
        size: 2,
        color,
        gravity: -10,
        fade: true,
      });
    }
  }

  firefly(x: number, y: number): void {
    this.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 18,
      vy: (Math.random() - 0.5) * 14,
      life: 2.5 + Math.random() * 2,
      maxLife: 4.5,
      size: 2,
      color: '#d8ff7a',
      gravity: -2,
      fade: true,
    });
  }

  zap(x: number, y: number): void {
    for (let i = 0; i < 7; i++) {
      this.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y - i * 3,
        vx: (Math.random() - 0.5) * 120,
        vy: -40 - Math.random() * 80,
        life: 0.3,
        maxLife: 0.3,
        size: 2,
        color: i % 2 ? '#5cd8ff' : '#c8f2ff',
        gravity: 0,
        fade: true,
      });
    }
  }

  leaf(x: number, y: number): void {
    this.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 20 - 8,
      vy: 14 + Math.random() * 12,
      life: 2.6,
      maxLife: 2.6,
      size: 3,
      color: Math.random() < 0.5 ? '#3fae4e' : '#2f8f3f',
      gravity: 4,
      fade: true,
    });
  }

  update(dt: number): void {
    for (let i = this.arr.length - 1; i >= 0; i--) {
      const p = this.arr[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.arr.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  draw(g: CanvasRenderingContext2D, cam: Camera): void {
    for (const p of this.arr) {
      const alpha = p.fade ? Math.min(1, (p.life / p.maxLife) * 1.6) : 1;
      g.globalAlpha = alpha;
      g.fillStyle = p.color;
      const s = Math.max(2, Math.round(p.size * cam.zoom * 0.75));
      g.fillRect(cam.sx(p.x), cam.sy(p.y), s, s);
    }
    g.globalAlpha = 1;
  }
}

interface Floater {
  text: string;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  screenSpace: boolean;
}

/** Floating combat-text style labels ("+100 aura", NPC barks…). */
export class Floaters {
  private arr: Floater[] = [];

  add(text: string, x: number, y: number, color = '#ffe95c', size = 15, life = 1.3): void {
    if (this.arr.length > 40) this.arr.shift();
    this.arr.push({ text, x, y, vy: -26, life, maxLife: life, color, size, screenSpace: false });
  }

  update(dt: number): void {
    for (let i = this.arr.length - 1; i >= 0; i--) {
      const f = this.arr[i];
      f.life -= dt;
      f.y += f.vy * dt;
      f.vy *= 0.96;
      if (f.life <= 0) this.arr.splice(i, 1);
    }
  }

  draw(g: CanvasRenderingContext2D, cam: Camera): void {
    for (const f of this.arr) {
      const alpha = Math.min(1, (f.life / f.maxLife) * 2.2);
      g.globalAlpha = alpha;
      g.font = `${Math.round(f.size * Math.max(1, cam.zoom * 0.55))}px ${FONT_BODY}`;
      g.textAlign = 'center';
      outlineText(g, f.text, cam.sx(f.x), cam.sy(f.y), f.color);
      g.textAlign = 'left';
    }
    g.globalAlpha = 1;
  }
}
