import type { BiblicalCharacterId } from '../data/characters';
export type { BiblicalCharacterId } from '../data/characters';

export enum EnvironmentId {
  AFRICAN_SAVANNA = 'african_savanna',
  ANCIENT_FOREST = 'ancient_forest',
  ROCKY_WILDERNESS = 'rocky_wilderness',
  MOUNTAIN_LANDSCAPE = 'mountain_landscape',
  GRASSLANDS = 'grasslands',
  DESERT = 'desert',
  RIVER_VALLEY = 'river_valley',
  CAVE_SURROUNDINGS = 'cave_surroundings',
  SNOWY_LANDSCAPE = 'snowy_landscape',
  CUSTOM_ENVIRONMENT = 'custom_environment',
}

export enum ActionMode {
  WALK_SLOW = 'walk_slow',
  WALK_LOOK_AROUND = 'walk_look_around',
  STOP_OBSERVE = 'stop_observe',
  LOOK_THOUGHTFUL = 'look_thoughtful',
  LOOK_TIRED = 'look_tired',
  WIPE_SWEAT = 'wipe_sweat',
  SIT_ROCK = 'sit_rock',
  REST_TREE = 'rest_tree',
  LOOK_HORIZON = 'look_horizon',
  OBSERVE_WILDLIFE = 'observe_wildlife',
  STAND_UP_RESUME = 'stand_up_resume',
  TRACK_FOOTPRINTS = 'track_footprints',
  RUN_JOURNEY = 'run_journey',
  GATHER_TREE_FRUIT = 'gather_tree_fruit',
  GATHER_BERRIES = 'gather_berries',
  GATHER_FALLEN_NUTS = 'gather_fallen_nuts',
  DIG_BURIED_NUTS = 'dig_buried_nuts',
  DIG_TUBERS = 'dig_tubers',
  CARRY_BASKET_WALK = 'carry_basket_walk',
  FINAL_BASKET_SHOWCASE = 'final_basket_showcase',
  CAVE_DEPARTURE = 'cave_departure',
  CAVE_HOMECOMING = 'cave_homecoming',
  FINAL_CAVE_RETURN = 'final_cave_return',
  HUNT_PREY = 'hunt_prey',
  SLEEP_WAKE_SHELTER = 'sleep_wake_shelter',
  SEEK_PRIVACY = 'seek_privacy',
  EXAMINE_NATURAL_MATERIALS = 'examine_natural_materials',
  COLLECT_WATER = 'collect_water',
  WASH_RIVERBANK = 'wash_riverbank',
  GROOM_HAIR = 'groom_hair',
  CARE_TEETH = 'care_teeth',
  COMMUNITY_CAMPSITE = 'community_campsite',
  SLEEP_CRAMP_SHELTER = 'sleep_cramp_shelter',
  CRAMP_PAIN = 'cramp_pain',
  GROUP_WALK_STRUGGLE = 'group_walk_struggle',
  TWIST_FIBRES = 'twist_fibres',
  WASH_CLOTHES_STREAM = 'wash_clothes_stream',
  DRY_CLOTHES_SHELTER = 'dry_clothes_shelter',
  ARCHAEOLOGY_COMPARE = 'archaeology_compare',
  EGYPT_PAPYRI = 'egypt_papyri',
  CLOSING_REFLECTION = 'closing_reflection',
  PREGNANT_WALK_REST = 'pregnant_walk_rest',
  PREPARE_FOOD_FIRE = 'prepare_food_fire',
  CHILDBIRTH_SUPPORT = 'childbirth_support',
  CARE_NEWBORN = 'care_newborn',
  CARRY_BABY_SLING = 'carry_baby_sling',
  BURIAL_ARCHAEOLOGY = 'burial_archaeology',
}

