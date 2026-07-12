import { kindStyle } from '../content/data';
import { RARITY_COLORS } from '../core/utils';
import type { NpcEntity } from '../game/npc';

export interface DialogCallbacks {
  onClose: () => void;
  onBlip: () => void;
  onLink: (label: string) => void;
}

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * The NPC dialog — a DOM overlay so long text scrolls and links are real
 * anchors. Styled to sit on top of the canvas like a Terraria chat panel.
 */
export class Dialog {
  isOpen = false;

  private root: HTMLDivElement;
  private typeTimer: number | null = null;
  private cb: DialogCallbacks;

  constructor(parent: HTMLElement, cb: DialogCallbacks) {
    this.cb = cb;
    this.root = document.createElement('div');
    this.root.className = 'dlg hidden';
    parent.appendChild(this.root);
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) this.close();
    });
  }

  open(npc: NpcEntity, firstTime: boolean): void {
    const ex = npc.station.ex;
    const meta = npc.station.meta;
    const kind = kindStyle[ex.kind];
    const greeting = meta.greetings[npc.greetIdx % meta.greetings.length];
    const item = meta.item;
    const itemColor = item.rarity === 'rainbow' ? '' : RARITY_COLORS[item.rarity];

    const metaLine = [ex.period, ex.location].filter(Boolean).join(' · ');
    this.root.innerHTML = `
      <div class="dlg-panel" role="dialog" aria-label="${esc(meta.npcName)}">
        <button class="dlg-close" aria-label="close">✕</button>
        <div class="dlg-head">
          <div class="dlg-portrait-box"></div>
          <div class="dlg-title">
            <div class="dlg-name">${esc(meta.npcName)} <span class="dlg-role" style="color:${kind.accent}">${esc(meta.npcRole)}</span></div>
            <div class="dlg-kind"><span style="color:${kind.accent}">◆ ${esc(kind.label.toUpperCase())}</span> — ${esc(ex.title)}${ex.subtitle ? ` · ${esc(ex.subtitle)}` : ''}</div>
          </div>
        </div>
        <div class="dlg-greeting"><span class="dlg-typed"></span><span class="dlg-caret">▌</span></div>
        <div class="dlg-details dlg-wait">
          <p class="dlg-blurb">${esc(ex.blurb)}</p>
          ${metaLine ? `<div class="dlg-meta">📍 ${esc(metaLine)}</div>` : ''}
          <div class="dlg-quest">QUEST LOG</div>
          <ul class="dlg-highlights">${ex.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
          ${ex.tags ? `<div class="dlg-tags">${ex.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
          <div class="dlg-loot">📦 ${firstTime ? 'item acquired' : 'in your bag'}:
            <b class="${item.rarity === 'rainbow' ? 'rainbow' : ''}" ${itemColor ? `style="color:${itemColor}"` : ''}>${esc(item.name)}</b>
            <span class="dlg-flavor">· ${esc(item.flavor)}</span>
          </div>
          <div class="dlg-actions">
            ${(ex.links ?? [])
              .map(
                (l) =>
                  `<a class="dlg-btn" data-label="${esc(l.label)}" href="${esc(l.url)}" ${l.url.startsWith('http') || l.url.endsWith('.pdf') ? 'target="_blank" rel="noopener"' : ''}>${esc(l.label)} ↗</a>`,
              )
              .join('')}
            <button class="dlg-btn dlg-bye">later ✌</button>
          </div>
        </div>
      </div>`;

    // portrait (canvas can't go through innerHTML)
    const box = this.root.querySelector<HTMLDivElement>('.dlg-portrait-box')!;
    npc.portrait.className = 'dlg-portrait';
    box.appendChild(npc.portrait);

    this.root.classList.remove('hidden');
    this.isOpen = true;

    this.root.querySelector('.dlg-close')!.addEventListener('click', () => this.close());
    this.root.querySelector('.dlg-bye')!.addEventListener('click', () => this.close());
    for (const a of this.root.querySelectorAll<HTMLAnchorElement>('a.dlg-btn')) {
      a.addEventListener('click', () => this.cb.onLink(a.dataset.label ?? ''));
    }

    this.typewrite(greeting);
    // click the greeting to skip the typewriter
    this.root.querySelector('.dlg-greeting')!.addEventListener('click', () => {
      if (this.typeTimer !== null) this.finishTyping(greeting);
    });
  }

  close(): void {
    if (!this.isOpen) return;
    this.stopTimer();
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.root.innerHTML = '';
    this.cb.onClose();
  }

  private typewrite(text: string): void {
    const typed = this.root.querySelector<HTMLSpanElement>('.dlg-typed')!;
    let i = 0;
    this.stopTimer();
    this.typeTimer = window.setInterval(() => {
      i += 1;
      typed.textContent = text.slice(0, i);
      if (i % 3 === 0) this.cb.onBlip();
      if (i >= text.length) this.finishTyping(text);
    }, 17);
  }

  private finishTyping(text: string): void {
    this.stopTimer();
    const typed = this.root.querySelector<HTMLSpanElement>('.dlg-typed');
    if (typed) typed.textContent = text;
    this.root.querySelector('.dlg-caret')?.classList.add('done');
    this.root.querySelector('.dlg-details')?.classList.remove('dlg-wait');
  }

  private stopTimer(): void {
    if (this.typeTimer !== null) {
      clearInterval(this.typeTimer);
      this.typeTimer = null;
    }
  }
}
