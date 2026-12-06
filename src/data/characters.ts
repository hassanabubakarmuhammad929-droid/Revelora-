export type BiblicalCharacterId =
  | 'jesus'
  | 'peter'
  | 'john'
  | 'judas'
  | 'mary_magdalene'
  | 'mary_mother'
  | 'martha'
  | 'lazarus'
  | 'disciple'
  | 'roman_soldier'
  | 'pharisee'
  | 'villager';

export type BiblicalHairStyle =
  | 'jesus_long'
  | 'curly_short'
  | 'short_neat'
  | 'parted_dark'
  | 'veiled_long'
  | 'braided_band'
  | 'short_hooded'
  | 'helmet_crested'
  | 'tallit_head';

export type BiblicalBeardStyle =
  | 'jesus_beard'
  | 'full_curly'
  | 'none'
  | 'stubble'
  | 'pharisee_beard'
  | 'trimmed';

export interface CharacterAppearanceProfile {
  id: BiblicalCharacterId;
  name: string;
  role: string;
  eraNote: string;
  visualSummary: string;
  robeMain: string;
  robeShadow: string;
  skinColor?: string;
  sashColor?: string;
  cloakColor?: string;
  headscarfColor?: string;
  hairColor: string;
  hairStyle: BiblicalHairStyle;
  beardStyle: BiblicalBeardStyle;
  beardColor?: string;
  armorMode?: 'roman_centurion' | 'none';
  tallitMode?: boolean;
  pouchMode?: boolean;
  heightScale: number;
  buildScale: number;
}

export const JESUS_MODEL_LOCK = {
  characterId: 'jesus' as const,
  locked: true,
  referenceAssetPath: '/assets/aistudio/file_000000004e448210ae3d59c000db90d8_1bc3ae7d.png',
  style: 'EXPRESSIVE_2_5D_STORYBOOK_STICK_FIGURE',
  invariantTraits: [
    'Large expressive warm peach rounded head with cel-shading and peeking ears',
    'Tall glossy black oval eyes with crisp white catchlights and arched brows',
    'Center-parted layered wavy chestnut shoulder-length hair & dark brown moustache/beard with soul-patch mouth pocket',
    'Clean cream A-line tunic robe with subtle cel-shading and flared hollow bell half-sleeves',
    'Single diagonal crimson red shoulder sash with fold lines and bold ink contour',
    'Short thin black-line stick limbs with oval peach mitten hands & chunky strapped brown sandals',
  ],
} as const;

