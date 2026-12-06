import {
  EnvironmentId,
  FacialExpression,
  HistoricalEra,
  TimeOfDay,
  WorldRegion,
} from '../types/animation';

export type WildlifeSpecies =
  // Legacy / Northern & Steppe Prehistoric
  | 'mammoth'
  | 'bison'
  | 'deer'
  | 'wolf'
  // Global Prehistoric & Regional Fauna (Americas, Eurasia, Nile/Middle East, Asia)
  | 'vicuna'
  | 'taruca'
  | 'andean_condor'
  | 'puma'
  | 'spectacled_bear'
  | 'jaguar'
  | 'macaw'
  | 'caiman'
  | 'woolly_rhino'
  | 'reindeer'
  | 'wild_horse'
  | 'cave_bear'
  | 'saber_toothed_cat'
  | 'red_fox'
  | 'camel'
  | 'ibex'
  | 'asian_elephant'
  | 'tiger'
  | 'macaque'
  // African Elephants & Prehistoric Relatives
  | 'elephant'
  | 'forest_elephant'
  | 'deinotherium'
  | 'paleoloxodon'
  // Savannah & Riverine Large Mammals
  | 'giraffe'
  | 'zebra'
  | 'african_buffalo'
  | 'forest_buffalo'
  | 'rhinoceros'
  | 'hippopotamus'
  | 'warthog'
  | 'wild_boar'
  | 'red_river_hog'
  | 'giant_forest_hog'
  | 'okapi'
  | 'antelope'
  | 'sheep'
  | 'goat'
  | 'donkey'
  | 'wildebeest'
  | 'eland'
  | 'kudu'
  | 'impala'
  | 'gazelle'
  | 'springbok'
  | 'waterbuck'
  | 'hartebeest'
  | 'oryx'
  | 'bongo'
  | 'duiker'
  | 'bushbuck'
  // Predators
  | 'lion'
  | 'leopard'
  | 'cheetah'
  | 'wild_dog'
  | 'spotted_hyena'
  | 'striped_hyena'
  | 'jackal'
  | 'hunting_cat'
  | 'serval'
  | 'caracal'
  | 'golden_cat'
  | 'honey_badger'
  | 'civet'
  | 'genet'
  // Primates
  | 'baboon'
  | 'forest_baboon'
  | 'vervet_monkey'
  | 'colobus_monkey'
  | 'chimpanzee'
  | 'gorilla'
  | 'mandrill'
  | 'drill'
  | 'guenon'
  | 'mangabey'
  // Smaller Mammals
  | 'meerkat'
  | 'mongoose'
  | 'porcupine'
  | 'hare'
  | 'rabbit'
  | 'ground_squirrel'
  | 'squirrel'
  | 'tree_hyrax'
  | 'rock_hyrax'
  | 'rat'
  | 'mouse'
  | 'bat'
  | 'pangolin'
  | 'aardvark'
  | 'hedgehog'
  // Birds
  | 'ostrich'
  | 'vulture'
  | 'eagle'
  | 'hawk'
  | 'falcon'
  | 'secretary_bird'
  | 'marabou_stork'
  | 'stork'
  | 'heron'
  | 'egret'
  | 'flamingo'
  | 'hornbill'
  | 'turaco'
  | 'parrot'
  | 'guinea_fowl'
  | 'peacock'
  | 'weaver_bird'
  | 'bee_eater'
  | 'kingfisher'
  | 'woodpecker'
  | 'dove'
  | 'pigeon'
  | 'owl'
  | 'crow'
  | 'sunbird'
  | 'crane'
  | 'ibis'
  | 'swallow'
  | 'sparrow'
  // Reptiles & Amphibians
  | 'crocodile'
  | 'forest_crocodile'
  | 'python'
  | 'cobra'
  | 'black_mamba'
  | 'puff_adder'
  | 'monitor_lizard'
  | 'agama'
  | 'chameleon'
  | 'gecko'
  | 'skink'
  | 'tortoise'
  | 'terrapin'
  | 'frog'
  | 'toad'
  | 'salamander'
  // Insects & Small Creatures
  | 'butterfly'
  | 'bee'
  | 'dragonfly'
  | 'grasshopper'
  | 'cricket'
  | 'ant'
  | 'termite'
  | 'beetle'
  | 'firefly'
  | 'mosquito'
  | 'fly'
  | 'spider'
  | 'scorpion'
  | 'centipede'
  | 'millipede';

export type WildlifeCategory =
  | 'megafauna'
  | 'ungulate'
  | 'predator'
  | 'primate'
  | 'small_mammal'
  | 'bird'
  | 'reptile_amphibian'
  | 'insect';

export type WildlifeArchetype =
  | 'elephant'
  | 'mammoth'
  | 'deinotherium'
  | 'giraffe'
  | 'zebra'
  | 'bovine'
  | 'bison'
  | 'rhino'
  | 'hippo'
  | 'suid'
  | 'antelope'
  | 'deer'
  | 'camelid'
  | 'bear'
  | 'okapi'
  | 'big_cat'
  | 'small_cat'
  | 'hyena'
  | 'canid'
  | 'small_carnivore'
  | 'ape'
  | 'monkey'
  | 'burrower'
  | 'lagomorph'
  | 'rodent'
  | 'armored_mammal'
  | 'bat'
  | 'ratite'
  | 'raptor'
  | 'wader'
  | 'songbird'
  | 'tropical_bird'
  | 'ground_bird'
  | 'swallow_swift'
  | 'crocodilian'
  | 'snake'
  | 'lizard'
  | 'chelonian'
  | 'amphibian'
  | 'winged_insect'
  | 'crawler_insect';

export type WildlifeNiche =
  | 'plain'
  | 'far_herd'
  | 'riverbank'
  | 'water'
  | 'canopy'
  | 'trail'
  | 'sky'
  | 'vegetation';

export type HornStyle =
  | 'none'
  | 'lyre'
  | 'spiral'
  | 'long_straight'
  | 'short_curved'
  | 'bovine_boss'
  | 'wildebeest_curved'
  | 'antler'
  | 'rhino_double'
  | 'tusks_down'
  | 'tusks_up'
  | 'tusks_straight';

export type CoatPattern =
  | 'solid'
  | 'zebra_stripes'
  | 'giraffe_reticulated'
  | 'okapi_legs'
  | 'bongo_stripes'
  | 'spots_rosette'
  | 'spots_cheetah'
  | 'spots_hyena'
  | 'striped_hyena'
  | 'painted_dog'
  | 'saddle_jackal'
  | 'badger_mantle'
  | 'flank_stripe'
  | 'speckled'
  | 'iridescent'
  | 'banded';

export type WildlifeAudioGroup =
  | 'megafauna'
  | 'ungulate_heavy'
  | 'ungulate_light'
  | 'zebra'
  | 'hippo'
  | 'suid'
  | 'big_cat'
  | 'hyena'
  | 'canid'
  | 'primate_ape'
  | 'primate_monkey'
  | 'small_mammal'
  | 'bird_song'
  | 'bird_raptor'
  | 'bird_water'
  | 'bird_tropical'
  | 'bird_owl'
  | 'bird_ground'
  | 'reptile'
  | 'amphibian'
  | 'insect_day'
  | 'insect_night';

export type EffectiveBiome = Exclude<EnvironmentId, EnvironmentId.CUSTOM_ENVIRONMENT>;

export interface WildlifeSpeciesSpec {
  id: WildlifeSpecies;
  label: string;
  category: WildlifeCategory;
  archetype: WildlifeArchetype;
  niches: WildlifeNiche[];
  biomes: EffectiveBiome[];
  regions: WorldRegion[];
  eras: HistoricalEra[];
  heightScaleMul: number; // height vs woman heightPx
  normHeightPx: number;
  strideHalfPx: number;
  cruiseSpeed720: number;
  isMegafauna?: boolean;
  hornStyle: HornStyle;
  pattern: CoatPattern;
  coatMain: string;
  coatDark: string;
  coatLight: string;
  bellyColor: string;
  accentColor: string;
  groupMin: number;
  groupMax: number;
  allowRest: boolean;
  allowGraze: boolean;
  nocturnalOrDusk?: boolean;
  needsWater?: boolean;
  reaction: FacialExpression;
  reactionPauseChance: number;
  audioGroup: WildlifeAudioGroup;
  encounterWeight: number;
}

const SAVANNA = EnvironmentId.AFRICAN_SAVANNA;
const FOREST = EnvironmentId.ANCIENT_FOREST;
const RIVER = EnvironmentId.RIVER_VALLEY;
const GRASS = EnvironmentId.GRASSLANDS;
const MOUNTAIN = EnvironmentId.MOUNTAIN_LANDSCAPE;
const ROCKY = EnvironmentId.ROCKY_WILDERNESS;
const DESERT = EnvironmentId.DESERT;
const CAVE = EnvironmentId.CAVE_SURROUNDINGS;
const SNOW = EnvironmentId.SNOWY_LANDSCAPE;

const AFRICAN_OPEN: EffectiveBiome[] = [SAVANNA, GRASS];
const AFRICAN_ALL: EffectiveBiome[] = [SAVANNA, FOREST, RIVER, GRASS];
const SAVANNA_RIVER: EffectiveBiome[] = [SAVANNA, RIVER, GRASS];
const FOREST_RIVER: EffectiveBiome[] = [FOREST, RIVER];
const FOREST_EDGE: EffectiveBiome[] = [SAVANNA, FOREST, RIVER];
const ARID_ROCK: EffectiveBiome[] = [SAVANNA, DESERT, ROCKY];

function sp(
  id: WildlifeSpecies,
  label: string,
  category: WildlifeCategory,
  archetype: WildlifeArchetype,
  niches: WildlifeNiche[],
  biomes: EffectiveBiome[],
  heightScaleMul: number,
  normHeightPx: number,
  strideHalfPx: number,
  cruiseSpeed720: number,
  coatMain: string,
  coatDark: string,
  coatLight: string,
  bellyColor: string,
  accentColor: string,
  opts: Partial<WildlifeSpeciesSpec> = {}
): WildlifeSpeciesSpec {
  return {
    id,
    label,
    category,
    archetype,
    niches,
    biomes,
    regions: [],
    eras: ['pleistocene_ice_age', 'early_holocene', 'neolithic_bronze', 'ancient_historic'],
    heightScaleMul,
    normHeightPx,
    strideHalfPx,
    cruiseSpeed720,
    coatMain,
    coatDark,
    coatLight,
    bellyColor,
    accentColor,
    hornStyle: 'none',
    pattern: 'solid',
    groupMin: 1,
    groupMax: 1,
    allowRest: true,
    allowGraze: true,
    reaction: FacialExpression.CURIOUS,
    reactionPauseChance: 0.25,
    audioGroup: 'ungulate_light',
    encounterWeight: 1.0,
    ...opts,
  };
}

