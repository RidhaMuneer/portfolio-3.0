import { profile } from '../content/data';

/**
 * Always-visible contact links, pinned to the bottom-left corner. Real DOM
 * anchors (not canvas) so they are one click away at any point in the game —
 * recruiters shouldn't have to beat the boss to find the email.
 */
export function mountContactLinks(parent: HTMLElement): void {
  const icons = {
    email:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 4h20v16H2V4zm2 2v.5l8 5.5 8-5.5V6H4zm16 3-8 5.5L4 9v9h16V9z"/></svg>',
    github:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1.5A10.5 10.5 0 0 0 8.7 22c.5.1.7-.2.7-.5v-1.8c-2.9.6-3.5-1.4-3.5-1.4-.5-1.2-1.2-1.6-1.2-1.6-1-.6.1-.6.1-.6 1 .1 1.6 1.1 1.6 1.1 1 1.6 2.5 1.2 3.1.9a2.3 2.3 0 0 1 .7-1.4c-2.4-.3-4.9-1.2-4.9-5.2 0-1.2.4-2.1 1.1-2.9-.1-.2-.5-1.3.1-2.8 0 0 .9-.3 2.9 1.1a10 10 0 0 1 5.2 0c2-1.4 2.9-1.1 2.9-1.1.6 1.5.2 2.6.1 2.8.7.8 1.1 1.7 1.1 2.9 0 4-2.5 4.9-4.9 5.2.4.3.7 1 .7 2v2.9c0 .3.2.6.7.5A10.5 10.5 0 0 0 12 1.5z"/></svg>',
    linkedin:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3V9zm6 0h3.8v1.7h.1c.5-1 1.8-2 3.7-2 4 0 4.7 2.6 4.7 6V21h-4v-5.5c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9V21H9V9z"/></svg>',
  };

  const links = [
    { label: 'Email', href: `mailto:${profile.email}`, title: profile.email, icon: icons.email },
    {
      label: 'GitHub',
      href: `https://github.com/${profile.github}`,
      title: `github.com/${profile.github}`,
      icon: icons.github,
    },
    {
      label: 'LinkedIn',
      href: `https://www.linkedin.com/in/${profile.linkedin}`,
      title: `linkedin.com/in/${profile.linkedin}`,
      icon: icons.linkedin,
    },
  ];

  const bar = document.createElement('nav');
  bar.className = 'contact-bar';
  bar.setAttribute('aria-label', 'Contact links');
  bar.innerHTML = links
    .map(
      (l) =>
        `<a class="contact-link" href="${l.href}" title="${l.title}"` +
        (l.href.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : '') +
        `>${l.icon}<span>${l.label}</span></a>`,
    )
    .join('');
  parent.appendChild(bar);
}