export const BIBLICAL_CHARACTERS: Record<BiblicalCharacterId, CharacterAppearanceProfile> = {
  jesus: Object.freeze({
    id: 'jesus',
    name: 'Jesus Christ',
    role: 'Central Protagonist (Model Locked)',
    eraNote: 'First-Century Galilee & Judea',
    visualSummary:
      'Locked 2.5D storybook stick-figure Jesus: expressive warm peach head with peeking ears, glossy oval eyes, center-parted layered wavy brown hair & dark brown moustache/beard, cream A-line tunic robe with flared hollow half-sleeves, crimson diagonal sash, thin black stick limbs with mitten hands, and strapped brown sandals.',
    robeMain: '#F7EED3',
    robeShadow: '#E7D8B4',
    skinColor: '#FBC384',
    sashColor: '#D91616',
    hairColor: '#69310E',
    hairStyle: 'jesus_long',
    beardStyle: 'jesus_beard',
    beardColor: '#421B08',
    armorMode: 'none',
    heightScale: 1.16,
    buildScale: 1.12,
  }),
  peter: {
    id: 'peter',
    name: 'Simon Peter',
    role: 'Apostle & Fisherman of Galilee',
    eraNote: 'Capernaum / Sea of Galilee',
    visualSummary:
      'Sturdy silhouette, curly salt-and-pepper hair & full beard, golden-ochre tunic layered under a weathered navy-blue fisherman cloak.',
    robeMain: '#C79B52',
    robeShadow: '#A27939',
    skinColor: '#EDB580',
    cloakColor: '#2B4C6F',
    sashColor: '#5C3D24',
    hairColor: '#696662',
    hairStyle: 'curly_short',
    beardStyle: 'full_curly',
    beardColor: '#6E6964',
    armorMode: 'none',
    heightScale: 1.02,
    buildScale: 1.08,
  },
  john: {
    id: 'john',
    name: 'John the Apostle',
    role: 'Beloved Disciple',
    eraNote: 'Galilee & Jerusalem',
    visualSummary:
      'Youthful lean proportions, clean-shaven face, short neat chestnut hair, and warm teal-slate woven tunic with leather belt.',
    robeMain: '#3D7A74',
    robeShadow: '#2B5B56',
    skinColor: '#F5C48E',
    sashColor: '#6E4C2E',
    hairColor: '#4E301C',
    hairStyle: 'short_neat',
    beardStyle: 'none',
    armorMode: 'none',
    heightScale: 0.96,
    buildScale: 0.94,
  },
  judas: {
    id: 'judas',
    name: 'Judas Iscariot',
    role: 'Keeper of the Purse',
    eraNote: 'Kerioth / Jerusalem',
    visualSummary:
      'Dark parted hair, trimmed beard/stubble, shadowed charcoal-umber cloak over olive tunic, carrying a small leather coin pouch at his belt.',
    robeMain: '#474338',
    robeShadow: '#2F2C24',
    skinColor: '#E8B07B',
    cloakColor: '#362D24',
    sashColor: '#5C442B',
    hairColor: '#241B15',
    hairStyle: 'parted_dark',
    beardStyle: 'trimmed',
    beardColor: '#2B211A',
    armorMode: 'none',
    pouchMode: true,
    heightScale: 0.99,
    buildScale: 0.98,
  },
  mary_magdalene: {
    id: 'mary_magdalene',
    name: 'Mary Magdalene',
    role: 'Faithful Follower & Witness',
    eraNote: 'Magdala / Bethany / Empty Tomb',
    visualSummary:
      'Warm cream linen dress layered under a deep burgundy-crimson headscarf and draped mantle.',
    robeMain: '#EFE7D6',
    robeShadow: '#D5C8B1',
    skinColor: '#F7C995',
    cloakColor: '#7A2934',
    headscarfColor: '#7A2934',
    sashColor: '#612029',
    hairColor: '#382214',
    hairStyle: 'veiled_long',
    beardStyle: 'none',
    armorMode: 'none',
    heightScale: 0.94,
    buildScale: 0.92,
  },
  mary_mother: {
    id: 'mary_mother',
    name: 'Mary, Mother of Jesus',
    role: 'Mother of Jesus',
    eraNote: 'Nazareth / Cana / Jerusalem',
    visualSummary:
      'Cream linen robe paired with a gentle indigo-blue head veil and mantle in classic biblical iconography.',
    robeMain: '#F2EBDC',
    robeShadow: '#D8CEBA',
    skinColor: '#F6C792',
    cloakColor: '#4A6494',
    headscarfColor: '#4A6494',
    sashColor: '#3B507A',
    hairColor: '#3B2618',
    hairStyle: 'veiled_long',
    beardStyle: 'none',
    armorMode: 'none',
    heightScale: 0.94,
    buildScale: 0.92,
  },
  martha: {
    id: 'martha',
    name: 'Martha of Bethany',
    role: 'Hostess of Bethany',
    eraNote: 'Bethany, Judea',
    visualSummary:
      'Braided dark brown hair bound with a woven linen headband, olive-sage working tunic with natural cord tie.',
    robeMain: '#8A8759',
    robeShadow: '#6A6741',
    skinColor: '#F0BC86',
    sashColor: '#5B4631',
    hairColor: '#3D2516',
    hairStyle: 'braided_band',
    beardStyle: 'none',
    armorMode: 'none',
    heightScale: 0.94,
    buildScale: 0.93,
  },
  lazarus: {
    id: 'lazarus',
    name: 'Lazarus of Bethany',
    role: 'Friend Raised by Jesus',
    eraNote: 'Bethany Tomb & Home',
    visualSummary:
      'Pale ecru linen robe with warm brown waist cord, dark wavy hair and short beard.',
    robeMain: '#EAE2CE',
    robeShadow: '#CFC5AD',
    skinColor: '#EEBA85',
    sashColor: '#6D543B',
    hairColor: '#3B281B',
    hairStyle: 'short_neat',
    beardStyle: 'trimmed',
    beardColor: '#3B281B',
    armorMode: 'none',
    heightScale: 0.98,
    buildScale: 0.96,
  },
  disciple: {
    id: 'disciple',
    name: 'Galilean Disciple',
    role: 'Traveling Follower',
    eraNote: 'Galilee & Judea',
    visualSummary:
      'Simple earth-ochre homespun tunic with woven brown mantle and dark hair.',
    robeMain: '#B58E5B',
    robeShadow: '#8F6D42',
    skinColor: '#ECB680',
    cloakColor: '#695138',
    sashColor: '#4E3924',
    hairColor: '#382518',
    hairStyle: 'curly_short',
    beardStyle: 'stubble',
    beardColor: '#382518',
    armorMode: 'none',
    heightScale: 0.98,
    buildScale: 0.98,
  },
  roman_soldier: {
    id: 'roman_soldier',
    name: 'Roman Centurion / Soldier',
    role: 'Roman Garrison',
    eraNote: 'First-Century Judea & Antonia Fortress',
    visualSummary:
      'Bronze Roman galea helmet with crimson crest, segmented bronze-iron breastplate over crimson military tunic and cape.',
    robeMain: '#942525',
    robeShadow: '#6C1919',
    skinColor: '#F3C08C',
    cloakColor: '#A62323',
    sashColor: '#B8964A',
    hairColor: '#2B2018',
    hairStyle: 'helmet_crested',
    beardStyle: 'none',
    armorMode: 'roman_centurion',
    heightScale: 1.03,
    buildScale: 1.06,
  },
  pharisee: {
    id: 'pharisee',
    name: 'Pharisee & Temple Elder',
    role: 'Second Temple Religious Leader',
    eraNote: 'Jerusalem Sanhedrin & Synagogue',
    visualSummary:
      'Deep navy robe beneath an ornate white-and-navy striped tallit prayer shawl with dark full beard.',
    robeMain: '#232F4A',
    robeShadow: '#161F33',
    skinColor: '#EEB984',
    cloakColor: '#F2ECE1',
    headscarfColor: '#F2ECE1',
    sashColor: '#D4AF37',
    hairColor: '#2B231D',
    hairStyle: 'tallit_head',
    beardStyle: 'pharisee_beard',
    beardColor: '#2B231D',
    armorMode: 'none',
    tallitMode: true,
    heightScale: 1.0,
    buildScale: 1.03,
  },
  villager: {
    id: 'villager',
    name: 'First-Century Villager',
    role: 'Townsperson of Judea & Galilee',
    eraNote: 'Nazareth, Capernaum & Jerusalem',
    visualSummary:
      'Modest homespun sandstone-linen tunic and light woven shawl.',
    robeMain: '#D5C3A3',
    robeShadow: '#B3A080',
    skinColor: '#EBB782',
    cloakColor: '#7E6B53',
    sashColor: '#5B4A35',
    hairColor: '#3C2819',
    hairStyle: 'short_hooded',
    beardStyle: 'stubble',
    beardColor: '#3C2819',
    armorMode: 'none',
    heightScale: 0.96,
    buildScale: 0.96,
  },
};

export const BIBLICAL_CAST_LIST: CharacterAppearanceProfile[] = [
  BIBLICAL_CHARACTERS.jesus,
  BIBLICAL_CHARACTERS.peter,
  BIBLICAL_CHARACTERS.john,
  BIBLICAL_CHARACTERS.judas,
  BIBLICAL_CHARACTERS.mary_magdalene,
  BIBLICAL_CHARACTERS.mary_mother,
  BIBLICAL_CHARACTERS.martha,
  BIBLICAL_CHARACTERS.lazarus,
  BIBLICAL_CHARACTERS.roman_soldier,
  BIBLICAL_CHARACTERS.pharisee,
  BIBLICAL_CHARACTERS.disciple,
  BIBLICAL_CHARACTERS.villager,
];

export function getBiblicalCharacterProfile(
  id?: BiblicalCharacterId | string
): CharacterAppearanceProfile {
  if (id && id in BIBLICAL_CHARACTERS) {
    return BIBLICAL_CHARACTERS[id as BiblicalCharacterId];
  }
  return BIBLICAL_CHARACTERS.jesus;
}