export const WILDLIFE_CATALOG: Record<WildlifeSpecies, WildlifeSpeciesSpec> = {
  // === LEGACY / STEPPE & NORTHERN ===
  mammoth: sp('mammoth', 'Woolly Mammoth', 'megafauna', 'mammoth', ['plain', 'far_herd'], [SNOW, GRASS], 1.92, 64, 5.5, 30, '#4E3728', '#2F1F16', '#72523D', '#3D2A1E', '#EDE0C4', {
    isMegafauna: true, hornStyle: 'tusks_up', allowRest: false, reaction: FacialExpression.CURIOUS, audioGroup: 'megafauna', encounterWeight: 1.8,
  }),
  bison: sp('bison', 'Steppe Bison', 'ungulate', 'bison', ['plain', 'far_herd'], [GRASS, SNOW, MOUNTAIN], 1.12, 44, 4.5, 36, '#5A3A24', '#2E1E14', '#7B5439', '#422B1C', '#29221E', {
    hornStyle: 'bovine_boss', groupMin: 2, groupMax: 4, reaction: FacialExpression.ALERT, audioGroup: 'ungulate_heavy', encounterWeight: 1.4,
  }),
  deer: sp('deer', 'Persian Fallow / Woodland Deer', 'ungulate', 'deer', ['plain', 'far_herd'], [FOREST, MOUNTAIN, ROCKY, GRASS, RIVER, SNOW], 0.78, 46, 4.4, 50, '#8A5B37', '#58371E', '#B17D51', '#DFCFAF', '#32261C', {
    hornStyle: 'antler', groupMin: 2, groupMax: 3, reaction: FacialExpression.CURIOUS, audioGroup: 'ungulate_light', encounterWeight: 1.35,
  }),
  wolf: sp('wolf', 'Arabian / Grey Wolf', 'predator', 'canid', ['plain'], [SNOW, MOUNTAIN, CAVE, ROCKY, FOREST, GRASS], 0.46, 25, 3.5, 72, '#6A6560', '#383431', '#958E86', '#B8B0A4', '#1A1613', {
    allowRest: false, allowGraze: false, reaction: FacialExpression.ALERT, reactionPauseChance: 0.45, audioGroup: 'canid', encounterWeight: 0.75,
  }),

  // === GLOBAL REGIONAL PREHISTORIC FAUNA ===
  vicuna: sp('vicuna', 'Andean Vicuña', 'ungulate', 'camelid', ['plain', 'far_herd', 'riverbank'], [MOUNTAIN, GRASS, ROCKY, DESERT], 0.74, 48, 4.2, 54, '#C88D48', '#784C22', '#E2B474', '#F5EFE4', '#EDE3D2', {
    groupMin: 2, groupMax: 4, reaction: FacialExpression.CURIOUS, audioGroup: 'ungulate_light', encounterWeight: 1.9,
  }),
  taruca: sp('taruca', 'Andean Taruca Deer', 'ungulate', 'deer', ['plain', 'far_herd'], [MOUNTAIN, ROCKY, GRASS, RIVER], 0.68, 44, 4.1, 48, '#7A6856', '#453A2E', '#9C8873', '#DDD4C2', '#26201B', {
    hornStyle: 'antler', groupMin: 2, groupMax: 3, reaction: FacialExpression.CURIOUS, audioGroup: 'ungulate_light', encounterWeight: 1.65,
  }),
  andean_condor: sp('andean_condor', 'Andean Condor', 'bird', 'raptor', ['sky', 'canopy', 'plain'], [MOUNTAIN, ROCKY, GRASS], 0.42, 28, 2.8, 76, '#1E1D21', '#0D0C0E', '#F4F2EC', '#242228', '#D97B72', {
    allowRest: false, allowGraze: false, reaction: FacialExpression.CONFIDENT, audioGroup: 'bird_raptor', encounterWeight: 1.75,
  }),
  puma: sp('puma', 'Mountain Puma', 'predator', 'big_cat', ['plain', 'canopy'], [MOUNTAIN, ROCKY, FOREST, GRASS], 0.56, 28, 4.0, 62, '#BA8E5A', '#5E4427', '#D6B080', '#EDE3D1', '#221912', {
    allowGraze: false, reaction: FacialExpression.ALERT, reactionPauseChance: 0.5, audioGroup: 'big_cat', encounterWeight: 1.25,
  }),
  spectacled_bear: sp('spectacled_bear', 'Andean Bear', 'predator', 'bear', ['plain'], [MOUNTAIN, FOREST, ROCKY], 0.76, 36, 3.6, 34, '#24201E', '#12100F', '#D9B98C', '#2E2926', '#181412', {
    allowGraze: true, reaction: FacialExpression.ALERT, reactionPauseChance: 0.5, audioGroup: 'ungulate_heavy', encounterWeight: 1.0,
  }),
  jaguar: sp('jaguar', 'Amazonian Jaguar', 'predator', 'big_cat', ['plain', 'canopy', 'riverbank'], [FOREST, RIVER], 0.60, 29, 4.0, 58, '#C99242', '#241A11', '#E2B46A', '#EFE4CF', '#1C140D', {
    pattern: 'spots_rosette', allowGraze: false, reaction: FacialExpression.ALERT, audioGroup: 'big_cat', encounterWeight: 1.35,
  }),
  macaw: sp('macaw', 'Scarlet Macaw', 'bird', 'tropical_bird', ['canopy', 'sky'], [FOREST, RIVER], 0.24, 21, 2.2, 62, '#C83428', '#22589E', '#E5B232', '#1C4B86', '#F2E7CF', {
    groupMin: 2, groupMax: 3, allowRest: false, allowGraze: false, audioGroup: 'bird_tropical', encounterWeight: 1.45,
  }),
  caiman: sp('caiman', 'Spectacled Caiman', 'reptile_amphibian', 'crocodilian', ['riverbank', 'water'], [RIVER, FOREST], 0.30, 19, 2.8, 22, '#4A5238', '#25291C', '#6B7452', '#B2AA82', '#202216', {
    needsWater: true, allowGraze: false, reaction: FacialExpression.ALERT, audioGroup: 'reptile', encounterWeight: 1.35,
  }),
  woolly_rhino: sp('woolly_rhino', 'Woolly Rhinoceros', 'ungulate', 'rhino', ['plain', 'far_herd'], [SNOW, GRASS, MOUNTAIN], 1.14, 46, 4.8, 34, '#5E4738', '#33251D', '#806450', '#4A382B', '#E8DFCC', {
    hornStyle: 'rhino_double', reaction: FacialExpression.ALERT, reactionPauseChance: 0.45, audioGroup: 'ungulate_heavy', encounterWeight: 1.5,
  }),
  reindeer: sp('reindeer', 'Steppe Reindeer', 'ungulate', 'deer', ['plain', 'far_herd'], [SNOW, MOUNTAIN, GRASS, FOREST], 0.82, 46, 4.4, 52, '#786859', '#453B32', '#D8CFC2', '#EFEAE0', '#2E2822', {
    hornStyle: 'antler', groupMin: 2, groupMax: 4, reaction: FacialExpression.CURIOUS, audioGroup: 'ungulate_light', encounterWeight: 1.65,
  }),
  wild_horse: sp('wild_horse', 'Eurasian Wild Horse', 'ungulate', 'zebra', ['plain', 'far_herd'], [GRASS, SNOW, MOUNTAIN, DESERT], 0.86, 40, 4.5, 56, '#A68352', '#2C221A', '#C9A874', '#E5D8BF', '#221A14', {
    pattern: 'solid', groupMin: 2, groupMax: 4, reaction: FacialExpression.CURIOUS, audioGroup: 'zebra', encounterWeight: 1.6,
  }),
  cave_bear: sp('cave_bear', 'Eurasian Cave Bear', 'predator', 'bear', ['plain'], [CAVE, MOUNTAIN, SNOW, FOREST], 1.02, 42, 4.0, 32, '#4F3C2F', '#291E17', '#6E5646', '#3B2C22', '#201812', {
    allowGraze: true, reaction: FacialExpression.FEAR, reactionPauseChance: 0.6, audioGroup: 'ungulate_heavy', encounterWeight: 1.25,
  }),
  saber_toothed_cat: sp('saber_toothed_cat', 'Saber-Toothed Cat', 'predator', 'big_cat', ['plain'], [GRASS, SNOW, MOUNTAIN, ROCKY], 0.70, 32, 4.1, 58, '#BA8E50', '#4D361C', '#D6AD70', '#E8D8BC', '#F5EFE4', {
    allowGraze: false, reaction: FacialExpression.FEAR, reactionPauseChance: 0.6, audioGroup: 'big_cat', encounterWeight: 1.2,
  }),
  red_fox: sp('red_fox', 'Red Fox', 'predator', 'canid', ['plain', 'trail'], [FOREST, MOUNTAIN, GRASS, SNOW, ROCKY, RIVER, DESERT], 0.28, 22, 3.2, 60, '#B85C2E', '#2A1D16', '#E8DFD2', '#F2EDE4', '#1E1814', {
    allowGraze: false, reaction: FacialExpression.CURIOUS, audioGroup: 'canid', encounterWeight: 1.3,
  }),
  camel: sp('camel', 'Dromedary Camel', 'ungulate', 'camelid', ['plain', 'far_herd'], [DESERT, GRASS, ROCKY, RIVER], 1.18, 54, 4.6, 40, '#C49A62', '#6E522E', '#DFBA84', '#E8D7BA', '#4A361D', {
    groupMin: 1, groupMax: 3, reaction: FacialExpression.CURIOUS, audioGroup: 'ungulate_heavy', encounterWeight: 1.45,
  }),
  ibex: sp('ibex', 'Nubian Ibex', 'ungulate', 'antelope', ['plain', 'far_herd'], [MOUNTAIN, ROCKY, DESERT, CAVE, SNOW], 0.66, 42, 4.1, 50, '#8A7660', '#4A3E31', '#B09A82', '#DFD5C5', '#2B241D', {
    hornStyle: 'short_curved', groupMin: 2, groupMax: 3, reaction: FacialExpression.CURIOUS, audioGroup: 'ungulate_light', encounterWeight: 1.6,
  }),
  asian_elephant: sp('asian_elephant', 'Asian Elephant', 'megafauna', 'elephant', ['plain', 'far_herd', 'riverbank'], [FOREST, RIVER, GRASS], 1.72, 60, 5.1, 27, '#5D5651', '#3E3936', '#7E756E', '#48423E', '#EFE4CD', {
    isMegafauna: true, hornStyle: 'tusks_up', allowRest: false, reaction: FacialExpression.CURIOUS, audioGroup: 'megafauna', encounterWeight: 1.55,
  }),
  tiger: sp('tiger', 'Asian Tiger', 'predator', 'big_cat', ['plain', 'riverbank'], [FOREST, RIVER, GRASS, MOUNTAIN], 0.68, 31, 4.1, 60, '#C96E2E', '#1E1815', '#E8914A', '#EFE8DC', '#1A1412', {
    pattern: 'banded', allowGraze: false, reaction: FacialExpression.FEAR, reactionPauseChance: 0.6, audioGroup: 'big_cat', encounterWeight: 1.3,
  }),
  macaque: sp('macaque', 'Mountain / Forest Macaque', 'primate', 'monkey', ['plain', 'canopy', 'trail'], [FOREST, MOUNTAIN, RIVER, ROCKY], 0.34, 24, 3.0, 44, '#7D684E', '#423627', '#A48C6E', '#D4C6B0', '#C47C6E', {
    groupMin: 2, groupMax: 3, audioGroup: 'primate_monkey', encounterWeight: 1.35,
  }),

  // === AFRICAN ELEPHANTS & PREHISTORIC RELATIVES ===
  elephant: sp('elephant', 'African Elephant', 'megafauna', 'elephant', ['plain', 'far_herd', 'riverbank'], [SAVANNA, GRASS], 1.88, 60, 5.2, 28, '#625B56', '#433F3D', '#877D74', '#4B4541', '#EFE4CD', {
    isMegafauna: true, hornStyle: 'tusks_up', groupMin: 1, groupMax: 2, allowRest: false, reaction: FacialExpression.CURIOUS, reactionPauseChance: 0.4, audioGroup: 'megafauna', encounterWeight: 1.8,
  }),
  forest_elephant: sp('forest_elephant', 'African Forest Elephant', 'megafauna', 'elephant', ['plain', 'riverbank'], [FOREST, RIVER], 1.54, 60, 5.0, 26, '#504943', '#36302C', '#71665E', '#3E3834', '#E6D8BA', {
    isMegafauna: true, hornStyle: 'tusks_straight', groupMin: 1, groupMax: 2, allowRest: false, reaction: FacialExpression.CURIOUS, reactionPauseChance: 0.42, audioGroup: 'megafauna', encounterWeight: 1.6,
  }),
  deinotherium: sp('deinotherium', 'Deinotherium', 'megafauna', 'deinotherium', ['plain', 'far_herd', 'riverbank'], [SAVANNA, RIVER, FOREST], 2.02, 66, 5.4, 27, '#584E46', '#38312B', '#7C6E63', '#423A33', '#EADBC0', {
    isMegafauna: true, hornStyle: 'tusks_down', allowRest: false, reaction: FacialExpression.ALERT, reactionPauseChance: 0.48, audioGroup: 'megafauna', encounterWeight: 1.15,
  }),
  paleoloxodon: sp('paleoloxodon', 'Straight-Tusked Ancestral Elephant', 'megafauna', 'elephant', ['plain', 'far_herd'], [SAVANNA, GRASS], 1.98, 62, 5.3, 28, '#5E5349', '#3D352E', '#837568', '#463D36', '#F2E7CF', {
    isMegafauna: true, hornStyle: 'tusks_straight', allowRest: false, reaction: FacialExpression.CURIOUS, reactionPauseChance: 0.4, audioGroup: 'megafauna', encounterWeight: 1.1,
  }),

  // === SAVANNAH & FOREST LARGE HERBIVORES ===
  giraffe: sp('giraffe', 'Giraffe', 'ungulate', 'giraffe', ['plain', 'far_herd'], [SAVANNA, GRASS], 2.65, 84, 5.4, 34, '#D8A252', '#6C3D1C', '#EFC67E', '#EFE4CB', '#4C2B14', {
    pattern: 'giraffe_reticulated', groupMin: 1, groupMax: 2, allowRest: false, reaction: FacialExpression.CURIOUS, reactionPauseChance: 0.42, audioGroup: 'ungulate_light', encounterWeight: 1.65,
  }),
  zebra: sp('zebra', 'Plains Zebra', 'ungulate', 'zebra', ['plain', 'far_herd'], [SAVANNA, GRASS], 0.84, 38, 4.4, 52, '#EAE4D8', '#1D1B1A', '#F6F2EA', '#EFECE5', '#191716', {
    pattern: 'zebra_stripes', groupMin: 2, groupMax: 4, reaction: FacialExpression.CURIOUS, reactionPauseChance: 0.25, audioGroup: 'zebra', encounterWeight: 1.6,
  }),
  african_buffalo: sp('african_buffalo', 'African Buffalo', 'ungulate', 'bovine', ['plain', 'far_herd', 'riverbank'], [SAVANNA, RIVER], 1.06, 44, 4.5, 36, '#342D2A', '#1B1716', '#4E4440', '#241F1D', '#2A2522', {
    hornStyle: 'bovine_boss', groupMin: 2, groupMax: 3, reaction: FacialExpression.ALERT, reactionPauseChance: 0.35, audioGroup: 'ungulate_heavy', encounterWeight: 1.3,
  }),
  forest_buffalo: sp('forest_buffalo', 'Forest Buffalo', 'ungulate', 'bovine', ['plain', 'riverbank'], [FOREST, RIVER], 0.88, 42, 4.3, 36, '#7C3E26', '#3A1D12', '#9C5537', '#582B19', '#251E1A', {
    hornStyle: 'bovine_boss', groupMin: 1, groupMax: 2, reaction: FacialExpression.ALERT, audioGroup: 'ungulate_heavy', encounterWeight: 1.3,
  }),
  rhinoceros: sp('rhinoceros', 'African Rhinoceros', 'ungulate', 'rhino', ['plain', 'far_herd'], [SAVANNA, GRASS], 1.08, 44, 4.8, 34, '#6A6560', '#45413E', '#8E8882', '#524E4A', '#D5CBB8', {
    hornStyle: 'rhino_double', reaction: FacialExpression.ALERT, reactionPauseChance: 0.4, audioGroup: 'ungulate_heavy', encounterWeight: 1.35,
  }),
  hippopotamus: sp('hippopotamus', 'Hippopotamus', 'ungulate', 'hippo', ['riverbank', 'water', 'plain'], [RIVER, SAVANNA], 0.92, 40, 4.2, 26, '#6B565C', '#46373C', '#8C747B', '#B08488', '#D9CFC3', {
    needsWater: true, allowRest: true, reaction: FacialExpression.ALERT, reactionPauseChance: 0.35, audioGroup: 'hippo', encounterWeight: 1.5,
  }),
  warthog: sp('warthog', 'Warthog', 'ungulate', 'suid', ['plain', 'trail'], [SAVANNA, GRASS], 0.48, 26, 3.6, 48, '#665446', '#3A2E25', '#887260', '#4D3E33', '#E4DAC2', {
    groupMin: 1, groupMax: 2, reaction: FacialExpression.CURIOUS, audioGroup: 'suid', encounterWeight: 1.25,
  }),
  wild_boar: sp('wild_boar', 'Eurasian Wild Boar', 'ungulate', 'suid', ['plain', 'trail'], [SAVANNA, FOREST, RIVER, GRASS, MOUNTAIN, ROCKY], 0.50, 26, 3.6, 46, '#4B392E', '#2A1F18', '#6B5242', '#3B2C23', '#DFD3BA', {
    audioGroup: 'suid', encounterWeight: 0.95,
  }),
  red_river_hog: sp('red_river_hog', 'Red River Hog', 'ungulate', 'suid', ['plain', 'riverbank', 'trail'], [FOREST, RIVER], 0.46, 25, 3.5, 48, '#A94B26', '#2B1D17', '#CB6538', '#4A2B1D', '#F2EDE2', {
    groupMin: 1, groupMax: 2, audioGroup: 'suid', encounterWeight: 1.3,
  }),
  giant_forest_hog: sp('giant_forest_hog', 'Giant Forest Hog', 'ungulate', 'suid', ['plain'], [FOREST, RIVER], 0.58, 28, 3.8, 42, '#2B2421', '#171311', '#473D38', '#221C19', '#DDD2BC', {
    audioGroup: 'suid', encounterWeight: 1.1,
  }),
  okapi: sp('okapi', 'Okapi', 'ungulate', 'okapi', ['plain'], [FOREST, RIVER], 0.94, 44, 4.4, 40, '#592B22', '#2E1611', '#7A3D31', '#3E1E18', '#EFE9DC', {
    pattern: 'okapi_legs', reaction: FacialExpression.CURIOUS, reactionPauseChance: 0.4, audioGroup: 'ungulate_light', encounterWeight: 1.35,
  }),
  antelope: sp('antelope', 'Savannah Antelope', 'ungulate', 'antelope', ['plain', 'far_herd'], [SAVANNA, GRASS, DESERT], 0.72, 44, 4.4, 58, '#B67B42', '#52351C', '#D79D5A', '#ECE0CA', '#2C241E', {
    hornStyle: 'lyre', pattern: 'flank_stripe', groupMin: 2, groupMax: 4, audioGroup: 'ungulate_light', encounterWeight: 1.2,
  }),
  sheep: sp('sheep', 'Awassi Sheep', 'ungulate', 'antelope', ['plain', 'far_herd', 'trail'], [GRASS, SAVANNA, MOUNTAIN, ROCKY, RIVER], 0.48, 32, 3.6, 34, '#EFE8D8', '#6B4A34', '#FAF6EC', '#DDD3BE', '#2D2118', {
    hornStyle: 'short_curved', pattern: 'solid', groupMin: 2, groupMax: 4, reaction: FacialExpression.CURIOUS, audioGroup: 'ungulate_light', encounterWeight: 2.0,
  }),
  goat: sp('goat', 'Syrian Mountain Goat', 'ungulate', 'antelope', ['plain', 'far_herd', 'trail'], [ROCKY, MOUNTAIN, GRASS, SAVANNA, DESERT], 0.50, 34, 3.8, 42, '#3A2E28', '#1F1814', '#6E5644', '#8A7460', '#241C17', {
    hornStyle: 'short_curved', pattern: 'solid', groupMin: 2, groupMax: 3, reaction: FacialExpression.CURIOUS, audioGroup: 'ungulate_light', encounterWeight: 1.8,
  }),
  donkey: sp('donkey', 'Levantine Donkey', 'ungulate', 'zebra', ['plain', 'far_herd', 'trail'], [GRASS, SAVANNA, ROCKY, DESERT, RIVER], 0.68, 36, 4.0, 44, '#8F867B', '#4A443E', '#B8AFA2', '#DED6C9', '#2A2420', {
    pattern: 'solid', groupMin: 1, groupMax: 2, reaction: FacialExpression.CURIOUS, audioGroup: 'zebra', encounterWeight: 1.55,
  }),
  wildebeest: sp('wildebeest', 'Blue Wildebeest', 'ungulate', 'bovine', ['plain', 'far_herd'], [SAVANNA, GRASS], 0.88, 42, 4.4, 46, '#5B595D', '#2D2B2F', '#7C7A80', '#413E44', '#232024', {
    hornStyle: 'wildebeest_curved', groupMin: 2, groupMax: 4, audioGroup: 'ungulate_heavy', encounterWeight: 1.45,
  }),
  eland: sp('eland', 'Giant Eland', 'ungulate', 'antelope', ['plain', 'far_herd'], [SAVANNA, GRASS], 1.04, 48, 4.6, 44, '#B5895A', '#6E4E2E', '#D1A878', '#E4D6BE', '#332A22', {
    hornStyle: 'spiral', groupMin: 1, groupMax: 3, audioGroup: 'ungulate_heavy', encounterWeight: 1.2,
  }),
  kudu: sp('kudu', 'Greater Kudu', 'ungulate', 'antelope', ['plain'], [SAVANNA, FOREST_EDGE[0], RIVER], 0.94, 48, 4.4, 48, '#8E7358', '#52402F', '#B29678', '#DDD1BE', '#2C231C', {
    hornStyle: 'spiral', pattern: 'bongo_stripes', groupMin: 1, groupMax: 2, audioGroup: 'ungulate_light', encounterWeight: 1.3,
  }),
  impala: sp('impala', 'Impala', 'ungulate', 'antelope', ['plain', 'far_herd'], [SAVANNA], 0.68, 42, 4.5, 62, '#B97136', '#613819', '#D79153', '#EFE5D4', '#241D18', {
    hornStyle: 'lyre', groupMin: 2, groupMax: 4, audioGroup: 'ungulate_light', encounterWeight: 1.35,
  }),
  gazelle: sp('gazelle', 'Mountain / Dorcas Gazelle', 'ungulate', 'antelope', ['plain', 'far_herd'], [SAVANNA, GRASS, ROCKY, DESERT, MOUNTAIN], 0.58, 40, 4.3, 64, '#C6894A', '#221C18', '#DFAA6D', '#F3EDE0', '#241E1A', {
    hornStyle: 'lyre', pattern: 'flank_stripe', groupMin: 2, groupMax: 4, audioGroup: 'ungulate_light', encounterWeight: 1.5,
  }),
  springbok: sp('springbok', 'Springbok', 'ungulate', 'antelope', ['plain', 'far_herd'], [SAVANNA, DESERT, GRASS], 0.62, 40, 4.4, 65, '#BF844A', '#56311A', '#DBA56D', '#F5F0E6', '#261F1B', {
    hornStyle: 'lyre', pattern: 'flank_stripe', groupMin: 2, groupMax: 3, audioGroup: 'ungulate_light', encounterWeight: 1.2,
  }),
  waterbuck: sp('waterbuck', 'Waterbuck', 'ungulate', 'antelope', ['plain', 'riverbank'], [SAVANNA, RIVER], 0.88, 46, 4.4, 46, '#6E5B4D', '#3F3228', '#8F7B6B', '#EBE3D4', '#26201B', {
    hornStyle: 'short_curved', needsWater: true, groupMin: 1, groupMax: 2, audioGroup: 'ungulate_light', encounterWeight: 1.25,
  }),
  hartebeest: sp('hartebeest', 'Hartebeest', 'ungulate', 'antelope', ['plain', 'far_herd'], [SAVANNA, GRASS], 0.86, 45, 4.4, 52, '#AD6E3B', '#683F1E', '#CA8D56', '#DFCFAF', '#29211B', {
    hornStyle: 'short_curved', groupMin: 2, groupMax: 3, audioGroup: 'ungulate_light', encounterWeight: 1.15,
  }),
  oryx: sp('oryx', 'Gemsbok Oryx', 'ungulate', 'antelope', ['plain', 'far_herd'], [SAVANNA, DESERT], 0.86, 48, 4.4, 50, '#BCA68E', '#241F1C', '#D9C8B2', '#F2EDE4', '#1F1B18', {
    hornStyle: 'long_straight', pattern: 'flank_stripe', groupMin: 1, groupMax: 3, audioGroup: 'ungulate_light', encounterWeight: 1.25,
  }),
  bongo: sp('bongo', 'Forest Bongo', 'ungulate', 'antelope', ['plain'], [FOREST, RIVER], 0.84, 45, 4.3, 44, '#9E4625', '#4E2011', '#C2613A', '#EBE2D0', '#2E2219', {
    hornStyle: 'spiral', pattern: 'bongo_stripes', groupMin: 1, groupMax: 2, audioGroup: 'ungulate_light', encounterWeight: 1.35,
  }),
  duiker: sp('duiker', 'Forest Duiker', 'ungulate', 'antelope', ['plain', 'trail'], [FOREST, RIVER], 0.44, 34, 3.8, 52, '#7B4E34', '#462A1B', '#9D6949', '#D6C6B0', '#261D17', {
    audioGroup: 'ungulate_light', encounterWeight: 1.2,
  }),
  bushbuck: sp('bushbuck', 'Bushbuck', 'ungulate', 'antelope', ['plain', 'riverbank'], [FOREST, RIVER, SAVANNA], 0.64, 41, 4.2, 50, '#8A4E2A', '#4B2814', '#AE6A3F', '#E7DBC6', '#282019', {
    hornStyle: 'spiral', pattern: 'bongo_stripes', audioGroup: 'ungulate_light', encounterWeight: 1.25,
  }),

  // === PREDATORS (SAVANNAH & FOREST) ===
  lion: sp('lion', 'African Lion', 'predator', 'big_cat', ['plain'], [SAVANNA, GRASS], 0.70, 32, 4.1, 56, '#C49652', '#523418', '#DFB674', '#E8D5B0', '#382210', {
    allowGraze: false, reaction: FacialExpression.FEAR, reactionPauseChance: 0.6, audioGroup: 'big_cat', encounterWeight: 1.2,
  }),
  leopard: sp('leopard', 'Anatolian / African Leopard', 'predator', 'big_cat', ['plain', 'canopy'], [SAVANNA, FOREST, RIVER, ROCKY, MOUNTAIN], 0.56, 28, 4.0, 62, '#CFA054', '#291E15', '#E6BC74', '#EFE4CE', '#1F1710', {
    pattern: 'spots_rosette', allowGraze: false, reaction: FacialExpression.ALERT, reactionPauseChance: 0.55, audioGroup: 'big_cat', encounterWeight: 0.55,
  }),
  cheetah: sp('cheetah', 'Cheetah', 'predator', 'big_cat', ['plain'], [SAVANNA, GRASS], 0.58, 28, 4.3, 84, '#D6AA5E', '#231B14', '#EBC47C', '#EFE6D2', '#1C1611', {
    pattern: 'spots_cheetah', allowGraze: false, reaction: FacialExpression.ALERT, reactionPauseChance: 0.4, audioGroup: 'big_cat', encounterWeight: 1.15,
  }),
  wild_dog: sp('wild_dog', 'African Wild Dog', 'predator', 'canid', ['plain'], [SAVANNA, GRASS], 0.50, 26, 3.8, 70, '#9E6E3B', '#231D18', '#D8C49E', '#3A2E23', '#EAE2D0', {
    pattern: 'painted_dog', groupMin: 2, groupMax: 3, allowRest: false, allowGraze: false, reaction: FacialExpression.ALERT, reactionPauseChance: 0.45, audioGroup: 'canid', encounterWeight: 1.15,
  }),
  spotted_hyena: sp('spotted_hyena', 'Spotted Hyena', 'predator', 'hyena', ['plain'], [SAVANNA, GRASS], 0.56, 29, 3.8, 56, '#A68860', '#32261C', '#C4A579', '#8A7050', '#241B14', {
    pattern: 'spots_hyena', groupMin: 1, groupMax: 2, allowGraze: false, reaction: FacialExpression.ALERT, reactionPauseChance: 0.45, audioGroup: 'hyena', encounterWeight: 1.3,
  }),
  striped_hyena: sp('striped_hyena', 'Striped Hyena', 'predator', 'hyena', ['plain'], [SAVANNA, DESERT, ROCKY, GRASS, MOUNTAIN], 0.52, 28, 3.7, 54, '#9B9284', '#2B2622', '#BCB3A4', '#7C7468', '#221E1A', {
    pattern: 'striped_hyena', allowGraze: false, reaction: FacialExpression.ALERT, audioGroup: 'hyena', encounterWeight: 0.75,
  }),
  jackal: sp('jackal', 'Golden / Black-Backed Jackal', 'predator', 'canid', ['plain', 'trail'], [SAVANNA, DESERT, GRASS, FOREST, RIVER, ROCKY, MOUNTAIN], 0.36, 24, 3.4, 62, '#B67740', '#241F1C', '#D4985E', '#E3D5BC', '#1F1B18', {
    pattern: 'saddle_jackal', allowGraze: false, reaction: FacialExpression.CURIOUS, audioGroup: 'canid', encounterWeight: 1.15,
  }),
  hunting_cat: sp('hunting_cat', 'Wildcat', 'predator', 'small_cat', ['plain', 'trail'], [SAVANNA, GRASS, DESERT, ROCKY, FOREST], 0.28, 22, 3.1, 56, '#A68C6E', '#4F4031', '#C4AA8B', '#E3D7C3', '#2B221A', {
    pattern: 'banded', allowGraze: false, audioGroup: 'big_cat', encounterWeight: 0.9,
  }),
  serval: sp('serval', 'Serval', 'predator', 'small_cat', ['plain', 'riverbank'], [SAVANNA, RIVER, FOREST], 0.38, 25, 3.4, 60, '#C89E5A', '#261D15', '#E0B977', '#EDE3CE', '#1F1811', {
    pattern: 'spots_cheetah', allowGraze: false, audioGroup: 'big_cat', encounterWeight: 1.15,
  }),
  caracal: sp('caracal', 'Caracal', 'predator', 'small_cat', ['plain'], [SAVANNA, ROCKY, DESERT, MOUNTAIN, GRASS], 0.35, 24, 3.3, 62, '#B36A44', '#5A311D', '#CF8760', '#EAE0CE', '#1D1714', {
    allowGraze: false, audioGroup: 'big_cat', encounterWeight: 0.85,
  }),
  golden_cat: sp('golden_cat', 'African Golden Cat', 'predator', 'small_cat', ['plain', 'canopy'], [FOREST, RIVER], 0.36, 24, 3.3, 56, '#A85734', '#4F2515', '#C7754E', '#E6DAD0', '#261A14', {
    allowGraze: false, reaction: FacialExpression.ALERT, audioGroup: 'big_cat', encounterWeight: 1.1,
  }),
  honey_badger: sp('honey_badger', 'Honey Badger', 'predator', 'small_carnivore', ['trail', 'plain'], [SAVANNA, FOREST, ROCKY, DESERT, GRASS], 0.25, 20, 2.8, 40, '#242222', '#131212', '#E8E4DC', '#1E1C1C', '#D8D4CC', {
    pattern: 'badger_mantle', allowGraze: false, reaction: FacialExpression.ALERT, audioGroup: 'small_mammal', encounterWeight: 0.7,
  }),
  civet: sp('civet', 'African Civet', 'predator', 'small_carnivore', ['trail', 'plain'], [FOREST, RIVER, SAVANNA], 0.28, 21, 3.0, 44, '#8A8175', '#211E1B', '#CFC7BA', '#4E473F', '#1B1815', {
    pattern: 'spots_hyena', nocturnalOrDusk: true, allowGraze: false, audioGroup: 'small_mammal', encounterWeight: 1.1,
  }),
  genet: sp('genet', 'Forest Genet', 'predator', 'small_carnivore', ['canopy', 'trail'], [FOREST, RIVER, SAVANNA], 0.23, 20, 3.0, 48, '#B8AB94', '#28221D', '#D5C9B4', '#E5DDD0', '#1E1A16', {
    pattern: 'banded', nocturnalOrDusk: true, allowGraze: false, audioGroup: 'small_mammal', encounterWeight: 1.05,
  }),

  // === PRIMATES (SAVANNAH & FOREST) ===
  baboon: sp('baboon', 'Olive Baboon', 'primate', 'monkey', ['plain', 'trail', 'canopy'], [SAVANNA, ROCKY, RIVER], 0.44, 28, 3.2, 42, '#736548', '#3F3626', '#948361', '#A69674', '#262019', {
    groupMin: 2, groupMax: 3, reaction: FacialExpression.CURIOUS, audioGroup: 'primate_monkey', encounterWeight: 1.4,
  }),
  forest_baboon: sp('forest_baboon', 'Forest Baboon', 'primate', 'monkey', ['plain', 'canopy'], [FOREST, RIVER], 0.46, 28, 3.2, 40, '#62563E', '#352E20', '#837354', '#948466', '#211B15', {
    groupMin: 1, groupMax: 2, audioGroup: 'primate_monkey', encounterWeight: 1.15,
  }),
  vervet_monkey: sp('vervet_monkey', 'Vervet Monkey', 'primate', 'monkey', ['canopy', 'trail'], [SAVANNA, RIVER], 0.30, 24, 3.0, 48, '#8C846E', '#22201D', '#B0A78E', '#E3DEC8', '#1C1B19', {
    groupMin: 2, groupMax: 3, audioGroup: 'primate_monkey', encounterWeight: 1.35,
  }),
  colobus_monkey: sp('colobus_monkey', 'Colobus Monkey', 'primate', 'monkey', ['canopy'], [FOREST, RIVER, SAVANNA], 0.34, 26, 3.1, 46, '#1E1C1C', '#111010', '#F4F2EE', '#262424', '#FFFFFF', {
    groupMin: 2, groupMax: 3, audioGroup: 'primate_monkey', encounterWeight: 1.4,
  }),
  chimpanzee: sp('chimpanzee', 'Chimpanzee', 'primate', 'ape', ['plain', 'canopy'], [FOREST, RIVER], 0.62, 34, 3.4, 36, '#262220', '#141211', '#423A36', '#B38E72', '#8B6A52', {
    groupMin: 1, groupMax: 2, reaction: FacialExpression.CURIOUS, reactionPauseChance: 0.45, audioGroup: 'primate_ape', encounterWeight: 1.45,
  }),
  gorilla: sp('gorilla', 'Western Gorilla', 'primate', 'ape', ['plain'], [FOREST, MOUNTAIN], 0.88, 42, 3.8, 30, '#222021', '#121011', '#B2B6BE', '#2C282A', '#3B3638', {
    reaction: FacialExpression.ALERT, reactionPauseChance: 0.55, audioGroup: 'primate_ape', encounterWeight: 1.3,
  }),
  mandrill: sp('mandrill', 'Mandrill', 'primate', 'monkey', ['plain', 'trail'], [FOREST], 0.46, 29, 3.2, 40, '#5A553E', '#2C291E', '#7C7456', '#9E9374', '#D94B3D', {
    groupMin: 1, groupMax: 2, audioGroup: 'primate_monkey', encounterWeight: 1.2,
  }),
  drill: sp('drill', 'Drill', 'primate', 'monkey', ['plain'], [FOREST, RIVER], 0.44, 28, 3.2, 40, '#4E4739', '#221F1A', '#6E6552', '#887E69', '#D06B68', {
    audioGroup: 'primate_monkey', encounterWeight: 1.05,
  }),
  guenon: sp('guenon', 'Forest Guenon', 'primate', 'monkey', ['canopy'], [FOREST, RIVER], 0.28, 24, 3.0, 50, '#5C6545', '#2A2F20', '#879164', '#D9D3C2', '#E5B24C', {
    groupMin: 2, groupMax: 3, audioGroup: 'primate_monkey', encounterWeight: 1.25,
  }),
  mangabey: sp('mangabey', 'Mangabey', 'primate', 'monkey', ['canopy', 'plain'], [FOREST, RIVER], 0.34, 25, 3.1, 48, '#534942', '#2B2521', '#786A60', '#C4B9AD', '#D8CEC2', {
    groupMin: 1, groupMax: 2, audioGroup: 'primate_monkey', encounterWeight: 1.15,
  }),

  // === SMALLER MAMMALS ===
  meerkat: sp('meerkat', 'Meerkat', 'small_mammal', 'burrower', ['trail', 'plain'], [SAVANNA, DESERT], 0.22, 22, 2.4, 36, '#B89B74', '#4A3826', '#D4BA93', '#DFCEB2', '#261D15', {
    groupMin: 2, groupMax: 3, allowGraze: false, reaction: FacialExpression.CURIOUS, audioGroup: 'small_mammal', encounterWeight: 1.3,
  }),
  mongoose: sp('mongoose', 'Banded Mongoose', 'small_mammal', 'small_carnivore', ['trail', 'plain'], [SAVANNA, FOREST, RIVER], 0.20, 18, 2.6, 46, '#7C6952', '#3B2F22', '#9D886C', '#B8A488', '#292118', {
    pattern: 'banded', groupMin: 1, groupMax: 3, allowGraze: false, audioGroup: 'small_mammal', encounterWeight: 1.2,
  }),
  porcupine: sp('porcupine', 'Crested Porcupine', 'small_mammal', 'armored_mammal', ['trail', 'plain'], [SAVANNA, FOREST, ROCKY, GRASS, MOUNTAIN, DESERT], 0.28, 22, 2.5, 24, '#2A2522', '#171412', '#F2EDE2', '#3B3430', '#FFFFFF', {
    pattern: 'banded', nocturnalOrDusk: true, audioGroup: 'small_mammal', encounterWeight: 1.15,
  }),
  hare: sp('hare', 'Levantine / Cape Hare', 'small_mammal', 'lagomorph', ['trail', 'plain'], [SAVANNA, GRASS, SNOW, DESERT, ROCKY, MOUNTAIN], 0.20, 20, 3.4, 60, '#9E7F5E', '#57432E', '#BF9F7C', '#EAE0CE', '#221B15', {
    audioGroup: 'small_mammal', encounterWeight: 1.3,
  }),
  rabbit: sp('rabbit', 'Wild Rabbit', 'small_mammal', 'lagomorph', ['trail'], [GRASS, FOREST, SAVANNA], 0.17, 18, 3.0, 52, '#8F7558', '#4F3E2D', '#B29676', '#EDE4D6', '#211A14', {
    audioGroup: 'small_mammal', encounterWeight: 1.05,
  }),
  ground_squirrel: sp('ground_squirrel', 'African Ground Squirrel', 'small_mammal', 'rodent', ['trail', 'plain'], [SAVANNA, DESERT, ROCKY], 0.16, 18, 2.6, 48, '#B68952', '#644827', '#D5AA71', '#ECE0CA', '#F2EAD9', {
    pattern: 'flank_stripe', audioGroup: 'small_mammal', encounterWeight: 1.2,
  }),
  squirrel: sp('squirrel', 'Tree Squirrel', 'small_mammal', 'rodent', ['canopy', 'trail'], [FOREST, RIVER], 0.16, 18, 2.6, 52, '#8F582C', '#4D2C14', '#B57642', '#E3D3B8', '#261A12', {
    audioGroup: 'small_mammal', encounterWeight: 1.2,
  }),
  tree_hyrax: sp('tree_hyrax', 'Tree Hyrax', 'small_mammal', 'rodent', ['canopy'], [FOREST, RIVER], 0.18, 18, 2.2, 28, '#5C5042', '#332B23', '#7E6F5E', '#A89B89', '#221C16', {
    nocturnalOrDusk: true, audioGroup: 'small_mammal', encounterWeight: 1.0,
  }),
  rock_hyrax: sp('rock_hyrax', 'Syrian Rock Hyrax', 'small_mammal', 'rodent', ['trail', 'plain'], [ROCKY, MOUNTAIN, DESERT, CAVE], 0.18, 18, 2.2, 30, '#7D6D58', '#463C30', '#A49279', '#C4B59E', '#261F18', {
    groupMin: 2, groupMax: 3, reaction: FacialExpression.CURIOUS, audioGroup: 'small_mammal', encounterWeight: 1.45,
  }),
  rat: sp('rat', 'Field Rat', 'small_mammal', 'rodent', ['trail'], [SAVANNA, FOREST, CAVE], 0.14, 16, 2.4, 42, '#6E6358', '#3B342D', '#8F8275', '#C2B7AA', '#B68E84', {
    audioGroup: 'small_mammal', encounterWeight: 0.75,
  }),
  mouse: sp('mouse', 'Grass Mouse', 'small_mammal', 'rodent', ['trail'], [SAVANNA, FOREST, GRASS], 0.11, 14, 2.2, 46, '#8B7359', '#4A3C2E', '#AB9276', '#DDD1C0', '#C49A8E', {
    audioGroup: 'small_mammal', encounterWeight: 0.8,
  }),
  bat: sp('bat', 'Egyptian Fruit Bat', 'small_mammal', 'bat', ['sky', 'canopy'], [FOREST, SAVANNA, CAVE, RIVER], 0.16, 18, 3.0, 62, '#3D322B', '#1F1916', '#5E4E44', '#4B3E36', '#2B221D', {
    nocturnalOrDusk: true, groupMin: 2, groupMax: 4, allowRest: false, allowGraze: false, audioGroup: 'small_mammal', encounterWeight: 1.1,
  }),
  pangolin: sp('pangolin', 'Ground Pangolin', 'small_mammal', 'armored_mammal', ['trail', 'plain'], [SAVANNA, FOREST], 0.24, 20, 2.4, 22, '#7D6346', '#453524', '#9E8160', '#C4B196', '#33271A', {
    allowGraze: false, reaction: FacialExpression.CURIOUS, reactionPauseChance: 0.45, audioGroup: 'small_mammal', encounterWeight: 1.2,
  }),
  aardvark: sp('aardvark', 'Aardvark', 'small_mammal', 'burrower', ['plain', 'trail'], [SAVANNA, GRASS, FOREST], 0.38, 25, 3.0, 32, '#9A8478', '#5E4E45', '#B9A396', '#7A685E', '#D8B7AA', {
    nocturnalOrDusk: true, allowGraze: false, reaction: FacialExpression.CURIOUS, audioGroup: 'small_mammal', encounterWeight: 1.1,
  }),
  hedgehog: sp('hedgehog', 'Long-Eared Hedgehog', 'small_mammal', 'armored_mammal', ['trail'], [SAVANNA, GRASS, FOREST, ROCKY, DESERT], 0.14, 15, 2.0, 20, '#594C42', '#2E2620', '#D9D0C0', '#E5DDD0', '#241E19', {
    nocturnalOrDusk: true, allowGraze: false, audioGroup: 'small_mammal', encounterWeight: 1.0,
  }),

  // === BIRDS (CONTINUOUS ECOSYSTEM COVERAGE) ===
  ostrich: sp('ostrich', 'African Ostrich', 'bird', 'ratite', ['plain', 'far_herd'], [SAVANNA, DESERT, GRASS], 1.32, 62, 5.2, 68, '#262322', '#141212', '#EFECE6', '#D49A8E', '#E3B4A8', {
    groupMin: 1, groupMax: 2, allowRest: false, reaction: FacialExpression.CURIOUS, audioGroup: 'bird_ground', encounterWeight: 1.45,
  }),
  vulture: sp('vulture', 'Griffon / White-Backed Vulture', 'bird', 'raptor', ['sky', 'canopy', 'plain'], [SAVANNA, DESERT, ROCKY, MOUNTAIN, GRASS, SNOW], 0.36, 26, 2.6, 68, '#4F443A', '#28221D', '#E8E0D4', '#383029', '#C88D7C', {
    groupMin: 1, groupMax: 3, allowRest: false, allowGraze: false, audioGroup: 'bird_raptor', encounterWeight: 1.25,
  }),
  eagle: sp('eagle', 'Golden / Short-Toed Eagle', 'bird', 'raptor', ['sky', 'canopy'], AFRICAN_ALL.concat([MOUNTAIN, ROCKY, DESERT, SNOW]), 0.34, 26, 2.6, 72, '#4A372B', '#261C15', '#F2EDE4', '#EFEAE0', '#E8B838', {
    allowRest: false, allowGraze: false, reaction: FacialExpression.CONFIDENT, audioGroup: 'bird_raptor', encounterWeight: 1.35,
  }),
  hawk: sp('hawk', 'Long-Legged Buzzard / Hawk', 'bird', 'raptor', ['sky', 'canopy'], [SAVANNA, GRASS, FOREST, MOUNTAIN, ROCKY, DESERT], 0.28, 24, 2.5, 76, '#6B4F3B', '#38281D', '#D6C6B2', '#E5DAC8', '#E0B23A', {
    allowRest: false, allowGraze: false, audioGroup: 'bird_raptor', encounterWeight: 1.2,
  }),
  falcon: sp('falcon', 'Lanner Falcon', 'bird', 'raptor', ['sky', 'canopy'], [SAVANNA, DESERT, ROCKY, MOUNTAIN, GRASS], 0.25, 22, 2.4, 88, '#585F6B', '#2C3038', '#DDD6C8', '#EDE6D8', '#D9A738', {
    allowRest: false, allowGraze: false, audioGroup: 'bird_raptor', encounterWeight: 1.15,
  }),
  secretary_bird: sp('secretary_bird', 'Secretary Bird', 'bird', 'wader', ['plain', 'trail'], [SAVANNA, GRASS], 0.68, 44, 3.8, 42, '#D8D4CC', '#1C1B1B', '#EFECE6', '#C8C3BA', '#DF6B3B', {
    allowRest: false, allowGraze: false, reaction: FacialExpression.CURIOUS, audioGroup: 'bird_ground', encounterWeight: 1.25,
  }),
  marabou_stork: sp('marabou_stork', 'Marabou Stork', 'bird', 'wader', ['plain', 'riverbank', 'sky'], [SAVANNA, RIVER], 0.64, 44, 3.6, 38, '#41444A', '#222428', '#E6E2DA', '#D99E9A', '#D9C8B2', {
    needsWater: true, allowRest: false, allowGraze: false, audioGroup: 'bird_water', encounterWeight: 1.15,
  }),
  stork: sp('stork', 'White Stork', 'bird', 'wader', ['plain', 'riverbank', 'sky'], [RIVER, GRASS, SAVANNA, MOUNTAIN], 0.54, 42, 3.4, 44, '#F5F2EA', '#1C1B1E', '#FFFFFF', '#E8E3D8', '#D64B32', {
    groupMin: 2, groupMax: 3, allowRest: false, allowGraze: false, audioGroup: 'bird_water', encounterWeight: 1.55,
  }),
  heron: sp('heron', 'Grey Heron', 'bird', 'wader', ['riverbank', 'water', 'sky'], [RIVER, SAVANNA, FOREST, GRASS], 0.56, 42, 3.4, 34, '#6A7682', '#3B424A', '#A85C3A', '#D6CFC4', '#D99C3B', {
    needsWater: true, allowRest: false, allowGraze: false, audioGroup: 'bird_water', encounterWeight: 1.35,
  }),
  egret: sp('egret', 'Cattle Egret', 'bird', 'wader', ['plain', 'riverbank', 'sky'], [SAVANNA, RIVER, GRASS, FOREST, MOUNTAIN], 0.34, 30, 2.8, 46, '#F5F2EB', '#C9C4BA', '#FFFFFF', '#EBE7DF', '#E59F36', {
    groupMin: 2, groupMax: 4, allowRest: false, allowGraze: false, audioGroup: 'bird_water', encounterWeight: 1.4,
  }),
  flamingo: sp('flamingo', 'Lesser Flamingo', 'bird', 'wader', ['water', 'riverbank', 'sky'], [RIVER, SAVANNA], 0.54, 42, 3.2, 38, '#F29CA8', '#C44A64', '#FAD1D8', '#F6BAC4', '#261D20', {
    needsWater: true, groupMin: 2, groupMax: 4, allowRest: false, allowGraze: false, reaction: FacialExpression.HAPPY, audioGroup: 'bird_water', encounterWeight: 1.4,
  }),
  hornbill: sp('hornbill', 'African Hornbill', 'bird', 'tropical_bird', ['canopy', 'sky', 'trail'], [FOREST, SAVANNA, RIVER], 0.28, 22, 2.4, 54, '#292626', '#161414', '#EDE9E0', '#DCD7CE', '#E5A832', {
    allowRest: false, allowGraze: false, audioGroup: 'bird_tropical', encounterWeight: 1.35,
  }),
  turaco: sp('turaco', 'Great Blue Turaco', 'bird', 'tropical_bird', ['canopy', 'sky'], [FOREST, RIVER], 0.28, 22, 2.4, 52, '#2B6E4F', '#184030', '#4A9C72', '#B83D32', '#E6B838', {
    allowRest: false, allowGraze: false, audioGroup: 'bird_tropical', encounterWeight: 1.35,
  }),
  parrot: sp('parrot', 'African Grey / Lovebird Parrot', 'bird', 'tropical_bird', ['canopy', 'sky'], [FOREST, RIVER, SAVANNA], 0.20, 20, 2.2, 60, '#5B8C44', '#2E4F22', '#82B565', '#6E9A54', '#D94238', {
    groupMin: 2, groupMax: 3, allowRest: false, allowGraze: false, audioGroup: 'bird_tropical', encounterWeight: 1.3,
  }),
  guinea_fowl: sp('guinea_fowl', 'Helmeted Guinea Fowl', 'bird', 'ground_bird', ['trail', 'plain'], [SAVANNA, GRASS, FOREST], 0.25, 22, 2.6, 36, '#3A3E44', '#1E2126', '#EAE8E2', '#4D5259', '#569CD6', {
    pattern: 'speckled', groupMin: 2, groupMax: 4, allowRest: false, audioGroup: 'bird_ground', encounterWeight: 1.35,
  }),
  peacock: sp('peacock', 'Congo Peafowl', 'bird', 'ground_bird', ['trail', 'plain'], [FOREST], 0.42, 28, 3.0, 34, '#2A5978', '#16324A', '#449876', '#1F425C', '#D9A73B', {
    pattern: 'iridescent', allowRest: false, reaction: FacialExpression.CURIOUS, audioGroup: 'bird_tropical', encounterWeight: 1.1,
  }),
  weaver_bird: sp('weaver_bird', 'Masked Weaver', 'bird', 'songbird', ['canopy', 'sky', 'trail'], [SAVANNA, RIVER, GRASS], 0.14, 16, 1.8, 56, '#E5B232', '#24201C', '#F7D259', '#D6A22C', '#1F1B18', {
    groupMin: 2, groupMax: 4, allowRest: false, allowGraze: false, audioGroup: 'bird_song', encounterWeight: 1.35,
  }),
  bee_eater: sp('bee_eater', 'European / Carmine Bee-Eater', 'bird', 'songbird', ['canopy', 'sky', 'trail'], [SAVANNA, RIVER, FOREST, GRASS, ROCKY, DESERT], 0.16, 17, 2.0, 62, '#C84248', '#2C6A6E', '#E36A66', '#4CA6A2', '#261E1C', {
    groupMin: 2, groupMax: 3, allowRest: false, allowGraze: false, audioGroup: 'bird_song', encounterWeight: 1.3,
  }),
  kingfisher: sp('kingfisher', 'Pied / Smyrna Kingfisher', 'bird', 'songbird', ['riverbank', 'canopy', 'sky'], [RIVER, FOREST, SAVANNA], 0.14, 16, 1.8, 66, '#226BA6', '#133C61', '#D96F2E', '#E58842', '#D43F2A', {
    needsWater: true, allowRest: false, allowGraze: false, audioGroup: 'bird_song', encounterWeight: 1.25,
  }),
  woodpecker: sp('woodpecker', 'Syrian Woodpecker', 'bird', 'songbird', ['canopy'], [FOREST, SAVANNA, RIVER], 0.17, 17, 1.8, 48, '#5E6838', '#22241B', '#B8342A', '#DED6C2', '#1C1B18', {
    allowRest: false, allowGraze: false, audioGroup: 'bird_song', encounterWeight: 1.1,
  }),
  dove: sp('dove', 'Rock / Mourning Dove', 'bird', 'songbird', ['canopy', 'trail', 'sky'], [SAVANNA, FOREST, RIVER, GRASS, ROCKY, DESERT, MOUNTAIN], 0.16, 17, 2.0, 56, '#9E8C7D', '#584B40', '#C4B1A2', '#DFCFC2', '#2A221D', {
    groupMin: 2, groupMax: 3, allowRest: false, audioGroup: 'bird_song', encounterWeight: 1.45,
  }),
  pigeon: sp('pigeon', 'Rock Pigeon / Wood Dove', 'bird', 'songbird', ['canopy', 'sky'], [FOREST, SAVANNA, RIVER, ROCKY, GRASS, MOUNTAIN, CAVE], 0.17, 18, 2.0, 58, '#6B8842', '#3B4E24', '#98B45E', '#D8B442', '#C24632', {
    groupMin: 1, groupMax: 2, allowRest: false, audioGroup: 'bird_song', encounterWeight: 1.2,
  }),
  owl: sp('owl', 'Eurasian Eagle Owl', 'bird', 'raptor', ['canopy', 'sky'], [SAVANNA, FOREST, RIVER, SNOW, MOUNTAIN, CAVE, ROCKY, DESERT], 0.28, 24, 2.2, 54, '#735B44', '#382B1E', '#A88A6C', '#CFC0AB', '#E8A838', {
    nocturnalOrDusk: true, allowRest: false, allowGraze: false, audioGroup: 'bird_owl', encounterWeight: 1.15,
  }),
  crow: sp('crow', 'Hooded Crow', 'bird', 'songbird', ['canopy', 'sky', 'trail'], [SAVANNA, ROCKY, GRASS, MOUNTAIN, FOREST, RIVER, DESERT, SNOW], 0.22, 20, 2.3, 60, '#1C1B1D', '#0E0D0F', '#EFECE6', '#181719', '#2E2C30', {
    groupMin: 1, groupMax: 2, allowRest: false, audioGroup: 'bird_ground', encounterWeight: 1.15,
  }),
  sunbird: sp('sunbird', 'Palestine Sunbird', 'bird', 'songbird', ['canopy', 'vegetation'], [FOREST, SAVANNA, RIVER, GRASS, ROCKY], 0.12, 15, 1.6, 56, '#265E46', '#143326', '#D43B32', '#1C2220', '#409E74', {
    allowRest: false, allowGraze: false, audioGroup: 'bird_song', encounterWeight: 1.3,
  }),
  crane: sp('crane', 'Common Crane', 'bird', 'wader', ['plain', 'riverbank', 'sky'], [SAVANNA, RIVER, GRASS, MOUNTAIN], 0.56, 44, 3.5, 42, '#5D636B', '#1C1B1D', '#F2EDE4', '#4B5056', '#E5B83B', {
    groupMin: 2, groupMax: 3, allowRest: false, allowGraze: false, reaction: FacialExpression.HAPPY, audioGroup: 'bird_water', encounterWeight: 1.35,
  }),
  ibis: sp('ibis', 'Sacred / Hadada Ibis', 'bird', 'wader', ['riverbank', 'water', 'sky'], [RIVER, SAVANNA, FOREST], 0.36, 30, 2.8, 48, '#EFECE4', '#222124', '#FFFFFF', '#D8D4CA', '#242226', {
    needsWater: true, groupMin: 1, groupMax: 3, allowRest: false, allowGraze: false, audioGroup: 'bird_water', encounterWeight: 1.25,
  }),
  swallow: sp('swallow', 'Barn Swallow', 'bird', 'swallow_swift', ['sky', 'vegetation'], [SAVANNA, RIVER, GRASS, FOREST, ROCKY, MOUNTAIN], 0.13, 15, 1.8, 86, '#223654', '#121E30', '#B65236', '#EFECE4', '#345078', {
    groupMin: 2, groupMax: 4, allowRest: false, allowGraze: false, audioGroup: 'bird_song', encounterWeight: 1.45,
  }),
  sparrow: sp('sparrow', 'House / Rock Sparrow', 'bird', 'songbird', ['trail', 'canopy'], [SAVANNA, GRASS, FOREST, ROCKY, RIVER, MOUNTAIN, DESERT], 0.12, 15, 1.8, 54, '#8A6C4F', '#4A3826', '#B39473', '#DDD3C2', '#261D15', {
    groupMin: 2, groupMax: 4, allowRest: false, audioGroup: 'bird_song', encounterWeight: 1.4,
  }),

  // === REPTILES & AMPHIBIANS ===
  crocodile: sp('crocodile', 'Nile Crocodile', 'reptile_amphibian', 'crocodilian', ['riverbank', 'water'], [RIVER, SAVANNA], 0.36, 20, 3.0, 22, '#4A5238', '#292E1F', '#6B7452', '#B6AC82', '#242619', {
    needsWater: true, allowGraze: false, reaction: FacialExpression.ALERT, reactionPauseChance: 0.5, audioGroup: 'reptile', encounterWeight: 1.4,
  }),
  forest_crocodile: sp('forest_crocodile', 'African Slender-Snouted Crocodile', 'reptile_amphibian', 'crocodilian', ['riverbank', 'water'], [FOREST, RIVER], 0.32, 19, 2.8, 20, '#3C4630', '#1E2418', '#586446', '#9E9674', '#1E2116', {
    needsWater: true, allowGraze: false, reaction: FacialExpression.ALERT, reactionPauseChance: 0.45, audioGroup: 'reptile', encounterWeight: 1.2,
  }),
  python: sp('python', 'African Rock Python', 'reptile_amphibian', 'snake', ['trail', 'plain', 'canopy'], [FOREST, SAVANNA, RIVER], 0.16, 16, 2.8, 30, '#6B5838', '#2D2416', '#9C8254', '#C4B38E', '#1F1810', {
    pattern: 'spots_rosette', allowGraze: false, reaction: FacialExpression.ALERT, reactionPauseChance: 0.45, audioGroup: 'reptile', encounterWeight: 1.2,
  }),
  cobra: sp('cobra', 'Desert Cobra', 'reptile_amphibian', 'snake', ['trail'], [SAVANNA, FOREST, ROCKY, DESERT], 0.15, 16, 2.4, 34, '#4F4438', '#211C16', '#D4A84E', '#C4B696', '#181410', {
    allowGraze: false, reaction: FacialExpression.FEAR, reactionPauseChance: 0.65, audioGroup: 'reptile', encounterWeight: 0.4,
  }),
  black_mamba: sp('black_mamba', 'Black Mamba', 'reptile_amphibian', 'snake', ['trail', 'canopy'], [SAVANNA, FOREST, ROCKY], 0.14, 15, 2.8, 48, '#5C6158', '#2F332D', '#80877B', '#B5B8AD', '#1A1C1A', {
    allowGraze: false, reaction: FacialExpression.ALERT, reactionPauseChance: 0.55, audioGroup: 'reptile', encounterWeight: 0.95,
  }),
  puff_adder: sp('puff_adder', 'Puff Adder', 'reptile_amphibian', 'snake', ['trail'], [SAVANNA, DESERT, GRASS, ROCKY], 0.14, 14, 2.2, 18, '#8C7450', '#2E2418', '#C4A876', '#D9CCB0', '#1E1811', {
    pattern: 'banded', allowGraze: false, reaction: FacialExpression.ALERT, audioGroup: 'reptile', encounterWeight: 0.95,
  }),
  monitor_lizard: sp('monitor_lizard', 'Nile / Savannah Monitor', 'reptile_amphibian', 'lizard', ['riverbank', 'trail'], [RIVER, SAVANNA, FOREST], 0.22, 18, 2.6, 36, '#585A3C', '#2B2C1D', '#B6AA5A', '#C8C29E', '#1E2014', {
    pattern: 'banded', allowGraze: false, audioGroup: 'reptile', encounterWeight: 1.25,
  }),
  agama: sp('agama', 'Starred / Rock Agama', 'reptile_amphibian', 'lizard', ['trail'], [SAVANNA, ROCKY, DESERT, GRASS, FOREST, MOUNTAIN], 0.13, 14, 2.0, 38, '#2C5C9E', '#183359', '#E05E26', '#7C8EA6', '#F07C2E', {
    allowGraze: false, audioGroup: 'reptile', encounterWeight: 1.2,
  }),
  chameleon: sp('chameleon', 'Mediterranean Chameleon', 'reptile_amphibian', 'lizard', ['canopy', 'vegetation'], [FOREST, SAVANNA, RIVER, GRASS, ROCKY], 0.14, 15, 1.8, 12, '#4E8C44', '#294D24', '#86B854', '#A6C868', '#D9A738', {
    pattern: 'banded', allowGraze: false, reaction: FacialExpression.CURIOUS, audioGroup: 'reptile', encounterWeight: 1.2,
  }),
  gecko: sp('gecko', 'Wall / Rock Gecko', 'reptile_amphibian', 'lizard', ['canopy', 'trail'], [SAVANNA, FOREST, DESERT, CAVE], 0.11, 13, 1.8, 30, '#9E8E6E', '#594E3B', '#C4B38E', '#DFD5BF', '#D98E38', {
    nocturnalOrDusk: true, allowGraze: false, audioGroup: 'reptile', encounterWeight: 0.95,
  }),
  skink: sp('skink', 'Striped Skink', 'reptile_amphibian', 'lizard', ['trail'], [SAVANNA, FOREST, ROCKY, GRASS], 0.11, 13, 1.8, 36, '#7C6242', '#3B2D1E', '#D4A858', '#C4B89E', '#D85E2B', {
    pattern: 'flank_stripe', allowGraze: false, audioGroup: 'reptile', encounterWeight: 1.0,
  }),
  tortoise: sp('tortoise', 'Spur-Thighed Tortoise', 'reptile_amphibian', 'chelonian', ['trail', 'plain'], [SAVANNA, GRASS, FOREST, DESERT, ROCKY, MOUNTAIN], 0.19, 18, 1.8, 10, '#A88C58', '#2C2318', '#D9C08A', '#7C6A4A', '#1E1812', {
    pattern: 'spots_rosette', allowGraze: true, reaction: FacialExpression.CURIOUS, reactionPauseChance: 0.45, audioGroup: 'reptile', encounterWeight: 1.45,
  }),
  terrapin: sp('terrapin', 'Caspian Pond Terrapin', 'reptile_amphibian', 'chelonian', ['riverbank', 'water'], [RIVER, SAVANNA, FOREST], 0.16, 16, 1.8, 14, '#5A543E', '#2D291E', '#827A5C', '#9E9472', '#221E16', {
    needsWater: true, allowGraze: false, audioGroup: 'reptile', encounterWeight: 1.25,
  }),
  frog: sp('frog', 'Levant Green Frog', 'reptile_amphibian', 'amphibian', ['riverbank', 'trail', 'vegetation'], [RIVER, FOREST, SAVANNA, GRASS, MOUNTAIN], 0.11, 14, 2.4, 28, '#5E9842', '#2C4F20', '#96C958', '#E5E0B4', '#D98C38', {
    allowGraze: false, audioGroup: 'amphibian', encounterWeight: 1.35,
  }),
  toad: sp('toad', 'European Green Toad', 'reptile_amphibian', 'amphibian', ['trail', 'riverbank'], [RIVER, FOREST, SAVANNA, CAVE, GRASS, ROCKY], 0.12, 14, 2.0, 20, '#786448', '#3F3323', '#9B8462', '#CFC3A8', '#292016', {
    allowGraze: false, audioGroup: 'amphibian', encounterWeight: 1.15,
  }),
  salamander: sp('salamander', 'Near Eastern Fire Salamander', 'reptile_amphibian', 'amphibian', ['riverbank', 'trail'], [RIVER, FOREST, CAVE, MOUNTAIN, SNOW, GRASS], 0.12, 14, 2.0, 18, '#4F4438', '#26201A', '#C48A3B', '#8E7D68', '#D96B27', {
    needsWater: true, allowGraze: false, audioGroup: 'amphibian', encounterWeight: 1.05,
  }),

  // === INSECTS & SMALL CREATURES ===
  butterfly: sp('butterfly', 'Swallowtail Butterfly', 'insect', 'winged_insect', ['vegetation', 'trail'], [SAVANNA, FOREST, RIVER, GRASS, MOUNTAIN, ROCKY], 0.09, 12, 1.5, 42, '#E58E2E', '#221A14', '#F7C252', '#1C1612', '#FFFFFF', {
    groupMin: 2, groupMax: 4, allowRest: false, allowGraze: false, reaction: FacialExpression.HAPPY, audioGroup: 'insect_day', encounterWeight: 1.5,
  }),
  bee: sp('bee', 'Syrian Honeybee', 'insect', 'winged_insect', ['vegetation'], [SAVANNA, FOREST, RIVER, GRASS, ROCKY], 0.07, 10, 1.2, 48, '#D9A22E', '#241C14', '#F4C858', '#261E16', '#DCE8F0', {
    groupMin: 2, groupMax: 4, allowRest: false, allowGraze: false, audioGroup: 'insect_day', encounterWeight: 1.25,
  }),
  dragonfly: sp('dragonfly', 'Jordan River Dragonfly', 'insect', 'winged_insect', ['riverbank', 'vegetation', 'trail'], [RIVER, FOREST, SAVANNA, GRASS], 0.09, 12, 1.4, 62, '#2B8C9E', '#154652', '#5EC8D8', '#23363B', '#B8E8F2', {
    groupMin: 1, groupMax: 3, allowRest: false, allowGraze: false, audioGroup: 'insect_day', encounterWeight: 1.35,
  }),
  grasshopper: sp('grasshopper', 'Field Grasshopper', 'insect', 'crawler_insect', ['vegetation', 'trail'], [SAVANNA, GRASS, FOREST, ROCKY, DESERT], 0.08, 12, 2.2, 34, '#6A943B', '#38521E', '#9BC258', '#82A64E', '#D8A23B', {
    allowRest: false, allowGraze: false, audioGroup: 'insect_day', encounterWeight: 1.15,
  }),
  cricket: sp('cricket', 'Bush Cricket', 'insect', 'crawler_insect', ['trail', 'vegetation'], [SAVANNA, FOREST, GRASS, RIVER], 0.07, 11, 2.0, 28, '#58442C', '#2B2014', '#7C6240', '#4A3822', '#221810', {
    nocturnalOrDusk: true, allowRest: false, allowGraze: false, audioGroup: 'insect_night', encounterWeight: 1.2,
  }),
  ant: sp('ant', 'Harvester Ants', 'insect', 'crawler_insect', ['trail'], [SAVANNA, FOREST, RIVER, GRASS, DESERT], 0.06, 10, 1.4, 18, '#3B1E14', '#1E0E08', '#5E3222', '#2C150D', '#1A0B06', {
    groupMin: 4, groupMax: 6, allowRest: false, allowGraze: false, audioGroup: 'insect_day', encounterWeight: 1.3,
  }),
  termite: sp('termite', 'Mound Termites', 'insect', 'crawler_insect', ['trail'], [SAVANNA, FOREST, GRASS], 0.06, 10, 1.3, 15, '#B88C5E', '#6B4828', '#D9B282', '#9A6F46', '#4A311B', {
    groupMin: 3, groupMax: 5, allowRest: false, allowGraze: false, audioGroup: 'insect_day', encounterWeight: 1.1,
  }),
  beetle: sp('beetle', 'Dung / Jewel Beetle', 'insect', 'crawler_insect', ['trail'], [SAVANNA, FOREST, DESERT, GRASS, SNOW], 0.08, 11, 1.4, 16, '#263B2C', '#121E15', '#447852', '#1C2B20', '#C49A3B', {
    allowRest: false, allowGraze: false, audioGroup: 'insect_day', encounterWeight: 1.25,
  }),
  firefly: sp('firefly', 'Twilight Firefly', 'insect', 'winged_insect', ['vegetation', 'trail'], [FOREST, RIVER, SAVANNA, GRASS], 0.07, 10, 1.2, 24, '#362D24', '#1C1712', '#FCE068', '#26201A', '#FFE875', {
    nocturnalOrDusk: true, groupMin: 3, groupMax: 5, allowRest: false, allowGraze: false, reaction: FacialExpression.HAPPY, audioGroup: 'insect_night', encounterWeight: 1.4,
  }),
  mosquito: sp('mosquito', 'Wetland Mosquito', 'insect', 'winged_insect', ['vegetation'], [RIVER, FOREST], 0.06, 10, 1.1, 36, '#58524A', '#2B2824', '#827A6E', '#423E38', '#A6A096', {
    groupMin: 2, groupMax: 4, allowRest: false, allowGraze: false, audioGroup: 'insect_day', encounterWeight: 0.9,
  }),
  fly: sp('fly', 'Field Fly', 'insect', 'winged_insect', ['vegetation', 'trail'], [SAVANNA, FOREST, RIVER, GRASS], 0.06, 10, 1.1, 44, '#2E363A', '#161A1C', '#4E5C64', '#22282B', '#983B2E', {
    groupMin: 2, groupMax: 3, allowRest: false, allowGraze: false, audioGroup: 'insect_day', encounterWeight: 0.9,
  }),
  spider: sp('spider', 'Orb-Weaver Spider', 'insect', 'crawler_insect', ['vegetation', 'trail'], [FOREST, SAVANNA, CAVE, RIVER], 0.08, 11, 1.5, 16, '#2B241E', '#14100D', '#E5B238', '#3B322A', '#1C1612', {
    allowRest: false, allowGraze: false, audioGroup: 'insect_day', encounterWeight: 1.0,
  }),
  scorpion: sp('scorpion', 'Judean Desert Scorpion', 'insect', 'crawler_insect', ['trail'], [SAVANNA, DESERT, ROCKY, FOREST, GRASS, MOUNTAIN, CAVE], 0.09, 12, 1.6, 18, '#2E2824', '#161311', '#544940', '#241F1C', '#8E622C', {
    nocturnalOrDusk: true, allowRest: false, allowGraze: false, reaction: FacialExpression.ALERT, audioGroup: 'insect_day', encounterWeight: 0.95,
  }),
  centipede: sp('centipede', 'Stone Centipede', 'insect', 'crawler_insect', ['trail'], [FOREST, RIVER, CAVE, SAVANNA], 0.09, 12, 1.8, 24, '#7C2B1E', '#3D130D', '#B6462E', '#4F1B12', '#D98E38', {
    allowRest: false, allowGraze: false, audioGroup: 'insect_day', encounterWeight: 1.0,
  }),
  millipede: sp('millipede', 'Woodland Millipede', 'insect', 'crawler_insect', ['trail'], [FOREST, RIVER, SAVANNA], 0.09, 12, 1.6, 12, '#281E1A', '#140E0C', '#5C4438', '#1F1714', '#9E6240', {
    allowRest: false, allowGraze: false, audioGroup: 'insect_day', encounterWeight: 1.05,
  }),
};

