import { kindStyle } from '../content/data';
import type { Camera } from '../core/camera';
import { FONT_BODY, FONT_PIXEL, makeCanvas, outlineText } from '../core/utils';
import { bakeNpc, NPC_H, NPC_W, type SpriteSet } from '../gfx/sprites';
import { drawSprite } from '../world/critters';
import type { Station } from '../world/gen';

/** Interaction radius, world px. */
export const TALK_RANGE = 52;

export class NpcEntity {
  x: number;
  y: number;
  met = false;
  accent: string;
  sprites: SpriteSet;
  portrait: HTMLCanvasElement;
  facing = -1;
  greetIdx = 0;

  private barkCooldown = 6 + Math.random() * 10;
  private wasNear = false;
  station: Station;

  constructor(station: Station, groundAt: (x: number) => number) {
    this.station = station;
    this.x = station.npcX;
    this.y = groundAt(station.npcX);
    this.accent = kindStyle[station.ex.kind].accent;
    this.sprites = bakeNpc(station.meta.skin);
    this.portrait = this.bakePortrait();
  }

  /** Returns a bark line when the NPC feels chatty. */
  update(dt: number, playerX: number): string | null {
    const dist = Math.abs(playerX - this.x);
    this.facing = playerX < this.x ? -1 : 1;
    const near = dist < 220;
    this.barkCooldown -= dt;
    if (near && !this.wasNear && this.barkCooldown <= 0) {
      this.wasNear = true;
      this.barkCooldown = 9 + Math.random() * 14;
      const barks = this.station.meta.barks;
      return barks[Math.floor(Math.random() * barks.length)];
    }
    if (!near) this.wasNear = false;
    return null;
  }

  inTalkRange(playerX: number): boolean {
    return Math.abs(playerX - this.x) < TALK_RANGE;
  }

  hit(wx: number, wy: number): boolean {
    return wx > this.x - 16 && wx < this.x + 16 && wy > this.y - NPC_H - 6 && wy < this.y + 4;
  }

  draw(g: CanvasRenderingContext2D, cam: Camera, time: number, near: boolean, hover: boolean): void {
    if (this.x < cam.left - 60 || this.x > cam.right + 60) return;
    // 2-frame breathe + occasional blink
    const blink = Math.sin(time * 1.7 + this.x) > 0.97;
    const frame = blink ? 2 : Math.sin(time * 2.2 + this.x * 0.1) > 0 ? 0 : 1;
    drawSprite(g, cam, this.sprites, frame, this.x, this.y, this.facing < 0);

    const sx = cam.sx(this.x);
    const top = cam.sy(this.y - NPC_H);

    // nameplate
    const alpha = near || hover ? 1 : 0.55;
    g.globalAlpha = alpha;
    g.textAlign = 'center';
    g.font = `9px ${FONT_PIXEL}`;
    outlineText(g, this.station.meta.npcName, sx, top - 26, this.met ? '#98ff98' : '#ffffff');
    g.font = `13px ${FONT_BODY}`;
    outlineText(g, this.station.meta.npcRole, sx, top - 12, this.accent);
    g.textAlign = 'left';
    g.globalAlpha = 1;

    // unmet marker: bouncing "!"
    if (!this.met) {
      const bob = Math.sin(time * 4) * 3;
      g.font = `bold 15px ${FONT_PIXEL}`;
      g.textAlign = 'center';
      outlineText(g, '!', sx, top - 42 + bob, '#ffe95c');
      g.textAlign = 'left';
    } else if (near || hover) {
      g.font = `11px ${FONT_BODY}`;
      g.textAlign = 'center';
      outlineText(g, '✓', sx, top - 40, '#98ff98');
      g.textAlign = 'left';
    }

    // talk prompt
    if (near) {
      const bob = Math.sin(time * 3) * 2;
      g.font = `12px ${FONT_BODY}`;
      g.textAlign = 'center';
      outlineText(g, this.met ? 'click to yap again' : 'click to talk', sx, cam.sy(this.y) + 16 + bob, '#e8ecff');
      g.textAlign = 'left';
    }
  }

  private bakePortrait(): HTMLCanvasElement {
    const [cv, g] = makeCanvas(NPC_W * 4, NPC_H * 4);
    g.drawImage(this.sprites.frames[0], 0, 0, NPC_W * 4, NPC_H * 4);
    return cv;
  }
}
