import {
  ActionMode,
  BiblicalCharacterId,
  BoilTarget,
  CameraFraming,
  CharacterActivitySettings,
  ComposerSceneStep,
  DocumentaryPlan,
  EnvironmentId,
  FacialExpression,
  FoodKind,
  GaitStyle,
  GatherableObjectKind,
  PropType,
  ReusableActionPreset,
  SceneConfig,
  ScenePlanningEntry,
  SceneRegionProfile,
  SrtCue,
  TimeOfDay,
  WalkDirection,
  WeatherType,
} from '../types/animation';
import { DEFAULT_CHARACTER_ACTIVITY_SETTINGS } from '../data/presets';
import { getSpeciesSpec, WildlifeSpecies } from './wildlifeCatalog';

const STORAGE_KEY = 'revelora_action_library_v1';

const BIBLICAL_TARGET_OBJECTS = new Set<GatherableObjectKind>([
  'nazareth_village',
  'capernaum_village',
  'jerusalem_temple',
  'galilee_boats',
  'synagogue_hall',
  'upper_room',
  'gethsemane_grove',
  'golgotha_hill',
  'empty_tomb',
  'bethany_house',
  'jordan_river',
]);

export const FOOD_CATALOG: Record<
  FoodKind,
  {
    label: string;
    targetObject: GatherableObjectKind;
    primaryColor: string;
    secondaryColor: string;
    highlightColor: string;
  }
> = {
  marula_fruit: {
    label: 'Galilean Olives',
    targetObject: 'fruit_tree',
    primaryColor: '#7A8C3C',
    secondaryColor: '#4E5B24',
    highlightColor: '#A9BC62',
  },
  wild_fig: {
    label: 'Judean Figs',
    targetObject: 'fruit_tree',
    primaryColor: '#6D3E5E',
    secondaryColor: '#49243D',
    highlightColor: '#9C6B8A',
  },
  bush_berry: {
    label: 'Vineyard Grapes',
    targetObject: 'berry_bush',
    primaryColor: '#5B2C6F',
    secondaryColor: '#3B194A',
    highlightColor: '#8E5CA3',
  },
  fallen_nut: {
    label: 'Almonds',
    targetObject: 'nut_tree',
    primaryColor: '#A87948',
    secondaryColor: '#6E4A24',
    highlightColor: '#D4A874',
  },
  buried_nut: {
    label: 'Pomegranates',
    targetObject: 'soil_patch',
    primaryColor: '#9E3333',
    secondaryColor: '#691D1D',
    highlightColor: '#D16058',
  },
  wild_tuber: {
    label: 'Wheat Sheaves',
    targetObject: 'soil_patch',
    primaryColor: '#C59B4A',
    secondaryColor: '#8E6B29',
    highlightColor: '#E8C57B',
  },
  baobab_pod: {
    label: 'Dates',
    targetObject: 'fruit_tree',
    primaryColor: '#8F582D',
    secondaryColor: '#5B3417',
    highlightColor: '#BF8452',
  },
  wild_plum: {
    label: 'Carob Pods',
    targetObject: 'fruit_tree',
    primaryColor: '#6D432B',
    secondaryColor: '#472919',
    highlightColor: '#9C6849',
  },
};

export const BUILT_IN_ACTION_PRESETS: ReusableActionPreset[] = [
  {
    id: 'nazareth_village_walk',
    name: 'Walk Through Nazareth Village',
    category: 'environment',
    description:
      'Jesus walks peacefully along a first-century limestone street past mud-brick houses, stone stairs, and clay water jars.',
    isBuiltIn: true,
    characterId: 'jesus',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.WALK_LOOK_AROUND,
    targetObject: 'nazareth_village',
    defaultDurationSec: 40,
    walkDistanceUnits: 5.5,
    itemCount: 0,
    cameraFraming: 'gentle_tracking',
    expression: FacialExpression.THOUGHTFUL,
    gait: GaitStyle.NATURAL,
    prop: PropType.NONE,
  },
  {
    id: 'jordan_baptism_bank',
    name: 'Arrival at the Jordan River',
    category: 'water',
    description:
      'Jesus walks down to the flowing reeds of the Jordan River valley bathed in warm morning light.',
    isBuiltIn: true,
    characterId: 'jesus',
    environment: EnvironmentId.RIVER_VALLEY,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'jordan_river',
    defaultDurationSec: 45,
    walkDistanceUnits: 4.2,
    itemCount: 0,
    cameraFraming: 'wide_establishing',
    expression: FacialExpression.DETERMINED,
    gait: GaitStyle.SLOW_JOURNEY,
    prop: PropType.NONE,
  },
  {
    id: 'judean_wilderness_prayer',
    name: 'Prayer in the Judean Wilderness',
    category: 'acting',
    description:
      'Solitary walk and quiet reflection among pale Judean desert ridges, stone wadis, and dusty trails.',
    isBuiltIn: true,
    characterId: 'jesus',
    environment: EnvironmentId.DESERT,
    actionMode: ActionMode.LOOK_HORIZON,
    targetObject: 'none',
    defaultDurationSec: 45,
    walkDistanceUnits: 5.0,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.DETERMINED,
    gait: GaitStyle.SLOW_JOURNEY,
    prop: PropType.SHEPHERD_STAFF,
  },
  {
    id: 'synagogue_scroll_reading',
    name: 'Reading the Scroll in the Synagogue',
    category: 'acting',
    description:
      'Jesus stands inside a carved limestone first-century Galilean synagogue holding the parchment scroll.',
    isBuiltIn: true,
    characterId: 'jesus',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'synagogue_hall',
    defaultDurationSec: 48,
    walkDistanceUnits: 2.5,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.CONFIDENT,
    gait: GaitStyle.NATURAL,
    prop: PropType.SCROLL,
  },
  {
    id: 'galilee_shore_calling',
    name: 'Calling the Fishermen by Galilee',
    category: 'environment',
    description:
      'Jesus walks along the sunlit Sea of Galilee shore beside wooden fishing boats and calls Peter and John.',
    isBuiltIn: true,
    characterId: 'jesus',
    environment: EnvironmentId.RIVER_VALLEY,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'galilee_boats',
    defaultDurationSec: 50,
    walkDistanceUnits: 4.8,
    itemCount: 0,
    cameraFraming: 'wide_establishing',
    expression: FacialExpression.HAPPY,
    gait: GaitStyle.NATURAL,
    prop: PropType.FISHING_NET,
  },
  {
    id: 'capernaum_courtyard_healing',
    name: 'Teaching & Healing in Capernaum',
    category: 'acting',
    description:
      'Jesus pauses beside dark basalt stone houses in Capernaum surrounded by villagers and disciples.',
    isBuiltIn: true,
    characterId: 'jesus',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'capernaum_village',
    defaultDurationSec: 48,
    walkDistanceUnits: 3.5,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.HAPPY,
    gait: GaitStyle.NATURAL,
    prop: PropType.NONE,
  },
  {
    id: 'galilee_hillside_sermon',
    name: 'Sermon on the Galilean Hillside',
    category: 'posture',
    description:
      'Jesus pauses overlooking terraced hills, olive trees, and distant waters to speak the Beatitudes.',
    isBuiltIn: true,
    characterId: 'jesus',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.LOOK_HORIZON,
    targetObject: 'none',
    defaultDurationSec: 52,
    walkDistanceUnits: 3.0,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.CONFIDENT,
    gait: GaitStyle.NATURAL,
    prop: PropType.NONE,
  },
  {
    id: 'bethany_family_home',
    name: 'Visiting Mary, Martha & Lazarus in Bethany',
    category: 'environment',
    description:
      'Jesus arrives at the warm limestone courtyard home in Bethany outside Jerusalem.',
    isBuiltIn: true,
    characterId: 'jesus',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'bethany_house',
    defaultDurationSec: 48,
    walkDistanceUnits: 3.8,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.RELIEVED,
    gait: GaitStyle.NATURAL,
    prop: PropType.CLAY_JAR,
  },
  {
    id: 'road_to_jerusalem_walk',
    name: 'Journey Along the Judean Road',
    category: 'locomotion',
    description:
      'Continuous purposeful walking shot with disciples Peter and John toward Jerusalem.',
    isBuiltIn: true,
    characterId: 'jesus',
    environment: EnvironmentId.ROCKY_WILDERNESS,
    actionMode: ActionMode.WALK_SLOW,
    targetObject: 'none',
    defaultDurationSec: 40,
    walkDistanceUnits: 6.5,
    itemCount: 0,
    cameraFraming: 'gentle_tracking',
    expression: FacialExpression.DETERMINED,
    gait: GaitStyle.SLOW_JOURNEY,
    prop: PropType.OLIVE_BRANCH,
  },
  {
    id: 'second_temple_courtyard',
    name: 'Entering the Second Temple Courtyard',
    category: 'environment',
    description:
      'First-century Jerusalem Temple limestone colonnades and arched courts where Jesus teaches the people.',
    isBuiltIn: true,
    characterId: 'jesus',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'jerusalem_temple',
    defaultDurationSec: 50,
    walkDistanceUnits: 4.5,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.DETERMINED,
    gait: GaitStyle.NATURAL,
    prop: PropType.SCROLL,
  },
  {
    id: 'upper_room_last_supper',
    name: 'The Upper Room & Breaking of Bread',
    category: 'acting',
    description:
      'Warm oil-lamp lit stone interior of the Upper Room as Jesus breaks bread with the Twelve.',
    isBuiltIn: true,
    characterId: 'jesus',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'upper_room',
    defaultDurationSec: 55,
    walkDistanceUnits: 2.2,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.THOUGHTFUL,
    gait: GaitStyle.CAUTIOUS,
    prop: PropType.BREAD_LOAF,
  },
  {
    id: 'gethsemane_olive_prayer',
    name: 'Prayer in the Garden of Gethsemane',
    category: 'acting',
    description:
      'Nighttime olive grove on the Mount of Olives lit by moonbeams and torchglow.',
    isBuiltIn: true,
    characterId: 'jesus',
    environment: EnvironmentId.ANCIENT_FOREST,
    actionMode: ActionMode.LOOK_THOUGHTFUL,
    targetObject: 'gethsemane_grove',
    defaultDurationSec: 55,
    walkDistanceUnits: 2.5,
    itemCount: 0,
    cameraFraming: 'slow_zoom',
    expression: FacialExpression.SAD,
    gait: GaitStyle.CAUTIOUS,
    prop: PropType.OLIVE_BRANCH,
  },
  {
    id: 'golgotha_hillside',
    name: 'Golgotha Outside Jerusalem Walls',
    category: 'acting',
    description:
      'Solemn overcast sky above the limestone rise of Golgotha beyond the ancient city gate.',
    isBuiltIn: true,
    characterId: 'jesus',
    environment: EnvironmentId.ROCKY_WILDERNESS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'golgotha_hill',
    defaultDurationSec: 50,
    walkDistanceUnits: 3.2,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.SAD,
    gait: GaitStyle.CAUTIOUS,
    prop: PropType.NONE,
  },
  {
    id: 'empty_tomb_sunrise',
    name: 'Resurrection Dawn at the Empty Tomb',
    category: 'environment',
    description:
      'Golden Easter sunrise outside the rolled stone doorway of the Jerusalem garden tomb.',
    isBuiltIn: true,
    characterId: 'jesus',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'empty_tomb',
    defaultDurationSec: 55,
    walkDistanceUnits: 2.8,
    itemCount: 0,
    cameraFraming: 'pull_back_reveal',
    expression: FacialExpression.RELIEVED,
    gait: GaitStyle.NATURAL,
    prop: PropType.NONE,
  },
  {
    id: 'rest_beside_olive_tree',
    name: 'Quiet Shade Under an Olive Tree',
    category: 'posture',
    description:
      'Jesus pauses beside an ancient olive trunk along the Galilean trail in calm stillness.',
    isBuiltIn: true,
    characterId: 'jesus',
    environment: EnvironmentId.ANCIENT_FOREST,
    actionMode: ActionMode.REST_TREE,
    targetObject: 'none',
    defaultDurationSec: 36,
    walkDistanceUnits: 2.0,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.THOUGHTFUL,
    gait: GaitStyle.NATURAL,
    prop: PropType.NONE,
  },
  {
    id: 'watch_sea_birds_galilee',
    name: 'Observing the Birds & Sea Horizon',
    category: 'locomotion',
    description:
      'Jesus pauses by the lakeside reeds watching doves and wind ripple across the Sea of Galilee.',
    isBuiltIn: true,
    characterId: 'jesus',
    environment: EnvironmentId.RIVER_VALLEY,
    actionMode: ActionMode.OBSERVE_WILDLIFE,
    targetObject: 'galilee_boats',
    defaultDurationSec: 40,
    walkDistanceUnits: 3.0,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.CURIOUS,
    gait: GaitStyle.NATURAL,
    prop: PropType.NONE,
  },
];