const REGIONS_ALL: WorldRegion[] = [
  'east_africa',
  'southern_africa',
  'central_west_africa',
  'north_africa_nile',
  'middle_east',
  'europe',
  'central_north_asia',
  'south_east_asia',
  'south_america_andes',
  'south_america_amazon',
  'north_america',
  'arctic',
];
const REGIONS_AFRICA_SAVANNA: WorldRegion[] = ['east_africa', 'southern_africa'];
const REGIONS_AFRICA_FOREST: WorldRegion[] = ['central_west_africa', 'east_africa'];
const REGIONS_AFRICA_WET: WorldRegion[] = [
  'east_africa',
  'southern_africa',
  'central_west_africa',
  'north_africa_nile',
];
const REGIONS_EURASIA_NA: WorldRegion[] = [
  'europe',
  'central_north_asia',
  'north_america',
  'middle_east',
];
const REGIONS_TEMPERATE_GLOBAL: WorldRegion[] = [
  'europe',
  'central_north_asia',
  'south_east_asia',
  'north_america',
  'middle_east',
  'north_africa_nile',
  'south_america_andes',
];
const ERAS_ICE_ONLY: HistoricalEra[] = ['pleistocene_ice_age'];
const ERAS_POST_ICE: HistoricalEra[] = [
  'early_holocene',
  'neolithic_bronze',
  'ancient_historic',
];