export enum CharacterBehaviorState {
  WALKING = 'WALKING',
  SLOW_WALKING = 'SLOW_WALKING',
  STOPPING = 'STOPPING',
  OBSERVING = 'OBSERVING',
  THINKING = 'THINKING',
  TRACKING = 'TRACKING',
  CROUCHING = 'CROUCHING',
  SITTING = 'SITTING',
  RESTING = 'RESTING',
  FATIGUED = 'FATIGUED',
  WIPING_SWEAT = 'WIPING_SWEAT',
  RUNNING = 'RUNNING',
  RECOVERING = 'RECOVERING',
  STANDING = 'STANDING',
  REACHING_BRANCH = 'REACHING_BRANCH',
  PICKING_FRUIT = 'PICKING_FRUIT',
  PLACING_IN_BASKET = 'PLACING_IN_BASKET',
  PICKING_BERRIES = 'PICKING_BERRIES',
  PICKING_NUTS = 'PICKING_NUTS',
  PLACING_BASKET = 'PLACING_BASKET',
  PICKING_UP_STICK = 'PICKING_UP_STICK',
  KNEELING_DIGGING = 'KNEELING_DIGGING',
  COLLECTING_DUG_NUTS = 'COLLECTING_DUG_NUTS',
  COLLECTING_DUG_TUBERS = 'COLLECTING_DUG_TUBERS',
  RETRIEVING_BASKET = 'RETRIEVING_BASKET',
  SHOWCASING_BASKET = 'SHOWCASING_BASKET',
  UNLOADING_HARVEST = 'UNLOADING_HARVEST',
  STALKING_PREY = 'STALKING_PREY',
  SLEEPING = 'SLEEPING',
  WAKING_STRETCH = 'WAKING_STRETCH',
  SEEKING_PRIVACY = 'SEEKING_PRIVACY',
  PRIVACY_OCCLUDED = 'PRIVACY_OCCLUDED',
  EXAMINING_MATERIALS = 'EXAMINING_MATERIALS',
  FILLING_WATER = 'FILLING_WATER',
  RINSING_WATER = 'RINSING_WATER',
  WASHING_BODY = 'WASHING_BODY',
  GROOMING_HAIR = 'GROOMING_HAIR',
  CLEANING_TEETH = 'CLEANING_TEETH',
  SOCIAL_CAMP = 'SOCIAL_CAMP',
  CRAMP_PAIN = 'CRAMP_PAIN',
  TWISTING_FIBRES = 'TWISTING_FIBRES',
  WASHING_CLOTHES = 'WASHING_CLOTHES',
  HANGING_CLOTHES = 'HANGING_CLOTHES',
  TOSSING_SLEEP = 'TOSSING_SLEEP',
  LEANING_TREE = 'LEANING_TREE',
  DEEP_BREATHING = 'DEEP_BREATHING',
  ARCHAEOLOGY_STUDY = 'ARCHAEOLOGY_STUDY',
  EGYPT_STUDY = 'EGYPT_STUDY',
  CLOSING_GAZE = 'CLOSING_GAZE',
  HOLDING_BELLY = 'HOLDING_BELLY',
  PREPARING_FOOD = 'PREPARING_FOOD',
  CHILDBIRTH_COMFORT = 'CHILDBIRTH_COMFORT',
  CRADLING_BABY = 'CRADLING_BABY',
  NURSING_BABY = 'NURSING_BABY',
  CARRYING_SLING = 'CARRYING_SLING',
}

export type FoodKind =
  | 'marula_fruit'
  | 'wild_fig'
  | 'bush_berry'
  | 'fallen_nut'
  | 'buried_nut'
  | 'wild_tuber'
  | 'baobab_pod'
  | 'wild_plum';

