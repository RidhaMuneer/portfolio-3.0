import type { ExhibitContent, ExhibitKind, NpcMeta, Profile } from './types';

export const profile: Profile = {
  name: 'Ridha Al-Furaiji',
  role: 'Software Engineer · Full-stack Developer',
  email: 'ridhamuner@gmail.com',
  github: 'RidhaMuneer',
  tagline:
    'Crafting future-proof applications — and the tools that speed up building them.',
};

/** Accent color + label per exhibit kind. Used by nameplates, minimap, dialog. */
export const kindStyle: Record<ExhibitKind, { label: string; accent: string }> = {
  profile: { label: 'About', accent: '#ffd166' },
  experience: { label: 'Experience', accent: '#f4a261' },
  project: { label: 'Featured Work', accent: '#4fc3f7' },
  skills: { label: 'Skills', accent: '#95d5b2' },
  education: { label: 'Education', accent: '#c77dff' },
  contact: { label: 'Contact', accent: '#ef8354' },
};

/**
 * The world lays itself out from this array, in journey order: spawn is on
 * the far left, the recruiter (contact) waits at the world's edge on the
 * right. To add a station, add an exhibit here and an NPC meta below.
 */
export const exhibits: ExhibitContent[] = [
  {
    id: 'about',
    kind: 'profile',
    title: 'Ridha Al-Furaiji',
    subtitle: 'Software Engineer · Full-stack Developer',
    blurb:
      'Dedicated software engineer with a passion for crafting future-proof applications that excel in both functionality and longevity. I love building tools that speed up the development process.',
    highlights: [
      'Strong experience building modern, responsive, scalable web apps with React, Next.js, TypeScript and Laravel.',
      'Skilled in reusable component-based architectures and translating Figma designs into high-quality UIs.',
      'Shipped products across e-commerce, CRM, education and beauty industries.',
      'Passionate about clean code, frontend performance and maintainable architecture.',
    ],
    tags: ['React', 'Next.js', 'TypeScript', 'Laravel', 'Node.js'],
    links: [{ label: 'Résumé (PDF)', url: '/Ridha_Al-Furaiji_Resume.pdf' }],
  },
  {
    id: 'wls',
    kind: 'experience',
    title: 'White Label Solutions',
    subtitle: 'Full-stack Developer',
    period: '03/2025 – Present',
    location: 'Erbil, Iraq',
    blurb:
      'Building scalable full-stack web applications with Next.js, React, TypeScript, Laravel and PHP — from SSR frontends to clean-architecture REST APIs.',
    highlights: [
      'Developed and maintained scalable full-stack web applications using Next.js, React, TypeScript, Laravel and PHP.',
      'Built responsive, SSR-based frontends focused on performance, maintainability and user experience.',
      'Designed backend systems and REST APIs with Laravel following OOP and clean architecture practices.',
      'Accelerated internal feature development by ~50% through a reusable dashboard architecture and component standardization.',
      'Built custom CRM dashboards with Apollo-powered search across complex datasets.',
      'Designed relational database structures for education, e-commerce and CRM products.',
      'Participated in high-level technical planning and database architecture discussions with senior engineers.',
    ],
    tags: ['Next.js', 'React', 'TypeScript', 'Laravel', 'PHP', 'MySQL'],
  },
  {
    id: 'dashboard-generator',
    kind: 'project',
    title: 'Dynamic Dashboard Generator',
    subtitle: 'Internal platform · White Label Solutions',
    blurb:
      'A generic page-generation system that dynamically renders record listings, tables, filters and API-driven actions — inspired by Laravel Filament. Cut feature development time roughly in half.',
    highlights: [
      'Generic page generator renders record listings, filters, actions and API-driven data tables from configuration.',
      'Reusable API utility hooks built with TypeScript generics for scalability and maintainability.',
      'Powers dashboards for e-commerce, beauty, education and CRM platforms.',
      'Improved internal development efficiency by approximately 50%.',
    ],
    tags: ['React', 'TypeScript', 'Generics', 'Design Systems'],
  },
  {
    id: 'realtime',
    kind: 'project',
    title: 'Real-time Chat & Notifications',
    subtitle: 'Live features across multiple apps',
    blurb:
      'Real-time chat messaging and push notifications shipped across multiple production applications, using Laravel Echo, Pusher and Firebase Cloud Messaging.',
    highlights: [
      'Implemented real-time chat systems using Laravel Echo and Pusher.',
      'Integrated Firebase Cloud Messaging (FCM) push notifications across multiple applications.',
      'Built interactive, event-driven user experiences on top of the real-time layer.',
    ],
    tags: ['Laravel Echo', 'Pusher', 'FCM', 'WebSockets'],
  },
  {
    id: 'payments-search',
    kind: 'project',
    title: 'Payments & Smart Search',
    subtitle: 'E-commerce infrastructure',
    blurb:
      'Stripe Checkout and FIB payment flows for secure online payments, plus AI-driven smart search integrated into e-commerce systems for faster, more relevant results.',
    highlights: [
      'Integrated Stripe Checkout payment flows into frontend applications for secure online payment processing.',
      'Integrated the FIB payment system for regional payments.',
      'Added AI-driven and smart search solutions to e-commerce systems, improving search speed and relevance.',
      'Implemented authentication flows and role-based permission systems across projects.',
    ],
    tags: ['Stripe', 'FIB', 'AI Search', 'Auth'],
  },
  {
    id: 'zinzo',
    kind: 'experience',
    title: 'Zinzo',
    subtitle: 'Frontend Developer — Internship',
    period: '12/2023 – 06/2024',
    location: 'Remote',
    blurb:
      'E-commerce performance optimisation: migrated a Shopify storefront to a headless React application, hitting 90%+ on Google Lighthouse.',
    highlights: [
      'Migrated a Shopify storefront to a headless React.js application optimized for speed, SEO and scalability.',
      'Achieved Google Lighthouse performance scores exceeding 90%.',
      'Documented reusable UI components with Storybook for consistency and maintainability.',
      'Implemented Redux stores for scalable state management across components.',
      'Maintained and documented REST APIs with backend developers using Postman.',
      'Wrote user stories with product managers and participated in agile stand-ups on a remote team of 6.',
    ],
    tags: ['React', 'Redux', 'Storybook', 'SEO', 'Lighthouse'],
  },
  {
    id: 'java-game',
    kind: 'project',
    title: 'Game Essentials in Java',
    subtitle: '2D game engine fundamentals',
    blurb:
      'A 2D game built in Java focused on core mechanics rather than narrative: map system, collision detection, object interaction, a proper game loop — plus an AI-driven entity powered by the Google Gemini API.',
    highlights: [
      'Game World — a structured 2D environment with objects and interactive elements.',
      'Collision System — physics-based interactions between objects.',
      'Game Loop — continuous updates and rendering.',
      'Network Integration — fetches external data through the Google Gemini API.',
      'JSON Parsing — Gson serializes and deserializes payloads seamlessly.',
      'AI-driven entity behaviour, with Maven for dependency management and builds.',
    ],
    tags: ['Java', 'Gemini API', 'Gson', 'Maven'],
    links: [{ label: 'GitHub', url: 'https://github.com/RidhaMuneer/2d-game' }],
  },
  {
    id: 'social-api',
    kind: 'project',
    title: 'Social Media API',
    subtitle: 'FastAPI · PostgreSQL · AWS S3',
    blurb:
      'A RESTful social platform API: posts, likes, comments, follows and follow suggestions, JWT-protected routes, S3 image storage — plus instant peer-to-peer chat rooms over WebSockets and Redis.',
    highlights: [
      'User authentication — register, login and session management with JWT tokens.',
      'Post management — create, read, update and delete posts, with likes and comments.',
      'Follow users and get follow suggestions based on your current follow list.',
      'User status — follower and following counts at a glance.',
      'User-uploaded images stored securely in AWS S3.',
      'Protected routes restricted to authenticated users with valid JWT tokens.',
      'Peer-to-peer chat — instant random chat rooms using WebSockets and Redis queues.',
    ],
    tags: ['Python', 'FastAPI', 'PostgreSQL', 'Redis', 'AWS S3', 'JWT'],
    links: [{ label: 'GitHub', url: 'https://github.com/RidhaMuneer/social-core' }],
  },
  {
    id: 'skills',
    kind: 'skills',
    title: 'Technical Skills',
    subtitle: 'The toolbox',
    blurb:
      'Frontend: React, Next.js, TypeScript, Tailwind. Backend: Laravel, PHP, Python, FastAPI, Node.js, NestJS. Databases: MySQL, PostgreSQL, MongoDB.',
    highlights: [
      'Frontend — React, Next.js, TypeScript, JavaScript, HTML5, CSS3, Tailwind CSS, Styled-Components.',
      'Backend — Laravel, PHP, Python, FastAPI, Node.js, Express.js, NestJS.',
      'Databases — MySQL, PostgreSQL, MongoDB.',
      'Development — Git, GitHub, Webpack, Babel, Jest, Postman, Figma.',
      'Practices — SSR & CSR, state management, form handling & validation, auth flows, REST API integration, responsive design.',
    ],
    tags: ['Frontend', 'Backend', 'Python', 'FastAPI', 'Databases'],
  },
  {
    id: 'education',
    kind: 'education',
    title: 'American University of Iraq, Sulaimani',
    subtitle: 'BA in Software Engineering',
    period: '01/2021 – 12/2024',
    location: 'Sulaymaniyah, Iraq',
    blurb:
      'Software engineering degree covering system design, enterprise architecture, distributed computing and concurrent programming.',
    highlights: [
      'System Analysis & Design · Software Design & Models',
      'Advanced Programming · Data Structures & Algorithms',
      'Software Testing · Enterprise Software Architecture',
      'Distributed Computing · Concurrent & Parallel Programming',
    ],
    tags: ['Software Engineering', 'AUIS'],
  },
  {
    id: 'contact',
    kind: 'contact',
    title: "Let's Build Something",
    subtitle: 'Get in touch',
    blurb:
      'Open to frontend, full-stack and product engineering roles — based in Iraq, working remotely worldwide. Reach out directly below.',
    highlights: [
      'Email — ridhamuner@gmail.com',
      'LinkedIn — linkedin.com/in/ridhamuneer',
      'GitHub — github.com/RidhaMuneer',
    ],
    tags: ['Email', 'LinkedIn', 'GitHub', 'Remote'],
    links: [
      { label: 'Email', url: 'mailto:ridhamuner@gmail.com' },
      { label: 'LinkedIn', url: 'https://www.linkedin.com/in/ridhamuneer' },
      { label: 'GitHub', url: 'https://github.com/RidhaMuneer' },
    ],
  },
];