const SPECIES_BIOGEOGRAPHY: Partial<
  Record<WildlifeSpecies, { regions?: WorldRegion[]; eras?: HistoricalEra[] }>
> = {
  // Extinct Pleistocene Ice Age megafauna
  mammoth: {
    regions: ['europe', 'central_north_asia', 'north_america', 'arctic'],
    eras: ERAS_ICE_ONLY,
  },
  woolly_rhino: { regions: ['europe', 'central_north_asia'], eras: ERAS_ICE_ONLY },
  cave_bear: { regions: ['europe', 'central_north_asia'], eras: ERAS_ICE_ONLY },
  saber_toothed_cat: {
    regions: ['europe', 'north_america', 'south_america_andes'],
    eras: ERAS_ICE_ONLY,
  },
  deinotherium: { regions: ['east_africa'], eras: ERAS_ICE_ONLY },
  paleoloxodon: { regions: ['east_africa', 'southern_africa'], eras: ERAS_ICE_ONLY },

  // Global / Regional Endemics
  bison: {
    regions: ['europe', 'central_north_asia', 'north_america'],
  },
  deer: {
    regions: ['europe', 'central_north_asia', 'south_east_asia', 'north_america', 'middle_east'],
  },
  wolf: {
    regions: ['europe', 'central_north_asia', 'north_america', 'middle_east', 'arctic'],
  },
  vicuna: { regions: ['south_america_andes'] },
  taruca: { regions: ['south_america_andes'] },
  andean_condor: { regions: ['south_america_andes'] },
  puma: { regions: ['south_america_andes', 'north_america', 'south_america_amazon'] },
  spectacled_bear: { regions: ['south_america_andes'] },
  jaguar: { regions: ['south_america_amazon', 'north_america'] },
  macaw: { regions: ['south_america_amazon'] },
  caiman: { regions: ['south_america_amazon'] },
  reindeer: {
    regions: ['europe', 'central_north_asia', 'north_america', 'arctic'],
  },
  wild_horse: {
    regions: ['europe', 'central_north_asia'],
  },
  red_fox: {
    regions: [
      'europe',
      'central_north_asia',
      'north_america',
      'middle_east',
      'north_africa_nile',
      'south_america_andes',
      'arctic',
    ],
  },
  camel: {
    regions: ['middle_east', 'north_africa_nile', 'central_north_asia'],
    eras: ERAS_POST_ICE,
  },
  ibex: {
    regions: ['middle_east', 'north_africa_nile', 'europe', 'central_north_asia', 'south_east_asia'],
  },
  asian_elephant: { regions: ['south_east_asia'] },
  tiger: { regions: ['south_east_asia', 'central_north_asia'] },
  macaque: { regions: ['south_east_asia', 'north_africa_nile'] },

  // African Megafauna & Savanna Guild
  elephant: { regions: REGIONS_AFRICA_SAVANNA },
  forest_elephant: { regions: REGIONS_AFRICA_FOREST },
  giraffe: { regions: REGIONS_AFRICA_SAVANNA },
  zebra: { regions: REGIONS_AFRICA_SAVANNA },
  african_buffalo: { regions: ['east_africa', 'southern_africa'] },
  forest_buffalo: { regions: ['central_west_africa'] },
  rhinoceros: { regions: REGIONS_AFRICA_SAVANNA },
  hippopotamus: { regions: REGIONS_AFRICA_WET },
  warthog: { regions: REGIONS_AFRICA_SAVANNA },
  wild_boar: {
    regions: ['europe', 'central_north_asia', 'middle_east', 'north_africa_nile', 'south_east_asia'],
  },
  red_river_hog: { regions: ['central_west_africa'] },
  giant_forest_hog: { regions: ['central_west_africa', 'east_africa'] },
  okapi: { regions: ['central_west_africa'] },
  antelope: { regions: ['east_africa', 'southern_africa'] },
  sheep: {
    regions: ['middle_east', 'europe', 'north_africa_nile', 'central_north_asia'],
    eras: ['neolithic_bronze', 'ancient_historic'],
  },
  goat: {
    regions: ['middle_east', 'europe', 'north_africa_nile', 'central_north_asia'],
    eras: ['neolithic_bronze', 'ancient_historic'],
  },
  donkey: {
    regions: ['middle_east', 'north_africa_nile', 'europe'],
    eras: ['neolithic_bronze', 'ancient_historic'],
  },
  wildebeest: { regions: REGIONS_AFRICA_SAVANNA },
  eland: { regions: REGIONS_AFRICA_SAVANNA },
  kudu: { regions: REGIONS_AFRICA_SAVANNA },
  impala: { regions: REGIONS_AFRICA_SAVANNA },
  gazelle: { regions: ['east_africa', 'north_africa_nile', 'middle_east'] },
  springbok: { regions: ['southern_africa'] },
  waterbuck: { regions: ['east_africa', 'southern_africa', 'central_west_africa'] },
  hartebeest: { regions: REGIONS_AFRICA_SAVANNA },
  oryx: { regions: ['east_africa', 'southern_africa', 'north_africa_nile'] },
  bongo: { regions: REGIONS_AFRICA_FOREST },
  duiker: { regions: ['central_west_africa', 'east_africa', 'southern_africa'] },
  bushbuck: { regions: ['east_africa', 'southern_africa', 'central_west_africa'] },

  // Predators
  lion: { regions: ['east_africa', 'southern_africa', 'south_east_asia'] },
  leopard: {
    regions: ['east_africa', 'southern_africa', 'central_west_africa', 'middle_east', 'south_east_asia'],
  },
  cheetah: { regions: ['east_africa', 'southern_africa'] },
  wild_dog: { regions: REGIONS_AFRICA_SAVANNA },
  spotted_hyena: { regions: REGIONS_AFRICA_SAVANNA },
  striped_hyena: { regions: ['east_africa', 'north_africa_nile', 'middle_east', 'south_east_asia'] },
  jackal: { regions: ['east_africa', 'southern_africa', 'north_africa_nile', 'middle_east'] },
  hunting_cat: { regions: ['east_africa', 'southern_africa', 'north_africa_nile', 'middle_east'] },
  serval: { regions: ['east_africa', 'southern_africa', 'central_west_africa'] },
  caracal: { regions: ['east_africa', 'southern_africa', 'north_africa_nile', 'middle_east'] },
  golden_cat: { regions: ['central_west_africa'] },
  honey_badger: { regions: ['east_africa', 'southern_africa', 'middle_east', 'south_east_asia'] },
  civet: { regions: ['central_west_africa', 'east_africa', 'southern_africa'] },
  genet: { regions: ['central_west_africa', 'east_africa', 'southern_africa'] },

  // Primates
  baboon: { regions: ['east_africa', 'southern_africa'] },
  forest_baboon: { regions: ['central_west_africa'] },
  vervet_monkey: { regions: ['east_africa', 'southern_africa'] },
  colobus_monkey: { regions: ['central_west_africa', 'east_africa'] },
  chimpanzee: { regions: ['central_west_africa', 'east_africa'] },
  gorilla: { regions: ['central_west_africa'] },
  mandrill: { regions: ['central_west_africa'] },
  drill: { regions: ['central_west_africa'] },
  guenon: { regions: ['central_west_africa'] },
  mangabey: { regions: ['central_west_africa'] },

  // Small Mammals
  meerkat: { regions: ['southern_africa'] },
  mongoose: { regions: ['east_africa', 'southern_africa', 'central_west_africa', 'north_africa_nile', 'south_east_asia'] },
  porcupine: { regions: ['east_africa', 'southern_africa', 'central_west_africa', 'middle_east'] },
  hare: { regions: REGIONS_ALL },
  rabbit: { regions: REGIONS_TEMPERATE_GLOBAL },
  ground_squirrel: { regions: ['east_africa', 'southern_africa', 'north_america', 'central_north_asia'] },
  squirrel: { regions: ['central_west_africa', 'europe', 'central_north_asia', 'north_america', 'south_east_asia', 'south_america_amazon'] },
  tree_hyrax: { regions: ['central_west_africa', 'east_africa'] },
  rock_hyrax: { regions: ['middle_east', 'north_africa_nile', 'east_africa'] },
  rat: { regions: REGIONS_ALL },
  mouse: { regions: REGIONS_ALL },
  bat: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  pangolin: { regions: ['east_africa', 'southern_africa', 'central_west_africa', 'south_east_asia'] },
  aardvark: { regions: ['east_africa', 'southern_africa', 'central_west_africa'] },
  hedgehog: { regions: ['east_africa', 'europe', 'middle_east', 'north_africa_nile'] },

  // Birds
  ostrich: { regions: ['east_africa', 'southern_africa'] },
  vulture: {
    regions: ['east_africa', 'southern_africa', 'north_africa_nile', 'middle_east', 'europe', 'south_east_asia'],
  },
  eagle: { regions: REGIONS_ALL },
  hawk: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  falcon: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  secretary_bird: { regions: REGIONS_AFRICA_SAVANNA },
  marabou_stork: { regions: REGIONS_AFRICA_SAVANNA },
  stork: {
    regions: ['middle_east', 'europe', 'north_africa_nile', 'east_africa', 'central_north_asia'],
  },
  heron: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  egret: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  flamingo: {
    regions: ['east_africa', 'southern_africa', 'north_africa_nile', 'south_america_andes'],
  },
  hornbill: { regions: ['east_africa', 'southern_africa', 'central_west_africa', 'south_east_asia'] },
  turaco: { regions: ['central_west_africa', 'east_africa'] },
  parrot: { regions: ['central_west_africa', 'east_africa', 'south_america_amazon', 'south_east_asia'] },
  guinea_fowl: { regions: ['east_africa', 'southern_africa', 'central_west_africa'] },
  peacock: { regions: ['south_east_asia', 'central_west_africa'] },
  weaver_bird: { regions: ['east_africa', 'southern_africa', 'central_west_africa'] },
  bee_eater: { regions: ['east_africa', 'southern_africa', 'central_west_africa', 'north_africa_nile', 'middle_east', 'europe'] },
  kingfisher: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  woodpecker: { regions: ['east_africa', 'central_west_africa', 'europe', 'north_america', 'south_east_asia', 'middle_east'] },
  dove: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  pigeon: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  owl: { regions: REGIONS_ALL },
  crow: { regions: REGIONS_ALL },
  sunbird: { regions: ['middle_east', 'east_africa', 'southern_africa', 'central_west_africa', 'south_east_asia'] },
  crane: { regions: ['middle_east', 'east_africa', 'southern_africa', 'europe', 'central_north_asia', 'south_east_asia', 'north_america'] },
  ibis: { regions: ['north_africa_nile', 'east_africa', 'south_america_amazon', 'south_america_andes'] },
  swallow: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  sparrow: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },

  // Reptiles & Amphibians
  crocodile: { regions: ['north_africa_nile', 'east_africa', 'southern_africa', 'south_east_asia'] },
  forest_crocodile: { regions: ['central_west_africa'] },
  python: { regions: ['east_africa', 'southern_africa', 'central_west_africa', 'south_east_asia'] },
  cobra: { regions: ['east_africa', 'southern_africa', 'north_africa_nile', 'middle_east', 'south_east_asia'] },
  black_mamba: { regions: ['east_africa', 'southern_africa'] },
  puff_adder: { regions: ['east_africa', 'southern_africa'] },
  monitor_lizard: { regions: ['north_africa_nile', 'east_africa', 'southern_africa', 'south_east_asia'] },
  agama: { regions: ['east_africa', 'southern_africa', 'north_africa_nile', 'middle_east'] },
  chameleon: { regions: ['middle_east', 'europe', 'north_africa_nile', 'east_africa', 'southern_africa', 'central_west_africa'] },
  gecko: { regions: REGIONS_ALL.filter((r) => r !== 'arctic' && r !== 'europe') },
  skink: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  tortoise: { regions: ['east_africa', 'southern_africa', 'middle_east', 'europe', 'north_africa_nile'] },
  terrapin: { regions: ['middle_east', 'east_africa', 'north_africa_nile', 'europe', 'north_america', 'south_america_amazon'] },
  frog: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  toad: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  salamander: { regions: ['middle_east', 'europe', 'north_america', 'south_america_andes', 'central_north_asia', 'north_africa_nile'] },

  // Insects & Small Creatures
  butterfly: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  bee: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  dragonfly: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  grasshopper: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  cricket: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  ant: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  termite: { regions: ['east_africa', 'southern_africa', 'central_west_africa', 'south_america_amazon', 'south_east_asia'] },
  beetle: { regions: REGIONS_ALL },
  firefly: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  mosquito: { regions: REGIONS_ALL },
  fly: { regions: REGIONS_ALL },
  spider: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  scorpion: { regions: ['east_africa', 'southern_africa', 'north_africa_nile', 'middle_east', 'north_america', 'south_america_andes'] },
  centipede: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
  millipede: { regions: REGIONS_ALL.filter((r) => r !== 'arctic') },
};

