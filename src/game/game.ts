import { idleTips, kindStyle, spawnTips } from '../content/data';
import { Sfx } from '../core/audio';
import { Camera } from '../core/camera';
import { Input } from '../core/input';
import { FONT_BODY, FONT_PIXEL, TILE, clamp, outlineText, rarityColor } from '../core/utils';
import { Floaters, Particles } from '../gfx/particles';
import { bakeItemIcon } from '../gfx/sprites';
import { Background, DAY_LEN } from '../world/background';
import { Critters, type Critter } from '../world/critters';
import { generateWorld, type WorldPlan } from '../world/gen';
import { Terrain } from '../world/terrain';
import { Dialog } from '../ui/dialog';
import { HelpPanel } from '../ui/help';
import { Hud } from '../ui/hud';
import { TitleScreen } from '../ui/title';
import { NpcEntity } from './npc';
import { Player } from './player';
import { Progress } from './progress';

type State = 'title' | 'play';

export class Game {
  private g: CanvasRenderingContext2D;
  private cam: Camera;
  private input: Input;
  private sfx = new Sfx();
  private plan: WorldPlan;
  private terrain: Terrain;
  private bg = new Background();
  private critters: Critters;
  private particles = new Particles();
  private floaters = new Floaters();
  private player: Player;
  private npcs: NpcEntity[];
  private hud: Hud;
  private dialog: Dialog;
  private help: HelpPanel;
  private title = new TitleScreen();
  private progress = new Progress();

  private state: State = 'title';
  private time = DAY_LEN * 0.12; // start mid-morning
  private lastFrame = performance.now();
  private dpr = 1;

  // interaction state
  private approachNpc: NpcEntity | null = null;
  private pressOnUi = false;
  private cursorHot = false;

  // events / effects
  private bossAnim = -1;
  private fade = 0;
  private fadeDir = 0;
  private teleportTarget: number | null = null;
  private pendingFeeds: { text: string; color: string; at: number }[] = [];
  private idleTipTimer = 45;
  private idleTipIdx = 0;
  private zapTimer = 2;
  private grassTimer = 0;
  private grassTouches = 0;
  private wasWading = false;