export type GatherableObjectKind =
  | 'fruit_tree'
  | 'berry_bush'
  | 'nut_tree'
  | 'soil_patch'
  | 'privacy_thicket'
  | 'leaf_patch'
  | 'water_stream'
  | 'wash_rock'
  | 'grooming_log'
  | 'tooth_twig'
  | 'campsite_hearth'
  | 'primitive_shelter'
  | 'drying_rack'
  | 'hadza_camp'
  | 'dogon_village'
  | 'excavation_site'
  | 'egypt_temple'
  | 'dzudzuana_cave'
  | 'tsimane_coop'
  | 'baikal_burial'
  | 'arma_veirana_cave'
  | 'upward_sun_pit'
  | 'stone_tools_teeth'
  | 'nazareth_village'
  | 'capernaum_village'
  | 'jerusalem_temple'
  | 'galilee_boats'
  | 'synagogue_hall'
  | 'upper_room'
  | 'gethsemane_grove'
  | 'golgotha_hill'
  | 'empty_tomb'
  | 'bethany_house'
  | 'jordan_river'
  | 'none';

export type ReusableActionCategory =
  | 'gathering'
  | 'basket'
  | 'locomotion'
  | 'posture'
  | 'privacy'
  | 'water'
  | 'grooming'
  | 'dental'
  | 'acting'
  | 'environment';

export type StudioWorkflowMode =
  | 'video5_pregnancy'
  | 'video4_period'
  | 'video3_hygiene'
  | 'video2_gathering'
  | 'action_composer'
  | 'script_directed';

export type Video3Zone =
  | 'campsite'
  | 'woodland_trail'
  | 'secluded_thicket'
  | 'riverbank'
  | 'clearing';

export type EducationalCardKind =
  | 'none'
  | 'natural_materials'
  | 'irritant_plants'
  | 'water_sources'
  | 'saponin_plants'
  | 'mesopotamia_soap'
  | 'adornment_beads'
  | 'dental_evidence'
  | 'menstrual_absorbents'
  | 'settlement_sanitation';

export type Video4OverlayKind =
  | 'none'
  | 'uterus_cycle'
  | 'possible_reconstruction'
  | 'dzudzuana_flax_strata'
  | 'uterus_prostaglandins'
  | 'hadza_contemporary'
  | 'dogon_menstrual_hut'
  | 'archaeology_decomposition'
  | 'egypt_papyri'
  | 'closing_identity';

export type Video4FocusTarget =
  | 'default'
  | 'face'
  | 'eyes'
  | 'abdomen'
  | 'hands'
  | 'body_medium'
  | 'shelter_wide'
  | 'landscape_wide'
  | 'pullback_dark';

export type CommunityPresetKind =
  | 'none'
  | 'morning_waking'
  | 'busy_camp'
  | 'women_adornment'
  | 'shared_grooming'
  | 'companionship_support'
  | 'birth_newborn_care'
  | 'evening_gathering'
  | 'children_playing'
  | 'women_helping'
  | 'pregnant_camp_life'
  | 'motherhood_camp';

export type BabyCareMode =
  | 'none'
  | 'cradled'
  | 'nursing'
  | 'sling'
  | 'sleeping_near';

export interface SrtCue {
  index: number;
  startSec: number;
  endSec: number;
  text: string;
}

export interface SceneShotMetadata {
  actNumber?: number;
  actTitle?: string;
  zone?: Video3Zone;
  shotRole?: 'cave_open_sleep' | 'cave_wake_exit' | 'standard';
  shotNote?: string;
  cameraAngleNote?: string;
  sfxCue?: string;
  waterFillTarget?: number;
  educationalVisual?: EducationalCardKind;
  communityPreset?: CommunityPresetKind;
  fatigueOverride?: boolean;
  episodeTag?: 'video3' | 'video4' | 'video5';
  video4Overlay?: Video4OverlayKind;
  video4Focus?: Video4FocusTarget;
  furBloodStain?: number;
  clothesWet?: number;
  coldWindLevel?: number;
  dryingRackVisible?: boolean;
  hadzaGroupWalk?: boolean;
  egyptCostume?: boolean;
  holdStationary?: boolean;
  pregnancyBelly?: number;
  babyCareMode?: BabyCareMode;
  protagonistId?: BiblicalCharacterId;
  supportingCharacters?: BiblicalCharacterId[];
  supportingCharacterConfigs?: Partial<Record<BiblicalCharacterId, SupportingCharacterBehaviorConfig>>;
  biblicalLocationLabel?: string;
  scriptureReference?: string;
  accuracyBadge?:
    | 'Explicit Scripture'
    | 'Historical Context'
    | 'Creative Dramatization'
    | 'Hypothetical Interpretation';
}