for (const key of Object.keys(WILDLIFE_CATALOG) as WildlifeSpecies[]) {
  const bio = SPECIES_BIOGEOGRAPHY[key];
  if (bio?.regions) {
    WILDLIFE_CATALOG[key].regions = bio.regions;
  } else {
    WILDLIFE_CATALOG[key].regions = REGIONS_EURASIA_NA;
  }
  if (bio?.eras) {
    WILDLIFE_CATALOG[key].eras = bio.eras;
  }
}

export const ALL_WILDLIFE_SPECIES: WildlifeSpeciesSpec[] = Object.values(WILDLIFE_CATALOG);

export function getSpeciesSpec(species: WildlifeSpecies): WildlifeSpeciesSpec {
  return WILDLIFE_CATALOG[species];
}

export function isMegafaunaSpecies(species: WildlifeSpecies): boolean {
  return Boolean(WILDLIFE_CATALOG[species]?.isMegafauna);
}

export function getCompatibleSpeciesForScene(params: {
  biome: EffectiveBiome;
  region?: WorldRegion;
  era?: HistoricalEra;
  timeOfDay?: TimeOfDay;
  hasRiver?: boolean;
  customDesc?: string;
  allowedSpecies?: string[];
}): WildlifeSpeciesSpec[] {
  const {
    biome,
    region,
    era,
    timeOfDay,
    hasRiver = false,
    customDesc = '',
    allowedSpecies,
  } = params;

  const lower = customDesc.toLowerCase();
  const wantsForest = /(forest|woodland|jungle|rainforest|riverine|canopy)/.test(lower);
  const wantsSavanna =
    /(savanna|savannah|serengeti|acacia)/.test(lower) &&
    (!region || region === 'east_africa' || region === 'southern_africa');
  const isWarmDusk =
    timeOfDay === TimeOfDay.DUSK ||
    timeOfDay === TimeOfDay.FIRELIGHT ||
    timeOfDay === TimeOfDay.DAWN ||
    timeOfDay === TimeOfDay.GOLDEN_HOUR;

  // If planner supplied an explicit biogeographical species list, prioritize those first
  if (allowedSpecies && allowedSpecies.length > 0) {
    const allowedSet = new Set(allowedSpecies);
    const explicit = ALL_WILDLIFE_SPECIES.filter((spec) => {
      if (!allowedSet.has(spec.id)) return false;
      if (era && !spec.eras.includes(era)) return false;
      if (spec.id === 'firefly' && !isWarmDusk) return false;
      return true;
    });
    if (explicit.length >= 3) {
      return explicit;
    }
  }

  const regionalFilter = (spec: WildlifeSpeciesSpec): boolean => {
    if (region && !spec.regions.includes(region)) return false;
    if (era && !spec.eras.includes(era)) return false;
    if (spec.id === 'firefly' && !isWarmDusk) return false;
    if (
      spec.needsWater &&
      !hasRiver &&
      biome !== EnvironmentId.AFRICAN_SAVANNA &&
      biome !== EnvironmentId.ANCIENT_FOREST
    ) {
      return false;
    }
    return true;
  };

  let matches = ALL_WILDLIFE_SPECIES.filter((spec) => {
    if (!regionalFilter(spec)) return false;
    let biomeMatch = spec.biomes.includes(biome);
    if (!biomeMatch && wantsForest && spec.biomes.includes(EnvironmentId.ANCIENT_FOREST)) {
      biomeMatch = true;
    }
    if (!biomeMatch && wantsSavanna && spec.biomes.includes(EnvironmentId.AFRICAN_SAVANNA)) {
      biomeMatch = true;
    }
    if (!biomeMatch && hasRiver && spec.needsWater && biome !== EnvironmentId.SNOWY_LANDSCAPE) {
      biomeMatch = true;
    }
    return biomeMatch;
  });

  // Never fall back to wrong-continent fauna: widen biome within the SAME region/era first
  if (matches.length < 4 && region) {
    matches = ALL_WILDLIFE_SPECIES.filter(regionalFilter);
  }

  return matches;
}

export function getCompatibleSpeciesForBiome(
  biome: EffectiveBiome,
  timeOfDay?: TimeOfDay,
  hasRiver = false,
  customDesc = ''
): WildlifeSpeciesSpec[] {
  return getCompatibleSpeciesForScene({
    biome,
    timeOfDay,
    hasRiver,
    customDesc,
  });
}
