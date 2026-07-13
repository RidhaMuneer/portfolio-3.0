import './style.css';
import { inject } from '@vercel/analytics';
import { Game } from './game/game';
import { mountContactLinks } from './ui/contact';

// Vercel Web Analytics — no-ops locally, reports page views once deployed.
inject();

const app = document.querySelector<HTMLDivElement>('#app')!;

const canvas = document.createElement('canvas');
canvas.id = 'game';
app.appendChild(canvas);

mountContactLinks(app);

/**
 * Wait (briefly) for the pixel fonts so canvas text bakes crisp on the very
 * first frame — signs and the world are pre-rendered once at boot.
 */
async function boot(): Promise<void> {
  const timeout = new Promise((resolve) => setTimeout(resolve, 1600));
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('10px "Press Start 2P"'),
        document.fonts.load('16px "VT323"'),
      ]),
      timeout,
    ]);
  } catch {
    /* fonts are progressive enhancement */
  }
  new Game(canvas, app);
}

void boot();
