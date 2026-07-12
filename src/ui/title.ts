import { profile, splashes } from '../content/data';
import { FONT_BODY, FONT_PIXEL, clamp, outlineText } from '../core/utils';

/** Terraria-style title screen drawn over the live, slowly panning world. */
export class TitleScreen {
  private splashIdx = Math.floor(Math.random() * splashes.length);
  private splashT = 0;

  update(dt: number): void {
    this.splashT += dt;
    if (this.splashT > 5) {
      this.splashT = 0;
      this.splashIdx = (this.splashIdx + 1) % splashes.length;
    }
  }

  draw(
    g: CanvasRenderingContext2D,
    w: number,
    h: number,
    time: number,
    saveInfo: { met: number; total: number } | null,
  ): void {
    // vignette
    const grad = g.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h);
    grad.addColorStop(0, 'rgba(8,10,24,0.35)');
    grad.addColorStop(1, 'rgba(8,10,24,0.82)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    const cx = w / 2;
    const logoY = h * 0.3;
    const size = clamp(Math.floor(w / 15), 22, 54);

    // logo with layered "leafy" outline
    g.textAlign = 'center';
    g.font = `${size}px ${FONT_PIXEL}`;
    g.lineJoin = 'round';
    g.strokeStyle = '#12280f';
    g.lineWidth = size * 0.36;
    g.strokeText("RIDHA'S", cx, logoY);
    g.strokeText('WORLD', cx, logoY + size * 1.25);
    g.strokeStyle = '#3c7a2e';
    g.lineWidth = size * 0.2;
    g.strokeText("RIDHA'S", cx, logoY);
    g.strokeText('WORLD', cx, logoY + size * 1.25);
    const fill = g.createLinearGradient(0, logoY - size, 0, logoY + size * 1.4);
    fill.addColorStop(0, '#fdf6dd');
    fill.addColorStop(0.55, '#f0dfa8');
    fill.addColorStop(1, '#d8b25c');
    g.fillStyle = fill;
    g.fillText("RIDHA'S", cx, logoY);
    g.fillText('WORLD', cx, logoY + size * 1.25);

    // splash text, minecraft-style — hangs off the logo's bottom-right corner
    const splash = splashes[this.splashIdx];
    g.save();
    g.translate(cx + size * 2.2, logoY + size * 1.72);
    g.rotate(-0.1);
    const pulse = 1 + Math.sin(time * 5) * 0.05;
    g.scale(pulse, pulse);
    const splashSize = Math.min(size * 0.24, 620 / splash.length);
    g.font = `${Math.max(9, splashSize)}px ${FONT_PIXEL}`;
    outlineText(g, splash, 0, 0, '#ffe95c');
    g.restore();

    // subtitle
    g.font = `${Math.max(16, size * 0.44)}px ${FONT_BODY}`;
    outlineText(g, '— a full-stack adventure —', cx, logoY + size * 2.45, '#cfd8ff');
    g.font = `${Math.max(14, size * 0.36)}px ${FONT_BODY}`;
    outlineText(g, profile.role, cx, logoY + size * 2.9, '#8fa0d8');

    // enter prompt — below the logo block, never overlapping it
    const promptY = Math.max(h * 0.72, logoY + size * 3.6);
    const blink = 0.55 + 0.45 * Math.sin(time * 3.2);
    g.globalAlpha = blink;
    g.font = `${Math.max(11, size * 0.3)}px ${FONT_PIXEL}`;
    outlineText(g, '▶ CLICK TO ENTER ◀', cx, promptY, '#ffffff');
    g.globalAlpha = 1;

    if (saveInfo && saveInfo.met > 0) {
      g.font = `17px ${FONT_BODY}`;
      outlineText(g, `save found — ${saveInfo.met}/${saveInfo.total} lore already unlocked`, cx, promptY + 28, '#98ff98');
    }

    // controls + credits
    g.font = `16px ${FONT_BODY}`;
    outlineText(g, 'hold click to walk · click NPCs to talk · scroll to zoom', cx, h - 46, '#aab6e0');
    g.font = `14px ${FONT_BODY}`;
    outlineText(
      g,
      `TypeScript + Canvas API, zero engines · inspired by Terraria · © 2026 ${profile.name}`,
      cx,
      h - 22,
      '#66719c',
    );
    g.textAlign = 'left';
  }
}
