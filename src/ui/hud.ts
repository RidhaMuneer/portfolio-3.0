import type { NpcMeta } from '../content/types';
import {
  FONT_BODY,
  FONT_PIXEL,
  clamp,
  easeOutCubic,
  outlineText,
  rarityColor,
} from '../core/utils';

export interface HudAction {
  type: 'mute' | 'help' | 'slot' | 'dot';
  index: number;
}

export interface TooltipLine {
  text: string;
  color: string;
}

export interface HudDrawState {
  met: Set<string>;
  metCount: number;
  total: number;
  aura: number;
  muted: boolean;
  time: number;
  playerX: number;
  worldW: number;
  bossVisible: boolean;
  bossHp: number; // 0..1
  mouseX: number;
  mouseY: number;
}

interface FeedLine {
  text: string;
  color: string;
  born: number;
}

interface Toast {
  title: string;
  desc: string;
  t: number;
}

const FEED_LIFE = 9;
const TOAST_LIFE = 4;

export class Hud {
  tooltip: TooltipLine[] | null = null;

  private feedArr: FeedLine[] = [];
  private toasts: Toast[] = [];
  private now = 0;
  // hit rects recorded during draw, consumed by hitTest
  private slotRects: { x: number; y: number; s: number }[] = [];
  private dotRects: { x: number; y: number; s: number }[] = [];
  private muteRect = { x: 0, y: 0, s: 0 };
  private helpRect = { x: 0, y: 0, s: 0 };
  private hotbarBottom = 70;
  private metas: NpcMeta[];
  private icons: HTMLCanvasElement[];
  private accents: string[];

  constructor(metas: NpcMeta[], icons: HTMLCanvasElement[], accents: string[]) {
    this.metas = metas;
    this.icons = icons;
    this.accents = accents;
  }

  feed(text: string, color = '#e8ecff'): void {
    this.feedArr.push({ text, color, born: this.now });
    if (this.feedArr.length > 7) this.feedArr.shift();
  }

  toast(title: string, desc: string): void {
    this.toasts.push({ title, desc, t: 0 });
  }

  update(dt: number): void {
    this.now += dt;
    if (this.toasts.length) {
      this.toasts[0].t += dt;
      if (this.toasts[0].t > TOAST_LIFE) this.toasts.shift();
    }
    this.feedArr = this.feedArr.filter((f) => this.now - f.born < FEED_LIFE);
  }

  hitTest(x: number, y: number): HudAction | null {
    const inside = (r: { x: number; y: number; s: number }): boolean =>
      x >= r.x && x <= r.x + r.s && y >= r.y && y <= r.y + r.s;
    if (inside(this.muteRect)) return { type: 'mute', index: 0 };
    if (inside(this.helpRect)) return { type: 'help', index: 0 };
    for (let i = 0; i < this.slotRects.length; i++) {
      if (inside(this.slotRects[i])) return { type: 'slot', index: i };
    }
    for (let i = 0; i < this.dotRects.length; i++) {
      const r = this.dotRects[i];
      if (x >= r.x - 4 && x <= r.x + r.s + 4 && y >= r.y - 4 && y <= r.y + r.s + 4)
        return { type: 'dot', index: i };
    }
    return null;
  }

  draw(g: CanvasRenderingContext2D, w: number, h: number, s: HudDrawState): void {
    const compact = w < 760;
    this.drawHotbar(g, w, s, compact);
    this.drawMinimap(g, w, s, compact);
    this.drawRightCluster(g, w, h, s, compact);
    this.drawFeed(g, h);
    this.drawBossBar(g, w, h, s);
    this.drawToast(g, w);
    this.drawTooltip(g, w, h, s);
  }

  // --- hotbar ---------------------------------------------------------------

  private drawHotbar(g: CanvasRenderingContext2D, w: number, s: HudDrawState, compact: boolean): void {
    const n = this.metas.length;
    const gap = 4;
    const slot = compact ? clamp(Math.floor((w - 24 - (n - 1) * gap) / n), 24, 34) : 42;
    const x0 = 10;
    const y0 = 10;
    this.slotRects = [];
    const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '★'];