  private vegXs: number[];
  private treeXs: number[];
  private lightCv = document.createElement('canvas');
  private lightG = this.lightCv.getContext('2d')!;
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement, appRoot: HTMLElement) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d')!;
    this.plan = generateWorld();
    this.terrain = new Terrain(this.plan);
    this.terrain.bakeAll();
    this.cam = new Camera(this.plan.wPx, this.plan.hPx);
    this.input = new Input(canvas);
    this.critters = new Critters(this.plan, (x) => this.groundAt(x));
    this.player = new Player(
      this.plan.spawnX,
      (x) => this.groundAt(x),
      (x) => this.waterAt(x),
      this.plan.wPx,
    );
    this.player.onLand((speed, x, y) => {
      this.particles.dust(x, y, speed > 460 ? 10 : 5);
      this.sfx.thud();
      if (speed > 500) this.floaters.add('skill issue? no. gravity.', x, y - 40, '#aab6e0', 13);
    });
    this.npcs = this.plan.stations.map((s) => new NpcEntity(s, (x) => this.groundAt(x)));
    for (const n of this.npcs) n.met = this.progress.met.has(n.station.ex.id);

    this.hud = new Hud(
      this.npcs.map((n) => n.station.meta),
      this.npcs.map((n) => bakeItemIcon(n.station.meta.item.icon)),
      this.npcs.map((n) => n.accent),
    );
    this.dialog = new Dialog(appRoot, {
      onClose: () => this.player.stop(),
      onBlip: () => this.sfx.blip(),
      onLink: (label) => {
        this.hud.feed(`opened: ${label}`, '#98ff98');
      },
    });
    this.help = new HelpPanel(appRoot, () => {
      this.progress.reset();
      for (const n of this.npcs) n.met = false;
      this.hud.feed('save wiped. the NPCs have forgotten you. ouch.', '#ff9595');
    });

    this.vegXs = this.plan.decor
      .filter((d) => d.type === 'flower' || d.type === 'tuft')
      .map((d) => d.tx * TILE + 8);
    this.treeXs = this.plan.decor.filter((d) => d.type === 'tree').map((d) => d.tx * TILE + 8);
    this.sfx.muted = this.progress.muted;

    this.resize();
    window.addEventListener('resize', () => this.resize());
    if (import.meta.env.DEV) {
      (window as unknown as { __game?: Game }).__game = this;
    }
    requestAnimationFrame((t) => this.frame(t));
  }

  // ---------------------------------------------------------------------------
  // helpers
  // ---------------------------------------------------------------------------

  private groundAt(x: number): number {
    const tx = clamp(Math.floor(x / TILE), 0, this.plan.wTiles - 1);
    return this.plan.ground[tx] * TILE;
  }

  private waterAt(x: number): number | null {
    for (const p of this.plan.ponds) {
      if (x >= p.x0 && x <= p.x1) return p.surfacePx;
    }
    return null;
  }

  private resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.cam.resize(w, h);
    this.lightCv.width = w;
    this.lightCv.height = h;
  }

  private unlock(id: string): void {
    const def = this.progress.unlock(id);
    if (!def) return;
    this.hud.toast(def.title, def.desc);
    this.sfx.fanfare();
    this.progress.addAura(25);
  }

  private feedSoon(text: string, color: string, delay: number): void {
    this.pendingFeeds.push({ text, color, at: this.time + delay });
  }

  // ---------------------------------------------------------------------------
  // dialog / meeting NPCs
  // ---------------------------------------------------------------------------

  private openDialog(npc: NpcEntity): void {
    if (this.dialog.isOpen) return;
    this.player.stop();
    this.approachNpc = null;
    const first = this.progress.meet(npc.station.ex.id);
    if (first) {
      npc.met = true;
      this.progress.addAura(100);
      this.sfx.ding();
      const item = npc.station.meta.item;
      this.hud.feed(`you got: ${item.name}!`, rarityColor(item.rarity, performance.now()));
      this.floaters.add('+100 aura', npc.x, npc.y - 70, '#ffe95c', 16);
      this.particles.confetti(npc.x, npc.y - 40, 26);
      const met = this.progress.met.size;
      if (met === 1) this.unlock('first-yap');
      if (met === 6) this.unlock('half-lore');
      if (met === this.npcs.length) {
        this.unlock('all-lore');
        this.particles.confetti(this.player.x, this.player.y - 60, 90);
        this.feedSoon('LORE 100% — you know everything. hiring him is the only quest left.', '#ff98ff', 1);
      }
      if (npc.station.ex.kind === 'contact' && !this.progress.bossDown) {
        this.bossAnim = 0;
      }
    } else {
      npc.greetIdx += 1;
    }
    this.dialog.open(npc, first);
  }

  private teleport(x: number): void {
    this.fadeDir = 1;
    this.teleportTarget = x;
    this.sfx.whoosh();
    this.particles.sparkle(this.player.x, this.player.y - 20, '#c9a0ff', 12);
  }

  /** Ground sits ~2/3 down the screen regardless of viewport size. */
  private camYFor(feetY: number): number {
    return feetY - (this.cam.viewH / this.cam.zoom) * 0.16;
  }

  private startGame(): void {
    this.state = 'play';
    this.cam.snapTo(this.player.x, this.camYFor(this.player.y));
    this.sfx.ensure();
    this.sfx.muted = this.progress.muted;
    this.hud.feed("Ridha's World v3.0 — world loaded ✅", '#98ff98');
    spawnTips.forEach((tip, i) => this.feedSoon(tip, '#aab6e0', 0.8 + i * 2.4));
    if (this.progress.met.size > 0) {
      this.feedSoon(`welcome back — ${this.progress.met.size}/${this.npcs.length} lore restored`, '#98ff98', 0.4);
    }
  }

  // ---------------------------------------------------------------------------
  // main loop
  // ---------------------------------------------------------------------------

  private frame(now: number): void {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    // some environments miss the resize event (e.g. viewport set mid-load)
    if (this.cam.viewW !== window.innerWidth || this.cam.viewH !== window.innerHeight) {
      this.resize();
    }
    this.update(dt);
    this.render();
    requestAnimationFrame((t) => this.frame(t));
  }

  private update(dt: number): void {
    this.time += dt;
    const input = this.input;

    if (this.state === 'title') {
      this.title.update(dt);
      // slow cinematic pan
      const px = this.plan.spawnX + 500 + (Math.sin(this.time * 0.05) + 1) * 0.5 * this.plan.wPx * 0.5;
      this.cam.follow(px, this.camYFor(this.groundAt(px)), 0, dt);
      this.cam.update(dt);
      if (input.tap || input.justPressed.has('enter') || input.justPressed.has(' ')) {
        this.startGame();
      }
      input.endFrame();
      return;
    }

    // ---- play state ----------------------------------------------------------
    const mx = input.x;
    const my = input.y;
    const wx = this.cam.wx(mx);
    const wy = this.cam.wy(my);
    const uiOpen = this.dialog.isOpen || this.help.isOpen;

    if (input.wheel !== 0) this.cam.adjustZoom(input.wheel);

    // hover detection (for cursor + tooltips)
    const hudHit = uiOpen ? null : this.hud.hitTest(mx, my);
    const hoverNpc = uiOpen || hudHit ? null : (this.npcs.find((n) => n.hit(wx, wy)) ?? null);
    const hoverCritter: Critter | null =
      uiOpen || hudHit || hoverNpc ? null : this.critters.hitTest(wx, wy);
    const hot = this.plan.secret67;
    const hoverSecret =
      !uiOpen && wx > hot.x && wx < hot.x + hot.w && wy > hot.y && wy < hot.y + hot.h;
    const hoverTomb = uiOpen
      ? null
      : (this.plan.tombstones.find(
          (t) => wx > t.x && wx < t.x + t.w && wy > t.y && wy < t.y + t.h,
        ) ?? null);

    this.hud.tooltip = null;
    if (hudHit?.type === 'slot') {
      this.hud.tooltip = this.hud.slotTooltip(
        hudHit.index,
        this.progress.met.has(this.npcs[hudHit.index].station.ex.id),
        performance.now(),
      );
    } else if (hudHit?.type === 'dot') {
      const n = this.npcs[hudHit.index];
      const met = this.progress.met.has(n.station.ex.id);
      this.hud.tooltip = [
        {
          text: met ? `${n.station.meta.npcName} — ${kindStyle[n.station.ex.kind].label}` : '???',
          color: met ? n.accent : '#9aa4c8',
        },
        { text: met ? 'click to fast travel' : 'not discovered yet', color: '#7a86ad' },
      ];
    } else if (hudHit?.type === 'mute') {
      this.hud.tooltip = [{ text: this.sfx.muted ? 'unmute' : 'mute', color: '#dfe6ff' }];
    } else if (hudHit?.type === 'help') {
      this.hud.tooltip = [{ text: 'help & achievements', color: '#dfe6ff' }];
    } else if (hoverTomb) {
      this.hud.tooltip = [{ text: hoverTomb.tip, color: '#c8d0f0' }];
    } else if (hoverSecret) {
      this.hud.tooltip = [{ text: hot.tip, color: '#c8d0f0' }];
    }

    this.cursorHot = !!(hudHit || hoverNpc || hoverCritter || hoverSecret || hoverTomb);

    // remember whether the press began on UI so hold-to-walk doesn't fire
    if (input.justDown) {
      this.pressOnUi = !!hudHit || uiOpen;
    }

    // taps ---------------------------------------------------------------------
    if (input.tap) {
      if (this.dialog.isOpen) {
        this.dialog.close();
      } else if (this.help.isOpen) {
        this.help.close();
      } else if (hudHit) {
        this.onHudAction(hudHit.type, hudHit.index);
      } else if (hoverNpc) {
        if (hoverNpc.inTalkRange(this.player.x)) {
          this.openDialog(hoverNpc);
        } else {
          this.approachNpc = hoverNpc;
          const side = Math.sign(hoverNpc.x - this.player.x) || 1;
          this.player.targetX = hoverNpc.x - side * 34;
        }
      } else if (hoverCritter) {
        this.boopCritter(hoverCritter);
      } else if (hoverSecret) {
        this.trigger67();
      } else if (hoverTomb) {
        this.floaters.add(hoverTomb.tip, hoverTomb.x + 8, hoverTomb.y - 12, '#c8d0f0', 14, 2);
        this.sfx.thud();
      } else if (wy > -100) {
        this.player.targetX = clamp(wx, 20, this.plan.wPx - 20);
        this.approachNpc = null;
        this.particles.dust(wx, this.groundAt(wx), 3);
      }
    }

    // hold-to-walk
    if (input.holding && !this.pressOnUi && !uiOpen) {
      this.player.targetX = clamp(wx, 20, this.plan.wPx - 20);
      this.approachNpc = null;
    }
    if (input.justUp) this.pressOnUi = false;

    // keyboard
    if (!uiOpen) {
      const left = input.keys.has('a') || input.keys.has('arrowleft');
      const right = input.keys.has('d') || input.keys.has('arrowright');
      this.player.setKeyDir((right ? 1 : 0) - (left ? 1 : 0));
      if (input.justPressed.has(' ') || input.justPressed.has('w') || input.justPressed.has('arrowup')) {
        this.player.jump();
      }
      if (input.justPressed.has('e')) {
        const near = this.npcs.find((n) => Math.abs(n.x - this.player.x) < 150);
        if (near) {
          if (near.inTalkRange(this.player.x)) {
            this.openDialog(near);
          } else {
            this.approachNpc = near;
            const side = Math.sign(near.x - this.player.x) || 1;
            this.player.targetX = near.x - side * 34;
          }
        }
      }
      if (input.justPressed.has('m')) this.onHudAction('mute', 0);
    }

    // arrival at an approached NPC
    if (this.approachNpc && this.approachNpc.inTalkRange(this.player.x)) {
      this.openDialog(this.approachNpc);
    }

    this.player.update(dt);

    // wading splashes
    if (this.player.wading !== this.wasWading) {
      this.wasWading = this.player.wading;
      this.particles.splash(this.player.x, this.waterAt(this.player.x) ?? this.player.y, 12);
      this.sfx.thud();
    }

    // touch grass economy
    this.grassTimer -= dt;
    if (this.grassTimer <= 0 && this.player.grounded && Math.abs(this.player.x) > 0) {
      for (const vx of this.vegXs) {
        if (Math.abs(vx - this.player.x) < 8) {
          this.grassTimer = 0.7;
          this.grassTouches += 1;
          this.progress.addAura(1);
          if (this.grassTouches % 2 === 0) {
            this.floaters.add('+1 aura', this.player.x, this.player.y - 44, '#98ff98', 12, 0.9);
          }
          if (this.grassTouches === 6) this.unlock('grass');
          break;
        }
      }
    }
    if (this.player.walked > this.plan.wPx * 1.15) this.unlock('marathon');

    // npcs: face player + ambient barks
    for (const n of this.npcs) {
      const bark = n.update(dt, this.player.x);
      if (bark) this.floaters.add(bark, n.x, n.y - 60, '#dfe6ff', 13, 2.2);
    }

    this.critters.update(dt, this.plan.wPx);
    this.particles.update(dt);
    this.floaters.update(dt);
    this.hud.update(dt);

    // scheduled feed lines
    this.pendingFeeds = this.pendingFeeds.filter((f) => {
      if (this.time >= f.at) {
        this.hud.feed(f.text, f.color);
        return false;
      }
      return true;
    });
    this.idleTipTimer -= dt;
    if (this.idleTipTimer <= 0) {
      this.idleTipTimer = 55 + Math.random() * 30;
      this.hud.feed(idleTips[this.idleTipIdx % idleTips.length], '#8fa0d8');
      this.idleTipIdx += 1;
    }

    // ambient particles
    const night = this.bg.nightFactor(this.time);
    if (night > 0.4 && Math.random() < dt * 4) {
      const fx = this.player.x + (Math.random() - 0.5) * 700;
      this.particles.firefly(fx, this.groundAt(fx) - 8 - Math.random() * 46);
    }
    if (Math.random() < dt * 0.7 && this.treeXs.length) {
      const tx = this.treeXs[Math.floor(Math.random() * this.treeXs.length)];
      if (Math.abs(tx - this.player.x) < 700) {
        this.particles.leaf(tx + (Math.random() - 0.5) * 30, this.groundAt(tx) - 50 - Math.random() * 20);
      }
    }
    this.zapTimer -= dt;
    if (this.zapTimer <= 0 && this.plan.zapAnchor) {
      this.zapTimer = 2 + Math.random() * 2.5;
      this.particles.zap(this.plan.zapAnchor.x, this.plan.zapAnchor.y);
      if (Math.abs(this.plan.zapAnchor.x - this.player.x) < 480) this.sfx.zap();
    }

    // boss (UNEMPLOYMENT) defeat sequence
    if (this.bossAnim >= 0) {
      this.bossAnim += dt;
      if (this.bossAnim > 2.4) {
        this.bossAnim = -1;
        this.progress.bossDown = true;
        this.progress.save();
        this.unlock('boss-down');
        this.hud.feed('UNEMPLOYMENT has been defeated!', '#ff7a6d');
        this.feedSoon('(this is the part where you send the email)', '#aab6e0', 2.2);
        this.sfx.victory();
        this.cam.shake(7);
        const mb = this.npcs[this.npcs.length - 1];
        this.particles.confetti(mb.x, mb.y - 50, 80);
        this.progress.addAura(500);
        this.floaters.add('+500 aura', mb.x, mb.y - 90, '#ffe95c', 18, 2);
      }
    }

    // AFK achievement
    if (!uiOpen && performance.now() - input.lastActivity > 30000) this.unlock('afk');

    // teleport fade
    if (this.fadeDir !== 0) {
      this.fade = clamp(this.fade + (this.fadeDir * dt) / 0.32, 0, 1);
      if (this.fade >= 1 && this.teleportTarget !== null) {
        const x = this.teleportTarget;
        this.teleportTarget = null;
        this.player.x = x;
        this.player.y = this.groundAt(x);
        this.player.stop();
        this.cam.snapTo(x, this.camYFor(this.player.y));
        this.particles.sparkle(x, this.player.y - 24, '#c9a0ff', 16);
        this.fadeDir = -1;
      } else if (this.fade <= 0) {
        this.fadeDir = 0;
      }
    }

    // camera
    this.cam.follow(this.player.x, this.camYFor(this.player.y), this.player.facing * 42, dt);
    this.cam.update(dt);
    input.endFrame();
  }

  private onHudAction(type: 'mute' | 'help' | 'slot' | 'dot', index: number): void {
    switch (type) {
      case 'mute':
        this.sfx.ensure();
        this.sfx.muted = !this.sfx.muted;
        this.progress.muted = this.sfx.muted;
        this.progress.save();
        this.hud.feed(this.sfx.muted ? 'sound: off' : 'sound: on', '#aab6e0');
        break;
      case 'help':
        this.help.open(this.progress);
        break;
      case 'slot': {
        const npc = this.npcs[index];
        if (this.progress.met.has(npc.station.ex.id)) this.openDialog(npc);
        else this.hud.feed('you have not met them yet — keep walking →', '#9aa4c8');
        break;
      }
      case 'dot': {
        const npc = this.npcs[index];
        if (this.progress.met.has(npc.station.ex.id)) {
          if (Math.abs(npc.x - this.player.x) > 60) {
            this.teleport(npc.x - 40);
            this.hud.feed(`fast travel → ${npc.station.meta.npcName}`, '#c9a0ff');
            this.unlock('pylon');
          }
        } else {
          this.hud.feed('??? — you have to find them on foot first', '#9aa4c8');
        }
        break;
      }
    }
  }

  private boopCritter(c: Critter): void {
    switch (c.kind) {
      case 'slime':
        c.squishT = 0.4;
        c.vy = -140;
        c.grounded = false;
        this.sfx.boop();
        this.particles.sparkle(c.x, c.y - 10, '#98ff98', 8);
        this.floaters.add('+5 aura', c.x, c.y - 26, '#98ff98', 13);
        this.progress.addAura(5);
        this.unlock('slime');
        break;
      case 'capy':
        this.sfx.coo();
        this.floaters.add('🍊 chill +25', c.x, c.y - 26, '#ffc789', 14);
        this.progress.addAura(25);
        this.unlock('capy');
        this.hud.feed('the capybara acknowledges you. nothing changes. everything changes.', '#ffc789');
        break;
      case 'cat':
        this.sfx.meow();
        this.floaters.add('meow', c.x, c.y - 20, '#dfe6ff', 13);
        this.hud.feed('<roof cat> résumé reviewed. approved. begrudgingly.', '#dfe6ff');
        break;
      case 'pigeon':
        this.sfx.coo();
        c.vy = -120;
        c.grounded = false;
        this.floaters.add('coo (201 Created)', c.x, c.y - 22, '#dfe6ff', 12);
        break;
      case 'bird':
        break;
    }
  }

  private trigger67(): void {
    this.unlock('sixty-seven');
    this.sfx.ding();
    const { x, y } = this.plan.secret67;
    for (let i = 0; i < 8; i++) {
      this.floaters.add(
        i % 2 ? '6' : '7',
        x + (Math.random() - 0.5) * 120,
        y - Math.random() * 80,
        '#ffe95c',
        14 + Math.random() * 8,
        1.6,
      );
    }
    this.hud.feed('6 7 !!!!!!! (the prophecy)', '#ffe95c');
    this.particles.sparkle(x + 12, y, '#ffe95c', 14);
  }

  // ---------------------------------------------------------------------------
  // rendering
  // ---------------------------------------------------------------------------

  private render(): void {
    const g = this.g;
    const w = this.cam.viewW;
    const h = this.cam.viewH;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, w, h);

    this.bg.draw(g, this.cam, this.time);
    this.terrain.draw(g, this.cam);
    this.drawWaterShimmer(g);
    this.drawBeacon(g);
    this.critters.draw(g, this.cam, this.time);

    const playerNear = (n: NpcEntity): boolean => Math.abs(n.x - this.player.x) < 110;
    const wxm = this.cam.wx(this.input.x);
    const wym = this.cam.wy(this.input.y);
    for (const n of this.npcs) {
      n.draw(g, this.cam, this.time, playerNear(n), this.state === 'play' && n.hit(wxm, wym));
    }
    this.player.draw(g, this.cam, this.time);
    this.particles.draw(g, this.cam);
    this.drawFlames(g);
    this.floaters.draw(g, this.cam);
    this.drawDarkness(g, w, h);

    if (this.state === 'play') {
      // guide arrow until the first conversation
      if (this.progress.met.size === 0) this.drawHintArrow(g);
      this.hud.draw(g, w, h, {
        met: this.progress.met,
        metCount: this.progress.met.size,
        total: this.npcs.length,
        aura: this.progress.aura,
        muted: this.sfx.muted,
        time: this.time,
        playerX: this.player.x,
        worldW: this.plan.wPx,
        bossVisible:
          !this.progress.bossDown &&
          (this.bossAnim >= 0 || this.player.x > this.npcs[this.npcs.length - 1].x - 470),
        bossHp: this.bossAnim < 0 ? 1 : clamp(1 - this.bossAnim / 1.6, 0, 1),
        mouseX: this.input.x,
        mouseY: this.input.y,
      });
    } else {
      this.title.draw(g, w, h, this.time, {
        met: this.progress.met.size,
        total: this.npcs.length,
      });
    }

    // teleport fade
    if (this.fade > 0) {
      g.fillStyle = `rgba(6,8,20,${this.fade.toFixed(2)})`;
      g.fillRect(0, 0, w, h);
    }

    this.drawCursor(g);
  }

  private drawWaterShimmer(g: CanvasRenderingContext2D): void {
    for (const p of this.plan.ponds) {
      if (p.x1 < this.cam.left || p.x0 > this.cam.right) continue;
      for (let i = 0; i < 4; i++) {
        const t = (this.time * 18 + i * 43) % (p.x1 - p.x0 - 12);
        const alpha = 0.25 + 0.2 * Math.sin(this.time * 2 + i * 2);
        g.fillStyle = `rgba(230,246,255,${alpha.toFixed(2)})`;
        g.fillRect(
          this.cam.sx(p.x0 + 6 + t),
          this.cam.sy(p.surfacePx + 1),
          Math.round(8 * this.cam.zoom),
          Math.max(1, Math.round(this.cam.zoom * 0.8)),
        );
      }
    }
  }

  private drawFlames(g: CanvasRenderingContext2D): void {
    const night = this.bg.nightFactor(this.time);
    for (const f of this.plan.flames) {
      if (f.x < this.cam.left - 60 || f.x > this.cam.right + 60) continue;
      const flick = Math.sin(this.time * 13 + f.x * 0.7) * 2 + Math.sin(this.time * 29 + f.x) * 1;
      const fh = (f.big ? 15 : 9) + flick;
      const fw = f.big ? 10 : 6;
      const z = this.cam.zoom;
      const sx = this.cam.sx(f.x);
      const sy = this.cam.sy(f.y);
      g.fillStyle = '#ff9d3c';
      g.fillRect(sx - (fw / 2) * z, sy - fh * z, fw * z, fh * z);
      g.fillStyle = '#ffd166';
      g.fillRect(sx - (fw / 2 - 1.5) * z, sy - (fh - 2.5) * z, (fw - 3) * z, (fh - 3) * z);
      g.fillStyle = '#fff8d8';
      g.fillRect(sx - 1 * z, sy - (fh - 5) * z, 2 * z, Math.max(2, fh - 6) * z);
      // warm glow
      const r = (f.big ? 55 : 34) * z;
      const glow = g.createRadialGradient(sx, sy - 6 * z, 2, sx, sy - 6 * z, r);
      const a = 0.12 + 0.2 * night + 0.02 * Math.sin(this.time * 9 + f.x);
      glow.addColorStop(0, `rgba(255,180,80,${a.toFixed(2)})`);
      glow.addColorStop(1, 'rgba(255,180,80,0)');
      g.fillStyle = glow;
      g.fillRect(sx - r, sy - 6 * z - r, r * 2, r * 2);
    }
  }

  private drawBeacon(g: CanvasRenderingContext2D): void {
    const b = this.plan.beaconAnchor;
    if (!b || b.x < this.cam.left - 400 || b.x > this.cam.right + 400) return;
    const night = this.bg.nightFactor(this.time);
    const ang = Math.sin(this.time * 0.55) * 0.9; // sweeping back and forth
    const sx = this.cam.sx(b.x);
    const sy = this.cam.sy(b.y);
    const len = 300 * this.cam.zoom;
    g.save();
    g.translate(sx, sy);
    g.rotate(ang);
    const grad = g.createLinearGradient(0, 0, len, 0);
    grad.addColorStop(0, `rgba(255,233,150,${(0.16 + 0.2 * night).toFixed(2)})`);
    grad.addColorStop(1, 'rgba(255,233,150,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(len, -26 * this.cam.zoom);
    g.lineTo(len, 26 * this.cam.zoom);
    g.closePath();
    g.fill();
    g.restore();
  }

  private drawDarkness(g: CanvasRenderingContext2D, w: number, h: number): void {
    const night = this.bg.nightFactor(this.time);
    if (night < 0.03) return;
    const lg = this.lightG;
    lg.globalCompositeOperation = 'source-over';
    lg.clearRect(0, 0, w, h);
    lg.fillStyle = `rgba(9,11,32,${(0.58 * night).toFixed(2)})`;
    lg.fillRect(0, 0, w, h);
    lg.globalCompositeOperation = 'destination-out';
    const hole = (x: number, y: number, r: number, strength = 1): void => {
      const grad = lg.createRadialGradient(x, y, 1, x, y, r);
      grad.addColorStop(0, `rgba(0,0,0,${strength})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      lg.fillStyle = grad;
      lg.fillRect(x - r, y - r, r * 2, r * 2);
    };
    const z = this.cam.zoom;
    for (const f of this.plan.flames) {
      if (f.x < this.cam.left - 200 || f.x > this.cam.right + 200) continue;
      hole(this.cam.sx(f.x), this.cam.sy(f.y - 4), (f.big ? 120 : 82) * z * 0.8);
    }
    if (this.plan.beaconAnchor) {
      hole(this.cam.sx(this.plan.beaconAnchor.x), this.cam.sy(this.plan.beaconAnchor.y), 90 * z * 0.8);
    }
    if (this.plan.zapAnchor) {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 4);
      hole(this.cam.sx(this.plan.zapAnchor.x), this.cam.sy(this.plan.zapAnchor.y), 30 * z * pulse, 0.8);
    }
    if (this.state === 'play') {
      hole(this.cam.sx(this.player.x), this.cam.sy(this.player.y - 14), 120 * z * 0.8, 0.9);
    }
    g.drawImage(this.lightCv, 0, 0);
  }

  private drawHintArrow(g: CanvasRenderingContext2D): void {
    const npc = this.npcs[0];
    if (npc.x < this.cam.left || npc.x > this.cam.right) return;
    const bob = Math.sin(this.time * 4) * 5;
    const sx = this.cam.sx(npc.x);
    const sy = this.cam.sy(npc.y - 74) + bob;
    g.fillStyle = '#ffe95c';
    g.beginPath();
    g.moveTo(sx, sy + 12);
    g.lineTo(sx - 9, sy);
    g.lineTo(sx - 4, sy);
    g.lineTo(sx - 4, sy - 10);
    g.lineTo(sx + 4, sy - 10);
    g.lineTo(sx + 4, sy);
    g.lineTo(sx + 9, sy);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.7)';
    g.lineWidth = 2;
    g.stroke();
    g.font = `10px ${FONT_PIXEL}`;
    g.textAlign = 'center';
    outlineText(g, 'START HERE', sx, sy - 20, '#ffe95c');
    g.textAlign = 'left';
  }

  private drawCursor(g: CanvasRenderingContext2D): void {
    const x = this.input.x;
    const y = this.input.y;
    if (x <= 0 && y <= 0) return;
    g.save();
    g.translate(x, y);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, 15);
    g.lineTo(4, 11);
    g.lineTo(7, 17);
    g.lineTo(10, 15.5);
    g.lineTo(7, 10);
    g.lineTo(12, 10);
    g.closePath();
    g.fillStyle = this.cursorHot ? '#ffe95c' : '#f4efe4';
    g.fill();
    g.strokeStyle = 'rgba(20,16,8,0.9)';
    g.lineWidth = 1.5;
    g.stroke();
    g.restore();
    // little "yap" bubble when hovering an NPC
    if (this.cursorHot) {
      g.font = `11px ${FONT_BODY}`;
      g.fillStyle = 'rgba(255,233,92,0.85)';
      g.fillText('✦', x + 13, y + 20);
    }
  }
}
