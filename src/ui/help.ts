import { ACHIEVEMENTS } from '../content/data';
import type { Progress } from '../game/progress';

/** The "?" panel: controls, achievement list, reset. */
export class HelpPanel {
  isOpen = false;

  private root: HTMLDivElement;
  private onReset: () => void;

  constructor(parent: HTMLElement, onReset: () => void) {
    this.onReset = onReset;
    this.root = document.createElement('div');
    this.root.className = 'dlg hidden help';
    parent.appendChild(this.root);
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) this.close();
    });
  }

  open(progress: Progress): void {
    const unlocked = progress.achievements;
    this.root.innerHTML = `
      <div class="dlg-panel help-panel" role="dialog" aria-label="help">
        <button class="dlg-close" aria-label="close">✕</button>
        <div class="help-title">HOW TO EXIST HERE</div>
        <div class="help-cols">
          <div>
            <div class="dlg-quest">CONTROLS</div>
            <ul class="help-list">
              <li>🖱 <b>hold click</b> — walk toward cursor</li>
              <li>👆 <b>click ground</b> — walk there</li>
              <li>💬 <b>click an NPC</b> — talk (or press <b>E</b> nearby)</li>
              <li>🗺 <b>click a lit map square</b> — fast travel</li>
              <li>🔍 <b>scroll</b> — zoom &nbsp;·&nbsp; <b>space</b> — hop</li>
              <li>⌨️ <b>A/D or ←/→</b> also walk (we don't judge)</li>
            </ul>
            <div class="dlg-quest">THE MISSION</div>
            <p class="help-p">meet all 11 NPCs, collect their loot,
            absorb the lore, and reach The Recruiter at the world's edge.
            unemployment doesn't stand a chance.</p>
          </div>
          <div>
            <div class="dlg-quest">ACHIEVEMENTS (${unlocked.size}/${ACHIEVEMENTS.length})</div>
            <ul class="help-ach">
              ${ACHIEVEMENTS.map((a) => {
                const has = unlocked.has(a.id);
                return `<li class="${has ? 'got' : 'not'}">${has ? '🏆' : '🔒'} <b>${has ? a.title : '???'}</b><span>${has ? a.desc : 'undiscovered'}</span></li>`;
              }).join('')}
            </ul>
          </div>
        </div>
        <div class="dlg-actions">
          <button class="dlg-btn help-reset">reset save 💀</button>
          <button class="dlg-btn help-close">back to the grind</button>
        </div>
        <div class="help-credits">TypeScript + Canvas API · zero engines · inspired by Terraria · sequel to the 3D museum (portfolio 2.0)</div>
      </div>`;
    this.root.classList.remove('hidden');
    this.isOpen = true;

    this.root.querySelector('.dlg-close')!.addEventListener('click', () => this.close());
    this.root.querySelector('.help-close')!.addEventListener('click', () => this.close());
    this.root.querySelector('.help-reset')!.addEventListener('click', () => {
      if (confirm('reset all progress? your aura will be lost. (the NPCs will forget you)')) {
        this.onReset();
        this.close();
      }
    });
  }

  close(): void {
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.root.innerHTML = '';
  }
}