export function loadActionLibrary(): ReusableActionPreset[] {
  if (typeof window === 'undefined') return BUILT_IN_ACTION_PRESETS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return BUILT_IN_ACTION_PRESETS;
    const custom = JSON.parse(raw) as ReusableActionPreset[];
    if (!Array.isArray(custom)) return BUILT_IN_ACTION_PRESETS;
    return [
      ...BUILT_IN_ACTION_PRESETS,
      ...custom.filter((p) => p && p.id && !p.isBuiltIn),
    ];
  } catch {
    return BUILT_IN_ACTION_PRESETS;
  }
}

export function saveCustomActionPreset(
  preset: ReusableActionPreset
): ReusableActionPreset[] {
  const all = loadActionLibrary();
  const customOnly = all.filter((p) => !p.isBuiltIn && p.id !== preset.id);
  const nextCustom = [{ ...preset, isBuiltIn: false }, ...customOnly];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextCustom));
    } catch {
      // Ignore storage quota errors
    }
  }
  return [...BUILT_IN_ACTION_PRESETS, ...nextCustom];
}

export function deleteCustomActionPreset(id: string): ReusableActionPreset[] {
  const all = loadActionLibrary();
  const remaining = all.filter((p) => !p.isBuiltIn && p.id !== id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
    } catch {
      // Ignore storage issues
    }
  }
  return [...BUILT_IN_ACTION_PRESETS, ...remaining];
}

export const GALILEE_JUDEA_REGION_PROFILE: SceneRegionProfile = {
  region: 'middle_east',
  era: 'ancient_historic',
  vegetationStyle: 'mediterranean_olive',
  waterFeature: 'none',
  skyMood: 'golden_warm',
  archaeologyMode: 'settlement_daily',
  soilTopOverride: '#A88E65',
  soilBottomOverride: '#6D573B',
  rockToneOverride: '#9C8D79',
  allowedSpecies: [
    'sheep',
    'goat',
    'donkey',
    'dove',
    'swallow',
    'stork',
    'egret',
    'crane',
    'heron',
    'kingfisher',
    'bee_eater',
    'sunbird',
    'sparrow',
    'eagle',
    'hawk',
    'owl',
    'gazelle',
    'ibex',
    'deer',
    'camel',
    'red_fox',
    'jackal',
    'rock_hyrax',
    'hare',
    'tortoise',
    'agama',
    'chameleon',
    'butterfly',
  ],
  climateSummary:
    'Sunlit first-century Galilee and Judea limestone hills, olive & fig groves, mud-brick courtyard villages, and Sea of Galilee shores.',
};

// Exported alias kept for module compatibility
export const EAST_AFRICA_WOODLAND_REGION_PROFILE: SceneRegionProfile =
  GALILEE_JUDEA_REGION_PROFILE;

