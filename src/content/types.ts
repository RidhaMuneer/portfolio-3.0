/** Categories an exhibit can belong to. Drives NPC look, accent color and station decor. */
export type ExhibitKind =
  | 'profile'
  | 'experience'
  | 'project'
  | 'skills'
  | 'education'
  | 'contact';

/** One portfolio entry, embodied by an NPC in the world. */
export interface ExhibitContent {
  id: string;
  kind: ExhibitKind;
  title: string;
  subtitle?: string;
  period?: string;
  location?: string;
  /** Short text, first thing shown in the dialog. */
  blurb: string;
  /** Full bullet points, shown in the quest-log section of the dialog. */
  highlights: string[];
  tags?: string[];
  /** Direct actions — each becomes a clickable button in the dialog. */
  links?: ExhibitLink[];
}

export interface ExhibitLink {
  label: string;
  url: string;
}

export interface Profile {
  name: string;
  role: string;
  email: string;
  github: string;
  linkedin: string;
  tagline: string;
}

/** Terraria-style item rarity. 'rainbow' cycles hue (expert-mode drop). */
export type Rarity =
  | 'white'
  | 'blue'
  | 'green'
  | 'orange'
  | 'lightred'
  | 'pink'
  | 'lightpurple'
  | 'lime'
  | 'yellow'
  | 'cyan'
  | 'rainbow';

export type IconKind =
  | 'scroll'
  | 'briefcase'
  | 'dashboard'
  | 'wand'
  | 'coinbag'
  | 'lighthouse'
  | 'coffee'
  | 'pigeon'
  | 'sword'
  | 'diploma'
  | 'envelope';

/** The item an NPC hands you the first time you talk to them. */
export interface ItemDef {
  name: string;
  rarity: Rarity;
  flavor: string;
  icon: IconKind;
}

export type HatKind =
  | 'none'
  | 'wizard'
  | 'grad'
  | 'hardhat'
  | 'crown'
  | 'headset'
  | 'beanie'
  | 'cap'
  | 'hood';

export type NpcAccessory = 'tie' | 'glasses' | 'beard' | 'apron' | 'scarf';

/** Palette + accessories used to bake an NPC's pixel sprite. */
export interface NpcSkin {
  skin: string;
  hair: string;
  hairStyle: 'short' | 'long' | 'bald' | 'spiky' | 'bun';
  outfit: string;
  outfitDark: string;
  pants: string;
  hat: HatKind;
  hatColor?: string;
  acc?: NpcAccessory[];
}

/** Everything that turns an exhibit into a living NPC. */
export interface NpcMeta {
  exhibitId: string;
  npcName: string;
  npcRole: string;
  /** Flavor lines, cycled every time you re-talk. Brainrot certified. */
  greetings: string[];
  /** Short ambient lines the NPC mutters when you walk past. */
  barks: string[];
  item: ItemDef;
  skin: NpcSkin;
}