/**
 * NPC personas, one per exhibit. Greetings cycle on each re-talk; barks are
 * ambient one-liners muttered when the player wanders past. The tone here is
 * intentionally unserious — the facts live in the exhibit highlights.
 */
export const npcMetas: NpcMeta[] = [
  {
    exhibitId: 'about',
    npcName: 'Ridha',
    npcRole: 'the Guide',
    greetings: [
      "yo!! you made it. welcome to my world — I'm Ridha. I built this entire place with one <canvas> tag, zero engines, pure TypeScript. no cap.",
      "fun lore: this used to be a fancy 3D museum. I looked at it and said 'nah, make it a video game.' character development fr.",
      "controls are easy: hold the mouse to walk, click the locals to yap. the recruiter at the far end? that's the final boss. good luck.",
    ],
    barks: ['yo', 'welcome fr', 'the grass is touchable btw', 'keep walking →'],
    item: {
      name: 'Copy of The Résumé',
      rarity: 'yellow',
      flavor: '+100% crit chance vs recruiters',
      icon: 'scroll',
    },
    skin: {
      skin: '#e8b58c',
      hair: '#2e2621',
      hairStyle: 'short',
      outfit: '#4e8f5c',
      outfitDark: '#3c7048',
      pants: '#3f4d63',
      hat: 'none',
      acc: ['beard'],
    },
  },
  {
    exhibitId: 'wls',
    npcName: 'The Suit',
    npcRole: 'Corporate Merchant',
    greetings: [
      "corporate arc unlocked. Ridha ships Next.js by day and Laravel by... also day. the grind is genuinely unmatched, I did the quarterly review myself.",
      "he made internal feature dev ~50% faster. HALF. the KPIs were so good I framed them. sigma workplace behavior.",
      "SSR frontends, clean-architecture APIs, CRM dashboards with Apollo search... bro treats production like his minecraft world. respectfully.",
    ],
    barks: ['synergy ✅', 'KPIs looking bussin', 'circle back? no. ship.', 'per my last email...'],
    item: {
      name: 'Corporate Badge of Shipping',
      rarity: 'orange',
      flavor: 'grants access to the backlog dimension',
      icon: 'briefcase',
    },
    skin: {
      skin: '#e3ac83',
      hair: '#4a3524',
      hairStyle: 'short',
      outfit: '#37415c',
      outfitDark: '#2a3247',
      pants: '#23293a',
      hat: 'none',
      acc: ['tie', 'glasses'],
    },
  },
  {
    exhibitId: 'dashboard-generator',
    npcName: 'Grubbs',
    npcRole: 'Goblin Tinkerer',
    greetings: [
      "look at this thing. ONE config file goes in, a WHOLE admin dashboard comes out. tables, filters, actions, the works. it's basically alchemy.",
      "inspired by Laravel Filament, powered by TypeScript generics. the type inference on this thing? chef's kiss. genuinely mogged the old workflow.",
      "four industries run on it — e-commerce, beauty, education, CRM. one generator. that's not a tool, that's a lore-accurate artifact.",
    ],
    barks: ['*tinkering noises*', 'config in, dashboard out', 'generics go brrr', 'reforge? always'],
    item: {
      name: 'The Infinity Dashboard',
      rarity: 'lightpurple',
      flavor: 'renders any table. even that one.',
      icon: 'dashboard',
    },
    skin: {
      skin: '#8fbf6f',
      hair: '#20301c',
      hairStyle: 'bald',
      outfit: '#7a5230',
      outfitDark: '#5e3f24',
      pants: '#4a3a2a',
      hat: 'headset',
      hatColor: '#c9a227',
      acc: ['apron'],
    },
  },
  {
    exhibitId: 'realtime',
    npcName: 'Zapp',
    npcRole: 'the WebSocket Wizard',
    greetings: [
      "⚡ messages here travel faster than gossip in a group chat. Laravel Echo, Pusher, FCM push notifications — real-time everything, delivered while you blink.",
      "most devs fear the socket. Ridha shipped LIVE CHAT into production apps, plural. event-driven UX so smooth it feels like telepathy.",
      "the notification arrives before you even feel the urge to check your phone. that's not latency, that's prophecy.",
    ],
    barks: ['⚡ zap', 'ping: 0ms fr', 'did you feel that? event fired', 'sockets stay open'],
    item: {
      name: 'WebSocket Wand',
      rarity: 'cyan',
      flavor: 'casts push(notification) at will',
      icon: 'wand',
    },
    skin: {
      skin: '#d9a173',
      hair: '#cfd6e6',
      hairStyle: 'long',
      outfit: '#5b3d9e',
      outfitDark: '#462f7c',
      pants: '#372a54',
      hat: 'wizard',
      hatColor: '#6c4ab6',
      acc: ['beard'],
    },
  },
  {
    exhibitId: 'payments-search',
    npcName: 'Dinar',
    npcRole: 'Keeper of Coin',
    greetings: [
      "ka-ching. Stripe Checkout? integrated. FIB regional payments? integrated. your money moves safely or it doesn't move at all, no cap.",
      "he also wired AI-driven smart search into the shops. customers find the thing before they finish typing the thing. witchcraft? no. engineering.",
      "auth flows, role-based permissions, secure checkouts... this economy is protected better than my personal stash. and I LOVE my stash.",
    ],
    barks: ['ka-ching 💰', 'checkout secured', 'no fanum tax here', 'coins? counted.'],
    item: {
      name: 'Bag of Secure Holding',
      rarity: 'lime',
      flavor: 'immune to fanum tax',
      icon: 'coinbag',
    },
    skin: {
      skin: '#e3ac83',
      hair: '#6b4a2b',
      hairStyle: 'bun',
      outfit: '#8a6d2f',
      outfitDark: '#6d551f',
      pants: '#4a3a2a',
      hat: 'crown',
      hatColor: '#e6b83c',
      acc: ['scarf'],
    },
  },
  {
    exhibitId: 'zinzo',
    npcName: 'Beacon',
    npcRole: 'Lighthouse Keeper',
    greetings: [
      "see that lighthouse? it's not decor, it's a FLEX. Shopify storefront → headless React, and the Google Lighthouse score hit 90+. the light never dims.",
      "remote team of six, agile stand-ups, Storybook docs, Redux stores... intern arc but he was moving like a senior. lowkey iconic.",
      "SEO optimized, performance optimized, morale optimized. the ships that pass by? they leave 5-star reviews.",
    ],
    barks: ['90+ or nothing', 'the light stays on', 'SEO senpai noticed us', '*polishes lens*'],
    item: {
      name: 'Lighthouse Trophy (90+)',
      rarity: 'blue',
      flavor: 'emits pure performance',
      icon: 'lighthouse',
    },
    skin: {
      skin: '#d9a173',
      hair: '#e8e2d4',
      hairStyle: 'short',
      outfit: '#33628c',
      outfitDark: '#27496a',
      pants: '#2c3a4a',
      hat: 'beanie',
      hatColor: '#d8b13c',
      acc: ['beard'],
    },
  },
  {
    exhibitId: 'java-game',
    npcName: 'Pixel',
    npcRole: 'the Arcade Gremlin',
    greetings: [
      "BRO. he built a 2D game in Java — game loop, collisions, map system — and put an AI NPC inside it using the Gemini API. an NPC with a brain. unlike me.",
      "and NOW you're standing inside ANOTHER 2D game he built, talking to ME, an NPC, about that game. recursion??? we need to go deeper???",
      "Gson for the JSON, Maven for the builds, zero engines for the vibes. this man just likes making games from scratch. certified gamer dev.",
    ],
    barks: ['insert coin', 'new high score??', 'the NPC has aura', 'skibidi certified'],
    item: {
      name: 'Cup of Java (bean included)',
      rarity: 'pink',
      flavor: 'grants +2 game loops per sip',
      icon: 'coffee',
    },
    skin: {
      skin: '#e8b58c',
      hair: '#8c3fbf',
      hairStyle: 'spiky',
      outfit: '#3a3f4a',
      outfitDark: '#2b2f38',
      pants: '#5b3d9e',
      hat: 'cap',
      hatColor: '#c94f4f',
    },
  },
  {
    exhibitId: 'social-api',
    npcName: 'Coo',
    npcRole: 'Pigeon Postmaster',
    greetings: [
      "coo. posts, likes, comments, follows, follow SUGGESTIONS — a whole social platform API in FastAPI. my pigeons deliver full packets only.",
      "JWT-protected routes, images in AWS S3, and random peer-to-peer chat rooms over WebSockets + Redis. the pigeons are basically deprecated at this point. I'm sad about it.",
      "PostgreSQL keeps the receipts. every like, every follow — indexed. the birds respect the schema and so should you.",
    ],
    barks: ['coo coo', 'packet delivered ✅', 'the pigeons unionized', '201 Created'],
    item: {
      name: 'Certified Carrier Pigeon',
      rarity: 'green',
      flavor: 'delivers JSON at 60 wingbeats/s',
      icon: 'pigeon',
    },
    skin: {
      skin: '#c9905e',
      hair: '#3a3f4a',
      hairStyle: 'short',
      outfit: '#6d6a75',
      outfitDark: '#55525e',
      pants: '#3f4d63',
      hat: 'hood',
      hatColor: '#8a8794',
    },
  },
  {
    exhibitId: 'skills',
    npcName: 'Forge',
    npcRole: 'the Armorer',
    greetings: [
      "welcome to the armory. React, Next.js, TypeScript on one rack — Laravel, FastAPI, NestJS on the other. every blade sharpened, every one battle-tested.",
      "MySQL, PostgreSQL, MongoDB — pick your database, they all hit different. bro's tech stack is taller than my anvil and I forged the anvil.",
      "Git, Jest, Webpack, Figma... even the side tools are maintained. no rust on anything. well. no Rust either, but give him a weekend.",
    ],
    barks: ['*hammer sounds*', 'fully stacked', 'the anvil approves', 'sharpened fr'],
    item: {
      name: 'Full-stack Blade',
      rarity: 'lightred',
      flavor: 'deals damage on client AND server',
      icon: 'sword',
    },
    skin: {
      skin: '#b5743f',
      hair: '#2e2621',
      hairStyle: 'bald',
      outfit: '#7d4b32',
      outfitDark: '#613a26',
      pants: '#3a3f4a',
      hat: 'hardhat',
      hatColor: '#d8b13c',
      acc: ['apron', 'beard'],
    },
  },
  {
    exhibitId: 'education',
    npcName: 'Prof. Wiz',
    npcRole: 'Dean of the Academy',
    greetings: [
      "ah, a scholar! Ridha earned his BA in Software Engineering at AUIS — class of 2024. distributed computing AND concurrent programming? he's literally him.",
      "system design, enterprise architecture, algorithms... the curriculum tried to cook him. instead, he cooked the curriculum. graduated with the recipes.",
      "four years of lore, zero skipped fundamentals. the tassel was worth the hassle, as we say in academia. we do say that. don't fact-check it.",
    ],
    barks: ['knowledge ✨', 'cite your sources', 'office hours: always', 'summa cum aura'],
    item: {
      name: 'Diploma of the Ancients',
      rarity: 'lightpurple',
      flavor: 'BA in Software Engineering, AUIS',
      icon: 'diploma',
    },
    skin: {
      skin: '#e3ac83',
      hair: '#d8d3c8',
      hairStyle: 'long',
      outfit: '#5c3a6e',
      outfitDark: '#472b56',
      pants: '#33283f',
      hat: 'grad',
      hatColor: '#23252e',
      acc: ['glasses', 'beard'],
    },
  },
  {
    exhibitId: 'contact',
    npcName: 'The Recruiter',
    npcRole: 'Final Boss (friendly)',
    greetings: [
      "so. you walked the whole world, saw the lore, absorbed the aura. here's the twist: I'm not the boss — UNEMPLOYMENT was. and you just helped defeat it.",
      "one email. that's all it takes to add this chill guy to YOUR party. full-stack, remote-ready, ships fast. the links are right there. your move.",
      "recruiters HATE this one simple trick: the portfolio is a video game and now you remember it forever. hire him and the DLC is free.",
    ],
    barks: ['your move', 'the offer letter is warm', 'W candidate detected', 'hiring arc???'],
    item: {
      name: 'Offer Letter (unsigned)',
      rarity: 'rainbow',
      flavor: 'legendary drop. sign to activate.',
      icon: 'envelope',
    },
    skin: {
      skin: '#e8b58c',
      hair: '#742d2d',
      hairStyle: 'bun',
      outfit: '#8c2f39',
      outfitDark: '#6d222b',
      pants: '#23293a',
      hat: 'none',
      acc: ['tie', 'glasses'],
    },
  },
];