export interface SupportingCharacterBehaviorConfig {
  actionMode?: ActionMode;
  prop?: PropType;
  expression?: FacialExpression;
}

export interface ContinuityWarning {
  id: string;
  severity: 'warning' | 'info';
  sceneIndex: number;
  sceneId: string;
  code: string;
  message: string;
  autoFixLabel?: string;
}

export type BehaviorPropAnchorKind =
  | 'rock'
  | 'log'
  | 'tree'
  | 'ground'
  | 'tracks'
  | 'campfire'
  | 'shelter'
  | 'cave_home'
  | 'fruit_tree'
  | 'berry_bush'
  | 'nut_tree'
  | 'soil_patch'
  | 'privacy_thicket'
  | 'leaf_patch'
  | 'water_stream'
  | 'wash_rock'
  | 'grooming_log'
  | 'campsite_hearth'
  | 'primitive_shelter'
  | 'drying_rack'
  | 'hadza_camp'
  | 'dogon_village'
  | 'excavation_site'
  | 'egypt_temple'
  | 'dzudzuana_cave'
  | 'tsimane_coop'
  | 'baikal_burial'
  | 'arma_veirana_cave'
  | 'upward_sun_pit'
  | 'stone_tools_teeth'
  | 'nazareth_village'
  | 'capernaum_village'
  | 'jerusalem_temple'
  | 'galilee_boats'
  | 'synagogue_hall'
  | 'upper_room'
  | 'gethsemane_grove'
  | 'golgotha_hill'
  | 'empty_tomb'
  | 'bethany_house'
  | 'jordan_river';

export interface BehaviorPropAnchor {
  id: string;
  kind: BehaviorPropAnchorKind;
  worldDistUnits: number;
  biome: EnvironmentId;
  seed: number;
  direction: WalkDirection;
  surfaceHeightUnits?: number;
  foodKind?: FoodKind;
  itemCount?: number;
  gatherNodeId?: string;
  zone?: Video3Zone;
  sceneIndex?: number;
  communityPreset?: CommunityPresetKind;
  communityPresetTimeline?: Array<{ fromSec: number; preset: CommunityPresetKind }>;
  birthCarePhase?: 'none' | 'pregnant' | 'newborn' | 'settlement';
  spotQuality?: 'muddy_shallows' | 'clear_cove';
}

export interface GatheringStepConfig {
  reusableActionId: string;
  targetObject: GatherableObjectKind;
  foodKind?: FoodKind;
  walkDistanceUnits: number;
  itemCount: number;
  requiresDiggingStick?: boolean;
  putsBasketDown?: boolean;
  showcaseCloseUpSec?: number;
  hasHuntingSpear?: boolean;
}

export interface ReusableActionPreset {
  id: string;
  name: string;
  category: ReusableActionCategory;
  description: string;
  isBuiltIn: boolean;
  characterId: 'stone_age_woman' | BiblicalCharacterId;
  environment: EnvironmentId;
  actionMode: ActionMode;
  targetObject: GatherableObjectKind;
  foodKind?: FoodKind;
  defaultDurationSec: number;
  walkDistanceUnits: number;
  itemCount: number;
  cameraFraming: CameraFraming;
  expression: FacialExpression;
  gait: GaitStyle;
  prop: PropType;
  requiresDiggingStick?: boolean;
  putsBasketDown?: boolean;
}