    for (let i = 0; i < n; i++) {
      const x = x0 + i * (slot + gap);
      this.slotRects.push({ x, y: y0, s: slot });
      const met = s.met.has(this.metas[i].exhibitId);
      g.fillStyle = met ? 'rgba(38,48,96,0.88)' : 'rgba(22,28,56,0.82)';
      g.fillRect(x, y0, slot, slot);
      g.strokeStyle = '#0e1330';
      g.lineWidth = 2;
      g.strokeRect(x + 1, y0 + 1, slot - 2, slot - 2);
      g.strokeStyle = met ? 'rgba(150,170,255,0.5)' : 'rgba(120,135,200,0.28)';
      g.lineWidth = 1;
      g.strokeRect(x + 2.5, y0 + 2.5, slot - 5, slot - 5);

      if (met) {
        const icon = this.icons[i];
        const scale = slot >= 38 ? 2 : 1;
        const iw = 16 * scale;
        g.drawImage(icon, x + (slot - iw) / 2, y0 + (slot - iw) / 2, iw, iw);
      } else {
        g.font = `${compact ? 13 : 19}px ${FONT_BODY}`;
        g.fillStyle = 'rgba(160,170,210,0.5)';
        g.textAlign = 'center';
        g.fillText('?', x + slot / 2, y0 + slot / 2 + 6);
        g.textAlign = 'left';
      }
      if (!compact) {
        g.font = `10px ${FONT_BODY}`;
        g.fillStyle = 'rgba(220,228,255,0.75)';
        g.fillText(labels[i] ?? '', x + 3, y0 + 11);
      }
    }