/** Rotating yellow splash lines on the title screen, Minecraft-style. */
export const splashes: string[] = [
  'now with 100% more brainrot!',
  'shipped before GTA VI!',
  'no game engines were harmed!',
  'just a chill guy!',
  'touch grass (in-game)!',
  'also try Portfolio 2.0!',
  '6 7 !!!',
  'TypeScript certified!',
  'one canvas tag. that\'s it.',
  'pet the capybara!',
  'the NPCs have lore!',
  'aura farming simulator!',
  'hire the dev, boop the slime!',
  'terraria walked so this could crawl!',
  'built different (allegedly)!',
  'W portfolio no cap!',
];

/** Lines dropped into the chat feed on spawn, Terraria server style. */
export const spawnTips: string[] = [
  'hold LEFT CLICK to walk. click an NPC to yap.',
  'scroll to zoom. E also talks. this is not a speedrun (unless?)',
  'tip: click a slime. trust.',
  'tip: met NPCs become fast-travel points on the map above.',
];

/** Idle chatter injected into the feed occasionally. */
export const idleTips: string[] = [
  'the tombstones near the academy are lore. F to pay respects (not a real keybind).',
  'night time is just dark mode, do not panic.',
  'somewhere out there, two numbers are carved in stone...',
  'the capybara knows something we don\'t.',
  'rumor: the recruiter at the end drops legendary loot.',
  'this world has exactly one (1) chill guy and you\'re playing as him.',
];

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-yap', title: 'FIRST YAP', desc: 'talked to your first NPC' },
  { id: 'half-lore', title: 'HALF THE LORE', desc: 'met 6 of 11 NPCs' },
  { id: 'all-lore', title: 'LORE MASTER', desc: '100% of the lore absorbed' },
  { id: 'boss-down', title: 'UNEMPLOYMENT: DEFEATED', desc: 'reached the recruiter. W.' },
  { id: 'grass', title: 'TOUCHED GRASS', desc: 'it really is that easy' },
  { id: 'sixty-seven', title: '6 7', desc: 'found the sacred numbers' },
  { id: 'slime', title: 'SLIME RIZZ', desc: 'booped a slime' },
  { id: 'capy', title: 'CHILL DETECTED', desc: 'communed with the capybara' },
  { id: 'afk', title: 'NPC BEHAVIOR', desc: 'stood still for 30 seconds' },
  { id: 'pylon', title: 'FAST TRAVEL', desc: 'teleported via the map' },
  { id: 'resume', title: 'PAPERWORK ANDY', desc: 'opened the résumé' },
  { id: 'marathon', title: 'CARDIO ARC', desc: 'walked the length of the world' },
];