export interface ComposerSceneStep {
  id: string;
  presetId: string;
  title: string;
  environment: EnvironmentId;
  actionMode: ActionMode;
  targetObject: GatherableObjectKind;
  foodKind?: FoodKind;
  durationSec: number;
  walkDistanceUnits: number;
  itemCount: number;
  cameraFraming: CameraFraming;
  expression: FacialExpression;
  prop: PropType;
  timeOfDay?: TimeOfDay;
  narrationExcerpt?: string;
  requiresDiggingStick?: boolean;
  putsBasketDown?: boolean;
  showcaseCloseUpSec?: number;
  hasHuntingSpear?: boolean;
  video3Meta?: SceneShotMetadata;
}

export interface CharacterActivitySettings {
  walkDurationSec: number;
  restDurationSec: number;
  fatigueEnabled: boolean;
  gradualSlowdownEnabled: boolean;
  heavyBreathingEnabled: boolean;
  wipeSweatEnabled: boolean;
  sittingEnabled: boolean;
  standAndContinueEnabled: boolean;
  breathingEnabled: boolean;
  wildlifeMovementEnabled: boolean;
}

export type CameraFraming =
  | 'wide_establishing'
  | 'gentle_tracking'
  | 'slow_zoom'
  | 'side_view'
  | 'wide_scale'
  | 'closer_character'
  | 'basket_closeup_to_wide'
  | 'aerial_establishing'
  | 'extreme_closeup'
  | 'front_tracking'
  | 'over_shoulder'
  | 'pull_back_reveal'
  | 'camera_orbit'
  | 'object_focus';

export type VideoDurationMinutes = number;

export enum BoilTarget {
  CHARACTER_INK = 'character_ink',
  FULL_FRAME = 'full_frame',
}

export enum FacialExpression {
  DETERMINED = 'determined',
  CURIOUS = 'curious',
  ALERT = 'alert',
  FEAR = 'fear',
  CONFIDENT = 'confident',
  HAPPY = 'happy',
  SURPRISED = 'surprised',
  SAD = 'sad',
  THOUGHTFUL = 'thoughtful',
  CONFUSED = 'confused',
  EMBARRASSED = 'embarrassed',
  DISGUSTED = 'disgusted',
  RELIEVED = 'relieved',
  CONCENTRATING = 'concentrating',
  TIRED = 'tired',
  SATISFIED = 'satisfied',
  PAIN = 'pain',
}

export enum GaitStyle {
  NATURAL = 'natural',
  SLOW_JOURNEY = 'slow_journey',
  TIRED = 'tired',
  CAUTIOUS = 'cautious',
}

export enum PropType {
  SPEAR = 'spear',
  SATCHEL = 'satchel',
  BASKET = 'basket',
  DIGGING_STICK = 'digging_stick',
  WATER_CONTAINER = 'water_container',
  SKIN_WATER_CONTAINER = 'skin_water_container',
  BROAD_LEAF = 'broad_leaf',
  PLANT_FIBRES = 'plant_fibres',
  MOSS_BUNDLE = 'moss_bundle',
  FIREWOOD_BUNDLE = 'firewood_bundle',
  TOOTH_TWIG = 'tooth_twig',
  GROOMING_COMB = 'grooming_comb',
  SHEPHERD_STAFF = 'shepherd_staff',
  SCROLL = 'scroll',
  BREAD_LOAF = 'bread_loaf',
  CLAY_JAR = 'clay_jar',
  OIL_LAMP = 'oil_lamp',
  OLIVE_BRANCH = 'olive_branch',
  FISHING_NET = 'fishing_net',
  NONE = 'none',
}

export enum TimeOfDay {
  DAWN = 'dawn',
  DAYLIGHT = 'daylight',
  GOLDEN_HOUR = 'golden_hour',
  DUSK = 'dusk',
  FIRELIGHT = 'firelight',
}

export enum WeatherType {
  CLEAR = 'clear',
  SNOW = 'snow',
  DUST = 'dust',
  MIST = 'mist',
  RAIN = 'rain',
}