function formatRange(startSec: number, endSec: number): string {
  const fmt = (sec: number) => {
    const s = Math.max(0, Math.round(sec));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  return `${fmt(startSec)}-${fmt(endSec)}`;
}

// ============================================================================
// STORY 4 (15:30 = 930s) — JOURNEYS THROUGH FIRST-CENTURY JUDEA & BETHANY
// ============================================================================

export const VIDEO_2_DEFAULT_STEPS: ComposerSceneStep[] = [
  {
    id: 'rev_judea_01_nazareth_dawn',
    presetId: 'nazareth_village_walk',
    title: '00:00–01:00 — Morning Steps in Nazareth',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.WALK_LOOK_AROUND,
    targetObject: 'nazareth_village',
    durationSec: 60,
    walkDistanceUnits: 5.5,
    itemCount: 0,
    cameraFraming: 'wide_establishing',
    expression: FacialExpression.THOUGHTFUL,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DAWN,
    narrationExcerpt:
      'In first-century Galilee, Nazareth rests along terraced limestone slopes above fertile valleys. As morning light warms the stone walls and clay water jars, Jesus walks past quiet village courtyards surrounded by olive trees and daily labor.',
    video3Meta: {
      actNumber: 1,
      actTitle: 'Galilean Morning',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['mary_mother', 'villager'],
      biblicalLocationLabel: 'Nazareth Village, Galilee',
      scriptureReference: 'Luke 2:51–52',
      accuracyBadge: 'Historical Context',
    },
  },
  {
    id: 'rev_judea_02_jordan_valley',
    presetId: 'jordan_baptism_bank',
    title: '01:00–02:05 — Down to the Jordan River',
    environment: EnvironmentId.RIVER_VALLEY,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'jordan_river',
    durationSec: 65,
    walkDistanceUnits: 4.5,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.DETERMINED,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'Descending from the green Galilean hills into the warm Jordan rift valley, crowds gather beside the reeds to hear John call the people to repentance. Here Jesus steps into the water before turning toward the wilderness beyond.',
    video3Meta: {
      actNumber: 2,
      actTitle: 'The Jordan Crossing',
      zone: 'riverbank',
      protagonistId: 'jesus',
      supportingCharacters: ['villager', 'peter'],
      biblicalLocationLabel: 'Jordan River Banks',
      scriptureReference: 'Mark 1:9–11',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_judea_03_wilderness_walk',
    presetId: 'judean_wilderness_prayer',
    title: '02:05–03:05 — Silence in the Judean Desert',
    environment: EnvironmentId.DESERT,
    actionMode: ActionMode.LOOK_HORIZON,
    targetObject: 'none',
    durationSec: 60,
    walkDistanceUnits: 5.0,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.DETERMINED,
    prop: PropType.SHEPHERD_STAFF,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'Between Jericho and Jerusalem stretches a stark limestone wilderness of wind-carved canyons and quiet ridge trails. Forty days of solitude unfold beneath open desert skies far from any settlement.',
    video3Meta: {
      actNumber: 3,
      actTitle: 'Judean Wilderness',
      zone: 'woodland_trail',
      protagonistId: 'jesus',
      supportingCharacters: [],
      biblicalLocationLabel: 'Judean Wilderness',
      scriptureReference: 'Matthew 4:1–11',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_judea_04_cana_courtyard',
    presetId: 'nazareth_village_walk',
    title: '03:05–04:10 — Stone Courtyard at Cana',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'nazareth_village',
    durationSec: 65,
    walkDistanceUnits: 3.8,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.HAPPY,
    prop: PropType.CLAY_JAR,
    timeOfDay: TimeOfDay.GOLDEN_HOUR,
    narrationExcerpt:
      'Back in the villages of Galilee, neighbors gather beneath stone arches and timber roofs for days of wedding celebration. Six large stone water jars stand beside the courtyard as Mary speaks quietly to her son.',
    video3Meta: {
      actNumber: 4,
      actTitle: 'Cana of Galilee',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['mary_mother', 'peter', 'john', 'villager'],
      biblicalLocationLabel: 'Cana Village Courtyard',
      scriptureReference: 'John 2:1–11',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_judea_05_synagogue_word',
    presetId: 'synagogue_scroll_reading',
    title: '04:10–05:15 — Unrolling the Scroll in Galilee',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'synagogue_hall',
    durationSec: 65,
    walkDistanceUnits: 2.4,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.CONFIDENT,
    prop: PropType.SCROLL,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'On the Sabbath day, townsfolk crowd onto stepped limestone benches inside the local synagogue. Taking the parchment scroll of Isaiah, Jesus reads words of liberty for the poor and quiet amazement fills the room.',
    video3Meta: {
      actNumber: 5,
      actTitle: 'Galilean Synagogue',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['pharisee', 'villager'],
      biblicalLocationLabel: 'Galilean Synagogue',
      scriptureReference: 'Luke 4:16–21',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_judea_06_capernaum_streets',
    presetId: 'capernaum_courtyard_healing',
    title: '05:15–06:20 — Basalt Courtyards of Capernaum',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'capernaum_village',
    durationSec: 65,
    walkDistanceUnits: 4.0,
    itemCount: 0,
    cameraFraming: 'gentle_tracking',
    expression: FacialExpression.HAPPY,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'Along the northern rim of the lake sits Capernaum, built from dark volcanic basalt stone and narrow shared courtyards. Word spreads through every doorway that a teacher brings both compassion and healing.',
    video3Meta: {
      actNumber: 6,
      actTitle: 'Capernaum Ministry',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'villager'],
      biblicalLocationLabel: 'Capernaum Village',
      scriptureReference: 'Mark 1:32–34',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_judea_07_galilee_shore_walk',
    presetId: 'watch_sea_birds_galilee',
    title: '06:20–07:20 — Morning Boats by Galilee',
    environment: EnvironmentId.RIVER_VALLEY,
    actionMode: ActionMode.OBSERVE_WILDLIFE,
    targetObject: 'galilee_boats',
    durationSec: 60,
    walkDistanceUnits: 4.4,
    itemCount: 0,
    cameraFraming: 'wide_establishing',
    expression: FacialExpression.CONFIDENT,
    prop: PropType.FISHING_NET,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'Down at the gravel beach, fishermen mend linen nets beside timber hulls after a long night on the water. Walking together with Simon Peter and John, Jesus turns an ordinary morning of toil into an enduring invitation.',
    video3Meta: {
      actNumber: 7,
      actTitle: 'Shores of Galilee',
      zone: 'riverbank',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john'],
      biblicalLocationLabel: 'Sea of Galilee Shore',
      scriptureReference: 'Luke 5:1–11',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_judea_08_hillside_olive_shade',
    presetId: 'rest_beside_olive_tree',
    title: '07:20–08:20 — Parables Under Olive Trees',
    environment: EnvironmentId.ANCIENT_FOREST,
    actionMode: ActionMode.REST_TREE,
    targetObject: 'none',
    durationSec: 60,
    walkDistanceUnits: 2.2,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.THOUGHTFUL,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.GOLDEN_HOUR,
    narrationExcerpt:
      'Resting beneath gnarled silver-green olive boughs along dusty hillside paths, Jesus speaks in unforgettable stories of seeds, yeast, lost sheep, and quiet mercy hidden within ordinary village life.',
    video3Meta: {
      actNumber: 8,
      actTitle: 'Hillside Parables',
      zone: 'clearing',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'villager'],
      biblicalLocationLabel: 'Galilean Hillside',
      scriptureReference: 'Matthew 13:1–9',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_judea_09_road_through_samaria',
    presetId: 'road_to_jerusalem_walk',
    title: '08:20–09:25 — Walking the Limestone Ridge Road',
    environment: EnvironmentId.ROCKY_WILDERNESS,
    actionMode: ActionMode.WALK_SLOW,
    targetObject: 'none',
    durationSec: 65,
    walkDistanceUnits: 6.2,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.DETERMINED,
    prop: PropType.SHEPHERD_STAFF,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'Day after day on foot, Jesus and his companions cross stony upland roads linking Galilee, Samaria, and Judea. Every mile passes terraced vineyards, stone watchtowers, and dry creek beds echoing with travelers’ footsteps.',
    video3Meta: {
      actNumber: 9,
      actTitle: 'Ridge Road to Judea',
      zone: 'woodland_trail',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'mary_magdalene'],
      biblicalLocationLabel: 'Samaria & Judean Ridge Road',
      scriptureReference: 'Luke 9:51–56',
      accuracyBadge: 'Historical Context',
    },
  },
  {
    id: 'rev_judea_10_jericho_oasis',
    presetId: 'jordan_baptism_bank',
    title: '09:25–10:25 — Passing Jericho Toward Bethany',
    environment: EnvironmentId.RIVER_VALLEY,
    actionMode: ActionMode.WALK_LOOK_AROUND,
    targetObject: 'jordan_river',
    durationSec: 60,
    walkDistanceUnits: 5.0,
    itemCount: 0,
    cameraFraming: 'gentle_tracking',
    expression: FacialExpression.HAPPY,
    prop: PropType.OLIVE_BRANCH,
    timeOfDay: TimeOfDay.GOLDEN_HOUR,
    narrationExcerpt:
      'Passing through shaded palm springs near ancient Jericho before beginning the steep climb up toward Jerusalem, Jesus notices those pushed to the edge of every crowd and calls them by name.',
    video3Meta: {
      actNumber: 10,
      actTitle: 'Jericho & the Ascent',
      zone: 'riverbank',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'villager'],
      biblicalLocationLabel: 'Jericho Road',
      scriptureReference: 'Luke 19:1–10',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_judea_11_bethany_martha',
    presetId: 'bethany_family_home',
    title: '10:25–11:30 — Hospitality in Bethany',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'bethany_house',
    durationSec: 65,
    walkDistanceUnits: 3.6,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.RELIEVED,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.GOLDEN_HOUR,
    narrationExcerpt:
      'Just across the Mount of Olives lies Bethany, where Martha, Mary, and Lazarus welcome Jesus into a peaceful limestone home. Away from the noise of crowds, quiet friendship sustains him along the road.',
    video3Meta: {
      actNumber: 11,
      actTitle: 'Home in Bethany',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['martha', 'lazarus', 'mary_magdalene'],
      biblicalLocationLabel: 'Bethany, Judea',
      scriptureReference: 'Luke 10:38–42',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_judea_12_lazarus_awakening',
    presetId: 'bethany_family_home',
    title: '11:30–12:35 — Tears and Promise at Bethany',
    environment: EnvironmentId.ROCKY_WILDERNESS,
    actionMode: ActionMode.LOOK_THOUGHTFUL,
    targetObject: 'bethany_house',
    durationSec: 65,
    walkDistanceUnits: 2.8,
    itemCount: 0,
    cameraFraming: 'slow_zoom',
    expression: FacialExpression.SAD,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DUSK,
    narrationExcerpt:
      'Returning to Bethany in sorrow after Lazarus dies, Jesus weeps openly beside grief-stricken sisters and villagers—showing that the Creator enters human mourning before calling new life out of darkness.',
    video3Meta: {
      actNumber: 12,
      actTitle: 'Lazarus of Bethany',
      zone: 'clearing',
      protagonistId: 'jesus',
      supportingCharacters: ['martha', 'mary_magdalene', 'lazarus', 'villager'],
      biblicalLocationLabel: 'Bethany Tomb & Village',
      scriptureReference: 'John 11:32–44',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_judea_13_olives_overlook',
    presetId: 'second_temple_courtyard',
    title: '12:35–13:35 — Beholding Jerusalem from the Ridge',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.LOOK_HORIZON,
    targetObject: 'jerusalem_temple',
    durationSec: 60,
    walkDistanceUnits: 4.0,
    itemCount: 0,
    cameraFraming: 'wide_establishing',
    expression: FacialExpression.THOUGHTFUL,
    prop: PropType.OLIVE_BRANCH,
    timeOfDay: TimeOfDay.GOLDEN_HOUR,
    narrationExcerpt:
      'Rounding the crest of the Mount of Olives, the gleaming limestone walls of the Second Temple rise across the Kidron Valley. With palm and olive branches strewn along the stones, the hour draws near.',
    video3Meta: {
      actNumber: 13,
      actTitle: 'Above the Holy City',
      zone: 'clearing',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'villager'],
      biblicalLocationLabel: 'Mount of Olives Overlook',
      scriptureReference: 'Luke 19:37–41',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_judea_14_evening_fellowship',
    presetId: 'upper_room_last_supper',
    title: '13:35–14:35 — Bread Shared in Evening Lampglow',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'upper_room',
    durationSec: 60,
    walkDistanceUnits: 2.2,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.THOUGHTFUL,
    prop: PropType.BREAD_LOAF,
    timeOfDay: TimeOfDay.FIRELIGHT,
    narrationExcerpt:
      'Inside a quiet candlelit upper stone chamber, Jesus breaks unleavened bread with his closest friends, leaving them a new commandment of humble service before stepping out into the night.',
    video3Meta: {
      actNumber: 14,
      actTitle: 'Evening Fellowship',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'judas'],
      biblicalLocationLabel: 'Jerusalem Upper Room',
      scriptureReference: 'John 13:1–15',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_judea_15_dawn_emmaus_hope',
    presetId: 'empty_tomb_sunrise',
    title: '14:35–15:30 — Walking Onward at Dawn',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'empty_tomb',
    durationSec: 55,
    walkDistanceUnits: 3.0,
    itemCount: 0,
    cameraFraming: 'pull_back_reveal',
    expression: FacialExpression.RELIEVED,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DAWN,
    narrationExcerpt:
      'At first light across the Judean garden hills, the stone has been rolled aside. Peace greets fearful hearts as a quiet morning walk opens a story stretching outward to the ends of the earth.',
    video3Meta: {
      actNumber: 15,
      actTitle: 'Resurrection Morning',
      zone: 'clearing',
      protagonistId: 'jesus',
      supportingCharacters: ['mary_magdalene', 'peter', 'john'],
      biblicalLocationLabel: 'Garden Tomb Outside Jerusalem',
      scriptureReference: 'Luke 24:13–35',
      accuracyBadge: 'Explicit Scripture',
    },
  },
];

export function composerStepsToPlan(
  steps: ComposerSceneStep[],
  options?: {
    title?: string;
    detectedPeriod?: string;
    primaryRegion?: string;
    archaeologicalSite?: string;
    activitySettings?: CharacterActivitySettings;
  }
): DocumentaryPlan {
  const safeSteps = steps.length > 0 ? steps : VIDEO_2_DEFAULT_STEPS;
  const actSettings: CharacterActivitySettings = {
    ...(options?.activitySettings ?? DEFAULT_CHARACTER_ACTIVITY_SETTINGS),
    fatigueEnabled: false,
  };

  let cursorSec = 0;
  const scenes: SceneConfig[] = [];
  const planningEntries: ScenePlanningEntry[] = [];

  safeSteps.forEach((step, idx) => {
    const startSec = cursorSec;
    const endSec = startSec + Math.max(4, step.durationSec);
    cursorSec = endSec;

    const sceneId = `scene_${idx + 1}_${step.id}`;
    const stepTimeOfDay = step.timeOfDay ?? TimeOfDay.DAYLIGHT;
    const isWilderness =
      step.environment === EnvironmentId.DESERT ||
      step.environment === EnvironmentId.ROCKY_WILDERNESS;
    const hasWater =
      step.environment === EnvironmentId.RIVER_VALLEY ||
      step.targetObject === 'galilee_boats' ||
      step.targetObject === 'jordan_river';

    const stepAllowedSpecies: WildlifeSpecies[] = hasWater
      ? [
          'stork',
          'heron',
          'egret',
          'crane',
          'kingfisher',
          'dove',
          'swallow',
          'terrapin',
          'frog',
          'deer',
          'wild_boar',
          'dragonfly',
        ]
      : isWilderness
        ? [
            'ibex',
            'goat',
            'gazelle',
            'camel',
            'rock_hyrax',
            'vulture',
            'falcon',
            'eagle',
            'red_fox',
            'jackal',
            'striped_hyena',
            'agama',
            'tortoise',
            'scorpion',
          ]
        : [
            'sheep',
            'goat',
            'donkey',
            'dove',
            'swallow',
            'sparrow',
            'stork',
            'egret',
            'bee_eater',
            'sunbird',
            'eagle',
            'hawk',
            'gazelle',
            'red_fox',
            'hare',
            'tortoise',
            'chameleon',
            'butterfly',
          ];

    const stepSkyMood =
      stepTimeOfDay === TimeOfDay.FIRELIGHT
        ? 'firelight'
        : stepTimeOfDay === TimeOfDay.DAWN
          ? 'dawn_cool'
          : stepTimeOfDay === TimeOfDay.DUSK
            ? 'dusk_cool'
            : 'golden_warm';

    const regionProfile: SceneRegionProfile = {
      ...GALILEE_JUDEA_REGION_PROFILE,
      vegetationStyle: isWilderness ? 'arid_scrub' : 'mediterranean_olive',
      waterFeature:
        step.targetObject === 'galilee_boats'
          ? 'lake'
          : hasWater
            ? 'river'
            : 'none',
      skyMood: stepSkyMood,
      allowedSpecies: stepAllowedSpecies,
      archaeologyMode:
        step.targetObject === 'empty_tomb' || step.targetObject === 'golgotha_hill'
          ? 'burial_reconstruction'
          : 'settlement_daily',
    };

    const locationLabel =
      step.video3Meta?.biblicalLocationLabel ||
      options?.primaryRegion ||
      'First-Century Judea & Galilee';
    const scriptureRef = step.video3Meta?.scriptureReference || 'Canonical Gospels';
    const badge = step.video3Meta?.accuracyBadge ?? 'Explicit Scripture';
    const dramatizationLevel =
      badge === 'Explicit Scripture'
        ? 'explicit_scripture'
        : badge === 'Historical Context'
          ? 'historical_context'
          : badge === 'Hypothetical Interpretation'
            ? 'hypothetical_interpretation'
            : 'creative_dramatization';

    const planningEntry: ScenePlanningEntry = {
      sceneNumber: idx + 1,
      sceneId,
      narration: step.narrationExcerpt || step.title,
      timeRangeLabel: formatRange(startSec, endSec),
      historicalPeriod: options?.detectedPeriod ?? 'First-Century Judea & Galilee (c. 4 BC – 33 AD)',
      geographicLocation: locationLabel,
      selectedEnvironment: regionProfile.climateSummary ?? locationLabel,
      terrainAndVegetation: isWilderness
        ? 'Dry Judean limestone slopes, dusty ridge paths, and desert scrub.'
        : hasWater
          ? 'Pebbled shoreline, Jordan reeds, wooden boats, and terraced olive hills.'
          : 'First-century limestone walls, stone courtyards, olive & fig groves, and village trails.',
      selectedAnimalSpecies: stepAllowedSpecies.slice(0, 5).map((id) => getSpeciesSpec(id).label),
      animalBehaviors: hasWater
        ? 'White storks, herons, and kingfishers foraging along reeds while fallow deer and doves move along the shore.'
        : isWilderness
          ? 'Nubian ibex, mountain goats, rock hyraxes, and desert raptors navigating limestone crags and wadis.'
          : 'Awassi sheep, Syrian goats, donkeys, doves, and swallows moving gently across olive hills and village paths.',
      weatherAndLighting:
        stepTimeOfDay === TimeOfDay.FIRELIGHT
          ? 'Warm oil-lamp & ember glow against evening darkness'
          : stepTimeOfDay === TimeOfDay.DAWN
            ? 'Soft golden sunrise breaking over Judean hills'
            : stepTimeOfDay === TimeOfDay.DUSK
              ? 'Solemn deepening twilight across ancient stone ridges'
              : 'Sunlit first-century Mediterranean & Galilean daylight',
      mainCharacterActivity: step.title,
      cameraComposition: step.cameraFraming,
      environmentalTransition:
        step.video3Meta?.shotNote ??
        (idx === 0
          ? `Establishes ${locationLabel} in the ancient biblical world`
          : `Continuous narrative journey arriving at ${locationLabel}`),
      historicalAccuracyNotes: {
        tier:
          dramatizationLevel === 'explicit_scripture'
            ? 'A_documented_evidence'
            : 'B_scientific_reconstruction',
        documentedEvidence: [
          `${scriptureRef} (${badge}) — anchored in first-century Judean & Galilean historical context.`,
        ],
        reconstructionNotes: [
          `Architecture, props (${step.prop}), and landscape reflect first-century Judea & Galilee without modern anachronisms.`,
        ],
        artisticInterpretation: [
          step.video3Meta?.actTitle ??
            'Visual choreography expresses gospel posture, emotion, and reverence while maintaining strict character consistency.',
        ],
      },
      reasonForSelection: `${locationLabel} — ${scriptureRef} (${badge})`,
      visualPrompt: `REVELORA 2D crisp-ink cartoon style set in ${locationLabel}`,
      animationPrompt: step.title,
      settingContext: regionProfile.archaeologyMode,
      worldRegion: 'middle_east',
      historicalEra: 'ancient_historic',
      biblicalReference: scriptureRef,
      dramatizationLevel,
    };

    const isBiblicalAnchor = BIBLICAL_TARGET_OBJECTS.has(step.targetObject);
    const hasGathering = isBiblicalAnchor || Boolean(step.foodKind);

    const scene: SceneConfig = {
      id: sceneId,
      title: step.title,
      environment: step.environment,
      regionProfile,
      planningEntry,
      protagonistId: step.video3Meta?.protagonistId ?? 'jesus',
      supportingCharacters: step.video3Meta?.supportingCharacters ?? ['peter', 'john'],
      supportingCharacterConfigs: step.video3Meta?.supportingCharacterConfigs,
      durationSec: Math.max(4, step.durationSec),
      actionMode: step.actionMode,
      cameraFraming: step.cameraFraming,
      worldSeed: 7420 + idx * 13,
      expression: step.expression,
      gait:
        step.actionMode === ActionMode.LOOK_THOUGHTFUL || step.targetObject === 'golgotha_hill'
          ? GaitStyle.CAUTIOUS
          : GaitStyle.NATURAL,
      prop: step.prop,
      walkSpeed: 0.82,
      direction: WalkDirection.RIGHT,
      timeOfDay: stepTimeOfDay,
      weather: isWilderness ? WeatherType.DUST : WeatherType.CLEAR,
      weatherIntensity: isWilderness ? 0.2 : 0.1,
      characterScale: 1.0,
      cameraZoom: 1.0,
      naturalBlinking: true,
      hairPhysics: true,
      parchmentGrain: 0.14,
      boilEnabled: true,
      boilIntensity: 0.32,
      boilFps: 60,
      boilTarget: BoilTarget.CHARACTER_INK,
      narrationExcerpt: step.narrationExcerpt,
      activitySettings: actSettings,
      video3Meta: step.video3Meta,
      gathering: hasGathering
        ? {
            reusableActionId: step.presetId,
            targetObject: step.targetObject,
            foodKind: step.foodKind,
            walkDistanceUnits: step.walkDistanceUnits,
            itemCount: step.itemCount,
            requiresDiggingStick: step.requiresDiggingStick,
            putsBasketDown: step.putsBasketDown,
            showcaseCloseUpSec: step.showcaseCloseUpSec,
            hasHuntingSpear: false,
          }
        : undefined,
    };

    scenes.push(scene);
    planningEntries.push(planningEntry);
  });

  const fullNarration = safeSteps
    .map((s) => s.narrationExcerpt)
    .filter(Boolean)
    .join('\n\n');

  return {
    rawScript: fullNarration,
    charCount: fullNarration.length,
    wordCount: fullNarration.trim() ? fullNarration.trim().split(/\s+/).length : 0,
    estimatedNarrationSec: cursorSec,
    targetDurationMinutes: cursorSec / 60,
    effectiveDurationSec: cursorSec,
    environmentMode: 'manual',
    environment: safeSteps[0]?.environment ?? EnvironmentId.GRASSLANDS,
    customEnvironmentDescription:
      'First-century Judea & Galilee historical biblical environments (Nazareth, Capernaum, Sea of Galilee, Jordan River, Jerusalem, Bethany, Gethsemane, and the Garden Tomb).',
    weather: WeatherType.CLEAR,
    timeOfDay: safeSteps[0]?.timeOfDay ?? TimeOfDay.GOLDEN_HOUR,
    activitySettings: actSettings,
    segments: safeSteps.map((s, idx) => {
      const startSec = safeSteps
        .slice(0, idx)
        .reduce((acc, prev) => acc + Math.max(4, prev.durationSec), 0);
      const endSec = startSec + Math.max(4, s.durationSec);
      const text = s.narrationExcerpt || s.title;
      return {
        index: idx,
        text,
        wordCount: text.split(/\s+/).length,
        charCount: text.length,
        startSec,
        endSec,
        actionMode: s.actionMode,
        cameraFraming: s.cameraFraming,
      };
    }),
    scenes,
    planningDocument: {
      summary: {
        detectedPeriod: options?.detectedPeriod ?? 'First-Century Judea & Galilee (c. 4 BC – 33 AD)',
        primaryRegion: options?.primaryRegion ?? 'First-Century Judea & Galilee',
        archaeologicalSite:
          options?.archaeologicalSite ?? 'REVELORA — Animated Bible Stories',
        climateSummary: GALILEE_JUDEA_REGION_PROFILE.climateSummary ?? '',
        keyTransitions: safeSteps.map((s) => s.title),
        evidenceOverview:
          'Canonical Gospel sequence rendered across historical first-century villages, synagogues, the Sea of Galilee, Second Temple courts, and Jerusalem.',
        analysisSource: 'script_engine',
      },
      scenes: planningEntries,
      generatedAtIso: new Date().toISOString(),
    },
    generatedAtIso: new Date().toISOString(),
  };
}

export function buildVideo2GatheringPlan(): DocumentaryPlan {
  return composerStepsToPlan(VIDEO_2_DEFAULT_STEPS, {
    title: 'Journeys Through First-Century Judea & Bethany',
    archaeologicalSite: 'Journeys Through First-Century Judea & Bethany (15:30)',
  });
}

// ============================================================================
// STORY 3 (16:00 = 960s) — JERUSALEM, THE TEMPLE & THE UPPER ROOM
// ============================================================================

export const VIDEO_3_TARGET_RUNTIME_SEC = 960;
export const VIDEO_3_MAX_RUNTIME_SEC = 1800;

export function fitVideo3StepsToTargetDuration(
  steps: ComposerSceneStep[],
  targetSec = VIDEO_3_TARGET_RUNTIME_SEC
): ComposerSceneStep[] {
  if (steps.length === 0) return steps;
  const clampedTarget = Math.min(
    VIDEO_3_MAX_RUNTIME_SEC,
    Math.max(steps.length * 4, Math.round(targetSec))
  );
  const currentTotal = steps.reduce((acc, s) => acc + Math.max(4, s.durationSec), 0);
  if (currentTotal <= 0) return steps;

  const rawDurations = steps.map((s) =>
    Math.max(4, (Math.max(4, s.durationSec) / currentTotal) * clampedTarget)
  );
  const rounded = rawDurations.map((d) => Math.max(4, Math.round(d)));
  let diff = clampedTarget - rounded.reduce((a, b) => a + b, 0);

  const order = rounded
    .map((dur, idx) => ({ dur, idx }))
    .sort((a, b) => b.dur - a.dur);
  let cursor = 0;
  let guard = 0;
  while (diff !== 0 && guard < 1500) {
    const idx = order[cursor % order.length].idx;
    if (diff > 0) {
      rounded[idx] += 1;
      diff -= 1;
    } else if (rounded[idx] > 4) {
      rounded[idx] -= 1;
      diff += 1;
    }
    cursor += 1;
    guard += 1;
  }

  return steps.map((s, i) => ({ ...s, durationSec: rounded[i] }));
}

export const VIDEO_3_DEFAULT_STEPS: ComposerSceneStep[] = [
  {
    id: 'rev_jerusalem_01_bethany_climb',
    presetId: 'bethany_family_home',
    title: 'Part 1 — Morning Departure From Bethany (0:00–1:00)',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.WALK_LOOK_AROUND,
    targetObject: 'bethany_house',
    durationSec: 60,
    walkDistanceUnits: 4.5,
    itemCount: 0,
    cameraFraming: 'wide_establishing',
    expression: FacialExpression.DETERMINED,
    prop: PropType.OLIVE_BRANCH,
    timeOfDay: TimeOfDay.DAWN,
    narrationExcerpt:
      'As Passover week fills every road into Judea with pilgrims, Jesus sets out at daybreak from Bethany on the eastern slope of the Mount of Olives. Peter and John walk close beside him as Jerusalem awaits across the ridge.',
    video3Meta: {
      actNumber: 1,
      actTitle: 'Leaving Bethany',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'martha'],
      biblicalLocationLabel: 'Bethany & Mount of Olives',
      scriptureReference: 'Mark 11:1–10',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jerusalem_02_mount_olives_descent',
    presetId: 'road_to_jerusalem_walk',
    title: 'Part 2 — Descent Past the Mount of Olives (1:00–2:00)',
    environment: EnvironmentId.ANCIENT_FOREST,
    actionMode: ActionMode.LOOK_HORIZON,
    targetObject: 'gethsemane_grove',
    durationSec: 60,
    walkDistanceUnits: 4.0,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.THOUGHTFUL,
    prop: PropType.OLIVE_BRANCH,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'Below ancient silver-green olive orchards stands the Kidron Valley, where voices rise in praise as pilgrims lay cloaks and leafy branches along the white limestone track.',
    video3Meta: {
      actNumber: 2,
      actTitle: 'Triumphal Entry',
      zone: 'woodland_trail',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'villager'],
      biblicalLocationLabel: 'Mount of Olives Slope',
      scriptureReference: 'Luke 19:37–44',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jerusalem_03_temple_gate_entry',
    presetId: 'second_temple_courtyard',
    title: 'Part 3 — Into the Second Temple Courtyard (2:00–3:05)',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'jerusalem_temple',
    durationSec: 65,
    walkDistanceUnits: 5.0,
    itemCount: 0,
    cameraFraming: 'wide_establishing',
    expression: FacialExpression.ALERT,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'Stepping beneath towering Herodian stone colonnades, Jesus enters the Outer Court of the Second Temple. The clinking of silver coins and crowded animal pens drown out quiet prayer among the nations.',
    video3Meta: {
      actNumber: 3,
      actTitle: 'Second Temple Courtyard',
      zone: 'clearing',
      protagonistId: 'jesus',
      supportingCharacters: ['pharisee', 'villager', 'peter'],
      biblicalLocationLabel: 'Second Temple Courtyard, Jerusalem',
      scriptureReference: 'Mark 11:15–17',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jerusalem_04_temple_teaching',
    presetId: 'second_temple_courtyard',
    title: 'Part 4 — Daily Teaching Beneath Solomon’s Colonnade (3:05–4:10)',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'jerusalem_temple',
    durationSec: 65,
    walkDistanceUnits: 3.5,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.CONFIDENT,
    prop: PropType.SCROLL,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'Day after day, Jesus returns to teach openly beneath the shaded pillars of the Temple courtyard. Scribes and elders press forward with testing questions while common listeners hang on every word.',
    video3Meta: {
      actNumber: 4,
      actTitle: 'Teaching in the Temple',
      zone: 'clearing',
      protagonistId: 'jesus',
      supportingCharacters: ['pharisee', 'john', 'villager'],
      biblicalLocationLabel: 'Second Temple Colonnade',
      scriptureReference: 'Luke 20:1–26',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jerusalem_05_widow_offering',
    presetId: 'second_temple_courtyard',
    title: 'Part 5 — Watching the Poor Widow’s Coins (4:10–5:05)',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.OBSERVE_WILDLIFE,
    targetObject: 'jerusalem_temple',
    durationSec: 55,
    walkDistanceUnits: 2.5,
    itemCount: 0,
    cameraFraming: 'slow_zoom',
    expression: FacialExpression.THOUGHTFUL,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.GOLDEN_HOUR,
    narrationExcerpt:
      'Beside the Temple treasury, Jesus notices wealthy elders pouring in surplus gold—and then points his disciples toward a lone widow dropping in two small bronze coins, everything she had to live on.',
    video3Meta: {
      actNumber: 5,
      actTitle: 'The Widow’s Two Coins',
      zone: 'clearing',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'villager'],
      biblicalLocationLabel: 'Temple Treasury, Jerusalem',
      scriptureReference: 'Mark 12:41–44',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jerusalem_06_bethany_evening',
    presetId: 'bethany_family_home',
    title: 'Part 6 — Evening Anointing at Bethany (5:05–6:05)',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'bethany_house',
    durationSec: 60,
    walkDistanceUnits: 3.2,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.SAD,
    prop: PropType.CLAY_JAR,
    timeOfDay: TimeOfDay.GOLDEN_HOUR,
    narrationExcerpt:
      'Returning across the ridge to Bethany at dusk, Mary breaks open an alabaster jar of costly spikenard ointment. Quiet devotion fills the stone house while shadows lengthen over Judas Iscariot.',
    video3Meta: {
      actNumber: 6,
      actTitle: 'Anointing in Bethany',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['mary_magdalene', 'judas', 'martha'],
      biblicalLocationLabel: 'Bethany Guest Table',
      scriptureReference: 'John 12:1–8',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jerusalem_07_passover_preparations',
    presetId: 'nazareth_village_walk',
    title: 'Part 7 — Narrow Streets of Jerusalem at Passover (6:05–7:05)',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.WALK_LOOK_AROUND,
    targetObject: 'nazareth_village',
    durationSec: 60,
    walkDistanceUnits: 5.5,
    itemCount: 0,
    cameraFraming: 'gentle_tracking',
    expression: FacialExpression.THOUGHTFUL,
    prop: PropType.CLAY_JAR,
    timeOfDay: TimeOfDay.GOLDEN_HOUR,
    narrationExcerpt:
      'Following a man carrying a clay jar of water through the terraced alleys of the Upper City, Peter and John prepare a quiet guest chamber for the Passover meal.',
    video3Meta: {
      actNumber: 7,
      actTitle: 'Passover Preparations',
      zone: 'woodland_trail',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john'],
      biblicalLocationLabel: 'Jerusalem Narrow Streets',
      scriptureReference: 'Luke 22:7–13',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jerusalem_08_upper_room_washing',
    presetId: 'upper_room_last_supper',
    title: 'Part 8 — Humble Service in the Upper Room (7:05–8:05)',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'upper_room',
    durationSec: 60,
    walkDistanceUnits: 2.0,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.HAPPY,
    prop: PropType.CLAY_JAR,
    timeOfDay: TimeOfDay.FIRELIGHT,
    narrationExcerpt:
      'Warm oil lamps illuminate white stone arches inside the Upper Room. Rising from the supper, Jesus pours water into a basin and teaches the disciples that true greatness is found in servant love.',
    video3Meta: {
      actNumber: 8,
      actTitle: 'Servant Leader',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'judas'],
      biblicalLocationLabel: 'Jerusalem Upper Room',
      scriptureReference: 'John 13:4–17',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jerusalem_09_upper_room_bread',
    presetId: 'upper_room_last_supper',
    title: 'Part 9 — The Bread and the New Covenant (8:05–9:15)',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'upper_room',
    durationSec: 70,
    walkDistanceUnits: 2.0,
    itemCount: 0,
    cameraFraming: 'slow_zoom',
    expression: FacialExpression.THOUGHTFUL,
    prop: PropType.BREAD_LOAF,
    timeOfDay: TimeOfDay.FIRELIGHT,
    narrationExcerpt:
      'Taking unleavened bread and lifting the cup in thanksgiving, Jesus tells the disciples his body and blood seal a new covenant of forgiveness—even as Judas slips quietly into the Jerusalem night.',
    video3Meta: {
      actNumber: 9,
      actTitle: 'The Last Supper',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'judas'],
      biblicalLocationLabel: 'Jerusalem Upper Room',
      scriptureReference: 'Luke 22:14–23',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jerusalem_10_kidron_walk',
    presetId: 'road_to_jerusalem_walk',
    title: 'Part 10 — Crossing the Kidron Brook by Night (9:15–10:15)',
    environment: EnvironmentId.ANCIENT_FOREST,
    actionMode: ActionMode.WALK_SLOW,
    targetObject: 'gethsemane_grove',
    durationSec: 60,
    walkDistanceUnits: 4.5,
    itemCount: 0,
    cameraFraming: 'gentle_tracking',
    expression: FacialExpression.SAD,
    prop: PropType.OIL_LAMP,
    timeOfDay: TimeOfDay.FIRELIGHT,
    narrationExcerpt:
      'Singing a Passover psalm together, Jesus and the eleven descend stone steps outside the city wall, cross the dry Kidron ravine under Passover moonlight, and enter an ancient olive press garden.',
    video3Meta: {
      actNumber: 10,
      actTitle: 'Crossing the Kidron',
      zone: 'woodland_trail',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john'],
      biblicalLocationLabel: 'Kidron Valley & Olive Garden',
      scriptureReference: 'John 18:1–2',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jerusalem_11_gethsemane_agony',
    presetId: 'gethsemane_olive_prayer',
    title: 'Part 11 — Prayer Beneath Ancient Olive Trees (10:15–11:20)',
    environment: EnvironmentId.ANCIENT_FOREST,
    actionMode: ActionMode.LOOK_THOUGHTFUL,
    targetObject: 'gethsemane_grove',
    durationSec: 65,
    walkDistanceUnits: 2.2,
    itemCount: 0,
    cameraFraming: 'slow_zoom',
    expression: FacialExpression.SAD,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.FIRELIGHT,
    narrationExcerpt:
      'Beneath gnarled olive trunks at Gethsemane, Jesus withdraws a stone’s throw from Peter and John. In deep anguish he prays: Father, not my will, but yours be done.',
    video3Meta: {
      actNumber: 11,
      actTitle: 'Gethsemane Vigil',
      zone: 'clearing',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john'],
      biblicalLocationLabel: 'Garden of Gethsemane',
      scriptureReference: 'Luke 22:39–46',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jerusalem_12_gethsemane_torches',
    presetId: 'gethsemane_olive_prayer',
    title: 'Part 12 — Torches Through the Olive Grove (11:20–12:20)',
    environment: EnvironmentId.ANCIENT_FOREST,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'gethsemane_grove',
    durationSec: 60,
    walkDistanceUnits: 2.4,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.DETERMINED,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.FIRELIGHT,
    narrationExcerpt:
      'Flickering torches wind up from Jerusalem led by Judas Iscariot alongside Temple guards and Roman soldiers. Calmly stepping forward in peace, Jesus surrenders himself without resistance.',
    video3Meta: {
      actNumber: 12,
      actTitle: 'Arrest in Gethsemane',
      zone: 'clearing',
      protagonistId: 'jesus',
      supportingCharacters: ['judas', 'roman_soldier', 'peter', 'pharisee'],
      biblicalLocationLabel: 'Garden of Gethsemane',
      scriptureReference: 'John 18:3–12',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jerusalem_13_courtyard_denial',
    presetId: 'second_temple_courtyard',
    title: 'Part 13 — High Priest Courtyard Before Dawn (12:20–13:15)',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'jerusalem_temple',
    durationSec: 55,
    walkDistanceUnits: 2.8,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.SAD,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.FIRELIGHT,
    narrationExcerpt:
      'Before the rooster crows across Jerusalem’s cold courtyard stones, Jesus is questioned by religious leaders while Peter weeps bitterly outside beside the charcoal fire.',
    video3Meta: {
      actNumber: 13,
      actTitle: 'Before the Sanhedrin',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['pharisee', 'peter', 'roman_soldier'],
      biblicalLocationLabel: 'Jerusalem High Priest Courtyard',
      scriptureReference: 'Luke 22:54–62',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jerusalem_14_via_dolorosa',
    presetId: 'golgotha_hillside',
    title: 'Part 14 — Outside the Gate to Golgotha (13:15–14:15)',
    environment: EnvironmentId.ROCKY_WILDERNESS,
    actionMode: ActionMode.WALK_SLOW,
    targetObject: 'golgotha_hill',
    durationSec: 60,
    walkDistanceUnits: 4.5,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.SAD,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DUSK,
    narrationExcerpt:
      'Led outside the ancient limestone city gate under Roman guard, Jesus walks toward the hillside of Golgotha while Mary his mother, John, and faithful Galilean women stand close in grief.',
    video3Meta: {
      actNumber: 14,
      actTitle: 'Golgotha Outside Jerusalem',
      zone: 'woodland_trail',
      protagonistId: 'jesus',
      supportingCharacters: ['roman_soldier', 'mary_mother', 'mary_magdalene', 'john'],
      biblicalLocationLabel: 'Golgotha, Outside Jerusalem',
      scriptureReference: 'John 19:17–27',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jerusalem_15_tomb_garden_dawn',
    presetId: 'empty_tomb_sunrise',
    title: 'Part 15 — Third-Day Sunrise at the Tomb (14:15–15:10)',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'empty_tomb',
    durationSec: 55,
    walkDistanceUnits: 2.8,
    itemCount: 0,
    cameraFraming: 'pull_back_reveal',
    expression: FacialExpression.RELIEVED,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DAWN,
    narrationExcerpt:
      'On the first day of the week at early dawn, Mary Magdalene arrives at the quiet limestone garden tomb—and finds the heavy circular stone rolled clear and the risen Jesus standing in sunrise light.',
    video3Meta: {
      actNumber: 15,
      actTitle: 'The Empty Tomb',
      zone: 'clearing',
      protagonistId: 'jesus',
      supportingCharacters: ['mary_magdalene', 'peter', 'john'],
      biblicalLocationLabel: 'Garden Tomb Outside Jerusalem',
      scriptureReference: 'John 20:1–18',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jerusalem_16_peace_to_disciples',
    presetId: 'upper_room_last_supper',
    title: 'Part 16 — Peace Be With You (15:10–16:00)',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.LOOK_HORIZON,
    targetObject: 'upper_room',
    durationSec: 50,
    walkDistanceUnits: 2.5,
    itemCount: 0,
    cameraFraming: 'wide_establishing',
    expression: FacialExpression.HAPPY,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.GOLDEN_HOUR,
    narrationExcerpt:
      'Gathered once more behind stone walls, fearful disciples recognize his voice, his scars, and his greeting of peace—commissioning them from Jerusalem out into the whole ancient world.',
    video3Meta: {
      actNumber: 16,
      actTitle: 'Living Witness',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'mary_magdalene'],
      biblicalLocationLabel: 'Jerusalem Upper Room',
      scriptureReference: 'John 20:19–22',
      accuracyBadge: 'Explicit Scripture',
    },
  },
];

export const VIDEO_3_DEFAULT_NARRATION: string = VIDEO_3_DEFAULT_STEPS.map(
  (s) => s.narrationExcerpt || ''
)
  .filter(Boolean)
  .join('\n\n');

export function syncNarrationTextToVideo3Steps(
  narrationText: string,
  steps: ComposerSceneStep[],
  masterDurationSec?: number
): ComposerSceneStep[] {
  const clean = narrationText.trim();
  if (steps.length === 0) return steps;

  let syncedSteps = steps;
  if (clean) {
    const minuteSections = new Map<number, string>();
    const minuteHeaderRegex =
      /(?:^|\n)\s*(?:#{1,4}\s*)?(?:Minute|Part)\s+(\d{1,2})\b[^\n]*\n([\s\S]*?)(?=(?:\n\s*(?:#{1,4}\s*)?(?:Minute|Part)\s+\d{1,2}\b)|$)/gi;
    let mMatch: RegExpExecArray | null;
    while ((mMatch = minuteHeaderRegex.exec(clean)) !== null) {
      const mNum = Number(mMatch[1]);
      const body = mMatch[2]
        .replace(/^\s*[-*•]\s*/gm, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (mNum >= 1 && mNum <= steps.length && body.length > 0) {
        minuteSections.set(mNum, body);
      }
    }

    if (minuteSections.size >= Math.min(steps.length, 6)) {
      syncedSteps = steps.map((step, idx) => ({
        ...step,
        narrationExcerpt: minuteSections.get(idx + 1) || step.narrationExcerpt || '',
      }));
    } else {
      const paragraphs = clean
        .split(/\n+/)
        .map((p) => p.trim())
        .filter(Boolean);

      let units: string[] = [];
      if (paragraphs.length >= steps.length) {
        units = paragraphs;
      } else {
        for (const para of paragraphs) {
          const sentences = para.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g);
          if (sentences && sentences.length > 0) {
            units.push(...sentences.map((s) => s.trim()).filter(Boolean));
          } else {
            units.push(para);
          }
        }
      }

      if (units.length > 0) {
        const totalUnits = units.length;
        const totalDur = steps.reduce((acc, s) => acc + Math.max(4, s.durationSec), 0);
        let unitCursor = 0;

        syncedSteps = steps.map((step, idx) => {
          if (idx === steps.length - 1) {
            const rest = units.slice(unitCursor).join(' ');
            return { ...step, narrationExcerpt: rest || step.narrationExcerpt };
          }
          const remainingUnits = totalUnits - unitCursor;
          const remainingSteps = steps.length - idx;
          if (remainingUnits <= 0) {
            return { ...step, narrationExcerpt: '' };
          }
          const idealCount = Math.max(
            1,
            Math.round((Math.max(4, step.durationSec) / Math.max(1, totalDur)) * totalUnits)
          );
          const takeCount = Math.min(
            idealCount,
            Math.max(1, remainingUnits - (remainingSteps - 1))
          );
          const slice = units.slice(unitCursor, unitCursor + takeCount).join(' ');
          unitCursor += takeCount;
          return { ...step, narrationExcerpt: slice };
        });
      }
    }
  }

  if (typeof masterDurationSec === 'number' && masterDurationSec > 0) {
    const weightedSteps = syncedSteps.map((s) => {
      const wc = Math.max(
        6,
        (s.narrationExcerpt || '').trim().split(/\s+/).filter(Boolean).length
      );
      return { ...s, durationSec: wc };
    });
    return fitVideo3StepsToTargetDuration(weightedSteps, masterDurationSec);
  }

  return syncedSteps;
}

export function buildVideo3NoToiletsPlan(options?: {
  customNarration?: string;
  steps?: ComposerSceneStep[];
  targetDurationSec?: number;
}): DocumentaryPlan {
  const baseSteps = options?.steps ?? VIDEO_3_DEFAULT_STEPS;
  const syncedSteps =
    (options?.customNarration && options.customNarration.trim().length > 0) ||
    typeof options?.targetDurationSec === 'number'
      ? syncNarrationTextToVideo3Steps(
          options?.customNarration ?? '',
          baseSteps,
          options?.targetDurationSec
        )
      : baseSteps;

  return composerStepsToPlan(syncedSteps, {
    title: 'Jerusalem, the Temple & the Upper Room',
    detectedPeriod: 'First-Century Jerusalem & Second Temple Era (c. 30–33 AD)',
    primaryRegion: 'First-Century Jerusalem & Mount of Olives',
    archaeologicalSite: 'Jerusalem, the Temple & the Upper Room (16:00)',
  });
}

export function presetToComposerStep(
  preset: ReusableActionPreset,
  overrides?: Partial<ComposerSceneStep>
): ComposerSceneStep {
  return {
    id: `step_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    presetId: preset.id,
    title: preset.name,
    environment: preset.environment,
    actionMode: preset.actionMode,
    targetObject: preset.targetObject,
    foodKind: preset.foodKind,
    durationSec: preset.defaultDurationSec,
    walkDistanceUnits: preset.walkDistanceUnits,
    itemCount: preset.itemCount,
    cameraFraming: preset.cameraFraming,
    expression: preset.expression,
    prop: preset.prop,
    requiresDiggingStick: preset.requiresDiggingStick,
    putsBasketDown: preset.putsBasketDown,
    video3Meta: {
      protagonistId: preset.characterId === 'stone_age_woman' ? 'jesus' : preset.characterId,
      supportingCharacters: ['peter', 'john'],
    },
    ...overrides,
  };
}

// ============================================================================
// STORY 2 (16:00 = 960s) — MIRACLES BY THE SEA OF GALILEE
// ============================================================================

export const VIDEO_4_TARGET_RUNTIME_SEC = 960;
export const VIDEO_4_MAX_RUNTIME_SEC = 1800;

export function fitVideo4StepsToTargetDuration(
  steps: ComposerSceneStep[],
  targetSec = VIDEO_4_TARGET_RUNTIME_SEC
): ComposerSceneStep[] {
  if (steps.length === 0) return steps;
  const clampedTarget = Math.min(
    VIDEO_4_MAX_RUNTIME_SEC,
    Math.max(steps.length * 4, Math.round(targetSec))
  );
  const currentTotal = steps.reduce((acc, s) => acc + Math.max(4, s.durationSec), 0);
  if (currentTotal <= 0) return steps;

  const rawDurations = steps.map((s) =>
    Math.max(4, (Math.max(4, s.durationSec) / currentTotal) * clampedTarget)
  );
  const rounded = rawDurations.map((d) => Math.max(4, Math.round(d)));
  let diff = clampedTarget - rounded.reduce((a, b) => a + b, 0);

  const order = rounded
    .map((dur, idx) => ({ dur, idx }))
    .sort((a, b) => b.dur - a.dur);
  let cursor = 0;
  let guard = 0;
  while (diff !== 0 && guard < 1500) {
    const idx = order[cursor % order.length].idx;
    if (diff > 0) {
      rounded[idx] += 1;
      diff -= 1;
    } else if (rounded[idx] > 4) {
      rounded[idx] -= 1;
      diff += 1;
    }
    cursor += 1;
    guard += 1;
  }
  return steps.map((s, i) => ({ ...s, durationSec: rounded[i] }));
}

export const VIDEO_4_DEFAULT_STEPS: ComposerSceneStep[] = [
  {
    id: 'rev_galilee_01_morning_shore',
    presetId: 'galilee_shore_calling',
    title: '00:00–01:00 — First Light Across the Sea of Galilee',
    environment: EnvironmentId.RIVER_VALLEY,
    actionMode: ActionMode.WALK_SLOW,
    targetObject: 'galilee_boats',
    durationSec: 60,
    walkDistanceUnits: 5.0,
    itemCount: 0,
    cameraFraming: 'wide_establishing',
    expression: FacialExpression.THOUGHTFUL,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DAWN,
    narrationExcerpt:
      'Ringed by limestone hills and black basalt shores, the Sea of Galilee sustains bustling fishing towns in the first century. Along the misty dawn waters, wooden boats glide back toward Capernaum after an empty night.',
    video3Meta: {
      actNumber: 1,
      actTitle: 'Galilee at Dawn',
      zone: 'riverbank',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john'],
      biblicalLocationLabel: 'Sea of Galilee Shore',
      scriptureReference: 'Luke 5:1–3',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_galilee_02_miraculous_catch',
    presetId: 'galilee_shore_calling',
    title: '01:00–02:00 — Deep Water & Overflowing Nets',
    environment: EnvironmentId.RIVER_VALLEY,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'galilee_boats',
    durationSec: 60,
    walkDistanceUnits: 3.5,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.SURPRISED,
    prop: PropType.FISHING_NET,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'At Jesus’s quiet word, Simon Peter lowers the heavy flax net once more into deep water. Suddenly the net strains to bursting with fish—and from that morning onward, Peter and John leave their boats behind.',
    video3Meta: {
      actNumber: 2,
      actTitle: 'The Great Catch',
      zone: 'riverbank',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john'],
      biblicalLocationLabel: 'Capernaum Harbor',
      scriptureReference: 'Luke 5:4–11',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_galilee_03_cana_water_wine',
    presetId: 'nazareth_village_walk',
    title: '02:00–03:00 — Stone Jars at the Cana Feast',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'nazareth_village',
    durationSec: 60,
    walkDistanceUnits: 3.0,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.HAPPY,
    prop: PropType.CLAY_JAR,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'In hillside Cana, wine runs dry mid-feast before the whole village. Turning ordinary water inside heavy ceremonial stone vessels into aged wine, Jesus reveals the quiet abundance of God’s kingdom.',
    video3Meta: {
      actNumber: 3,
      actTitle: 'Miracle at Cana',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['mary_mother', 'peter', 'villager'],
      biblicalLocationLabel: 'Cana of Galilee',
      scriptureReference: 'John 2:1–11',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_galilee_04_capernaum_synagogue',
    presetId: 'synagogue_scroll_reading',
    title: '03:00–04:00 — Authority in Capernaum Synagogue',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'synagogue_hall',
    durationSec: 60,
    walkDistanceUnits: 2.5,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.CONFIDENT,
    prop: PropType.SCROLL,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'Inside the limestone synagogue of Capernaum, Jesus speaks not as an echo of scribes, but with direct authority that heals tormented lives and leaves villagers asking who this teacher truly is.',
    video3Meta: {
      actNumber: 4,
      actTitle: 'Capernaum Synagogue',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'pharisee', 'villager'],
      biblicalLocationLabel: 'Capernaum Synagogue',
      scriptureReference: 'Mark 1:21–28',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_galilee_05_peters_house',
    presetId: 'capernaum_courtyard_healing',
    title: '04:00–05:05 — Healing at Peter’s Courtyard Door',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'capernaum_village',
    durationSec: 65,
    walkDistanceUnits: 3.2,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.HAPPY,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.GOLDEN_HOUR,
    narrationExcerpt:
      'As sunset closes the Sabbath day, half the town gathers outside the black basalt courtyard of Peter’s home. Reaching out calmly hand by hand, Jesus restores the fevered, the lame, and the forgotten.',
    video3Meta: {
      actNumber: 5,
      actTitle: 'Evening Healing',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'villager'],
      biblicalLocationLabel: 'Capernaum Insula Courtyard',
      scriptureReference: 'Mark 1:29–34',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_galilee_06_lowered_through_roof',
    presetId: 'capernaum_courtyard_healing',
    title: '05:05–06:10 — Forgiven and Restored Through the Roof',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'capernaum_village',
    durationSec: 65,
    walkDistanceUnits: 2.8,
    itemCount: 0,
    cameraFraming: 'slow_zoom',
    expression: FacialExpression.CONFIDENT,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'When crowds pack every doorway in Capernaum, four friends dig through packed clay thatch overhead to lower a paralyzed neighbor. Jesus forgives his sins first—and commands him to stand and walk home.',
    video3Meta: {
      actNumber: 6,
      actTitle: 'Four Friends’ Faith',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['pharisee', 'villager', 'peter'],
      biblicalLocationLabel: 'Capernaum Village House',
      scriptureReference: 'Mark 2:1–12',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_galilee_07_leper_compassion',
    presetId: 'road_to_jerusalem_walk',
    title: '06:10–07:10 — Reaching Out to the Outcast',
    environment: EnvironmentId.ROCKY_WILDERNESS,
    actionMode: ActionMode.WALK_SLOW,
    targetObject: 'none',
    durationSec: 60,
    walkDistanceUnits: 5.0,
    itemCount: 0,
    cameraFraming: 'gentle_tracking',
    expression: FacialExpression.THOUGHTFUL,
    prop: PropType.SHEPHERD_STAFF,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'Along lonely stony tracks between villages, a man suffering leprosy kneels at a distance. Instead of shrinking back, Jesus crosses the barrier and touches him—choosing mercy over ritual fear.',
    video3Meta: {
      actNumber: 7,
      actTitle: 'Compassion on the Road',
      zone: 'woodland_trail',
      protagonistId: 'jesus',
      supportingCharacters: ['villager', 'peter'],
      biblicalLocationLabel: 'Galilean Countryside Road',
      scriptureReference: 'Mark 1:40–45',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_galilee_08_centurion_faith',
    presetId: 'capernaum_courtyard_healing',
    title: '07:10–08:10 — A Roman Officer’s Astonishing Faith',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'capernaum_village',
    durationSec: 60,
    walkDistanceUnits: 3.5,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.SURPRISED,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'Even a Roman garrison commander stationed near Capernaum recognizes the quiet authority of Jesus’s spoken word—marveling Jesus with faith greater than any found in Israel.',
    video3Meta: {
      actNumber: 8,
      actTitle: 'Centurion’s Servant',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['roman_soldier', 'peter', 'john'],
      biblicalLocationLabel: 'Capernaum Village Street',
      scriptureReference: 'Matthew 8:5–13',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_galilee_09_calming_storm',
    presetId: 'galilee_shore_calling',
    title: '08:10–09:15 — Peace, Be Still on Stormy Waters',
    environment: EnvironmentId.RIVER_VALLEY,
    actionMode: ActionMode.LOOK_HORIZON,
    targetObject: 'galilee_boats',
    durationSec: 65,
    walkDistanceUnits: 3.5,
    itemCount: 0,
    cameraFraming: 'wide_establishing',
    expression: FacialExpression.DETERMINED,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DUSK,
    narrationExcerpt:
      'Sudden winds plunge down steep ravines onto the Sea of Galilee, churning waves over seasoned fishermen. Rising at the stern, Jesus commands the gale: Peace, be still—and breathless calm settles across the lake.',
    video3Meta: {
      actNumber: 9,
      actTitle: 'Stilling the Storm',
      zone: 'riverbank',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john'],
      biblicalLocationLabel: 'Sea of Galilee Open Water',
      scriptureReference: 'Mark 4:35–41',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_galilee_10_jairus_daughter',
    presetId: 'capernaum_courtyard_healing',
    title: '09:15–10:15 — Talitha Koum in Galilee',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'capernaum_village',
    durationSec: 60,
    walkDistanceUnits: 3.0,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.HAPPY,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.GOLDEN_HOUR,
    narrationExcerpt:
      'Stopping amid a pressing crowd for a suffering woman in tears, then entering Jairus’s quiet courtyard, Jesus takes a sleeping twelve-year-old girl by the hand and calls her gently back to life.',
    video3Meta: {
      actNumber: 10,
      actTitle: 'Two Daughters Restored',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['mary_magdalene', 'peter', 'john', 'villager'],
      biblicalLocationLabel: 'Capernaum Limestone House',
      scriptureReference: 'Mark 5:21–43',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_galilee_11_five_loaves',
    presetId: 'watch_sea_birds_galilee',
    title: '10:15–11:20 — Five Barley Loaves by Bethsaida',
    environment: EnvironmentId.RIVER_VALLEY,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'galilee_boats',
    durationSec: 65,
    walkDistanceUnits: 3.6,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.HAPPY,
    prop: PropType.BREAD_LOAF,
    timeOfDay: TimeOfDay.GOLDEN_HOUR,
    narrationExcerpt:
      'On green grassy slopes above Bethsaida as evening nears, thousands gather far from village markets. Giving thanks over five small barley loaves and two fish, Jesus fills basket after basket until everyone has enough.',
    video3Meta: {
      actNumber: 11,
      actTitle: 'Feeding Five Thousand',
      zone: 'clearing',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'villager'],
      biblicalLocationLabel: 'Green Slopes Near Bethsaida',
      scriptureReference: 'John 6:1–14',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_galilee_12_olive_mountain_prayer',
    presetId: 'rest_beside_olive_tree',
    title: '11:20–12:15 — Quiet Solitude Upon the Mountain',
    environment: EnvironmentId.ANCIENT_FOREST,
    actionMode: ActionMode.LOOK_THOUGHTFUL,
    targetObject: 'none',
    durationSec: 55,
    walkDistanceUnits: 2.0,
    itemCount: 0,
    cameraFraming: 'slow_zoom',
    expression: FacialExpression.THOUGHTFUL,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.FIRELIGHT,
    narrationExcerpt:
      'Whenever crowds try to seize him as an earthly conqueror, Jesus withdraws alone up the olive-covered hills to pray in stillness beneath the stars.',
    video3Meta: {
      actNumber: 12,
      actTitle: 'Evening Prayer',
      zone: 'clearing',
      protagonistId: 'jesus',
      supportingCharacters: [],
      biblicalLocationLabel: 'Galilean Hills Above Lake',
      scriptureReference: 'John 6:15',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_galilee_13_walking_on_water',
    presetId: 'galilee_shore_calling',
    title: '12:15–13:15 — Stepping Onto the Night Waves',
    environment: EnvironmentId.RIVER_VALLEY,
    actionMode: ActionMode.WALK_SLOW,
    targetObject: 'galilee_boats',
    durationSec: 60,
    walkDistanceUnits: 4.0,
    itemCount: 0,
    cameraFraming: 'wide_establishing',
    expression: FacialExpression.DETERMINED,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DAWN,
    narrationExcerpt:
      'In the fourth watch before dawn as Peter and the disciples strain against headwinds mid-lake, Jesus draws near across the water speaking calming words: Take courage, it is I, do not be afraid.',
    video3Meta: {
      actNumber: 13,
      actTitle: 'Presence in the Night',
      zone: 'riverbank',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john'],
      biblicalLocationLabel: 'Sea of Galilee',
      scriptureReference: 'Matthew 14:22–33',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_galilee_14_magdala_healing',
    presetId: 'watch_sea_birds_galilee',
    title: '13:15–14:10 — Across the Plain of Gennesaret',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.WALK_LOOK_AROUND,
    targetObject: 'capernaum_village',
    durationSec: 55,
    walkDistanceUnits: 5.0,
    itemCount: 0,
    cameraFraming: 'gentle_tracking',
    expression: FacialExpression.HAPPY,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'Stepping ashore along the fertile plain of Gennesaret near Magdala, villagers carry mats to every crossroads and marketplace, and all who touch even the hem of his robe are made well.',
    video3Meta: {
      actNumber: 14,
      actTitle: 'Plain of Gennesaret',
      zone: 'woodland_trail',
      protagonistId: 'jesus',
      supportingCharacters: ['mary_magdalene', 'peter', 'villager'],
      biblicalLocationLabel: 'Gennesaret & Magdala Shore',
      scriptureReference: 'Mark 6:53–56',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_galilee_15_lazarus_bethany',
    presetId: 'bethany_family_home',
    title: '14:10–15:05 — Lazarus, Come Out!',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'bethany_house',
    durationSec: 55,
    walkDistanceUnits: 3.0,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.DETERMINED,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.GOLDEN_HOUR,
    narrationExcerpt:
      'Years of healing miracles along Galilee culminate at Bethany—where Jesus declares himself the Resurrection and the Life before calling Lazarus forth from four days in the grave.',
    video3Meta: {
      actNumber: 15,
      actTitle: 'Sign at Bethany',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['martha', 'lazarus', 'mary_magdalene'],
      biblicalLocationLabel: 'Bethany Hillside',
      scriptureReference: 'John 11:38–44',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_galilee_16_breakfast_by_shore',
    presetId: 'galilee_shore_calling',
    title: '15:05–16:00 — Restoration Around a Charcoal Fire',
    environment: EnvironmentId.RIVER_VALLEY,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'galilee_boats',
    durationSec: 55,
    walkDistanceUnits: 3.2,
    itemCount: 0,
    cameraFraming: 'pull_back_reveal',
    expression: FacialExpression.RELIEVED,
    prop: PropType.BREAD_LOAF,
    timeOfDay: TimeOfDay.DAWN,
    narrationExcerpt:
      'Returning full circle to the shores of Galilee after the Resurrection, Jesus waits around a warm charcoal fire with bread and fish—restoring Simon Peter with three gentle words: Feed my sheep.',
    video3Meta: {
      actNumber: 16,
      actTitle: 'Galilee Breakfast',
      zone: 'riverbank',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john'],
      biblicalLocationLabel: 'Sea of Galilee Sunrise Shore',
      scriptureReference: 'John 21:1–19',
      accuracyBadge: 'Explicit Scripture',
    },
  },
];

export const VIDEO_4_DEFAULT_NARRATION: string = VIDEO_4_DEFAULT_STEPS.map(
  (s) => s.narrationExcerpt || ''
)
  .filter(Boolean)
  .join('\n\n');

export function syncNarrationTextToVideo4Steps(
  narrationText: string,
  steps: ComposerSceneStep[],
  masterDurationSec?: number
): ComposerSceneStep[] {
  return syncNarrationTextToVideo3Steps(narrationText, steps, masterDurationSec);
}

export function buildVideo4PeriodPlan(options?: {
  customNarration?: string;
  steps?: ComposerSceneStep[];
  targetDurationSec?: number;
}): DocumentaryPlan {
  const baseSteps = options?.steps ?? VIDEO_4_DEFAULT_STEPS;
  const syncedSteps =
    (options?.customNarration && options.customNarration.trim().length > 0) ||
    typeof options?.targetDurationSec === 'number'
      ? syncNarrationTextToVideo4Steps(
          options?.customNarration ?? '',
          baseSteps,
          options?.targetDurationSec
        )
      : baseSteps;

  return composerStepsToPlan(syncedSteps, {
    title: 'Miracles by the Sea of Galilee',
    detectedPeriod: 'Galilean Ministry (c. 28–30 AD)',
    primaryRegion: 'Sea of Galilee, Capernaum, Cana & Bethany',
    archaeologicalSite: 'Miracles by the Sea of Galilee (16:00)',
  });
}

// ============================================================================
// STORY 1 (18:00 = 1080s) — JESUS OF NAZARETH: FROM GALILEE TO THE EMPTY TOMB
// ============================================================================

export const VIDEO_5_TARGET_RUNTIME_SEC = 1080;
export const VIDEO_5_MAX_RUNTIME_SEC = 1800;

export function fitVideo5StepsToTargetDuration(
  steps: ComposerSceneStep[],
  targetSec = VIDEO_5_TARGET_RUNTIME_SEC
): ComposerSceneStep[] {
  if (steps.length === 0) return steps;
  const clampedTarget = Math.min(
    VIDEO_5_MAX_RUNTIME_SEC,
    Math.max(steps.length * 4, Math.round(targetSec))
  );
  const currentTotal = steps.reduce((acc, s) => acc + Math.max(4, s.durationSec), 0);
  if (currentTotal <= 0) return steps;

  const rawDurations = steps.map((s) =>
    Math.max(4, (Math.max(4, s.durationSec) / currentTotal) * clampedTarget)
  );
  const rounded = rawDurations.map((d) => Math.max(4, Math.round(d)));
  let diff = clampedTarget - rounded.reduce((a, b) => a + b, 0);

  const order = rounded
    .map((dur, idx) => ({ dur, idx }))
    .sort((a, b) => b.dur - a.dur);
  let cursor = 0;
  let guard = 0;
  while (diff !== 0 && guard < 1800) {
    const idx = order[cursor % order.length].idx;
    if (diff > 0) {
      rounded[idx] += 1;
      diff -= 1;
    } else if (rounded[idx] > 4) {
      rounded[idx] -= 1;
      diff += 1;
    }
    cursor += 1;
    guard += 1;
  }
  return steps.map((s, i) => ({ ...s, durationSec: rounded[i] }));
}

export const VIDEO_5_DEFAULT_STEPS: ComposerSceneStep[] = [
  {
    id: 'rev_jesus_01_bethlehem_morning',
    presetId: 'nazareth_village_walk',
    title: '00:00–00:55 — First-Century Judea: Shadows of Expectation',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.WALK_LOOK_AROUND,
    targetObject: 'nazareth_village',
    durationSec: 55,
    walkDistanceUnits: 4.5,
    itemCount: 0,
    cameraFraming: 'wide_establishing',
    expression: FacialExpression.THOUGHTFUL,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DAWN,
    narrationExcerpt:
      'Beneath Roman occupation in first-century Judea and Galilee, ordinary families work limestone terraces, press olive oil, and gather around village wells—waiting in quiet hope for the promised Messiah.',
    video3Meta: {
      actNumber: 1,
      actTitle: 'First-Century Galilee',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['mary_mother', 'villager'],
      biblicalLocationLabel: 'Nazareth & Judean Hills',
      scriptureReference: 'Luke 2:39–52',
      accuracyBadge: 'Historical Context',
    },
  },
  {
    id: 'rev_jesus_02_jordan_baptism',
    presetId: 'jordan_baptism_bank',
    title: '00:55–01:55 — Stepped Into the Jordan River',
    environment: EnvironmentId.RIVER_VALLEY,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'jordan_river',
    durationSec: 60,
    walkDistanceUnits: 4.2,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.DETERMINED,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'Jesus walks from Nazareth down to the winding Jordan River valley. Stepping calmly into the cool stream beside repentant crowds, heaven opens above him: This is my beloved Son, in whom I am well pleased.',
    video3Meta: {
      actNumber: 2,
      actTitle: 'Baptism at the Jordan',
      zone: 'riverbank',
      protagonistId: 'jesus',
      supportingCharacters: ['villager'],
      biblicalLocationLabel: 'Jordan River Banks',
      scriptureReference: 'Matthew 3:13–17',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jesus_03_wilderness_forty_days',
    presetId: 'judean_wilderness_prayer',
    title: '01:55–02:50 — Tested in the Judean Wilderness',
    environment: EnvironmentId.DESERT,
    actionMode: ActionMode.LOOK_HORIZON,
    targetObject: 'none',
    durationSec: 55,
    walkDistanceUnits: 5.2,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.DETERMINED,
    prop: PropType.SHEPHERD_STAFF,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'Driven into the pale limestone canyons of the Judean desert for forty days, Jesus chooses faithfulness over spectacle and earthly kingdoms—anchoring every answer in Scripture.',
    video3Meta: {
      actNumber: 3,
      actTitle: 'Forty Days in the Wilderness',
      zone: 'woodland_trail',
      protagonistId: 'jesus',
      supportingCharacters: [],
      biblicalLocationLabel: 'Judean Wilderness Desert',
      scriptureReference: 'Luke 4:1–13',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jesus_04_nazareth_synagogue',
    presetId: 'synagogue_scroll_reading',
    title: '02:50–03:50 — The Isaiah Scroll in Nazareth',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'synagogue_hall',
    durationSec: 60,
    walkDistanceUnits: 2.6,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.CONFIDENT,
    prop: PropType.SCROLL,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'Standing inside his hometown synagogue in Nazareth, Jesus unrolls the scroll of Isaiah: The Spirit of the Lord is upon me to proclaim good news to the poor and sight to the blind.',
    video3Meta: {
      actNumber: 4,
      actTitle: 'Proclamation in Nazareth',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['pharisee', 'villager'],
      biblicalLocationLabel: 'Nazareth Synagogue',
      scriptureReference: 'Luke 4:16–22',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jesus_05_calling_peter_john',
    presetId: 'galilee_shore_calling',
    title: '03:50–04:50 — Come, Follow Me by Galilee',
    environment: EnvironmentId.RIVER_VALLEY,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'galilee_boats',
    durationSec: 60,
    walkDistanceUnits: 4.8,
    itemCount: 0,
    cameraFraming: 'wide_establishing',
    expression: FacialExpression.HAPPY,
    prop: PropType.FISHING_NET,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'Along the pebbled beaches of the Sea of Galilee, Simon Peter and John wash their fishing nets beside timber boats. At one simple invitation—Follow me—an ordinary band of disciples begins walking with him.',
    video3Meta: {
      actNumber: 5,
      actTitle: 'Calling the Twelve',
      zone: 'riverbank',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john'],
      biblicalLocationLabel: 'Sea of Galilee Shore',
      scriptureReference: 'Matthew 4:18–22',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jesus_06_sermon_beatitudes',
    presetId: 'galilee_hillside_sermon',
    title: '04:50–05:55 — Blessed Are the Merciful',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.LOOK_HORIZON,
    targetObject: 'none',
    durationSec: 65,
    walkDistanceUnits: 3.0,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.CONFIDENT,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.GOLDEN_HOUR,
    narrationExcerpt:
      'Sitting on the limestone slopes overlooking the northern shoreline of Galilee, Jesus turns the values of the world upside down: Blessed are the poor in spirit, the meek, the peacemakers, and those who hunger for righteousness.',
    video3Meta: {
      actNumber: 6,
      actTitle: 'Sermon on the Mount',
      zone: 'clearing',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'villager'],
      biblicalLocationLabel: 'Hillside Above Capernaum',
      scriptureReference: 'Matthew 5:1–12',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jesus_07_capernaum_compassion',
    presetId: 'capernaum_courtyard_healing',
    title: '05:55–06:55 — Compassion Across Capernaum',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'capernaum_village',
    durationSec: 60,
    walkDistanceUnits: 3.8,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.HAPPY,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'From synagogue halls to black basalt homes, Jesus welcomes lepers, tax collectors, Roman centurions, and weary families—showing that grace refuses to stay behind walls.',
    video3Meta: {
      actNumber: 7,
      actTitle: 'Capernaum Ministry',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'mary_magdalene', 'villager'],
      biblicalLocationLabel: 'Capernaum Courtyard',
      scriptureReference: 'Matthew 9:9–13',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jesus_08_calming_galilee',
    presetId: 'galilee_shore_calling',
    title: '06:55–07:55 — Even the Winds Obey Him',
    environment: EnvironmentId.RIVER_VALLEY,
    actionMode: ActionMode.OBSERVE_WILDLIFE,
    targetObject: 'galilee_boats',
    durationSec: 60,
    walkDistanceUnits: 3.5,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.DETERMINED,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DUSK,
    narrationExcerpt:
      'As fierce winds sweep the Sea of Galilee into whitecap waves, panicked fishermen wake Jesus at the stern. One quiet command quiets wind and water alike, leaving the disciples in breathless awe.',
    video3Meta: {
      actNumber: 8,
      actTitle: 'Lord of Wind & Sea',
      zone: 'riverbank',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john'],
      biblicalLocationLabel: 'Sea of Galilee',
      scriptureReference: 'Mark 4:35–41',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jesus_09_feeding_multitude',
    presetId: 'galilee_shore_calling',
    title: '07:55–08:55 — Loaves & Fish in Abundance',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'galilee_boats',
    durationSec: 60,
    walkDistanceUnits: 3.0,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.HAPPY,
    prop: PropType.BREAD_LOAF,
    timeOfDay: TimeOfDay.GOLDEN_HOUR,
    narrationExcerpt:
      'On the grassy hillsides by Bethsaida, Jesus blesses five small barley loaves and two fish—teaching his disciples to trust him with scarcity until five thousand villagers eat and are satisfied.',
    video3Meta: {
      actNumber: 9,
      actTitle: 'Bread of Life',
      zone: 'clearing',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'villager'],
      biblicalLocationLabel: 'Hills of Bethsaida',
      scriptureReference: 'John 6:1–14',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jesus_10_bethany_lazarus',
    presetId: 'bethany_family_home',
    title: '08:55–10:00 — Bethany: Lazarus, Come Forth',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'bethany_house',
    durationSec: 65,
    walkDistanceUnits: 3.4,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.SAD,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.GOLDEN_HOUR,
    narrationExcerpt:
      'At Bethany just east of Jerusalem, Jesus stands weeping with Martha and Mary outside a sealed cave—then calls Lazarus out from death, signaling openly that the shadow of the cross is near.',
    video3Meta: {
      actNumber: 10,
      actTitle: 'Sign in Bethany',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['martha', 'mary_magdalene', 'lazarus'],
      biblicalLocationLabel: 'Bethany, Judea',
      scriptureReference: 'John 11:32–44',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jesus_11_road_jerusalem_entry',
    presetId: 'road_to_jerusalem_walk',
    title: '10:00–11:00 — Hosanna Along the Mount of Olives',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.WALK_SLOW,
    targetObject: 'jerusalem_temple',
    durationSec: 60,
    walkDistanceUnits: 5.5,
    itemCount: 0,
    cameraFraming: 'wide_establishing',
    expression: FacialExpression.DETERMINED,
    prop: PropType.OLIVE_BRANCH,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'Setting his face toward Jerusalem for Passover, Jesus descends the Mount of Olives while pilgrims spread cloaks and cut branches along the limestone road, shouting Hosanna to the Son of David.',
    video3Meta: {
      actNumber: 11,
      actTitle: 'Entering Jerusalem',
      zone: 'woodland_trail',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'villager'],
      biblicalLocationLabel: 'Jerusalem City Approach',
      scriptureReference: 'Luke 19:28–40',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jesus_12_temple_confrontation',
    presetId: 'second_temple_courtyard',
    title: '11:00–12:00 — A House of Prayer for All Nations',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'jerusalem_temple',
    durationSec: 60,
    walkDistanceUnits: 4.0,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.ALERT,
    prop: PropType.SCROLL,
    timeOfDay: TimeOfDay.DAYLIGHT,
    narrationExcerpt:
      'Inside the grand colonnaded courtyard of the Second Temple, Jesus confronts corruption, heals the blind and lame in the courts, and teaches openly while religious leaders conspire in the shadows.',
    video3Meta: {
      actNumber: 12,
      actTitle: 'The Second Temple',
      zone: 'clearing',
      protagonistId: 'jesus',
      supportingCharacters: ['pharisee', 'peter', 'villager'],
      biblicalLocationLabel: 'Second Temple Courtyard',
      scriptureReference: 'Matthew 21:12–16',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jesus_13_upper_room_passover',
    presetId: 'upper_room_last_supper',
    title: '12:00–13:05 — The Upper Room: Bread & Cup',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'upper_room',
    durationSec: 65,
    walkDistanceUnits: 2.2,
    itemCount: 0,
    cameraFraming: 'closer_character',
    expression: FacialExpression.THOUGHTFUL,
    prop: PropType.BREAD_LOAF,
    timeOfDay: TimeOfDay.FIRELIGHT,
    narrationExcerpt:
      'By warm oil-lamp light inside a quiet Jerusalem Upper Room, Jesus washes his disciples’ feet, breaks bread with them, and warns softly of betrayal before the night deepens.',
    video3Meta: {
      actNumber: 13,
      actTitle: 'The Last Supper',
      zone: 'campsite',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'judas'],
      biblicalLocationLabel: 'Jerusalem Upper Room',
      scriptureReference: 'Luke 22:14–23',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jesus_14_gethsemane_prayer',
    presetId: 'gethsemane_olive_prayer',
    title: '13:05–14:15 — Vigil in the Garden of Gethsemane',
    environment: EnvironmentId.ANCIENT_FOREST,
    actionMode: ActionMode.LOOK_THOUGHTFUL,
    targetObject: 'gethsemane_grove',
    durationSec: 70,
    walkDistanceUnits: 2.5,
    itemCount: 0,
    cameraFraming: 'slow_zoom',
    expression: FacialExpression.SAD,
    prop: PropType.OLIVE_BRANCH,
    timeOfDay: TimeOfDay.FIRELIGHT,
    narrationExcerpt:
      'Under old olive trees in Gethsemane while the disciples sleep nearby, Jesus kneels beneath moonlight praying through deepest sorrow before torches pierce the grove led by Judas and Roman soldiers.',
    video3Meta: {
      actNumber: 14,
      actTitle: 'Gethsemane',
      zone: 'clearing',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'judas', 'roman_soldier'],
      biblicalLocationLabel: 'Garden of Gethsemane',
      scriptureReference: 'Matthew 26:36–56',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jesus_15_trial_and_golgotha',
    presetId: 'golgotha_hillside',
    title: '14:15–15:25 — Road to Golgotha Outside Jerusalem',
    environment: EnvironmentId.ROCKY_WILDERNESS,
    actionMode: ActionMode.WALK_SLOW,
    targetObject: 'golgotha_hill',
    durationSec: 70,
    walkDistanceUnits: 4.5,
    itemCount: 0,
    cameraFraming: 'wide_scale',
    expression: FacialExpression.SAD,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DUSK,
    narrationExcerpt:
      'Condemned before dawn and led outside Jerusalem’s western gate under heavy Roman guard, Jesus climbs the stony rise of Golgotha—praying forgiveness even from the cross: Father, forgive them.',
    video3Meta: {
      actNumber: 15,
      actTitle: 'Golgotha',
      zone: 'woodland_trail',
      protagonistId: 'jesus',
      supportingCharacters: ['roman_soldier', 'mary_mother', 'mary_magdalene', 'john'],
      biblicalLocationLabel: 'Golgotha Outside Jerusalem',
      scriptureReference: 'Luke 23:26–46',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jesus_16_sealed_tomb_stillness',
    presetId: 'empty_tomb_sunrise',
    title: '15:25–16:20 — The Sealed Stone in Silent Dusk',
    environment: EnvironmentId.ROCKY_WILDERNESS,
    actionMode: ActionMode.LOOK_THOUGHTFUL,
    targetObject: 'empty_tomb',
    durationSec: 55,
    walkDistanceUnits: 2.2,
    itemCount: 0,
    cameraFraming: 'slow_zoom',
    expression: FacialExpression.SAD,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DUSK,
    narrationExcerpt:
      'Before Sabbath sundown, Joseph of Arimathea wraps Jesus in clean linen and seals the rock-hewn garden tomb with a great rolling stone—leaving loyal women watching quietly in stillness.',
    video3Meta: {
      actNumber: 16,
      actTitle: 'Garden Tomb Vigil',
      zone: 'clearing',
      protagonistId: 'jesus',
      supportingCharacters: ['mary_magdalene', 'mary_mother', 'roman_soldier'],
      biblicalLocationLabel: 'Jerusalem Garden Tomb',
      scriptureReference: 'Matthew 27:57–61',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jesus_17_empty_tomb_resurrection',
    presetId: 'empty_tomb_sunrise',
    title: '16:20–17:20 — Sunrise at the Empty Tomb',
    environment: EnvironmentId.GRASSLANDS,
    actionMode: ActionMode.STOP_OBSERVE,
    targetObject: 'empty_tomb',
    durationSec: 60,
    walkDistanceUnits: 3.0,
    itemCount: 0,
    cameraFraming: 'pull_back_reveal',
    expression: FacialExpression.RELIEVED,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.DAWN,
    narrationExcerpt:
      'At sunrise on the third day, the circular stone lies rolled back. Mary Magdalene hears one spoken name—Mary!—and turns to see Jesus alive in warm morning light.',
    video3Meta: {
      actNumber: 17,
      actTitle: 'He Is Risen',
      zone: 'clearing',
      protagonistId: 'jesus',
      supportingCharacters: ['mary_magdalene', 'peter', 'john'],
      biblicalLocationLabel: 'Empty Garden Tomb',
      scriptureReference: 'John 20:11–18',
      accuracyBadge: 'Explicit Scripture',
    },
  },
  {
    id: 'rev_jesus_18_galilee_commission',
    presetId: 'galilee_shore_calling',
    title: '17:20–18:00 — Into All the World From Galilee',
    environment: EnvironmentId.RIVER_VALLEY,
    actionMode: ActionMode.LOOK_HORIZON,
    targetObject: 'galilee_boats',
    durationSec: 40,
    walkDistanceUnits: 3.5,
    itemCount: 0,
    cameraFraming: 'wide_establishing',
    expression: FacialExpression.CONFIDENT,
    prop: PropType.NONE,
    timeOfDay: TimeOfDay.GOLDEN_HOUR,
    narrationExcerpt:
      'Meeting his disciples once again on the sunlit hills and shores of Galilee, Jesus sends them outward across nations with an enduring promise: Surely I am with you always, to the very end of the age.',
    video3Meta: {
      actNumber: 18,
      actTitle: 'The Great Commission',
      zone: 'riverbank',
      protagonistId: 'jesus',
      supportingCharacters: ['peter', 'john', 'mary_magdalene'],
      biblicalLocationLabel: 'Hills & Shore of Galilee',
      scriptureReference: 'Matthew 28:16–20',
      accuracyBadge: 'Explicit Scripture',
    },
  },
];

export const VIDEO_5_DEFAULT_NARRATION: string = VIDEO_5_DEFAULT_STEPS.map(
  (s) => s.narrationExcerpt || ''
)
  .filter(Boolean)
  .join('\n\n');

export function syncNarrationTextToVideo5Steps(
  narrationText: string,
  steps: ComposerSceneStep[],
  masterDurationSec?: number
): ComposerSceneStep[] {
  const clean = narrationText.trim();
  if (steps.length === 0) return steps;

  let syncedSteps = steps;
  if (clean) {
    const paragraphs = clean
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);

    let units: string[] = [];
    if (paragraphs.length >= steps.length) {
      units = paragraphs;
    } else {
      for (const para of paragraphs) {
        const sentences = para.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g);
        if (sentences && sentences.length > 0) {
          units.push(...sentences.map((s) => s.trim()).filter(Boolean));
        } else {
          units.push(para);
        }
      }
    }

    if (units.length > 0) {
      const totalUnits = units.length;
      const totalDur = steps.reduce((acc, s) => acc + Math.max(4, s.durationSec), 0);
      let unitCursor = 0;

      syncedSteps = steps.map((step, idx) => {
        if (idx === steps.length - 1) {
          const rest = units.slice(unitCursor).join(' ');
          return { ...step, narrationExcerpt: rest || step.narrationExcerpt };
        }
        const remainingUnits = totalUnits - unitCursor;
        const remainingSteps = steps.length - idx;
        if (remainingUnits <= 0) {
          return { ...step, narrationExcerpt: '' };
        }
        const idealCount = Math.max(
          1,
          Math.round((Math.max(4, step.durationSec) / Math.max(1, totalDur)) * totalUnits)
        );
        const takeCount = Math.min(
          idealCount,
          Math.max(1, remainingUnits - (remainingSteps - 1))
        );
        const slice = units.slice(unitCursor, unitCursor + takeCount).join(' ');
        unitCursor += takeCount;
        return { ...step, narrationExcerpt: slice };
      });
    }
  }

  if (typeof masterDurationSec === 'number' && masterDurationSec > 0) {
    const weightedSteps = syncedSteps.map((s) => {
      const wc = Math.max(
        6,
        (s.narrationExcerpt || '').trim().split(/\s+/).filter(Boolean).length
      );
      return { ...s, durationSec: wc };
    });
    return fitVideo5StepsToTargetDuration(weightedSteps, masterDurationSec);
  }

  return syncedSteps;
}

export function syncSrtCuesToVideo5Steps(
  cues: SrtCue[],
  steps: ComposerSceneStep[],
  audioDurationSec?: number
): ComposerSceneStep[] {
  if (!cues || cues.length === 0 || steps.length === 0) return steps;
  const srtEnd = cues[cues.length - 1].endSec;
  const targetSec =
    typeof audioDurationSec === 'number' && audioDurationSec > 20
      ? Math.round(audioDurationSec)
      : Math.max(steps.length * 4, Math.round(srtEnd));

  const fitted = fitVideo5StepsToTargetDuration(steps, targetSec);
  let cursor = 0;
  return fitted.map((step, idx) => {
    const winStart = cursor;
    const winEnd = cursor + step.durationSec;
    cursor = winEnd;
    const isLast = idx === fitted.length - 1;
    const matched = cues.filter((c) => {
      const mid = (c.startSec + c.endSec) * 0.5;
      return isLast ? mid >= winStart : mid >= winStart && mid < winEnd;
    });
    const combined = matched.map((c) => c.text).join(' ').trim();
    return {
      ...step,
      narrationExcerpt: combined || step.narrationExcerpt,
    };
  });
}

export function buildVideo5PregnancyPlan(options?: {
  customNarration?: string;
  steps?: ComposerSceneStep[];
  targetDurationSec?: number;
  srtCues?: SrtCue[];
}): DocumentaryPlan {
  const baseSteps = options?.steps ?? VIDEO_5_DEFAULT_STEPS;
  let syncedSteps = baseSteps;
  if (options?.srtCues && options.srtCues.length > 0) {
    syncedSteps = syncSrtCuesToVideo5Steps(
      options.srtCues,
      baseSteps,
      options?.targetDurationSec
    );
  } else if (
    (options?.customNarration && options.customNarration.trim().length > 0) ||
    typeof options?.targetDurationSec === 'number'
  ) {
    syncedSteps = syncNarrationTextToVideo5Steps(
      options?.customNarration ?? '',
      baseSteps,
      options?.targetDurationSec
    );
  }

  return composerStepsToPlan(syncedSteps, {
    title: 'Jesus of Nazareth: From Galilee to the Empty Tomb',
    detectedPeriod: 'First-Century Judea & Galilee (c. 4 BC – 33 AD)',
    primaryRegion: 'First-Century Galilee, Jordan Valley & Jerusalem',
    archaeologicalSite: 'Jesus of Nazareth: From Galilee to the Empty Tomb (18:00)',
  });
}
