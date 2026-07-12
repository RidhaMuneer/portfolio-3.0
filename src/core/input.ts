/**
 * Unified mouse / touch / keyboard input. Pointer events cover both mouse
 * and touch; the game reads per-frame flags and calls endFrame() when done.
 */
export interface TapEvent {
  x: number;
  y: number;
}

export class Input {
  /** Pointer position in CSS pixels relative to the canvas. */
  x = 0;
  y = 0;
  down = false;
  /** True only on the frame the pointer went down / up. */
  justDown = false;
  justUp = false;
  /** Set for one frame when a short, non-drag press is released. */
  tap: TapEvent | null = null;
  /** Accumulated wheel delta since last frame (+ down / - up). */
  wheel = 0;
  keys = new Set<string>();
  /** Keys pressed this frame (cleared on endFrame). */
  justPressed = new Set<string>();
  /** Wall-clock time of the last user interaction of any kind. */
  lastActivity = performance.now();

  private downAt = 0;
  private downX = 0;
  private downY = 0;
  private moved = false;
  private el: HTMLCanvasElement;

  constructor(el: HTMLCanvasElement) {
    this.el = el;
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      this.updatePos(e);
      this.down = true;
      this.justDown = true;
      this.downAt = performance.now();
      this.downX = this.x;
      this.downY = this.y;
      this.moved = false;
      this.poke();
    });
    el.addEventListener('pointermove', (e) => {
      this.updatePos(e);
      if (this.down) {
        const dx = this.x - this.downX;
        const dy = this.y - this.downY;
        if (dx * dx + dy * dy > 64) this.moved = true;
      }
      this.poke();
    });
    const release = (e: PointerEvent) => {
      if (!this.down) return;
      this.updatePos(e);
      this.down = false;
      this.justUp = true;
      if (!this.moved && performance.now() - this.downAt < 300) {
        this.tap = { x: this.x, y: this.y };
      }
      this.poke();
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.wheel += Math.sign(e.deltaY);
        this.poke();
      },
      { passive: false },
    );
    el.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.key.toLowerCase());
      this.justPressed.add(e.key.toLowerCase());
      this.poke();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.down = false;
    });
  }

  /** True while the pointer is held past the tap threshold (i.e. walking intent). */
  get holding(): boolean {
    return this.down && (this.moved || performance.now() - this.downAt > 150);
  }

  private updatePos(e: PointerEvent): void {
    const r = this.el.getBoundingClientRect();
    this.x = e.clientX - r.left;
    this.y = e.clientY - r.top;
  }

  private poke(): void {
    this.lastActivity = performance.now();
  }

  /** Clear one-frame flags. Call at the end of every update. */
  endFrame(): void {
    this.justDown = false;
    this.justUp = false;
    this.tap = null;
    this.wheel = 0;
    this.justPressed.clear();
  }
}