export enum AspectRatio {
  LANDSCAPE_16_9 = '16:9',
}

export enum WalkDirection {
  RIGHT = 'right',
  LEFT = 'left',
}

export type EnvironmentSelectionMode = 'auto' | 'manual';

export type WorldRegion =
  | 'east_africa'
  | 'southern_africa'
  | 'central_west_africa'
  | 'north_africa_nile'
  | 'middle_east'
  | 'europe'
  | 'central_north_asia'
  | 'south_east_asia'
  | 'south_america_andes'
  | 'south_america_amazon'
  | 'north_america'
  | 'arctic';

export type HistoricalEra =
  | 'pleistocene_ice_age'
  | 'early_holocene'
  | 'neolithic_bronze'
  | 'ancient_historic';

export type VegetationStyle =
  | 'acacia'
  | 'andean_puna'
  | 'nile_papyrus_palm'
  | 'mediterranean_olive'
  | 'temperate_broadleaf'
  | 'boreal_conifer'
  | 'tropical_rainforest'
  | 'steppe_grass'
  | 'arid_scrub';

export type WaterFeatureType = 'none' | 'river' | 'lake' | 'wetland' | 'coast';

export type SkyMood =
  | 'default'
  | 'high_altitude_crisp'
  | 'overcast_mist'
  | 'cool_daylight'
  | 'dawn_cool'
  | 'golden_warm'
  | 'dusk_cool'
  | 'firelight';

export type ArchaeologySettingMode =
  | 'prehistoric_living'
  | 'burial_reconstruction'
  | 'settlement_daily'
  | 'modern_excavation';

export interface SceneRegionProfile {
  region: WorldRegion;
  era: HistoricalEra;
  vegetationStyle: VegetationStyle;
  waterFeature: WaterFeatureType;
  skyMood: SkyMood;
  archaeologyMode: ArchaeologySettingMode;
  soilTopOverride?: string;
  soilBottomOverride?: string;
  rockToneOverride?: string;
  allowedSpecies?: string[];
  climateSummary?: string;
}

export interface HistoricalAccuracyNote {
  tier:
    | 'A_documented_evidence'
    | 'B_scientific_reconstruction'
    | 'C_plausible_interpretation';
  documentedEvidence: string[];
  reconstructionNotes: string[];
  artisticInterpretation: string[];
}

export interface ScenePlanningEntry {
  sceneNumber: number;
  sceneId: string;
  narration: string;
  timeRangeLabel: string;
  historicalPeriod: string;
  geographicLocation: string;
  selectedEnvironment: string;
  terrainAndVegetation: string;
  selectedAnimalSpecies: string[];
  animalBehaviors: string;
  weatherAndLighting: string;
  mainCharacterActivity: string;
  cameraComposition: string;
  environmentalTransition: string;
  historicalAccuracyNotes: HistoricalAccuracyNote;
  reasonForSelection: string;
  visualPrompt: string;
  animationPrompt: string;
  settingContext: ArchaeologySettingMode;
  worldRegion: WorldRegion;
  historicalEra: HistoricalEra;
  biblicalReference?: string;
  dramatizationLevel?:
    | 'explicit_scripture'
    | 'historical_context'
    | 'creative_dramatization'
    | 'hypothetical_interpretation';
}

export interface EnvironmentPlanningDocument {
  summary: {
    detectedPeriod: string;
    primaryRegion: string;
    archaeologicalSite: string;
    climateSummary: string;
    keyTransitions: string[];
    evidenceOverview: string;
    analysisSource: 'script_engine' | 'gemini_ai';
  };
  scenes: ScenePlanningEntry[];
  generatedAtIso: string;
}

export interface CustomEnvironmentProfile {
  baseBiome: Exclude<EnvironmentId, EnvironmentId.CUSTOM_ENVIRONMENT>;
  hasRiver: boolean;
  hasTrees: boolean;
  hasSnow: boolean;
  hasDunes: boolean;
  hasMountains: boolean;
  hasCave: boolean;
  hasCampfire: boolean;
  label: string;
  regionProfile?: SceneRegionProfile;
}