    // lore progress
    const py = y0 + slot + 16;
    g.font = `15px ${FONT_BODY}`;
    outlineText(g, `LORE ${s.metCount}/${s.total}`, x0 + 2, py, '#ffe95c');
    const bw = compact ? 90 : 130;
    g.fillStyle = 'rgba(14,19,48,0.85)';
    g.fillRect(x0 + 92, py - 10, bw, 8);
    g.fillStyle = '#e6b83c';
    g.fillRect(x0 + 93, py - 9, (bw - 2) * (s.metCount / s.total), 6);
    // on small screens the aura counter shares this row instead of
    // floating over the hotbar
    if (compact) {
      g.font = `16px ${FONT_BODY}`;
      g.textAlign = 'right';
      outlineText(g, `☆ ${s.aura} aura`, w - 12, py, '#ffe95c');
      g.textAlign = 'left';
    }
    this.hotbarBottom = py + 6;
  }

  // --- minimap ------------------------------------------------------------------

  private drawMinimap(g: CanvasRenderingContext2D, w: number, s: HudDrawState, compact: boolean): void {
    const mw = compact ? w - 24 : Math.min(w * 0.4, 460);
    const mh = 24;
    // desktop: centered on screen — at the very top when it clears the
    // hotbar and hearts, otherwise centered just below the hotbar row.
    // compact: full width below the hotbar.
    const mx = compact ? 12 : Math.round((w - mw) / 2);
    const hotbarRight = 10 + this.metas.length * 46 + 10;
    const heartsLeft = w - 12 - 10 * 20 - 10;
    const fitsTop = !compact && mx > hotbarRight && mx + mw < heartsLeft;
    const my = fitsTop ? 10 : this.hotbarBottom + 8;
    this.dotRects = [];

    g.fillStyle = 'rgba(14,19,44,0.8)';
    g.fillRect(mx, my, mw, mh);
    g.strokeStyle = 'rgba(120,140,220,0.4)';
    g.lineWidth = 1;
    g.strokeRect(mx + 0.5, my + 0.5, mw - 1, mh - 1);
    g.fillStyle = 'rgba(150,170,255,0.25)';
    g.fillRect(mx + 8, my + mh / 2, mw - 16, 1);

    for (let i = 0; i < this.metas.length; i++) {
      const nx = mx + 10 + ((mw - 20) * (i + 0.5)) / this.metas.length;
      const met = s.met.has(this.metas[i].exhibitId);
      const ds = 8;
      this.dotRects.push({ x: nx - ds / 2, y: my + mh / 2 - ds / 2, s: ds });
      if (met) {
        g.fillStyle = this.accents[i];
        g.fillRect(nx - 4, my + mh / 2 - 4, 8, 8);
        g.fillStyle = 'rgba(255,255,255,0.85)';
        g.fillRect(nx - 1, my + mh / 2 - 1, 2, 2);
      } else {
        g.fillStyle = 'rgba(30,38,72,0.9)';
        g.fillRect(nx - 4, my + mh / 2 - 4, 8, 8);
        g.strokeStyle = this.accents[i];
        g.strokeRect(nx - 3.5, my + mh / 2 - 3.5, 7, 7);
      }
    }

    // player marker
    const px = mx + 10 + (mw - 20) * clamp(s.playerX / s.worldW, 0, 1);
    g.fillStyle = '#ffe95c';
    g.beginPath();
    g.moveTo(px, my + 4);
    g.lineTo(px + 4, my - 2);
    g.lineTo(px - 4, my - 2);
    g.closePath();
    g.fill();

    g.font = `12px ${FONT_BODY}`;
    g.fillStyle = 'rgba(220,228,255,0.5)';
    g.textAlign = 'center';
    g.fillText('map · lit square = fast travel', mx + mw / 2, my + mh + 13);
    g.textAlign = 'left';
  }

  // --- hearts / aura / buttons -----------------------------------------------------

  private drawRightCluster(
    g: CanvasRenderingContext2D,
    w: number,
    h: number,
    s: HudDrawState,
    compact: boolean,
  ): void {
    if (compact) {
      // small screens: aura lives on the LORE row; only the two buttons
      // remain, tucked into the bottom-right corner away from everything.
      const bs = 34;
      const y = h - bs - 12;
      this.muteRect = { x: w - 12 - bs * 2 - 8, y, s: bs };
      this.helpRect = { x: w - 12 - bs, y, s: bs };
      this.drawButtons(g, s.muted);
      return;
    }

    // hearts
    let y = 12;
    const hs = 18;
    const total = 10;
    const x0 = w - 12 - total * (hs + 2);
    for (let i = 0; i < total; i++) {
      this.heart(g, x0 + i * (hs + 2), y, hs);
    }
    y += hs + 10;

    // aura
    g.font = `16px ${FONT_BODY}`;
    g.textAlign = 'right';
    outlineText(g, `☆ ${s.aura} aura`, w - 14, y + 12, '#ffe95c');
    g.textAlign = 'left';
    y += 22;

    // mute + help buttons
    const bs = 30;
    this.muteRect = { x: w - 12 - bs * 2 - 6, y, s: bs };
    this.helpRect = { x: w - 12 - bs, y, s: bs };
    this.drawButtons(g, s.muted);
  }

  private drawButtons(g: CanvasRenderingContext2D, muted: boolean): void {
    for (const [r, glyph] of [
      [this.muteRect, muted ? '🔇' : '🔊'],
      [this.helpRect, '?'],
    ] as const) {
      g.fillStyle = 'rgba(22,28,56,0.85)';
      g.fillRect(r.x, r.y, r.s, r.s);
      g.strokeStyle = 'rgba(120,140,220,0.45)';
      g.strokeRect(r.x + 0.5, r.y + 0.5, r.s - 1, r.s - 1);
      g.font = glyph === '?' ? `13px ${FONT_PIXEL}` : `15px ${FONT_BODY}`;
      g.textAlign = 'center';
      g.fillStyle = '#dfe6ff';
      g.fillText(glyph, r.x + r.s / 2, r.y + r.s / 2 + 6);
      g.textAlign = 'left';
    }
  }

  private heart(g: CanvasRenderingContext2D, x: number, y: number, s: number): void {
    const u = s / 8;
    g.fillStyle = '#d0453f';
    g.fillRect(x, y + u, 3 * u, 2 * u);
    g.fillRect(x + 5 * u, y + u, 3 * u, 2 * u);
    g.fillRect(x, y + 2 * u, 8 * u, 3 * u);
    g.fillRect(x + u, y + 5 * u, 6 * u, u);
    g.fillRect(x + 2 * u, y + 6 * u, 4 * u, u);
    g.fillRect(x + 3 * u, y + 7 * u, 2 * u, u);
    g.fillStyle = '#ff8a7a';
    g.fillRect(x + u, y + 2 * u, u, u);
  }

  // --- feed ----------------------------------------------------------------------

  private drawFeed(g: CanvasRenderingContext2D, h: number): void {
    g.font = `17px ${FONT_BODY}`;
    for (let i = 0; i < this.feedArr.length; i++) {
      const f = this.feedArr[i];
      const age = this.now - f.born;
      const alpha = age > FEED_LIFE - 2 ? (FEED_LIFE - age) / 2 : 1;
      g.globalAlpha = clamp(alpha, 0, 1);
      const y = h - 16 - (this.feedArr.length - 1 - i) * 20;
      outlineText(g, f.text, 12, y, f.color);
    }
    g.globalAlpha = 1;
  }

  // --- boss bar -------------------------------------------------------------------

  private drawBossBar(g: CanvasRenderingContext2D, w: number, h: number, s: HudDrawState): void {
    if (!s.bossVisible) return;
    const bw = Math.min(460, w - 60);
    const bx = (w - bw) / 2;
    const by = h - 74;
    g.font = `10px ${FONT_PIXEL}`;
    g.textAlign = 'center';
    outlineText(g, 'UNEMPLOYMENT', bx + bw / 2, by - 8, '#ff7a6d');
    g.textAlign = 'left';
    g.fillStyle = 'rgba(10,10,18,0.85)';
    g.fillRect(bx, by, bw, 16);
    g.strokeStyle = '#000';
    g.lineWidth = 2;
    g.strokeRect(bx, by, bw, 16);
    const grad = g.createLinearGradient(0, by, 0, by + 16);
    grad.addColorStop(0, '#e05a4e');
    grad.addColorStop(1, '#8c2f26');
    g.fillStyle = grad;
    g.fillRect(bx + 2, by + 2, (bw - 4) * clamp(s.bossHp, 0, 1), 12);
    g.font = `12px ${FONT_BODY}`;
    g.textAlign = 'center';
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.fillText(s.bossHp > 0 ? '1 HP (it is very weak)' : '0 HP', bx + bw / 2, by + 12);
    g.textAlign = 'left';
  }

  // --- achievement toast --------------------------------------------------------------

  private drawToast(g: CanvasRenderingContext2D, w: number): void {
    const t = this.toasts[0];
    if (!t) return;
    const slideIn = easeOutCubic(clamp(t.t / 0.35, 0, 1));
    const slideOut = 1 - easeOutCubic(clamp((t.t - (TOAST_LIFE - 0.4)) / 0.4, 0, 1));
    const prog = Math.min(slideIn, slideOut);

    g.font = `10px ${FONT_PIXEL}`;
    const tw = Math.max(g.measureText(t.title).width + 60, 280);
    const x = (w - tw) / 2;
    const y = -64 + prog * 112;

    g.fillStyle = 'rgba(20,16,8,0.92)';
    g.fillRect(x, y, tw, 52);
    g.strokeStyle = '#e6b83c';
    g.lineWidth = 2;
    g.strokeRect(x + 1, y + 1, tw - 2, 50);
    g.font = `12px ${FONT_BODY}`;
    g.fillStyle = '#e6b83c';
    g.textAlign = 'center';
    g.fillText('🏆 ACHIEVEMENT UNLOCKED', x + tw / 2, y + 15);
    g.font = `10px ${FONT_PIXEL}`;
    g.fillStyle = '#ffe95c';
    g.fillText(t.title, x + tw / 2, y + 31);
    g.font = `14px ${FONT_BODY}`;
    g.fillStyle = '#d8dcf0';
    g.fillText(t.desc, x + tw / 2, y + 46);
    g.textAlign = 'left';
  }

  // --- tooltip ------------------------------------------------------------------------

  private drawTooltip(g: CanvasRenderingContext2D, w: number, h: number, s: HudDrawState): void {
    if (!this.tooltip || !this.tooltip.length) return;
    g.font = `15px ${FONT_BODY}`;
    let maxW = 0;
    for (const line of this.tooltip) maxW = Math.max(maxW, g.measureText(line.text).width);
    const pw = maxW + 18;
    const ph = this.tooltip.length * 18 + 10;
    let x = s.mouseX + 16;
    let y = s.mouseY + 20;
    if (x + pw > w - 6) x = s.mouseX - pw - 8;
    if (y + ph > h - 6) y = s.mouseY - ph - 8;
    g.fillStyle = 'rgba(12,16,34,0.94)';
    g.fillRect(x, y, pw, ph);
    g.strokeStyle = 'rgba(140,160,230,0.6)';
    g.lineWidth = 1;
    g.strokeRect(x + 0.5, y + 0.5, pw - 1, ph - 1);
    this.tooltip.forEach((line, i) => {
      g.fillStyle = line.color;
      g.fillText(line.text, x + 9, y + 20 + i * 18);
    });
  }

  /** Tooltip helper for a met hotbar slot. */
  slotTooltip(i: number, met: boolean, timeMs: number): TooltipLine[] {
    const meta = this.metas[i];
    if (!met) {
      return [
        { text: '???', color: '#9aa4c8' },
        { text: 'find this NPC to unlock', color: '#788' },
      ];
    }
    return [
      { text: meta.item.name, color: rarityColor(meta.item.rarity, timeMs) },
      { text: `"${meta.item.flavor}"`, color: '#b8c0dd' },
      { text: 'click to re-read the lore', color: '#7a86ad' },
    ];
  }
}
