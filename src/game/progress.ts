import { ACHIEVEMENTS, type AchievementDef } from '../content/data';

interface SaveData {
  v: number;
  met: string[];
  aura: number;
  ach: string[];
  bossDown: boolean;
  muted: boolean;
}

const KEY = 'ridhas-world-v3';

/** Persistent game state: met NPCs, aura, achievements. */
export class Progress {
  met = new Set<string>();
  achievements = new Set<string>();
  aura = 0;
  bossDown = false;
  muted = false;

  constructor() {
    this.load();
  }

  private load(): void {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as SaveData;
      this.met = new Set(data.met ?? []);
      // drop ids of achievements that no longer exist
      this.achievements = new Set(
        (data.ach ?? []).filter((id) => ACHIEVEMENTS.some((a) => a.id === id)),
      );
      this.aura = data.aura ?? 0;
      this.bossDown = data.bossDown ?? false;
      this.muted = data.muted ?? false;
    } catch {
      /* corrupted save = new game, no drama */
    }
  }

  save(): void {
    try {
      const data: SaveData = {
        v: 1,
        met: [...this.met],
        aura: this.aura,
        ach: [...this.achievements],
        bossDown: this.bossDown,
        muted: this.muted,
      };
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* private mode etc. — session-only progress is fine */
    }
  }

  reset(): void {
    this.met.clear();
    this.achievements.clear();
    this.aura = 0;
    this.bossDown = false;
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  }

  /** Record meeting an NPC. Returns true the first time. */
  meet(id: string): boolean {
    if (this.met.has(id)) return false;
    this.met.add(id);
    this.save();
    return true;
  }

  addAura(n: number): void {
    this.aura += n;
    this.save();
  }

  /** Unlock an achievement. Returns its definition the first time, else null. */
  unlock(id: string): AchievementDef | null {
    if (this.achievements.has(id)) return null;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return null;
    this.achievements.add(id);
    this.save();
    return def;
  }
}