export interface SceneConfig {
  id: string;
  title: string;
  environment: EnvironmentId;
  customProfile?: CustomEnvironmentProfile;
  regionProfile?: SceneRegionProfile;
  planningEntry?: ScenePlanningEntry;
  protagonistId?: BiblicalCharacterId;
  supportingCharacters?: BiblicalCharacterId[];
  supportingCharacterConfigs?: Partial<Record<BiblicalCharacterId, SupportingCharacterBehaviorConfig>>;
  durationSec: number;
  actionMode: ActionMode;
  cameraFraming: CameraFraming;
  worldSeed: number;
  expression: FacialExpression;
  gait: GaitStyle;
  prop: PropType;
  walkSpeed: number;
  direction: WalkDirection;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  weatherIntensity: number;
  characterScale: number;
  cameraZoom: number;
  naturalBlinking: boolean;
  hairPhysics: boolean;
  parchmentGrain: number;
  boilEnabled: boolean;
  boilIntensity: number;
  boilFps: 12 | 24 | 60;
  boilTarget: BoilTarget;
  narrationExcerpt?: string;
  manualActionOnly?: boolean;
  activitySettings?: CharacterActivitySettings;
  gathering?: GatheringStepConfig;
  basketStartFullness?: number;
  video3Meta?: SceneShotMetadata;
}

export interface ProjectVersionSnapshot {
  id: string;
  name: string;
  createdAtIso: string;
  workflowMode: StudioWorkflowMode;
  sceneCount: number;
  totalDurationSec: number;
  rawScript: string;
  scenes: SceneConfig[];
  composerSteps: ComposerSceneStep[];
}

export interface OverlayConfig {
  vignetteStrength: number;
  showChannelTitle?: boolean;
  showSubscribeButton?: boolean;
  endScreenThumbnailSrc?: string;
  endScreenTeaserTitle?: string;
}

export interface SoundDesignConfig {
  enabled: boolean;
  narrationDuckDb: number; // -35 to -25 dB below narration
  ambienceLevel: number;
  foleyLevel: number;
  wildlifeLevel: number;
  atmosphereLevel: number;
}

export interface AudioTrackState {
  fileName: string;
  durationSec: number;
  buffer: AudioBuffer;
  peaks: number[];
  speechEnvelope?: Float32Array;
  objectUrl: string;
  sourceFile?: File;
}

export interface EnvironmentMetadata {
  id: EnvironmentId;
  name: string;
  summary: string;
  defaultTime: TimeOfDay;
  defaultWeather: WeatherType;
  skyPreview: [string, string];
  groundPreview: string;
  accentColor: string;
}

export interface NarrationSegment {
  index: number;
  text: string;
  wordCount: number;
  charCount: number;
  startSec: number;
  endSec: number;
  actionMode: ActionMode;
  cameraFraming: CameraFraming;
}

export interface DocumentaryPlan {
  rawScript: string;
  charCount: number;
  wordCount: number;
  estimatedNarrationSec: number;
  targetDurationMinutes: VideoDurationMinutes;
  effectiveDurationSec: number;
  environmentMode: EnvironmentSelectionMode;
  environment: EnvironmentId;
  customEnvironmentDescription: string;
  customProfile?: CustomEnvironmentProfile;
  weather: WeatherType;
  timeOfDay: TimeOfDay;
  activitySettings: CharacterActivitySettings;
  segments: NarrationSegment[];
  scenes: SceneConfig[];
  planningDocument: EnvironmentPlanningDocument;
  generatedAtIso: string;
}

export type ExportResolution = '1080p' | '720p' | '480p';
export type ExportFps = 30 | 60;

export interface ExportSettings {
  resolution: ExportResolution;
  fps: ExportFps;
  includeAudio: boolean;
  includeSoundscape: boolean;
}
