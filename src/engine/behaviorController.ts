import {
  ActionMode,
  BabyCareMode,
  BehaviorPropAnchor,
  BehaviorPropAnchorKind,
  CharacterActivitySettings,
  CharacterBehaviorState,
  CommunityPresetKind,
  CustomEnvironmentProfile,
  EducationalCardKind,
  EnvironmentId,
  FacialExpression,
  FoodKind,
  GaitStyle,
  GatherableObjectKind,
  PropType,
  SceneConfig,
  TimeOfDay,
  Video3Zone,
  Video4FocusTarget,
  Video4OverlayKind,
} from '../types/animation';
import {
  CHARACTER_BEHAVIOR_LABELS,
  DEFAULT_CHARACTER_ACTIVITY_SETTINGS,
} from '../data/presets';
import type { CaveChildPhase } from './caveHomeRenderer';

export const CHARACTER_SIZE_MULTIPLIER = 1.08;
export const WORLD_PX_PER_UNIT_720 = 120 * CHARACTER_SIZE_MULTIPLIER;

export interface Vec3Target {
  x: number;
  y: number;
  z: number;
}

export interface BehaviorFrameState {
  behaviorState: CharacterBehaviorState;
  behaviorLabel: string;
  speedMultiplier: number;
  distanceUnits: number;
  stridePhase: number;
  stopBlend: number;
  runBlend: number;
  crouchBlend: number;
  kneelBlend: number;
  bendPickupBlend: number;
  handsOnKneesBlend: number;
  chinHandBlend: number;
  fatigueBlend: number;
  restBlend: number;
  wipeSweatBlend: number;
  sitRockBlend: number;
  sitLogBlend: number;
  restTreeBlend: number;
  sitGroundBlend: number;
  sitCampfireBlend: number;
  shelterBlend: number;
  lookHorizonBlend: number;
  observeWildlifeBlend: number;
  lookDownBlend: number;
  standUpBlend: number;
  faceViewerBlend: number;
  lookGlance: number;
  headPitch: number;
  breathPhase: number;
  breathRate: number;
  breathDepth: number;
  exertion: number;
  activeExpression: FacialExpression;
  isMoving: boolean;
  // Gathering, IK arm targeting, basket & digging state
  rightArmTarget: Vec3Target | null;
  rightArmTargetBlend: number;
  leftArmTarget: Vec3Target | null;
  leftArmTargetBlend: number;
  basketCarried: boolean;
  basketGroundBlend: number;
  basketGroundWorldDist: number | null;
  diggingStickHeld: boolean;
  diggingStickGroundWorldDist: number | null;
  diggingStrikePhase: number;
  heldFoodKind: FoodKind | null;
  heldFoodPosBlend: number;
  basketItems: FoodKind[];
  pickedNodeItems: Record<string, number>;
  nodeDigProgress: Record<string, number>;
  basketCloseUpBlend: number;
  doubtQuestionBlend: number;
  doubtProgress: number;
  thoughtBubbleBlend: number;
  thoughtProgress: number;
  activeFoleyEvent: 'none' | 'pick' | 'dig' | 'basket_drop';
  spearEquipped: boolean;
  huntStalkBlend: number;
  caveUnloadedItems: FoodKind[];
  caveCelebrateBlend: number;
  caveChildPhase: CaveChildPhase;
  caveSpearPickedUp: boolean;
  caveZoomBlend: number;
  caveZoomTarget: number;
  activeCaveNodeId: string | null;
  unloadedCaveNodeId?: string | null;
  spearPickupReaching: boolean;
  // Video 3 continuous woodland documentary & smooth expression blending
  prevExpression: FacialExpression;
  expressionBlend: number;
  sleepBlend: number;
  yawnBlend: number;
  privacyOccBlend: number;
  waterContainerCarried: boolean;
  waterContainerFill: number;
  waterDipPulse: number;
  waterDipTilt: number;
  waterDripLevel: number;
  waterDrinkPulse: number;
  splashIntensity: number;
  armDirtLevel: number;
  hairGroomPhase: number;
  heldLeafKind: 'none' | 'broad_leaf' | 'soft_grass';
  heldTwigActive: boolean;
  heldCombActive: boolean;
  educationalCardKind: EducationalCardKind;
  educationalCardBlend: number;
  endLogoFadeBlend: number;
  video3Zone: Video3Zone;
  caveInteriorBlend: number;
  wakeEyesOpen: number;
  waterContainerGroundBlend: number;
  mouthCheekReactBlend: number;
  communityPreset: CommunityPresetKind;
  showNearbyStream: boolean;
  showIrritantPlant: boolean;
  insectLevel: number;
  clothesDebrisLevel: number;
  birthCarePhase: 'none' | 'pregnant' | 'newborn' | 'settlement';
  camZoomMul: number;
  camPanXBias: number;
  camPanYBias: number;
  pourWaterLevel: number;
  saponinLatherLevel: number;
  facingDir: number;
  crampBendBlend: number;
  painSqueezeBlend: number;
  furBloodStain: number;
  clothesWetLevel: number;
  coldWindLevel: number;
  egyptCostumeBlend: number;
  video4Overlay: Video4OverlayKind;
  video4OverlayBlend: number;
  video4OverlayProgress: number;
  video4Focus: Video4FocusTarget;
  camPivotYOffsetMul: number;
  heldPropKind: 'none' | 'skin_water_container' | 'plant_fibres' | 'moss_bundle' | 'firewood_bundle';
  fibreTwistPhase: number;
  groundedWaterVessels: GroundedWaterVesselState[];
  groundedBaskets: GroundedBasketState[];
  pregnancyBelly: number;
  babyCareMode: BabyCareMode;
  activeWaterFoley:
    | 'none'
    | 'yawn'
    | 'foliage_rustle'
    | 'water_dip'
    | 'water_splash'
    | 'groom_brush'
    | 'twig_tap'
    | 'camp_murmur';
}

export interface GroundedWaterVesselState {
  kind: 'gourd' | 'skin_pouch';
  worldDistUnits: number;
  fillLevel: number;
  facingDir: number;
  sceneIndex: number;
  zone?: Video3Zone;
}

export interface GroundedBasketState {
  worldDistUnits: number;
  items: FoodKind[];
  facingDir: number;
  sceneIndex: number;
  zone?: Video3Zone;
}

interface PoseTargets {
  stop: number;
  run: number;
  crouch: number;
  kneel: number;
  bendPickup: number;
  handsOnKnees: number;
  chinHand: number;
  fatigue: number;
  rest: number;
  wipeSweat: number;
  sitRock: number;
  sitLog: number;
  restTree: number;
  sitGround: number;
  sitCampfire: number;
  shelter: number;
  lookHorizon: number;
  observeWildlife: number;
  lookDown: number;
  standUp: number;
  faceViewer: number;
  facingDir: number;
  crampBend: number;
}

export interface KinematicSample {
  t: number;
  dist: number;
  stride: number;
  breath: number;
}

export interface FoodGatherEvent {
  nodeId: string;
  itemIndex: number;
  foodKind: FoodKind;
  targetObject: GatherableObjectKind;
  reachStartSec: number;
  graspSec: number;
  dropSec: number;
  releaseSec: number;
  useGroundedBasket: boolean;
  sourceOffset3D: Vec3Target;
  hasHesitate?: boolean;
  eatAfterPick?: boolean;
}

export interface DoubtEvent {
  startSec: number;
  peakEndSec: number;
  fadeEndSec: number;
}

export interface DigSoilEvent {
  nodeId: string;
  startSec: number;
  endSec: number;
  worldDistUnits: number;
}

export interface BasketGroundEvent {
  nodeId: string;
  putDownStartSec: number;
  groundedStartSec: number;
  pickUpStartSec: number;
  carriedResumeSec: number;
  worldDistUnits: number;
  isSeatedRest?: boolean;
  leaveAtHome?: boolean;
  facingDir?: number;
  sceneIndex?: number;
  zone?: Video3Zone;
}

export interface DiggingStickEvent {
  nodeId: string;
  pickUpStartSec: number;
  heldStartSec: number;
  putDownSec: number;
  worldDistUnits: number;
}

export interface BasketShowcaseEvent {
  startSec: number;
  endSec: number;
  closeUpEndSec: number;
}

export interface CaveHomeEvent {
  kind: 'departure' | 'midpoint_unload' | 'final_return';
  nodeId: string;
  startSec: number;
  endSec: number;
  arriveSec: number;
  standUpSec: number;
  leaveStartSec: number;
  unloadStartSec: number;
  unloadEndSec: number;
  restStartSec: number;
  restEndSec: number;
  spearPutDownSec?: number;
  spearPickUpSec: number;
  worldDistUnits: number;
}

export interface SpearPickupEvent {
  startSec: number;
  graspSec: number;
  endSec: number;
}

export interface WaterVesselGroundEvent {
  id: string;
  kind: 'gourd' | 'skin_pouch';
  putDownStartSec: number;
  groundedStartSec: number;
  pickUpStartSec: number;
  worldDistUnits: number;
  fillLevel: number;
  sceneIndex: number;
  zone?: Video3Zone;
  facingDir: number;
}

export interface BehaviorSpan {
  id: string;
  state: CharacterBehaviorState;
  startSec: number;
  endSec: number;
  sceneIndex: number;
  scene: SceneConfig;
  startDistUnits: number;
  endDistUnits: number;
  startStridePhase: number;
  endStridePhase: number;
  startBreathPhase: number;
  endBreathPhase: number;
  samples: KinematicSample[];
  startExertion: number;
  endExertion: number;
  speedStart: number;
  speedEnd: number;
  fromPose: PoseTargets;
  toPose: PoseTargets;
  transitionSec: number;
  lookMode: 'none' | 'gentle' | 'scan' | 'down' | 'around' | 'horizon';
  headPitchFrom: number;
  headPitchTo: number;
  breathRateFrom: number;
  breathRateTo: number;
  breathDepthFrom: number;
  breathDepthTo: number;
  expression: FacialExpression;
  prevExpression: FacialExpression;
  propAnchor?: BehaviorPropAnchor;
  video3Tag?: Video3SpanTag;
}

export interface Video3SpanTag {
  sleepFrom?: number;
  sleepTo?: number;
  wakeEyesFrom?: number;
  wakeEyesTo?: number;
  caveInteriorFrom?: number;
  caveInteriorTo?: number;
  yawnPeak?: number;
  privacyOccFrom?: number;
  privacyOccTo?: number;
  waterCarried?: boolean;
  waterGroundFrom?: number;
  waterGroundTo?: number;
  waterFillFrom?: number;
  waterFillTo?: number;
  waterDip?: number;
  waterPour?: number;
  waterDrink?: number;
  saponinLather?: number;
  splash?: number;
  armDirtFrom?: number;
  armDirtTo?: number;
  hairGroom?: boolean;
  leafKind?: 'none' | 'broad_leaf' | 'soft_grass';
  twigActive?: boolean;
  combActive?: boolean;
  cheekReact?: number;
  educationalCard?: EducationalCardKind;
  endLogoFade?: boolean;
  communityPreset?: CommunityPresetKind;
  showNearbyStream?: boolean;
  showIrritantPlant?: boolean;
  insectLevel?: number;
  clothesDebrisFrom?: number;
  clothesDebrisTo?: number;
  birthCarePhase?: 'none' | 'pregnant' | 'newborn' | 'settlement';
  heldFoodKind?: FoodKind | null;
  foley?: BehaviorFrameState['activeWaterFoley'];
  armIKMode?:
    | 'none'
    | 'stretch'
    | 'bedding_brace'
    | 'rub_eyes'
    | 'leaf_inspect'
    | 'water_pickup'
    | 'water_dip'
    | 'water_drink'
    | 'water_pour_wash'
    | 'water_bathe_body'
    | 'water_wash_hands'
    | 'water_wash_face'
    | 'water_rinse_clothes'
    | 'hair_comb'
    | 'tooth_cheek_react'
    | 'tooth_twig'
    | 'adornment_adjust'
    | 'eat_food'
    | 'swat_insect'
    | 'belly_comfort'
    | 'clutch_abdomen'
    | 'twist_fibres'
    | 'wash_clothes_stream'
    | 'hang_clothes'
    | 'lean_tree_pain'
    | 'tossing_sleep'
    | 'deep_breathe'
    | 'examine_moss_rock'
    | 'hands_on_lap'
    | 'belly_hold'
    | 'belly_rest_two_hands'
    | 'prepare_food'
    | 'cradle_baby'
    | 'nurse_baby'
    | 'sling_steady';
  pregnancyBellyFrom?: number;
  pregnancyBellyTo?: number;
  babyCareMode?: BabyCareMode;
  crampBendFrom?: number;
  crampBendTo?: number;
  painSqueezeFrom?: number;
  painSqueezeTo?: number;
  furBloodStainFrom?: number;
  furBloodStainTo?: number;
  clothesWetFrom?: number;
  clothesWetTo?: number;
  coldWindLevel?: number;
  egyptCostume?: boolean;
  video4Overlay?: Video4OverlayKind;
  video4Focus?: Video4FocusTarget;
  holdStationary?: boolean;
  basketCarriedOverride?: boolean;
  heldPropKind?: 'none' | 'skin_water_container' | 'plant_fibres' | 'moss_bundle' | 'firewood_bundle';
  camZoomFrom?: number;
  camZoomTo?: number;
  camPivotYFrom?: number;
  camPivotYTo?: number;
  camPanXOverride?: number;
}

export interface Video4CamKeyframe {
  zoomMul: number;
  panXBias: number;
  panYBias: number;
  pivotYOffsetMul: number;
  focus?: Video4FocusTarget;
}

export interface CompiledBehaviorTimeline {
  spans: BehaviorSpan[];
  propAnchors: BehaviorPropAnchor[];
  foodEvents: FoodGatherEvent[];
  digEvents: DigSoilEvent[];
  basketGroundEvents: BasketGroundEvent[];
  diggingStickEvents: DiggingStickEvent[];
  showcaseEvents: BasketShowcaseEvent[];
  doubtEvents: DoubtEvent[];
  caveHomeEvents: CaveHomeEvent[];
  spearPickupEvents: SpearPickupEvent[];
  waterGroundEvents: WaterVesselGroundEvent[];
  totalDurationSec: number;
  signature: string;
  isVideo4?: boolean;
  isVideo5?: boolean;
  camKeyframeStepSec?: number;
  video4CamKeyframes?: Video4CamKeyframe[];
}

export interface TimelineBehaviorResolution {
  behavior: BehaviorFrameState;
  activeSpan: BehaviorSpan;
  activeScene: SceneConfig;
  prevScene: SceneConfig | null;
  nextScene: SceneConfig | null;
  sceneLocalTime: number;
  blendAlpha: number;
  totalDurationSec: number;
  propAnchors: BehaviorPropAnchor[];
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function hash01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function buildNaturalItemDurations(totalBudget: number, count: number, seed: number): number[] {
  const n = Math.max(1, count);
  const rawWeights: number[] = [];
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const w = 0.84 + hash01(seed + i * 19.7) * 0.34;
    rawWeights.push(w);
    sum += w;
  }
  return rawWeights.map((w) => (w / Math.max(0.01, sum)) * totalBudget);
}

/**
 * 4-phase physical digging stick impulse:
 * 0.00..0.34 raise stick, 0.34..0.52 fast downward plunge into soil,
 * 0.52..0.78 earth-resistance pry/lever, 0.78..1.00 draw back cleanly.
 */
export function sampleNaturalDigStroke(phase01: number): {
  plunge: number;
  pryForward: number;
} {
  const p = ((phase01 % 1) + 1) % 1;
  if (p < 0.34) {
    const u = p / 0.34;
    const ease = u * u * (3 - 2 * u);
    return { plunge: lerp(0.18, 0.0, ease), pryForward: 0 };
  }
  if (p < 0.52) {
    const u = (p - 0.34) / 0.18;
    const accel = u * u;
    return { plunge: lerp(0.0, 0.96, accel), pryForward: lerp(0, 0.25, u) };
  }
  if (p < 0.78) {
    const u = (p - 0.52) / 0.26;
    const pry = Math.sin(u * Math.PI);
    return { plunge: lerp(0.96, 0.8, u), pryForward: 0.25 + pry * 0.75 };
  }
  const u = (p - 0.78) / 0.22;
  const ease = u * u * (3 - 2 * u);
  return { plunge: lerp(0.8, 0.18, ease), pryForward: lerp(0.25, 0, ease) };
}

function zeroPose(): PoseTargets {
  return {
    stop: 0,
    run: 0,
    crouch: 0,
    kneel: 0,
    bendPickup: 0,
    handsOnKnees: 0,
    chinHand: 0,
    fatigue: 0,
    rest: 0,
    wipeSweat: 0,
    sitRock: 0,
    sitLog: 0,
    restTree: 0,
    sitGround: 0,
    sitCampfire: 0,
    shelter: 0,
    lookHorizon: 0,
    observeWildlife: 0,
    lookDown: 0,
    standUp: 0,
    faceViewer: 0,
    facingDir: 1,
    crampBend: 0,
  };
}

function lerpPose(a: PoseTargets, b: PoseTargets, t: number): PoseTargets {
  return {
    stop: lerp(a.stop, b.stop, t),
    run: lerp(a.run, b.run, t),
    crouch: lerp(a.crouch, b.crouch, t),
    kneel: lerp(a.kneel, b.kneel, t),
    bendPickup: lerp(a.bendPickup, b.bendPickup, t),
    handsOnKnees: lerp(a.handsOnKnees, b.handsOnKnees, t),
    chinHand: lerp(a.chinHand, b.chinHand, t),
    fatigue: lerp(a.fatigue, b.fatigue, t),
    rest: lerp(a.rest, b.rest, t),
    wipeSweat: lerp(a.wipeSweat, b.wipeSweat, t),
    sitRock: lerp(a.sitRock, b.sitRock, t),
    sitLog: lerp(a.sitLog, b.sitLog, t),
    restTree: lerp(a.restTree, b.restTree, t),
    sitGround: lerp(a.sitGround, b.sitGround, t),
    sitCampfire: lerp(a.sitCampfire, b.sitCampfire, t),
    shelter: lerp(a.shelter, b.shelter, t),
    lookHorizon: lerp(a.lookHorizon, b.lookHorizon, t),
    observeWildlife: lerp(a.observeWildlife, b.observeWildlife, t),
    lookDown: lerp(a.lookDown, b.lookDown, t),
    standUp: lerp(a.standUp, b.standUp, t),
    faceViewer: lerp(a.faceViewer, b.faceViewer, t),
    facingDir: lerp(a.facingDir, b.facingDir, t),
    crampBend: lerp(a.crampBend, b.crampBend, t),
  };
}

function getEffectiveBiome(
  env: EnvironmentId,
  custom?: CustomEnvironmentProfile
): Exclude<EnvironmentId, EnvironmentId.CUSTOM_ENVIRONMENT> {
  if (env === EnvironmentId.CUSTOM_ENVIRONMENT) {
    return custom?.baseBiome ?? EnvironmentId.GRASSLANDS;
  }
  return env;
}

function isBiblicalTargetObject(kind?: string): kind is BehaviorPropAnchorKind {
  return (
    kind === 'nazareth_village' ||
    kind === 'capernaum_village' ||
    kind === 'jerusalem_temple' ||
    kind === 'galilee_boats' ||
    kind === 'synagogue_hall' ||
    kind === 'upper_room' ||
    kind === 'gethsemane_grove' ||
    kind === 'golgotha_hill' ||
    kind === 'empty_tomb' ||
    kind === 'bethany_house' ||
    kind === 'jordan_river'
  );
}

function biomeSupportsTrees(scene: SceneConfig): boolean {
  if (scene.environment === EnvironmentId.CUSTOM_ENVIRONMENT && scene.customProfile) {
    return scene.customProfile.hasTrees;
  }
  const eff = getEffectiveBiome(scene.environment, scene.customProfile);
  return (
    eff === EnvironmentId.AFRICAN_SAVANNA ||
    eff === EnvironmentId.ANCIENT_FOREST ||
    eff === EnvironmentId.GRASSLANDS ||
    eff === EnvironmentId.RIVER_VALLEY ||
    eff === EnvironmentId.MOUNTAIN_LANDSCAPE ||
    eff === EnvironmentId.SNOWY_LANDSCAPE
  );
}

function biomeSupportsLogs(scene: SceneConfig): boolean {
  const eff = getEffectiveBiome(scene.environment, scene.customProfile);
  return (
    biomeSupportsTrees(scene) &&
    (eff === EnvironmentId.AFRICAN_SAVANNA ||
      eff === EnvironmentId.ANCIENT_FOREST ||
      eff === EnvironmentId.RIVER_VALLEY ||
      eff === EnvironmentId.MOUNTAIN_LANDSCAPE ||
      eff === EnvironmentId.GRASSLANDS)
  );
}

function supportsCampfireScene(scene: SceneConfig): boolean {
  const eff = getEffectiveBiome(scene.environment, scene.customProfile);
  const hasFireTime =
    scene.timeOfDay === TimeOfDay.FIRELIGHT ||
    scene.timeOfDay === TimeOfDay.DUSK;
  return (
    Boolean(scene.customProfile?.hasCampfire) ||
    scene.timeOfDay === TimeOfDay.FIRELIGHT ||
    (eff === EnvironmentId.CAVE_SURROUNDINGS && hasFireTime)
  );
}

interface SpanTemplate {
  state: CharacterBehaviorState;
  durationSec: number;
  speedTarget: number;
  pose: Partial<PoseTargets>;
  transitionSec?: number;
  lookMode?: BehaviorSpan['lookMode'];
  headPitch?: number;
  exertionDeltaPerSec?: number;
  expression?: FacialExpression;
  anchorKind?: BehaviorPropAnchorKind;
  anchorAtStart?: boolean;
  anchorAtEnd?: boolean;
  anchorFoodKind?: FoodKind;
  anchorItemCount?: number;
  anchorNodeId?: string;
  anchorCommunityPreset?: CommunityPresetKind;
  reuseHomePreset?: CommunityPresetKind;
  anchorBirthCarePhase?: 'none' | 'pregnant' | 'newborn' | 'settlement';
  anchorSpotQuality?: 'muddy_shallows' | 'clear_cove';
  video3Tag?: Video3SpanTag;
}

function gatheringTargetFromScreenOffset(
  ox: number,
  oy: number,
  z = 4,
  faceViewerBlend = 0.08
): Vec3Target {
  const yawAbs = (1 - clamp(faceViewerBlend, 0, 1)) * (Math.PI * 0.455);
  const sinY = Math.max(0.15, Math.sin(yawAbs));
  const cosY = Math.cos(yawAbs);
  const absZ = Math.abs(z);
  const approxX = ox / sinY;
  const approxCamZ = approxX * cosY - absZ * sinY;
  const persp = 1 + approxCamZ * 0.0016;
  const targetX = (ox / persp - absZ * cosY) / sinY;
  const targetY = (-oy + 4) / persp;
  return { x: targetX, y: targetY, z: absZ };
}

function poseFromPartial(p: Partial<PoseTargets>): PoseTargets {
  return { ...zeroPose(), ...p };
}

type RestPoseKey =
  | 'sitRock'
  | 'sitLog'
  | 'restTree'
  | 'sitGround'
  | 'sitCampfire'
  | 'shelter';

function pickRestKind(
  scene: SceneConfig,
  seed: number
): { anchorKind: BehaviorPropAnchorKind; poseKey: RestPoseKey } {
  if (supportsCampfireScene(scene)) {
    const useRock =
      !biomeSupportsLogs(scene) || hash01(seed + 4.9) > 0.58;
    return {
      anchorKind: 'campfire',
      poseKey: useRock ? 'sitRock' : 'sitLog',
    };
  }
  const candidates: { anchorKind: BehaviorPropAnchorKind; poseKey: RestPoseKey }[] = [
    { anchorKind: 'rock', poseKey: 'sitRock' },
  ];
  if (biomeSupportsLogs(scene)) {
    candidates.push({ anchorKind: 'log', poseKey: 'sitLog' });
  }
  if (biomeSupportsTrees(scene)) {
    candidates.push({
      anchorKind: 'tree',
      poseKey: biomeSupportsLogs(scene) ? 'sitLog' : 'sitRock',
    });
  }
  const idx = Math.floor(hash01(seed + 7.3) * candidates.length) % candidates.length;
  return candidates[idx] ?? { anchorKind: 'rock', poseKey: 'sitRock' };
}



function pickSnackFruitForScene(
  scene: SceneConfig,
  seed: number
): {
  anchorKind: 'fruit_tree' | 'berry_bush';
  foodKind: FoodKind;
  offset: [number, number];
  isBush: boolean;
} {
  if (biomeSupportsTrees(scene)) {
    const fruits: FoodKind[] =
      scene.environment === EnvironmentId.AFRICAN_SAVANNA
        ? ['marula_fruit', 'wild_fig']
        : ['wild_fig', 'wild_plum', 'marula_fruit'];
    const idx = Math.floor(hash01(seed + 19.3) * fruits.length) % fruits.length;
    return {
      anchorKind: 'fruit_tree',
      foodKind: fruits[idx] ?? 'marula_fruit',
      offset: [28, -148],
      isBush: false,
    };
  }
  return {
    anchorKind: 'berry_bush',
    foodKind: 'bush_berry',
    offset: [33, -46],
    isBush: true,
  };
}

function createEmptyPendingMeta(): PendingGatheringMeta {
  return {
    foodEvents: [],
    digEvents: [],
    basketGroundEvents: [],
    diggingStickEvents: [],
    showcaseEvents: [],
    doubtEvents: [],
    caveHomeEvents: [],
    spearPickupEvents: [],
  };
}

function buildManualTimedJourney(
  scenes: SceneConfig[],
  totalDurationSec: number,
  settings: CharacterActivitySettings
): {
  templates: { tpl: SpanTemplate; tStart: number; tEnd: number }[];
  pendingMeta: PendingGatheringMeta;
} {
  const templates: { tpl: SpanTemplate; tStart: number; tEnd: number }[] = [];
  const pendingMeta = createEmptyPendingMeta();
  // Viewer-fatigue rule: never walk more than 35s continuously without pausing/resting/thinking
  const walkSec = clamp(settings.walkDurationSec, 5, 32);
  const restSec = clamp(settings.restDurationSec, 2, 600);

  let cursor = 0;
  let cycleIdx = 0;

  const pushWalkSegment = (dur: number) => {
    // Partition long steady walks into 16s spans with natural non-fatiguing head glances
    let rem = dur;
    let chunkIdx = 0;
    while (rem > 0.05) {
      const len = rem <= 20 ? rem : 16;
      const start = cursor;
      const end = Math.min(totalDurationSec, start + len);
      if (end > start + 0.04) {
        const glanceAround = chunkIdx % 2 === 1;
        const walkExpr =
          chunkIdx % 4 === 0
            ? FacialExpression.DETERMINED
            : chunkIdx % 4 === 1
              ? FacialExpression.CURIOUS
              : chunkIdx % 4 === 2
                ? FacialExpression.CONFIDENT
                : FacialExpression.ALERT;
        templates.push({
          tpl: {
            state: CharacterBehaviorState.WALKING,
            durationSec: end - start,
            speedTarget: 0.94,
            pose: { stop: 0 },
            transitionSec: 0.8,
            lookMode: glanceAround ? 'around' : 'gentle',
            exertionDeltaPerSec: settings.heavyBreathingEnabled ? 0.008 : 0.0,
            expression: walkExpr,
          },
          tStart: start,
          tEnd: end,
        });
      }
      cursor = end;
      rem -= end - start;
      chunkIdx++;
    }
  };

  const pushPluckAndEatBreak = (
    subScene: SceneConfig,
    nodeId: string,
    seed: number,
    maxDur: number
  ) => {
    const avail = Math.min(5.15, maxDur);
    if (avail < 3.4) return false;
    const snack = pickSnackFruitForScene(subScene, seed);
    const scale = avail / 5.15;
    const spotDur = 0.75 * scale;
    const reachDur = 1.45 * scale;
    const eatDur = Math.max(1.2, avail - spotDur - reachDur);

    templates.push({
      tpl: {
        state: CharacterBehaviorState.STOPPING,
        durationSec: spotDur,
        speedTarget: 0,
        pose: { stop: 1, faceViewer: 0.14 },
        transitionSec: Math.min(0.55, spotDur * 0.75),
        lookMode: snack.isBush ? 'down' : 'horizon',
        headPitch: snack.isBush ? 0.18 : -0.14,
        exertionDeltaPerSec: -0.02,
        expression: FacialExpression.CURIOUS,
        anchorKind: snack.anchorKind,
        anchorAtEnd: true,
        anchorFoodKind: snack.foodKind,
        anchorItemCount: 3,
        anchorNodeId: nodeId,
      },
      tStart: cursor,
      tEnd: cursor + spotDur,
    });
    cursor += spotDur;

    const reachStartSec = cursor;
    templates.push({
      tpl: {
        state: snack.isBush
          ? CharacterBehaviorState.PICKING_BERRIES
          : CharacterBehaviorState.REACHING_BRANCH,
        durationSec: reachDur,
        speedTarget: 0,
        pose: snack.isBush
          ? { stop: 1, crouch: 0.72, bendPickup: 0.24, lookDown: 0.55, faceViewer: 0.14 }
          : { stop: 1, faceViewer: 0.12 },
        transitionSec: Math.min(0.6, reachDur * 0.68),
        lookMode: snack.isBush ? 'down' : 'none',
        headPitch: snack.isBush ? 0.16 : -0.18,
        exertionDeltaPerSec: -0.01,
        expression: FacialExpression.CURIOUS,
      },
      tStart: cursor,
      tEnd: cursor + reachDur,
    });
    cursor += reachDur;

    const graspSec = cursor;
    const eatEnd = cursor + eatDur;
    const dropSec = graspSec + eatDur * 0.76;

    pendingMeta.foodEvents.push({
      nodeId,
      itemIndex: 0,
      foodKind: snack.foodKind,
      targetObject: snack.anchorKind,
      reachStartSec,
      graspSec,
      dropSec,
      releaseSec: eatEnd,
      useGroundedBasket: false,
      eatAfterPick: true,
      sourceOffset3D: gatheringTargetFromScreenOffset(
        snack.offset[0],
        snack.offset[1],
        4,
        0.08
      ),
    });

    templates.push({
      tpl: {
        state: CharacterBehaviorState.OBSERVING,
        durationSec: eatDur,
        speedTarget: 0,
        pose: { stop: 1, faceViewer: 0.28 },
        transitionSec: 0.55,
        lookMode: 'gentle',
        headPitch: 0.02,
        exertionDeltaPerSec: -0.09,
        expression: FacialExpression.HAPPY,
      },
      tStart: cursor,
      tEnd: eatEnd,
    });
    cursor = eatEnd;
    return true;
  };

  if (!settings.fatigueEnabled) {
    while (cursor < totalDurationSec - 0.1) {
      const segmentWalkDur = Math.min(
        Math.min(walkSec, 22),
        totalDurationSec - cursor
      );
      if (segmentWalkDur > 0.05) {
        pushWalkSegment(segmentWalkDur);
      }
      if (cursor >= totalDurationSec - 0.1) break;

      const rem = totalDurationSec - cursor;
      const pauseScene = findSceneAtTime(scenes, cursor + 1).scene;
      const freeKind = cycleIdx % 4;
      if (freeKind === 0) {
        const thinkDur = Math.min(4.8, rem);
        templates.push({
          tpl: {
            state: CharacterBehaviorState.THINKING,
            durationSec: thinkDur,
            speedTarget: 0,
            pose: { stop: 1, chinHand: 0.74, faceViewer: 0.24 },
            transitionSec: Math.min(0.75, thinkDur * 0.4),
            lookMode: 'around',
            headPitch: 0.02,
            exertionDeltaPerSec: -0.04,
            expression: FacialExpression.THOUGHTFUL,
          },
          tStart: cursor,
          tEnd: cursor + thinkDur,
        });
        cursor += thinkDur;
      } else if (freeKind === 1) {
        if (!pushPluckAndEatBreak(pauseScene, `manual_eat_free_${cycleIdx}`, pauseScene.worldSeed + cycleIdx * 13.7, rem)) {
          pushWalkSegment(rem);
        }
      } else if (freeKind === 2 && rem >= 3.8) {
        const trackDur = Math.min(3.65, rem - 1.1);
        templates.push({
          tpl: {
            state: CharacterBehaviorState.TRACKING,
            durationSec: trackDur,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.86, lookDown: 0.86, faceViewer: 0.14 },
            transitionSec: Math.min(0.8, trackDur * 0.45),
            lookMode: 'down',
            headPitch: 0.24,
            exertionDeltaPerSec: -0.03,
            expression: FacialExpression.CURIOUS,
            anchorKind: 'tracks',
            anchorAtEnd: true,
          },
          tStart: cursor,
          tEnd: cursor + trackDur,
        });
        cursor += trackDur;
        const standDur = Math.min(1.15, totalDurationSec - cursor);
        if (standDur > 0.15) {
          templates.push({
            tpl: {
              state: CharacterBehaviorState.STANDING,
              durationSec: standDur,
              speedTarget: 0,
              pose: { stop: 1, standUp: 0.56, faceViewer: 0.14 },
              transitionSec: standDur * 0.85,
              lookMode: 'horizon',
              headPitch: 0,
              expression: FacialExpression.DETERMINED,
            },
            tStart: cursor,
            tEnd: cursor + standDur,
          });
          cursor += standDur;
        }
      } else {
        const obsDur = Math.min(4.8, rem);
        templates.push({
          tpl: {
            state: CharacterBehaviorState.OBSERVING,
            durationSec: obsDur,
            speedTarget: 0,
            pose: { stop: 1, lookHorizon: 0.35, observeWildlife: 0.88, faceViewer: 0.18 },
            transitionSec: Math.min(0.75, obsDur * 0.4),
            lookMode: 'around',
            headPitch: -0.04,
            exertionDeltaPerSec: -0.04,
            expression: FacialExpression.CURIOUS,
          },
          tStart: cursor,
          tEnd: cursor + obsDur,
        });
        cursor += obsDur;
      }
      cycleIdx++;
    }
    return { templates, pendingMeta };
  }

  while (cursor < totalDurationSec - 0.1) {
    const remaining = totalDurationSec - cursor;
    const vignetteIdx = cycleIdx % 8;

    // 1. Walking duration before next natural life moment
    const walkBudget = Math.min(remaining, walkSec);
    const shouldSlowdown =
      (vignetteIdx === 6 || vignetteIdx === 7) &&
      settings.gradualSlowdownEnabled &&
      walkSec >= 8;
    const slowdownDur = shouldSlowdown
      ? Math.min(walkBudget, Math.min(5.2, Math.max(2.2, walkSec * 0.18)))
      : 0;
    const steadyDur = Math.max(0, walkBudget - slowdownDur);

    if (steadyDur > 0.05) {
      pushWalkSegment(steadyDur);
    }

    if (slowdownDur > 0.05 && cursor < totalDurationSec - 0.05) {
      const sStart = cursor;
      const sEnd = Math.min(totalDurationSec, sStart + slowdownDur);
      templates.push({
        tpl: {
          state: CharacterBehaviorState.SLOW_WALKING,
          durationSec: sEnd - sStart,
          speedTarget: 0.52,
          pose: { stop: 0, fatigue: 0.64 },
          transitionSec: Math.max(0.8, (sEnd - sStart) * 0.85),
          lookMode: 'down',
          headPitch: 0.12,
          exertionDeltaPerSec: settings.heavyBreathingEnabled ? 0.07 : 0.01,
          expression: FacialExpression.SAD,
        },
        tStart: sStart,
        tEnd: sEnd,
      });
      cursor = sEnd;
    }

    if (cursor >= totalDurationSec - 0.1) break;

    const midScene = findSceneAtTime(scenes, cursor + 1.5).scene;
    const hasBasketHere = midScene.prop === PropType.BASKET;
    const heavy = settings.heavyBreathingEnabled;
    const remAfterWalk = totalDurationSec - cursor;

    if (vignetteIdx === 0 || vignetteIdx === 4) {
      // Vignette A: Stop to think 💭 & weigh trail direction
      const thinkDur = Math.min(4.85, remAfterWalk);
      templates.push({
        tpl: {
          state: CharacterBehaviorState.THINKING,
          durationSec: thinkDur,
          speedTarget: 0,
          pose: { stop: 1, chinHand: 0.74, faceViewer: 0.24 },
          transitionSec: Math.min(0.75, thinkDur * 0.42),
          lookMode: 'around',
          headPitch: 0.02,
          exertionDeltaPerSec: -0.05,
          expression: FacialExpression.THOUGHTFUL,
        },
        tStart: cursor,
        tEnd: cursor + thinkDur,
      });
      cursor += thinkDur;
    } else if (vignetteIdx === 1 || vignetteIdx === 5) {
      // Vignette B: Spot wild fruit tree or berry bush, pluck & eat a fruit!
      const ate = pushPluckAndEatBreak(
        midScene,
        `manual_eat_${cycleIdx}`,
        midScene.worldSeed + cycleIdx * 21.3,
        remAfterWalk
      );
      if (!ate) {
        pushWalkSegment(remAfterWalk);
      }
    } else if (vignetteIdx === 3 && remAfterWalk >= 3.8) {
      // Vignette C: Crouch down to inspect animal tracks / trail plants, then stand upright
      const trackDur = Math.min(3.65, remAfterWalk - 1.15);
      templates.push({
        tpl: {
          state: CharacterBehaviorState.TRACKING,
          durationSec: trackDur,
          speedTarget: 0,
          pose: { stop: 1, crouch: 0.86, lookDown: 0.86, faceViewer: 0.14 },
          transitionSec: Math.min(0.8, trackDur * 0.45),
          lookMode: 'down',
          headPitch: 0.24,
          exertionDeltaPerSec: -0.03,
          expression: FacialExpression.CURIOUS,
          anchorKind: 'tracks',
          anchorAtEnd: true,
        },
        tStart: cursor,
        tEnd: cursor + trackDur,
      });
      cursor += trackDur;

      const standDur = Math.min(1.15, totalDurationSec - cursor);
      if (standDur > 0.15) {
        templates.push({
          tpl: {
            state: CharacterBehaviorState.STANDING,
            durationSec: standDur,
            speedTarget: 0,
            pose: { stop: 1, standUp: 0.56, faceViewer: 0.14 },
            transitionSec: standDur * 0.85,
            lookMode: 'horizon',
            headPitch: 0,
            expression: FacialExpression.DETERMINED,
          },
          tStart: cursor,
          tEnd: cursor + standDur,
        });
        cursor += standDur;
      }
    } else if (vignetteIdx === 2 || vignetteIdx === 6) {
      // Vignette D: Watch distant wildlife / gaze across horizon or gently wipe brow
      if (settings.wipeSweatEnabled && vignetteIdx === 6) {
        const wipeDur = Math.min(4.5, remAfterWalk);
        templates.push({
          tpl: {
            state: CharacterBehaviorState.WIPING_SWEAT,
            durationSec: wipeDur,
            speedTarget: 0,
            pose: { stop: 1, fatigue: 0.5, wipeSweat: 0.92, faceViewer: 0.22 },
            transitionSec: Math.min(0.8, wipeDur * 0.45),
            lookMode: 'gentle',
            headPitch: 0.04,
            exertionDeltaPerSec: -0.07,
            expression: FacialExpression.RELIEVED,
          },
          tStart: cursor,
          tEnd: cursor + wipeDur,
        });
        cursor += wipeDur;
      } else {
        const obsDur = Math.min(4.85, remAfterWalk);
        templates.push({
          tpl: {
            state: CharacterBehaviorState.OBSERVING,
            durationSec: obsDur,
            speedTarget: 0,
            pose: { stop: 1, lookHorizon: vignetteIdx === 2 ? 0.3 : 0.82, observeWildlife: vignetteIdx === 2 ? 0.88 : 0.25, faceViewer: 0.18 },
            transitionSec: Math.min(0.75, obsDur * 0.42),
            lookMode: vignetteIdx === 2 ? 'around' : 'horizon',
            headPitch: -0.04,
            exertionDeltaPerSec: -0.05,
            expression: FacialExpression.CURIOUS,
          },
          tStart: cursor,
          tEnd: cursor + obsDur,
        });
        cursor += obsDur;
      }
    } else {
      // Vignette E (rare: 1 out of 8 cycles): Single brief seated rest on rock/log
      if (heavy || settings.wipeSweatEnabled || !settings.sittingEnabled) {
        const fatigueDur = Math.min(1.8, totalDurationSec - cursor);
        if (fatigueDur > 0.15) {
          templates.push({
            tpl: {
              state: CharacterBehaviorState.FATIGUED,
              durationSec: fatigueDur,
              speedTarget: 0,
              pose: {
                stop: 1,
                fatigue: 0.9,
                handsOnKnees: heavy ? 0.86 : 0.35,
                rest: heavy ? 0.84 : 0.28,
                faceViewer: 0.18,
              },
              transitionSec: Math.min(0.85, fatigueDur * 0.65),
              lookMode: 'down',
              headPitch: 0.22,
              exertionDeltaPerSec: heavy ? 0.1 : 0.01,
              expression: FacialExpression.SAD,
            },
            tStart: cursor,
            tEnd: cursor + fatigueDur,
          });
          cursor += fatigueDur;
        }
      }

      if (cursor >= totalDurationSec - 0.1) break;

      if (settings.wipeSweatEnabled) {
        const wipeDur = Math.min(2.2, totalDurationSec - cursor);
        if (wipeDur > 0.15) {
          templates.push({
            tpl: {
              state: CharacterBehaviorState.WIPING_SWEAT,
              durationSec: wipeDur,
              speedTarget: 0,
              pose: { stop: 1, fatigue: 0.68, wipeSweat: 1, faceViewer: 0.22 },
              transitionSec: Math.min(0.8, wipeDur * 0.55),
              lookMode: 'gentle',
              headPitch: 0.06,
              exertionDeltaPerSec: -0.05,
              expression: FacialExpression.SAD,
            },
            tStart: cursor,
            tEnd: cursor + wipeDur,
          });
          cursor += wipeDur;
        }
      }

      if (cursor >= totalDurationSec - 0.1) break;

      if (heavy || settings.wipeSweatEnabled || !settings.sittingEnabled) {
        const approachSeatDur = Math.min(3.2, totalDurationSec - cursor);
        if (approachSeatDur > 0.25) {
          templates.push({
            tpl: {
              state: CharacterBehaviorState.SLOW_WALKING,
              durationSec: approachSeatDur,
              speedTarget: 0.64,
              pose: { stop: 0, fatigue: 0.35 },
              transitionSec: 0.7,
              lookMode: 'around',
              headPitch: 0.04,
              exertionDeltaPerSec: -0.02,
              expression: FacialExpression.THOUGHTFUL,
            },
            tStart: cursor,
            tEnd: cursor + approachSeatDur,
          });
          cursor += approachSeatDur;
        }
      }

      if (cursor >= totalDurationSec - 0.1) break;

      if (settings.sittingEnabled && cursor < totalDurationSec - 0.1) {
        // Single brief seated rest per rest vignette (no repeated multi-sit loops)
        const subScene = findSceneAtTime(scenes, cursor + 1).scene;
        const restSurface = pickRestKind(
          subScene,
          subScene.worldSeed + cycleIdx * 17.3
        );
        const restNodeId = `manual_rest_basket_${cycleIdx}_0`;
        const sitPose: Partial<PoseTargets> = {
          stop: 1,
          [restSurface.poseKey]: 1,
          faceViewer: 0.2,
        };

        let putBasketStart = cursor;
        let groundedStart = cursor;
        if (hasBasketHere) {
          const placeBasketDur = Math.min(0.85, totalDurationSec - cursor);
          if (placeBasketDur > 0.15) {
            putBasketStart = cursor;
            templates.push({
              tpl: {
                state: CharacterBehaviorState.PLACING_BASKET,
                durationSec: placeBasketDur,
                speedTarget: 0,
                pose: { stop: 1, crouch: 0.78, bendPickup: 0.65, lookDown: 0.72, faceViewer: 0.14 },
                transitionSec: Math.min(0.7, placeBasketDur * 0.78),
                lookMode: 'down',
                headPitch: 0.2,
                exertionDeltaPerSec: -0.02,
                expression: FacialExpression.THOUGHTFUL,
                anchorKind: restSurface.anchorKind,
                anchorAtEnd: true,
                anchorNodeId: restNodeId,
              },
              tStart: cursor,
              tEnd: cursor + placeBasketDur,
            });
            cursor += placeBasketDur;
            groundedStart = cursor;
          }
        }

        if (cursor < totalDurationSec - 0.15) {
          const sitTransDur = Math.min(hasBasketHere ? 0.95 : 1.05, totalDurationSec - cursor);
          templates.push({
            tpl: {
              state: CharacterBehaviorState.SITTING,
              durationSec: sitTransDur,
              speedTarget: 0,
              pose: sitPose,
              transitionSec: sitTransDur * 0.92,
              lookMode: 'gentle',
              headPitch: 0.05,
              exertionDeltaPerSec: -0.06,
              expression: FacialExpression.THOUGHTFUL,
              ...(hasBasketHere
                ? {}
                : { anchorKind: restSurface.anchorKind, anchorAtEnd: true }),
            },
            tStart: cursor,
            tEnd: cursor + sitTransDur,
          });
          cursor += sitTransDur;
        }

        const maxSitRestHere = hasBasketHere ? 2.0 : 3.35;
        if (cursor < totalDurationSec - 0.05) {
          const effectiveRestDur = Math.min(maxSitRestHere, restSec, totalDurationSec - cursor);
          if (effectiveRestDur > 0.05) {
            templates.push({
              tpl: {
                state: CharacterBehaviorState.RESTING,
                durationSec: effectiveRestDur,
                speedTarget: 0,
                pose: sitPose,
                transitionSec: 0.4,
                lookMode: 'around',
                headPitch: -0.02,
                exertionDeltaPerSec: -0.1,
                expression: FacialExpression.HAPPY,
              },
              tStart: cursor,
              tEnd: cursor + effectiveRestDur,
            });
            cursor += effectiveRestDur;
          }
        }

        let pickUpStart = totalDurationSec + 5;
        let carriedResume = totalDurationSec + 6;
        if (cursor < totalDurationSec - 0.1) {
          const standDur = Math.min(hasBasketHere ? 0.95 : 1.0, totalDurationSec - cursor);
          if (standDur > 0.15) {
            templates.push({
              tpl: {
                state: CharacterBehaviorState.STANDING,
                durationSec: standDur,
                speedTarget: 0,
                pose: { stop: 1, standUp: 0.5, faceViewer: 0.12 },
                transitionSec: standDur * 0.92,
                lookMode: 'horizon',
                headPitch: 0,
                exertionDeltaPerSec: -0.05,
                expression: FacialExpression.DETERMINED,
              },
              tStart: cursor,
              tEnd: cursor + standDur,
            });
            cursor += standDur;
          }

          if (hasBasketHere && cursor < totalDurationSec - 0.1) {
            const retrieveDur = Math.min(0.85, totalDurationSec - cursor);
            if (retrieveDur > 0.15) {
              pickUpStart = cursor;
              templates.push({
                tpl: {
                  state: CharacterBehaviorState.RETRIEVING_BASKET,
                  durationSec: retrieveDur,
                  speedTarget: 0,
                  pose: { stop: 1, crouch: 0.76, bendPickup: 0.62, lookDown: 0.6, faceViewer: 0.14 },
                  transitionSec: Math.min(0.7, retrieveDur * 0.8),
                  lookMode: 'down',
                  headPitch: 0.14,
                  exertionDeltaPerSec: -0.02,
                  expression: FacialExpression.DETERMINED,
                },
                tStart: cursor,
                tEnd: cursor + retrieveDur,
              });
              cursor += retrieveDur;
              carriedResume = cursor;
            }
          }
        }

        if (hasBasketHere) {
          pendingMeta.basketGroundEvents.push({
            nodeId: restNodeId,
            putDownStartSec: putBasketStart,
            groundedStartSec: groundedStart,
            pickUpStartSec: pickUpStart,
            carriedResumeSec: carriedResume,
            worldDistUnits: 0,
            isSeatedRest: true,
          });
        }
      } else {
        const standingRestDur = Math.min(5.0, restSec, totalDurationSec - cursor);
        if (standingRestDur > 0.05) {
          templates.push({
            tpl: {
              state: CharacterBehaviorState.THINKING,
              durationSec: standingRestDur,
              speedTarget: 0,
              pose: { stop: 1, chinHand: 0.68, faceViewer: 0.22 },
              transitionSec: 0.75,
              lookMode: 'around',
              headPitch: 0,
              exertionDeltaPerSec: -0.09,
              expression: FacialExpression.THOUGHTFUL,
            },
            tStart: cursor,
            tEnd: cursor + standingRestDur,
          });
          cursor += standingRestDur;
        }
      }
    }

    cycleIdx++;
  }

  return { templates, pendingMeta };
}

function getBaseStrideForGait(gait: GaitStyle): number {
  switch (gait) {
    case GaitStyle.SLOW_JOURNEY:
      return 22;
    case GaitStyle.TIRED:
      return 20;
    case GaitStyle.CAUTIOUS:
      return 21;
    case GaitStyle.NATURAL:
    default:
      return 24;
  }
}

function getStrideHalfForPose(pose: PoseTargets, baseStride: number): number {
  const fatigueScale = 1 - pose.fatigue * 0.22;
  return baseStride * fatigueScale * lerp(1.0, 1.28, pose.run);
}

function getStanceRatioForPose(pose: PoseTargets): number {
  return lerp(0.58, 0.42, pose.run);
}

function findSceneAtTime(
  scenes: SceneConfig[],
  t: number
): { scene: SceneConfig; index: number } {
  let cursor = 0;
  for (let i = 0; i < scenes.length; i++) {
    const end = cursor + scenes[i].durationSec;
    if (t < end || i === scenes.length - 1) {
      return { scene: scenes[i], index: i };
    }
    cursor = end;
  }
  return { scene: scenes[0], index: 0 };
}

const KINEMATIC_STEP_DT = 0.025;

function integratePoseInterval(
  span: BehaviorSpan,
  t0: number,
  t1: number,
  dur: number,
  state: { dist: number; stridePhase: number; breathPhase: number }
): void {
  const segDur = t1 - t0;
  if (segDur <= 1e-7) return;
  const midT = (t0 + t1) * 0.5;
  const blend = smoothstep(0, span.transitionSec, midT);
  const pose = lerpPose(span.fromPose, span.toPose, blend);
  const speedMul = lerp(span.speedStart, span.speedEnd, blend);
  const velUnits = speedMul * clamp(span.scene.walkSpeed, 0.4, 1.6);
  const travelDirSign = pose.facingDir < 0 ? -1 : 1;

  state.dist += velUnits * travelDirSign * segDur;

  const baseStride = getBaseStrideForGait(span.scene.gait);
  const strideHalf = getStrideHalfForPose(pose, baseStride);
  const stanceRatio = getStanceRatioForPose(pose);
  const cyclesPerSec =
    velUnits > 0.01
      ? (velUnits * 96.667 * stanceRatio) / Math.max(20, 2 * strideHalf)
      : 0;
  state.stridePhase += cyclesPerSec * Math.PI * 2 * segDur;

  const breathRate = lerp(span.breathRateFrom, span.breathRateTo, midT / dur);
  state.breathPhase += breathRate * segDur;
}

function integrateSpanKinematics(span: BehaviorSpan): void {
  const dur = Math.max(0.001, span.endSec - span.startSec);
  const state = {
    dist: span.startDistUnits,
    stridePhase: span.startStridePhase,
    breathPhase: span.startBreathPhase,
  };
  const samples: KinematicSample[] = [
    {
      t: 0,
      dist: state.dist,
      stride: state.stridePhase,
      breath: state.breathPhase,
    },
  ];

  let cursor = 0;
  while (cursor + KINEMATIC_STEP_DT < dur - 1e-7) {
    const nextT = cursor + KINEMATIC_STEP_DT;
    integratePoseInterval(span, cursor, nextT, dur, state);
    samples.push({
      t: nextT,
      dist: state.dist,
      stride: state.stridePhase,
      breath: state.breathPhase,
    });
    cursor = nextT;
  }
  if (dur - cursor > 1e-7) {
    integratePoseInterval(span, cursor, dur, dur, state);
    samples.push({
      t: dur,
      dist: state.dist,
      stride: state.stridePhase,
      breath: state.breathPhase,
    });
  }

  span.samples = samples;
  span.endDistUnits = state.dist;
  span.endStridePhase = state.stridePhase;
  span.endBreathPhase = state.breathPhase;
}

function sampleSpanKinematics(
  span: BehaviorSpan,
  localT: number
): { dist: number; stridePhase: number; breathPhase: number } {
  const samples = span.samples;
  if (samples.length === 0) {
    return {
      dist: span.startDistUnits,
      stridePhase: span.startStridePhase,
      breathPhase: span.startBreathPhase,
    };
  }
  if (localT <= 0) {
    return {
      dist: samples[0].dist,
      stridePhase: samples[0].stride,
      breathPhase: samples[0].breath,
    };
  }
  const last = samples[samples.length - 1];
  if (localT >= last.t) {
    return {
      dist: last.dist,
      stridePhase: last.stride,
      breathPhase: last.breath,
    };
  }

  const idx = Math.min(
    samples.length - 2,
    Math.max(0, Math.floor(localT / KINEMATIC_STEP_DT))
  );
  const s0 = samples[idx];
  const s1 = samples[idx + 1];
  const frac = clamp((localT - s0.t) / Math.max(1e-7, s1.t - s0.t), 0, 1);
  return {
    dist: lerp(s0.dist, s1.dist, frac),
    stridePhase: lerp(s0.stride, s1.stride, frac),
    breathPhase: lerp(s0.breath, s1.breath, frac),
  };
}

function buildManualActionPreviewJourney(
  scene: SceneConfig,
  totalDurationSec: number,
  settings: CharacterActivitySettings
): {
  templates: { tpl: SpanTemplate; tStart: number; tEnd: number }[];
  pendingMeta: PendingGatheringMeta;
} {
  const templates: { tpl: SpanTemplate; tStart: number; tEnd: number }[] = [];
  const pendingMeta = createEmptyPendingMeta();
  let cursor = 0;
  const push = (tpl: Omit<SpanTemplate, 'durationSec'>, dur: number) => {
    if (cursor >= totalDurationSec - 0.04) return;
    const end = Math.min(totalDurationSec, cursor + Math.max(0.1, dur));
    templates.push({
      tpl: {
        ...tpl,
        durationSec: end - cursor,
        expression: scene.expression,
      },
      tStart: cursor,
      tEnd: end,
    });
    cursor = end;
  };

  const pushRemainderWalk = (speed = 0.94, lookMode: BehaviorSpan['lookMode'] = 'gentle') => {
    const rem = totalDurationSec - cursor;
    if (rem > 0.04) {
      push(
        {
          state: CharacterBehaviorState.WALKING,
          speedTarget: speed,
          pose: { stop: 0 },
          transitionSec: 0.7,
          lookMode,
          exertionDeltaPerSec: -0.02,
        },
        rem
      );
    }
  };

  const heavy = settings.heavyBreathingEnabled;
  const hasBasket = scene.prop === PropType.BASKET;

  const runSeatedRestWithBasketHandling = (anchorKind: 'rock' | 'tree' | 'ground', poseKey: RestPoseKey, restSec: number) => {
    const restNodeId = `preview_rest_basket_${anchorKind}`;
    let putStart = cursor;
    let groundedStart = cursor;
    if (hasBasket) {
      putStart = cursor;
      push(
        {
          state: CharacterBehaviorState.PLACING_BASKET,
          speedTarget: 0,
          pose: { stop: 1, crouch: 0.78, bendPickup: 0.65, lookDown: 0.72, faceViewer: 0.14 },
          transitionSec: 0.7,
          lookMode: 'down',
          headPitch: 0.2,
          anchorKind,
          anchorAtEnd: true,
          anchorNodeId: restNodeId,
        },
        0.9
      );
      groundedStart = cursor;
    }

    push(
      {
        state: CharacterBehaviorState.SITTING,
        speedTarget: 0,
        pose: { stop: 1, [poseKey]: 1, faceViewer: 0.2 },
        transitionSec: 0.85,
        lookMode: 'gentle',
        headPitch: 0.04,
        ...(hasBasket ? {} : { anchorKind, anchorAtEnd: true }),
      },
      1.0
    );
    const cappedRestSec = Math.min(restSec, hasBasket ? 2.0 : 3.6);
    push(
      {
        state: CharacterBehaviorState.RESTING,
        speedTarget: 0,
        pose: { stop: 1, [poseKey]: 1, faceViewer: 0.24 },
        transitionSec: 0.35,
        lookMode: 'around',
      },
      cappedRestSec
    );
    push(
      {
        state: CharacterBehaviorState.STANDING,
        speedTarget: 0,
        pose: { stop: 1, standUp: 0.55, faceViewer: 0.12 },
        transitionSec: 0.85,
        lookMode: 'horizon',
      },
      0.95
    );

    let pickStart = totalDurationSec + 5;
    let carriedResume = totalDurationSec + 6;
    if (hasBasket && cursor < totalDurationSec - 0.1) {
      pickStart = cursor;
      push(
        {
          state: CharacterBehaviorState.RETRIEVING_BASKET,
          speedTarget: 0,
          pose: { stop: 1, crouch: 0.76, bendPickup: 0.62, lookDown: 0.6, faceViewer: 0.14 },
          transitionSec: 0.7,
          lookMode: 'down',
          headPitch: 0.14,
        },
        0.9
      );
      carriedResume = cursor;
    }

    if (hasBasket) {
      pendingMeta.basketGroundEvents.push({
        nodeId: restNodeId,
        putDownStartSec: putStart,
        groundedStartSec: groundedStart,
        pickUpStartSec: pickStart,
        carriedResumeSec: carriedResume,
        worldDistUnits: 0,
        isSeatedRest: true,
      });
    }
  };

  switch (scene.actionMode) {
    case ActionMode.WALK_LOOK_AROUND:
      push(
        {
          state: CharacterBehaviorState.WALKING,
          speedTarget: 0.9,
          pose: { stop: 0, faceViewer: 0.14 },
          transitionSec: 0.6,
          lookMode: 'around',
          exertionDeltaPerSec: 0.005,
        },
        totalDurationSec
      );
      break;

    case ActionMode.STOP_OBSERVE:
      push(
        {
          state: CharacterBehaviorState.WALKING,
          speedTarget: 0.92,
          pose: { stop: 0 },
          transitionSec: 0.5,
          lookMode: 'gentle',
        },
        1.4
      );
      push(
        {
          state: CharacterBehaviorState.OBSERVING,
          speedTarget: 0,
          pose: { stop: 1, faceViewer: 0.25 },
          transitionSec: 0.85,
          lookMode: 'around',
        },
        5.4
      );
      pushRemainderWalk();
      break;

    case ActionMode.LOOK_THOUGHTFUL:
      push(
        {
          state: CharacterBehaviorState.WALKING,
          speedTarget: 0.9,
          pose: { stop: 0 },
          transitionSec: 0.5,
          lookMode: 'gentle',
        },
        1.3
      );
      push(
        {
          state: CharacterBehaviorState.THINKING,
          speedTarget: 0,
          pose: { stop: 1, chinHand: 1, faceViewer: 0.32 },
          transitionSec: 0.85,
          lookMode: 'gentle',
        },
        5.5
      );
      pushRemainderWalk();
      break;

    case ActionMode.LOOK_TIRED:
      push(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: 0.56,
          pose: { stop: 0, fatigue: 0.65 },
          transitionSec: 0.7,
          lookMode: 'down',
          headPitch: 0.12,
          exertionDeltaPerSec: heavy ? 0.16 : 0.04,
        },
        1.7
      );
      push(
        {
          state: CharacterBehaviorState.FATIGUED,
          speedTarget: 0,
          pose: {
            stop: 1,
            fatigue: 0.92,
            handsOnKnees: 0.84,
            rest: 0.82,
            faceViewer: 0.2,
          },
          transitionSec: 0.85,
          lookMode: 'down',
          headPitch: 0.22,
          exertionDeltaPerSec: heavy ? 0.12 : 0.02,
        },
        hasBasket && settings.sittingEnabled ? 1.8 : 5.4
      );
      if (hasBasket && settings.sittingEnabled) {
        push(
          {
            state: CharacterBehaviorState.SLOW_WALKING,
            speedTarget: 0.64,
            pose: { stop: 0, fatigue: 0.4 },
            transitionSec: 0.6,
            lookMode: 'gentle',
          },
          2.6
        );
        runSeatedRestWithBasketHandling('rock', 'sitRock', 2.0);
      }
      pushRemainderWalk(0.75);
      break;

    case ActionMode.WIPE_SWEAT:
      push(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: 0.72,
          pose: { stop: 0, fatigue: 0.45 },
          transitionSec: 0.6,
          lookMode: 'gentle',
          exertionDeltaPerSec: 0.08,
        },
        1.4
      );
      push(
        {
          state: CharacterBehaviorState.WIPING_SWEAT,
          speedTarget: 0,
          pose: {
            stop: 1,
            fatigue: 0.72,
            wipeSweat: 1,
            faceViewer: 0.24,
          },
          transitionSec: 0.8,
          lookMode: 'gentle',
          headPitch: 0.05,
          exertionDeltaPerSec: -0.02,
        },
        5.4
      );
      pushRemainderWalk();
      break;

    case ActionMode.SIT_ROCK:
      push(
        {
          state: CharacterBehaviorState.WALKING,
          speedTarget: 0.88,
          pose: { stop: 0 },
          transitionSec: 0.5,
          lookMode: 'gentle',
        },
        1.5
      );
      runSeatedRestWithBasketHandling('rock', 'sitRock', 3.5);
      pushRemainderWalk();
      break;

    case ActionMode.REST_TREE:
      push(
        {
          state: CharacterBehaviorState.WALKING,
          speedTarget: 0.88,
          pose: { stop: 0 },
          transitionSec: 0.5,
          lookMode: 'gentle',
        },
        1.5
      );
      runSeatedRestWithBasketHandling(
        'tree',
        biomeSupportsLogs(scene) ? 'sitLog' : 'sitRock',
        3.5
      );
      pushRemainderWalk();
      break;

    case ActionMode.LOOK_HORIZON:
      push(
        {
          state: CharacterBehaviorState.WALKING,
          speedTarget: 0.9,
          pose: { stop: 0 },
          transitionSec: 0.5,
          lookMode: 'gentle',
        },
        1.4
      );
      push(
        {
          state: CharacterBehaviorState.OBSERVING,
          speedTarget: 0,
          pose: { stop: 1, lookHorizon: 1, faceViewer: 0.16 },
          transitionSec: 0.85,
          lookMode: 'horizon',
        },
        5.4
      );
      pushRemainderWalk();
      break;

    case ActionMode.OBSERVE_WILDLIFE:
      push(
        {
          state: CharacterBehaviorState.WALKING,
          speedTarget: 0.9,
          pose: { stop: 0 },
          transitionSec: 0.5,
          lookMode: 'gentle',
        },
        1.4
      );
      push(
        {
          state: CharacterBehaviorState.OBSERVING,
          speedTarget: 0,
          pose: { stop: 1, observeWildlife: 1, faceViewer: 0.18 },
          transitionSec: 0.85,
          lookMode: 'around',
        },
        5.4
      );
      pushRemainderWalk();
      break;

    case ActionMode.STAND_UP_RESUME:
      push(
        {
          state: CharacterBehaviorState.SITTING,
          speedTarget: 0,
          pose: { stop: 1, sitRock: 1, faceViewer: 0.22 },
          transitionSec: 0.05,
          lookMode: 'gentle',
          anchorKind: 'rock',
          anchorNodeId: hasBasket ? 'preview_stand_resume_basket' : undefined,
        },
        2.0
      );
      push(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, standUp: 0.6, faceViewer: 0.14 },
          transitionSec: 1.4,
          lookMode: 'horizon',
        },
        1.7
      );
      if (hasBasket) {
        const pickStart = cursor;
        push(
          {
            state: CharacterBehaviorState.RETRIEVING_BASKET,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.76, bendPickup: 0.62, lookDown: 0.6, faceViewer: 0.14 },
            transitionSec: 0.75,
            lookMode: 'down',
            headPitch: 0.14,
          },
          1.0
        );
        pendingMeta.basketGroundEvents.push({
          nodeId: 'preview_stand_resume_basket',
          putDownStartSec: 0,
          groundedStartSec: 0,
          pickUpStartSec: pickStart,
          carriedResumeSec: cursor,
          worldDistUnits: 0,
          isSeatedRest: true,
        });
      }
      pushRemainderWalk();
      break;

    case ActionMode.TRACK_FOOTPRINTS:
      push(
        {
          state: CharacterBehaviorState.WALKING,
          speedTarget: 0.9,
          pose: { stop: 0 },
          transitionSec: 0.5,
          lookMode: 'gentle',
        },
        1.3
      );
      push(
        {
          state: CharacterBehaviorState.TRACKING,
          speedTarget: 0,
          pose: { stop: 1, lookDown: 0.88 },
          transitionSec: 0.7,
          lookMode: 'down',
          headPitch: 0.24,
          anchorKind: 'tracks',
        },
        1.2
      );
      push(
        {
          state: CharacterBehaviorState.CROUCHING,
          speedTarget: 0,
          pose: { stop: 1, crouch: 1, lookDown: 0.72 },
          transitionSec: 0.95,
          lookMode: 'down',
          headPitch: 0.2,
        },
        3.2
      );
      push(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, standUp: 0.5 },
          transitionSec: 0.95,
          lookMode: 'horizon',
        },
        1.1
      );
      pushRemainderWalk();
      break;

    case ActionMode.RUN_JOURNEY:
      push(
        {
          state: CharacterBehaviorState.WALKING,
          speedTarget: 0.92,
          pose: { stop: 0 },
          transitionSec: 0.4,
          lookMode: 'gentle',
        },
        1.0
      );
      push(
        {
          state: CharacterBehaviorState.RUNNING,
          speedTarget: 1.55,
          pose: { stop: 0, run: 1 },
          transitionSec: 0.7,
          lookMode: 'gentle',
          exertionDeltaPerSec: heavy ? 0.18 : 0.04,
        },
        4.6
      );
      push(
        {
          state: CharacterBehaviorState.RECOVERING,
          speedTarget: 0,
          pose: {
            stop: 1,
            fatigue: 0.82,
            handsOnKnees: 0.84,
            rest: 0.82,
            faceViewer: 0.2,
          },
          transitionSec: 0.9,
          lookMode: 'down',
          headPitch: 0.2,
          exertionDeltaPerSec: -0.05,
        },
        4.0
      );
      pushRemainderWalk(0.72);
      break;

    case ActionMode.GATHER_TREE_FRUIT:
    case ActionMode.GATHER_BERRIES:
    case ActionMode.GATHER_FALLEN_NUTS:
    case ActionMode.DIG_BURIED_NUTS:
    case ActionMode.DIG_TUBERS:
    case ActionMode.CARRY_BASKET_WALK:
    case ActionMode.FINAL_BASKET_SHOWCASE:
    case ActionMode.CAVE_DEPARTURE:
    case ActionMode.CAVE_HOMECOMING:
    case ActionMode.FINAL_CAVE_RETURN:
    case ActionMode.HUNT_PREY: {
      return buildGatheringJourneySpans([scene]);
    }

    case ActionMode.SLEEP_WAKE_SHELTER:
    case ActionMode.SEEK_PRIVACY:
    case ActionMode.EXAMINE_NATURAL_MATERIALS:
    case ActionMode.COLLECT_WATER:
    case ActionMode.WASH_RIVERBANK:
    case ActionMode.GROOM_HAIR:
    case ActionMode.CARE_TEETH:
    case ActionMode.COMMUNITY_CAMPSITE: {
      return buildVideo3JourneySpans([scene]);
    }

    case ActionMode.WALK_SLOW:
    default:
      pushRemainderWalk(0.94, 'gentle');
      break;
  }

  return { templates, pendingMeta };
}

function isVideo3ActionMode(mode: ActionMode): boolean {
  return (
    mode === ActionMode.SLEEP_WAKE_SHELTER ||
    mode === ActionMode.SEEK_PRIVACY ||
    mode === ActionMode.EXAMINE_NATURAL_MATERIALS ||
    mode === ActionMode.COLLECT_WATER ||
    mode === ActionMode.WASH_RIVERBANK ||
    mode === ActionMode.GROOM_HAIR ||
    mode === ActionMode.CARE_TEETH ||
    mode === ActionMode.COMMUNITY_CAMPSITE
  );
}

function buildVideo4PeriodJourneySpans(scenes: SceneConfig[]): {
  templates: { tpl: SpanTemplate; tStart: number; tEnd: number }[];
  pendingMeta: PendingGatheringMeta;
} {
  const templates: { tpl: SpanTemplate; tStart: number; tEnd: number }[] = [];
  const pendingMeta = createEmptyPendingMeta();
  let cursor = 0;
  let carriedV4Water: { kind: 'gourd' | 'skin_pouch'; fillLevel: number } | null = null;

  const pushSpan = (tpl: Omit<SpanTemplate, 'durationSec'>, durationSec: number) => {
    const d = Math.max(0.4, durationSec);
    templates.push({
      tpl: { ...tpl, durationSec: d },
      tStart: cursor,
      tEnd: cursor + d,
    });
    cursor += d;
  };

  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const dur = Math.max(4, scene.durationSec);
    const meta = scene.video3Meta;
    const stain = meta?.furBloodStain ?? 0;
    const wet = meta?.clothesWet ?? 0;
    const wind = meta?.coldWindLevel ?? 0.4;
    const overlay: Video4OverlayKind = meta?.video4Overlay === 'closing_identity' ? 'closing_identity' : 'none';
    const focus = meta?.video4Focus ?? 'default';
    const id = scene.id;

    if (id.includes('v4_a1_s1_face_zoom')) {
      pushSpan(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, faceViewer: 0.78 },
          transitionSec: 0.4,
          lookMode: 'gentle',
          expression: FacialExpression.CURIOUS,
          anchorKind: 'primitive_shelter',
          anchorAtStart: true,
          video3Tag: {
            video4Focus: 'eyes',
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dur * 0.55
      );
      pushSpan(
        {
          state: CharacterBehaviorState.CRAMP_PAIN,
          speedTarget: 0,
          pose: { stop: 1, faceViewer: 0.76, crampBend: 0.12 },
          transitionSec: 0.9,
          lookMode: 'none',
          expression: FacialExpression.SAD,
          video3Tag: {
            video4Focus: 'eyes',
            crampBendFrom: 0,
            crampBendTo: 0.14,
            painSqueezeFrom: 0,
            painSqueezeTo: 0.45,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dur * 0.45
      );
    } else if (id.includes('v4_a1_s2_stomach_cramp')) {
      pushSpan(
        {
          state: CharacterBehaviorState.CRAMP_PAIN,
          speedTarget: 0,
          pose: { stop: 1, faceViewer: 0.65, crampBend: 0.85 },
          transitionSec: 0.9,
          lookMode: 'down',
          headPitch: 0.25,
          expression: FacialExpression.PAIN,
          video3Tag: {
            armIKMode: 'clutch_abdomen',
            video4Focus: 'abdomen',
            crampBendFrom: 0.14,
            crampBendTo: 0.85,
            painSqueezeFrom: 0.45,
            painSqueezeTo: 1.0,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dur
      );
    } else if (id.includes('v4_a1_s3_shelter_sit')) {
      const walkD = dur * 0.24;
      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: 0.28,
          pose: { stop: 0, crampBend: 0.58, faceViewer: 0.22 },
          transitionSec: 0.75,
          lookMode: 'down',
          expression: FacialExpression.PAIN,
          video3Tag: {
            armIKMode: 'clutch_abdomen',
            video4Focus: 'shelter_wide',
            crampBendFrom: 0.8,
            crampBendTo: 0.55,
            painSqueezeFrom: 0.95,
            painSqueezeTo: 0.7,
            furBloodStainFrom: 0,
            furBloodStainTo: 0.4,
            coldWindLevel: wind,
          },
        },
        walkD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.CRAMP_PAIN,
          speedTarget: 0,
          pose: { stop: 1, sitGround: 1, crampBend: 0.65, faceViewer: 0.35 },
          transitionSec: 0.95,
          lookMode: 'down',
          expression: FacialExpression.PAIN,
          video3Tag: {
            armIKMode: 'clutch_abdomen',
            video4Focus: 'shelter_wide',
            crampBendFrom: 0.55,
            crampBendTo: 0.68,
            painSqueezeFrom: 0.7,
            painSqueezeTo: 0.75,
            furBloodStainFrom: 0.4,
            furBloodStainTo: 0.6,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dur - walkD
      );
    } else if (id.includes('v4_a1_s4_blood_discovery')) {
      pushSpan(
        {
          state: CharacterBehaviorState.SITTING,
          speedTarget: 0,
          pose: { stop: 1, sitGround: 1, lookDown: 0.7, faceViewer: 0.38 },
          transitionSec: 0.65,
          lookMode: 'down',
          headPitch: 0.46,
          expression: FacialExpression.CONFUSED,
          video3Tag: {
            armIKMode: 'clutch_abdomen',
            video4Focus: 'abdomen',
            furBloodStainFrom: 0.6,
            furBloodStainTo: 0.92,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dur * 0.52
      );
      pushSpan(
        {
          state: CharacterBehaviorState.OBSERVING,
          speedTarget: 0,
          pose: { stop: 1, sitGround: 1, faceViewer: 0.48 },
          transitionSec: 0.75,
          lookMode: 'around',
          headPitch: 0.05,
          expression: FacialExpression.FEAR,
          video3Tag: {
            video4Focus: 'face',
            furBloodStainFrom: 0.92,
            furBloodStainTo: 0.92,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dur * 0.48
      );
    } else if (id.includes('v4_a2_s1_fire_exhausted') || id.includes('v4_a2_s2_fire_pain_grip')) {
      const isGrip = id.includes('v4_a2_s2');
      const hasPrevAct1Shelter = scenes
        .slice(0, i)
        .some((prev) => prev.id.includes('v4_a1_s1'));
      pushSpan(
        {
          state: CharacterBehaviorState.CRAMP_PAIN,
          speedTarget: 0,
          pose: { stop: 1, sitCampfire: 1, crampBend: isGrip ? 0.66 : 0.46, faceViewer: 0.38 },
          transitionSec: 0.75,
          lookMode: isGrip ? 'down' : 'gentle',
          expression: isGrip ? FacialExpression.PAIN : FacialExpression.TIRED,
          ...(hasPrevAct1Shelter || isGrip
            ? {}
            : { anchorKind: 'primitive_shelter' as const, anchorAtStart: true }),
          video3Tag: {
            armIKMode: 'clutch_abdomen',
            video4Focus: isGrip ? 'face' : 'body_medium',
            crampBendFrom: isGrip ? 0.45 : 0.4,
            crampBendTo: isGrip ? 0.74 : 0.52,
            painSqueezeFrom: isGrip ? 0.55 : 0.35,
            painSqueezeTo: isGrip ? 0.92 : 0.55,
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dur
      );
    } else if (id.includes('v4_a2_s3_slow_walk_pause')) {
      const w1 = dur * 0.34;
      const p1 = dur * 0.24;
      const w2 = dur * 0.24;
      const p2 = dur - w1 - p1 - w2;
      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: 0.56,
          pose: { stop: 0, crampBend: 0.32, faceViewer: 0.14 },
          transitionSec: 0.6,
          lookMode: 'gentle',
          expression: FacialExpression.TIRED,
          video3Tag: { armIKMode: 'clutch_abdomen', video4Focus: 'body_medium', furBloodStainFrom: stain, furBloodStainTo: stain, coldWindLevel: wind },
        },
        w1
      );
      pushSpan(
        {
          state: CharacterBehaviorState.CRAMP_PAIN,
          speedTarget: 0,
          pose: { stop: 1, crampBend: 0.72, faceViewer: 0.34 },
          transitionSec: 0.5,
          lookMode: 'down',
          expression: FacialExpression.PAIN,
          video3Tag: { armIKMode: 'clutch_abdomen', video4Focus: 'abdomen', painSqueezeFrom: 0.5, painSqueezeTo: 0.9, crampBendFrom: 0.35, crampBendTo: 0.74, furBloodStainFrom: stain, furBloodStainTo: stain, coldWindLevel: wind, holdStationary: true },
        },
        p1
      );
      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: 0.52,
          pose: { stop: 0, crampBend: 0.36, faceViewer: 0.16 },
          transitionSec: 0.55,
          lookMode: 'down',
          expression: FacialExpression.PAIN,
          video3Tag: { armIKMode: 'clutch_abdomen', video4Focus: 'body_medium', furBloodStainFrom: stain, furBloodStainTo: stain, coldWindLevel: wind },
        },
        w2
      );
      pushSpan(
        {
          state: CharacterBehaviorState.CRAMP_PAIN,
          speedTarget: 0,
          pose: { stop: 1, crampBend: 0.65, faceViewer: 0.28 },
          transitionSec: 0.55,
          lookMode: 'down',
          expression: FacialExpression.PAIN,
          video3Tag: { armIKMode: 'clutch_abdomen', video4Focus: 'face', painSqueezeFrom: 0.4, painSqueezeTo: 0.8, furBloodStainFrom: stain, furBloodStainTo: stain, coldWindLevel: wind, holdStationary: true },
        },
        p2
      );
    } else if (id.includes('v4_a3_s1_sleep_toss')) {
      const tossD = dur * 0.62;
      pushSpan(
        {
          state: CharacterBehaviorState.TOSSING_SLEEP,
          speedTarget: 0,
          pose: { stop: 1, shelter: 0.36, faceViewer: 0.28 },
          transitionSec: 0.45,
          lookMode: 'none',
          expression: FacialExpression.PAIN,
          anchorKind: 'primitive_shelter',
          anchorAtStart: true,
          video3Tag: {
            sleepFrom: 1,
            sleepTo: 1,
            wakeEyesFrom: 0.08,
            wakeEyesTo: 0.25,
            armIKMode: 'tossing_sleep',
            video4Focus: 'body_medium',
            painSqueezeFrom: 0.4,
            painSqueezeTo: 0.75,
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        tossD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.CRAMP_PAIN,
          speedTarget: 0,
          pose: { stop: 1, sitGround: 1, crampBend: 0.58, faceViewer: 0.42 },
          transitionSec: 0.9,
          lookMode: 'down',
          expression: FacialExpression.TIRED,
          video3Tag: {
            sleepFrom: 1,
            sleepTo: 0,
            wakeEyesFrom: 0.25,
            wakeEyesTo: 0.9,
            armIKMode: 'clutch_abdomen',
            video4Focus: 'face',
            painSqueezeFrom: 0.75,
            painSqueezeTo: 0.5,
            crampBendFrom: 0.3,
            crampBendTo: 0.62,
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dur - tossD
      );
    } else if (id.includes('v4_a3_s2_firewood_tree') || id.includes('v4_a8_s2_forest_shelter_forage')) {
      const walkD = dur * 0.34;
      const bendPainD = dur * 0.28;
      const treeRestD = dur - walkD - bendPainD;
      pushSpan(
        {
          state: CharacterBehaviorState.WALKING,
          speedTarget: 0.66,
          pose: { stop: 0, faceViewer: 0.14 },
          transitionSec: 0.65,
          lookMode: 'down',
          expression: FacialExpression.TIRED,
          video3Tag: { heldPropKind: 'firewood_bundle', video4Focus: 'landscape_wide', furBloodStainFrom: stain, furBloodStainTo: stain, coldWindLevel: wind },
        },
        walkD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.CRAMP_PAIN,
          speedTarget: 0,
          pose: { stop: 1, bendPickup: 0.55, crampBend: 0.78, faceViewer: 0.24 },
          transitionSec: 0.65,
          lookMode: 'down',
          expression: FacialExpression.PAIN,
          video3Tag: { armIKMode: 'clutch_abdomen', heldPropKind: 'firewood_bundle', video4Focus: 'abdomen', painSqueezeFrom: 0.55, painSqueezeTo: 0.95, crampBendFrom: 0.4, crampBendTo: 0.8, furBloodStainFrom: stain, furBloodStainTo: stain, coldWindLevel: wind, holdStationary: true },
        },
        bendPainD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.LEANING_TREE,
          speedTarget: 0,
          pose: { stop: 1, crampBend: 0.42, faceViewer: 0.32 },
          transitionSec: 0.85,
          lookMode: 'gentle',
          headPitch: 0.22,
          expression: FacialExpression.PAIN,
          anchorKind: 'tree',
          anchorAtStart: true,
          video3Tag: { armIKMode: 'lean_tree_pain', heldPropKind: 'firewood_bundle', video4Focus: 'face', painSqueezeFrom: 0.85, painSqueezeTo: 0.45, furBloodStainFrom: stain, furBloodStainTo: stain, coldWindLevel: wind, holdStationary: true },
        },
        treeRestD
      );
    } else if (
      id.includes('v4_a3_s3_heavy_basket') ||
      id.includes('v4_a8_s1_steep_trail') ||
      id.includes('v4_a9_s3_weary_ridge')
    ) {
      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: 0.55,
          pose: { stop: 0, fatigue: 0.65, crampBend: 0.24, faceViewer: 0.16 },
          transitionSec: 0.75,
          lookMode: 'horizon',
          expression: scene.expression,
          video3Tag: {
            heldPropKind: scene.prop === PropType.FIREWOOD_BUNDLE ? 'firewood_bundle' : 'none',
            video4Focus: 'landscape_wide',
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            coldWindLevel: wind,
          },
        },
        dur
      );
    } else if (
      id.includes('v4_a4_s1_examine_materials') ||
      id.includes('v4_a4_s2_moss') ||
      id.includes('v4_a4_s3_adjust_frustrated') ||
      id.includes('v4_a6_s1_gather_wild_stalks')
    ) {
      const isWalkIn = id.includes('v4_a4_s1') || id.includes('v4_a6_s1');
      const walkD = isWalkIn ? dur * 0.34 : 0;
      const heldP = id.includes('v4_a6_s1') ? 'plant_fibres' : 'moss_bundle';
      if (walkD > 0) {
        pushSpan(
          {
            state: CharacterBehaviorState.WALKING,
            speedTarget: 0.68,
            pose: { stop: 0, faceViewer: 0.14 },
            transitionSec: 0.55,
            lookMode: 'down',
            expression: scene.expression,
            anchorKind: 'leaf_patch',
            anchorAtEnd: true,
            video3Tag: { heldPropKind: heldP, video4Focus: 'landscape_wide', furBloodStainFrom: stain, furBloodStainTo: stain, coldWindLevel: wind },
          },
          walkD
        );
      }
      pushSpan(
        {
          state: CharacterBehaviorState.EXAMINING_MATERIALS,
          speedTarget: 0,
          pose: {
            stop: 1,
            sitRock: isWalkIn ? 0 : 1,
            crouch: isWalkIn ? 0.85 : 0,
            lookDown: 0.65,
            faceViewer: 0.36,
          },
          transitionSec: 0.65,
          lookMode: 'down',
          headPitch: 0.38,
          expression: scene.expression,
          anchorKind: isWalkIn ? 'leaf_patch' : 'rock',
          anchorAtStart: true,
          video3Tag: {
            armIKMode: 'examine_moss_rock',
            heldPropKind: heldP,
            video4Focus: focus,
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dur - walkD
      );
    } else if (id.includes('v4_a5_s1_walk_water_skin')) {
      const walkToD = dur * 0.40;
      const dipD = Math.min(6.4, Math.max(4.0, dur * 0.42));
      const liftD = Math.max(1.2, dur - walkToD - dipD);
      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: 0.66,
          pose: { stop: 0, faceViewer: 0.16, fatigue: 0.45 },
          transitionSec: 0.65,
          lookMode: 'around',
          expression: FacialExpression.TIRED,
          anchorKind: 'water_stream',
          anchorAtEnd: true,
          video3Tag: {
            heldPropKind: 'skin_water_container',
            waterFillFrom: 0.08,
            waterFillTo: 0.08,
            video4Focus: 'landscape_wide',
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            coldWindLevel: wind,
          },
        },
        walkToD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.FILLING_WATER,
          speedTarget: 0,
          pose: { stop: 1, kneel: 0.94, bendPickup: 0.96, crouch: 0.08, lookDown: 0.78, faceViewer: 0.14 },
          transitionSec: 0.85,
          lookMode: 'down',
          headPitch: 0.22,
          expression: FacialExpression.CONCENTRATING,
          video3Tag: {
            heldPropKind: 'skin_water_container',
            waterFillFrom: 0.08,
            waterFillTo: 0.96,
            waterDip: 1,
            armIKMode: 'water_dip',
            foley: 'water_dip',
            video4Focus: 'hands',
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dipD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, standUp: 0.65, faceViewer: 0.22 },
          transitionSec: 0.72,
          lookMode: 'gentle',
          expression: FacialExpression.RELIEVED,
          video3Tag: {
            heldPropKind: 'skin_water_container',
            waterFillFrom: 0.96,
            waterFillTo: 0.96,
            armIKMode: 'water_pickup',
            video4Focus: 'body_medium',
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        liftD
      );
    } else if (id.includes('v4_a8_s3_river_chill')) {
      const walkToStreamD = dur * 0.28;
      const dipD = Math.min(4.8, Math.max(3.5, dur * 0.24));
      const liftStandD = Math.min(1.1, dur * 0.07);
      const setDownD = Math.min(1.5, dur * 0.10);
      const walkAwayD = Math.max(1.5, dur - walkToStreamD - dipD - liftStandD - setDownD);
      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: 0.66,
          pose: { stop: 0, faceViewer: 0.16, fatigue: 0.42 },
          transitionSec: 0.65,
          lookMode: 'around',
          expression: FacialExpression.TIRED,
          anchorKind: 'water_stream',
          anchorAtEnd: true,
          video3Tag: {
            heldPropKind: 'skin_water_container',
            waterFillFrom: 0.12,
            waterFillTo: 0.12,
            video4Focus: 'landscape_wide',
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            coldWindLevel: wind,
          },
        },
        walkToStreamD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.FILLING_WATER,
          speedTarget: 0,
          pose: { stop: 1, kneel: 0.94, bendPickup: 0.96, crouch: 0.08, lookDown: 0.78, faceViewer: 0.14 },
          transitionSec: 0.85,
          lookMode: 'down',
          headPitch: 0.22,
          expression: FacialExpression.CONCENTRATING,
          video3Tag: {
            heldPropKind: 'skin_water_container',
            waterFillFrom: 0.12,
            waterFillTo: 0.96,
            waterDip: 1,
            armIKMode: 'water_dip',
            foley: 'water_dip',
            video4Focus: 'hands',
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dipD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, standUp: 0.65, faceViewer: 0.22 },
          transitionSec: 0.72,
          lookMode: 'gentle',
          expression: FacialExpression.RELIEVED,
          video3Tag: {
            heldPropKind: 'skin_water_container',
            waterFillFrom: 0.96,
            waterFillTo: 0.96,
            armIKMode: 'water_pickup',
            video4Focus: 'body_medium',
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        liftStandD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: 0.68,
          pose: { stop: 0, faceViewer: 0.14, fatigue: 0.35 },
          transitionSec: 0.75,
          lookMode: 'horizon',
          expression: FacialExpression.DETERMINED,
          anchorKind: 'primitive_shelter',
          anchorAtEnd: true,
          video3Tag: {
            heldPropKind: 'skin_water_container',
            waterFillFrom: 0.96,
            waterFillTo: 0.96,
            video4Focus: 'landscape_wide',
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            coldWindLevel: wind,
          },
        },
        walkAwayD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.CROUCHING,
          speedTarget: 0,
          pose: { stop: 1, crouch: 0.64, bendPickup: 0.56, lookDown: 0.58, faceViewer: 0.24 },
          transitionSec: 0.65,
          lookMode: 'down',
          headPitch: 0.32,
          expression: FacialExpression.TIRED,
          video3Tag: {
            heldPropKind: 'skin_water_container',
            waterGroundFrom: 0,
            waterGroundTo: 1,
            waterFillFrom: 0.96,
            waterFillTo: 0.96,
            armIKMode: 'water_pickup',
            video4Focus: 'body_medium',
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        setDownD
      );
    } else if (id.includes('v4_a5_s2_wash_fur_stream')) {
      const walkAwayD = Math.min(6.6, Math.max(5.2, dur * 0.25));
      const sitD = Math.min(1.5, Math.max(1.0, dur * 0.055));
      const setEmptyD = Math.min(1.8, Math.max(1.2, dur * 0.07));
      const standWalkAwayD = Math.min(2.2, Math.max(1.2, dur * 0.085));
      const bathPourD = Math.max(4.5, dur - walkAwayD - sitD - setEmptyD - standWalkAwayD);
      pushSpan(
        {
          state: CharacterBehaviorState.WALKING,
          speedTarget: 1.44,
          pose: { stop: 0, faceViewer: 0.14, fatigue: 0.24 },
          transitionSec: 0.55,
          lookMode: 'around',
          expression: FacialExpression.DETERMINED,
          anchorKind: 'rock',
          anchorAtEnd: true,
          video3Tag: {
            heldPropKind: 'skin_water_container',
            waterGroundFrom: 0,
            waterGroundTo: 0,
            waterFillFrom: 0.96,
            waterFillTo: 0.96,
            video4Focus: 'landscape_wide',
            furBloodStainFrom: 0.85,
            furBloodStainTo: 0.85,
            clothesWetFrom: 0.2,
            clothesWetTo: 0.22,
            coldWindLevel: wind,
          },
        },
        walkAwayD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.SITTING,
          speedTarget: 0,
          pose: { stop: 1, sitRock: 1, lookDown: 0.34, faceViewer: 0.32 },
          transitionSec: 0.72,
          lookMode: 'down',
          headPitch: 0.22,
          expression: FacialExpression.TIRED,
          video3Tag: {
            heldPropKind: 'skin_water_container',
            waterGroundFrom: 0,
            waterGroundTo: 0,
            waterFillFrom: 0.96,
            waterFillTo: 0.96,
            video4Focus: 'body_medium',
            furBloodStainFrom: 0.85,
            furBloodStainTo: 0.84,
            clothesWetFrom: 0.22,
            clothesWetTo: 0.24,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        sitD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.RINSING_WATER,
          speedTarget: 0,
          pose: { stop: 1, sitRock: 1, lookDown: 0.36, faceViewer: 0.36 },
          transitionSec: 0.70,
          lookMode: 'down',
          headPitch: 0.32,
          expression: FacialExpression.PAIN,
          video3Tag: {
            heldPropKind: 'skin_water_container',
            waterGroundFrom: 0,
            waterGroundTo: 0,
            waterFillFrom: 0.96,
            waterFillTo: 0.0,
            waterPour: 0.76,
            splash: 0.56,
            armIKMode: 'water_pour_wash',
            foley: 'water_splash',
            video4Focus: 'body_medium',
            furBloodStainFrom: 0.84,
            furBloodStainTo: 0.25,
            clothesWetFrom: 0.24,
            clothesWetTo: 0.92,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        bathPourD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.SITTING,
          speedTarget: 0,
          pose: { stop: 1, sitRock: 1, bendPickup: 0.42, lookDown: 0.56, faceViewer: 0.24 },
          transitionSec: 0.65,
          lookMode: 'down',
          headPitch: 0.34,
          expression: FacialExpression.TIRED,
          video3Tag: {
            heldPropKind: 'skin_water_container',
            waterGroundFrom: 0,
            waterGroundTo: 1,
            waterFillFrom: 0.0,
            waterFillTo: 0.0,
            armIKMode: 'water_pickup',
            video4Focus: 'body_medium',
            furBloodStainFrom: 0.25,
            furBloodStainTo: 0.25,
            clothesWetFrom: 0.92,
            clothesWetTo: 0.90,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        setEmptyD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: 0.72,
          pose: { stop: 0, standUp: 0.55, faceViewer: 0.16, fatigue: 0.38 },
          transitionSec: 0.72,
          lookMode: 'gentle',
          expression: FacialExpression.TIRED,
          video3Tag: {
            heldPropKind: 'none',
            waterGroundFrom: 0,
            waterGroundTo: 0,
            waterFillFrom: 0.0,
            waterFillTo: 0.0,
            video4Focus: 'landscape_wide',
            furBloodStainFrom: 0.25,
            furBloodStainTo: 0.25,
            clothesWetFrom: 0.90,
            clothesWetTo: 0.86,
            coldWindLevel: wind,
          },
        },
        standWalkAwayD
      );
    } else if (id.includes('v4_a5_s3_hang_dry_shelter')) {
      const walkToCampD = Math.min(2.6, dur * 0.26);
      const hangD = (dur - walkToCampD) * 0.54;
      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: 0.78,
          pose: { stop: 0, faceViewer: 0.16, fatigue: 0.42 },
          transitionSec: 0.65,
          lookMode: 'horizon',
          expression: FacialExpression.TIRED,
          anchorKind: 'drying_rack',
          anchorAtEnd: true,
          video3Tag: { heldPropKind: 'none', video4Focus: 'landscape_wide', clothesWetFrom: wet, clothesWetTo: wet, coldWindLevel: wind },
        },
        walkToCampD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.HANGING_CLOTHES,
          speedTarget: 0,
          pose: { stop: 1, faceViewer: 0.26 },
          transitionSec: 0.65,
          lookMode: 'gentle',
          expression: FacialExpression.TIRED,
          video3Tag: { armIKMode: 'hang_clothes', video4Focus: 'shelter_wide', clothesWetFrom: wet, clothesWetTo: wet, coldWindLevel: wind, holdStationary: true },
        },
        hangD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.OBSERVING,
          speedTarget: 0,
          pose: { stop: 1, fatigue: 0.5, faceViewer: 0.34 },
          transitionSec: 0.7,
          lookMode: 'around',
          expression: FacialExpression.TIRED,
          anchorKind: 'primitive_shelter',
          anchorAtStart: true,
          video3Tag: { armIKMode: 'clutch_abdomen', video4Focus: 'body_medium', clothesWetFrom: wet, clothesWetTo: wet * 0.6, coldWindLevel: wind, holdStationary: true },
        },
        dur - walkToCampD - hangD
      );
    } else if (id.includes('v4_a5_s4_cold_fire_warm') || id.includes('v4_a7_s2_curled_in_pain')) {
      pushSpan(
        {
          state: CharacterBehaviorState.CRAMP_PAIN,
          speedTarget: 0,
          pose: { stop: 1, sitCampfire: 1, crampBend: 0.62, faceViewer: 0.36 },
          transitionSec: 0.75,
          lookMode: 'gentle',
          expression: scene.expression,
          anchorKind: 'primitive_shelter',
          anchorAtStart: true,
          video3Tag: {
            armIKMode: 'clutch_abdomen',
            video4Focus: 'body_medium',
            crampBendFrom: 0.45,
            crampBendTo: 0.68,
            painSqueezeFrom: 0.45,
            painSqueezeTo: 0.8,
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            clothesWetFrom: wet,
            clothesWetTo: wet * 0.5,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dur
      );
    } else if (
      id.includes('v4_a6_s2_twist_fibres') ||
      id.includes('v4_a6_s3_cave_shelter_work') ||
      id.includes('v4_a9_s2_kindling_spark')
    ) {
      const useHearth = id.includes('v4_a6_s3') || id.includes('v4_a9_s2');
      pushSpan(
        {
          state: CharacterBehaviorState.TWISTING_FIBRES,
          speedTarget: 0,
          pose: { stop: 1, sitRock: useHearth ? 0 : 1, sitCampfire: useHearth ? 1 : 0, lookDown: 0.45, faceViewer: 0.42 },
          transitionSec: 0.7,
          lookMode: 'down',
          headPitch: 0.26,
          expression: scene.expression,
          anchorKind: useHearth ? 'primitive_shelter' : 'rock',
          anchorAtStart: true,
          video3Tag: {
            armIKMode: 'twist_fibres',
            heldPropKind: 'plant_fibres',
            video4Focus: focus,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dur
      );
    } else if (id.includes('v4_a7_s1_cramp_wave_closeup') || id.includes('v4_a9_s1_cave_mouth_storm')) {
      pushSpan(
        {
          state: CharacterBehaviorState.CRAMP_PAIN,
          speedTarget: 0,
          pose: { stop: 1, crouch: id.includes('v4_a9') ? 0.52 : 0, crampBend: id.includes('v4_a7') ? 0.86 : 0.48, faceViewer: 0.58 },
          transitionSec: 0.65,
          lookMode: 'gentle',
          headPitch: 0.22,
          expression: scene.expression,
          anchorKind: 'primitive_shelter',
          anchorAtStart: true,
          video3Tag: {
            armIKMode: 'clutch_abdomen',
            video4Focus: 'face',
            crampBendFrom: 0.25,
            crampBendTo: id.includes('v4_a7') ? 0.88 : 0.55,
            painSqueezeFrom: id.includes('v4_a7') ? 0.65 : 0.25,
            painSqueezeTo: id.includes('v4_a7') ? 1.0 : 0.45,
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dur
      );
    } else if (id.includes('v4_a7_s3_breathe_and_try')) {
      const breatheD = dur * 0.55;
      pushSpan(
        {
          state: CharacterBehaviorState.DEEP_BREATHING,
          speedTarget: 0,
          pose: { stop: 1, sitCampfire: 1, crampBend: 0.32, faceViewer: 0.42 },
          transitionSec: 0.85,
          lookMode: 'none',
          expression: FacialExpression.TIRED,
          anchorKind: 'primitive_shelter',
          anchorAtStart: true,
          video3Tag: {
            armIKMode: 'deep_breathe',
            video4Focus: 'face',
            wakeEyesFrom: 0.12,
            wakeEyesTo: 0.2,
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        breatheD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: 0.55,
          pose: { stop: 0, crampBend: 0.28, faceViewer: 0.18 },
          transitionSec: 0.75,
          lookMode: 'gentle',
          expression: FacialExpression.PAIN,
          video3Tag: {
            wakeEyesFrom: 0.2,
            wakeEyesTo: 1,
            heldPropKind: 'firewood_bundle',
            video4Focus: 'landscape_wide',
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            coldWindLevel: wind,
          },
        },
        dur - breatheD
      );
    } else if (id.includes('v4_a10_s1_montage_daily_reality')) {
      const m1 = dur / 3;
      const m2 = dur / 3;
      const m3 = dur - m1 - m2;
      pushSpan(
        {
          state: CharacterBehaviorState.TWISTING_FIBRES,
          speedTarget: 0,
          pose: { stop: 1, sitRock: 1, faceViewer: 0.42 },
          transitionSec: 0.55,
          lookMode: 'down',
          expression: FacialExpression.PAIN,
          anchorKind: 'rock',
          anchorAtStart: true,
          video3Tag: { armIKMode: 'twist_fibres', heldPropKind: 'plant_fibres', video4Focus: 'hands', furBloodStainFrom: stain, furBloodStainTo: stain, coldWindLevel: wind, holdStationary: true },
        },
        m1
      );
      pushSpan(
        {
          state: CharacterBehaviorState.WASHING_CLOTHES,
          speedTarget: 0,
          pose: { stop: 1, crouch: 0.72, faceViewer: 0.28 },
          transitionSec: 0.55,
          lookMode: 'down',
          expression: FacialExpression.TIRED,
          anchorKind: 'wash_rock',
          anchorAtStart: true,
          video3Tag: { armIKMode: 'wash_clothes_stream', video4Focus: 'hands', splash: 0.5, clothesWetFrom: wet, clothesWetTo: wet, furBloodStainFrom: stain, furBloodStainTo: stain * 0.5, coldWindLevel: wind, holdStationary: true },
        },
        m2
      );
      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: 0.58,
          pose: { stop: 0, crampBend: 0.35, faceViewer: 0.16 },
          transitionSec: 0.55,
          lookMode: 'horizon',
          expression: FacialExpression.PAIN,
          video3Tag: { heldPropKind: 'firewood_bundle', video4Focus: 'landscape_wide', furBloodStainFrom: stain * 0.5, furBloodStainTo: stain * 0.5, coldWindLevel: wind },
        },
        m3
      );
    } else if (id.includes('v4_a10_s2_sunset_resilience')) {
      const lookHandsD = dur * 0.48;
      pushSpan(
        {
          state: CharacterBehaviorState.CLOSING_GAZE,
          speedTarget: 0,
          pose: { stop: 1, sitRock: 1, lookDown: 0.75, faceViewer: 0.42 },
          transitionSec: 0.75,
          lookMode: 'down',
          headPitch: 0.45,
          expression: FacialExpression.SAD,
          anchorKind: 'primitive_shelter',
          anchorAtStart: true,
          video3Tag: {
            armIKMode: 'hands_on_lap',
            video4Focus: 'hands',
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        lookHandsD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.CLOSING_GAZE,
          speedTarget: 0,
          pose: { stop: 1, sitRock: 1, lookHorizon: 0.85, faceViewer: 0.48 },
          transitionSec: 0.95,
          lookMode: 'horizon',
          headPitch: -0.05,
          expression: FacialExpression.DETERMINED,
          video3Tag: {
            armIKMode: 'hands_on_lap',
            video4Focus: 'face',
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dur - lookHandsD
      );
    } else if (id.includes('v4_a11_s1_lonely_fire_pullback')) {
      pushSpan(
        {
          state: CharacterBehaviorState.CLOSING_GAZE,
          speedTarget: 0,
          pose: { stop: 1, sitCampfire: 1, faceViewer: 0.65 },
          transitionSec: 0.85,
          lookMode: 'gentle',
          expression: FacialExpression.THOUGHTFUL,
          anchorKind: 'primitive_shelter',
          anchorAtStart: true,
          video3Tag: {
            armIKMode: 'hands_on_lap',
            video4Focus: 'pullback_dark',
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dur
      );
    } else if (id.includes('v4_a11_s2_closing_horizon_black')) {
      pushSpan(
        {
          state: CharacterBehaviorState.CLOSING_GAZE,
          speedTarget: 0,
          pose: { stop: 1, sitCampfire: 1, faceViewer: 0.82 },
          transitionSec: 0.85,
          lookMode: 'gentle',
          expression: FacialExpression.DETERMINED,
          anchorKind: 'primitive_shelter',
          anchorAtStart: true,
          video3Tag: {
            armIKMode: 'hands_on_lap',
            video4Overlay: overlay,
            video4Focus: 'pullback_dark',
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dur
      );
    } else if (scene.actionMode === ActionMode.COLLECT_WATER) {
      const isSkinContainer = scene.prop === PropType.SKIN_WATER_CONTAINER;
      const heldP = isSkinContainer ? 'skin_water_container' : 'none';
      const nextScene = i + 1 < scenes.length ? scenes[i + 1] : null;
      const nextIsHome = Boolean(
        nextScene &&
          (nextScene.gathering?.targetObject === 'primitive_shelter' ||
            nextScene.gathering?.targetObject === 'campsite_hearth' ||
            nextScene.video3Meta?.zone === 'campsite' ||
            nextScene.actionMode === ActionMode.PREPARE_FOOD_FIRE ||
            nextScene.actionMode === ActionMode.COMMUNITY_CAMPSITE ||
            nextScene.actionMode === ActionMode.CHILDBIRTH_SUPPORT)
      );
      const walkToD = Math.max(1.2, dur * 0.28);
      const dipD = Math.min(4.8, Math.max(2.6, dur * 0.34));
      const liftD = Math.min(1.1, dur * 0.10);
      const walkAwayD = Math.max(0.8, dur - walkToD - dipD - liftD);
      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: 0.78,
          pose: { stop: 0, faceViewer: 0.14 },
          transitionSec: 0.6,
          lookMode: 'down',
          expression: scene.expression,
          anchorKind: 'water_stream',
          anchorAtEnd: true,
          video3Tag: {
            heldPropKind: heldP,
            waterCarried: !isSkinContainer,
            waterFillFrom: 0.12,
            waterFillTo: 0.12,
            video4Overlay: overlay,
            video4Focus: 'landscape_wide',
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            clothesWetFrom: wet,
            clothesWetTo: wet,
            coldWindLevel: wind,
          },
        },
        walkToD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.FILLING_WATER,
          speedTarget: 0,
          pose: { stop: 1, kneel: 0.94, bendPickup: 0.96, crouch: 0.08, lookDown: 0.78, faceViewer: 0.14 },
          transitionSec: 0.85,
          lookMode: 'down',
          headPitch: 0.2,
          expression: FacialExpression.CONCENTRATING,
          video3Tag: {
            heldPropKind: heldP,
            waterCarried: !isSkinContainer,
            waterFillFrom: 0.12,
            waterFillTo: 0.96,
            waterDip: 1,
            armIKMode: 'water_dip',
            foley: 'water_dip',
            video4Overlay: overlay,
            video4Focus: 'hands',
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            clothesWetFrom: wet,
            clothesWetTo: wet,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dipD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, standUp: 0.62, faceViewer: 0.24 },
          transitionSec: 0.72,
          lookMode: 'gentle',
          expression: FacialExpression.SATISFIED,
          video3Tag: {
            heldPropKind: heldP,
            waterCarried: !isSkinContainer,
            waterFillFrom: 0.96,
            waterFillTo: 0.96,
            armIKMode: 'water_pickup',
            video4Overlay: overlay,
            video4Focus: focus,
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            clothesWetFrom: wet,
            clothesWetTo: wet,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        liftD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.WALKING,
          speedTarget: 0.82,
          pose: { stop: 0, faceViewer: 0.14 },
          transitionSec: 0.65,
          lookMode: 'horizon',
          expression: FacialExpression.DETERMINED,
          video3Tag: {
            heldPropKind: heldP,
            waterCarried: !isSkinContainer,
            waterFillFrom: 0.96,
            waterFillTo: 0.96,
            video4Overlay: overlay,
            video4Focus: focus,
            furBloodStainFrom: stain,
            furBloodStainTo: stain,
            clothesWetFrom: wet,
            clothesWetTo: wet,
            coldWindLevel: wind,
          },
        },
        walkAwayD
      );
      carriedV4Water = nextIsHome
        ? { kind: isSkinContainer ? 'skin_pouch' : 'gourd', fillLevel: 0.96 }
        : null;
    } else {
      const walkDist = scene.gathering?.walkDistanceUnits ?? (scene.actionMode === ActionMode.GROUP_WALK_STRUGGLE || scene.actionMode === ActionMode.WALK_SLOW ? 2.2 : 0);
      const isWalk = walkDist > 0.5 || carriedV4Water !== null;
      const tgtObj = scene.gathering?.targetObject ?? 'none';
      const anchorDest: BehaviorPropAnchorKind =
        tgtObj === 'water_stream' || tgtObj === 'wash_rock'
          ? tgtObj
          : tgtObj === 'fruit_tree' || tgtObj === 'nut_tree'
            ? 'tree'
            : tgtObj === 'campsite_hearth'
              ? 'campsite_hearth'
              : 'primitive_shelter';
      if (carriedV4Water !== null && (anchorDest === 'primitive_shelter' || anchorDest === 'campsite_hearth')) {
        const wD = Math.min(dur * 0.42, 6.0);
        const putWaterD = 1.0;
        const restBreathD = 1.1;
        const remD = Math.max(0.8, dur - wD - putWaterD - restBreathD);
        const hKind = carriedV4Water.kind === 'skin_pouch' ? 'skin_water_container' : 'none';
        const wFill = carriedV4Water.fillLevel;
        pushSpan(
          {
            state: CharacterBehaviorState.SLOW_WALKING,
            speedTarget: 0.72,
            pose: { stop: 0, faceViewer: 0.16 },
            transitionSec: 0.7,
            lookMode: 'gentle',
            expression: scene.expression,
            anchorKind: anchorDest,
            anchorAtEnd: true,
            video3Tag: {
              heldPropKind: hKind,
              waterCarried: carriedV4Water.kind === 'gourd',
              waterFillFrom: wFill,
              waterFillTo: wFill,
              video4Overlay: overlay,
              video4Focus: 'landscape_wide',
              furBloodStainFrom: stain,
              furBloodStainTo: stain,
              clothesWetFrom: wet,
              clothesWetTo: wet,
              coldWindLevel: wind,
            },
          },
          wD
        );
        pushSpan(
          {
            state: CharacterBehaviorState.CROUCHING,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.68, bendPickup: 0.58, lookDown: 0.62, faceViewer: 0.2 },
            transitionSec: 0.65,
            lookMode: 'down',
            headPitch: 0.26,
            expression: FacialExpression.TIRED,
            video3Tag: {
              heldPropKind: hKind,
              waterCarried: carriedV4Water.kind === 'gourd',
              waterGroundFrom: 0,
              waterGroundTo: 1,
              waterFillFrom: wFill,
              waterFillTo: wFill,
              armIKMode: 'water_pickup',
              video4Overlay: overlay,
              video4Focus: focus,
              furBloodStainFrom: stain,
              furBloodStainTo: stain,
              clothesWetFrom: wet,
              clothesWetTo: wet,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          putWaterD
        );
        pushSpan(
          {
            state: CharacterBehaviorState.STANDING,
            speedTarget: 0,
            pose: { stop: 1, standUp: 0.42, fatigue: 0.32, faceViewer: 0.34 },
            transitionSec: 0.75,
            lookMode: 'gentle',
            expression: FacialExpression.RELIEVED,
            video3Tag: {
              heldPropKind: 'none',
              waterCarried: false,
              armIKMode: 'deep_breathe',
              video4Overlay: overlay,
              video4Focus: focus,
              furBloodStainFrom: stain,
              furBloodStainTo: stain,
              clothesWetFrom: wet,
              clothesWetTo: wet,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          restBreathD
        );
        pushSpan(
          {
            state: CharacterBehaviorState.CRAMP_PAIN,
            speedTarget: 0,
            pose: { stop: 1, sitCampfire: 1, crampBend: 0.48, faceViewer: 0.34 },
            transitionSec: 0.75,
            lookMode: 'gentle',
            expression: scene.expression,
            video3Tag: {
              armIKMode: 'clutch_abdomen',
              video4Overlay: overlay,
              video4Focus: focus,
              furBloodStainFrom: stain,
              furBloodStainTo: stain,
              clothesWetFrom: wet,
              clothesWetTo: wet,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          remD
        );
        carriedV4Water = null;
      } else {
        pushSpan(
          {
            state: isWalk ? CharacterBehaviorState.SLOW_WALKING : CharacterBehaviorState.CRAMP_PAIN,
            speedTarget: isWalk ? 0.58 : 0,
            pose: { stop: isWalk ? 0 : 1, sitCampfire: isWalk ? 0 : 1, crampBend: 0.48, faceViewer: 0.34 },
            transitionSec: 0.75,
            lookMode: 'gentle',
            expression: scene.expression,
            anchorKind: anchorDest,
            anchorAtStart: true,
            video3Tag: {
              armIKMode: isWalk ? 'none' : 'clutch_abdomen',
              video4Overlay: overlay,
              video4Focus: focus,
              furBloodStainFrom: stain,
              furBloodStainTo: stain,
              clothesWetFrom: wet,
              clothesWetTo: wet,
              coldWindLevel: wind,
              holdStationary: !isWalk,
            },
          },
          dur
        );
        carriedV4Water = null;
      }
    }
  }

  return { templates, pendingMeta };
}

function buildVideo5PregnancySpans(scenes: SceneConfig[]): {
  templates: { tpl: SpanTemplate; tStart: number; tEnd: number }[];
  pendingMeta: PendingGatheringMeta;
} {
  const templates: { tpl: SpanTemplate; tStart: number; tEnd: number }[] = [];
  const pendingMeta = createEmptyPendingMeta();
  let cursor = 0;

  const pushSpan = (tpl: Omit<SpanTemplate, 'durationSec'>, dur: number) => {
    const safeDur = Math.max(0.25, dur);
    templates.push({
      tpl: { ...tpl, durationSec: safeDur },
      tStart: cursor,
      tEnd: cursor + safeDur,
    });
    cursor += safeDur;
  };

  const pushInPlacePaceWalk = (
    totalDur: number,
    speed: number,
    state: CharacterBehaviorState,
    basePose: Partial<PoseTargets>,
    expr: FacialExpression,
    video3Tag: Video3SpanTag,
    lookMode: BehaviorSpan['lookMode'] = 'gentle',
    headPitch = 0,
    extraTpl: Partial<Omit<SpanTemplate, 'durationSec' | 'state' | 'speedTarget' | 'pose' | 'expression' | 'video3Tag'>> = {}
  ) => {
    if (totalDur < 1.6) {
      pushSpan(
        {
          ...extraTpl,
          state,
          speedTarget: speed,
          pose: { ...basePose, stop: 0, facingDir: 1 },
          transitionSec: Math.min(0.7, totalDur * 0.45),
          lookMode,
          headPitch,
          expression: expr,
          video3Tag,
        },
        totalDur
      );
      return;
    }
    const half1 = totalDur * 0.48;
    const half2 = totalDur - half1;
    pushSpan(
      {
        ...extraTpl,
        state,
        speedTarget: speed,
        pose: { ...basePose, stop: 0, facingDir: 1 },
        transitionSec: 0.72,
        lookMode,
        headPitch,
        expression: expr,
        video3Tag,
      },
      half1
    );
    pushSpan(
      {
        state,
        speedTarget: speed,
        pose: { ...basePose, stop: 0, facingDir: -1 },
        transitionSec: 0.72,
        lookMode,
        headPitch,
        expression: expr,
        video3Tag,
      },
      half2
    );
  };

  type V5CarriedWater = { kind: 'gourd' | 'skin_pouch'; fillLevel: number } | null;

  const pushWrappedGatheringScene = (
    scene: SceneConfig,
    baseCursor: number,
    bellyVal: number,
    babyMode: BabyCareMode,
    communityPreset: CommunityPresetKind,
    wind: number,
    carriedWaterIn: V5CarriedWater,
    carryBasketIn: boolean
  ) => {
    const res = buildGatheringJourneySpans([scene]);
    const maxWalkSpeed = bellyVal > 0.3 ? 0.56 : babyMode === 'sling' ? 0.66 : 0.72;
    const defaultArmIK: Video3SpanTag['armIKMode'] =
      bellyVal > 0.3
        ? 'belly_hold'
        : babyMode === 'sling'
          ? 'sling_steady'
          : undefined;
    const restArmIK: Video3SpanTag['armIKMode'] =
      bellyVal > 0.3
        ? 'belly_rest_two_hands'
        : babyMode === 'sling'
          ? 'sling_steady'
          : undefined;

    const waterHeldKind =
      carriedWaterIn?.kind === 'skin_pouch' ? 'skin_water_container' : 'none';
    const waterGourdCarried = carriedWaterIn?.kind === 'gourd';
    const waterFillVal = carriedWaterIn?.fillLevel ?? 0;

    // Split leading approach walk (trim final 0.85s to set water down before chore/rest)
    // and trailing departure walk (trim first 0.85s to pick water back up before walking onward)
    const rawItems = res.templates.map((item) => ({ ...item }));
    const isWalkItem = (it: { tpl: SpanTemplate }) =>
      it.tpl.speedTarget > 0.08 && (it.tpl.pose.stop ?? 0) < 0.45;
    let expandedItems: {
      tpl: SpanTemplate;
      tStart: number;
      tEnd: number;
      waterRole?: 'carry' | 'set_down' | 'grounded' | 'pick_up';
    }[] = [];

    if (carriedWaterIn !== null && rawItems.length > 0) {
      let firstChoreIdx = rawItems.findIndex((it) => !isWalkItem(it));
      if (firstChoreIdx === -1) {
        // Pure walk/look scene (e.g. CARRY_BASKET_WALK) -> carry water the entire walk!
        expandedItems = rawItems.map((it) => ({ ...it, waterRole: 'carry' as const }));
      } else {
        let lastChoreIdx = firstChoreIdx;
        for (let idx = rawItems.length - 1; idx >= firstChoreIdx; idx--) {
          if (!isWalkItem(rawItems[idx])) {
            lastChoreIdx = idx;
            break;
          }
        }
        const departStartIdx = lastChoreIdx + 1;
        const approachIdx = firstChoreIdx - 1;
        const canTrimApproach =
          approachIdx >= 0 && rawItems[approachIdx].tEnd - rawItems[approachIdx].tStart >= 1.65;
        const canTrimDepart =
          departStartIdx < rawItems.length &&
          rawItems[departStartIdx].tEnd - rawItems[departStartIdx].tStart >= 1.65;
        const setDownDur = 0.85;
        const pickUpDur = 0.85;

        for (let idx = 0; idx < rawItems.length; idx++) {
          const it = rawItems[idx];
          if (idx < firstChoreIdx) {
            if (idx === approachIdx && canTrimApproach) {
              const splitT = it.tEnd - setDownDur;
              expandedItems.push({
                tpl: {
                  ...it.tpl,
                  durationSec: splitT - it.tStart,
                  anchorAtEnd: false,
                },
                tStart: it.tStart,
                tEnd: splitT,
                waterRole: 'carry',
              });
              expandedItems.push({
                tpl: {
                  state: CharacterBehaviorState.CROUCHING,
                  durationSec: setDownDur,
                  speedTarget: 0,
                  pose: {
                    stop: 1,
                    crouch: 0.64,
                    bendPickup: 0.56,
                    lookDown: 0.60,
                    faceViewer: 0.16,
                  },
                  transitionSec: 0.52,
                  lookMode: 'down',
                  headPitch: 0.24,
                  expression: FacialExpression.CONCENTRATING,
                  anchorKind: it.tpl.anchorKind,
                  anchorAtEnd: it.tpl.anchorAtEnd,
                  anchorFoodKind: it.tpl.anchorFoodKind,
                  anchorItemCount: it.tpl.anchorItemCount,
                  anchorNodeId: it.tpl.anchorNodeId,
                  anchorCommunityPreset: it.tpl.anchorCommunityPreset,
                },
                tStart: splitT,
                tEnd: it.tEnd,
                waterRole: 'set_down',
              });
            } else {
              expandedItems.push({ ...it, waterRole: 'carry' });
            }
          } else if (idx < departStartIdx) {
            if (!canTrimApproach && idx === firstChoreIdx && it.tEnd - it.tStart >= 1.8) {
              // No approach walk available; keep carried if no water setdown slot exists
              expandedItems.push({ ...it, waterRole: 'grounded' });
            } else {
              expandedItems.push({ ...it, waterRole: canTrimApproach ? 'grounded' : 'carry' });
            }
          } else if (idx === departStartIdx && canTrimDepart && canTrimApproach) {
            const splitT = it.tStart + pickUpDur;
            expandedItems.push({
              tpl: {
                state: CharacterBehaviorState.CROUCHING,
                durationSec: pickUpDur,
                speedTarget: 0,
                pose: {
                  stop: 1,
                  crouch: 0.64,
                  bendPickup: 0.58,
                  lookDown: 0.56,
                  faceViewer: 0.16,
                },
                transitionSec: 0.52,
                lookMode: 'down',
                headPitch: 0.22,
                expression: scene.expression,
              },
              tStart: it.tStart,
              tEnd: splitT,
              waterRole: 'pick_up',
            });
            expandedItems.push({
              tpl: {
                ...it.tpl,
                durationSec: it.tEnd - splitT,
              },
              tStart: splitT,
              tEnd: it.tEnd,
              waterRole: 'carry',
            });
          } else {
            expandedItems.push({ ...it, waterRole: 'carry' });
          }
        }
      }
    } else {
      expandedItems = rawItems.map((it) => ({ ...it }));
    }

    for (const item of expandedItems) {
      const st = item.tpl.state;
      const isWalkOrStand =
        st === CharacterBehaviorState.WALKING ||
        st === CharacterBehaviorState.SLOW_WALKING ||
        st === CharacterBehaviorState.STANDING ||
        st === CharacterBehaviorState.STOPPING ||
        st === CharacterBehaviorState.OBSERVING;
      const isSitRest =
        st === CharacterBehaviorState.SITTING ||
        st === CharacterBehaviorState.RESTING;

      // Avoid right-arm belly hold clobbering water vessel carrying or water pickup IK
      const waterTagPatch: Partial<Video3SpanTag> =
        item.waterRole === 'set_down'
          ? {
              heldPropKind: waterHeldKind,
              waterCarried: waterGourdCarried,
              waterGroundFrom: 0,
              waterGroundTo: 1,
              waterFillFrom: waterFillVal,
              waterFillTo: waterFillVal,
              armIKMode: 'water_pickup',
              holdStationary: true,
            }
          : item.waterRole === 'pick_up'
            ? {
                heldPropKind: waterHeldKind,
                waterCarried: waterGourdCarried,
                waterGroundFrom: 1,
                waterGroundTo: 0,
                waterFillFrom: waterFillVal,
                waterFillTo: waterFillVal,
                armIKMode: 'water_pickup',
                holdStationary: true,
              }
            : item.waterRole === 'carry'
              ? {
                  heldPropKind: waterHeldKind,
                  waterCarried: waterGourdCarried,
                  waterGroundFrom: 0,
                  waterGroundTo: 0,
                  waterFillFrom: waterFillVal,
                  waterFillTo: waterFillVal,
                }
              : item.waterRole === 'grounded'
                ? {
                    heldPropKind: 'none',
                    waterCarried: false,
                  }
                : {};

      const armIK =
        waterTagPatch.armIKMode ??
        (item.tpl.video3Tag?.armIKMode
          ? item.tpl.video3Tag.armIKMode
          : item.waterRole === 'carry'
            ? undefined
            : isWalkOrStand
              ? defaultArmIK
              : isSitRest
                ? restArmIK
                : undefined);

      const basketOverride =
        carryBasketIn && scene.prop !== PropType.BASKET ? true : undefined;

      const wrappedTpl: SpanTemplate = {
        ...item.tpl,
        speedTarget:
          item.tpl.speedTarget > 0.05
            ? Math.min(item.tpl.speedTarget, maxWalkSpeed)
            : 0,
        transitionSec:
          bellyVal > 0.3 && !isWalkOrStand
            ? Math.min(
                item.tpl.durationSec * 0.85,
                Math.max(item.tpl.transitionSec ?? 0.6, 0.72)
              )
            : item.tpl.transitionSec,
        ...(item.tpl.anchorKind && !item.tpl.anchorCommunityPreset && communityPreset !== 'none'
          ? { anchorCommunityPreset: communityPreset }
          : {}),
        video3Tag: {
          ...(item.tpl.video3Tag ?? {}),
          ...waterTagPatch,
          ...(armIK ? { armIKMode: armIK } : {}),
          ...(basketOverride ? { basketCarriedOverride: true } : {}),
          pregnancyBellyFrom: bellyVal,
          pregnancyBellyTo: bellyVal,
          babyCareMode: babyMode,
          communityPreset,
          coldWindLevel: wind,
        },
      };

      templates.push({
        tpl: wrappedTpl,
        tStart: baseCursor + item.tStart,
        tEnd: baseCursor + item.tEnd,
      });
    }

    for (const ev of res.pendingMeta.foodEvents) {
      pendingMeta.foodEvents.push({
        ...ev,
        reachStartSec: ev.reachStartSec + baseCursor,
        graspSec: ev.graspSec + baseCursor,
        dropSec: ev.dropSec + baseCursor,
        releaseSec: ev.releaseSec + baseCursor,
      });
    }
    for (const ev of res.pendingMeta.digEvents) {
      pendingMeta.digEvents.push({
        ...ev,
        startSec: ev.startSec + baseCursor,
        endSec: ev.endSec + baseCursor,
      });
    }
    for (const ev of res.pendingMeta.basketGroundEvents) {
      pendingMeta.basketGroundEvents.push({
        ...ev,
        putDownStartSec: ev.putDownStartSec + baseCursor,
        groundedStartSec: ev.groundedStartSec + baseCursor,
        pickUpStartSec: ev.pickUpStartSec + baseCursor,
        carriedResumeSec: ev.carriedResumeSec + baseCursor,
      });
    }
    for (const ev of res.pendingMeta.diggingStickEvents) {
      pendingMeta.diggingStickEvents.push({
        ...ev,
        pickUpStartSec: ev.pickUpStartSec + baseCursor,
        heldStartSec: ev.heldStartSec + baseCursor,
        putDownSec: ev.putDownSec + baseCursor,
      });
    }
    for (const ev of res.pendingMeta.showcaseEvents) {
      pendingMeta.showcaseEvents.push({
        ...ev,
        startSec: ev.startSec + baseCursor,
        closeUpEndSec: ev.closeUpEndSec + baseCursor,
        endSec: ev.endSec + baseCursor,
      });
    }
    for (const ev of res.pendingMeta.doubtEvents) {
      pendingMeta.doubtEvents.push({
        ...ev,
        startSec: ev.startSec + baseCursor,
        peakEndSec: ev.peakEndSec + baseCursor,
        fadeEndSec: ev.fadeEndSec + baseCursor,
      });
    }
    for (const ev of res.pendingMeta.caveHomeEvents) {
      pendingMeta.caveHomeEvents.push({
        ...ev,
        startSec: ev.startSec + baseCursor,
        endSec: ev.endSec + baseCursor,
        arriveSec: ev.arriveSec + baseCursor,
        standUpSec: ev.standUpSec + baseCursor,
        leaveStartSec: ev.leaveStartSec + baseCursor,
        unloadStartSec: ev.unloadStartSec + baseCursor,
        unloadEndSec: ev.unloadEndSec + baseCursor,
        restStartSec: ev.restStartSec + baseCursor,
        restEndSec: ev.restEndSec + baseCursor,
        spearPutDownSec:
          ev.spearPutDownSec !== undefined
            ? ev.spearPutDownSec + baseCursor
            : undefined,
        spearPickUpSec: ev.spearPickUpSec + baseCursor,
      });
    }
    for (const ev of res.pendingMeta.spearPickupEvents) {
      pendingMeta.spearPickupEvents.push({
        ...ev,
        startSec: ev.startSec + baseCursor,
        graspSec: ev.graspSec + baseCursor,
        endSec: ev.endSec + baseCursor,
      });
    }

    const lastEnd =
      res.templates.length > 0
        ? res.templates[res.templates.length - 1].tEnd
        : Math.max(1.0, scene.durationSec);
    cursor = baseCursor + lastEnd;
  };

  let prevAnchoredHomeKind: 'primitive_shelter' | 'campsite_hearth' | null = null;
  let prevWasRiverScene: boolean = false;
  let carriedWater: V5CarriedWater = null;
  let carriedBasket = false;
  let lastHomeBasketEvIdx: number | null = null;
  let hasDeliveredBaby = false;

  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const dur = Math.max(1.0, scene.durationSec);
    const meta = scene.video3Meta;
    const actNum = meta?.actNumber ?? (i < 18 ? 1 : 10);
    const isBabyAction =
      scene.actionMode === ActionMode.CARE_NEWBORN ||
      scene.actionMode === ActionMode.CARRY_BABY_SLING;
    if (isBabyAction) {
      hasDeliveredBaby = true;
    }
    const isPostBirth =
      hasDeliveredBaby && scene.actionMode !== ActionMode.CHILDBIRTH_SUPPORT;
    const bellyVal = isPostBirth
      ? 0
      : scene.actionMode === ActionMode.CHILDBIRTH_SUPPORT ||
          scene.actionMode === ActionMode.PREGNANT_WALK_REST
        ? typeof meta?.pregnancyBelly === 'number'
          ? clamp(meta.pregnancyBelly, 0, 1)
          : 1.0
        : typeof meta?.pregnancyBelly === 'number'
          ? clamp(meta.pregnancyBelly, 0, 1)
          : actNum <= 9
            ? 1.0
            : 0;
    const rawBabyMode: BabyCareMode = meta?.babyCareMode ?? 'none';
    let babyMode: BabyCareMode =
      rawBabyMode === 'sleeping_near'
        ? scene.actionMode === ActionMode.CARE_NEWBORN
          ? 'cradled'
          : 'sling'
        : rawBabyMode;
    if (
      isPostBirth &&
      babyMode === 'none' &&
      scene.actionMode !== ActionMode.BURIAL_ARCHAEOLOGY
    ) {
      babyMode =
        scene.actionMode === ActionMode.CARE_NEWBORN ||
        scene.actionMode === ActionMode.CLOSING_REFLECTION
          ? 'cradled'
          : 'sling';
    }
    if (scene.actionMode === ActionMode.CARE_NEWBORN && babyMode === 'none') {
      babyMode = 'cradled';
    } else if (
      scene.actionMode === ActionMode.CARRY_BABY_SLING &&
      babyMode === 'none'
    ) {
      babyMode = 'sling';
    }
    const communityPreset = meta?.communityPreset ?? 'none';
    const wind = meta?.coldWindLevel ?? 0.14;
    const overlay = meta?.video4Overlay ?? 'none';
    const focus = meta?.video4Focus ?? 'default';
    const tgtObj = scene.gathering?.targetObject ?? 'none';
    const walkDist = scene.gathering?.walkDistanceUnits ?? 0;
    const slowWalkSpeed = bellyVal > 0.3 ? 0.56 : babyMode === 'sling' ? 0.66 : 0.72;
    const activeWalkIK: Video3SpanTag['armIKMode'] =
      bellyVal > 0.3
        ? 'belly_hold'
        : babyMode === 'sling'
          ? 'sling_steady'
          : babyMode === 'cradled'
            ? 'cradle_baby'
            : undefined;

    const isFreshBasketStart =
      !carriedBasket &&
      (scene.prop === PropType.BASKET ||
        scene.actionMode === ActionMode.GATHER_TREE_FRUIT ||
        scene.actionMode === ActionMode.GATHER_BERRIES ||
        scene.actionMode === ActionMode.GATHER_FALLEN_NUTS ||
        scene.actionMode === ActionMode.DIG_TUBERS ||
        scene.actionMode === ActionMode.DIG_BURIED_NUTS);
    if (isFreshBasketStart && lastHomeBasketEvIdx !== null) {
      lastHomeBasketEvIdx = null;
    }

    if (
      tgtObj === 'tsimane_coop' ||
      tgtObj === 'baikal_burial' ||
      tgtObj === 'arma_veirana_cave' ||
      tgtObj === 'upward_sun_pit' ||
      tgtObj === 'stone_tools_teeth' ||
      scene.actionMode === ActionMode.BURIAL_ARCHAEOLOGY ||
      scene.actionMode === ActionMode.CLOSING_REFLECTION
    ) {
      const anchorKind = (
        tgtObj !== 'none'
          ? tgtObj
          : scene.actionMode === ActionMode.BURIAL_ARCHAEOLOGY
            ? 'baikal_burial'
            : 'campsite_hearth'
      ) as BehaviorPropAnchorKind;
      const isClosing =
        scene.id.includes('v5_a13_s2') ||
        scene.actionMode === ActionMode.CLOSING_REFLECTION;
      const shouldWalkApproach =
        walkDist > 0.35 &&
        !isClosing &&
        tgtObj !== 'stone_tools_teeth' &&
        !meta?.holdStationary;
      const walkApproachD = shouldWalkApproach ? Math.min(dur * 0.44, 7.5) : 0;
      const stayWithExistingHome: boolean =
        walkApproachD <= 0.5 && prevAnchoredHomeKind !== null;

      // Preserve any carried basket/water smoothly when pausing en route (e.g. Baikal trail walk)
      const keepBasketHere = carriedBasket;
      const keepWaterHere = carriedWater;
      const trailWaterTag: Partial<Video3SpanTag> = keepWaterHere
        ? {
            heldPropKind:
              keepWaterHere.kind === 'skin_pouch' ? 'skin_water_container' : 'none',
            waterCarried: keepWaterHere.kind === 'gourd',
            waterFillFrom: keepWaterHere.fillLevel,
            waterFillTo: keepWaterHere.fillLevel,
          }
        : {};
      const trailBasketTag: Partial<Video3SpanTag> = keepBasketHere
        ? { basketCarriedOverride: true }
        : {};
      const trailStayIK: Video3SpanTag['armIKMode'] =
        babyMode === 'cradled'
          ? 'cradle_baby'
          : keepBasketHere || keepWaterHere
            ? bellyVal > 0.3 && !keepWaterHere
              ? 'belly_hold'
              : undefined
            : bellyVal > 0.3
              ? 'belly_hold'
              : 'hands_on_lap';

      if (walkApproachD > 0.5) {
        pushSpan(
          {
            state: CharacterBehaviorState.SLOW_WALKING,
            speedTarget: slowWalkSpeed,
            pose: { stop: 0, faceViewer: 0.16 },
            transitionSec: 0.75,
            lookMode: 'gentle',
            expression: scene.expression,
            anchorKind,
            anchorAtEnd: true,
            anchorCommunityPreset: communityPreset,
            video3Tag: {
              ...trailWaterTag,
              ...trailBasketTag,
              armIKMode: keepWaterHere ? undefined : activeWalkIK,
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: babyMode,
              communityPreset,
              coldWindLevel: wind,
            },
          },
          walkApproachD
        );
      }

      const stayD = dur - walkApproachD;
      if (isClosing && stayD >= 13.0) {
        const sit1D = Math.min(7.5, stayD * 0.36);
        const walkMidD = Math.min(4.6, Math.max(3.4, stayD * 0.22));
        const closingD = Math.max(1.0, stayD - sit1D - walkMidD);
        const closingPreset: CommunityPresetKind =
          communityPreset !== 'none' ? communityPreset : 'motherhood_camp';
        pushSpan(
          {
            state:
              babyMode === 'cradled'
                ? CharacterBehaviorState.CRADLING_BABY
                : CharacterBehaviorState.OBSERVING,
            speedTarget: 0,
            pose: {
              stop: 1,
              sitCampfire: 1,
              lookDown: 0.22,
              faceViewer: 0.48,
            },
            transitionSec: 0.85,
            lookMode: 'gentle',
            expression: scene.expression,
            ...(walkApproachD <= 0.5 && !stayWithExistingHome
              ? {
                  anchorKind,
                  anchorAtStart: true,
                  anchorCommunityPreset: closingPreset,
                }
              : stayWithExistingHome
                ? { reuseHomePreset: closingPreset }
                : {}),
            video3Tag: {
              ...trailWaterTag,
              ...trailBasketTag,
              armIKMode: trailStayIK,
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: babyMode,
              communityPreset: closingPreset,
              coldWindLevel: wind,
            },
          },
          sit1D
        );
        pushInPlacePaceWalk(
          walkMidD,
          0.42,
          babyMode === 'cradled'
            ? CharacterBehaviorState.CRADLING_BABY
            : CharacterBehaviorState.SLOW_WALKING,
          { sitCampfire: 0, faceViewer: 0.22 },
          scene.expression,
          {
            ...trailWaterTag,
            ...trailBasketTag,
            armIKMode: babyMode === 'cradled' ? 'cradle_baby' : activeWalkIK,
            pregnancyBellyFrom: bellyVal,
            pregnancyBellyTo: bellyVal,
            babyCareMode: babyMode,
            communityPreset: closingPreset,
            coldWindLevel: wind,
          }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.CLOSING_GAZE,
            speedTarget: 0,
            pose: {
              stop: 1,
              sitCampfire: 1,
              lookDown: 0.22,
              faceViewer: 0.65,
            },
            transitionSec: 0.85,
            lookMode: 'gentle',
            expression: scene.expression,
            video3Tag: {
              ...trailWaterTag,
              ...trailBasketTag,
              armIKMode: trailStayIK,
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: babyMode,
              communityPreset: closingPreset,
              video4Overlay: overlay,
              video4Focus: focus,
              endLogoFade: true,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          closingD
        );
      } else {
        pushSpan(
          {
            state: isClosing
              ? CharacterBehaviorState.CLOSING_GAZE
              : CharacterBehaviorState.OBSERVING,
            speedTarget: 0,
            pose: {
              stop: 1,
              sitCampfire: isClosing ? 1 : 0,
              lookDown: tgtObj === 'stone_tools_teeth' ? 0.35 : 0.15,
              faceViewer: isClosing ? 0.65 : 0.32,
            },
            transitionSec: 0.85,
            lookMode: 'gentle',
            expression: scene.expression,
            ...(walkApproachD <= 0.5 && !stayWithExistingHome
              ? {
                  anchorKind,
                  anchorAtStart: true,
                  anchorCommunityPreset: communityPreset,
                }
              : stayWithExistingHome && communityPreset !== 'none'
                ? { reuseHomePreset: communityPreset }
                : {}),
            video3Tag: {
              ...trailWaterTag,
              ...trailBasketTag,
              armIKMode: trailStayIK,
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: babyMode,
              communityPreset,
              video4Overlay: overlay,
              video4Focus: focus,
              endLogoFade: isClosing,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          stayD
        );
      }
      prevAnchoredHomeKind =
        anchorKind === 'primitive_shelter' || anchorKind === 'campsite_hearth'
          ? anchorKind
          : stayWithExistingHome
            ? prevAnchoredHomeKind
            : null;
      prevWasRiverScene = false;
    } else if (
      scene.actionMode === ActionMode.GATHER_TREE_FRUIT ||
      scene.actionMode === ActionMode.GATHER_BERRIES ||
      scene.actionMode === ActionMode.GATHER_FALLEN_NUTS ||
      scene.actionMode === ActionMode.DIG_TUBERS ||
      scene.actionMode === ActionMode.DIG_BURIED_NUTS ||
      scene.actionMode === ActionMode.REST_TREE ||
      scene.actionMode === ActionMode.WIPE_SWEAT ||
      scene.actionMode === ActionMode.LOOK_THOUGHTFUL ||
      scene.actionMode === ActionMode.LOOK_HORIZON ||
      scene.actionMode === ActionMode.OBSERVE_WILDLIFE ||
      scene.actionMode === ActionMode.TRACK_FOOTPRINTS ||
      scene.actionMode === ActionMode.CARRY_BASKET_WALK ||
      scene.actionMode === ActionMode.WALK_SLOW ||
      scene.actionMode === ActionMode.WALK_LOOK_AROUND ||
      (scene.actionMode === ActionMode.SIT_ROCK &&
        (walkDist > 0.3 || scene.prop === PropType.BASKET))
    ) {
      pushWrappedGatheringScene(
        scene,
        cursor,
        bellyVal,
        babyMode,
        communityPreset,
        wind,
        carriedWater,
        carriedBasket
      );
      if (
        scene.prop === PropType.BASKET ||
        scene.actionMode === ActionMode.GATHER_TREE_FRUIT ||
        scene.actionMode === ActionMode.GATHER_BERRIES ||
        scene.actionMode === ActionMode.GATHER_FALLEN_NUTS ||
        scene.actionMode === ActionMode.DIG_TUBERS ||
        scene.actionMode === ActionMode.DIG_BURIED_NUTS ||
        scene.actionMode === ActionMode.CARRY_BASKET_WALK
      ) {
        carriedBasket = true;
      }
      prevAnchoredHomeKind = null;
      prevWasRiverScene = false;
    } else if (scene.actionMode === ActionMode.COLLECT_WATER) {
      const isSkin = scene.prop === PropType.SKIN_WATER_CONTAINER;
      const heldP = isSkin ? 'skin_water_container' : 'none';
      const carriesBasketAtRiver = carriedBasket;
      const leavingHomeForRiver: boolean = prevAnchoredHomeKind !== null;
      const nextScene = i + 1 < scenes.length ? scenes[i + 1] : null;
      const nextIsHome: boolean = Boolean(
        nextScene &&
          (nextScene.gathering?.targetObject === 'primitive_shelter' ||
            nextScene.gathering?.targetObject === 'campsite_hearth' ||
            nextScene.actionMode === ActionMode.PREPARE_FOOD_FIRE ||
            nextScene.actionMode === ActionMode.CHILDBIRTH_SUPPORT ||
            nextScene.actionMode === ActionMode.COMMUNITY_CAMPSITE ||
            nextScene.video3Meta?.zone === 'campsite')
      );

      // Keep the river well away from home (at least ~1,300+ px across savannah plains)
      const rawWalkToD = leavingHomeForRiver
        ? Math.min(dur * 0.48, 10.8)
        : Math.max(1.8, dur * 0.32);
      const placeBankBasketD = carriesBasketAtRiver ? Math.min(0.85, rawWalkToD * 0.25) : 0;
      const walkToD = Math.max(1.0, rawWalkToD - placeBankBasketD);
      const approachRiverSpeed = leavingHomeForRiver
        ? bellyVal > 0.3
          ? 0.90
          : 0.94
        : bellyVal > 0.3
          ? 0.78
          : 0.84;
      const dipD =
        leavingHomeForRiver || nextIsHome
          ? Math.min(4.0, Math.max(2.6, dur * 0.19))
          : Math.min(5.0, Math.max(2.8, dur * 0.25));
      const drinkD =
        leavingHomeForRiver || nextIsHome
          ? Math.min(3.8, Math.max(2.4, dur * 0.17))
          : Math.min(5.2, Math.max(3.0, dur * 0.22));
      const rawWalkBackD = Math.max(1.4, dur - rawWalkToD - dipD - drinkD);
      const pickBankBasketD = carriesBasketAtRiver ? Math.min(0.85, rawWalkBackD * 0.28) : 0;
      const walkBackD = Math.max(0.8, rawWalkBackD - pickBankBasketD);
      const returnRiverSpeed = nextIsHome
        ? bellyVal > 0.3
          ? 0.80
          : 0.84
        : bellyVal > 0.3
          ? 0.68
          : 0.76;
      const bankBasketNodeId = `v5_river_bank_basket_${i}`;

      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: approachRiverSpeed,
          pose: { stop: 0, faceViewer: 0.14 },
          transitionSec: 0.7,
          lookMode: 'down',
          expression: scene.expression,
          anchorKind: 'water_stream',
          anchorAtEnd: true,
          ...(carriesBasketAtRiver ? { anchorNodeId: bankBasketNodeId } : {}),
          video3Tag: {
            armIKMode: carriesBasketAtRiver ? undefined : activeWalkIK,
            ...(carriesBasketAtRiver ? { basketCarriedOverride: true } : {}),
            heldPropKind: heldP,
            waterCarried: !isSkin,
            waterFillFrom: 0.1,
            waterFillTo: 0.1,
            pregnancyBellyFrom: bellyVal,
            pregnancyBellyTo: bellyVal,
            babyCareMode: babyMode,
            coldWindLevel: wind,
          },
        },
        walkToD
      );

      let placeBankStart = cursor;
      let bankGroundedStart = cursor;
      if (carriesBasketAtRiver && placeBankBasketD > 0.2) {
        placeBankStart = cursor;
        pushSpan(
          {
            state: CharacterBehaviorState.PLACING_BASKET,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.72, bendPickup: 0.62, lookDown: 0.65, faceViewer: 0.14 },
            transitionSec: 0.52,
            lookMode: 'down',
            headPitch: 0.2,
            expression: FacialExpression.CONCENTRATING,
            video3Tag: {
              basketCarriedOverride: true,
              heldPropKind: heldP,
              waterCarried: !isSkin,
              waterFillFrom: 0.1,
              waterFillTo: 0.1,
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: babyMode,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          placeBankBasketD
        );
        bankGroundedStart = cursor;
      }

      pushSpan(
        {
          state: CharacterBehaviorState.FILLING_WATER,
          speedTarget: 0,
          pose: { stop: 1, kneel: 0.85, crouch: 0.2, lookDown: 0.7, faceViewer: 0.14 },
          transitionSec: 0.85,
          lookMode: 'down',
          headPitch: 0.2,
          expression: FacialExpression.CONCENTRATING,
          video3Tag: {
            ...(carriesBasketAtRiver ? { basketCarriedOverride: false } : {}),
            heldPropKind: heldP,
            waterCarried: !isSkin,
            waterFillFrom: 0.1,
            waterFillTo: 0.96,
            waterDip: 1,
            armIKMode: 'water_dip',
            foley: 'water_dip',
            pregnancyBellyFrom: bellyVal,
            pregnancyBellyTo: bellyVal,
            babyCareMode: babyMode,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dipD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, faceViewer: 0.22 },
          transitionSec: 0.8,
          lookMode: 'gentle',
          expression: FacialExpression.RELIEVED,
          video3Tag: {
            ...(carriesBasketAtRiver ? { basketCarriedOverride: false } : {}),
            heldPropKind: heldP,
            waterCarried: !isSkin,
            waterFillFrom: 0.96,
            waterFillTo: 0.68,
            waterDrink: 1,
            armIKMode: 'water_drink',
            pregnancyBellyFrom: bellyVal,
            pregnancyBellyTo: bellyVal,
            babyCareMode: babyMode,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        drinkD
      );

      if (carriesBasketAtRiver && pickBankBasketD > 0.2) {
        const pickBankStart = cursor;
        pushSpan(
          {
            state: CharacterBehaviorState.RETRIEVING_BASKET,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.72, bendPickup: 0.58, lookDown: 0.56, faceViewer: 0.14 },
            transitionSec: 0.52,
            lookMode: 'down',
            headPitch: 0.16,
            expression: scene.expression,
            video3Tag: {
              basketCarriedOverride: true,
              heldPropKind: heldP,
              waterCarried: !isSkin,
              waterFillFrom: 0.68,
              waterFillTo: 0.68,
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: babyMode,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          pickBankBasketD
        );
        pendingMeta.basketGroundEvents.push({
          nodeId: bankBasketNodeId,
          putDownStartSec: placeBankStart,
          groundedStartSec: bankGroundedStart,
          pickUpStartSec: pickBankStart,
          carriedResumeSec: cursor,
          worldDistUnits: walkDist,
          isSeatedRest: false,
        });
      }

      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: returnRiverSpeed,
          pose: { stop: 0, faceViewer: 0.16 },
          transitionSec: 0.7,
          lookMode: 'gentle',
          expression: scene.expression,
          video3Tag: {
            armIKMode: undefined,
            ...(carriesBasketAtRiver ? { basketCarriedOverride: true } : {}),
            heldPropKind: heldP,
            waterCarried: !isSkin,
            waterFillFrom: 0.68,
            waterFillTo: 0.68,
            pregnancyBellyFrom: bellyVal,
            pregnancyBellyTo: bellyVal,
            babyCareMode: babyMode,
            coldWindLevel: wind,
          },
        },
        walkBackD
      );
      carriedWater = { kind: isSkin ? 'skin_pouch' : 'gourd', fillLevel: 0.68 };
      prevAnchoredHomeKind = null;
      prevWasRiverScene = true;
    } else if (scene.actionMode === ActionMode.SIT_ROCK) {
      pushSpan(
        {
          state: CharacterBehaviorState.HOLDING_BELLY,
          speedTarget: 0,
          pose: { stop: 1, sitRock: 1, faceViewer: 0.45 },
          transitionSec: 0.9,
          lookMode: 'gentle',
          expression: scene.expression,
          anchorKind: 'rock',
          anchorAtStart: true,
          video3Tag: {
            armIKMode:
              bellyVal > 0.3
                ? 'belly_rest_two_hands'
                : babyMode === 'sling'
                  ? 'sling_steady'
                  : 'hands_on_lap',
            pregnancyBellyFrom: bellyVal,
            pregnancyBellyTo: bellyVal,
            babyCareMode: babyMode,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        dur
      );
      prevAnchoredHomeKind = null;
      prevWasRiverScene = false;
    } else if (
      scene.actionMode === ActionMode.PREPARE_FOOD_FIRE ||
      scene.actionMode === ActionMode.CHILDBIRTH_SUPPORT ||
      scene.actionMode === ActionMode.COMMUNITY_CAMPSITE
    ) {
      const isBirth = scene.actionMode === ActionMode.CHILDBIRTH_SUPPORT;
      const isComm = scene.actionMode === ActionMode.COMMUNITY_CAMPSITE;
      const isShelter = !isBirth && tgtObj === 'primitive_shelter';
      const anchorKind: BehaviorPropAnchorKind = isShelter
        ? 'primitive_shelter'
        : 'campsite_hearth';
      const hasBasketCarry = carriedBasket;
      const hasWaterCarry = carriedWater;
      const hasPropsToDeliver = !isBirth && (hasBasketCarry || hasWaterCarry !== null);
      const shouldWalkIn =
        !isBirth && (walkDist > 0.35 || hasPropsToDeliver) && !meta?.holdStationary;
      const comingFromRiver: boolean = prevWasRiverScene || hasWaterCarry !== null;
      const dropTotalDur =
        (hasBasketCarry ? 1.05 : 0) +
        (hasWaterCarry !== null ? 1.0 : 0) +
        (hasPropsToDeliver ? 1.15 : 0);
      const maxWalkAllowed = Math.max(2.4, dur - dropTotalDur - 4.0);
      const walkD = shouldWalkIn
        ? Math.min(
            maxWalkAllowed,
            comingFromRiver ? Math.min(dur * 0.46, 7.8) : Math.min(dur * 0.40, 7.2)
          )
        : 0;
      const returnWalkSpeed = comingFromRiver
        ? bellyVal > 0.3
          ? 0.86
          : 0.90
        : Math.max(slowWalkSpeed, bellyVal > 0.3 ? 0.64 : 0.70);
      const stayInExistingShelter: boolean =
        walkD <= 0.5 && prevAnchoredHomeKind !== null;

      const homeWaterTag: Partial<Video3SpanTag> = hasWaterCarry
        ? {
            heldPropKind:
              hasWaterCarry.kind === 'skin_pouch' ? 'skin_water_container' : 'none',
            waterCarried: hasWaterCarry.kind === 'gourd',
            waterFillFrom: hasWaterCarry.fillLevel,
            waterFillTo: hasWaterCarry.fillLevel,
          }
        : {};
      const homeBasketTag: Partial<Video3SpanTag> = hasBasketCarry
        ? { basketCarriedOverride: true }
        : {};
      const homeWalkIK: Video3SpanTag['armIKMode'] = hasWaterCarry
        ? undefined
        : activeWalkIK;

      if (walkD > 0.5) {
        pushSpan(
          {
            state: CharacterBehaviorState.SLOW_WALKING,
            speedTarget: returnWalkSpeed,
            pose: { stop: 0, faceViewer: 0.16 },
            transitionSec: 0.75,
            lookMode: 'gentle',
            expression: scene.expression,
            anchorKind,
            anchorAtEnd: true,
            anchorCommunityPreset: communityPreset,
            video3Tag: {
              ...homeWaterTag,
              ...homeBasketTag,
              armIKMode: homeWalkIK,
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: babyMode,
              communityPreset,
              coldWindLevel: wind,
            },
          },
          walkD
        );
      }

      const activeShelterLook =
        isShelter || prevAnchoredHomeKind === 'primitive_shelter';
      const firstAnchorProps: Partial<Omit<SpanTemplate, 'durationSec'>> =
        walkD <= 0.5 && !stayInExistingShelter
          ? {
              anchorKind,
              anchorAtStart: true,
              anchorCommunityPreset: communityPreset,
            }
          : stayInExistingShelter && communityPreset !== 'none'
            ? {
                reuseHomePreset: communityPreset,
              }
            : {};

      // Human arrival chore: gently set down carried basket &/or water beside shelter/hearth, pause to catch breath
      let usedAnchorAlready = walkD > 0.5 || stayInExistingShelter;
      if (hasBasketCarry) {
        const bDropNodeId = `v5_home_basket_${i}`;
        const putBStart = cursor;
        const placeBDur = 1.05;
        pushSpan(
          {
            state: CharacterBehaviorState.PLACING_BASKET,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.78, bendPickup: 0.66, lookDown: 0.68, faceViewer: 0.16 },
            transitionSec: 0.62,
            lookMode: 'down',
            headPitch: 0.22,
            expression: FacialExpression.THOUGHTFUL,
            ...(!usedAnchorAlready ? firstAnchorProps : {}),
            anchorNodeId: bDropNodeId,
            video3Tag: {
              ...homeWaterTag,
              basketCarriedOverride: true,
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: babyMode,
              communityPreset,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          placeBDur
        );
        usedAnchorAlready = true;
        const bGrounded = cursor;
        lastHomeBasketEvIdx =
          pendingMeta.basketGroundEvents.push({
            nodeId: bDropNodeId,
            putDownStartSec: putBStart,
            groundedStartSec: bGrounded,
            pickUpStartSec: Infinity,
            carriedResumeSec: bGrounded,
            worldDistUnits: walkDist,
            isSeatedRest: true,
            leaveAtHome: true,
          }) - 1;
      }

      if (hasWaterCarry !== null) {
        const placeWDur = 1.0;
        pushSpan(
          {
            state: CharacterBehaviorState.CROUCHING,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.72, bendPickup: 0.6, lookDown: 0.62, faceViewer: 0.18 },
            transitionSec: 0.6,
            lookMode: 'down',
            headPitch: 0.22,
            expression: scene.expression,
            ...(!usedAnchorAlready ? firstAnchorProps : {}),
            video3Tag: {
              basketCarriedOverride: false,
              heldPropKind:
                hasWaterCarry.kind === 'skin_pouch' ? 'skin_water_container' : 'none',
              waterCarried: hasWaterCarry.kind === 'gourd',
              waterGroundFrom: 0,
              waterGroundTo: 1,
              waterFillFrom: hasWaterCarry.fillLevel,
              waterFillTo: hasWaterCarry.fillLevel,
              armIKMode: 'water_pickup',
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: babyMode,
              communityPreset,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          placeWDur
        );
        usedAnchorAlready = true;
      }

      let reliefDur = 0;
      if (hasPropsToDeliver) {
        reliefDur = 1.15;
        pushSpan(
          {
            state: CharacterBehaviorState.STANDING,
            speedTarget: 0,
            pose: {
              stop: 1,
              standUp: 0.45,
              fatigue: scene.expression === FacialExpression.PAIN ? 0.5 : 0.28,
              faceViewer: 0.34,
            },
            transitionSec: 0.72,
            lookMode: 'around',
            expression:
              scene.expression === FacialExpression.PAIN
                ? FacialExpression.TIRED
                : FacialExpression.RELIEVED,
            video3Tag: {
              basketCarriedOverride: false,
              heldPropKind: 'none',
              waterCarried: false,
              armIKMode:
                bellyVal > 0.3
                  ? 'belly_hold'
                  : babyMode === 'sling'
                    ? 'sling_steady'
                    : 'stretch',
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: babyMode,
              communityPreset,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          reliefDur
        );
      }

      const baseState = isBirth
        ? CharacterBehaviorState.CHILDBIRTH_COMFORT
        : isComm
          ? CharacterBehaviorState.OBSERVING
          : CharacterBehaviorState.PREPARING_FOOD;
      const baseArmIK: Video3SpanTag['armIKMode'] = isBirth
        ? 'belly_rest_two_hands'
        : isComm
          ? bellyVal > 0.3
            ? 'belly_hold'
            : 'hands_on_lap'
          : scene.id.includes('v5_a8_s3')
            ? 'belly_rest_two_hands'
            : bellyVal > 0.3 && scene.id.includes('a1_s3')
              ? 'belly_hold'
              : 'prepare_food';
      const stayD = Math.max(
        1.0,
        dur - walkD - (hasBasketCarry ? 1.05 : 0) - (hasWaterCarry !== null ? 1.0 : 0) - reliefDur
      );

      if (isBirth) {
        // Fully inside the stone cave on soft hide bedding flanked by two Stone Age women assisting delivery
        const p1D = Math.max(2.0, stayD * 0.34);
        const p2D = Math.max(2.0, stayD * 0.34);
        const p3D = Math.max(1.0, stayD - p1D - p2D);
        const birthPreset: CommunityPresetKind =
          communityPreset !== 'none' ? communityPreset : 'women_helping';

        pushSpan(
          {
            state: CharacterBehaviorState.CHILDBIRTH_COMFORT,
            speedTarget: 0,
            pose: {
              stop: 1,
              sitGround: 0.92,
              kneel: 0.08,
              crampBend: 0.16,
              faceViewer: 0.44,
            },
            transitionSec: 0.9,
            lookMode: 'gentle',
            headPitch: 0.08,
            expression: FacialExpression.CONCENTRATING,
            ...(!usedAnchorAlready ? firstAnchorProps : {}),
            video3Tag: {
              basketCarriedOverride: false,
              heldPropKind: 'none',
              waterCarried: false,
              armIKMode: 'belly_rest_two_hands',
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: 'none',
              communityPreset: birthPreset,
              caveInteriorFrom: 1,
              caveInteriorTo: 1,
              crampBendFrom: 0.14,
              crampBendTo: 0.26,
              painSqueezeFrom: 0.32,
              painSqueezeTo: 0.65,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          p1D
        );
        pushSpan(
          {
            state: CharacterBehaviorState.CHILDBIRTH_COMFORT,
            speedTarget: 0,
            pose: {
              stop: 1,
              sitGround: 0.62,
              kneel: 0.38,
              crampBend: 0.36,
              lookDown: 0.24,
              faceViewer: 0.42,
            },
            transitionSec: 1.0,
            lookMode: 'down',
            headPitch: 0.16,
            expression: FacialExpression.PAIN,
            video3Tag: {
              basketCarriedOverride: false,
              heldPropKind: 'none',
              waterCarried: false,
              armIKMode: 'clutch_abdomen',
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: 'none',
              communityPreset: birthPreset,
              caveInteriorFrom: 1,
              caveInteriorTo: 1,
              crampBendFrom: 0.26,
              crampBendTo: 0.42,
              painSqueezeFrom: 0.68,
              painSqueezeTo: 0.96,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          p2D
        );
        pushSpan(
          {
            state: CharacterBehaviorState.CHILDBIRTH_COMFORT,
            speedTarget: 0,
            pose: {
              stop: 1,
              sitGround: 0.94,
              kneel: 0.06,
              crampBend: 0.18,
              faceViewer: 0.48,
            },
            transitionSec: 1.0,
            lookMode: 'gentle',
            headPitch: 0.08,
            expression: scene.expression,
            video3Tag: {
              basketCarriedOverride: false,
              heldPropKind: 'none',
              waterCarried: false,
              armIKMode: 'belly_hold',
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: 'none',
              communityPreset: birthPreset,
              caveInteriorFrom: 1,
              caveInteriorTo: 1,
              crampBendFrom: 0.36,
              crampBendTo: 0.16,
              painSqueezeFrom: 0.88,
              painSqueezeTo: 0.42,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          p3D
        );
      } else {
        pushSpan(
          {
            state: baseState,
            speedTarget: 0,
            pose: {
              stop: 1,
              sitCampfire: activeShelterLook ? 0 : 1,
              shelter: activeShelterLook ? 1 : 0,
              faceViewer: 0.44,
            },
            transitionSec: 0.9,
            lookMode: 'gentle',
            expression: scene.expression,
            ...(!usedAnchorAlready ? firstAnchorProps : {}),
            video3Tag: {
              basketCarriedOverride: false,
              armIKMode: baseArmIK,
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: babyMode,
              communityPreset,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          stayD
        );
      }

      carriedBasket = false;
      carriedWater = null;
      prevAnchoredHomeKind =
        walkD > 0.5 || !stayInExistingShelter ? anchorKind : prevAnchoredHomeKind;
      prevWasRiverScene = false;
    } else if (scene.actionMode === ActionMode.CARE_NEWBORN) {
      carriedBasket = false;
      carriedWater = null;
      const splitSleep = scene.id.includes('v5_a10_s2');
      const reuseShelter: boolean = prevAnchoredHomeKind !== null;
      const startHearthAnchor: Partial<Omit<SpanTemplate, 'durationSec'>> = reuseShelter
        ? communityPreset !== 'none'
          ? { reuseHomePreset: communityPreset }
          : {}
        : {
            anchorKind: 'campsite_hearth' as const,
            anchorAtStart: true,
            anchorCommunityPreset: communityPreset,
          };

      if (splitSleep) {
        const nurseD = Math.min(10.5, dur * 0.525);
        const rockWalkD = dur >= 14.0 ? Math.min(4.3, Math.max(3.4, dur * 0.215)) : 0;
        const sleepNearD = Math.max(1.0, dur - nurseD - rockWalkD);
        pushSpan(
          {
            state: CharacterBehaviorState.NURSING_BABY,
            speedTarget: 0,
            pose: { stop: 1, sitCampfire: 1, lookDown: 0.32, faceViewer: 0.42 },
            transitionSec: 0.9,
            lookMode: 'down',
            headPitch: 0.22,
            expression: FacialExpression.HAPPY,
            ...startHearthAnchor,
            video3Tag: {
              armIKMode: 'nurse_baby',
              pregnancyBellyFrom: 0,
              pregnancyBellyTo: 0,
              babyCareMode: 'nursing',
              communityPreset,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          nurseD
        );
        if (rockWalkD > 0.5) {
          pushInPlacePaceWalk(
            rockWalkD,
            0.38,
            CharacterBehaviorState.CRADLING_BABY,
            { sitCampfire: 0, lookDown: 0.22, faceViewer: 0.24 },
            FacialExpression.SATISFIED,
            {
              armIKMode: 'cradle_baby',
              pregnancyBellyFrom: 0,
              pregnancyBellyTo: 0,
              babyCareMode: 'cradled',
              communityPreset,
              coldWindLevel: wind,
            },
            'gentle',
            0.14
          );
        }
        pushSpan(
          {
            state: CharacterBehaviorState.CRADLING_BABY,
            speedTarget: 0,
            pose: { stop: 1, sitCampfire: 1, lookDown: 0.24, faceViewer: 0.44 },
            transitionSec: 0.9,
            lookMode: 'gentle',
            headPitch: 0.16,
            expression: FacialExpression.SATISFIED,
            video3Tag: {
              armIKMode: 'cradle_baby',
              pregnancyBellyFrom: 0,
              pregnancyBellyTo: 0,
              babyCareMode: 'cradled',
              communityPreset,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          sleepNearD
        );
      } else if (dur >= 14.0) {
        const exitingBirthCave =
          i > 0 && scenes[i - 1]?.actionMode === ActionMode.CHILDBIRTH_SUPPORT;
        const emergeDur = exitingBirthCave ? 1.6 : 0;
        if (emergeDur > 0) {
          pushSpan(
            {
              state: CharacterBehaviorState.CRADLING_BABY,
              speedTarget: 0,
              pose: { stop: 1, sitCampfire: 1, lookDown: 0.26, faceViewer: 0.44 },
              transitionSec: 0.9,
              lookMode: 'gentle',
              headPitch: 0.16,
              expression: scene.expression,
              ...(reuseShelter
                ? communityPreset !== 'none'
                  ? { reuseHomePreset: communityPreset }
                  : {}
                : {
                    anchorKind: 'campsite_hearth' as const,
                    anchorAtStart: true,
                    anchorCommunityPreset: communityPreset,
                  }),
              video3Tag: {
                armIKMode: 'cradle_baby',
                pregnancyBellyFrom: 0,
                pregnancyBellyTo: 0,
                babyCareMode: babyMode,
                communityPreset,
                caveInteriorFrom: 1,
                caveInteriorTo: 0,
                coldWindLevel: wind,
                holdStationary: true,
              },
            },
            emergeDur
          );
        }
        const remNewbornDur = Math.max(1.0, dur - emergeDur);
        const rock1D = Math.max(1.2, Math.min(6.5, remNewbornDur * 0.325));
        const sitD = Math.min(9.0, remNewbornDur * 0.45);
        const rock2D = Math.max(1.0, remNewbornDur - rock1D - sitD);
        pushInPlacePaceWalk(
          rock1D,
          0.38,
          CharacterBehaviorState.CRADLING_BABY,
          { sitCampfire: 0, lookDown: 0.24, faceViewer: 0.26 },
          scene.expression,
          {
            armIKMode: 'cradle_baby',
            pregnancyBellyFrom: 0,
            pregnancyBellyTo: 0,
            babyCareMode: babyMode,
            communityPreset,
            coldWindLevel: wind,
          },
          'gentle',
          0.14,
          exitingBirthCave
            ? {}
            : reuseShelter
              ? communityPreset !== 'none'
                ? { reuseHomePreset: communityPreset }
                : {}
              : {
                  anchorKind: 'campsite_hearth' as const,
                  anchorAtStart: true,
                  anchorCommunityPreset: communityPreset,
                }
        );
        pushSpan(
          {
            state:
              babyMode === 'nursing'
                ? CharacterBehaviorState.NURSING_BABY
                : CharacterBehaviorState.CRADLING_BABY,
            speedTarget: 0,
            pose: { stop: 1, sitCampfire: 1, lookDown: 0.25, faceViewer: 0.46 },
            transitionSec: 0.9,
            lookMode: 'gentle',
            headPitch: 0.16,
            expression: scene.expression,
            video3Tag: {
              armIKMode: babyMode === 'nursing' ? 'nurse_baby' : 'cradle_baby',
              pregnancyBellyFrom: 0,
              pregnancyBellyTo: 0,
              babyCareMode: babyMode,
              communityPreset,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          sitD
        );
        pushInPlacePaceWalk(
          rock2D,
          0.38,
          CharacterBehaviorState.CRADLING_BABY,
          { sitCampfire: 0, lookDown: 0.22, faceViewer: 0.26 },
          scene.expression,
          {
            armIKMode: 'cradle_baby',
            pregnancyBellyFrom: 0,
            pregnancyBellyTo: 0,
            babyCareMode: babyMode,
            communityPreset,
            coldWindLevel: wind,
          },
          'gentle',
          0.14
        );
      } else {
        pushSpan(
          {
            state:
              babyMode === 'nursing'
                ? CharacterBehaviorState.NURSING_BABY
                : CharacterBehaviorState.CRADLING_BABY,
            speedTarget: 0,
            pose: { stop: 1, sitCampfire: 1, lookDown: 0.25, faceViewer: 0.46 },
            transitionSec: 0.9,
            lookMode: 'gentle',
            headPitch: 0.16,
            expression: scene.expression,
            ...startHearthAnchor,
            video3Tag: {
              armIKMode: babyMode === 'nursing' ? 'nurse_baby' : 'cradle_baby',
              pregnancyBellyFrom: 0,
              pregnancyBellyTo: 0,
              babyCareMode: babyMode,
              communityPreset,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          dur
        );
      }
      prevAnchoredHomeKind = reuseShelter ? prevAnchoredHomeKind : 'campsite_hearth';
      prevWasRiverScene = false;
    } else if (scene.actionMode === ActionMode.CARRY_BABY_SLING) {
      carriedBasket = false;
      carriedWater = null;
      const isWalk = walkDist > 0.45;
      const settleAtHearth = isWalk && tgtObj === 'campsite_hearth';
      const alreadyAtCampHearth =
        settleAtHearth && prevAnchoredHomeKind === 'campsite_hearth';
      const walkD = settleAtHearth ? dur * 0.62 : dur;
      if (alreadyAtCampHearth) {
        pushInPlacePaceWalk(
          walkD,
          0.56,
          CharacterBehaviorState.CARRYING_SLING,
          { sitCampfire: 0, faceViewer: 0.2 },
          scene.expression,
          {
            armIKMode: 'sling_steady',
            pregnancyBellyFrom: 0,
            pregnancyBellyTo: 0,
            babyCareMode: 'sling',
            communityPreset,
            coldWindLevel: wind,
          },
          'gentle',
          0,
          communityPreset !== 'none' ? { reuseHomePreset: communityPreset } : {}
        );
      } else {
        pushSpan(
          {
            state: CharacterBehaviorState.CARRYING_SLING,
            speedTarget: isWalk ? 0.68 : 0,
            pose: {
              stop: isWalk ? 0 : 1,
              sitCampfire: isWalk ? 0 : 1,
              faceViewer: isWalk ? 0.18 : 0.42,
            },
            transitionSec: 0.85,
            lookMode: 'gentle',
            expression: scene.expression,
            anchorKind:
              tgtObj === 'campsite_hearth'
                ? 'campsite_hearth'
                : tgtObj === 'berry_bush'
                  ? 'berry_bush'
                  : undefined,
            anchorAtStart: !isWalk && prevAnchoredHomeKind === null,
            anchorAtEnd: isWalk && tgtObj !== 'none',
            anchorCommunityPreset: communityPreset,
            ...( !isWalk && prevAnchoredHomeKind !== null && communityPreset !== 'none'
              ? { reuseHomePreset: communityPreset }
              : {} ),
            video3Tag: {
              armIKMode: 'sling_steady',
              pregnancyBellyFrom: 0,
              pregnancyBellyTo: 0,
              babyCareMode: 'sling',
              communityPreset,
              coldWindLevel: wind,
              holdStationary: !isWalk,
            },
          },
          walkD
        );
      }
      if (settleAtHearth && dur - walkD > 0.4) {
        pushSpan(
          {
            state: CharacterBehaviorState.CARRYING_SLING,
            speedTarget: 0,
            pose: { stop: 1, sitCampfire: 1, faceViewer: 0.44 },
            transitionSec: 0.9,
            lookMode: 'gentle',
            expression: scene.expression,
            video3Tag: {
              armIKMode: 'sling_steady',
              pregnancyBellyFrom: 0,
              pregnancyBellyTo: 0,
              babyCareMode: 'sling',
              communityPreset,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          dur - walkD
        );
      }
      prevAnchoredHomeKind = settleAtHearth ? 'campsite_hearth' : null;
      prevWasRiverScene = false;
    } else if (scene.actionMode === ActionMode.EXAMINE_NATURAL_MATERIALS) {
      const w1 = dur * 0.42;
      const inspectD = Math.min(5.5, dur * 0.34);
      const w2 = Math.max(1.0, dur - w1 - inspectD);
      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: slowWalkSpeed,
          pose: { stop: 0, faceViewer: 0.16 },
          transitionSec: 0.75,
          lookMode: 'down',
          expression: scene.expression,
          anchorKind: 'leaf_patch',
          anchorAtEnd: true,
          video3Tag: {
            armIKMode: activeWalkIK,
            pregnancyBellyFrom: bellyVal,
            pregnancyBellyTo: bellyVal,
            babyCareMode: babyMode,
            coldWindLevel: wind,
          },
        },
        w1
      );
      pushSpan(
        {
          state: CharacterBehaviorState.CROUCHING,
          speedTarget: 0,
          pose: { stop: 1, crouch: 0.45, bendPickup: 0.42, lookDown: 0.55, faceViewer: 0.24 },
          transitionSec: 0.85,
          lookMode: 'down',
          expression: FacialExpression.CONCENTRATING,
          video3Tag: {
            armIKMode: 'leaf_inspect',
            pregnancyBellyFrom: bellyVal,
            pregnancyBellyTo: bellyVal,
            babyCareMode: babyMode,
            coldWindLevel: wind,
            holdStationary: true,
          },
        },
        inspectD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: slowWalkSpeed,
          pose: { stop: 0, faceViewer: 0.16 },
          transitionSec: 0.75,
          lookMode: 'gentle',
          expression: scene.expression,
          video3Tag: {
            armIKMode: activeWalkIK,
            pregnancyBellyFrom: bellyVal,
            pregnancyBellyTo: bellyVal,
            babyCareMode: babyMode,
            coldWindLevel: wind,
          },
        },
        w2
      );
      prevAnchoredHomeKind = null;
      prevWasRiverScene = false;
    } else {
      // PREGNANT_WALK_REST default: gentle slow walks, pauses to catch breath, cautious plant bends, or walking home into shelter rest
      const isWalk = walkDist > 0.3;
      const isPlantGather =
        tgtObj === 'berry_bush' || tgtObj === 'leaf_patch';
      const isShelter = tgtObj === 'primitive_shelter';
      const hasBasketCarry = carriedBasket;
      const hasWaterCarry = carriedWater;
      const hasPropsToDeliver = isShelter && (hasBasketCarry || hasWaterCarry !== null);
      const shelterWaterTag: Partial<Video3SpanTag> =
        hasWaterCarry !== null
          ? {
              heldPropKind:
                hasWaterCarry.kind === 'skin_pouch' ? 'skin_water_container' : 'none',
              waterCarried: hasWaterCarry.kind === 'gourd',
              waterFillFrom: hasWaterCarry.fillLevel,
              waterFillTo: hasWaterCarry.fillLevel,
            }
          : scene.prop === PropType.SKIN_WATER_CONTAINER
            ? { heldPropKind: 'skin_water_container' }
            : scene.prop === PropType.FIREWOOD_BUNDLE
              ? { heldPropKind: 'firewood_bundle' }
              : { heldPropKind: 'none' };

      if (!isWalk && !hasPropsToDeliver) {
        const reuseShelter = isShelter && prevAnchoredHomeKind !== null;
        pushSpan(
          {
            state: CharacterBehaviorState.HOLDING_BELLY,
            speedTarget: 0,
            pose: { stop: 1, shelter: isShelter ? 1 : 0, sitCampfire: isShelter ? 0 : 1, faceViewer: 0.44 },
            transitionSec: 0.9,
            lookMode: 'gentle',
            expression: scene.expression,
            ...(reuseShelter
              ? {}
              : {
                  anchorKind: isShelter ? 'primitive_shelter' : 'rock',
                  anchorAtStart: true,
                }),
            video3Tag: {
              armIKMode:
                bellyVal > 0.3
                  ? 'belly_rest_two_hands'
                  : babyMode === 'sling'
                    ? 'sling_steady'
                    : 'hands_on_lap',
              ...shelterWaterTag,
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: babyMode,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          dur
        );
        prevAnchoredHomeKind = isShelter ? 'primitive_shelter' : null;
      } else if (isShelter) {
        const dropTotalDur =
          (hasBasketCarry ? 1.05 : 0) +
          (hasWaterCarry !== null ? 1.0 : 0) +
          (hasPropsToDeliver ? 1.15 : 0);
        const maxApproach = Math.max(2.2, dur - dropTotalDur - 3.6);
        const approachD = Math.min(maxApproach, Math.min(dur * 0.46, 8.6));
        const shelterSpeed = Math.max(slowWalkSpeed, bellyVal > 0.3 ? 0.64 : 0.70);
        pushSpan(
          {
            state: CharacterBehaviorState.SLOW_WALKING,
            speedTarget: shelterSpeed,
            pose: { stop: 0, faceViewer: 0.16 },
            transitionSec: 0.75,
            lookMode: 'gentle',
            expression: scene.expression,
            anchorKind: 'primitive_shelter',
            anchorAtEnd: true,
            anchorCommunityPreset: communityPreset,
            video3Tag: {
              armIKMode: hasWaterCarry ? undefined : activeWalkIK,
              ...(hasBasketCarry ? { basketCarriedOverride: true } : {}),
              ...shelterWaterTag,
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: babyMode,
              communityPreset,
              coldWindLevel: wind,
            },
          },
          approachD
        );

        if (hasBasketCarry) {
          const bDropNodeId = `v5_shelter_basket_${i}`;
          const putBStart = cursor;
          pushSpan(
            {
              state: CharacterBehaviorState.PLACING_BASKET,
              speedTarget: 0,
              pose: { stop: 1, crouch: 0.78, bendPickup: 0.66, lookDown: 0.68, faceViewer: 0.16 },
              transitionSec: 0.62,
              lookMode: 'down',
              headPitch: 0.22,
              expression: FacialExpression.THOUGHTFUL,
              anchorNodeId: bDropNodeId,
              video3Tag: {
                basketCarriedOverride: true,
                ...shelterWaterTag,
                pregnancyBellyFrom: bellyVal,
                pregnancyBellyTo: bellyVal,
                babyCareMode: babyMode,
                communityPreset,
                coldWindLevel: wind,
                holdStationary: true,
              },
            },
            1.05
          );
          const bGrounded = cursor;
          lastHomeBasketEvIdx =
            pendingMeta.basketGroundEvents.push({
              nodeId: bDropNodeId,
              putDownStartSec: putBStart,
              groundedStartSec: bGrounded,
              pickUpStartSec: Infinity,
              carriedResumeSec: bGrounded,
              worldDistUnits: walkDist,
              isSeatedRest: true,
              leaveAtHome: true,
            }) - 1;
        }

        if (hasWaterCarry !== null) {
          pushSpan(
            {
              state: CharacterBehaviorState.CROUCHING,
              speedTarget: 0,
              pose: { stop: 1, crouch: 0.72, bendPickup: 0.6, lookDown: 0.62, faceViewer: 0.18 },
              transitionSec: 0.6,
              lookMode: 'down',
              headPitch: 0.22,
              expression: scene.expression,
              video3Tag: {
                basketCarriedOverride: false,
                heldPropKind:
                  hasWaterCarry.kind === 'skin_pouch' ? 'skin_water_container' : 'none',
                waterCarried: hasWaterCarry.kind === 'gourd',
                waterGroundFrom: 0,
                waterGroundTo: 1,
                waterFillFrom: hasWaterCarry.fillLevel,
                waterFillTo: hasWaterCarry.fillLevel,
                armIKMode: 'water_pickup',
                pregnancyBellyFrom: bellyVal,
                pregnancyBellyTo: bellyVal,
                babyCareMode: babyMode,
                communityPreset,
                coldWindLevel: wind,
                holdStationary: true,
              },
            },
            1.0
          );
        }

        if (hasPropsToDeliver) {
          pushSpan(
            {
              state: CharacterBehaviorState.STANDING,
              speedTarget: 0,
              pose: { stop: 1, standUp: 0.45, fatigue: 0.26, faceViewer: 0.34 },
              transitionSec: 0.72,
              lookMode: 'gentle',
              expression: FacialExpression.RELIEVED,
              video3Tag: {
                basketCarriedOverride: false,
                heldPropKind: 'none',
                waterCarried: false,
                armIKMode: bellyVal > 0.3 ? 'belly_hold' : 'stretch',
                pregnancyBellyFrom: bellyVal,
                pregnancyBellyTo: bellyVal,
                babyCareMode: babyMode,
                communityPreset,
                coldWindLevel: wind,
                holdStationary: true,
              },
            },
            1.15
          );
        }

        const shelterRestD = Math.max(1.0, dur - approachD - dropTotalDur);
        pushSpan(
          {
            state: CharacterBehaviorState.HOLDING_BELLY,
            speedTarget: 0,
            pose: { stop: 1, shelter: 1, sitCampfire: 0, faceViewer: 0.44 },
            transitionSec: 0.9,
            lookMode: 'gentle',
            expression: scene.expression,
            video3Tag: {
              armIKMode:
                bellyVal > 0.3
                  ? 'belly_rest_two_hands'
                  : babyMode === 'sling'
                    ? 'sling_steady'
                    : 'hands_on_lap',
              basketCarriedOverride: false,
              heldPropKind: 'none',
              waterCarried: false,
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: babyMode,
              communityPreset,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          shelterRestD
        );
        carriedBasket = false;
        carriedWater = null;
        prevAnchoredHomeKind = 'primitive_shelter';
      } else if (isPlantGather) {
        const w1 = dur * 0.4;
        const bendD = Math.min(5.5, dur * 0.3);
        const w2 = Math.max(1.0, dur - w1 - bendD);
        pushSpan(
          {
            state: CharacterBehaviorState.SLOW_WALKING,
            speedTarget: slowWalkSpeed,
            pose: { stop: 0, faceViewer: 0.16 },
            transitionSec: 0.75,
            lookMode: 'down',
            expression: scene.expression,
            anchorKind: tgtObj === 'berry_bush' ? 'berry_bush' : 'leaf_patch',
            anchorAtEnd: true,
            video3Tag: {
              armIKMode: activeWalkIK,
              ...shelterWaterTag,
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: babyMode,
              coldWindLevel: wind,
            },
          },
          w1
        );
        pushSpan(
          {
            state: CharacterBehaviorState.CROUCHING,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.45, bendPickup: 0.42, lookDown: 0.55, faceViewer: 0.24 },
            transitionSec: 0.85,
            lookMode: 'down',
            expression: FacialExpression.CONCENTRATING,
            video3Tag: {
              armIKMode: 'leaf_inspect',
              ...shelterWaterTag,
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: babyMode,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          bendD
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SLOW_WALKING,
            speedTarget: slowWalkSpeed,
            pose: { stop: 0, faceViewer: 0.16 },
            transitionSec: 0.75,
            lookMode: 'gentle',
            expression: scene.expression,
            video3Tag: {
              armIKMode: activeWalkIK,
              ...shelterWaterTag,
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: babyMode,
              coldWindLevel: wind,
            },
          },
          w2
        );
        prevAnchoredHomeKind = null;
      } else {
        const walkD = dur * 0.62;
        const pauseD = dur - walkD;
        pushSpan(
          {
            state: CharacterBehaviorState.SLOW_WALKING,
            speedTarget: slowWalkSpeed,
            pose: { stop: 0, faceViewer: 0.18 },
            transitionSec: 0.75,
            lookMode: 'gentle',
            expression: scene.expression,
            video3Tag: {
              armIKMode: activeWalkIK,
              ...shelterWaterTag,
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: babyMode,
              coldWindLevel: wind,
            },
          },
          walkD
        );
        pushSpan(
          {
            state: CharacterBehaviorState.HOLDING_BELLY,
            speedTarget: 0,
            pose: { stop: 1, fatigue: 0.48, faceViewer: 0.34 },
            transitionSec: 0.9,
            lookMode: 'gentle',
            expression: FacialExpression.TIRED,
            video3Tag: {
              armIKMode:
                bellyVal > 0.3
                  ? 'belly_rest_two_hands'
                  : babyMode === 'sling'
                    ? 'sling_steady'
                    : 'hands_on_lap',
              ...shelterWaterTag,
              pregnancyBellyFrom: bellyVal,
              pregnancyBellyTo: bellyVal,
              babyCareMode: babyMode,
              coldWindLevel: wind,
              holdStationary: true,
            },
          },
          pauseD
        );
        prevAnchoredHomeKind = null;
      }
      prevWasRiverScene = false;
    }
    if (scene.actionMode === ActionMode.CHILDBIRTH_SUPPORT) {
      hasDeliveredBaby = true;
    }
  }

  // Strict safeguard: never stay stationary in one location for over 20s anywhere in Video 5
  const MAX_STAY_V5_SEC = 16.5;
  const CHUNK_STAY_V5_SEC = 12.5;
  const isStayV5 = (tpl: SpanTemplate): boolean =>
    tpl.speedTarget <= 0.08 &&
    (tpl.pose.stop ?? 0) >= 0.45 &&
    tpl.state !== CharacterBehaviorState.CHILDBIRTH_COMFORT;
  const hasInteractiveLockV5 = (startSec: number, endSec: number): boolean =>
    pendingMeta.foodEvents.some(
      (ev) => startSec < ev.releaseSec && endSec > ev.reachStartSec
    ) ||
    pendingMeta.digEvents.some(
      (ev) => startSec < ev.endSec && endSec > ev.startSec
    ) ||
    pendingMeta.diggingStickEvents.some(
      (ev) => startSec < ev.putDownSec && endSec > ev.pickUpStartSec
    ) ||
    pendingMeta.basketGroundEvents.some(
      (ev) =>
        startSec < (ev.leaveAtHome ? ev.groundedStartSec : ev.carriedResumeSec) &&
        endSec > ev.putDownStartSec
    );

  const boundedTemplates: { tpl: SpanTemplate; tStart: number; tEnd: number }[] = [];
  let bIdx = 0;
  while (bIdx < templates.length) {
    const cur = templates[bIdx];
    if (!isStayV5(cur.tpl)) {
      boundedTemplates.push(cur);
      bIdx++;
      continue;
    }
    const runStartIdx = bIdx;
    let runEndIdx = bIdx + 1;
    while (runEndIdx < templates.length && isStayV5(templates[runEndIdx].tpl)) {
      runEndIdx++;
    }
    const run = templates.slice(runStartIdx, runEndIdx);
    bIdx = runEndIdx;

    const runStart = run[0].tStart;
    const runEnd = run[run.length - 1].tEnd;
    const runDur = runEnd - runStart;
    if (runDur <= MAX_STAY_V5_SEC || hasInteractiveLockV5(runStart, runEnd)) {
      boundedTemplates.push(...run);
      continue;
    }

    const findRunItemAt = (t: number) => {
      for (let r = 0; r < run.length; r++) {
        if (t < run[r].tEnd - 0.001 || r === run.length - 1) {
          return run[r];
        }
      }
      return run[0];
    };

    let tCur = runStart;
    let leftAnchor = false;
    while (tCur < runEnd - 0.03) {
      const rem = runEnd - tCur;
      if (rem <= MAX_STAY_V5_SEC) {
        let lt = tCur;
        while (lt < runEnd - 0.02) {
          const item = findRunItemAt(lt);
          const sliceEnd = Math.min(runEnd, item.tEnd);
          const sliceDur = sliceEnd - lt;
          if (sliceDur > 0.02) {
            boundedTemplates.push({
              tpl: {
                ...item.tpl,
                durationSec: sliceDur,
                ...(leftAnchor && lt > runStart + 0.05
                  ? { anchorKind: undefined, anchorAtStart: undefined, anchorAtEnd: undefined }
                  : {}),
              },
              tStart: lt,
              tEnd: sliceEnd,
            });
          }
          lt = sliceEnd;
        }
        tCur = runEnd;
        break;
      }

      let chunkEnd = Math.min(runEnd, tCur + CHUNK_STAY_V5_SEC);
      const splitV5Item = findRunItemAt(chunkEnd);
      if (
        chunkEnd < runEnd - 0.02 &&
        splitV5Item.tStart < chunkEnd - 0.02 &&
        splitV5Item.tEnd > chunkEnd + 0.02 &&
        splitV5Item.tEnd - splitV5Item.tStart <= 3.0 &&
        ((splitV5Item.tpl.video3Tag?.waterGroundFrom ?? 0) !==
          (splitV5Item.tpl.video3Tag?.waterGroundTo ?? 0) ||
          splitV5Item.tpl.video3Tag?.armIKMode === 'water_pickup')
      ) {
        chunkEnd = Math.min(runEnd, splitV5Item.tEnd);
      }
      let lt = tCur;
      while (lt < chunkEnd - 0.02) {
        const item = findRunItemAt(lt);
        const sliceEnd = Math.min(chunkEnd, item.tEnd);
        const sliceDur = sliceEnd - lt;
        if (sliceDur > 0.02) {
          boundedTemplates.push({
            tpl: {
              ...item.tpl,
              durationSec: sliceDur,
              ...(leftAnchor && lt > runStart + 0.05
                ? { anchorKind: undefined, anchorAtStart: undefined, anchorAtEnd: undefined }
                : {}),
            },
            tStart: lt,
            tEnd: sliceEnd,
          });
        }
        lt = sliceEnd;
      }
      tCur = chunkEnd;
      const remAfter = runEnd - tCur;
      if (remAfter <= 0.03) break;

      const walkDur =
        remAfter <= 4.4 ? remAfter : Math.min(4.2, Math.max(3.2, remAfter * 0.28));
      const walkEnd = Math.min(runEnd, tCur + walkDur);
      const ref = findRunItemAt(tCur);
      const refTag = ref.tpl.video3Tag;
      let waterGroundedInRun = (refTag?.waterGroundTo ?? 0) >= 0.5;
      let basketGroundedInRun = refTag?.basketCarriedOverride === false;
      for (const r of run) {
        if (r.tStart >= tCur - 0.002) break;
        const vt = r.tpl.video3Tag;
        if (vt) {
          if ((vt.waterGroundTo ?? 0) >= 0.5) {
            waterGroundedInRun = true;
          } else if ((vt.waterGroundFrom ?? 0) >= 0.5 && (vt.waterGroundTo ?? 0) < 0.5) {
            waterGroundedInRun = false;
          } else if (
            vt.waterCarried ||
            vt.heldPropKind === 'skin_water_container'
          ) {
            waterGroundedInRun = false;
          }
          if (vt.basketCarriedOverride === false) {
            basketGroundedInRun = true;
          } else if (vt.basketCarriedOverride === true) {
            basketGroundedInRun = false;
          }
        }
      }
      const walkBelly = refTag?.pregnancyBellyTo ?? refTag?.pregnancyBellyFrom ?? 0;
      const walkBaby = refTag?.babyCareMode ?? 'none';
      const isHomeStayRun =
        (ref.tpl.pose.sitCampfire ?? 0) > 0.25 ||
        (ref.tpl.pose.shelter ?? 0) > 0.25 ||
        walkBaby === 'cradled' ||
        walkBaby === 'nursing' ||
        (refTag?.communityPreset !== undefined && refTag.communityPreset !== 'none');

      const emitBoundedWalk = (wStart: number, wEnd: number, dir: number) => {
        const wDur = wEnd - wStart;
        if (wDur <= 0.02) return;
        boundedTemplates.push({
          tpl: {
            state:
              walkBaby === 'sling'
                ? CharacterBehaviorState.CARRYING_SLING
                : walkBaby === 'cradled' || walkBaby === 'nursing'
                  ? CharacterBehaviorState.CRADLING_BABY
                  : CharacterBehaviorState.SLOW_WALKING,
            durationSec: wDur,
            speedTarget: walkBelly > 0.3 ? 0.46 : 0.50,
            pose: {
              stop: 0,
              sitCampfire: 0,
              shelter: 0,
              sitRock: 0,
              faceViewer: 0.22,
              facingDir: dir,
            },
            transitionSec: Math.min(0.75, wDur * 0.45),
            lookMode: 'gentle',
            expression: ref.tpl.expression ?? FacialExpression.THOUGHTFUL,
            video3Tag: {
              ...(refTag ?? {}),
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterDip: 0,
              waterPour: 0,
              waterDrink: 0,
              splash: 0,
              ...(waterGroundedInRun
                ? {
                    waterCarried: false,
                    heldPropKind:
                      refTag?.heldPropKind === 'skin_water_container'
                        ? 'none'
                        : refTag?.heldPropKind,
                  }
                : {}),
              ...(basketGroundedInRun ? { basketCarriedOverride: false } : {}),
              armIKMode:
                walkBaby === 'cradled' || walkBaby === 'nursing'
                  ? 'cradle_baby'
                  : walkBaby === 'sling'
                    ? 'sling_steady'
                    : walkBelly > 0.3
                      ? 'belly_hold'
                      : undefined,
              babyCareMode: walkBaby === 'nursing' ? 'cradled' : walkBaby,
              endLogoFade: false,
              holdStationary: false,
            },
          },
          tStart: wStart,
          tEnd: wEnd,
        });
      };

      if (isHomeStayRun && walkEnd - tCur >= 1.6) {
        const wMid = tCur + (walkEnd - tCur) * 0.48;
        emitBoundedWalk(tCur, wMid, 1);
        emitBoundedWalk(wMid, walkEnd, -1);
      } else {
        emitBoundedWalk(tCur, walkEnd, 1);
      }
      tCur = walkEnd;
      leftAnchor = true;
    }
  }

  return { templates: boundedTemplates, pendingMeta };
}

function buildVideo4FiveSecCameraKeyframes(
  spans: BehaviorSpan[],
  totalDurationSec: number
): Video4CamKeyframe[] {
  const numKeys = Math.max(2, Math.ceil(totalDurationSec / 5.0) + 1);
  const keys: Video4CamKeyframe[] = [];

  // Bespoke dramatic opening keyframes (0s..60s in 5s steps)
  const openingKeys: Video4CamKeyframe[] = [
    { zoomMul: 1.95, panXBias: -0.055, panYBias: 0.018, pivotYOffsetMul: 0.22 }, // 0s: medium face
    { zoomMul: 2.75, panXBias: 0.022, panYBias: -0.01, pivotYOffsetMul: 0.268 }, // 5s: close push-in to face
    { zoomMul: 3.32, panXBias: -0.012, panYBias: -0.018, pivotYOffsetMul: 0.285 }, // 10s: extreme close-up eyes
    { zoomMul: 2.75, panXBias: 0.028, panYBias: 0.036, pivotYOffsetMul: 0.08 }, // 15s: tilt down to stomach
    { zoomMul: 2.38, panXBias: -0.032, panYBias: 0.055, pivotYOffsetMul: -0.09 }, // 20s: hands clutching belly
    { zoomMul: 2.95, panXBias: 0.024, panYBias: 0.016, pivotYOffsetMul: 0.02 }, // 25s: tight grimace & waist
    { zoomMul: 1.65, panXBias: -0.06, panYBias: -0.018, pivotYOffsetMul: 0.0 }, // 30s: pull-back to shelter
    { zoomMul: 1.05, panXBias: 0.065, panYBias: -0.028, pivotYOffsetMul: -0.02 }, // 35s: wide shelter steps
    { zoomMul: 1.44, panXBias: -0.05, panYBias: 0.042, pivotYOffsetMul: -0.06 }, // 40s: lowering onto dirt
    { zoomMul: 2.08, panXBias: 0.026, panYBias: 0.058, pivotYOffsetMul: -0.12 }, // 45s: focus on blood stain
    { zoomMul: 1.54, panXBias: -0.065, panYBias: 0.012, pivotYOffsetMul: 0.07 }, // 50s: rise to confused face
    { zoomMul: 1.0, panXBias: 0.075, panYBias: -0.032, pivotYOffsetMul: 0.0 }, // 55s: wide shelter emptiness
  ];

  // Bespoke closing pull-back keyframes (last 35s in 5s steps)
  const closingStartBeat = Math.max(12, Math.floor(Math.max(0, totalDurationSec - 35) / 5.0));
  const closingKeys: Video4CamKeyframe[] = [
    { zoomMul: 2.68, panXBias: -0.038, panYBias: 0.012, pivotYOffsetMul: 0.25 },
    { zoomMul: 2.12, panXBias: 0.042, panYBias: 0.02, pivotYOffsetMul: 0.14 },
    { zoomMul: 1.56, panXBias: -0.052, panYBias: 0.0, pivotYOffsetMul: 0.04 },
    { zoomMul: 1.18, panXBias: 0.052, panYBias: -0.03, pivotYOffsetMul: 0.0 },
    { zoomMul: 0.94, panXBias: -0.044, panYBias: -0.05, pivotYOffsetMul: 0.0 },
    { zoomMul: 0.78, panXBias: 0.028, panYBias: -0.068, pivotYOffsetMul: 0.0 },
    { zoomMul: 0.69, panXBias: -0.015, panYBias: -0.078, pivotYOffsetMul: 0.0 },
    { zoomMul: 0.65, panXBias: 0.0, panYBias: -0.082, pivotYOffsetMul: 0.0 },
  ];

  for (let b = 0; b < numKeys; b++) {
    const tB = clamp(b * 5.0, 0, totalDurationSec);
    if (b < openingKeys.length && totalDurationSec > 90) {
      keys.push({ ...openingKeys[b] });
      continue;
    }
    if (b >= closingStartBeat && totalDurationSec > 90) {
      const cIdx = Math.min(closingKeys.length - 1, b - closingStartBeat);
      keys.push({ ...closingKeys[cIdx] });
      continue;
    }

    const sIdx = findSpanIndexAtTime(spans, tB);
    const sp = spans[sIdx] ?? spans[0];
    const focus = sp.video3Tag?.video4Focus ?? sp.scene.video3Meta?.video4Focus ?? 'default';
    const isMoving = sp.toPose.stop < 0.58 && (sp.speedStart > 0.08 || sp.speedEnd > 0.08);
    const isLow = sp.toPose.crouch > 0.35 || sp.toPose.sitRock > 0.35 || sp.toPose.sitCampfire > 0.35 || sp.toPose.sitGround > 0.35;

    let baseZoom = 1.32;
    let basePivotY = 0.02;
    if (focus === 'eyes' || focus === 'face') {
      baseZoom = 2.05;
      basePivotY = 0.21;
    } else if (focus === 'abdomen') {
      baseZoom = 1.92;
      basePivotY = -0.06;
    } else if (focus === 'hands') {
      baseZoom = 1.85;
      basePivotY = isLow ? -0.08 : 0.02;
    } else if (focus === 'landscape_wide' || isMoving) {
      baseZoom = 1.04;
      basePivotY = 0.0;
    } else if (focus === 'shelter_wide') {
      baseZoom = 1.12;
      basePivotY = 0.0;
    }

    const pattern = b % 6;
    let zoomMul = baseZoom;
    let panXBias = 0;
    let panYBias = 0;
    let pivotYOffsetMul = basePivotY;

    if (pattern === 0) {
      zoomMul = clamp(baseZoom + 0.56, 1.35, 2.75);
      panXBias = -0.055;
      panYBias = 0.02;
      pivotYOffsetMul = clamp(basePivotY + 0.06, -0.14, 0.27);
    } else if (pattern === 1) {
      zoomMul = clamp(baseZoom - 0.52, 0.76, 1.12);
      panXBias = 0.072;
      panYBias = -0.042;
      pivotYOffsetMul = 0.0;
    } else if (pattern === 2) {
      zoomMul = clamp(baseZoom * 0.96, 0.94, 1.88);
      panXBias = -0.095;
      panYBias = 0.018;
      pivotYOffsetMul = basePivotY * 0.7;
    } else if (pattern === 3) {
      zoomMul = clamp(baseZoom + 0.62, 1.62, 2.85);
      panXBias = 0.036;
      panYBias = 0.034;
      pivotYOffsetMul = focus === 'hands' || focus === 'abdomen' ? -0.08 : 0.18;
    } else if (pattern === 4) {
      zoomMul = clamp(baseZoom - 0.34, 0.80, 1.34);
      panXBias = 0.092;
      panYBias = -0.056;
      pivotYOffsetMul = 0.0;
    } else {
      zoomMul = clamp(baseZoom + 0.24, 1.24, 2.15);
      panXBias = -0.064;
      panYBias = 0.014;
      pivotYOffsetMul = clamp(basePivotY + 0.04, -0.12, 0.22);
    }

    keys.push({ zoomMul, panXBias, panYBias, pivotYOffsetMul });
  }

  // Enforce substantial camera motion inside EVERY 5-second interval
  for (let b = 1; b < keys.length; b++) {
    const prev = keys[b - 1];
    const cur = keys[b];
    const dZoom = Math.abs(cur.zoomMul - prev.zoomMul);
    const dPan = Math.hypot(cur.panXBias - prev.panXBias, cur.panYBias - prev.panYBias);
    if (dZoom < 0.30 && dPan < 0.105) {
      const pushDir = prev.zoomMul > 1.55 ? -1 : 1;
      cur.zoomMul = clamp(prev.zoomMul + pushDir * 0.46, 0.76, 2.85);
      cur.panXBias = clamp(prev.panXBias + (b % 2 === 0 ? 0.11 : -0.11), -0.11, 0.11);
      cur.panYBias = clamp(prev.panYBias + (b % 2 === 0 ? -0.045 : 0.045), -0.075, 0.065);
    }
  }

  return keys;
}

function buildVideo5CameraKeyframes(
  spans: BehaviorSpan[],
  totalDurationSec: number
): { keyframes: Video4CamKeyframe[]; stepSec: number } {
  const stepSec = 4.5;
  const numKeys = Math.max(2, Math.ceil(totalDurationSec / stepSec) + 1);
  const keys: Video4CamKeyframe[] = [];

  // Bespoke opening (0s..22.5s): starts wide savannah vista, glides into medium side profile, then pushes cleanly onto her pregnant stomach
  const openingKeys: Video4CamKeyframe[] = [
    { zoomMul: 0.82, panXBias: 0.065, panYBias: -0.045, pivotYOffsetMul: 0.0, focus: 'landscape_wide' }, // 0s: wide savannah establish
    { zoomMul: 1.48, panXBias: -0.055, panYBias: 0.014, pivotYOffsetMul: -0.015, focus: 'body_medium' }, // 4.5s: glide into medium walk
    { zoomMul: 2.58, panXBias: 0.018, panYBias: 0.016, pivotYOffsetMul: -0.028, focus: 'abdomen' }, // 9.0s: dramatic zoom directly onto pregnant stomach
    { zoomMul: 2.28, panXBias: -0.032, panYBias: 0.008, pivotYOffsetMul: -0.018, focus: 'abdomen' }, // 13.5s: hold belly curve & cradling hand
    { zoomMul: 1.24, panXBias: 0.068, panYBias: -0.026, pivotYOffsetMul: 0.02, focus: 'body_medium' }, // 18.0s: sweep wider ahead toward marula tree
  ];

  // Closing pull-back over twilight savannah camp (last ~31.5s)
  const closingStartBeat = Math.max(8, Math.floor(Math.max(0, totalDurationSec - 31.5) / stepSec));
  const closingKeys: Video4CamKeyframe[] = [
    { zoomMul: 1.88, panXBias: -0.04, panYBias: 0.012, pivotYOffsetMul: 0.10, focus: 'face' },
    { zoomMul: 1.46, panXBias: 0.048, panYBias: -0.006, pivotYOffsetMul: 0.04, focus: 'body_medium' },
    { zoomMul: 1.16, panXBias: -0.052, panYBias: -0.024, pivotYOffsetMul: 0.0, focus: 'shelter_wide' },
    { zoomMul: 0.96, panXBias: 0.042, panYBias: -0.042, pivotYOffsetMul: 0.0, focus: 'landscape_wide' },
    { zoomMul: 0.82, panXBias: -0.028, panYBias: -0.058, pivotYOffsetMul: 0.0, focus: 'pullback_dark' },
    { zoomMul: 0.72, panXBias: 0.016, panYBias: -0.068, pivotYOffsetMul: 0.0, focus: 'pullback_dark' },
    { zoomMul: 0.66, panXBias: 0.0, panYBias: -0.075, pivotYOffsetMul: 0.0, focus: 'pullback_dark' },
  ];

  for (let b = 0; b < numKeys; b++) {
    const tB = clamp(b * stepSec, 0, totalDurationSec);
    if (b < openingKeys.length && totalDurationSec > 45) {
      keys.push({ ...openingKeys[b] });
      continue;
    }
    if (b >= closingStartBeat && totalDurationSec > 60) {
      const cIdx = Math.min(closingKeys.length - 1, b - closingStartBeat);
      keys.push({ ...closingKeys[cIdx] });
      continue;
    }

    const sIdx = findSpanIndexAtTime(spans, tB);
    const sp = spans[sIdx] ?? spans[0];
    const bellyAmt = clamp(
      sp.video3Tag?.pregnancyBellyTo ?? sp.video3Tag?.pregnancyBellyFrom ?? sp.scene.video3Meta?.pregnancyBelly ?? 0,
      0,
      1
    );
    const explicitFocus = sp.video3Tag?.video4Focus ?? sp.scene.video3Meta?.video4Focus ?? 'default';
    const isLabourInCave =
      sp.state === CharacterBehaviorState.CHILDBIRTH_COMFORT ||
      sp.scene.actionMode === ActionMode.CHILDBIRTH_SUPPORT;
    const isMoving = sp.toPose.stop < 0.58 && (sp.speedStart > 0.08 || sp.speedEnd > 0.08);
    const isApproachingHome =
      isMoving &&
      (sp.propAnchor?.kind === 'primitive_shelter' || sp.propAnchor?.kind === 'campsite_hearth');
    const isLow =
      sp.toPose.crouch > 0.35 ||
      sp.toPose.kneel > 0.35 ||
      sp.toPose.sitRock > 0.35 ||
      sp.toPose.sitCampfire > 0.35 ||
      sp.toPose.sitGround > 0.35;
    const isRestingStomachFocus =
      bellyAmt > 0.35 &&
      (sp.state === CharacterBehaviorState.HOLDING_BELLY ||
        sp.state === CharacterBehaviorState.CHILDBIRTH_COMFORT ||
        sp.video3Tag?.armIKMode === 'belly_hold' ||
        sp.video3Tag?.armIKMode === 'belly_rest_two_hands' ||
        sp.video3Tag?.armIKMode === 'belly_comfort');
    const isPostBirthBaby =
      bellyAmt < 0.15 &&
      (sp.state === CharacterBehaviorState.CRADLING_BABY ||
        sp.state === CharacterBehaviorState.NURSING_BABY ||
        sp.state === CharacterBehaviorState.CARRYING_SLING);

    // Compensate slightly if the scene's own framing already zooms wide or close so screen zoom lands cleanly
    const framingZoom =
      sp.scene.cameraFraming === 'wide_establishing' || sp.scene.cameraFraming === 'wide_scale'
        ? 0.80
        : sp.scene.cameraFraming === 'closer_character'
          ? 1.24
          : sp.scene.cameraFraming === 'extreme_closeup'
            ? 1.46
            : 1.0;
    const invFraming = 1 / Math.max(0.72, framingZoom);

    // Rich rhythmic camera choreography
    const beat = b % 7;
    let targetScreenZoom = 1.32;
    let panXBias = 0;
    let panYBias = 0;
    let pivotYOffsetMul = 0;
    let focus: Video4FocusTarget = explicitFocus;

    if (isLabourInCave) {
      // Dedicated cave childbirth camera choreography: establish mother flanked by both differently-dressed cave women,
      // then push tightly onto her expressive straining face and rounded pregnant stomach
      const lBeat = b % 5;
      if (lBeat === 0) {
        targetScreenZoom = 1.54;
        panXBias = 0.008;
        panYBias = 0.012;
        pivotYOffsetMul = -0.02;
        focus = 'body_medium';
      } else if (lBeat === 1) {
        targetScreenZoom = 2.38;
        panXBias = -0.01;
        panYBias = -0.006;
        pivotYOffsetMul = 0.22;
        focus = 'face';
      } else if (lBeat === 2) {
        targetScreenZoom = 2.76;
        panXBias = 0.012;
        panYBias = 0.006;
        pivotYOffsetMul = -0.095;
        focus = 'abdomen';
      } else if (lBeat === 3) {
        targetScreenZoom = 2.34;
        panXBias = -0.012;
        panYBias = -0.006;
        pivotYOffsetMul = 0.215;
        focus = 'face';
      } else {
        targetScreenZoom = 2.72;
        panXBias = 0.01;
        panYBias = 0.008;
        pivotYOffsetMul = -0.092;
        focus = 'abdomen';
      }
    } else if (isApproachingHome) {
      // Clear forward-lead tracking wide shot so returning to shelters/camps shows the shelter gliding in ahead!
      targetScreenZoom = beat % 2 === 0 ? 0.94 : 1.18;
      panXBias = -0.072; // leads rightward toward shelter ahead
      panYBias = -0.028;
      pivotYOffsetMul = 0.0;
      focus = 'shelter_wide';
    } else if (bellyAmt > 0.35 && (explicitFocus === 'abdomen' || beat === 1 || beat === 4 || (isRestingStomachFocus && beat % 2 === 0))) {
      // Hero pregnant belly zoom: locks smoothly onto her enlarged stomach curve + cradling hands
      targetScreenZoom = beat === 4 ? 2.82 : isLow ? 2.42 : 2.58;
      panXBias = (b % 2 === 0 ? 1 : -1) * 0.022;
      panYBias = 0.014;
      pivotYOffsetMul = isLow ? -0.085 : -0.028;
      focus = 'abdomen';
    } else if (explicitFocus === 'face' || explicitFocus === 'eyes' || (beat === 3 && (sp.expression === FacialExpression.TIRED || sp.expression === FacialExpression.PAIN || sp.expression === FacialExpression.THOUGHTFUL))) {
      targetScreenZoom = 2.18;
      panXBias = -0.036;
      panYBias = -0.012;
      pivotYOffsetMul = 0.21;
      focus = 'face';
    } else if (isPostBirthBaby && (beat === 1 || beat === 4 || beat === 6)) {
      // Tight warm zoom onto mother's arms/sling holding her newborn after birth
      targetScreenZoom = beat === 6 ? 1.62 : 2.42;
      panXBias = beat === 6 ? -0.024 : 0.018;
      panYBias = 0.012;
      pivotYOffsetMul = beat === 6 ? 0.02 : isLow ? 0.06 : 0.11;
      focus = beat === 6 ? 'body_medium' : 'hands';
    } else if (beat === 0) {
      // Sweeping wide savannah landscape push/glide
      targetScreenZoom = 0.84;
      panXBias = 0.078;
      panYBias = -0.046;
      pivotYOffsetMul = 0.0;
      focus = 'landscape_wide';
    } else if (beat === 2) {
      // Lateral tracking lead sweep
      targetScreenZoom = isMoving ? 1.28 : 1.48;
      panXBias = -0.088;
      panYBias = 0.018;
      pivotYOffsetMul = bellyAmt > 0.35 ? -0.015 : 0.04;
      focus = 'body_medium';
    } else if (beat === 5) {
      // Dynamic mid-close orbit / action focus (hands digging, picking fruit, river water, or cradling)
      targetScreenZoom = 1.92;
      panXBias = 0.044;
      panYBias = isLow ? 0.036 : 0.012;
      pivotYOffsetMul = isLow ? -0.06 : 0.06;
      focus = 'hands';
    } else {
      // Pull-back breathable medium-wide glide
      targetScreenZoom = 1.04;
      panXBias = 0.086;
      panYBias = -0.038;
      pivotYOffsetMul = 0.0;
      focus = 'landscape_wide';
    }

    const zoomMul = clamp(targetScreenZoom * invFraming, 0.72, 3.15);
    keys.push({ zoomMul, panXBias, panYBias, pivotYOffsetMul, focus });
  }

  // Guarantee continuous camera movement inside EVERY 4.5-second window
  for (let b = 1; b < keys.length; b++) {
    const prev = keys[b - 1];
    const cur = keys[b];
    const dZoom = Math.abs(cur.zoomMul - prev.zoomMul);
    const dPan = Math.hypot(cur.panXBias - prev.panXBias, cur.panYBias - prev.panYBias);
    const dPivotY = Math.abs(cur.pivotYOffsetMul - prev.pivotYOffsetMul);
    if (dZoom < 0.28 && dPan < 0.095 && dPivotY < 0.15) {
      const pushDir = prev.zoomMul > 1.75 ? -1 : 1;
      cur.zoomMul = clamp(prev.zoomMul + pushDir * 0.48, 0.75, 2.95);
      cur.panXBias = clamp(prev.panXBias + (b % 2 === 0 ? 0.105 : -0.105), -0.11, 0.11);
      cur.panYBias = clamp(prev.panYBias + (b % 2 === 0 ? -0.042 : 0.042), -0.075, 0.065);
    }
  }

  return { keyframes: keys, stepSec };
}

function buildVideo3JourneySpans(scenes: SceneConfig[]): {
  templates: { tpl: SpanTemplate; tStart: number; tEnd: number }[];
  pendingMeta: PendingGatheringMeta;
} {
  const templates: { tpl: SpanTemplate; tStart: number; tEnd: number }[] = [];
  const pendingMeta = createEmptyPendingMeta();

  let cursor = 0;
  let carriedWaterFill = 0.14;
  let armDirt = 0.0;
  let hasWaterToDeliver = false;
  let deliveredSkinWater = false;

  for (let sIdx = 0; sIdx < scenes.length; sIdx++) {
    const scene = scenes[sIdx];
    const sceneEnd = cursor + Math.max(2, scene.durationSec);
    const dur = sceneEnd - cursor;
    const nodeId = `v3node_${sIdx}_${scene.id}`;
    const mode = scene.actionMode;
    const minuteNum =
      (scene.id.startsWith('v3_m') || scene.id.includes('_v3_m')) &&
      typeof scene.video3Meta?.actNumber === 'number'
        ? scene.video3Meta.actNumber
        : null;

    const pushSpan = (tpl: Omit<SpanTemplate, 'durationSec'>, spanDur: number) => {
      if (cursor >= sceneEnd - 0.02) return;
      const actualEnd = Math.min(sceneEnd, cursor + Math.max(0.08, spanDur));
      templates.push({
        tpl: {
          ...tpl,
          durationSec: actualEnd - cursor,
          expression: tpl.expression ?? scene.expression,
        },
        tStart: cursor,
        tEnd: actualEnd,
      });
      cursor = actualEnd;
    };

    const pushWalk = (
      walkDur: number,
      speed = 0.92,
      look: BehaviorSpan['lookMode'] = 'around',
      expr?: FacialExpression,
      carryWater = false,
      extraTag?: Partial<Video3SpanTag>,
      anchorOpts?: Pick<
        SpanTemplate,
        | 'anchorKind'
        | 'anchorAtStart'
        | 'anchorAtEnd'
        | 'anchorNodeId'
        | 'anchorCommunityPreset'
        | 'anchorBirthCarePhase'
        | 'anchorSpotQuality'
      >
    ) => {
      if (walkDur <= 0.06) return;
      pushSpan(
        {
          state: CharacterBehaviorState.WALKING,
          speedTarget: speed,
          pose: { stop: 0 },
          transitionSec: Math.min(0.75, walkDur * 0.55),
          lookMode: look,
          exertionDeltaPerSec: 0.002,
          expression: expr ?? scene.expression,
          ...anchorOpts,
          video3Tag: {
            waterCarried: carryWater,
            waterFillFrom: carriedWaterFill,
            waterFillTo: carriedWaterFill,
            armDirtFrom: armDirt,
            armDirtTo: armDirt,
            ...extraTag,
          },
        },
        walkDur
      );
    };

    if (minuteNum !== null) {
      // 12-Minute Video 3 Director Choreography (Parts 1 .. 19)
      if (minuteNum === 1) {
        // Minute 1: Peaceful cave sleep -> wake & stretch -> calm sit -> stand -> walk out of cave mouth (<= 5.6s stationary inside cave)
        const sleepDur = Math.min(1.5, dur * 0.10);
        const wakeSitUpDur = Math.min(1.7, dur * 0.10);
        const calmSitDur = Math.min(1.5, dur * 0.10);
        const standDur = Math.min(0.85, dur * 0.05);
        const walkOutCaveDur = Math.min(4.4, Math.max(2.6, dur * 0.14));
        const fixedOpening = sleepDur + wakeSitUpDur + calmSitDur + standDur + walkOutCaveDur;
        const postExitRem = Math.max(0, sceneEnd - cursor - fixedOpening);
        const observeSunriseDur = postExitRem >= 18 ? 5.2 : postExitRem * 0.35;
        const walkMorningDur = postExitRem >= 18 ? Math.min(20.0, (postExitRem - observeSunriseDur) * 0.5) : 0;
        const restMorningDur = postExitRem >= 18 ? 5.2 : 0;
        const approachCampWalkDur = Math.max(0, postExitRem - observeSunriseDur - walkMorningDur - restMorningDur);

        pushSpan(
          {
            state: CharacterBehaviorState.SLEEPING,
            speedTarget: 0,
            pose: { stop: 1, shelter: 0.36, faceViewer: 0.22 },
            transitionSec: 0.05,
            lookMode: 'none',
            expression: FacialExpression.TIRED,
            video3Tag: { caveInteriorFrom: 1, caveInteriorTo: 1, sleepFrom: 1, sleepTo: 1, wakeEyesFrom: 0, wakeEyesTo: 0.12 },
          },
          sleepDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.WAKING_STRETCH,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, faceViewer: 0.28 },
            transitionSec: 0.95,
            lookMode: 'gentle',
            expression: FacialExpression.TIRED,
            video3Tag: {
              caveInteriorFrom: 1,
              caveInteriorTo: 1,
              sleepFrom: 1,
              sleepTo: 0,
              wakeEyesFrom: 0.12,
              wakeEyesTo: 1,
              yawnPeak: 0.62,
              armIKMode: 'stretch',
              foley: 'yawn',
            },
          },
          wakeSitUpDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SITTING,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, faceViewer: 0.32 },
            transitionSec: 0.55,
            lookMode: 'horizon',
            expression: FacialExpression.CURIOUS,
            video3Tag: { caveInteriorFrom: 1, caveInteriorTo: 1, sleepFrom: 0, sleepTo: 0, wakeEyesFrom: 1, wakeEyesTo: 1 },
          },
          calmSitDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.STANDING,
            speedTarget: 0,
            pose: { stop: 1, standUp: 0.68, faceViewer: 0.24 },
            transitionSec: 0.75,
            lookMode: 'horizon',
            expression: FacialExpression.CURIOUS,
            video3Tag: { caveInteriorFrom: 1, caveInteriorTo: 1, wakeEyesFrom: 1, wakeEyesTo: 1 },
          },
          standDur
        );
        armDirt = 0.12;
        pushSpan(
          {
            state: CharacterBehaviorState.WALKING,
            speedTarget: 0.80,
            pose: { stop: 0 },
            transitionSec: 0.9,
            lookMode: 'around',
            expression: FacialExpression.CURIOUS,
            anchorKind: 'campsite_hearth',
            anchorAtEnd: true,
            anchorNodeId: `${nodeId}_cave_exit`,
            anchorCommunityPreset: 'none',
            video3Tag: { caveInteriorFrom: 1.0, caveInteriorTo: 0.0, armDirtFrom: 0.04, armDirtTo: armDirt },
          },
          walkOutCaveDur
        );
        if (observeSunriseDur > 0.2) {
          pushSpan(
            {
              state: CharacterBehaviorState.OBSERVING,
              speedTarget: 0,
              pose: { stop: 1, lookHorizon: 0.88, faceViewer: 0.2 },
              transitionSec: 0.7,
              lookMode: 'horizon',
              expression: FacialExpression.THOUGHTFUL,
              video3Tag: { caveInteriorFrom: 0, caveInteriorTo: 0, armDirtFrom: armDirt, armDirtTo: armDirt },
            },
            observeSunriseDur
          );
        }
        if (walkMorningDur > 0.2) {
          pushWalk(walkMorningDur, 0.88, 'around', FacialExpression.CURIOUS, false);
        }
        if (restMorningDur > 0.2) {
          pushSpan(
            {
              state: CharacterBehaviorState.OBSERVING,
              speedTarget: 0,
              pose: { stop: 1, chinHand: 0.55, lookHorizon: 0.4, faceViewer: 0.24 },
              transitionSec: 0.8,
              lookMode: 'gentle',
              expression: FacialExpression.THOUGHTFUL,
            },
            restMorningDur
          );
        }
        if (approachCampWalkDur > 0.2) {
          pushWalk(
            approachCampWalkDur,
            0.88,
            'around',
            FacialExpression.CURIOUS,
            false,
            { communityPreset: 'morning_waking' },
            { anchorKind: 'campsite_hearth', anchorAtEnd: true, anchorNodeId: `${nodeId}_camp`, anchorCommunityPreset: 'morning_waking' }
          );
        }
      } else if (minuteNum === 2) {
        // Minute 2: Outside cave -> community waking -> bathroom realization -> curiosity & concern -> search
        const campPauseDur = Math.max(5.5, dur * 0.12);
        const campWalkDur = dur * 0.22;
        const realizeDur = dur * 0.22;
        const searchDur = dur * 0.22;
        const headOutDur = Math.max(1.0, sceneEnd - cursor - (campPauseDur + campWalkDur + realizeDur + searchDur));
        pushSpan(
          {
            state: CharacterBehaviorState.OBSERVING,
            speedTarget: 0,
            pose: { stop: 1, lookHorizon: 0.45, faceViewer: 0.28 },
            transitionSec: 0.65,
            lookMode: 'around',
            expression: FacialExpression.CURIOUS,
            video3Tag: { communityPreset: 'morning_waking', foley: 'camp_murmur', armDirtFrom: armDirt, armDirtTo: armDirt },
          },
          campPauseDur
        );
        pushWalk(campWalkDur, 0.86, 'around', FacialExpression.CURIOUS, false, { communityPreset: 'morning_waking', foley: 'camp_murmur' });
        pushSpan(
          {
            state: CharacterBehaviorState.OBSERVING,
            speedTarget: 0,
            pose: { stop: 1, chinHand: 0.38, faceViewer: 0.36 },
            transitionSec: 0.65,
            lookMode: 'around',
            expression: FacialExpression.CONFUSED,
            video3Tag: { communityPreset: 'morning_waking', foley: 'camp_murmur' },
          },
          realizeDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SEEKING_PRIVACY,
            speedTarget: 0,
            pose: { stop: 1, faceViewer: 0.36 },
            transitionSec: 0.65,
            lookMode: 'scan',
            expression: FacialExpression.EMBARRASSED,
            video3Tag: { communityPreset: 'morning_waking' },
          },
          searchDur
        );
        pushWalk(headOutDur, 0.98, 'scan', FacialExpression.DETERMINED, false, { communityPreset: 'morning_waking' });
      } else if (minuteNum === 3) {
        // Minute 3: Moving away from camp navigating trees/grass -> side-tracking -> secluded thicket privacy
        const walkAwayDur = Math.min(26, dur * 0.42);
        const scanSpotDur = dur * 0.18;
        const thicketDur = dur * 0.25;
        const emergeDur = Math.max(1.0, sceneEnd - cursor - (walkAwayDur + scanSpotDur + thicketDur));
        pushWalk(
          walkAwayDur,
          0.98,
          'around',
          FacialExpression.CONCENTRATING,
          false,
          undefined,
          { anchorKind: 'privacy_thicket', anchorAtEnd: true, anchorNodeId: nodeId }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SEEKING_PRIVACY,
            speedTarget: 0,
            pose: { stop: 1, faceViewer: 0.28 },
            transitionSec: 0.6,
            lookMode: 'scan',
            expression: FacialExpression.EMBARRASSED,
          },
          scanSpotDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.PRIVACY_OCCLUDED,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.72, lookDown: 0.28, faceViewer: 0.08 },
            transitionSec: 0.85,
            lookMode: 'none',
            expression: FacialExpression.CONCENTRATING,
            video3Tag: { privacyOccFrom: 0.35, privacyOccTo: 1.0, foley: 'foliage_rustle', armDirtFrom: armDirt, armDirtTo: 0.42 },
          },
          thicketDur
        );
        armDirt = Math.max(armDirt, 0.42);
        pushWalk(emergeDur, 0.9, 'gentle', FacialExpression.RELIEVED, false, { privacyOccFrom: 0.35, privacyOccTo: 0 });
      } else if (minuteNum === 4) {
        // Minute 4: Dry upland campsite & cooking area -> heroine returns calmly from secluded thicket away from camp
        const returnDur = dur * 0.40;
        const considerDur = dur * 0.34;
        const strollEdgeDur = dur * 0.10;
        const observeYardDur = Math.max(5.0, sceneEnd - cursor - (returnDur + considerDur + strollEdgeDur));
        pushWalk(
          returnDur,
          0.9,
          'gentle',
          FacialExpression.RELIEVED,
          false,
          { communityPreset: 'busy_camp', showNearbyStream: false },
          { anchorKind: 'campsite_hearth', anchorAtEnd: true, anchorNodeId: nodeId, anchorCommunityPreset: 'busy_camp' }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.OBSERVING,
            speedTarget: 0,
            pose: { stop: 1, chinHand: 0.45, lookHorizon: 0.55, faceViewer: 0.26 },
            transitionSec: 0.75,
            lookMode: 'horizon',
            expression: FacialExpression.THOUGHTFUL,
            video3Tag: { communityPreset: 'busy_camp', showNearbyStream: false, foley: 'camp_murmur' },
          },
          considerDur
        );
        pushWalk(strollEdgeDur, 0.42, 'around', FacialExpression.THOUGHTFUL, false, { communityPreset: 'busy_camp', showNearbyStream: false });
        pushSpan(
          {
            state: CharacterBehaviorState.OBSERVING,
            speedTarget: 0,
            pose: { stop: 1, lookHorizon: 0.4, faceViewer: 0.28 },
            transitionSec: 0.65,
            lookMode: 'around',
            expression: FacialExpression.DETERMINED,
            video3Tag: { communityPreset: 'busy_camp', showNearbyStream: false, foley: 'camp_murmur' },
          },
          observeYardDur
        );
      } else if (minuteNum === 5) {
        // Minute 5: Busy community (kids playing, food/tool work) vs heroine stepping behind thick screening foliage
        const watchCampDur = dur * 0.24;
        const walkBrushDur = dur * 0.30;
        const veilDur = dur * 0.30;
        const finishDur = Math.max(1.0, sceneEnd - cursor - (watchCampDur + walkBrushDur + veilDur));
        pushSpan(
          {
            state: CharacterBehaviorState.OBSERVING,
            speedTarget: 0,
            pose: { stop: 1, faceViewer: 0.24 },
            transitionSec: 0.65,
            lookMode: 'around',
            expression: FacialExpression.THOUGHTFUL,
            video3Tag: { communityPreset: 'busy_camp', foley: 'camp_murmur' },
          },
          watchCampDur
        );
        pushWalk(
          walkBrushDur,
          0.94,
          'scan',
          FacialExpression.CONCENTRATING,
          false,
          { communityPreset: 'busy_camp' },
          { anchorKind: 'privacy_thicket', anchorAtEnd: true, anchorNodeId: `${nodeId}_veil` }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.PRIVACY_OCCLUDED,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.66, lookDown: 0.22, faceViewer: 0.08 },
            transitionSec: 0.85,
            lookMode: 'none',
            expression: FacialExpression.RELIEVED,
            video3Tag: { privacyOccFrom: 0.35, privacyOccTo: 1.0, foley: 'foliage_rustle', communityPreset: 'busy_camp' },
          },
          veilDur
        );
        pushWalk(finishDur, 0.9, 'gentle', FacialExpression.DETERMINED, false, { privacyOccFrom: 0.25, privacyOccTo: 0 });
      } else if (minuteNum === 6) {
        // Minute 6: Examining broad leaves, grasses & moss closely + 'natural_materials' educational inset
        const walkInDur = dur * 0.16;
        const leafDur = dur * 0.28;
        const grassMossDur = dur * 0.38;
        const finishDur = Math.max(1.0, sceneEnd - cursor - (walkInDur + leafDur + grassMossDur));
        pushWalk(
          walkInDur,
          0.88,
          'around',
          FacialExpression.CURIOUS,
          false,
          undefined,
          { anchorKind: 'leaf_patch', anchorAtEnd: true, anchorNodeId: nodeId }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.EXAMINING_MATERIALS,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.72, bendPickup: 0.32, lookDown: 0.62, faceViewer: 0.24 },
            transitionSec: 0.75,
            lookMode: 'down',
            expression: FacialExpression.CURIOUS,
            video3Tag: { leafKind: 'broad_leaf', armIKMode: 'leaf_inspect', educationalCard: 'none', foley: 'foliage_rustle', armDirtFrom: armDirt, armDirtTo: 0.52 },
          },
          leafDur
        );
        armDirt = Math.max(armDirt, 0.52);
        pushSpan(
          {
            state: CharacterBehaviorState.EXAMINING_MATERIALS,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.58, chinHand: 0.32, lookDown: 0.52, faceViewer: 0.32 },
            transitionSec: 0.7,
            lookMode: 'gentle',
            expression: FacialExpression.THOUGHTFUL,
            video3Tag: { leafKind: 'soft_grass', armIKMode: 'leaf_inspect', educationalCard: 'natural_materials', armDirtFrom: armDirt, armDirtTo: armDirt },
          },
          grassMossDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.STANDING,
            speedTarget: 0,
            pose: { stop: 1, standUp: 0.5, faceViewer: 0.28 },
            transitionSec: 0.7,
            lookMode: 'gentle',
            expression: FacialExpression.CURIOUS,
            video3Tag: { leafKind: 'broad_leaf', educationalCard: 'natural_materials' },
          },
          finishDur
        );
      } else if (minuteNum === 7) {
        // Minute 7: Woodland walk observing vegetation -> avoiding irritant plants -> selecting safe leaves -> returning to camp
        const walkWoodDur = dur * 0.25;
        const testIrritantDur = dur * 0.28;
        const chooseSafeDur = dur * 0.24;
        const returnWalkDur = Math.max(1.0, sceneEnd - cursor - (walkWoodDur + testIrritantDur + chooseSafeDur));
        pushWalk(
          walkWoodDur,
          0.9,
          'around',
          FacialExpression.CURIOUS,
          false,
          undefined,
          { anchorKind: 'leaf_patch', anchorAtEnd: true, anchorNodeId: nodeId }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.OBSERVING,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.65, lookDown: 0.58, faceViewer: 0.26 },
            transitionSec: 0.7,
            lookMode: 'down',
            expression: FacialExpression.CONFUSED,
            video3Tag: {
              leafKind: 'none',
              showIrritantPlant: true,
              armIKMode: 'leaf_inspect',
              educationalCard: 'irritant_plants',
              foley: 'foliage_rustle',
            },
          },
          testIrritantDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.EXAMINING_MATERIALS,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.55, lookDown: 0.45, faceViewer: 0.3 },
            transitionSec: 0.65,
            lookMode: 'gentle',
            expression: FacialExpression.SATISFIED,
            video3Tag: {
              leafKind: 'broad_leaf',
              showIrritantPlant: true,
              armIKMode: 'leaf_inspect',
              educationalCard: 'irritant_plants',
              armDirtFrom: armDirt,
              armDirtTo: 0.58,
            },
          },
          chooseSafeDur
        );
        armDirt = Math.max(armDirt, 0.58);
        pushWalk(
          returnWalkDur,
          0.92,
          'gentle',
          FacialExpression.DETERMINED,
          false,
          { educationalCard: 'none' },
          { anchorKind: 'campsite_hearth', anchorAtEnd: true, anchorNodeId: `${nodeId}_camp`, anchorCommunityPreset: 'none' }
        );
      } else if (minuteNum === 8) {
        // Minute 8: Look toward distant river -> pick up empty gourd -> travel changing terrain -> wide river reveal
        const lookDistDur = dur * 0.14;
        const pickGourdDur = dur * 0.10;
        const leg1WalkDur = Math.min(24, dur * 0.36);
        const pauseLookDur = dur * 0.10;
        const leg2WalkDur = Math.max(1.5, sceneEnd - cursor - (lookDistDur + pickGourdDur + leg1WalkDur + pauseLookDur));
        pushSpan(
          {
            state: CharacterBehaviorState.OBSERVING,
            speedTarget: 0,
            pose: { stop: 1, lookHorizon: 0.92, faceViewer: 0.22 },
            transitionSec: 0.65,
            lookMode: 'horizon',
            expression: FacialExpression.CURIOUS,
            video3Tag: { waterCarried: true, waterGroundFrom: 1, waterGroundTo: 1, waterFillFrom: 0.04, waterFillTo: 0.04 },
          },
          lookDistDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.CROUCHING,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.58, bendPickup: 0.6, lookDown: 0.6, faceViewer: 0.2 },
            transitionSec: 0.65,
            lookMode: 'down',
            expression: FacialExpression.DETERMINED,
            video3Tag: { waterCarried: true, waterGroundFrom: 1, waterGroundTo: 0, waterFillFrom: 0.04, waterFillTo: 0.04, armIKMode: 'water_pickup' },
          },
          pickGourdDur
        );
        carriedWaterFill = 0.04;
        pushWalk(leg1WalkDur, 0.95, 'around', FacialExpression.DETERMINED, true);
        pushSpan(
          {
            state: CharacterBehaviorState.OBSERVING,
            speedTarget: 0,
            pose: { stop: 1, lookHorizon: 0.72, faceViewer: 0.2 },
            transitionSec: 0.65,
            lookMode: 'horizon',
            expression: FacialExpression.CURIOUS,
            video3Tag: { waterCarried: true, waterFillFrom: 0.04, waterFillTo: 0.04 },
          },
          pauseLookDur
        );
        pushWalk(leg2WalkDur, 0.94, 'horizon', FacialExpression.DETERMINED, true);
      } else if (minuteNum === 9) {
        // Minute 9: Riverbank approach -> crouch -> single complete immersion to fill gourd -> walk away from river -> sip -> walk inland to stone -> sit & slowly bathe by pouring until empty -> stand & carry empty gourd
        const scale9 = dur / 38;
        const approachDur = Math.max(3.6, 5.2 * scale9);
        const crouchDur = Math.min(0.9, 0.9 * scale9);
        const dipDur = Math.min(3.4, 3.4 * scale9);
        const liftDur = Math.min(0.7, 0.7 * scale9);
        const walkAway1Dur = 4.9 * scale9;
        const drinkDur = Math.min(2.8, 2.8 * scale9);
        const walkWashStoneDur = 5.0 * scale9;
        const sitRockDur = 1.4 * scale9;
        const bathePourDur = 11.7 * scale9;
        const walkAway2Dur = Math.max(
          1.8,
          sceneEnd -
            cursor -
            (approachDur + crouchDur + dipDur + liftDur + walkAway1Dur + drinkDur + walkWashStoneDur + sitRockDur + bathePourDur)
        );
        pushWalk(
          approachDur,
          0.86,
          'down',
          FacialExpression.CONCENTRATING,
          true,
          undefined,
          { anchorKind: 'water_stream', anchorAtEnd: true, anchorNodeId: nodeId }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.CROUCHING,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.82, lookDown: 0.68, faceViewer: 0.16 },
            transitionSec: 0.65,
            lookMode: 'down',
            expression: FacialExpression.CONCENTRATING,
            video3Tag: { waterCarried: true, waterGroundFrom: 0, waterGroundTo: 0, waterFillFrom: carriedWaterFill, waterFillTo: carriedWaterFill },
          },
          crouchDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.FILLING_WATER,
            speedTarget: 0,
            pose: { stop: 1, kneel: 0.94, bendPickup: 0.96, crouch: 0.08, lookDown: 0.78, faceViewer: 0.14 },
            transitionSec: 0.75,
            lookMode: 'down',
            expression: FacialExpression.CONCENTRATING,
            video3Tag: { waterCarried: true, waterFillFrom: carriedWaterFill, waterFillTo: 0.96, waterDip: 1, armIKMode: 'water_dip', foley: 'water_dip' },
          },
          dipDur
        );
        carriedWaterFill = 0.96;
        pushSpan(
          {
            state: CharacterBehaviorState.STANDING,
            speedTarget: 0,
            pose: { stop: 1, standUp: 0.65, faceViewer: 0.24 },
            transitionSec: 0.6,
            lookMode: 'gentle',
            expression: FacialExpression.SATISFIED,
            video3Tag: { waterCarried: true, waterFillFrom: 0.96, waterFillTo: 0.96, armIKMode: 'water_pickup' },
          },
          liftDur
        );
        pushWalk(
          walkAway1Dur,
          1.02,
          'gentle',
          FacialExpression.DETERMINED,
          true
        );
        pushSpan(
          {
            state: CharacterBehaviorState.STANDING,
            speedTarget: 0,
            pose: { stop: 1, standUp: 0.35, faceViewer: 0.32 },
            transitionSec: 0.65,
            lookMode: 'gentle',
            headPitch: -0.12,
            expression: FacialExpression.RELIEVED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.96,
              waterFillTo: 0.80,
              waterDrink: 1,
              armIKMode: 'water_drink',
            },
          },
          drinkDur
        );
        carriedWaterFill = 0.80;
        pushWalk(
          walkWashStoneDur,
          1.02,
          'around',
          FacialExpression.SATISFIED,
          true,
          undefined,
          { anchorKind: 'rock', anchorAtEnd: true, anchorNodeId: `${nodeId}_wash9` }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SITTING,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, lookDown: 0.30, faceViewer: 0.32 },
            transitionSec: 0.68,
            lookMode: 'gentle',
            expression: FacialExpression.SATISFIED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.80,
              waterFillTo: 0.80,
            },
          },
          sitRockDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.WASHING_BODY,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, lookDown: 0.34, faceViewer: 0.34 },
            transitionSec: 0.65,
            lookMode: 'gentle',
            expression: FacialExpression.RELIEVED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.80,
              waterFillTo: 0.0,
              waterPour: 0.78,
              splash: 0.68,
              armIKMode: 'water_pour_wash',
              foley: 'water_splash',
              armDirtFrom: armDirt,
              armDirtTo: 0.14,
            },
          },
          bathePourDur
        );
        carriedWaterFill = 0.0;
        armDirt = 0.14;
        pushWalk(
          walkAway2Dur,
          0.88,
          'gentle',
          FacialExpression.DETERMINED,
          true,
          { waterCarried: true, waterFillFrom: 0.0, waterFillTo: 0.0 }
        );
      } else if (minuteNum === 10) {
        // Minute 10: Scout clear river cove -> fill gourd ONCE completely -> walk inland away from stream -> sit on stone -> slow unhurried bath pouring until empty -> walk onward (NO second river dip)
        const scale10 = dur / 22;
        const walkToCoveDur = 1.9 * scale10;
        const dipRiverDur = 2.2 * scale10;
        const walkDryWashDur = 5.6 * scale10;
        const sitRockDur = 0.85 * scale10;
        const pourBathDur = 4.35 * scale10;
        const rubWipeDur = 2.4 * scale10;
        const pourRinseDur = 3.3 * scale10;
        const walkAwayDur = Math.max(
          1.4,
          sceneEnd -
            cursor -
            (walkToCoveDur +
              dipRiverDur +
              walkDryWashDur +
              sitRockDur +
              pourBathDur +
              rubWipeDur +
              pourRinseDur)
        );

        pushWalk(
          walkToCoveDur,
          0.9,
          'down',
          FacialExpression.CURIOUS,
          true,
          { waterCarried: true, waterFillFrom: 0.0, waterFillTo: 0.0 },
          {
            anchorKind: 'wash_rock',
            anchorAtEnd: true,
            anchorNodeId: `${nodeId}_clear`,
            anchorSpotQuality: 'clear_cove',
          }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.FILLING_WATER,
            speedTarget: 0,
            pose: { stop: 1, kneel: 0.94, bendPickup: 0.96, crouch: 0.08, lookDown: 0.78, faceViewer: 0.14 },
            transitionSec: 0.6,
            lookMode: 'down',
            expression: FacialExpression.CONCENTRATING,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.0,
              waterFillTo: 0.96,
              waterDip: 1,
              armIKMode: 'water_dip',
              foley: 'water_dip',
              armDirtFrom: armDirt,
              armDirtTo: armDirt,
            },
          },
          dipRiverDur
        );
        carriedWaterFill = 0.96;
        pushWalk(
          walkDryWashDur,
          1.28,
          'around',
          FacialExpression.SATISFIED,
          true,
          undefined,
          {
            anchorKind: 'rock',
            anchorAtEnd: true,
            anchorNodeId: `${nodeId}_drywash1`,
          }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SITTING,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, lookDown: 0.30, faceViewer: 0.32 },
            transitionSec: 0.62,
            lookMode: 'gentle',
            expression: FacialExpression.SATISFIED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.96,
              waterFillTo: 0.96,
            },
          },
          sitRockDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.WASHING_BODY,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, lookDown: 0.32, faceViewer: 0.34 },
            transitionSec: 0.62,
            lookMode: 'gentle',
            expression: FacialExpression.RELIEVED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.96,
              waterFillTo: 0.44,
              waterPour: 0.76,
              splash: 0.66,
              armIKMode: 'water_pour_wash',
              foley: 'water_splash',
              armDirtFrom: armDirt,
              armDirtTo: 0.24,
            },
          },
          pourBathDur
        );
        carriedWaterFill = 0.44;
        armDirt = 0.24;
        pushSpan(
          {
            state: CharacterBehaviorState.WASHING_BODY,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, lookDown: 0.30, faceViewer: 0.36 },
            transitionSec: 0.55,
            lookMode: 'gentle',
            expression: FacialExpression.SATISFIED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 1,
              waterFillFrom: 0.44,
              waterFillTo: 0.44,
              splash: 0.62,
              armIKMode: 'water_bathe_body',
              foley: 'water_splash',
              armDirtFrom: 0.24,
              armDirtTo: 0.06,
            },
          },
          rubWipeDur
        );
        armDirt = 0.06;
        pushSpan(
          {
            state: CharacterBehaviorState.RINSING_WATER,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, lookDown: 0.32, faceViewer: 0.32 },
            transitionSec: 0.55,
            lookMode: 'gentle',
            expression: FacialExpression.RELIEVED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 1,
              waterGroundTo: 0,
              waterFillFrom: 0.44,
              waterFillTo: 0.0,
              waterPour: 0.74,
              splash: 0.64,
              armIKMode: 'water_pour_wash',
              foley: 'water_splash',
              armDirtFrom: 0.06,
              armDirtTo: 0.0,
            },
          },
          pourRinseDur
        );
        carriedWaterFill = 0.0;
        armDirt = 0.0;
        pushWalk(
          walkAwayDur,
          0.9,
          'gentle',
          FacialExpression.SATISFIED,
          true,
          { waterCarried: true, waterFillFrom: 0.0, waterFillTo: 0.0 }
        );
      } else if (minuteNum === 11) {
        // Minute 11: Carrying empty gourd -> gather saponin plants -> fill ONCE at stream -> walk away onto dry rock -> sit on rock -> slow pour bath + saponin lather + final pour rinse until empty -> walk onward (NO second river dip)
        const scale11 = dur / 38;
        const walkPlantDur = 3.6 * scale11;
        const examinePlantDur = 2.8 * scale11;
        const walkStreamFillDur = 3.2 * scale11;
        const dipFillDur = 3.0 * scale11;
        const walkDryStoneDur = 6.2 * scale11;
        const sitRockDur = 1.4 * scale11;
        const pourWetDur = 4.8 * scale11;
        const saponinDur = 4.6 * scale11;
        const pourFinalRinseDur = 5.6 * scale11;
        const walkUplandCarryDur = Math.max(
          2.0,
          sceneEnd -
            cursor -
            (walkPlantDur +
              examinePlantDur +
              walkStreamFillDur +
              dipFillDur +
              walkDryStoneDur +
              sitRockDur +
              pourWetDur +
              saponinDur +
              pourFinalRinseDur)
        );
        pushWalk(
          walkPlantDur,
          0.9,
          'around',
          FacialExpression.CURIOUS,
          true,
          { waterCarried: true, waterFillFrom: 0.0, waterFillTo: 0.0, armDirtFrom: 0.35, armDirtTo: 0.78 },
          { anchorKind: 'leaf_patch', anchorAtEnd: true, anchorNodeId: `${nodeId}_sap` }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.EXAMINING_MATERIALS,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.68, lookDown: 0.56, faceViewer: 0.28 },
            transitionSec: 0.65,
            lookMode: 'down',
            expression: FacialExpression.CURIOUS,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.0,
              waterFillTo: 0.0,
              leafKind: 'broad_leaf',
              armIKMode: 'leaf_inspect',
              armDirtFrom: 0.78,
              armDirtTo: 0.88,
            },
          },
          examinePlantDur
        );
        pushWalk(
          walkStreamFillDur,
          0.9,
          'down',
          FacialExpression.CONCENTRATING,
          true,
          { waterCarried: true, waterFillFrom: 0.0, waterFillTo: 0.0, armDirtFrom: 0.88, armDirtTo: 0.88 },
          {
            anchorKind: 'wash_rock',
            anchorAtEnd: true,
            anchorNodeId: `${nodeId}_sapfill`,
            anchorSpotQuality: 'clear_cove',
          }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.FILLING_WATER,
            speedTarget: 0,
            pose: { stop: 1, kneel: 0.94, bendPickup: 0.96, crouch: 0.08, lookDown: 0.78, faceViewer: 0.14 },
            transitionSec: 0.65,
            lookMode: 'down',
            expression: FacialExpression.CONCENTRATING,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.0,
              waterFillTo: 0.96,
              waterDip: 1,
              armIKMode: 'water_dip',
              foley: 'water_dip',
              armDirtFrom: 0.88,
              armDirtTo: 0.88,
            },
          },
          dipFillDur
        );
        carriedWaterFill = 0.96;
        pushWalk(
          walkDryStoneDur,
          1.18,
          'around',
          FacialExpression.DETERMINED,
          true,
          { armDirtFrom: 0.88, armDirtTo: 0.88 },
          {
            anchorKind: 'rock',
            anchorAtEnd: true,
            anchorNodeId: `${nodeId}_drywash`,
          }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SITTING,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, lookDown: 0.30, faceViewer: 0.30 },
            transitionSec: 0.65,
            lookMode: 'gentle',
            expression: FacialExpression.SATISFIED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.96,
              waterFillTo: 0.96,
              armDirtFrom: 0.88,
              armDirtTo: 0.88,
            },
          },
          sitRockDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.RINSING_WATER,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, lookDown: 0.32, faceViewer: 0.32 },
            transitionSec: 0.6,
            lookMode: 'gentle',
            expression: FacialExpression.RELIEVED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.96,
              waterFillTo: 0.48,
              waterPour: 0.74,
              splash: 0.66,
              armIKMode: 'water_pour_wash',
              foley: 'water_splash',
              armDirtFrom: 0.88,
              armDirtTo: 0.52,
              educationalCard: 'none',
            },
          },
          pourWetDur
        );
        carriedWaterFill = 0.48;
        armDirt = 0.52;
        pushSpan(
          {
            state: CharacterBehaviorState.WASHING_BODY,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, lookDown: 0.30, faceViewer: 0.34 },
            transitionSec: 0.55,
            lookMode: 'gentle',
            expression: FacialExpression.SATISFIED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 1,
              waterFillFrom: 0.48,
              waterFillTo: 0.48,
              splash: 0.64,
              saponinLather: 0.94,
              armIKMode: 'water_bathe_body',
              foley: 'water_splash',
              armDirtFrom: 0.52,
              armDirtTo: 0.08,
              educationalCard: 'none',
            },
          },
          saponinDur
        );
        armDirt = 0.08;
        pushSpan(
          {
            state: CharacterBehaviorState.RINSING_WATER,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, lookDown: 0.32, faceViewer: 0.32 },
            transitionSec: 0.55,
            lookMode: 'gentle',
            expression: FacialExpression.RELIEVED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 1,
              waterGroundTo: 0,
              waterFillFrom: 0.48,
              waterFillTo: 0.0,
              waterPour: 0.76,
              splash: 0.68,
              saponinLather: 0.2,
              armIKMode: 'water_pour_wash',
              foley: 'water_splash',
              armDirtFrom: 0.08,
              armDirtTo: 0.0,
              educationalCard: 'none',
            },
          },
          pourFinalRinseDur
        );
        carriedWaterFill = 0.0;
        armDirt = 0.0;
        pushWalk(
          walkUplandCarryDur,
          0.9,
          'horizon',
          FacialExpression.DETERMINED,
          true,
          { waterCarried: true, waterFillFrom: 0.0, waterFillTo: 0.0 }
        );
      } else if (minuteNum === 12) {
        // Minute 12: Dusty woodland walk carrying empty gourd -> sweat wipe -> river cove single immersion -> walk inland away from river -> sit on stone & slow-pour bath until empty -> walk uphill carrying empty gourd
        const scale12 = dur / 25;
        const walkDustDur = 4.0 * scale12;
        const wipeSweatDur = 1.6 * scale12;
        const walkBankDur = 2.6 * scale12;
        const dipRiver12Dur = 2.2 * scale12;
        const walkToBathRockDur = 5.6 * scale12;
        const sitRock12Dur = 0.9 * scale12;
        const batheWash12Dur = 6.6 * scale12;
        const returnUphillDur = Math.max(
          1.5,
          sceneEnd -
            cursor -
            (walkDustDur + wipeSweatDur + walkBankDur + dipRiver12Dur + walkToBathRockDur + sitRock12Dur + batheWash12Dur)
        );
        pushWalk(walkDustDur, 0.9, 'around', FacialExpression.TIRED, true, {
          waterCarried: true,
          waterFillFrom: 0.0,
          waterFillTo: 0.0,
          clothesDebrisFrom: 0.68,
          clothesDebrisTo: 0.88,
          armDirtFrom: 0.35,
          armDirtTo: 0.64,
        });
        pushSpan(
          {
            state: CharacterBehaviorState.WIPING_SWEAT,
            speedTarget: 0,
            pose: { stop: 1, fatigue: 0.54, wipeSweat: 0.92, faceViewer: 0.26 },
            transitionSec: 0.6,
            lookMode: 'gentle',
            expression: FacialExpression.TIRED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.0,
              waterFillTo: 0.0,
              clothesDebrisFrom: 0.88,
              clothesDebrisTo: 0.88,
              armDirtFrom: 0.64,
              armDirtTo: 0.64,
            },
          },
          wipeSweatDur
        );
        pushWalk(
          walkBankDur,
          0.86,
          'down',
          FacialExpression.DETERMINED,
          true,
          {
            waterCarried: true,
            waterFillFrom: 0.0,
            waterFillTo: 0.0,
            clothesDebrisFrom: 0.88,
            clothesDebrisTo: 0.88,
            armDirtFrom: 0.64,
            armDirtTo: 0.64,
          },
          { anchorKind: 'wash_rock', anchorAtEnd: true, anchorNodeId: nodeId, anchorSpotQuality: 'clear_cove' }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.FILLING_WATER,
            speedTarget: 0,
            pose: { stop: 1, kneel: 0.94, bendPickup: 0.96, crouch: 0.08, lookDown: 0.78, faceViewer: 0.14 },
            transitionSec: 0.55,
            lookMode: 'down',
            expression: FacialExpression.CONCENTRATING,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.0,
              waterFillTo: 0.96,
              waterDip: 1,
              armIKMode: 'water_dip',
              foley: 'water_dip',
              armDirtFrom: 0.64,
              armDirtTo: 0.64,
              clothesDebrisFrom: 0.88,
              clothesDebrisTo: 0.88,
            },
          },
          dipRiver12Dur
        );
        carriedWaterFill = 0.96;
        pushWalk(
          walkToBathRockDur,
          1.28,
          'around',
          FacialExpression.SATISFIED,
          true,
          {
            waterCarried: true,
            waterFillFrom: 0.96,
            waterFillTo: 0.96,
            clothesDebrisFrom: 0.88,
            clothesDebrisTo: 0.88,
            armDirtFrom: 0.64,
            armDirtTo: 0.64,
          },
          { anchorKind: 'rock', anchorAtEnd: true, anchorNodeId: `${nodeId}_bathrock12` }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SITTING,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, lookDown: 0.30, faceViewer: 0.32 },
            transitionSec: 0.6,
            lookMode: 'gentle',
            expression: FacialExpression.SATISFIED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.96,
              waterFillTo: 0.96,
              clothesDebrisFrom: 0.88,
              clothesDebrisTo: 0.86,
              armDirtFrom: 0.64,
              armDirtTo: 0.62,
            },
          },
          sitRock12Dur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.WASHING_BODY,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, lookDown: 0.32, faceViewer: 0.34 },
            transitionSec: 0.6,
            lookMode: 'gentle',
            expression: FacialExpression.SATISFIED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.96,
              waterFillTo: 0.0,
              waterPour: 0.76,
              splash: 0.68,
              armIKMode: 'water_pour_wash',
              foley: 'water_splash',
              armDirtFrom: 0.62,
              armDirtTo: 0.04,
              clothesDebrisFrom: 0.86,
              clothesDebrisTo: 0.14,
            },
          },
          batheWash12Dur
        );
        carriedWaterFill = 0.0;
        armDirt = 0.04;
        pushWalk(returnUphillDur, 0.92, 'gentle', FacialExpression.RELIEVED, true, {
          waterCarried: true,
          waterFillFrom: 0.0,
          waterFillTo: 0.0,
          clothesDebrisFrom: 0.14,
          clothesDebrisTo: 0.14,
          armDirtFrom: armDirt,
          armDirtTo: armDirt,
        });
      } else if (minuteNum === 13) {
        // Minute 13: Walks cleanly into upland evening camp carrying empty gourd -> sits on real camp log -> sets empty gourd down beside log so it remains visible -> fingers separate hair & remove twigs
        const walkHomeToCampDur = Math.min(9.5, dur * 0.18);
        const sitDur = dur * 0.10;
        const setGourdDur = Math.min(1.8, dur * 0.06);
        const fingerGroomDur = dur * 0.48;
        const finishDur = Math.max(4.0, sceneEnd - cursor - (walkHomeToCampDur + sitDur + setGourdDur + fingerGroomDur));
        pushWalk(
          walkHomeToCampDur,
          1.12,
          'gentle',
          FacialExpression.RELIEVED,
          true,
          { waterCarried: true, waterFillFrom: 0.0, waterFillTo: 0.0, communityPreset: 'evening_gathering', clothesDebrisFrom: 0.3, clothesDebrisTo: 0.28 },
          { anchorKind: 'campsite_hearth', anchorAtEnd: true, anchorNodeId: nodeId, anchorCommunityPreset: 'evening_gathering' }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SITTING,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, faceViewer: 0.36 },
            transitionSec: 0.85,
            lookMode: 'gentle',
            expression: FacialExpression.THOUGHTFUL,
            video3Tag: { waterCarried: true, waterFillFrom: 0.0, waterFillTo: 0.0, communityPreset: 'evening_gathering', clothesDebrisFrom: 0.28, clothesDebrisTo: 0.26 },
          },
          sitDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SITTING,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, bendPickup: 0.42, lookDown: 0.56, faceViewer: 0.24 },
            transitionSec: 0.65,
            lookMode: 'down',
            expression: FacialExpression.THOUGHTFUL,
            video3Tag: { waterCarried: true, waterGroundFrom: 0, waterGroundTo: 1, waterFillFrom: 0.0, waterFillTo: 0.0, armIKMode: 'water_pickup', communityPreset: 'evening_gathering', clothesDebrisFrom: 0.26, clothesDebrisTo: 0.26 },
          },
          setGourdDur
        );
        carriedWaterFill = 0.0;
        hasWaterToDeliver = false;
        deliveredSkinWater = false;
        const fingerDetangleDur = fingerGroomDur * 0.45;
        const combBrushDur = fingerGroomDur * 0.55;
        pushSpan(
          {
            state: CharacterBehaviorState.GROOMING_HAIR,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, faceViewer: 0.44 },
            transitionSec: 0.65,
            lookMode: 'gentle',
            expression: FacialExpression.CONCENTRATING,
            video3Tag: {
              communityPreset: 'evening_gathering',
              waterCarried: false,
              hairGroom: true,
              combActive: false,
              armIKMode: 'hair_comb',
              foley: 'groom_brush',
              clothesDebrisFrom: 0.26,
              clothesDebrisTo: 0.08,
            },
          },
          fingerDetangleDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.GROOMING_HAIR,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, faceViewer: 0.46 },
            transitionSec: 0.55,
            lookMode: 'gentle',
            expression: FacialExpression.SATISFIED,
            video3Tag: {
              communityPreset: 'evening_gathering',
              waterCarried: false,
              hairGroom: true,
              combActive: scene.prop === PropType.GROOMING_COMB,
              armIKMode: 'hair_comb',
              foley: 'groom_brush',
              clothesDebrisFrom: 0.08,
              clothesDebrisTo: 0.0,
            },
          },
          combBrushDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.GROOMING_HAIR,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, faceViewer: 0.46 },
            transitionSec: 0.6,
            lookMode: 'gentle',
            expression: FacialExpression.SATISFIED,
            video3Tag: {
              communityPreset: 'evening_gathering',
              waterCarried: false,
              hairGroom: false,
              combActive: false,
            },
          },
          finishDur
        );
      } else if (minuteNum === 14) {
        // Minute 14: Adjusts shell necklace & bone pin at persistent evening camp
        const adjustDur = dur * 0.34;
        const socialCardDur = dur * 0.42;
        const chatDur = Math.max(1.0, sceneEnd - cursor - (adjustDur + socialCardDur));
        pushSpan(
          {
            state: CharacterBehaviorState.GROOMING_HAIR,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, faceViewer: 0.44 },
            transitionSec: 0.7,
            lookMode: 'gentle',
            expression: FacialExpression.HAPPY,
            video3Tag: { communityPreset: 'evening_gathering', armIKMode: 'adornment_adjust', educationalCard: 'none', foley: 'camp_murmur' },
          },
          adjustDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SOCIAL_CAMP,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, sitCampfire: 0.35, faceViewer: 0.38 },
            transitionSec: 0.75,
            lookMode: 'around',
            expression: FacialExpression.SATISFIED,
            video3Tag: { communityPreset: 'evening_gathering', armIKMode: 'adornment_adjust', educationalCard: 'adornment_beads', foley: 'camp_murmur' },
          },
          socialCardDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SOCIAL_CAMP,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, faceViewer: 0.34 },
            transitionSec: 0.65,
            lookMode: 'around',
            expression: FacialExpression.HAPPY,
            video3Tag: { communityPreset: 'evening_gathering', educationalCard: 'none', foley: 'camp_murmur' },
          },
          chatDur
        );
      } else if (minuteNum === 15) {
        // Minute 15: Eats nuts/berries/roots -> food caught in teeth -> fibrous chew twig at same evening camp
        const eatDur = dur * 0.22;
        const cheekDur = dur * 0.18;
        const twigDur = dur * 0.32;
        const evidenceDur = Math.max(1.0, sceneEnd - cursor - (eatDur + cheekDur + twigDur));
        pushSpan(
          {
            state: CharacterBehaviorState.OBSERVING,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, faceViewer: 0.5 },
            transitionSec: 0.6,
            lookMode: 'gentle',
            expression: FacialExpression.HAPPY,
            video3Tag: { communityPreset: 'evening_gathering', heldFoodKind: 'bush_berry', armIKMode: 'eat_food', twigActive: false, educationalCard: 'none' },
          },
          eatDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.OBSERVING,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, faceViewer: 0.58 },
            transitionSec: 0.5,
            lookMode: 'gentle',
            expression: FacialExpression.SURPRISED,
            video3Tag: { communityPreset: 'evening_gathering', heldFoodKind: null, cheekReact: 1, armIKMode: 'tooth_cheek_react', twigActive: false, educationalCard: 'none' },
          },
          cheekDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.CLEANING_TEETH,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, faceViewer: 0.56 },
            transitionSec: 0.5,
            lookMode: 'gentle',
            expression: FacialExpression.CONCENTRATING,
            video3Tag: { communityPreset: 'evening_gathering', twigActive: true, cheekReact: 0, armIKMode: 'tooth_twig', foley: 'twig_tap', educationalCard: 'none' },
          },
          twigDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.CLEANING_TEETH,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, faceViewer: 0.55 },
            transitionSec: 0.55,
            lookMode: 'gentle',
            expression: FacialExpression.SATISFIED,
            video3Tag: { communityPreset: 'evening_gathering', twigActive: true, armIKMode: 'tooth_twig', educationalCard: 'dental_evidence' },
          },
          evidenceDur
        );
      } else if (minuteNum === 16) {
        // Minute 16: Flies & mosquitoes buzzing -> brushes insect away -> hair inspection while same kids watch
        const swatDur = dur * 0.28;
        const shareGroomDur = dur * 0.50;
        const wrapDur = Math.max(1.0, sceneEnd - cursor - (swatDur + shareGroomDur));
        pushSpan(
          {
            state: CharacterBehaviorState.OBSERVING,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, faceViewer: 0.34 },
            transitionSec: 0.65,
            lookMode: 'around',
            expression: FacialExpression.DISGUSTED,
            video3Tag: { communityPreset: 'evening_gathering', insectLevel: 0.94, armIKMode: 'swat_insect', foley: 'camp_murmur' },
          },
          swatDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SOCIAL_CAMP,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, faceViewer: 0.36 },
            transitionSec: 0.75,
            lookMode: 'gentle',
            expression: FacialExpression.SATISFIED,
            video3Tag: { communityPreset: 'evening_gathering', insectLevel: 0.45, hairGroom: true, foley: 'camp_murmur' },
          },
          shareGroomDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SOCIAL_CAMP,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, faceViewer: 0.34 },
            transitionSec: 0.65,
            lookMode: 'around',
            expression: FacialExpression.HAPPY,
            video3Tag: { communityPreset: 'evening_gathering', insectLevel: 0.2, hairGroom: false, foley: 'camp_murmur' },
          },
          wrapDur
        );
      } else if (minuteNum === 17) {
        // Minute 17: Quiet empathetic sequence on menstrual care -> discomfort & calm rest at same evening camp
        const empathyDur = dur * 0.38;
        const insetDur = dur * 0.42;
        const restWrapDur = Math.max(1.0, sceneEnd - cursor - (empathyDur + insetDur));
        pushSpan(
          {
            state: CharacterBehaviorState.RESTING,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, sitCampfire: 0.3, faceViewer: 0.36 },
            transitionSec: 0.85,
            lookMode: 'gentle',
            expression: FacialExpression.TIRED,
            video3Tag: {
              communityPreset: 'evening_gathering',
              armIKMode: 'belly_comfort',
              educationalCard: 'none',
              foley: 'camp_murmur',
            },
          },
          empathyDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.RESTING,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, sitCampfire: 0.35, faceViewer: 0.36 },
            transitionSec: 0.7,
            lookMode: 'gentle',
            expression: FacialExpression.THOUGHTFUL,
            video3Tag: {
              communityPreset: 'evening_gathering',
              armIKMode: 'belly_comfort',
              educationalCard: 'menstrual_absorbents',
              foley: 'camp_murmur',
            },
          },
          insetDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.RESTING,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, sitCampfire: 0.35, faceViewer: 0.32 },
            transitionSec: 0.65,
            lookMode: 'around',
            expression: FacialExpression.RELIEVED,
            video3Tag: { communityPreset: 'evening_gathering', educationalCard: 'none', foley: 'camp_murmur' },
          },
          restWrapDur
        );
      } else if (minuteNum === 18) {
        // Minute 18: Walks calmly past camp to expectant mother corner -> walks across camp to newborn care corner -> settlement overlook
        const walkToPregDur = dur * 0.15;
        const pregDur = dur * 0.18;
        const walkToNewbornDur = dur * 0.15;
        const newbornDur = dur * 0.18;
        const walkLookDur = dur * 0.15;
        const settlementDur = Math.max(5.0, sceneEnd - cursor - (walkToPregDur + pregDur + walkToNewbornDur + newbornDur + walkLookDur));
        pushWalk(
          walkToPregDur,
          1.02,
          'gentle',
          FacialExpression.THOUGHTFUL,
          false,
          { communityPreset: 'birth_newborn_care', birthCarePhase: 'pregnant', foley: 'camp_murmur', educationalCard: 'none' },
          { anchorKind: 'campsite_hearth', anchorAtEnd: true, anchorNodeId: `${nodeId}_preg`, anchorCommunityPreset: 'birth_newborn_care', anchorBirthCarePhase: 'pregnant' }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SOCIAL_CAMP,
            speedTarget: 0,
            pose: { stop: 1, faceViewer: 0.3 },
            transitionSec: 0.8,
            lookMode: 'gentle',
            expression: FacialExpression.THOUGHTFUL,
            video3Tag: { communityPreset: 'birth_newborn_care', birthCarePhase: 'pregnant', foley: 'camp_murmur', educationalCard: 'none' },
          },
          pregDur
        );
        pushWalk(
          walkToNewbornDur,
          1.02,
          'gentle',
          FacialExpression.HAPPY,
          false,
          { communityPreset: 'birth_newborn_care', birthCarePhase: 'newborn', foley: 'camp_murmur', educationalCard: 'none' },
          { anchorKind: 'campsite_hearth', anchorAtEnd: true, anchorNodeId: `${nodeId}_newborn`, anchorCommunityPreset: 'birth_newborn_care', anchorBirthCarePhase: 'newborn' }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SOCIAL_CAMP,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, sitCampfire: 0.4, faceViewer: 0.32 },
            transitionSec: 0.75,
            lookMode: 'gentle',
            expression: FacialExpression.HAPPY,
            video3Tag: { communityPreset: 'birth_newborn_care', birthCarePhase: 'newborn', foley: 'camp_murmur', educationalCard: 'none' },
          },
          newbornDur
        );
        pushWalk(walkLookDur, 0.9, 'around', FacialExpression.THOUGHTFUL, false, { educationalCard: 'none' });
        pushSpan(
          {
            state: CharacterBehaviorState.OBSERVING,
            speedTarget: 0,
            pose: { stop: 1, lookHorizon: 0.9, faceViewer: 0.2 },
            transitionSec: 0.75,
            lookMode: 'horizon',
            expression: FacialExpression.THOUGHTFUL,
            video3Tag: { birthCarePhase: 'settlement', educationalCard: 'settlement_sanitation' },
          },
          settlementDur
        );
      } else {
        // Part 19: ("Our heroine finishes washing and walks back to camp") — collect river water ONCE in gourd -> walk inland to stone -> sit & slow-pour bath until water runs completely out -> carry empty gourd back to camp hearth -> set vessel beside hearth -> join evening gathering
        const scale19 = dur / 94;
        const walkRiverDur = Math.min(6.0, 5.5 * scale19);
        const dipRiverDur = Math.min(5.0, 4.8 * scale19);
        const stepToRockDur = Math.min(6.4, 6.2 * scale19);
        const sitRock19Dur = Math.min(1.6, 1.5 * scale19);
        const bathePourDur = Math.min(8.6, 8.2 * scale19);
        const batheRubDur = Math.min(5.2, 4.9 * scale19);
        const batheRinseDur = Math.min(6.8, 6.4 * scale19);
        const walkHomeDur = Math.min(20.0, 20.0 * scale19);
        const setVesselDur = Math.min(4.8, 4.6 * scale19);
        const standEmptyDur = 0.85;
        const finalePullDur = Math.min(14.0, dur * 0.15);
        const campGatherDur = Math.max(
          2.0,
          sceneEnd -
            cursor -
            (walkRiverDur +
              dipRiverDur +
              stepToRockDur +
              sitRock19Dur +
              bathePourDur +
              batheRubDur +
              batheRinseDur +
              walkHomeDur +
              setVesselDur +
              standEmptyDur +
              finalePullDur)
        );
        pushWalk(
          walkRiverDur,
          0.88,
          'down',
          FacialExpression.CONCENTRATING,
          true,
          {
            waterCarried: true,
            waterFillFrom: 0.0,
            waterFillTo: 0.0,
          },
          { anchorKind: 'wash_rock', anchorAtEnd: true, anchorNodeId: `${nodeId}_riv`, anchorSpotQuality: 'clear_cove' }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.FILLING_WATER,
            speedTarget: 0,
            pose: { stop: 1, kneel: 0.94, bendPickup: 0.96, crouch: 0.08, lookDown: 0.78, faceViewer: 0.14 },
            transitionSec: 0.65,
            lookMode: 'down',
            expression: FacialExpression.CONCENTRATING,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.0,
              waterFillTo: 0.96,
              waterDip: 1,
              armIKMode: 'water_dip',
              foley: 'water_dip',
            },
          },
          dipRiverDur
        );
        carriedWaterFill = 0.96;
        pushWalk(
          stepToRockDur,
          1.18,
          'around',
          FacialExpression.SATISFIED,
          true,
          {
            waterCarried: true,
            waterFillFrom: 0.96,
            waterFillTo: 0.96,
          },
          { anchorKind: 'rock', anchorAtEnd: true, anchorNodeId: `${nodeId}_bathrock` }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SITTING,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, lookDown: 0.30, faceViewer: 0.32 },
            transitionSec: 0.65,
            lookMode: 'gentle',
            expression: FacialExpression.SATISFIED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.96,
              waterFillTo: 0.96,
            },
          },
          sitRock19Dur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.WASHING_BODY,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, lookDown: 0.32, faceViewer: 0.34 },
            transitionSec: 0.65,
            lookMode: 'gentle',
            expression: FacialExpression.RELIEVED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.96,
              waterFillTo: 0.44,
              waterPour: 0.76,
              splash: 0.68,
              armIKMode: 'water_pour_wash',
              foley: 'water_splash',
              armDirtFrom: 0.22,
              armDirtTo: 0.08,
            },
          },
          bathePourDur
        );
        carriedWaterFill = 0.44;
        pushSpan(
          {
            state: CharacterBehaviorState.WASHING_BODY,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, lookDown: 0.30, faceViewer: 0.34 },
            transitionSec: 0.55,
            lookMode: 'gentle',
            expression: FacialExpression.SATISFIED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 1,
              waterFillFrom: 0.44,
              waterFillTo: 0.44,
              splash: 0.62,
              armIKMode: 'water_bathe_body',
              foley: 'water_splash',
              armDirtFrom: 0.08,
              armDirtTo: 0.02,
            },
          },
          batheRubDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.RINSING_WATER,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, lookDown: 0.32, faceViewer: 0.34 },
            transitionSec: 0.55,
            lookMode: 'gentle',
            expression: FacialExpression.RELIEVED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 1,
              waterGroundTo: 0,
              waterFillFrom: 0.44,
              waterFillTo: 0.0,
              waterPour: 0.74,
              splash: 0.66,
              armIKMode: 'water_pour_wash',
              foley: 'water_splash',
              armDirtFrom: 0.02,
              armDirtTo: 0.0,
            },
          },
          batheRinseDur
        );
        carriedWaterFill = 0.0;
        hasWaterToDeliver = false;
        deliveredSkinWater = false;
        pushWalk(
          walkHomeDur,
          0.9,
          'around',
          FacialExpression.HAPPY,
          true,
          { waterCarried: true, waterFillFrom: 0.0, waterFillTo: 0.0, communityPreset: 'evening_gathering' },
          { anchorKind: 'campsite_hearth', anchorAtEnd: true, anchorNodeId: nodeId, anchorCommunityPreset: 'evening_gathering' }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.CROUCHING,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.62, bendPickup: 0.56, lookDown: 0.52, faceViewer: 0.24 },
            transitionSec: 0.7,
            lookMode: 'down',
            expression: FacialExpression.RELIEVED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 1,
              waterFillFrom: 0.0,
              waterFillTo: 0.0,
              armIKMode: 'water_pickup',
              communityPreset: 'evening_gathering',
            },
          },
          setVesselDur
        );
        pushWalk(
          standEmptyDur,
          0.72,
          'around',
          FacialExpression.HAPPY,
          false,
          { waterCarried: false, waterGroundFrom: 0, waterGroundTo: 0, communityPreset: 'evening_gathering' }
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SOCIAL_CAMP,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, sitCampfire: 0.55, faceViewer: 0.3 },
            transitionSec: 0.85,
            lookMode: 'around',
            expression: FacialExpression.HAPPY,
            video3Tag: { waterCarried: false, communityPreset: 'evening_gathering', foley: 'camp_murmur', endLogoFade: false },
          },
          campGatherDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SOCIAL_CAMP,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, sitCampfire: 0.65, faceViewer: 0.34 },
            transitionSec: 0.95,
            lookMode: 'horizon',
            expression: FacialExpression.SATISFIED,
            video3Tag: { waterCarried: false, communityPreset: 'evening_gathering', foley: 'camp_murmur', endLogoFade: true },
          },
          finalePullDur
        );
      }
      cursor = sceneEnd;
      continue;
    }

    if (mode === ActionMode.SLEEP_WAKE_SHELTER) {
      const role =
        scene.video3Meta?.shotRole ??
        (scene.id.includes('sunrise') || scene.id.includes('cave_open') || scene.id.includes('cave_sleep')
          ? 'cave_open_sleep'
          : scene.id.includes('wake') || scene.id.includes('outside_cave')
            ? 'cave_wake_exit'
            : 'standard');

      if (role === 'cave_open_sleep') {
        const nextIsCaveExit = scenes[sIdx + 1]?.video3Meta?.shotRole === 'cave_wake_exit';
        const sleepDur = Math.min(1.6, Math.max(0.65, dur * 0.14));
        const wakeUpDur = Math.min(1.65, Math.max(0.75, dur * 0.16));
        const sitCalmDur = Math.min(1.4, Math.max(0.75, dur * 0.14));
        const standDur = Math.min(0.85, Math.max(0.55, dur * 0.08));
        const remAfterStand = Math.max(0, sceneEnd - cursor - sleepDur - wakeUpDur - sitCalmDur - standDur);

        pushSpan(
          {
            state: CharacterBehaviorState.SLEEPING,
            speedTarget: 0,
            pose: { stop: 1, shelter: 0.36, faceViewer: 0.2 },
            transitionSec: 0.05,
            lookMode: 'none',
            expression: FacialExpression.TIRED,
            anchorKind: 'campsite_hearth',
            anchorAtStart: true,
            anchorNodeId: nodeId,
            video3Tag: {
              sleepFrom: 1,
              sleepTo: 1,
              wakeEyesFrom: 0,
              wakeEyesTo: 0.18,
              caveInteriorFrom: 1.0,
              caveInteriorTo: 1.0,
            },
          },
          sleepDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.WAKING_STRETCH,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, faceViewer: 0.28 },
            transitionSec: 0.95,
            lookMode: 'gentle',
            expression: FacialExpression.TIRED,
            video3Tag: {
              sleepFrom: 1.0,
              sleepTo: 0.0,
              wakeEyesFrom: 0.18,
              wakeEyesTo: 1,
              caveInteriorFrom: 1.0,
              caveInteriorTo: 1.0,
              yawnPeak: 0.58,
              armIKMode: 'bedding_brace',
              foley: 'yawn',
            },
          },
          wakeUpDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SITTING,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, faceViewer: 0.34 },
            transitionSec: 0.6,
            lookMode: 'horizon',
            expression: FacialExpression.CURIOUS,
            video3Tag: {
              sleepFrom: 0,
              sleepTo: 0,
              wakeEyesFrom: 1,
              wakeEyesTo: 1,
              caveInteriorFrom: 1.0,
              caveInteriorTo: 1.0,
            },
          },
          sitCalmDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.STANDING,
            speedTarget: 0,
            pose: { stop: 1, standUp: 0.55, faceViewer: 0.24 },
            transitionSec: 0.75,
            lookMode: 'horizon',
            expression: FacialExpression.CURIOUS,
            video3Tag: {
              sleepFrom: 0,
              sleepTo: 0,
              wakeEyesFrom: 1,
              wakeEyesTo: 1,
              caveInteriorFrom: 1.0,
              caveInteriorTo: 1.0,
            },
          },
          nextIsCaveExit && remAfterStand <= 0.2 ? Math.max(0.4, sceneEnd - cursor) : standDur
        );
        if (remAfterStand > 0.2) {
          const walkOutDur = Math.min(4.2, Math.max(1.4, remAfterStand * 0.45));
          const morningRem = Math.max(0, sceneEnd - cursor - walkOutDur);
          pushSpan(
            {
              state: CharacterBehaviorState.WALKING,
              speedTarget: 0.80,
              pose: { stop: 0 },
              transitionSec: 0.9,
              lookMode: 'around',
              expression: FacialExpression.CURIOUS,
              video3Tag: {
                caveInteriorFrom: 1.0,
                caveInteriorTo: 0.0,
                wakeEyesFrom: 1,
                wakeEyesTo: 1,
              },
            },
            walkOutDur
          );
          if (morningRem > 0.2) {
            pushWalk(morningRem, 0.88, 'around', FacialExpression.CURIOUS, false);
          }
        }
      } else if (role === 'cave_wake_exit') {
        const prevWasCaveSleep = scenes[sIdx - 1]?.video3Meta?.shotRole === 'cave_open_sleep';
        const prevAlreadyExited = prevWasCaveSleep && scenes[sIdx - 1].durationSec > 6.5;
        const finishStandDur = prevAlreadyExited ? 0 : Math.min(0.85, dur * 0.08);
        const walkOutCaveDur = Math.min(4.2, Math.max(2.2, dur * 0.28));
        const outsideWalkDur = Math.max(0.5, sceneEnd - cursor - finishStandDur - walkOutCaveDur);

        if (finishStandDur > 0.05) {
          pushSpan(
            {
              state: CharacterBehaviorState.STANDING,
              speedTarget: 0,
              pose: { stop: 1, standUp: 0.2, faceViewer: 0.2 },
              transitionSec: 0.65,
              lookMode: 'horizon',
              expression: FacialExpression.CURIOUS,
              ...(prevWasCaveSleep
                ? {}
                : { anchorKind: 'campsite_hearth' as const, anchorAtStart: true, anchorNodeId: `${nodeId}_cave_exit` }),
              video3Tag: {
                sleepFrom: 0,
                sleepTo: 0,
                wakeEyesFrom: 1,
                wakeEyesTo: 1,
                caveInteriorFrom: 1.0,
                caveInteriorTo: 1.0,
                armDirtFrom: 0.08,
                armDirtTo: 0.1,
              },
            },
            finishStandDur
          );
        }
        pushSpan(
          {
            state: CharacterBehaviorState.WALKING,
            speedTarget: 0.80,
            pose: { stop: 0, faceViewer: 0.12 },
            transitionSec: 0.85,
            lookMode: 'around',
            expression: FacialExpression.CURIOUS,
            ...(prevWasCaveSleep || finishStandDur > 0.05
              ? {}
              : { anchorKind: 'campsite_hearth' as const, anchorAtStart: true, anchorNodeId: `${nodeId}_cave_exit` }),
            video3Tag: {
              caveInteriorFrom: prevAlreadyExited ? 0.0 : 1.0,
              caveInteriorTo: 0.0,
              armDirtFrom: 0.1,
              armDirtTo: 0.14,
            },
          },
          walkOutCaveDur
        );
        armDirt = 0.14;
        pushSpan(
          {
            state: CharacterBehaviorState.WALKING,
            speedTarget: 0.92,
            pose: { stop: 0 },
            transitionSec: 0.75,
            lookMode: 'around',
            expression: FacialExpression.CURIOUS,
            video3Tag: {
              caveInteriorFrom: 0,
              caveInteriorTo: 0,
              armDirtFrom: armDirt,
              armDirtTo: armDirt,
            },
          },
          outsideWalkDur
        );
      } else {
        const sleepDur = Math.min(1.6, Math.max(0.65, dur * 0.14));
        const wakeUpDur = Math.min(1.65, Math.max(0.75, dur * 0.16));
        const sitCalmDur = Math.min(1.4, Math.max(0.75, dur * 0.14));
        const standDur = Math.min(0.85, Math.max(0.55, dur * 0.08));
        const walkExitCaveDur = Math.min(4.2, Math.max(2.2, dur * 0.18));
        const walkOutDur = Math.max(
          0.5,
          sceneEnd - cursor - (sleepDur + wakeUpDur + sitCalmDur + standDur + walkExitCaveDur)
        );

        pushSpan(
          {
            state: CharacterBehaviorState.SLEEPING,
            speedTarget: 0,
            pose: { stop: 1, shelter: 0.35, faceViewer: 0.22 },
            transitionSec: 0.35,
            lookMode: 'none',
            expression: FacialExpression.TIRED,
            anchorKind: 'campsite_hearth',
            anchorAtStart: true,
            anchorNodeId: nodeId,
            video3Tag: { sleepFrom: 1, sleepTo: 1, wakeEyesFrom: 0, wakeEyesTo: 0.3, caveInteriorFrom: 1, caveInteriorTo: 1 },
          },
          sleepDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.WAKING_STRETCH,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, faceViewer: 0.3 },
            transitionSec: 0.9,
            lookMode: 'gentle',
            expression: FacialExpression.TIRED,
            video3Tag: { sleepFrom: 1.0, sleepTo: 0, wakeEyesFrom: 0.3, wakeEyesTo: 1, caveInteriorFrom: 1, caveInteriorTo: 1, yawnPeak: 0.65, armIKMode: 'bedding_brace', foley: 'yawn' },
          },
          wakeUpDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SITTING,
            speedTarget: 0,
            pose: { stop: 1, sitRock: 1, faceViewer: 0.34 },
            transitionSec: 0.55,
            lookMode: 'gentle',
            expression: FacialExpression.CURIOUS,
            video3Tag: { sleepFrom: 0, sleepTo: 0, wakeEyesFrom: 1, wakeEyesTo: 1, caveInteriorFrom: 1, caveInteriorTo: 1 },
          },
          sitCalmDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.STANDING,
            speedTarget: 0,
            pose: { stop: 1, standUp: 0.68, faceViewer: 0.26 },
            transitionSec: 0.75,
            lookMode: 'horizon',
            expression: FacialExpression.DETERMINED,
            video3Tag: { caveInteriorFrom: 1, caveInteriorTo: 1, armDirtFrom: 0.15, armDirtTo: 0.18 },
          },
          standDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.WALKING,
            speedTarget: 0.80,
            pose: { stop: 0 },
            transitionSec: 0.85,
            lookMode: 'around',
            expression: FacialExpression.CURIOUS,
            video3Tag: { caveInteriorFrom: 1.0, caveInteriorTo: 0.0, armDirtFrom: 0.18, armDirtTo: 0.2 },
          },
          walkExitCaveDur
        );
        armDirt = 0.2;
        pushSpan(
          {
            state: CharacterBehaviorState.WALKING,
            speedTarget: 0.94,
            pose: { stop: 0 },
            transitionSec: 0.75,
            lookMode: 'around',
            expression: FacialExpression.CURIOUS,
            video3Tag: { caveInteriorFrom: 0, caveInteriorTo: 0, armDirtFrom: armDirt, armDirtTo: armDirt },
          },
          walkOutDur
        );
      }
    } else if (mode === ActionMode.SEEK_PRIVACY) {
      const zone = scene.video3Meta?.zone ?? 'secluded_thicket';
      if (zone === 'woodland_trail') {
        const walkSeekDur = dur * 0.44;
        const checkDur = dur * 0.28;
        const resumeWalkDur = Math.max(0.5, sceneEnd - cursor - (walkSeekDur + checkDur));
        pushWalk(walkSeekDur, 1.05, 'scan', FacialExpression.CONCENTRATING, false);
        pushSpan(
          {
            state: CharacterBehaviorState.SEEKING_PRIVACY,
            speedTarget: 0,
            pose: { stop: 1, faceViewer: 0.34 },
            transitionSec: 0.6,
            lookMode: 'scan',
            expression: FacialExpression.EMBARRASSED,
          },
          checkDur
        );
        pushWalk(resumeWalkDur, 1.02, 'scan', FacialExpression.DETERMINED, false);
      } else {
        const approachDur = dur * 0.26;
        const secludedDur = dur * 0.46;
        const reliefWalkDur = Math.max(0.5, sceneEnd - cursor - (approachDur + secludedDur));
        pushWalk(approachDur, 0.98, 'scan', FacialExpression.EMBARRASSED, false);
        pushSpan(
          {
            state: CharacterBehaviorState.PRIVACY_OCCLUDED,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.74, lookDown: 0.3, faceViewer: 0.08 },
            transitionSec: 0.85,
            lookMode: 'none',
            expression: FacialExpression.CONCENTRATING,
            anchorKind: 'privacy_thicket',
            anchorAtStart: true,
            anchorNodeId: nodeId,
            video3Tag: {
              privacyOccFrom: 0.4,
              privacyOccTo: 1.0,
              foley: 'foliage_rustle',
              armDirtFrom: armDirt,
              armDirtTo: Math.max(armDirt, 0.45),
            },
          },
          secludedDur
        );
        armDirt = Math.max(armDirt, 0.45);
        pushWalk(reliefWalkDur, 0.9, 'gentle', FacialExpression.RELIEVED, false);
      }
    } else if (mode === ActionMode.EXAMINE_NATURAL_MATERIALS) {
      const approachDur = dur * 0.22;
      const inspectLeafDur = dur * 0.34;
      const inspectGrassDur = dur * 0.26;
      const walkOnDur = Math.max(0.5, sceneEnd - cursor - (approachDur + inspectLeafDur + inspectGrassDur));

      pushWalk(approachDur, 0.88, 'around', FacialExpression.CURIOUS, false);
      pushSpan(
        {
          state: CharacterBehaviorState.EXAMINING_MATERIALS,
          speedTarget: 0,
          pose: { stop: 1, crouch: 0.72, bendPickup: 0.35, lookDown: 0.65, faceViewer: 0.22 },
          transitionSec: 0.75,
          lookMode: 'down',
          headPitch: 0.16,
          expression: FacialExpression.CURIOUS,
          anchorKind: 'leaf_patch',
          anchorAtEnd: true,
          anchorNodeId: nodeId,
          video3Tag: { leafKind: 'broad_leaf', armIKMode: 'leaf_inspect', educationalCard: 'none', foley: 'foliage_rustle', armDirtFrom: armDirt, armDirtTo: 0.55 },
        },
        inspectLeafDur
      );
      armDirt = 0.55;
      pushSpan(
        {
          state: CharacterBehaviorState.THINKING,
          speedTarget: 0,
          pose: { stop: 1, crouch: 0.45, chinHand: 0.4, faceViewer: 0.36 },
          transitionSec: 0.7,
          lookMode: 'gentle',
          expression: FacialExpression.THOUGHTFUL,
          video3Tag: { leafKind: 'soft_grass', armIKMode: 'leaf_inspect', educationalCard: 'none', armDirtFrom: armDirt, armDirtTo: armDirt },
        },
        inspectGrassDur
      );
      pushWalk(walkOnDur, 0.94, 'gentle', FacialExpression.DETERMINED, false);
    } else if (mode === ActionMode.COLLECT_WATER) {
      const isStreamApproach = scene.id.includes('approach') || (typeof scene.video3Meta?.waterFillTarget === 'number' && scene.video3Meta.waterFillTarget < 0.4);
      if (isStreamApproach) {
        const pickUpDur = dur * 0.16;
        const inspectEmptyDur = dur * 0.16;
        const walkStreamDur = Math.max(0.5, sceneEnd - cursor - (pickUpDur + inspectEmptyDur));
        pushSpan(
          {
            state: CharacterBehaviorState.CROUCHING,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.55, bendPickup: 0.65, lookDown: 0.65, faceViewer: 0.2 },
            transitionSec: 0.6,
            lookMode: 'down',
            expression: FacialExpression.CURIOUS,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 1,
              waterGroundTo: 0,
              armIKMode: 'water_pickup',
              waterFillFrom: 0.12,
              waterFillTo: 0.12,
              armDirtFrom: armDirt,
              armDirtTo: 0.6,
            },
          },
          pickUpDur
        );
        armDirt = 0.6;
        pushSpan(
          {
            state: CharacterBehaviorState.OBSERVING,
            speedTarget: 0,
            pose: { stop: 1, lookDown: 0.38, faceViewer: 0.34 },
            transitionSec: 0.55,
            lookMode: 'down',
            expression: FacialExpression.CONFUSED,
            video3Tag: { waterCarried: true, waterGroundFrom: 0, waterGroundTo: 0, waterFillFrom: 0.12, waterFillTo: 0.12, armDirtFrom: armDirt, armDirtTo: 0.65 },
          },
          inspectEmptyDur
        );
        armDirt = 0.65;
        pushWalk(walkStreamDur, 0.94, 'horizon', FacialExpression.DETERMINED, true);
      } else {
        const isSkinContainer = scene.prop === PropType.SKIN_WATER_CONTAINER;
        const heldProp = isSkinContainer ? ('skin_water_container' as const) : undefined;
        const carriesGourd = !isSkinContainer;
        // Fill empty container cleanly at stream -> stand & carry away from river -> drink inland -> continue walking toward camp
        const approachEdgeDur = Math.max(3.5, dur * 0.22);
        const dipDur = Math.min(5.0, Math.max(3.2, dur * 0.18));
        const liftStandDur = Math.min(1.2, dur * 0.06);
        const walkAwayDur = Math.max(4.5, dur * 0.24);
        const drinkDur = isSkinContainer ? 0 : Math.min(4.2, dur * 0.14);
        const carryHomeDur = Math.max(0.8, sceneEnd - cursor - (approachEdgeDur + dipDur + liftStandDur + walkAwayDur + drinkDur));

        pushWalk(approachEdgeDur, 0.86, 'down', FacialExpression.CONCENTRATING, carriesGourd, heldProp ? { heldPropKind: heldProp } : undefined, {
          anchorKind: 'water_stream',
          anchorAtEnd: true,
          anchorNodeId: nodeId,
        });
        pushSpan(
          {
            state: CharacterBehaviorState.FILLING_WATER,
            speedTarget: 0,
            pose: { stop: 1, kneel: 0.94, bendPickup: 0.96, crouch: 0.08, lookDown: 0.78, faceViewer: 0.14 },
            transitionSec: 0.85,
            lookMode: 'down',
            headPitch: 0.2,
            expression: FacialExpression.CONCENTRATING,
            video3Tag: {
              waterCarried: carriesGourd,
              heldPropKind: heldProp,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.06,
              waterFillTo: 0.96,
              waterDip: 1,
              armIKMode: 'water_dip',
              foley: 'water_dip',
              armDirtFrom: armDirt,
              armDirtTo: armDirt,
            },
          },
          dipDur
        );
        carriedWaterFill = 0.96;
        hasWaterToDeliver = true;
        deliveredSkinWater = isSkinContainer;
        pushSpan(
          {
            state: CharacterBehaviorState.STANDING,
            speedTarget: 0,
            pose: { stop: 1, standUp: 0.65, faceViewer: 0.24 },
            transitionSec: 0.72,
            lookMode: 'gentle',
            expression: FacialExpression.SATISFIED,
            video3Tag: {
              waterCarried: carriesGourd,
              heldPropKind: heldProp,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.96,
              waterFillTo: 0.96,
              armIKMode: 'water_pickup',
              armDirtFrom: armDirt,
              armDirtTo: armDirt,
            },
          },
          liftStandDur
        );
        pushWalk(walkAwayDur, 0.88, 'gentle', FacialExpression.DETERMINED, carriesGourd, heldProp ? { heldPropKind: heldProp } : undefined);
        if (drinkDur > 0.2) {
          pushSpan(
            {
              state: CharacterBehaviorState.STANDING,
              speedTarget: 0,
              pose: { stop: 1, standUp: 0.35, faceViewer: 0.32 },
              transitionSec: 0.65,
              lookMode: 'gentle',
              headPitch: -0.12,
              expression: FacialExpression.RELIEVED,
              video3Tag: {
                waterCarried: true,
                waterGroundFrom: 0,
                waterGroundTo: 0,
                waterFillFrom: 0.96,
                waterFillTo: 0.78,
                waterDrink: 1,
                armIKMode: 'water_drink',
                armDirtFrom: armDirt,
                armDirtTo: armDirt,
              },
            },
            drinkDur
          );
          carriedWaterFill = 0.78;
        }
        pushWalk(carryHomeDur, 0.9, 'horizon', FacialExpression.SATISFIED, carriesGourd, heldProp ? { heldPropKind: heldProp } : undefined);
      }
    } else if (mode === ActionMode.WASH_RIVERBANK) {
      const isScrubShot = scene.id.includes('scrub') || armDirt > 0.15;
      const needsInitialFill = carriedWaterFill < 0.45;
      const scoutDur = needsInitialFill ? Math.min(3.8, dur * 0.10) : 0;
      const rejectDur = needsInitialFill ? Math.min(2.6, dur * 0.07) : 0;
      const walkCoveDur = needsInitialFill ? Math.min(4.0, dur * 0.11) : 0;
      const dipDur = needsInitialFill ? Math.min(4.2, dur * 0.12) : 0;
      const moveDryBankDur = Math.max(6.2, dur * 0.22);
      const sitRockDur = Math.min(1.5, dur * 0.05);
      const pourBatheDur = Math.max(5.5, dur * 0.20);
      const scrubOrWipeDur = Math.min(4.0, dur * 0.11);
      const finalRinseDur = Math.max(3.4, dur * 0.09);
      if (needsInitialFill) {
        pushWalk(scoutDur, 0.86, 'down', FacialExpression.CURIOUS, true, undefined, {
          anchorKind: 'water_stream',
          anchorAtEnd: true,
          anchorNodeId: `${nodeId}_muddy`,
          anchorSpotQuality: 'muddy_shallows',
        });
        pushSpan(
          {
            state: CharacterBehaviorState.THINKING,
            speedTarget: 0,
            pose: { stop: 1, chinHand: 0.7, lookDown: 0.5, faceViewer: 0.24 },
            transitionSec: 0.6,
            lookMode: 'down',
            expression: FacialExpression.CONFUSED,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: Math.min(carriedWaterFill, 0.12),
              waterFillTo: Math.min(carriedWaterFill, 0.12),
            },
          },
          rejectDur
        );
        pushWalk(walkCoveDur, 0.9, 'around', FacialExpression.SATISFIED, true, undefined, {
          anchorKind: 'wash_rock',
          anchorAtEnd: true,
          anchorNodeId: nodeId,
          anchorSpotQuality: 'clear_cove',
        });
        pushSpan(
          {
            state: CharacterBehaviorState.FILLING_WATER,
            speedTarget: 0,
            pose: { stop: 1, kneel: 0.94, bendPickup: 0.96, crouch: 0.08, lookDown: 0.78, faceViewer: 0.14 },
            transitionSec: 0.75,
            lookMode: 'down',
            expression: FacialExpression.CONCENTRATING,
            video3Tag: {
              waterCarried: true,
              waterGroundFrom: 0,
              waterGroundTo: 0,
              waterFillFrom: 0.06,
              waterFillTo: 0.96,
              waterDip: 1,
              armIKMode: 'water_dip',
              foley: 'water_dip',
              armDirtFrom: armDirt,
              armDirtTo: armDirt,
            },
          },
          dipDur
        );
        carriedWaterFill = 0.96;
      }
      // Walk inland well away from stream to resting boulder, sit down, and pour slowly until container runs dry
      pushWalk(moveDryBankDur, 1.24, 'around', FacialExpression.RELIEVED, true, undefined, {
        anchorKind: 'rock',
        anchorAtEnd: true,
        anchorNodeId: `${nodeId}_drywash`,
      });
      pushSpan(
        {
          state: CharacterBehaviorState.SITTING,
          speedTarget: 0,
          pose: { stop: 1, sitRock: 1, lookDown: 0.30, faceViewer: 0.30 },
          transitionSec: 0.65,
          lookMode: 'gentle',
          expression: FacialExpression.SATISFIED,
          video3Tag: {
            waterCarried: true,
            waterGroundFrom: 0,
            waterGroundTo: 0,
            waterFillFrom: carriedWaterFill,
            waterFillTo: carriedWaterFill,
          },
        },
        sitRockDur
      );
      const midFill = Math.max(0.35, carriedWaterFill * 0.48);
      pushSpan(
        {
          state: CharacterBehaviorState.RINSING_WATER,
          speedTarget: 0,
          pose: { stop: 1, sitRock: 1, lookDown: 0.34, faceViewer: 0.32 },
          transitionSec: 0.65,
          lookMode: 'down',
          expression: FacialExpression.RELIEVED,
          video3Tag: {
            waterCarried: true,
            waterGroundFrom: 0,
            waterGroundTo: 0,
            waterFillFrom: carriedWaterFill,
            waterFillTo: midFill,
            waterPour: 0.75,
            splash: 0.65,
            armIKMode: 'water_pour_wash',
            foley: 'water_splash',
            armDirtFrom: armDirt,
            armDirtTo: isScrubShot ? Math.max(0.24, armDirt * 0.5) : 0.08,
          },
        },
        pourBatheDur
      );
      pushSpan(
        {
          state: CharacterBehaviorState.WASHING_BODY,
          speedTarget: 0,
          pose: { stop: 1, sitRock: 1, lookDown: 0.32, faceViewer: 0.32 },
          transitionSec: 0.55,
          lookMode: 'down',
          expression: FacialExpression.CONCENTRATING,
          video3Tag: {
            waterCarried: true,
            waterGroundFrom: 0,
            waterGroundTo: 1,
            waterFillFrom: midFill,
            waterFillTo: midFill,
            splash: 0.58,
            armIKMode: 'water_bathe_body',
            foley: 'water_splash',
            armDirtFrom: isScrubShot ? Math.max(0.24, armDirt * 0.5) : 0.08,
            armDirtTo: isScrubShot ? 0.06 : 0.01,
          },
        },
        scrubOrWipeDur
      );
      const rinseActualDur = Math.min(finalRinseDur, Math.max(1.0, (sceneEnd - cursor) * 0.65));
      pushSpan(
        {
          state: CharacterBehaviorState.RINSING_WATER,
          speedTarget: 0,
          pose: { stop: 1, sitRock: 1, lookDown: 0.32, faceViewer: 0.32 },
          transitionSec: 0.55,
          lookMode: 'gentle',
          expression: FacialExpression.RELIEVED,
          video3Tag: {
            waterCarried: true,
            waterGroundFrom: 1,
            waterGroundTo: 0,
            waterFillFrom: midFill,
            waterFillTo: 0.0,
            waterPour: 0.74,
            splash: 0.62,
            armIKMode: 'water_pour_wash',
            foley: 'water_splash',
            armDirtFrom: isScrubShot ? 0.06 : 0.01,
            armDirtTo: 0.0,
          },
        },
        rinseActualDur
      );
      carriedWaterFill = 0.0;
      armDirt = 0.0;
      hasWaterToDeliver = true;
      deliveredSkinWater = false;
      const walkAfterBathDur = Math.max(0.5, sceneEnd - cursor);
      pushWalk(walkAfterBathDur, 0.9, 'gentle', FacialExpression.SATISFIED, true, {
        waterCarried: true,
        waterFillFrom: 0.0,
        waterFillTo: 0.0,
      });
    } else if (mode === ActionMode.GROOM_HAIR) {
      const hasCombProp = scene.prop === PropType.GROOMING_COMB;
      const sitLogDur = dur * 0.22;
      const groomDur = dur * 0.54;
      const finishDur = Math.max(0.5, sceneEnd - cursor - (sitLogDur + groomDur));

      pushSpan(
        {
          state: CharacterBehaviorState.SITTING,
          speedTarget: 0,
          pose: { stop: 1, sitLog: 1, faceViewer: 0.36 },
          transitionSec: 0.8,
          lookMode: 'gentle',
          expression: FacialExpression.THOUGHTFUL,
          anchorKind: 'campsite_hearth',
          anchorAtEnd: true,
          anchorNodeId: nodeId,
        },
        sitLogDur
      );
      if (hasCombProp) {
        const fingerDetangleDur = groomDur * 0.36;
        const combStrokeDur = groomDur - fingerDetangleDur;
        pushSpan(
          {
            state: CharacterBehaviorState.GROOMING_HAIR,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, faceViewer: 0.44 },
            transitionSec: 0.6,
            lookMode: 'gentle',
            expression: FacialExpression.CONCENTRATING,
            video3Tag: {
              hairGroom: true,
              combActive: false,
              armIKMode: 'hair_comb',
              foley: 'groom_brush',
            },
          },
          fingerDetangleDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.GROOMING_HAIR,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, faceViewer: 0.44 },
            transitionSec: 0.5,
            lookMode: 'gentle',
            expression: FacialExpression.SATISFIED,
            video3Tag: {
              hairGroom: true,
              combActive: true,
              armIKMode: 'hair_comb',
              foley: 'groom_brush',
            },
          },
          combStrokeDur
        );
      } else {
        pushSpan(
          {
            state: CharacterBehaviorState.GROOMING_HAIR,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, faceViewer: 0.44 },
            transitionSec: 0.6,
            lookMode: 'gentle',
            expression: FacialExpression.CONCENTRATING,
            video3Tag: {
              hairGroom: true,
              combActive: false,
              armIKMode: 'hair_comb',
              foley: 'groom_brush',
            },
          },
          groomDur
        );
      }
      pushSpan(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, sitLog: 1, standUp: 0, faceViewer: 0.42 },
          transitionSec: 0.65,
          lookMode: 'gentle',
          expression: FacialExpression.SATISFIED,
          video3Tag: { hairGroom: false, combActive: false },
        },
        finishDur
      );
    } else if (mode === ActionMode.CARE_TEETH) {
      const reactDur = dur * 0.20;
      const inspectTwigDur = dur * 0.22;
      const cleanDur = dur * 0.40;
      const finishDur = Math.max(0.5, sceneEnd - cursor - (reactDur + inspectTwigDur + cleanDur));

      pushSpan(
        {
          state: CharacterBehaviorState.OBSERVING,
          speedTarget: 0,
          pose: { stop: 1, faceViewer: 0.58 },
          transitionSec: 0.55,
          lookMode: 'gentle',
          expression: FacialExpression.SURPRISED,
          anchorKind: 'campsite_hearth',
          anchorAtEnd: true,
          anchorNodeId: nodeId,
          video3Tag: {
            cheekReact: 1,
            armIKMode: 'tooth_cheek_react',
            twigActive: false,
            educationalCard: 'none',
          },
        },
        reactDur
      );
      pushSpan(
        {
          state: CharacterBehaviorState.THINKING,
          speedTarget: 0,
          pose: { stop: 1, faceViewer: 0.5 },
          transitionSec: 0.55,
          lookMode: 'down',
          expression: FacialExpression.CURIOUS,
          video3Tag: { twigActive: scene.prop === PropType.TOOTH_TWIG, cheekReact: 0, educationalCard: 'none' },
        },
        inspectTwigDur
      );
      pushSpan(
        {
          state: CharacterBehaviorState.CLEANING_TEETH,
          speedTarget: 0,
          pose: { stop: 1, faceViewer: 0.55 },
          transitionSec: 0.5,
          lookMode: 'gentle',
          expression: FacialExpression.CONCENTRATING,
          video3Tag: {
            twigActive: scene.prop === PropType.TOOTH_TWIG,
            armIKMode: scene.prop === PropType.TOOTH_TWIG ? 'tooth_twig' : 'tooth_cheek_react',
            educationalCard: 'none',
            foley: 'twig_tap',
          },
        },
        cleanDur
      );
      pushSpan(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, faceViewer: 0.6 },
          transitionSec: 0.55,
          lookMode: 'gentle',
          expression: FacialExpression.SATISFIED,
          video3Tag: { twigActive: false, educationalCard: 'none' },
        },
        finishDur
      );
    } else if (
      mode === ActionMode.COMMUNITY_CAMPSITE ||
      mode === ActionMode.PREPARE_FOOD_FIRE
    ) {
      const zone = scene.video3Meta?.zone ?? 'campsite';
      const isLastScene = sIdx === scenes.length - 1;
      const isPrep = mode === ActionMode.PREPARE_FOOD_FIRE;
      const isSkinCarry =
        scene.prop === PropType.SKIN_WATER_CONTAINER ||
        (hasWaterToDeliver && deliveredSkinWater);
      const carriesWater =
        scene.prop === PropType.WATER_CONTAINER ||
        scene.prop === PropType.SKIN_WATER_CONTAINER ||
        hasWaterToDeliver;
      const campHeldProp = isSkinCarry ? ('skin_water_container' as const) : undefined;
      const carriesGourd = carriesWater && !isSkinCarry;

      if (zone === 'woodland_trail' && !isPrep) {
        pushWalk(
          dur,
          0.89,
          'around',
          scene.expression,
          carriesGourd,
          campHeldProp ? { heldPropKind: campHeldProp } : undefined
        );
      } else if (carriesWater) {
        const arriveWalkDur = Math.min(dur * 0.24, Math.max(1.8, dur * 0.22));
        const setVesselDur = Math.min(1.25, Math.max(0.95, dur * 0.12));
        const breathDur = Math.min(1.1, Math.max(0.8, dur * 0.1));
        const remAfterBreath = Math.max(
          0.8,
          sceneEnd - cursor - (arriveWalkDur + setVesselDur + breathDur)
        );
        const socialDur = isPrep ? remAfterBreath : remAfterBreath * 0.55;
        const pullBackDur = isPrep ? 0 : Math.max(0.4, remAfterBreath - socialDur);

        pushWalk(
          arriveWalkDur,
          0.85,
          'around',
          FacialExpression.HAPPY,
          carriesGourd,
          campHeldProp ? { heldPropKind: campHeldProp } : undefined
        );
        pushSpan(
          {
            state: CharacterBehaviorState.CROUCHING,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.64, bendPickup: 0.56, lookDown: 0.54, faceViewer: 0.25 },
            transitionSec: 0.65,
            lookMode: 'down',
            expression: FacialExpression.HAPPY,
            anchorKind: 'campsite_hearth',
            anchorAtStart: true,
            anchorNodeId: nodeId,
            video3Tag: {
              waterCarried: carriesGourd,
              heldPropKind: campHeldProp,
              waterGroundFrom: 0,
              waterGroundTo: 1,
              waterFillFrom: carriedWaterFill,
              waterFillTo: carriedWaterFill,
              armIKMode: 'water_pickup',
            },
          },
          setVesselDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.STANDING,
            speedTarget: 0,
            pose: { stop: 1, standUp: 0.45, fatigue: 0.22, faceViewer: 0.34 },
            transitionSec: 0.68,
            lookMode: 'around',
            expression: FacialExpression.RELIEVED,
            video3Tag: {
              waterCarried: false,
              heldPropKind: 'none',
              armIKMode: 'stretch',
            },
          },
          breathDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.SOCIAL_CAMP,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, sitCampfire: 0.48, faceViewer: 0.28 },
            transitionSec: 0.85,
            lookMode: 'around',
            expression: FacialExpression.HAPPY,
            video3Tag: {
              waterCarried: false,
              heldPropKind: 'none',
              armIKMode: isPrep ? 'prepare_food' : undefined,
              foley: 'camp_murmur',
            },
          },
          socialDur
        );
        if (pullBackDur > 0.1) {
          pushSpan(
            {
              state: CharacterBehaviorState.SOCIAL_CAMP,
              speedTarget: 0,
              pose: { stop: 1, sitLog: 1, sitCampfire: 0.65, faceViewer: 0.34 },
              transitionSec: 1.0,
              lookMode: 'horizon',
              expression: FacialExpression.SATISFIED,
              video3Tag: {
                waterCarried: false,
                heldPropKind: 'none',
                endLogoFade: isLastScene,
                foley: 'camp_murmur',
              },
            },
            pullBackDur
          );
        }
        hasWaterToDeliver = false;
        deliveredSkinWater = false;
      } else {
        const strollDur = dur * 0.28;
        const hearthSocialDur = Math.max(0.5, sceneEnd - cursor - strollDur);
        pushWalk(strollDur, 0.82, 'around', scene.expression, false);
        pushSpan(
          {
            state: CharacterBehaviorState.SOCIAL_CAMP,
            speedTarget: 0,
            pose: { stop: 1, sitLog: 1, sitCampfire: 0.52, faceViewer: 0.32 },
            transitionSec: 0.85,
            lookMode: 'around',
            expression: scene.expression,
            anchorKind: 'campsite_hearth',
            anchorAtStart: true,
            anchorNodeId: nodeId,
            video3Tag: {
              waterCarried: false,
              heldPropKind: 'none',
              armIKMode: isPrep ? 'prepare_food' : undefined,
              endLogoFade: isLastScene,
              foley: 'camp_murmur',
            },
          },
          hearthSocialDur
        );
      }
    } else if (
      mode === ActionMode.REST_TREE ||
      mode === ActionMode.SIT_ROCK
    ) {
      const isSkinCarry =
        scene.prop === PropType.SKIN_WATER_CONTAINER ||
        (hasWaterToDeliver && deliveredSkinWater);
      const carriesWater =
        scene.prop === PropType.WATER_CONTAINER ||
        scene.prop === PropType.SKIN_WATER_CONTAINER ||
        hasWaterToDeliver;
      const restHeldProp = isSkinCarry ? ('skin_water_container' as const) : undefined;
      const carriesGourd = carriesWater && !isSkinCarry;

      if (carriesWater) {
        const walkSitDur = Math.min(dur * 0.25, Math.max(1.4, dur * 0.22));
        const setVesselDur = Math.min(1.2, Math.max(0.9, dur * 0.14));
        const breathDur = Math.min(1.0, Math.max(0.75, dur * 0.1));
        const sitDur = Math.max(0.6, sceneEnd - cursor - (walkSitDur + setVesselDur + breathDur));
        pushWalk(
          walkSitDur,
          0.82,
          'gentle',
          scene.expression,
          carriesGourd,
          restHeldProp ? { heldPropKind: restHeldProp } : undefined
        );
        pushSpan(
          {
            state: CharacterBehaviorState.CROUCHING,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.64, bendPickup: 0.56, lookDown: 0.54, faceViewer: 0.22 },
            transitionSec: 0.62,
            lookMode: 'down',
            expression: scene.expression,
            anchorKind: mode === ActionMode.SIT_ROCK ? 'rock' : 'campsite_hearth',
            anchorAtStart: true,
            anchorNodeId: nodeId,
            video3Tag: {
              waterCarried: carriesGourd,
              heldPropKind: restHeldProp,
              waterGroundFrom: 0,
              waterGroundTo: 1,
              waterFillFrom: carriedWaterFill,
              waterFillTo: carriedWaterFill,
              armIKMode: 'water_pickup',
            },
          },
          setVesselDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.STANDING,
            speedTarget: 0,
            pose: { stop: 1, standUp: 0.45, fatigue: 0.22, faceViewer: 0.3 },
            transitionSec: 0.65,
            lookMode: 'gentle',
            expression: FacialExpression.RELIEVED,
            video3Tag: { waterCarried: false, heldPropKind: 'none', armIKMode: 'stretch' },
          },
          breathDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.RESTING,
            speedTarget: 0,
            pose: {
              stop: 1,
              sitRock: mode === ActionMode.SIT_ROCK ? 1 : 0,
              sitLog: mode === ActionMode.REST_TREE ? 1 : 0,
              sitCampfire: 0.4,
              faceViewer: 0.36,
            },
            transitionSec: 0.85,
            lookMode: 'gentle',
            expression: scene.expression,
            video3Tag: { waterCarried: false, heldPropKind: 'none', foley: 'camp_murmur' },
          },
          sitDur
        );
        hasWaterToDeliver = false;
        deliveredSkinWater = false;
      } else {
        const walkSitDur = dur * 0.2;
        const sitDur = Math.max(0.5, sceneEnd - cursor - walkSitDur);
        pushWalk(walkSitDur, 0.8, 'gentle', scene.expression, false);
        pushSpan(
          {
            state: CharacterBehaviorState.RESTING,
            speedTarget: 0,
            pose: {
              stop: 1,
              sitRock: mode === ActionMode.SIT_ROCK ? 1 : 0,
              sitLog: mode === ActionMode.REST_TREE ? 1 : 0,
              sitCampfire: 0.4,
              faceViewer: 0.36,
            },
            transitionSec: 0.85,
            lookMode: 'gentle',
            expression: scene.expression,
            anchorKind: mode === ActionMode.SIT_ROCK ? 'rock' : 'campsite_hearth',
            anchorAtStart: true,
            anchorNodeId: nodeId,
            video3Tag: { waterCarried: false, heldPropKind: 'none', foley: 'camp_murmur' },
          },
          sitDur
        );
      }
    } else if (
      mode === ActionMode.STOP_OBSERVE ||
      mode === ActionMode.LOOK_HORIZON ||
      mode === ActionMode.LOOK_THOUGHTFUL
    ) {
      const walkStopDur = dur * 0.36;
      const observeDur = dur * 0.42;
      const resumeDur = Math.max(0.5, sceneEnd - cursor - (walkStopDur + observeDur));
      pushWalk(walkStopDur, 0.88, 'around', scene.expression, false);
      pushSpan(
        {
          state:
            mode === ActionMode.LOOK_THOUGHTFUL
              ? CharacterBehaviorState.THINKING
              : CharacterBehaviorState.OBSERVING,
          speedTarget: 0,
          pose: {
            stop: 1,
            lookHorizon: mode === ActionMode.LOOK_HORIZON ? 0.82 : 0.36,
            chinHand: mode === ActionMode.LOOK_THOUGHTFUL ? 0.65 : 0.15,
            faceViewer: 0.28,
          },
          transitionSec: 0.7,
          lookMode: mode === ActionMode.LOOK_HORIZON ? 'horizon' : 'around',
          expression: scene.expression,
        },
        observeDur
      );
      pushWalk(resumeDur, 0.9, 'gentle', scene.expression, false);
    } else {
      pushWalk(dur, 0.92, 'gentle', scene.expression, false);
    }

    cursor = sceneEnd;
  }

  return { templates, pendingMeta };
}

function isGatheringActionMode(mode: ActionMode): boolean {
  return (
    mode === ActionMode.GATHER_TREE_FRUIT ||
    mode === ActionMode.GATHER_BERRIES ||
    mode === ActionMode.GATHER_FALLEN_NUTS ||
    mode === ActionMode.DIG_BURIED_NUTS ||
    mode === ActionMode.DIG_TUBERS ||
    mode === ActionMode.CARRY_BASKET_WALK ||
    mode === ActionMode.FINAL_BASKET_SHOWCASE ||
    mode === ActionMode.CAVE_DEPARTURE ||
    mode === ActionMode.CAVE_HOMECOMING ||
    mode === ActionMode.FINAL_CAVE_RETURN ||
    mode === ActionMode.HUNT_PREY
  );
}

interface PendingGatheringMeta {
  foodEvents: FoodGatherEvent[];
  digEvents: DigSoilEvent[];
  basketGroundEvents: BasketGroundEvent[];
  diggingStickEvents: DiggingStickEvent[];
  showcaseEvents: BasketShowcaseEvent[];
  doubtEvents: DoubtEvent[];
  caveHomeEvents: CaveHomeEvent[];
  spearPickupEvents: SpearPickupEvent[];
}

function buildGatheringJourneySpans(scenes: SceneConfig[]): {
  templates: { tpl: SpanTemplate; tStart: number; tEnd: number }[];
  pendingMeta: PendingGatheringMeta;
} {
  const templates: { tpl: SpanTemplate; tStart: number; tEnd: number }[] = [];
  const pendingMeta = createEmptyPendingMeta();

  let cursor = 0;
  let hasActiveBasket = false;
  let lastCustomHomeBasketEvIdx: number | null = null;

  for (let sIdx = 0; sIdx < scenes.length; sIdx++) {
    const scene = scenes[sIdx];
    const sceneEnd = cursor + Math.max(2, scene.durationSec);
    const dur = sceneEnd - cursor;
    const g = scene.gathering;
    const nodeId = `gnode_${sIdx}_${scene.id}`;
    const itemCount = Math.max(0, g?.itemCount ?? (scene.actionMode === ActionMode.GATHER_BERRIES ? 4 : 3));
    const rawWalkDist = g?.walkDistanceUnits ?? 3.0;
    const walkDist =
      sIdx === 0 && rawWalkDist <= 0.15 ? 0 : Math.max(0.8, rawWalkDist);

    const startsNewForagingTrip =
      scene.actionMode === ActionMode.GATHER_TREE_FRUIT ||
      scene.actionMode === ActionMode.GATHER_BERRIES ||
      scene.actionMode === ActionMode.GATHER_FALLEN_NUTS ||
      scene.actionMode === ActionMode.DIG_BURIED_NUTS ||
      scene.actionMode === ActionMode.DIG_TUBERS ||
      scene.actionMode === ActionMode.CARRY_BASKET_WALK;
    if (startsNewForagingTrip) {
      if (!hasActiveBasket && lastCustomHomeBasketEvIdx !== null) {
        lastCustomHomeBasketEvIdx = null;
      }
      hasActiveBasket = true;
    } else if (scene.prop === PropType.BASKET) {
      hasActiveBasket = true;
    }

    const pushSpan = (tpl: Omit<SpanTemplate, 'durationSec'>, spanDur: number) => {
      if (cursor >= sceneEnd - 0.02) return;
      const actualEnd = Math.min(sceneEnd, cursor + Math.max(0.08, spanDur));
      templates.push({
        tpl: {
          ...tpl,
          durationSec: actualEnd - cursor,
          expression: tpl.expression ?? scene.expression,
        },
        tStart: cursor,
        tEnd: actualEnd,
      });
      cursor = actualEnd;
    };

    const pushApproachWalk = (walkDur: number, look: BehaviorSpan['lookMode'] = 'around') => {
      if (walkDur <= 0.08) return;
      const targetSpeed = clamp(scene.walkSpeed * 1.02, 0.78, 1.08);
      pushSpan(
        {
          state: CharacterBehaviorState.WALKING,
          speedTarget: targetSpeed,
          pose: { stop: 0 },
          transitionSec: Math.min(0.65, walkDur * 0.6),
          lookMode: look,
          exertionDeltaPerSec: 0.004,
          ...(hasActiveBasket ? { video3Tag: { basketCarriedOverride: true } } : {}),
        },
        walkDur
      );
    };

    const pushDepartureWalk = (look: BehaviorSpan['lookMode'] = 'gentle') => {
      const rem = sceneEnd - cursor;
      if (rem <= 0.05) return;
      pushSpan(
        {
          state: CharacterBehaviorState.WALKING,
          speedTarget: clamp(scene.walkSpeed * 1.02, 0.8, 1.04),
          pose: { stop: 0 },
          transitionSec: Math.min(0.65, rem * 0.65),
          lookMode: look,
          exertionDeltaPerSec: -0.008,
          expression: FacialExpression.DETERMINED,
          ...(hasActiveBasket ? { video3Tag: { basketCarriedOverride: true } } : {}),
        },
        rem
      );
    };

    const biblicalAnchor: BehaviorPropAnchorKind | undefined = isBiblicalTargetObject(
      g?.targetObject
    )
      ? g.targetObject
      : undefined;

    if (scene.actionMode === ActionMode.CARRY_BASKET_WALK || scene.actionMode === ActionMode.WALK_LOOK_AROUND || scene.actionMode === ActionMode.WALK_SLOW) {
      const targetSpeed =
        scene.actionMode === ActionMode.WALK_SLOW
          ? 0.72
          : clamp(walkDist / Math.max(1.2, dur * scene.walkSpeed), 0.78, 1.06);
      const isScenicBiblical =
        biblicalAnchor === 'nazareth_village' ||
        biblicalAnchor === 'capernaum_village' ||
        biblicalAnchor === 'bethany_house' ||
        biblicalAnchor === 'galilee_boats' ||
        biblicalAnchor === 'jordan_river' ||
        biblicalAnchor === 'jerusalem_temple';
      const isTownOrShore =
        biblicalAnchor === 'nazareth_village' ||
        biblicalAnchor === 'capernaum_village' ||
        biblicalAnchor === 'galilee_boats';
      if (isScenicBiblical && biblicalAnchor && dur > 8) {
        const hasMidGreetingPause =
          dur >= 24 && scene.protagonistId === 'jesus' && scene.actionMode === ActionMode.WALK_LOOK_AROUND;
        const firstAnchorWalkD = Math.min(3.8, Math.max(1.8, dur * 0.14));
        const pauseMidDur = hasMidGreetingPause ? Math.min(4.8, dur * 0.12) : 0;
        pushSpan(
          {
            state: CharacterBehaviorState.WALKING,
            speedTarget: targetSpeed,
            pose: { stop: 0, faceViewer: 0 },
            transitionSec: 0.65,
            lookMode: scene.actionMode === ActionMode.WALK_LOOK_AROUND ? 'around' : 'gentle',
            exertionDeltaPerSec: 0.004,
            anchorKind: biblicalAnchor,
            anchorAtEnd: true,
            anchorNodeId: `${nodeId}_scenic_0`,
            ...(hasActiveBasket ? { video3Tag: { basketCarriedOverride: true } } : {}),
          },
          firstAnchorWalkD
        );
        if (hasMidGreetingPause && pauseMidDur >= 1.5) {
          pushSpan(
            {
              state: CharacterBehaviorState.OBSERVING,
              speedTarget: 0,
              pose: { stop: 1, lookHorizon: 0.2, faceViewer: 0.96 },
              transitionSec: 0.75,
              lookMode: 'gentle',
              headPitch: -0.02,
              expression: scene.expression,
            },
            pauseMidDur
          );
        }
        const remWalk = Math.max(0.2, sceneEnd - cursor);
        if (isTownOrShore && remWalk >= 32) {
          const roadStretchD = remWalk - 6.0;
          pushSpan(
            {
              state: CharacterBehaviorState.WALKING,
              speedTarget: targetSpeed,
              pose: { stop: 0, faceViewer: 0 },
              transitionSec: 0.45,
              lookMode: scene.actionMode === ActionMode.WALK_LOOK_AROUND ? 'around' : 'gentle',
              exertionDeltaPerSec: 0.004,
              anchorKind: biblicalAnchor,
              anchorAtEnd: true,
              anchorNodeId: `${nodeId}_scenic_1`,
              ...(hasActiveBasket ? { video3Tag: { basketCarriedOverride: true } } : {}),
            },
            roadStretchD
          );
        }
        const tailRem = sceneEnd - cursor;
        if (tailRem > 0.1) {
          pushSpan(
            {
              state: CharacterBehaviorState.WALKING,
              speedTarget: targetSpeed,
              pose: { stop: 0, faceViewer: 0 },
              transitionSec: 0.45,
              lookMode: scene.actionMode === ActionMode.WALK_LOOK_AROUND ? 'around' : 'gentle',
              exertionDeltaPerSec: 0.002,
              ...(hasActiveBasket ? { video3Tag: { basketCarriedOverride: true } } : {}),
            },
            tailRem
          );
        }
      } else {
        pushSpan(
          {
            state: CharacterBehaviorState.WALKING,
            speedTarget: targetSpeed,
            pose: { stop: 0 },
            transitionSec: 0.65,
            lookMode: scene.actionMode === ActionMode.WALK_LOOK_AROUND ? 'around' : 'gentle',
            exertionDeltaPerSec: 0.004,
            ...(biblicalAnchor
              ? { anchorKind: biblicalAnchor, anchorAtEnd: true, anchorNodeId: nodeId }
              : {}),
            ...(hasActiveBasket ? { video3Tag: { basketCarriedOverride: true } } : {}),
          },
          dur
        );
      }
    } else if (scene.actionMode === ActionMode.RUN_JOURNEY) {
      // Brief natural light jog carrying the woven basket, followed by breath catch & walk
      const walkIntroDur = Math.min(4.2, Math.max(1.8, dur * 0.22));
      const jogDur = Math.min(7.5, Math.max(3.8, dur * 0.36));
      const easeSlowDur = Math.min(2.2, Math.max(1.3, dur * 0.12));
      const recoverDur = Math.min(2.6, Math.max(1.5, dur * 0.14));

      pushApproachWalk(walkIntroDur, 'gentle');
      pushSpan(
        {
          state: CharacterBehaviorState.RUNNING,
          speedTarget: 1.24,
          pose: { stop: 0, run: 0.62 },
          transitionSec: 0.85,
          lookMode: 'gentle',
          exertionDeltaPerSec: 0.06,
          expression: FacialExpression.DETERMINED,
        },
        jogDur
      );
      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: 0.56,
          pose: { stop: 0, fatigue: 0.32 },
          transitionSec: 0.85,
          lookMode: 'gentle',
          exertionDeltaPerSec: -0.02,
          expression: FacialExpression.THOUGHTFUL,
        },
        easeSlowDur
      );
      pushSpan(
        {
          state: CharacterBehaviorState.WIPING_SWEAT,
          speedTarget: 0,
          pose: {
            stop: 1,
            fatigue: 0.48,
            wipeSweat: 0.85,
            faceViewer: 0.18,
          },
          transitionSec: 0.75,
          lookMode: 'gentle',
          headPitch: 0.04,
          exertionDeltaPerSec: -0.05,
          expression: FacialExpression.CONFIDENT,
        },
        recoverDur
      );
      pushDepartureWalk('gentle');
    } else if (scene.actionMode === ActionMode.WIPE_SWEAT) {
      const walkIntroDur = Math.min(5.0, Math.max(1.8, dur * 0.32));
      const slowDur = Math.min(1.6, dur * 0.12);
      const wipeDur = Math.min(4.6, Math.max(2.4, dur * 0.28));
      pushApproachWalk(walkIntroDur, 'gentle');
      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: 0.52,
          pose: { stop: 0, fatigue: 0.54 },
          transitionSec: 0.75,
          lookMode: 'down',
          headPitch: 0.1,
          exertionDeltaPerSec: 0.04,
        },
        slowDur
      );
      pushSpan(
        {
          state: CharacterBehaviorState.WIPING_SWEAT,
          speedTarget: 0,
          pose: { stop: 1, fatigue: 0.68, wipeSweat: 1, faceViewer: 0.2 },
          transitionSec: 0.85,
          lookMode: 'gentle',
          headPitch: 0.05,
          exertionDeltaPerSec: -0.05,
          expression: FacialExpression.SAD,
        },
        wipeDur
      );
      pushDepartureWalk('gentle');
    } else if (scene.actionMode === ActionMode.LOOK_THOUGHTFUL) {
      const walkIntroDur = Math.min(4.8, Math.max(1.6, dur * 0.32));
      const thinkDur = Math.min(4.8, Math.max(2.6, dur * 0.34));
      const isBiblicalLead = scene.protagonistId === 'jesus' || Boolean(biblicalAnchor);
      pushApproachWalk(walkIntroDur, 'around');
      const thinkStart = cursor;
      pushSpan(
        {
          state: CharacterBehaviorState.THINKING,
          speedTarget: 0,
          pose: { stop: 1, chinHand: 0.9, faceViewer: isBiblicalLead ? 0.88 : 0.2 },
          transitionSec: 0.85,
          lookMode: 'around',
          headPitch: -0.06,
          expression: FacialExpression.THOUGHTFUL,
          ...(biblicalAnchor
            ? { anchorKind: biblicalAnchor, anchorAtStart: true, anchorNodeId: nodeId }
            : {}),
        },
        thinkDur
      );
      pendingMeta.doubtEvents.push({
        startSec: thinkStart + 0.25,
        peakEndSec: cursor - 0.55,
        fadeEndSec: cursor - 0.08,
      });
      pushDepartureWalk('gentle');
    } else if (scene.actionMode === ActionMode.LOOK_HORIZON) {
      const walkIntroDur = Math.min(5.0, Math.max(1.6, dur * 0.34));
      const observeDur = Math.min(5.4, Math.max(2.8, dur * 0.34));
      const isBiblicalLead = scene.protagonistId === 'jesus' || Boolean(biblicalAnchor);
      pushApproachWalk(walkIntroDur, 'gentle');
      pushSpan(
        {
          state: CharacterBehaviorState.OBSERVING,
          speedTarget: 0,
          pose: { stop: 1, lookHorizon: isBiblicalLead ? 0.35 : 1, faceViewer: isBiblicalLead ? 0.94 : 0.16 },
          transitionSec: 0.85,
          lookMode: isBiblicalLead ? 'gentle' : 'horizon',
          headPitch: -0.05,
          expression: scene.expression ?? FacialExpression.CURIOUS,
          ...(biblicalAnchor
            ? { anchorKind: biblicalAnchor, anchorAtStart: true, anchorNodeId: nodeId }
            : {}),
        },
        observeDur
      );
      pushDepartureWalk('gentle');
    } else if (scene.actionMode === ActionMode.OBSERVE_WILDLIFE) {
      const walkIntroDur = Math.min(5.0, Math.max(1.6, dur * 0.32));
      const observeDur = Math.min(5.6, Math.max(3.0, dur * 0.36));
      const isBiblicalLead = scene.protagonistId === 'jesus' || Boolean(biblicalAnchor);
      pushApproachWalk(walkIntroDur, 'around');
      pushSpan(
        {
          state: CharacterBehaviorState.OBSERVING,
          speedTarget: 0,
          pose: { stop: 1, observeWildlife: isBiblicalLead ? 0.4 : 1, faceViewer: isBiblicalLead ? 0.86 : 0.18 },
          transitionSec: 0.85,
          lookMode: 'around',
          headPitch: -0.02,
          expression: scene.expression ?? FacialExpression.CURIOUS,
          ...(biblicalAnchor
            ? { anchorKind: biblicalAnchor, anchorAtStart: true, anchorNodeId: nodeId }
            : {}),
        },
        observeDur
      );
      pushDepartureWalk('around');
    } else if (scene.actionMode === ActionMode.TRACK_FOOTPRINTS) {
      const walkIntroDur = Math.min(4.2, Math.max(1.5, dur * 0.26));
      const trackDur = 1.2;
      const crouchDur = Math.min(3.3, Math.max(2.2, dur * 0.25));
      const standDur = 1.0;
      pushApproachWalk(walkIntroDur, 'down');
      pushSpan(
        {
          state: CharacterBehaviorState.TRACKING,
          speedTarget: 0,
          pose: { stop: 1, lookDown: 0.88 },
          transitionSec: 0.7,
          lookMode: 'down',
          headPitch: 0.24,
          anchorKind: 'tracks',
          anchorAtEnd: true,
          anchorNodeId: nodeId,
          expression: FacialExpression.CURIOUS,
        },
        trackDur
      );
      pushSpan(
        {
          state: CharacterBehaviorState.CROUCHING,
          speedTarget: 0,
          pose: { stop: 1, crouch: 1, lookDown: 0.72 },
          transitionSec: 0.9,
          lookMode: 'down',
          headPitch: 0.2,
          expression: FacialExpression.ALERT,
        },
        crouchDur
      );
      pushSpan(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, standUp: 0.5 },
          transitionSec: 0.85,
          lookMode: 'horizon',
        },
        standDur
      );
      pushDepartureWalk('around');
    } else if (
      !isGatheringActionMode(scene.actionMode) &&
      (scene.actionMode === ActionMode.SIT_ROCK ||
        scene.actionMode === ActionMode.REST_TREE ||
        scene.actionMode === ActionMode.LOOK_TIRED ||
        g?.putsBasketDown)
    ) {
      const idLower = scene.id.toLowerCase();
      const restSurface =
        scene.actionMode === ActionMode.REST_TREE || idLower.includes('tree')
          ? { anchorKind: 'tree' as BehaviorPropAnchorKind, poseKey: (biomeSupportsLogs(scene) ? 'sitLog' : 'sitRock') as RestPoseKey }
          : idLower.includes('log')
            ? { anchorKind: 'log' as BehaviorPropAnchorKind, poseKey: 'sitLog' as RestPoseKey }
            : idLower.includes('rock')
              ? { anchorKind: 'rock' as BehaviorPropAnchorKind, poseKey: 'sitRock' as RestPoseKey }
              : pickRestKind(scene, scene.worldSeed + sIdx * 19.1);
      const carriesBasketHere = hasActiveBasket || scene.prop === PropType.BASKET;
      const slowWalkDur = Math.min(1.5, dur * 0.1);
      const fatiguedDur = Math.min(1.25, dur * 0.08);
      const stepToSeatDur = Math.min(2.6, Math.max(1.2, dur * 0.1));
      const placeDur = carriesBasketHere ? 0.9 : 0;
      const sitTransDur = 0.95;
      const restSitDur = clamp(dur * 0.2, 1.8, 2.05);
      const standTransDur = 0.95;
      const retrieveDur = carriesBasketHere ? 0.9 : 0;
      const coreRestDur =
        slowWalkDur +
        fatiguedDur +
        stepToSeatDur +
        placeDur +
        sitTransDur +
        restSitDur +
        standTransDur +
        retrieveDur;
      const walkSpare = Math.max(0.8, dur - coreRestDur);
      const walkApproachDur = Math.max(0.6, walkSpare * 0.55);

      pushApproachWalk(walkApproachDur, 'gentle');
      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: 0.44,
          pose: { stop: 0, fatigue: 0.68 },
          transitionSec: 0.75,
          lookMode: 'down',
          headPitch: 0.12,
          exertionDeltaPerSec: 0.09,
          expression: FacialExpression.SAD,
          ...(carriesBasketHere ? { video3Tag: { basketCarriedOverride: true } } : {}),
        },
        slowWalkDur
      );
      pushSpan(
        {
          state: CharacterBehaviorState.FATIGUED,
          speedTarget: 0,
          pose: { stop: 1, fatigue: 0.85, handsOnKnees: 0.42, rest: 0.35, faceViewer: 0.14 },
          transitionSec: 0.7,
          lookMode: 'down',
          headPitch: 0.18,
          exertionDeltaPerSec: 0.04,
          expression: FacialExpression.SAD,
          ...(carriesBasketHere ? { video3Tag: { basketCarriedOverride: true } } : {}),
        },
        fatiguedDur
      );
      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: 0.55,
          pose: { stop: 0, fatigue: 0.42 },
          transitionSec: 0.65,
          lookMode: 'gentle',
          headPitch: 0.06,
          exertionDeltaPerSec: -0.02,
          expression: FacialExpression.THOUGHTFUL,
          ...(carriesBasketHere ? { video3Tag: { basketCarriedOverride: true } } : {}),
        },
        stepToSeatDur
      );

      let putBasketStart = cursor;
      let groundedStart = cursor;
      if (carriesBasketHere) {
        putBasketStart = cursor;
        pushSpan(
          {
            state: CharacterBehaviorState.PLACING_BASKET,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.78, bendPickup: 0.65, lookDown: 0.72, faceViewer: 0.14 },
            transitionSec: 0.7,
            lookMode: 'down',
            headPitch: 0.2,
            anchorKind: restSurface.anchorKind,
            anchorAtEnd: true,
            anchorNodeId: nodeId,
            expression: FacialExpression.THOUGHTFUL,
            video3Tag: { basketCarriedOverride: true },
          },
          placeDur
        );
        groundedStart = cursor;
      }

      const sitPose: Partial<PoseTargets> = {
        stop: 1,
        [restSurface.poseKey]: 1,
        faceViewer: 0.2,
      };
      pushSpan(
        {
          state: CharacterBehaviorState.SITTING,
          speedTarget: 0,
          pose: sitPose,
          transitionSec: 0.85,
          lookMode: 'gentle',
          headPitch: 0.05,
          exertionDeltaPerSec: -0.06,
          expression: FacialExpression.THOUGHTFUL,
          ...(!carriesBasketHere
            ? { anchorKind: restSurface.anchorKind, anchorAtStart: true, anchorNodeId: nodeId }
            : {}),
          video3Tag: { basketCarriedOverride: false },
        },
        sitTransDur
      );
      pushSpan(
        {
          state: CharacterBehaviorState.RESTING,
          speedTarget: 0,
          pose: sitPose,
          transitionSec: 0.4,
          lookMode: 'around',
          headPitch: -0.02,
          exertionDeltaPerSec: -0.1,
          expression: FacialExpression.HAPPY,
          video3Tag: { basketCarriedOverride: false },
        },
        restSitDur
      );
      pushSpan(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, standUp: 0.52, faceViewer: 0.12 },
          transitionSec: 0.85,
          lookMode: 'horizon',
          headPitch: 0,
          exertionDeltaPerSec: -0.04,
          expression: FacialExpression.DETERMINED,
          video3Tag: { basketCarriedOverride: false },
        },
        standTransDur
      );

      if (carriesBasketHere) {
        const pickBasketStart = cursor;
        pushSpan(
          {
            state: CharacterBehaviorState.RETRIEVING_BASKET,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.76, bendPickup: 0.62, lookDown: 0.6, faceViewer: 0.14 },
            transitionSec: 0.8,
            lookMode: 'down',
            headPitch: 0.14,
            expression: FacialExpression.DETERMINED,
            video3Tag: { basketCarriedOverride: true },
          },
          retrieveDur
        );
        const carriedResume = cursor;

        pendingMeta.basketGroundEvents.push({
          nodeId,
          putDownStartSec: putBasketStart,
          groundedStartSec: groundedStart,
          pickUpStartSec: pickBasketStart,
          carriedResumeSec: carriedResume,
          worldDistUnits: walkDist,
          isSeatedRest: true,
        });
      }

      pushDepartureWalk('gentle');
    } else if (scene.actionMode === ActionMode.CAVE_DEPARTURE) {
      // Opens seated beside the burning cave fire with her 3 sitting children -> camera zooms in ->
      // stands up -> picks up her basket in back hand -> picks up hunting spear from home with her OTHER hand ->
      // children wave goodbye -> goes to the wild! (<= 5.5s total stationary stay before walking out)
      const sceneStart = cursor;
      const sitDur = Math.min(2.4, Math.max(1.5, dur * 0.2));
      const standDur = 0.95;
      const retrieveDur = 1.1;
      const spearDur = 1.05;

      pushSpan(
        {
          state: CharacterBehaviorState.SITTING,
          speedTarget: 0,
          pose: { stop: 1, sitRock: 1, sitCampfire: 0.45, faceViewer: 0.2 },
          transitionSec: 0.25,
          lookMode: 'around',
          headPitch: 0.02,
          anchorKind: 'cave_home',
          anchorAtStart: true,
          anchorNodeId: nodeId,
          expression: FacialExpression.HAPPY,
        },
        sitDur
      );
      const standUpSec = cursor;

      pushSpan(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, standUp: 0.65, faceViewer: 0.16 },
          transitionSec: 0.78,
          lookMode: 'gentle',
          headPitch: 0.02,
          expression: FacialExpression.CONFIDENT,
        },
        standDur
      );

      const pickBasketStart = cursor;
      pushSpan(
        {
          state: CharacterBehaviorState.RETRIEVING_BASKET,
          speedTarget: 0,
          pose: { stop: 1, crouch: 0.76, bendPickup: 0.66, lookDown: 0.56, faceViewer: 0.14 },
          transitionSec: 0.7,
          lookMode: 'down',
          headPitch: 0.14,
          expression: FacialExpression.CONFIDENT,
        },
        retrieveDur
      );
      const carriedResume = cursor;

      const spearStart = cursor;
      pushSpan(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, faceViewer: 0.12 },
          transitionSec: 0.5,
          lookMode: 'horizon',
          headPitch: 0.02,
          expression: FacialExpression.DETERMINED,
        },
        spearDur
      );
      const spearGraspSec = spearStart + spearDur * 0.52;
      const spearEnd = cursor;
      pendingMeta.spearPickupEvents.push({
        startSec: spearStart,
        graspSec: spearGraspSec,
        endSec: spearEnd,
      });

      pendingMeta.basketGroundEvents.push({
        nodeId,
        putDownStartSec: sceneStart - 1.0,
        groundedStartSec: sceneStart,
        pickUpStartSec: pickBasketStart,
        carriedResumeSec: carriedResume,
        worldDistUnits: 0,
        isSeatedRest: true,
      });

      pendingMeta.caveHomeEvents.push({
        kind: 'departure',
        nodeId,
        startSec: sceneStart,
        endSec: sceneEnd,
        arriveSec: sceneStart,
        standUpSec,
        leaveStartSec: spearEnd,
        unloadStartSec: sceneEnd + 99,
        unloadEndSec: sceneEnd + 99,
        restStartSec: sceneEnd + 99,
        restEndSec: sceneEnd + 99,
        spearPickUpSec: spearGraspSec,
        worldDistUnits: 0,
      });

      pushDepartureWalk('gentle');
    } else if (scene.actionMode === ActionMode.CAVE_HOMECOMING) {
      // Approach cave hearth with burning fire & 3 happy children waiting ->
      // stay <= 5.65s to greet & unload harvest onto ground -> take a brief walk across the hearth ->
      // sit & celebrate <= 5.65s -> stand, pick up empty basket & hunting spear, and return to the wild!
      const sceneStart = cursor;
      const greetDur = 0.85;
      const placeDur = 0.9;
      const unloadDur = 3.0;
      const retrieveAfterUnloadDur = 0.9; // 5.65s total unload stay
      const hearthPaceDur = 2.4;
      const restPlaceDur = 0.8;
      const restDur = 2.4;
      const standDur = 0.8;
      const retrieveDur = 0.8;
      const spearDur = 0.85; // 5.65s total rest/depart stay
      const coreCaveDur =
        greetDur +
        placeDur +
        unloadDur +
        retrieveAfterUnloadDur +
        hearthPaceDur +
        restPlaceDur +
        restDur +
        standDur +
        retrieveDur +
        spearDur;
      const walkSpare = Math.max(1.5, dur - coreCaveDur);
      const approachDur = Math.min(7.2, Math.max(2.6, walkSpare * 0.42));

      pushApproachWalk(approachDur, 'gentle');

      const arriveSec = cursor;
      pushSpan(
        {
          state: CharacterBehaviorState.STOPPING,
          speedTarget: 0,
          pose: { stop: 1, faceViewer: 0.16 },
          transitionSec: 0.65,
          lookMode: 'gentle',
          headPitch: 0.04,
          anchorKind: 'cave_home',
          anchorAtEnd: true,
          anchorNodeId: nodeId,
          expression: FacialExpression.HAPPY,
        },
        greetDur
      );

      const putBasketStart1 = cursor;
      pushSpan(
        {
          state: CharacterBehaviorState.PLACING_BASKET,
          speedTarget: 0,
          pose: { stop: 1, crouch: 0.78, bendPickup: 0.68, lookDown: 0.72, faceViewer: 0.14 },
          transitionSec: 0.68,
          lookMode: 'down',
          headPitch: 0.2,
          expression: FacialExpression.HAPPY,
        },
        placeDur
      );
      const groundedStart1 = cursor;

      const unloadStartSec = cursor;
      pushSpan(
        {
          state: CharacterBehaviorState.UNLOADING_HARVEST,
          speedTarget: 0,
          pose: { stop: 1, kneel: 0.74, bendPickup: 0.76, lookDown: 0.68, faceViewer: 0.18 },
          transitionSec: 0.6,
          lookMode: 'down',
          headPitch: 0.18,
          expression: FacialExpression.HAPPY,
        },
        unloadDur
      );
      const unloadEndSec = cursor;

      const pickBasketStart1 = cursor;
      pushSpan(
        {
          state: CharacterBehaviorState.RETRIEVING_BASKET,
          speedTarget: 0,
          pose: { stop: 1, crouch: 0.72, bendPickup: 0.6, lookDown: 0.56, faceViewer: 0.14 },
          transitionSec: 0.65,
          lookMode: 'down',
          headPitch: 0.14,
          expression: FacialExpression.HAPPY,
        },
        retrieveAfterUnloadDur
      );
      const carriedResume1 = cursor;

      pendingMeta.basketGroundEvents.push({
        nodeId,
        putDownStartSec: putBasketStart1,
        groundedStartSec: groundedStart1,
        pickUpStartSec: pickBasketStart1,
        carriedResumeSec: carriedResume1,
        worldDistUnits: walkDist,
        isSeatedRest: false,
      });

      // Short calm walk around the hearth clearing before sitting to celebrate
      pushSpan(
        {
          state: CharacterBehaviorState.WALKING,
          speedTarget: 0.62,
          pose: { stop: 0, faceViewer: 0.12 },
          transitionSec: 0.65,
          lookMode: 'around',
          headPitch: 0.02,
          exertionDeltaPerSec: -0.02,
          expression: FacialExpression.HAPPY,
        },
        hearthPaceDur
      );

      const hearthRestNodeId = `${nodeId}_hearth_rest`;
      const putBasketStart2 = cursor;
      pushSpan(
        {
          state: CharacterBehaviorState.PLACING_BASKET,
          speedTarget: 0,
          pose: { stop: 1, crouch: 0.76, bendPickup: 0.64, lookDown: 0.7, faceViewer: 0.14 },
          transitionSec: 0.62,
          lookMode: 'down',
          headPitch: 0.18,
          anchorKind: 'rock',
          anchorAtEnd: true,
          anchorNodeId: hearthRestNodeId,
          expression: FacialExpression.HAPPY,
        },
        restPlaceDur
      );
      const groundedStart2 = cursor;

      const restStartSec = cursor;
      pushSpan(
        {
          state: CharacterBehaviorState.RESTING,
          speedTarget: 0,
          pose: { stop: 1, sitRock: 1, sitCampfire: 0.45, faceViewer: 0.22 },
          transitionSec: 0.65,
          lookMode: 'around',
          headPitch: -0.04,
          exertionDeltaPerSec: -0.1,
          expression: FacialExpression.HAPPY,
        },
        restDur
      );
      const restEndSec = cursor;

      pushSpan(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, standUp: 0.56, faceViewer: 0.14 },
          transitionSec: 0.65,
          lookMode: 'gentle',
          headPitch: 0.0,
          expression: FacialExpression.HAPPY,
        },
        standDur
      );

      const pickBasketStart2 = cursor;
      pushSpan(
        {
          state: CharacterBehaviorState.RETRIEVING_BASKET,
          speedTarget: 0,
          pose: { stop: 1, crouch: 0.74, bendPickup: 0.62, lookDown: 0.56, faceViewer: 0.14 },
          transitionSec: 0.62,
          lookMode: 'down',
          headPitch: 0.14,
          expression: FacialExpression.CONFIDENT,
        },
        retrieveDur
      );
      const carriedResume2 = cursor;

      const spearStart = cursor;
      pushSpan(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, faceViewer: 0.12 },
          transitionSec: 0.48,
          lookMode: 'horizon',
          headPitch: 0.02,
          expression: FacialExpression.DETERMINED,
        },
        spearDur
      );
      const spearPickUpSec = spearStart + spearDur * 0.52;
      const spearEnd = cursor;
      pendingMeta.spearPickupEvents.push({
        startSec: spearStart,
        graspSec: spearPickUpSec,
        endSec: spearEnd,
      });

      pendingMeta.basketGroundEvents.push({
        nodeId: hearthRestNodeId,
        putDownStartSec: putBasketStart2,
        groundedStartSec: groundedStart2,
        pickUpStartSec: pickBasketStart2,
        carriedResumeSec: carriedResume2,
        worldDistUnits: walkDist,
        isSeatedRest: true,
      });

      pendingMeta.caveHomeEvents.push({
        kind: 'midpoint_unload',
        nodeId,
        startSec: sceneStart,
        endSec: sceneEnd,
        arriveSec,
        standUpSec: restEndSec,
        leaveStartSec: spearEnd,
        unloadStartSec,
        unloadEndSec,
        restStartSec,
        restEndSec,
        spearPutDownSec: putBasketStart1,
        spearPickUpSec,
        worldDistUnits: walkDist,
      });

      pushDepartureWalk('gentle');
    } else if (scene.actionMode === ActionMode.FINAL_CAVE_RETURN) {
      // Closing shot: walking home along dusk trail carrying full brimming basket & spear,
      // arriving at cave hearth with burning fire & 3 happily celebrating children (<= 5.65s stay)!
      const sceneStart = cursor;
      const greetDur = 1.1;
      const showDur = Math.min(2.15, Math.max(1.4, dur * 0.14));
      const placeDur = 0.9;
      const restDur = 1.5;
      const homeStayDur = greetDur + showDur + placeDur + restDur;
      const walkDur = Math.max(2.0, dur - homeStayDur);

      pushApproachWalk(walkDur, 'gentle');

      const arriveSec = cursor;
      pushSpan(
        {
          state: CharacterBehaviorState.STOPPING,
          speedTarget: 0,
          pose: { stop: 1, faceViewer: 0.2 },
          transitionSec: 0.72,
          lookMode: 'gentle',
          headPitch: 0.04,
          anchorKind: 'cave_home',
          anchorAtEnd: true,
          anchorNodeId: nodeId,
          expression: FacialExpression.HAPPY,
        },
        greetDur
      );

      pushSpan(
        {
          state: CharacterBehaviorState.SHOWCASING_BASKET,
          speedTarget: 0,
          pose: { stop: 1, faceViewer: 0.34 },
          transitionSec: 0.72,
          lookMode: 'around',
          headPitch: 0.04,
          expression: FacialExpression.CONFIDENT,
        },
        showDur
      );

      const putBasketStart = cursor;
      pushSpan(
        {
          state: CharacterBehaviorState.PLACING_BASKET,
          speedTarget: 0,
          pose: { stop: 1, crouch: 0.78, bendPickup: 0.68, lookDown: 0.68, faceViewer: 0.16 },
          transitionSec: 0.68,
          lookMode: 'down',
          headPitch: 0.18,
          expression: FacialExpression.HAPPY,
        },
        placeDur
      );
      const groundedStart = cursor;

      lastCustomHomeBasketEvIdx =
        pendingMeta.basketGroundEvents.push({
          nodeId,
          putDownStartSec: putBasketStart,
          groundedStartSec: groundedStart,
          pickUpStartSec: Infinity,
          carriedResumeSec: Infinity,
          worldDistUnits: walkDist,
          isSeatedRest: true,
          leaveAtHome: true,
        }) - 1;
      hasActiveBasket = false;

      pendingMeta.caveHomeEvents.push({
        kind: 'final_return',
        nodeId,
        startSec: sceneStart,
        endSec: sceneEnd,
        arriveSec,
        standUpSec: sceneEnd + 99,
        leaveStartSec: sceneEnd + 99,
        unloadStartSec: sceneEnd + 99,
        unloadEndSec: sceneEnd + 99,
        restStartSec: arriveSec,
        restEndSec: sceneEnd,
        spearPickUpSec: sceneStart,
        worldDistUnits: walkDist,
      });

      pushSpan(
        {
          state: CharacterBehaviorState.RESTING,
          speedTarget: 0,
          pose: { stop: 1, sitRock: 1, sitCampfire: 0.45, faceViewer: 0.22 },
          transitionSec: 0.72,
          lookMode: 'around',
          headPitch: -0.02,
          exertionDeltaPerSec: -0.08,
          expression: FacialExpression.HAPPY,
          video3Tag: { basketCarriedOverride: false },
        },
        Math.max(0.8, sceneEnd - cursor)
      );
    } else if (scene.actionMode === ActionMode.HUNT_PREY) {
      // Cautious scanning, crouched low stalking with spear, and focused pursuit burst
      const approachDur = Math.min(4.0, Math.max(1.5, dur * 0.22));
      const scanDur = Math.min(2.6, Math.max(1.6, dur * 0.15));
      const stalkDur = Math.min(4.8, Math.max(2.8, dur * 0.26));
      const sprintDur = Math.min(4.0, Math.max(2.2, dur * 0.21));

      pushApproachWalk(approachDur, 'scan');
      pushSpan(
        {
          state: CharacterBehaviorState.OBSERVING,
          speedTarget: 0,
          pose: { stop: 1, lookHorizon: 0.85, crouch: 0.22, faceViewer: 0.1 },
          transitionSec: 0.65,
          lookMode: 'scan',
          headPitch: -0.04,
          expression: FacialExpression.ALERT,
        },
        scanDur
      );
      pushSpan(
        {
          state: CharacterBehaviorState.STALKING_PREY,
          speedTarget: 0.54,
          pose: { stop: 0, crouch: 0.56, lookDown: 0.28 },
          transitionSec: 0.7,
          lookMode: 'scan',
          headPitch: 0.04,
          exertionDeltaPerSec: 0.03,
          expression: FacialExpression.DETERMINED,
        },
        stalkDur
      );
      pushSpan(
        {
          state: CharacterBehaviorState.RUNNING,
          speedTarget: 1.32,
          pose: { stop: 0, run: 0.78 },
          transitionSec: 0.65,
          lookMode: 'horizon',
          headPitch: -0.04,
          exertionDeltaPerSec: 0.07,
          expression: FacialExpression.DETERMINED,
        },
        sprintDur
      );
      pushDepartureWalk('scan');
    } else if (scene.actionMode === ActionMode.FINAL_BASKET_SHOWCASE) {
      const stayHoldDur = Math.min(5.45, Math.max(2.6, dur * 0.36));
      const walkDur = Math.min(6.0, Math.max(1.8, (dur - stayHoldDur) * 0.54));
      pushApproachWalk(walkDur, 'gentle');
      const holdStart = cursor;
      const closeUpDur = Math.min(stayHoldDur, g?.showcaseCloseUpSec ?? 5.2);
      pendingMeta.showcaseEvents.push({
        startSec: holdStart,
        closeUpEndSec: holdStart + Math.max(2.2, closeUpDur),
        endSec: holdStart + stayHoldDur,
      });
      pushSpan(
        {
          state: CharacterBehaviorState.SHOWCASING_BASKET,
          speedTarget: 0,
          pose: { stop: 1, faceViewer: 0.42 },
          transitionSec: 0.85,
          lookMode: 'gentle',
          headPitch: 0.06,
          expression: FacialExpression.CONFIDENT,
        },
        stayHoldDur
      );
      pushDepartureWalk('gentle');
    } else if (scene.actionMode === ActionMode.GATHER_TREE_FRUIT) {
      const foodKind: FoodKind = g?.foodKind ?? 'marula_fruit';
      const count = Math.max(1, itemCount);
      const startAtTree = sIdx === 0 && walkDist <= 0.15;
      const isOpeningRedTree = scene.id.includes('red_tree_doubt_start');
      const isDoubtingTree =
        startAtTree ||
        isOpeningRedTree ||
        foodKind === 'wild_plum' ||
        foodKind === 'wild_fig' ||
        foodKind === 'baobab_pod' ||
        scene.expression === FacialExpression.CURIOUS ||
        scene.expression === FacialExpression.THOUGHTFUL ||
        scene.id.toLowerCase().includes('doubt');
      const spotDur = startAtTree ? 0 : 0.85;
      const doubtDur = startAtTree || isOpeningRedTree ? 4.0 : isDoubtingTree ? 2.1 : 0.75;
      const desiredGather = count * (isDoubtingTree ? 2.6 : 2.4);
      const finishDur = 0.95;

      if (!startAtTree) {
        const walkSpare = Math.max(
          1.2,
          dur - (spotDur + doubtDur + desiredGather + finishDur)
        );
        const walkDur = isOpeningRedTree
          ? Math.min(8.0, Math.max(1.5, walkSpare * 0.68))
          : Math.min(walkSpare * 0.56, Math.max(1.5, walkSpare * 0.54));
        pushApproachWalk(walkDur, 'gentle');

        pushSpan(
          {
            state: CharacterBehaviorState.STOPPING,
            speedTarget: 0,
            pose: { stop: 1, faceViewer: 0.08 },
            transitionSec: 0.6,
            lookMode: 'horizon',
            headPitch: -0.18,
            anchorKind: 'fruit_tree',
            anchorAtEnd: true,
            anchorFoodKind: foodKind,
            anchorItemCount: count,
            anchorNodeId: nodeId,
          },
          spotDur
        );
      }

      // Pause to inspect the wild fruit thoughtfully in doubt over whether it might be safe/ripe
      const doubtStartSec = cursor;
      pushSpan(
        {
          state: CharacterBehaviorState.THINKING,
          speedTarget: 0,
          pose: { stop: 1, chinHand: startAtTree ? 0.88 : isDoubtingTree ? 0.84 : 0.45, faceViewer: 0.16 },
          transitionSec: startAtTree ? 0.25 : 0.52,
          lookMode: 'gentle',
          headPitch: -0.2,
          expression: FacialExpression.THOUGHTFUL,
          ...(startAtTree
            ? {
                anchorKind: 'fruit_tree' as BehaviorPropAnchorKind,
                anchorAtEnd: true,
                anchorFoodKind: foodKind,
                anchorItemCount: count,
                anchorNodeId: nodeId,
              }
            : {}),
        },
        doubtDur
      );

      const gatherBudget = Math.min(desiredGather, Math.max(2.2, sceneEnd - cursor - finishDur));
      const itemDurs = buildNaturalItemDurations(gatherBudget, count, scene.worldSeed + sIdx * 31.3);

      let firstGraspSec = cursor + 0.8;
      for (let k = 0; k < count; k++) {
        const perItem = itemDurs[k];
        const reachStartSec = cursor;
        const hesitateHere = isDoubtingTree && k === 0;
        const reachRatio = hesitateHere ? 0.56 : 0.46 + (hash01(sIdx * 17 + k * 7.1) - 0.5) * 0.05;
        const reachDur = perItem * reachRatio;
        const graspSec = reachStartSec + reachDur;
        if (k === 0) firstGraspSec = graspSec;
        const placeDur = perItem * (1 - reachRatio);
        const dropSec = graspSec + placeDur * 0.78;
        const releaseSec = graspSec + placeDur;
        const branchSlots: [number, number][] = [
          [28, -148],
          [35, -153],
          [24, -154],
          [40, -147],
          [32, -158],
        ];
        const slot = branchSlots[k % branchSlots.length];

        pendingMeta.foodEvents.push({
          nodeId,
          itemIndex: k,
          foodKind,
          targetObject: 'fruit_tree',
          reachStartSec,
          graspSec,
          dropSec,
          releaseSec,
          useGroundedBasket: false,
          sourceOffset3D: gatheringTargetFromScreenOffset(slot[0], slot[1], 4, 0.08),
          hasHesitate: hesitateHere,
        });

        pushSpan(
          {
            state: CharacterBehaviorState.REACHING_BRANCH,
            speedTarget: 0,
            pose: { stop: 1, faceViewer: 0.08 },
            transitionSec: Math.min(0.62, reachDur * 0.72),
            lookMode: 'none',
            headPitch: -0.22 - (k % 2) * 0.03,
            expression: k === 0 ? FacialExpression.CURIOUS : scene.expression,
          },
          reachDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.PLACING_IN_BASKET,
            speedTarget: 0,
            pose: { stop: 1, faceViewer: 0.08 },
            transitionSec: Math.min(0.58, placeDur * 0.68),
            lookMode: 'down',
            headPitch: 0.14,
          },
          placeDur
        );
      }

      if (isDoubtingTree) {
        pendingMeta.doubtEvents.push({
          startSec: startAtTree ? 0 : doubtStartSec + 0.12,
          peakEndSec: startAtTree ? 3.62 : firstGraspSec - 0.34,
          fadeEndSec: startAtTree ? 4.0 : firstGraspSec - 0.05,
        });
      }

      const postStandDur = Math.min(finishDur, Math.max(0.4, sceneEnd - cursor));
      pushSpan(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, faceViewer: 0.12 },
          transitionSec: Math.min(0.65, postStandDur),
          lookMode: 'gentle',
          headPitch: 0.02,
          expression: FacialExpression.HAPPY,
        },
        postStandDur
      );
      pushDepartureWalk('gentle');
    } else if (scene.actionMode === ActionMode.GATHER_BERRIES) {
      const foodKind: FoodKind = g?.foodKind ?? 'bush_berry';
      const count = Math.max(1, itemCount);
      const isDoubtingBerry =
        scene.expression === FacialExpression.THOUGHTFUL ||
        scene.expression === FacialExpression.CURIOUS ||
        sIdx % 2 === 0;
      const crouchApproachDur = 1.05;
      const doubtDur = isDoubtingBerry ? 1.9 : 0.65;
      const desiredGather = count * 2.15;
      const standDur = 1.05;
      const walkSpare = Math.max(
        1.1,
        dur - (crouchApproachDur + doubtDur + desiredGather + standDur)
      );
      const walkDur = walkSpare * 0.56;
      pushApproachWalk(walkDur, 'around');

      pushSpan(
        {
          state: CharacterBehaviorState.PICKING_BERRIES,
          speedTarget: 0,
          pose: { stop: 1, crouch: 0.78, bendPickup: 0.28, lookDown: 0.55, faceViewer: 0.08 },
          transitionSec: 0.85,
          lookMode: 'down',
          headPitch: 0.16,
          anchorKind: 'berry_bush',
          anchorAtEnd: true,
          anchorFoodKind: foodKind,
          anchorItemCount: count,
          anchorNodeId: nodeId,
        },
        crouchApproachDur
      );

      const doubtStartSec = cursor;
      pushSpan(
        {
          state: CharacterBehaviorState.THINKING,
          speedTarget: 0,
          pose: {
            stop: 1,
            crouch: 0.78,
            bendPickup: 0.24,
            chinHand: isDoubtingBerry ? 0.78 : 0.35,
            lookDown: 0.55,
            faceViewer: 0.16,
          },
          transitionSec: 0.5,
          lookMode: 'down',
          headPitch: 0.18,
          expression: FacialExpression.THOUGHTFUL,
        },
        doubtDur
      );

      const gatherBudget = Math.min(desiredGather, Math.max(2.2, sceneEnd - cursor - standDur));
      const berryDurs = buildNaturalItemDurations(gatherBudget, count, scene.worldSeed + sIdx * 43.7);

      let firstGraspSec = cursor + 0.8;
      for (let k = 0; k < count; k++) {
        const perItem = berryDurs[k];
        const reachStartSec = cursor;
        const hesitateHere = isDoubtingBerry && k === 0;
        const reachRatio = hesitateHere ? 0.56 : 0.46;
        const reachDur = perItem * reachRatio;
        const graspSec = reachStartSec + reachDur;
        if (k === 0) firstGraspSec = graspSec;
        const placeDur = perItem * (1 - reachRatio);
        const dropSec = graspSec + placeDur * 0.78;
        const releaseSec = graspSec + placeDur;
        const berrySlots: [number, number][] = [
          [33, -46],
          [41, -38],
          [35, -36],
          [44, -48],
          [38, -41],
        ];
        const slot = berrySlots[k % berrySlots.length];

        pendingMeta.foodEvents.push({
          nodeId,
          itemIndex: k,
          foodKind,
          targetObject: 'berry_bush',
          reachStartSec,
          graspSec,
          dropSec,
          releaseSec,
          useGroundedBasket: false,
          sourceOffset3D: gatheringTargetFromScreenOffset(slot[0], slot[1], 4, 0.08),
          hasHesitate: hesitateHere,
        });

        pushSpan(
          {
            state: CharacterBehaviorState.PICKING_BERRIES,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.78, bendPickup: 0.28, lookDown: 0.55, faceViewer: 0.08 },
            transitionSec: Math.min(0.45, reachDur * 0.65),
            lookMode: 'down',
            headPitch: 0.18,
            expression: k === 0 ? FacialExpression.CURIOUS : scene.expression,
          },
          reachDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.PLACING_IN_BASKET,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.72, bendPickup: 0.2, lookDown: 0.45, faceViewer: 0.08 },
            transitionSec: Math.min(0.45, placeDur * 0.65),
            lookMode: 'down',
            headPitch: 0.14,
          },
          placeDur
        );
      }

      if (isDoubtingBerry) {
        pendingMeta.doubtEvents.push({
          startSec: doubtStartSec + 0.12,
          peakEndSec: firstGraspSec - 0.34,
          fadeEndSec: firstGraspSec - 0.05,
        });
      }

      const postStandDur = Math.min(standDur, Math.max(0.4, sceneEnd - cursor));
      pushSpan(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, standUp: 0.55, faceViewer: 0.14 },
          transitionSec: Math.min(0.9, postStandDur),
          lookMode: 'horizon',
        },
        postStandDur
      );
      pushDepartureWalk('around');
    } else if (scene.actionMode === ActionMode.GATHER_FALLEN_NUTS) {
      const foodKind: FoodKind = g?.foodKind ?? 'fallen_nut';
      const count = Math.max(1, itemCount);
      const hasGroundDoubt = scene.expression === FacialExpression.THOUGHTFUL;
      const noticeDur = 1.15;
      const crouchDur = 1.05;
      const doubtDur = hasGroundDoubt ? 1.5 : 0;
      const desiredGather = count * 2.25;
      const standDur = 1.05;
      const walkSpare = Math.max(
        1.1,
        dur - (noticeDur + crouchDur + doubtDur + desiredGather + standDur)
      );
      const walkDur = walkSpare * 0.55;
      pushApproachWalk(walkDur, 'gentle');

      pushSpan(
        {
          state: CharacterBehaviorState.OBSERVING,
          speedTarget: 0,
          pose: { stop: 1, lookDown: 0.9, faceViewer: 0.08 },
          transitionSec: 0.75,
          lookMode: 'down',
          headPitch: 0.26,
          anchorKind: 'nut_tree',
          anchorAtEnd: true,
          anchorFoodKind: foodKind,
          anchorItemCount: count,
          anchorNodeId: nodeId,
        },
        noticeDur
      );

      if (hasGroundDoubt) {
        const dStart = cursor;
        pushSpan(
          {
            state: CharacterBehaviorState.THINKING,
            speedTarget: 0,
            pose: { stop: 1, chinHand: 0.74, lookDown: 0.78, faceViewer: 0.14 },
            transitionSec: 0.48,
            lookMode: 'down',
            headPitch: 0.24,
            expression: FacialExpression.THOUGHTFUL,
          },
          doubtDur
        );
        pendingMeta.doubtEvents.push({
          startSec: dStart + 0.12,
          peakEndSec: cursor - 0.15,
          fadeEndSec: cursor + 0.35,
        });
      }

      pushSpan(
        {
          state: CharacterBehaviorState.PICKING_NUTS,
          speedTarget: 0,
          pose: { stop: 1, kneel: 0.92, bendPickup: 0.95, lookDown: 0.78, faceViewer: 0.08 },
          transitionSec: 0.9,
          lookMode: 'down',
          headPitch: 0.24,
        },
        crouchDur
      );

      const gatherBudget = Math.min(desiredGather, Math.max(2.0, sceneEnd - cursor - standDur));
      const nutDurs = buildNaturalItemDurations(gatherBudget, count, scene.worldSeed + sIdx * 57.1);

      for (let k = 0; k < count; k++) {
        const perItem = nutDurs[k];
        const reachStartSec = cursor;
        const reachDur = perItem * 0.46;
        const graspSec = reachStartSec + reachDur;
        const placeDur = perItem * 0.54;
        const dropSec = graspSec + placeDur * 0.78;
        const releaseSec = graspSec + placeDur;
        const fallenSlots: [number, number][] = [
          [46, 0],
          [53, 2],
          [49, -2],
          [57, 1],
          [44, 2],
        ];
        const slot = fallenSlots[k % fallenSlots.length];

        pendingMeta.foodEvents.push({
          nodeId,
          itemIndex: k,
          foodKind,
          targetObject: 'nut_tree',
          reachStartSec,
          graspSec,
          dropSec,
          releaseSec,
          useGroundedBasket: false,
          sourceOffset3D: gatheringTargetFromScreenOffset(slot[0], slot[1], 4, 0.08),
          hasHesitate: hasGroundDoubt && k === 0,
        });

        pushSpan(
          {
            state: CharacterBehaviorState.PICKING_NUTS,
            speedTarget: 0,
            pose: { stop: 1, kneel: 0.92, bendPickup: 0.95, lookDown: 0.78, faceViewer: 0.08 },
            transitionSec: Math.min(0.42, reachDur * 0.65),
            lookMode: 'down',
            headPitch: 0.25,
          },
          reachDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.PLACING_IN_BASKET,
            speedTarget: 0,
            pose: { stop: 1, kneel: 0.86, bendPickup: 0.42, lookDown: 0.55, faceViewer: 0.08 },
            transitionSec: Math.min(0.42, placeDur * 0.65),
            lookMode: 'down',
            headPitch: 0.16,
          },
          placeDur
        );
      }

      const postStandDur = Math.min(standDur, Math.max(0.4, sceneEnd - cursor));
      pushSpan(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, standUp: 0.55, faceViewer: 0.14 },
          transitionSec: Math.min(0.9, postStandDur),
          lookMode: 'horizon',
        },
        postStandDur
      );
      pushDepartureWalk('gentle');
    } else if (
      scene.actionMode === ActionMode.DIG_BURIED_NUTS ||
      scene.actionMode === ActionMode.DIG_TUBERS
    ) {
      const isTuber = scene.actionMode === ActionMode.DIG_TUBERS;
      const foodKind: FoodKind = g?.foodKind ?? (isTuber ? 'wild_tuber' : 'buried_nut');
      const count = Math.max(1, itemCount);
      const putBasketDur = 1.3;
      const pickStickDur = 1.15;
      const digDur = isTuber ? 3.4 : 3.7;
      const desiredCollect = count * 2.25;
      const pickBasketDur = 0.95;
      const standDur = 0.95;
      const coreWorkDur =
        putBasketDur + pickStickDur + digDur + desiredCollect + pickBasketDur + standDur;
      const walkSpare = Math.max(1.2, dur - coreWorkDur);
      const walkDur = walkSpare * 0.54;

      pushApproachWalk(walkDur, 'around');

      const putBasketStart = cursor;
      pushSpan(
        {
          state: CharacterBehaviorState.PLACING_BASKET,
          speedTarget: 0,
          pose: { stop: 1, crouch: 0.84, bendPickup: 0.72, lookDown: 0.75, faceViewer: 0.12 },
          transitionSec: 0.9,
          lookMode: 'down',
          headPitch: 0.22,
          anchorKind: 'soil_patch',
          anchorAtEnd: true,
          anchorFoodKind: foodKind,
          anchorItemCount: count,
          anchorNodeId: nodeId,
        },
        putBasketDur
      );
      const groundedStart = cursor;

      const pickStickStart = cursor;
      pushSpan(
        {
          state: CharacterBehaviorState.PICKING_UP_STICK,
          speedTarget: 0,
          pose: { stop: 1, kneel: 1, bendPickup: 0.35, lookDown: 0.8, faceViewer: 0.08 },
          transitionSec: 0.9,
          lookMode: 'down',
          headPitch: 0.24,
        },
        pickStickDur
      );
      const stickHeldStart = cursor;

      const digStart = cursor;
      pushSpan(
        {
          state: CharacterBehaviorState.KNEELING_DIGGING,
          speedTarget: 0,
          pose: { stop: 1, kneel: 1, bendPickup: 0.42, lookDown: 0.85, faceViewer: 0.08 },
          transitionSec: 0.5,
          lookMode: 'down',
          headPitch: 0.26,
          exertionDeltaPerSec: 0.04,
        },
        digDur
      );
      const digEnd = cursor;

      pendingMeta.digEvents.push({
        nodeId,
        startSec: digStart,
        endSec: digEnd,
        worldDistUnits: walkDist,
      });
      pendingMeta.diggingStickEvents.push({
        nodeId,
        pickUpStartSec: pickStickStart,
        heldStartSec: stickHeldStart,
        putDownSec: digEnd,
        worldDistUnits: walkDist,
      });

      const collectBudget = Math.min(
        desiredCollect,
        Math.max(2.0, sceneEnd - cursor - (pickBasketDur + standDur))
      );
      const dugDurs = buildNaturalItemDurations(collectBudget, count, scene.worldSeed + sIdx * 71.9);

      for (let k = 0; k < count; k++) {
        const perItem = dugDurs[k];
        const reachStartSec = cursor;
        const reachDur = perItem * 0.46;
        const graspSec = reachStartSec + reachDur;
        const placeDur = perItem * 0.54;
        const dropSec = graspSec + placeDur * 0.8;
        const releaseSec = graspSec + placeDur;
        const buriedSlots: [number, number][] = [
          [45, 2.0],
          [53, 2.5],
          [58, 1.5],
          [48, 0.5],
        ];
        const slot = buriedSlots[k % buriedSlots.length];

        pendingMeta.foodEvents.push({
          nodeId,
          itemIndex: k,
          foodKind,
          targetObject: 'soil_patch',
          reachStartSec,
          graspSec,
          dropSec,
          releaseSec,
          useGroundedBasket: true,
          sourceOffset3D: gatheringTargetFromScreenOffset(slot[0], slot[1], 4, 0.08),
        });

        pushSpan(
          {
            state: isTuber
              ? CharacterBehaviorState.COLLECTING_DUG_TUBERS
              : CharacterBehaviorState.COLLECTING_DUG_NUTS,
            speedTarget: 0,
            pose: { stop: 1, kneel: 1, bendPickup: 0.92, lookDown: 0.82, faceViewer: 0.08 },
            transitionSec: Math.min(0.42, reachDur * 0.65),
            lookMode: 'down',
            headPitch: 0.24,
          },
          reachDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.PLACING_IN_BASKET,
            speedTarget: 0,
            pose: { stop: 1, kneel: 0.92, bendPickup: 0.48, lookDown: 0.65, faceViewer: 0.12 },
            transitionSec: Math.min(0.42, placeDur * 0.65),
            lookMode: 'down',
            headPitch: 0.16,
          },
          placeDur
        );
      }

      const pickBasketStart = cursor;
      pushSpan(
        {
          state: CharacterBehaviorState.RETRIEVING_BASKET,
          speedTarget: 0,
          pose: { stop: 1, crouch: 0.82, bendPickup: 0.68, lookDown: 0.55, faceViewer: 0.12 },
          transitionSec: Math.min(0.8, pickBasketDur * 0.85),
          lookMode: 'down',
          headPitch: 0.14,
        },
        pickBasketDur
      );

      const carriedResume = cursor;
      pendingMeta.basketGroundEvents.push({
        nodeId,
        putDownStartSec: putBasketStart,
        groundedStartSec: groundedStart,
        pickUpStartSec: pickBasketStart,
        carriedResumeSec: carriedResume,
        worldDistUnits: walkDist,
      });

      const postStandDur = Math.min(standDur, Math.max(0.4, sceneEnd - cursor));
      pushSpan(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, standUp: 0.68, faceViewer: 0.14 },
          transitionSec: Math.min(0.85, postStandDur),
          lookMode: 'horizon',
          headPitch: 0.0,
          expression: FacialExpression.CONFIDENT,
        },
        postStandDur
      );
      pushDepartureWalk('gentle');
    } else if (scene.actionMode === ActionMode.COLLECT_WATER) {
      const isSkin = scene.prop === PropType.SKIN_WATER_CONTAINER;
      const heldP = isSkin ? 'skin_water_container' : 'none';
      const approachD = Math.min(dur * 0.34, Math.max(1.4, dur - 4.0));
      const dipD = Math.min(4.2, Math.max(2.4, dur * 0.26));
      const liftD = Math.min(1.8, Math.max(0.9, dur * 0.14));
      const walkAwayD = Math.max(0.6, sceneEnd - cursor - (approachD + dipD + liftD));

      pushSpan(
        {
          state: CharacterBehaviorState.SLOW_WALKING,
          speedTarget: 0.82,
          pose: { stop: 0, faceViewer: 0.14 },
          transitionSec: 0.65,
          lookMode: 'down',
          expression: scene.expression,
          anchorKind: 'water_stream',
          anchorAtEnd: true,
          anchorNodeId: nodeId,
          video3Tag: {
            heldPropKind: heldP,
            waterCarried: !isSkin,
            waterFillFrom: 0.1,
            waterFillTo: 0.1,
          },
        },
        approachD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.FILLING_WATER,
          speedTarget: 0,
          pose: { stop: 1, kneel: 0.85, crouch: 0.2, lookDown: 0.7, faceViewer: 0.14 },
          transitionSec: 0.85,
          lookMode: 'down',
          headPitch: 0.2,
          expression: FacialExpression.CONCENTRATING,
          video3Tag: {
            heldPropKind: heldP,
            waterCarried: !isSkin,
            waterFillFrom: 0.1,
            waterFillTo: 0.96,
            waterDip: 1,
            armIKMode: 'water_dip',
            foley: 'water_dip',
            holdStationary: true,
          },
        },
        dipD
      );
      pushSpan(
        {
          state: CharacterBehaviorState.STANDING,
          speedTarget: 0,
          pose: { stop: 1, faceViewer: 0.22 },
          transitionSec: 0.75,
          lookMode: 'gentle',
          expression: FacialExpression.RELIEVED,
          video3Tag: {
            heldPropKind: heldP,
            waterCarried: !isSkin,
            waterFillFrom: 0.96,
            waterFillTo: 0.72,
            waterDrink: 1,
            armIKMode: 'water_drink',
            holdStationary: true,
          },
        },
        liftD
      );
      if (walkAwayD > 0.2) {
        pushDepartureWalk('gentle');
      }
    } else if (scene.actionMode === ActionMode.CHILDBIRTH_SUPPORT) {
      const remD = Math.max(2.0, sceneEnd - cursor);
      const p1 = remD * 0.36;
      const p2 = remD * 0.34;
      const p3 = Math.max(0.8, remD - p1 - p2);
      pushSpan(
        {
          state: CharacterBehaviorState.CHILDBIRTH_COMFORT,
          speedTarget: 0,
          pose: { stop: 1, sitGround: 0.92, kneel: 0.08, crampBend: 0.16, faceViewer: 0.44 },
          transitionSec: 0.85,
          lookMode: 'gentle',
          expression: FacialExpression.CONCENTRATING,
          anchorKind: 'campsite_hearth',
          anchorAtStart: true,
          anchorNodeId: nodeId,
          video3Tag: {
            armIKMode: 'belly_rest_two_hands',
            pregnancyBellyFrom: 1,
            pregnancyBellyTo: 1,
            communityPreset: 'women_helping',
            caveInteriorFrom: 1,
            caveInteriorTo: 1,
            crampBendFrom: 0.14,
            crampBendTo: 0.28,
            painSqueezeFrom: 0.32,
            painSqueezeTo: 0.65,
            video4Focus: 'face',
            holdStationary: true,
          },
        },
        p1
      );
      pushSpan(
        {
          state: CharacterBehaviorState.CHILDBIRTH_COMFORT,
          speedTarget: 0,
          pose: { stop: 1, sitGround: 0.62, kneel: 0.38, crampBend: 0.38, faceViewer: 0.42 },
          transitionSec: 0.9,
          lookMode: 'down',
          expression: FacialExpression.PAIN,
          video3Tag: {
            armIKMode: 'clutch_abdomen',
            pregnancyBellyFrom: 1,
            pregnancyBellyTo: 1,
            communityPreset: 'women_helping',
            caveInteriorFrom: 1,
            caveInteriorTo: 1,
            crampBendFrom: 0.28,
            crampBendTo: 0.42,
            painSqueezeFrom: 0.68,
            painSqueezeTo: 0.96,
            video4Focus: 'abdomen',
            holdStationary: true,
          },
        },
        p2
      );
      pushSpan(
        {
          state: CharacterBehaviorState.CHILDBIRTH_COMFORT,
          speedTarget: 0,
          pose: { stop: 1, sitGround: 0.94, kneel: 0.06, crampBend: 0.18, faceViewer: 0.48 },
          transitionSec: 0.9,
          lookMode: 'gentle',
          expression: scene.expression,
          video3Tag: {
            armIKMode: 'belly_hold',
            pregnancyBellyFrom: 1,
            pregnancyBellyTo: 1,
            communityPreset: 'women_helping',
            caveInteriorFrom: 1,
            caveInteriorTo: 1,
            crampBendFrom: 0.36,
            crampBendTo: 0.16,
            painSqueezeFrom: 0.85,
            painSqueezeTo: 0.4,
            video4Focus: 'face',
            holdStationary: true,
          },
        },
        p3
      );
    } else if (
      scene.actionMode === ActionMode.PREPARE_FOOD_FIRE ||
      scene.actionMode === ActionMode.COMMUNITY_CAMPSITE ||
      scene.actionMode === ActionMode.PREGNANT_WALK_REST
    ) {
      const carriesBasketHere = hasActiveBasket || scene.prop === PropType.BASKET;
      const isHearthMode =
        scene.actionMode === ActionMode.PREPARE_FOOD_FIRE ||
        scene.actionMode === ActionMode.COMMUNITY_CAMPSITE;
      const dropDur = carriesBasketHere ? 2.15 : 0;
      const approachDur = Math.min(dur * 0.42, Math.max(1.5, dur - dropDur - 2.6));
      const homeAnchor: BehaviorPropAnchorKind =
        isHearthMode || scene.video3Meta?.zone === 'campsite'
          ? 'campsite_hearth'
          : 'rock';

      pushSpan(
        {
          state: CharacterBehaviorState.WALKING,
          speedTarget: clamp(scene.walkSpeed * 0.94, 0.72, 0.98),
          pose: { stop: 0, faceViewer: 0.14 },
          transitionSec: Math.min(0.65, approachDur * 0.5),
          lookMode: 'gentle',
          exertionDeltaPerSec: 0.002,
          anchorKind: homeAnchor,
          anchorAtEnd: true,
          anchorNodeId: nodeId,
          video3Tag: carriesBasketHere ? { basketCarriedOverride: true } : undefined,
        },
        approachDur
      );

      if (carriesBasketHere) {
        const bDropNodeId = `${nodeId}_home_basket`;
        const putBStart = cursor;
        pushSpan(
          {
            state: CharacterBehaviorState.PLACING_BASKET,
            speedTarget: 0,
            pose: { stop: 1, crouch: 0.78, bendPickup: 0.66, lookDown: 0.68, faceViewer: 0.16 },
            transitionSec: 0.62,
            lookMode: 'down',
            headPitch: 0.22,
            anchorNodeId: bDropNodeId,
            expression: FacialExpression.THOUGHTFUL,
            video3Tag: { basketCarriedOverride: true },
          },
          1.05
        );
        const bGrounded = cursor;
        lastCustomHomeBasketEvIdx =
          pendingMeta.basketGroundEvents.push({
            nodeId: bDropNodeId,
            putDownStartSec: putBStart,
            groundedStartSec: bGrounded,
            pickUpStartSec: Infinity,
            carriedResumeSec: bGrounded,
            worldDistUnits: walkDist,
            isSeatedRest: true,
            leaveAtHome: true,
          }) - 1;

        pushSpan(
          {
            state: CharacterBehaviorState.STANDING,
            speedTarget: 0,
            pose: { stop: 1, standUp: 0.45, fatigue: 0.25, faceViewer: 0.34 },
            transitionSec: 0.7,
            lookMode: 'around',
            expression: FacialExpression.RELIEVED,
            video3Tag: { basketCarriedOverride: false, armIKMode: 'stretch' },
          },
          1.1
        );
        hasActiveBasket = false;
      }

      const remSitDur = Math.max(0.8, sceneEnd - cursor);
      const isPrep = scene.actionMode === ActionMode.PREPARE_FOOD_FIRE;
      const isSocial = scene.actionMode === ActionMode.COMMUNITY_CAMPSITE;
      pushSpan(
        {
          state: isSocial
            ? CharacterBehaviorState.SOCIAL_CAMP
            : CharacterBehaviorState.RESTING,
          speedTarget: 0,
          pose: {
            stop: 1,
            sitLog: homeAnchor === 'rock' ? 0 : 1,
            sitRock: homeAnchor === 'rock' ? 1 : 0,
            sitCampfire: isHearthMode ? 0.55 : 0,
            faceViewer: 0.32,
          },
          transitionSec: 0.85,
          lookMode: 'gentle',
          exertionDeltaPerSec: -0.08,
          expression: scene.expression,
          video3Tag: {
            basketCarriedOverride: false,
            armIKMode: isPrep ? 'prepare_food' : 'hands_on_lap',
            ...(isSocial ? { communityPreset: 'evening_gathering', foley: 'camp_murmur' } : {}),
          },
        },
        remSitDur
      );
    } else if (biblicalAnchor) {
      const isInteriorOrFixed =
        biblicalAnchor === 'upper_room' ||
        biblicalAnchor === 'synagogue_hall' ||
        biblicalAnchor === 'empty_tomb' ||
        biblicalAnchor === 'gethsemane_grove';
      const approachD = isInteriorOrFixed
        ? Math.min(3.2, dur * 0.14)
        : Math.min(5.2, Math.max(2.0, dur * 0.18));
      const pauseD = isInteriorOrFixed
        ? Math.max(4.5, dur - approachD - Math.min(3.0, dur * 0.12))
        : Math.min(9.5, Math.max(3.5, dur * 0.3));
      const walkSpeedTarget = clamp(scene.walkSpeed * 0.94, 0.72, 1.02);
      pushSpan(
        {
          state: CharacterBehaviorState.WALKING,
          speedTarget: walkSpeedTarget,
          pose: { stop: 0, faceViewer: 0 },
          transitionSec: 0.65,
          lookMode: 'gentle',
          exertionDeltaPerSec: 0.002,
        },
        approachD
      );
      if (pauseD >= 4.2) {
        const arriveLookDur = 1.8;
        pushSpan(
          {
            state: CharacterBehaviorState.OBSERVING,
            speedTarget: 0,
            pose: { stop: 1, lookHorizon: 0.42, faceViewer: 0.34 },
            transitionSec: 0.85,
            lookMode: 'around',
            headPitch: -0.03,
            expression: scene.expression,
            anchorKind: biblicalAnchor,
            anchorAtStart: true,
            anchorNodeId: nodeId,
          },
          arriveLookDur
        );
        pushSpan(
          {
            state: CharacterBehaviorState.OBSERVING,
            speedTarget: 0,
            pose: { stop: 1, lookHorizon: 0.15, faceViewer: 0.96 },
            transitionSec: 0.85,
            lookMode: 'gentle',
            headPitch: -0.02,
            expression: scene.expression,
          },
          pauseD - arriveLookDur
        );
      } else {
        pushSpan(
          {
            state: CharacterBehaviorState.OBSERVING,
            speedTarget: 0,
            pose: { stop: 1, lookHorizon: 0.2, faceViewer: 0.94 },
            transitionSec: 0.85,
            lookMode: 'gentle',
            headPitch: -0.03,
            expression: scene.expression,
            anchorKind: biblicalAnchor,
            anchorAtStart: true,
            anchorNodeId: nodeId,
          },
          pauseD
        );
      }
      pushDepartureWalk('gentle');
    } else {
      pushApproachWalk(dur, 'gentle');
    }

    cursor = sceneEnd;
  }

  return { templates, pendingMeta };
}

function interpolateOptionalTagScalar(
  fromVal: number | undefined,
  toVal: number | undefined,
  u: number
): number | undefined {
  if (fromVal === undefined && toVal === undefined) return undefined;
  const a = fromVal ?? toVal ?? 0;
  const b = toVal ?? fromVal ?? a;
  return lerp(a, b, u);
}

function sliceVideo3TagForWalk(
  tag: Video3SpanTag | undefined,
  origStart: number,
  origEnd: number,
  subStart: number,
  subEnd: number,
  options?: {
    isPause?: boolean;
    waterGroundFrom?: number;
    waterGroundTo?: number;
  }
): Video3SpanTag | undefined {
  if (!tag) return undefined;
  const total = Math.max(0.001, origEnd - origStart);
  const u0 = clamp((subStart - origStart) / total, 0, 1);
  const u1 = clamp((subEnd - origStart) / total, 0, 1);
  const next: Video3SpanTag = { ...tag };

  const sleepFrom = interpolateOptionalTagScalar(tag.sleepFrom, tag.sleepTo, u0);
  const sleepTo = interpolateOptionalTagScalar(tag.sleepFrom, tag.sleepTo, u1);
  if (sleepFrom !== undefined) next.sleepFrom = sleepFrom;
  if (sleepTo !== undefined) next.sleepTo = sleepTo;

  const wakeFrom = interpolateOptionalTagScalar(tag.wakeEyesFrom, tag.wakeEyesTo, u0);
  const wakeTo = interpolateOptionalTagScalar(tag.wakeEyesFrom, tag.wakeEyesTo, u1);
  if (wakeFrom !== undefined) next.wakeEyesFrom = wakeFrom;
  if (wakeTo !== undefined) next.wakeEyesTo = wakeTo;

  const caveFrom = interpolateOptionalTagScalar(
    tag.caveInteriorFrom,
    tag.caveInteriorTo,
    u0
  );
  const caveTo = interpolateOptionalTagScalar(
    tag.caveInteriorFrom,
    tag.caveInteriorTo,
    u1
  );
  if (caveFrom !== undefined) next.caveInteriorFrom = caveFrom;
  if (caveTo !== undefined) next.caveInteriorTo = caveTo;

  const privFrom = interpolateOptionalTagScalar(
    tag.privacyOccFrom,
    tag.privacyOccTo,
    u0
  );
  const privTo = interpolateOptionalTagScalar(tag.privacyOccFrom, tag.privacyOccTo, u1);
  if (privFrom !== undefined) next.privacyOccFrom = privFrom;
  if (privTo !== undefined) next.privacyOccTo = privTo;

  const fillFrom = interpolateOptionalTagScalar(tag.waterFillFrom, tag.waterFillTo, u0);
  const fillTo = interpolateOptionalTagScalar(tag.waterFillFrom, tag.waterFillTo, u1);
  if (fillFrom !== undefined) next.waterFillFrom = fillFrom;
  if (fillTo !== undefined) next.waterFillTo = fillTo;

  const dirtFrom = interpolateOptionalTagScalar(tag.armDirtFrom, tag.armDirtTo, u0);
  const dirtTo = interpolateOptionalTagScalar(tag.armDirtFrom, tag.armDirtTo, u1);
  if (dirtFrom !== undefined) next.armDirtFrom = dirtFrom;
  if (dirtTo !== undefined) next.armDirtTo = dirtTo;

  const debrisFrom = interpolateOptionalTagScalar(tag.clothesDebrisFrom, tag.clothesDebrisTo, u0);
  const debrisTo = interpolateOptionalTagScalar(tag.clothesDebrisFrom, tag.clothesDebrisTo, u1);
  if (debrisFrom !== undefined) next.clothesDebrisFrom = debrisFrom;
  if (debrisTo !== undefined) next.clothesDebrisTo = debrisTo;

  if (options?.waterGroundFrom !== undefined) {
    next.waterGroundFrom = options.waterGroundFrom;
  }
  if (options?.waterGroundTo !== undefined) {
    next.waterGroundTo = options.waterGroundTo;
  }

  if (options?.isPause) {
    next.armIKMode = 'none';
    next.foley = 'none';
    next.yawnPeak = 0;
  }
  return next;
}

/**
 * Global pacing safeguard: ensures the protagonist never walks for more than 35s
 * continuously (capped safely at 31.5s including transition easing) without either
 * sitting on a rock/log to rest, stopping to think, observing the horizon/wildlife,
 * crouching to inspect ground/tracks, or wiping sweat to catch breath.
 * Preserves exact outer [tStart, tEnd] timestamps so all narration & event cues stay synced.
 */
function enforceMaxContinuousWalkRule(
  templates: { tpl: SpanTemplate; tStart: number; tEnd: number }[],
  scenes: SceneConfig[],
  pendingMeta: PendingGatheringMeta,
  settings: CharacterActivitySettings
): { tpl: SpanTemplate; tStart: number; tEnd: number }[] {
  const MAX_CONTINUOUS_WALK_SEC = 22.0;
  const MIN_BREAK_RESET_SEC = 4.95;
  const result: { tpl: SpanTemplate; tStart: number; tEnd: number }[] = [];
  let continuousWalkSec = 0;
  let stationaryBreakSec = 0;
  let breakIdx = 0;
  let lastSitEndSec = -Infinity;

  const isMovingWalkTemplate = (tpl: SpanTemplate): boolean =>
    tpl.speedTarget > 0.12 && (tpl.pose.stop ?? 0) < 0.5;

  const isSittingTemplate = (tpl: SpanTemplate): boolean =>
    tpl.state === CharacterBehaviorState.SITTING ||
    (tpl.pose.sitRock ?? 0) > 0.25 ||
    (tpl.pose.sitLog ?? 0) > 0.25 ||
    (tpl.pose.restTree ?? 0) > 0.25 ||
    (tpl.pose.sitGround ?? 0) > 0.25 ||
    (tpl.pose.sitCampfire ?? 0) > 0.25;

  const hasCaveTransition = (tpl: SpanTemplate): boolean =>
    (tpl.video3Tag?.caveInteriorFrom ?? 0) > 0.05 ||
    (tpl.video3Tag?.caveInteriorTo ?? 0) > 0.05;

  const hasBasketOverlap = (startSec: number, endSec: number): boolean =>
    pendingMeta.basketGroundEvents.some(
      (ev) =>
        startSec < (ev.leaveAtHome ? ev.groundedStartSec : ev.carriedResumeSec) &&
        endSec > ev.putDownStartSec
    );

  for (let tplIdx = 0; tplIdx < templates.length; tplIdx++) {
    const item = templates[tplIdx];
    const { tpl, tStart, tEnd } = item;
    const origDur = tEnd - tStart;
    if (origDur <= 0.001) continue;

    if (!isMovingWalkTemplate(tpl)) {
      stationaryBreakSec += origDur;
      if (stationaryBreakSec >= MIN_BREAK_RESET_SEC) {
        continuousWalkSec = 0;
      }
      if (isSittingTemplate(tpl)) {
        lastSitEndSec = Math.max(lastSitEndSec, tEnd);
      }
      result.push(item);
      continue;
    }

    stationaryBreakSec = 0;

    // Do not interrupt the brief cave exit walk-out
    if (hasCaveTransition(tpl)) {
      continuousWalkSec += origDur;
      result.push(item);
      continue;
    }

    if (continuousWalkSec + origDur <= MAX_CONTINUOUS_WALK_SEC) {
      continuousWalkSec += origDur;
      result.push(item);
      continue;
    }

    let cursor = tStart;
    while (cursor < tEnd - 0.04) {
      const remDur = tEnd - cursor;
      const walkSeed = (scenes[0]?.worldSeed ?? 7420) + breakIdx * 17.31 + tStart * 0.47;
      // Vary walk stretches organically (10.5s..21.0s) so stops feel spontaneous, never metronomic
      const localWalkLimit = Math.min(
        MAX_CONTINUOUS_WALK_SEC,
        10.5 + hash01(walkSeed) * 10.5
      );

      const buildSlicedWalkTpl = (sliceStart: number, sliceEnd: number): SpanTemplate => {
        const keepStartAnchor = Boolean(tpl.anchorAtStart) && sliceStart <= tStart + 0.001;
        const keepEndAnchor = Boolean(tpl.anchorAtEnd) && sliceEnd >= tEnd - 0.001;
        return {
          ...tpl,
          durationSec: sliceEnd - sliceStart,
          anchorKind: keepStartAnchor || keepEndAnchor ? tpl.anchorKind : undefined,
          anchorAtStart: keepStartAnchor,
          anchorAtEnd: keepEndAnchor,
          video3Tag: sliceVideo3TagForWalk(tpl.video3Tag, tStart, tEnd, sliceStart, sliceEnd),
        };
      };

      if (continuousWalkSec + remDur <= localWalkLimit) {
        result.push({
          tpl: buildSlicedWalkTpl(cursor, tEnd),
          tStart: cursor,
          tEnd,
        });
        continuousWalkSec += remDur;
        cursor = tEnd;
        break;
      }

      const rawBudget = Math.max(0, localWalkLimit - continuousWalkSec);
      const minPauseNeeded = 4.6;
      let walkBefore = 0;
      if (remDur < 7.0) {
        if (rawBudget >= 2.0 && remDur - rawBudget >= minPauseNeeded) {
          walkBefore = rawBudget;
        } else {
          walkBefore = 0;
        }
      } else {
        walkBefore =
          rawBudget < 1.8
            ? 0
            : Math.min(rawBudget, Math.max(1.8, remDur - minPauseNeeded));
      }

      if (walkBefore > 0.08) {
        const walkEnd = cursor + walkBefore;
        result.push({
          tpl: buildSlicedWalkTpl(cursor, walkEnd),
          tStart: cursor,
          tEnd: walkEnd,
        });
        cursor = walkEnd;
      }

      const remAfterWalk = tEnd - cursor;
      if (remAfterWalk <= 0.05) {
        continuousWalkSec += walkBefore;
        break;
      }

      const pauseScene = findSceneAtTime(scenes, cursor + remAfterWalk * 0.25).scene;
      const isCarryingBasket =
        (pauseScene.prop === PropType.BASKET ||
          Boolean(tpl.video3Tag?.basketCarriedOverride)) &&
        tpl.video3Tag?.basketCarriedOverride !== false &&
        pauseScene.actionMode !== ActionMode.FINAL_CAVE_RETURN &&
        !hasBasketOverlap(cursor, cursor + 8.5);
      const isCarryingWater = Boolean(tpl.video3Tag?.waterCarried);
      const isInCampsiteOrPrivacy =
        pauseScene.video3Meta?.zone === 'campsite' ||
        (tpl.video3Tag?.privacyOccFrom ?? 0) > 0.05 ||
        (tpl.video3Tag?.privacyOccTo ?? 0) > 0.05 ||
        hasCaveTransition(tpl);

      const minSitNeeded = isCarryingBasket ? 5.65 : 5.55;
      const canSitHere =
        settings.sittingEnabled &&
        settings.standAndContinueEnabled &&
        remAfterWalk >= minSitNeeded;
      const canPluckEatHere =
        !isCarryingWater && !isInCampsiteOrPrivacy && remAfterWalk >= 5.15;
      const canTurnBackWalk =
        !isInCampsiteOrPrivacy &&
        pauseScene.actionMode !== ActionMode.FINAL_CAVE_RETURN &&
        pauseScene.actionMode !== ActionMode.CAVE_DEPARTURE &&
        pauseScene.actionMode !== ActionMode.CAVE_HOMECOMING &&
        (!tpl.anchorAtEnd || remAfterWalk >= 11.4) &&
        remAfterWalk >= 9.6;
      const canQuickGlanceBack =
        !hasCaveTransition(tpl) &&
        (tpl.video3Tag?.privacyOccFrom ?? 0) < 0.05 &&
        (tpl.video3Tag?.privacyOccTo ?? 0) < 0.05 &&
        remAfterWalk >= 4.4;

      const rollSeed = pauseScene.worldSeed * 1.9 + breakIdx * 23.17 + cursor * 0.61;
      const roll = hash01(rollSeed);
      const hasUpcomingSitSoon = templates.some(
        (cand, candIdx) =>
          candIdx > tplIdx &&
          cand.tStart < cursor + 66.0 &&
          isSittingTemplate(cand.tpl)
      );
      const shouldRareSit =
        canSitHere &&
        cursor - lastSitEndSec >= 61.0 &&
        !hasUpcomingSitSoon &&
        breakIdx >= 5 &&
        (breakIdx + Math.floor(pauseScene.worldSeed % 5)) % 11 === 0;

      // 0=rare sit, 1=think 💭, 2=pluck & eat fruit, 3=inspect tracks,
      // 4=observe wildlife/horizon, 5=wipe sweat/recover, 6=turn-back detour, 7=quick double-take glance back
      let chosenType = 1;
      if (shouldRareSit) {
        chosenType = 0;
      } else if (roll < 0.28 && canTurnBackWalk) {
        chosenType = 6;
      } else if (roll < 0.42 && canQuickGlanceBack) {
        chosenType = 7;
      } else if (roll < 0.58 && canPluckEatHere) {
        chosenType = 2;
      } else if (roll < 0.72) {
        chosenType = 1;
      } else if (roll < 0.85) {
        chosenType = 4;
      } else if (roll < 0.94) {
        chosenType = 3;
      } else {
        chosenType = 5;
      }

      if (chosenType === 0) {
        // Sit on rock or log to rest briefly (<= 5.75s total stay, then resume walking)
        const nominalTotal = isCarryingBasket ? 5.65 : 5.55;
        const leaveTail = remAfterWalk - nominalTotal >= 1.8;
        const pauseTotal = leaveTail ? nominalTotal : Math.min(nominalTotal, remAfterWalk);
        const restSurface = pickRestKind(
          pauseScene,
          pauseScene.worldSeed + breakIdx * 23.7 + cursor
        );
        const nodeId = `auto_walk_rest_${breakIdx}`;
        const sitPose: Partial<PoseTargets> = {
          stop: 1,
          [restSurface.poseKey]: 1,
          faceViewer: 0.2,
        };

        let pCursor = cursor;
        let putDownStart = pCursor;
        let groundedStart = pCursor;
        let pickUpStart = pCursor + pauseTotal;
        let carriedResume = pCursor + pauseTotal;

        const durScale = clamp(pauseTotal / nominalTotal, 0.35, 1.0);
        if (isCarryingBasket) {
          const placeDur = 0.85 * durScale;
          putDownStart = pCursor;
          result.push({
            tpl: {
              state: CharacterBehaviorState.PLACING_BASKET,
              durationSec: placeDur,
              speedTarget: 0,
              pose: {
                stop: 1,
                crouch: 0.78,
                bendPickup: 0.64,
                lookDown: 0.72,
                faceViewer: 0.14,
              },
              transitionSec: Math.min(0.65, placeDur * 0.75),
              lookMode: 'down',
              headPitch: 0.18,
              exertionDeltaPerSec: -0.02,
              expression: FacialExpression.THOUGHTFUL,
              anchorKind: restSurface.anchorKind,
              anchorAtEnd: true,
              anchorNodeId: nodeId,
              video3Tag: sliceVideo3TagForWalk(
                tpl.video3Tag,
                tStart,
                tEnd,
                pCursor,
                pCursor + placeDur,
                { isPause: true }
              ),
            },
            tStart: pCursor,
            tEnd: pCursor + placeDur,
          });
          pCursor += placeDur;
          groundedStart = pCursor;
        }

        const sitDur = (isCarryingBasket ? 0.95 : 1.05) * durScale;
        result.push({
          tpl: {
            state: CharacterBehaviorState.SITTING,
            durationSec: sitDur,
            speedTarget: 0,
            pose: sitPose,
            transitionSec: sitDur * 0.9,
            lookMode: 'gentle',
            headPitch: 0.04,
            exertionDeltaPerSec: -0.06,
            expression: FacialExpression.THOUGHTFUL,
            ...(isCarryingBasket
              ? {}
              : { anchorKind: restSurface.anchorKind, anchorAtEnd: true }),
            video3Tag: sliceVideo3TagForWalk(
              tpl.video3Tag,
              tStart,
              tEnd,
              pCursor,
              pCursor + sitDur,
              {
                isPause: true,
                ...(isCarryingWater
                  ? { waterGroundFrom: 0, waterGroundTo: 1 }
                  : {}),
              }
            ),
          },
          tStart: pCursor,
          tEnd: pCursor + sitDur,
        });
        pCursor += sitDur;

        const restDur = (isCarryingBasket ? 2.0 : 3.5) * durScale;
        result.push({
          tpl: {
            state: CharacterBehaviorState.RESTING,
            durationSec: restDur,
            speedTarget: 0,
            pose: sitPose,
            transitionSec: 0.4,
            lookMode: 'around',
            headPitch: -0.02,
            exertionDeltaPerSec: -0.1,
            expression: FacialExpression.RELIEVED,
            video3Tag: sliceVideo3TagForWalk(
              tpl.video3Tag,
              tStart,
              tEnd,
              pCursor,
              pCursor + restDur,
              {
                isPause: true,
                ...(isCarryingWater
                  ? { waterGroundFrom: 1, waterGroundTo: 1 }
                  : {}),
              }
            ),
          },
          tStart: pCursor,
          tEnd: pCursor + restDur,
        });
        pCursor += restDur;
        lastSitEndSec = Math.max(lastSitEndSec, pCursor);

        const standDur = (isCarryingBasket ? 0.95 : 1.0) * durScale;
        result.push({
          tpl: {
            state: CharacterBehaviorState.STANDING,
            durationSec: standDur,
            speedTarget: 0,
            pose: { stop: 1, standUp: 0.58, faceViewer: 0.14 },
            transitionSec: standDur * 0.9,
            lookMode: 'horizon',
            headPitch: 0,
            exertionDeltaPerSec: -0.04,
            expression: FacialExpression.DETERMINED,
            video3Tag: sliceVideo3TagForWalk(
              tpl.video3Tag,
              tStart,
              tEnd,
              pCursor,
              pCursor + standDur,
              {
                isPause: true,
                ...(isCarryingWater
                  ? { waterGroundFrom: 1, waterGroundTo: 0 }
                  : {}),
              }
            ),
          },
          tStart: pCursor,
          tEnd: pCursor + standDur,
        });
        pCursor += standDur;

        if (isCarryingBasket) {
          const retrieveDur = Math.max(0.4, cursor + pauseTotal - pCursor);
          pickUpStart = pCursor;
          result.push({
            tpl: {
              state: CharacterBehaviorState.RETRIEVING_BASKET,
              durationSec: retrieveDur,
              speedTarget: 0,
              pose: {
                stop: 1,
                crouch: 0.74,
                bendPickup: 0.62,
                lookDown: 0.58,
                faceViewer: 0.14,
              },
              transitionSec: Math.min(0.65, retrieveDur * 0.8),
              lookMode: 'down',
              headPitch: 0.12,
              exertionDeltaPerSec: -0.02,
              expression: FacialExpression.DETERMINED,
              video3Tag: sliceVideo3TagForWalk(
                tpl.video3Tag,
                tStart,
                tEnd,
                pCursor,
                pCursor + retrieveDur,
                { isPause: true }
              ),
            },
            tStart: pCursor,
            tEnd: pCursor + retrieveDur,
          });
          pCursor += retrieveDur;
          carriedResume = pCursor;

          pendingMeta.basketGroundEvents.push({
            nodeId,
            putDownStartSec: putDownStart,
            groundedStartSec: groundedStart,
            pickUpStartSec: pickUpStart,
            carriedResumeSec: carriedResume,
            worldDistUnits: 0,
            isSeatedRest: true,
          });
        }

        cursor += pauseTotal;
        continuousWalkSec = 0;
        breakIdx++;
        continue;
      }

      if (chosenType === 6 && canTurnBackWalk) {
        // Spontaneous human detour: hesitate -> turn 180° back -> walk back a short stretch -> pause & think 💭 -> turn around & continue
        const stopDur = 0.8;
        const turnBackDur = 0.9;
        const walkBackDur = Math.min(3.4, 2.0 + hash01(rollSeed + 3.1) * 1.35);
        const thinkBackDur = Math.min(3.75, 2.35 + hash01(rollSeed + 7.7) * 1.4);
        const turnForwardDur = 0.9;

        let dCur = cursor;
        result.push({
          tpl: {
            state: CharacterBehaviorState.STOPPING,
            durationSec: stopDur,
            speedTarget: 0,
            pose: { stop: 1, facingDir: 1, faceViewer: 0.14 },
            transitionSec: 0.55,
            lookMode: 'around',
            headPitch: 0,
            exertionDeltaPerSec: -0.02,
            expression: FacialExpression.CURIOUS,
            video3Tag: sliceVideo3TagForWalk(tpl.video3Tag, tStart, tEnd, dCur, dCur + stopDur, { isPause: true }),
          },
          tStart: dCur,
          tEnd: dCur + stopDur,
        });
        dCur += stopDur;

        result.push({
          tpl: {
            state: CharacterBehaviorState.STOPPING,
            durationSec: turnBackDur,
            speedTarget: 0,
            pose: { stop: 1, facingDir: -1, faceViewer: 0.12 },
            transitionSec: turnBackDur * 0.9,
            lookMode: 'around',
            headPitch: 0,
            exertionDeltaPerSec: -0.02,
            expression: FacialExpression.CURIOUS,
            video3Tag: sliceVideo3TagForWalk(tpl.video3Tag, tStart, tEnd, dCur, dCur + turnBackDur, { isPause: true }),
          },
          tStart: dCur,
          tEnd: dCur + turnBackDur,
        });
        dCur += turnBackDur;

        result.push({
          tpl: {
            state: CharacterBehaviorState.SLOW_WALKING,
            durationSec: walkBackDur,
            speedTarget: 0.78,
            pose: { stop: 0, facingDir: -1 },
            transitionSec: Math.min(0.65, walkBackDur * 0.4),
            lookMode: 'scan',
            headPitch: 0.02,
            exertionDeltaPerSec: 0.002,
            expression: FacialExpression.THOUGHTFUL,
            video3Tag: sliceVideo3TagForWalk(tpl.video3Tag, tStart, tEnd, dCur, dCur + walkBackDur, { isPause: true }),
          },
          tStart: dCur,
          tEnd: dCur + walkBackDur,
        });
        dCur += walkBackDur;

        result.push({
          tpl: {
            state: CharacterBehaviorState.THINKING,
            durationSec: thinkBackDur,
            speedTarget: 0,
            pose: { stop: 1, facingDir: -1, chinHand: 0.78, faceViewer: 0.24 },
            transitionSec: 0.65,
            lookMode: 'around',
            headPitch: 0.02,
            exertionDeltaPerSec: -0.06,
            expression: FacialExpression.THOUGHTFUL,
            video3Tag: sliceVideo3TagForWalk(tpl.video3Tag, tStart, tEnd, dCur, dCur + thinkBackDur, { isPause: true }),
          },
          tStart: dCur,
          tEnd: dCur + thinkBackDur,
        });
        dCur += thinkBackDur;

        result.push({
          tpl: {
            state: CharacterBehaviorState.STANDING,
            durationSec: turnForwardDur,
            speedTarget: 0,
            pose: { stop: 1, facingDir: 1, faceViewer: 0.14 },
            transitionSec: turnForwardDur * 0.9,
            lookMode: 'horizon',
            headPitch: 0,
            exertionDeltaPerSec: -0.02,
            expression: FacialExpression.DETERMINED,
            video3Tag: sliceVideo3TagForWalk(tpl.video3Tag, tStart, tEnd, dCur, dCur + turnForwardDur, { isPause: true }),
          },
          tStart: dCur,
          tEnd: dCur + turnForwardDur,
        });
        dCur += turnForwardDur;

        cursor = dCur;
        continuousWalkSec = 0;
        breakIdx++;
        continue;
      }

      if (chosenType === 7 && canQuickGlanceBack) {
        // Quick double-take: pause -> turn around to check behind & think 💭 -> turn forward & continue (<= 4.2s total)
        const preDur = 0.65;
        const backThinkDur = Math.min(2.55, 1.85 + hash01(rollSeed + 5.3) * 0.7);
        const turnFwdDur = 0.75;
        let qCur = cursor;

        result.push({
          tpl: {
            state: CharacterBehaviorState.STOPPING,
            durationSec: preDur,
            speedTarget: 0,
            pose: { stop: 1, facingDir: 1, faceViewer: 0.12 },
            transitionSec: 0.45,
            lookMode: 'around',
            headPitch: 0,
            exertionDeltaPerSec: -0.02,
            expression: FacialExpression.CURIOUS,
            video3Tag: sliceVideo3TagForWalk(tpl.video3Tag, tStart, tEnd, qCur, qCur + preDur, { isPause: true }),
          },
          tStart: qCur,
          tEnd: qCur + preDur,
        });
        qCur += preDur;

        result.push({
          tpl: {
            state: CharacterBehaviorState.THINKING,
            durationSec: backThinkDur,
            speedTarget: 0,
            pose: { stop: 1, facingDir: -1, chinHand: 0.68, faceViewer: 0.22 },
            transitionSec: 0.8,
            lookMode: 'around',
            headPitch: 0.02,
            exertionDeltaPerSec: -0.05,
            expression: FacialExpression.THOUGHTFUL,
            video3Tag: sliceVideo3TagForWalk(tpl.video3Tag, tStart, tEnd, qCur, qCur + backThinkDur, { isPause: true }),
          },
          tStart: qCur,
          tEnd: qCur + backThinkDur,
        });
        qCur += backThinkDur;

        result.push({
          tpl: {
            state: CharacterBehaviorState.STANDING,
            durationSec: turnFwdDur,
            speedTarget: 0,
            pose: { stop: 1, facingDir: 1, faceViewer: 0.12 },
            transitionSec: turnFwdDur * 0.9,
            lookMode: 'horizon',
            headPitch: 0,
            exertionDeltaPerSec: -0.02,
            expression: FacialExpression.DETERMINED,
            video3Tag: sliceVideo3TagForWalk(tpl.video3Tag, tStart, tEnd, qCur, qCur + turnFwdDur, { isPause: true }),
          },
          tStart: qCur,
          tEnd: qCur + turnFwdDur,
        });
        qCur += turnFwdDur;

        cursor = qCur;
        continuousWalkSec = 0;
        breakIdx++;
        continue;
      }

      // Standing / crouching human pause (organic duration 3.85s..5.45s, capped strictly <= 5.5s)
      const desiredPause = chosenType === 3 ? 5.35 : 3.85 + hash01(rollSeed + 9.4) * 1.55;
      const pauseDur = Math.min(desiredPause, remAfterWalk);
      const pauseEnd = cursor + pauseDur;

      if (chosenType === 3 && pauseDur >= 4.2) {
        // Crouch down to inspect trail, tracks, or plants, then stand back up cleanly
        const crouchDur = pauseDur - 1.15;
        result.push({
          tpl: {
            state: CharacterBehaviorState.TRACKING,
            durationSec: crouchDur,
            speedTarget: 0,
            pose: {
              stop: 1,
              crouch: 0.88,
              lookDown: 0.86,
              faceViewer: 0.14,
            },
            transitionSec: Math.min(0.85, crouchDur * 0.45),
            lookMode: 'down',
            headPitch: 0.24,
            exertionDeltaPerSec: -0.04,
            expression: FacialExpression.CURIOUS,
            video3Tag: sliceVideo3TagForWalk(
              tpl.video3Tag,
              tStart,
              tEnd,
              cursor,
              cursor + crouchDur,
              { isPause: true }
            ),
          },
          tStart: cursor,
          tEnd: cursor + crouchDur,
        });
        result.push({
          tpl: {
            state: CharacterBehaviorState.STANDING,
            durationSec: 1.15,
            speedTarget: 0,
            pose: { stop: 1, standUp: 0.58, faceViewer: 0.14 },
            transitionSec: 0.9,
            lookMode: 'horizon',
            headPitch: 0,
            exertionDeltaPerSec: -0.03,
            expression: FacialExpression.DETERMINED,
            video3Tag: sliceVideo3TagForWalk(
              tpl.video3Tag,
              tStart,
              tEnd,
              cursor + crouchDur,
              pauseEnd,
              { isPause: true }
            ),
          },
          tStart: cursor + crouchDur,
          tEnd: pauseEnd,
        });
      } else if (chosenType === 2 && canPluckEatHere) {
        // Stop at a wild fruit tree or berry bush, pluck & eat a fruit (<= 5.15s total stay)
        const snack = pickSnackFruitForScene(
          pauseScene,
          pauseScene.worldSeed + breakIdx * 19.7 + cursor
        );
        const eatNodeId = `auto_walk_eat_${breakIdx}`;
        const scale = Math.min(1, pauseDur / 5.15);
        const spotDur = 0.75 * scale;
        const reachDur = 1.45 * scale;
        const eatDur = Math.max(1.2, pauseDur - spotDur - reachDur);

        const spotEnd = cursor + spotDur;
        result.push({
          tpl: {
            state: CharacterBehaviorState.STOPPING,
            durationSec: spotDur,
            speedTarget: 0,
            pose: { stop: 1, faceViewer: 0.14 },
            transitionSec: Math.min(0.55, spotDur * 0.75),
            lookMode: snack.isBush ? 'down' : 'horizon',
            headPitch: snack.isBush ? 0.18 : -0.14,
            exertionDeltaPerSec: -0.02,
            expression: FacialExpression.CURIOUS,
            anchorKind: snack.anchorKind,
            anchorAtEnd: true,
            anchorFoodKind: snack.foodKind,
            anchorItemCount: 3,
            anchorNodeId: eatNodeId,
            video3Tag: sliceVideo3TagForWalk(
              tpl.video3Tag,
              tStart,
              tEnd,
              cursor,
              spotEnd,
              { isPause: true }
            ),
          },
          tStart: cursor,
          tEnd: spotEnd,
        });

        const reachEnd = spotEnd + reachDur;
        result.push({
          tpl: {
            state: snack.isBush
              ? CharacterBehaviorState.PICKING_BERRIES
              : CharacterBehaviorState.REACHING_BRANCH,
            durationSec: reachDur,
            speedTarget: 0,
            pose: snack.isBush
              ? { stop: 1, crouch: 0.72, bendPickup: 0.24, lookDown: 0.55, faceViewer: 0.14 }
              : { stop: 1, faceViewer: 0.12 },
            transitionSec: Math.min(0.6, reachDur * 0.68),
            lookMode: snack.isBush ? 'down' : 'none',
            headPitch: snack.isBush ? 0.16 : -0.18,
            exertionDeltaPerSec: -0.01,
            expression: FacialExpression.CURIOUS,
            video3Tag: sliceVideo3TagForWalk(
              tpl.video3Tag,
              tStart,
              tEnd,
              spotEnd,
              reachEnd,
              { isPause: true }
            ),
          },
          tStart: spotEnd,
          tEnd: reachEnd,
        });

        pendingMeta.foodEvents.push({
          nodeId: eatNodeId,
          itemIndex: 0,
          foodKind: snack.foodKind,
          targetObject: snack.anchorKind,
          reachStartSec: spotEnd,
          graspSec: reachEnd,
          dropSec: reachEnd + eatDur * 0.76,
          releaseSec: pauseEnd,
          useGroundedBasket: false,
          eatAfterPick: true,
          sourceOffset3D: gatheringTargetFromScreenOffset(
            snack.offset[0],
            snack.offset[1],
            4,
            0.08
          ),
        });

        result.push({
          tpl: {
            state: CharacterBehaviorState.OBSERVING,
            durationSec: eatDur,
            speedTarget: 0,
            pose: { stop: 1, faceViewer: 0.28 },
            transitionSec: 0.55,
            lookMode: 'gentle',
            headPitch: 0.02,
            exertionDeltaPerSec: -0.09,
            expression: FacialExpression.HAPPY,
            video3Tag: sliceVideo3TagForWalk(
              tpl.video3Tag,
              tStart,
              tEnd,
              reachEnd,
              pauseEnd,
              { isPause: true }
            ),
          },
          tStart: reachEnd,
          tEnd: pauseEnd,
        });
      } else if (chosenType === 5) {
        // Stop to wipe brow / catch breath calmly
        const useWipe = settings.wipeSweatEnabled;
        result.push({
          tpl: {
            state: useWipe
              ? CharacterBehaviorState.WIPING_SWEAT
              : CharacterBehaviorState.RECOVERING,
            durationSec: pauseDur,
            speedTarget: 0,
            pose: {
              stop: 1,
              fatigue: 0.45,
              wipeSweat: useWipe ? 0.92 : 0,
              handsOnKnees: useWipe ? 0 : 0.62,
              faceViewer: 0.2,
            },
            transitionSec: Math.min(0.85, pauseDur * 0.45),
            lookMode: 'gentle',
            headPitch: 0.04,
            exertionDeltaPerSec: -0.08,
            expression: FacialExpression.RELIEVED,
            video3Tag: sliceVideo3TagForWalk(
              tpl.video3Tag,
              tStart,
              tEnd,
              cursor,
              pauseEnd,
              { isPause: true }
            ),
          },
          tStart: cursor,
          tEnd: pauseEnd,
        });
      } else if (chosenType === 4) {
        // Stop and gaze across the horizon or watch distant wildlife
        const watchWildlife = breakIdx % 2 === 0;
        result.push({
          tpl: {
            state: CharacterBehaviorState.OBSERVING,
            durationSec: pauseDur,
            speedTarget: 0,
            pose: {
              stop: 1,
              lookHorizon: watchWildlife ? 0.25 : 0.9,
              observeWildlife: watchWildlife ? 0.88 : 0.25,
              faceViewer: 0.16,
            },
            transitionSec: Math.min(0.85, pauseDur * 0.42),
            lookMode: watchWildlife ? 'around' : 'horizon',
            headPitch: -0.04,
            exertionDeltaPerSec: -0.07,
            expression: FacialExpression.CURIOUS,
            video3Tag: sliceVideo3TagForWalk(
              tpl.video3Tag,
              tStart,
              tEnd,
              cursor,
              pauseEnd,
              { isPause: true }
            ),
          },
          tStart: cursor,
          tEnd: pauseEnd,
        });
      } else {
        // Stop to think 💭 & assess route / surroundings
        result.push({
          tpl: {
            state: CharacterBehaviorState.THINKING,
            durationSec: pauseDur,
            speedTarget: 0,
            pose: {
              stop: 1,
              chinHand: 0.8,
              faceViewer: 0.24,
            },
            transitionSec: Math.min(0.8, pauseDur * 0.42),
            lookMode: 'around',
            headPitch: 0.02,
            exertionDeltaPerSec: -0.07,
            expression: FacialExpression.THOUGHTFUL,
            video3Tag: sliceVideo3TagForWalk(
              tpl.video3Tag,
              tStart,
              tEnd,
              cursor,
              pauseEnd,
              { isPause: true }
            ),
          },
          tStart: cursor,
          tEnd: pauseEnd,
        });
      }

      cursor = pauseEnd;
      continuousWalkSec = 0;
      breakIdx++;
    }
  }

  pendingMeta.basketGroundEvents.sort(
    (a, b) => a.putDownStartSec - b.putDownStartSec
  );

  return result;
}

/**
 * Global stay-duration safeguard: guarantees she never remains stationary for more
 * than 6s (capped safely at <= 5.75s) anywhere in the video, smoothly standing and
 * continuing to walk throughout the video while keeping props & seats anchored.
 */
function enforceMaxStationaryStayRule(
  templates: { tpl: SpanTemplate; tStart: number; tEnd: number }[],
  pendingMeta: PendingGatheringMeta
): { tpl: SpanTemplate; tStart: number; tEnd: number }[] {
  const MAX_STAY_SEC = 5.75;
  const CHUNK_STAY_SEC = 5.15;

  const isStayTemplate = (tpl: SpanTemplate): boolean =>
    tpl.speedTarget <= 0.12 && (tpl.pose.stop ?? 0) >= 0.5;

  const hasInteractiveLockOverlap = (startSec: number, endSec: number): boolean =>
    pendingMeta.foodEvents.some(
      (ev) => startSec < ev.releaseSec && endSec > ev.reachStartSec
    ) ||
    pendingMeta.digEvents.some(
      (ev) => startSec < ev.endSec && endSec > ev.startSec
    ) ||
    pendingMeta.diggingStickEvents.some(
      (ev) => startSec < ev.putDownSec && endSec > ev.pickUpStartSec
    ) ||
    pendingMeta.basketGroundEvents.some(
      (ev) =>
        startSec < (ev.leaveAtHome ? ev.groundedStartSec : ev.carriedResumeSec) &&
        endSec > ev.putDownStartSec
    );

  const sanitizeTagForInsertedWalk = (
    tag: Video3SpanTag | undefined,
    origStart: number,
    origEnd: number,
    wStart: number,
    wEnd: number,
    waterDropped?: boolean
  ): Video3SpanTag | undefined => {
    const sliced = sliceVideo3TagForWalk(tag, origStart, origEnd, wStart, wEnd, {
      isPause: true,
      waterGroundFrom: 0,
      waterGroundTo: 0,
    });
    if (!sliced) return undefined;
    const isDropped = waterDropped || (tag?.waterGroundTo ?? 0) >= 0.5;
    return {
      ...sliced,
      ...(isDropped
        ? {
            waterCarried: false,
            heldPropKind:
              sliced.heldPropKind === 'skin_water_container'
                ? 'none'
                : sliced.heldPropKind,
          }
        : {}),
      caveInteriorFrom: 0,
      caveInteriorTo: 0,
      sleepFrom: 0,
      sleepTo: 0,
      wakeEyesFrom: 1,
      wakeEyesTo: 1,
      privacyOccFrom: 0,
      privacyOccTo: 0,
      splash: 0,
      waterDip: 0,
      waterPour: 0,
      waterDrink: 0,
    };
  };

  const result: { tpl: SpanTemplate; tStart: number; tEnd: number }[] = [];
  let idx = 0;

  while (idx < templates.length) {
    const cur = templates[idx];
    if (!isStayTemplate(cur.tpl)) {
      result.push(cur);
      idx++;
      continue;
    }

    // Gather contiguous stationary run
    const runStartIdx = idx;
    let runEndIdx = idx + 1;
    while (runEndIdx < templates.length && isStayTemplate(templates[runEndIdx].tpl)) {
      runEndIdx++;
    }
    const run = templates.slice(runStartIdx, runEndIdx);
    idx = runEndIdx;

    const runStart = run[0].tStart;
    const runEnd = run[run.length - 1].tEnd;
    const runDur = runEnd - runStart;

    const hasWaterBathingRun = run.some(
      (item) =>
        item.tpl.state === CharacterBehaviorState.FILLING_WATER ||
        item.tpl.state === CharacterBehaviorState.RINSING_WATER ||
        item.tpl.state === CharacterBehaviorState.WASHING_BODY ||
        item.tpl.state === CharacterBehaviorState.WASHING_CLOTHES ||
        (item.tpl.video3Tag?.waterPour ?? 0) > 0.1
    );
    const hasSleepWakeShelterRun = run.some(
      (item) =>
        item.tpl.state === CharacterBehaviorState.SLEEPING ||
        item.tpl.state === CharacterBehaviorState.WAKING_STRETCH ||
        item.tpl.state === CharacterBehaviorState.TOSSING_SLEEP
    );

    if (
      runDur <= MAX_STAY_SEC ||
      hasInteractiveLockOverlap(runStart, runEnd) ||
      (hasWaterBathingRun && runDur <= 38.0) ||
      (hasSleepWakeShelterRun && runDur <= 12.5)
    ) {
      result.push(...run);
      continue;
    }

    // Helper: pick template covering time `t` inside `run`
    const findItemAt = (t: number) => {
      for (let r = 0; r < run.length; r++) {
        if (t < run[r].tEnd - 0.001 || r === run.length - 1) {
          return { item: run[r], index: r };
        }
      }
      return { item: run[0], index: 0 };
    };

    let tCursor = runStart;
    let leftInitialAnchor = false;
    let splitIdx = 0;

    while (tCursor < runEnd - 0.03) {
      const remTotal = runEnd - tCursor;

      // If remaining time fits safely inside <= MAX_STAY_SEC, emit remaining slices directly
      if (remTotal <= MAX_STAY_SEC) {
        let localT = tCursor;
        while (localT < runEnd - 0.02) {
          const { item } = findItemAt(localT);
          const sliceEnd = Math.min(runEnd, item.tEnd);
          const sliceDur = sliceEnd - localT;
          if (sliceDur > 0.02) {
            let nextTag = sliceVideo3TagForWalk(
              item.tpl.video3Tag,
              item.tStart,
              item.tEnd,
              localT,
              sliceEnd
            );
            let nextAnchorKind = item.tpl.anchorKind;
            let nextAnchorAtStart = item.tpl.anchorAtStart;
            let nextAnchorAtEnd = item.tpl.anchorAtEnd;

            if (leftInitialAnchor) {
              if (nextTag) {
                nextTag = {
                  ...nextTag,
                  caveInteriorFrom: 0,
                  caveInteriorTo: 0,
                  sleepFrom: 0,
                  sleepTo: 0,
                  wakeEyesFrom: 1,
                  wakeEyesTo: 1,
                  privacyOccFrom: 0,
                  privacyOccTo: 0,
                  waterGroundFrom: nextTag.waterGroundFrom && localT === tCursor ? 0 : nextTag.waterGroundFrom,
                };
              }
              if (localT === tCursor) {
                if ((item.tpl.pose.sitRock ?? 0) > 0.25) {
                  nextAnchorKind = 'rock';
                  nextAnchorAtStart = true;
                  nextAnchorAtEnd = false;
                } else if ((item.tpl.pose.sitLog ?? 0) > 0.25) {
                  nextAnchorKind = 'grooming_log';
                  nextAnchorAtStart = true;
                  nextAnchorAtEnd = false;
                } else if (
                  item.tpl.state === CharacterBehaviorState.FILLING_WATER ||
                  item.tpl.state === CharacterBehaviorState.RINSING_WATER ||
                  item.tpl.state === CharacterBehaviorState.WASHING_BODY ||
                  (item.tpl.video3Tag?.waterDip ?? 0) > 0.1 ||
                  (item.tpl.video3Tag?.waterPour ?? 0) > 0.1 ||
                  (item.tpl.video3Tag?.splash ?? 0) > 0.1
                ) {
                  nextAnchorKind = item.tpl.anchorKind === 'wash_rock' ? 'wash_rock' : 'water_stream';
                  nextAnchorAtStart = true;
                  nextAnchorAtEnd = false;
                } else if (
                  nextAnchorKind === 'campsite_hearth' ||
                  nextAnchorKind === 'wash_rock' ||
                  nextAnchorKind === 'water_stream' ||
                  nextAnchorKind === 'privacy_thicket'
                ) {
                  nextAnchorKind = undefined;
                }
              } else if (
                nextAnchorKind === 'campsite_hearth' ||
                nextAnchorKind === 'wash_rock' ||
                nextAnchorKind === 'water_stream' ||
                nextAnchorKind === 'privacy_thicket'
              ) {
                nextAnchorKind = undefined;
              }
            }

            result.push({
              tpl: {
                ...item.tpl,
                durationSec: sliceDur,
                anchorKind: nextAnchorKind,
                anchorAtStart: nextAnchorAtStart,
                anchorAtEnd: nextAnchorAtEnd,
                anchorNodeId: localT === tCursor && leftInitialAnchor ? `${item.tpl.anchorNodeId ?? 'stay'}_s${splitIdx}` : item.tpl.anchorNodeId,
                video3Tag: nextTag,
              },
              tStart: localT,
              tEnd: sliceEnd,
            });
          }
          localT = sliceEnd;
        }
        tCursor = runEnd;
        break;
      }

      // Emit stay chunk up to CHUNK_STAY_SEC
      let chunkTargetEnd = Math.min(runEnd, tCursor + CHUNK_STAY_SEC);
      const splitStayItem = findItemAt(chunkTargetEnd).item;
      if (
        chunkTargetEnd < runEnd - 0.02 &&
        splitStayItem.tStart < chunkTargetEnd - 0.02 &&
        splitStayItem.tEnd > chunkTargetEnd + 0.02 &&
        splitStayItem.tEnd - splitStayItem.tStart <= 3.0 &&
        ((splitStayItem.tpl.video3Tag?.waterGroundFrom ?? 0) !==
          (splitStayItem.tpl.video3Tag?.waterGroundTo ?? 0) ||
          splitStayItem.tpl.video3Tag?.armIKMode === 'water_pickup')
      ) {
        chunkTargetEnd = Math.min(runEnd, splitStayItem.tEnd);
      }
      let localT = tCursor;
      while (localT < chunkTargetEnd - 0.02) {
        const { item } = findItemAt(localT);
        const sliceEnd = Math.min(chunkTargetEnd, item.tEnd);
        const sliceDur = sliceEnd - localT;
        if (sliceDur > 0.02) {
          let nextTag = sliceVideo3TagForWalk(
            item.tpl.video3Tag,
            item.tStart,
            item.tEnd,
            localT,
            sliceEnd
          );
          let nextAnchorKind = item.tpl.anchorKind;
          let nextAnchorAtStart = item.tpl.anchorAtStart;
          let nextAnchorAtEnd = item.tpl.anchorAtEnd;

          if (leftInitialAnchor) {
            if (nextTag) {
              nextTag = {
                ...nextTag,
                caveInteriorFrom: 0,
                caveInteriorTo: 0,
                sleepFrom: 0,
                sleepTo: 0,
                wakeEyesFrom: 1,
                wakeEyesTo: 1,
                privacyOccFrom: 0,
                privacyOccTo: 0,
                waterGroundFrom: nextTag.waterGroundFrom && localT === tCursor ? 0 : nextTag.waterGroundFrom,
              };
            }
            if (localT === tCursor) {
              if ((item.tpl.pose.sitRock ?? 0) > 0.25) {
                nextAnchorKind = 'rock';
                nextAnchorAtStart = true;
                nextAnchorAtEnd = false;
              } else if ((item.tpl.pose.sitLog ?? 0) > 0.25) {
                nextAnchorKind = 'grooming_log';
                nextAnchorAtStart = true;
                nextAnchorAtEnd = false;
              } else if (
                item.tpl.state === CharacterBehaviorState.FILLING_WATER ||
                item.tpl.state === CharacterBehaviorState.RINSING_WATER ||
                item.tpl.state === CharacterBehaviorState.WASHING_BODY ||
                (item.tpl.video3Tag?.waterDip ?? 0) > 0.1 ||
                (item.tpl.video3Tag?.waterPour ?? 0) > 0.1 ||
                (item.tpl.video3Tag?.splash ?? 0) > 0.1
              ) {
                nextAnchorKind = item.tpl.anchorKind === 'wash_rock' ? 'wash_rock' : 'water_stream';
                nextAnchorAtStart = true;
                nextAnchorAtEnd = false;
              } else if (
                nextAnchorKind === 'campsite_hearth' ||
                nextAnchorKind === 'wash_rock' ||
                nextAnchorKind === 'water_stream' ||
                nextAnchorKind === 'privacy_thicket'
              ) {
                nextAnchorKind = undefined;
              }
            } else if (
              nextAnchorKind === 'campsite_hearth' ||
              nextAnchorKind === 'wash_rock' ||
              nextAnchorKind === 'water_stream' ||
              nextAnchorKind === 'privacy_thicket'
            ) {
              nextAnchorKind = undefined;
            }
          }

          result.push({
            tpl: {
              ...item.tpl,
              durationSec: sliceDur,
              anchorKind: nextAnchorKind,
              anchorAtStart: nextAnchorAtStart,
              anchorAtEnd: nextAnchorAtEnd,
              anchorNodeId: localT === tCursor && leftInitialAnchor ? `${item.tpl.anchorNodeId ?? 'stay'}_s${splitIdx}` : item.tpl.anchorNodeId,
              video3Tag: nextTag,
            },
            tStart: localT,
            tEnd: sliceEnd,
          });
        }
        localT = sliceEnd;
      }

      tCursor = chunkTargetEnd;
      const remAfterStay = runEnd - tCursor;
      if (remAfterStay <= 0.03) break;

      // Insert smooth continuing walk so she never stays >6s (pace in-place around camp runs so camps & children stay on screen)
      const walkDur =
        remAfterStay <= 4.6
          ? remAfterStay
          : Math.min(3.8, Math.max(2.6, remAfterStay * 0.36));
      const walkEnd = Math.min(runEnd, tCursor + walkDur);
      const refItem = findItemAt(tCursor).item;
      let waterDroppedAtWalk = (refItem.tpl.video3Tag?.waterGroundTo ?? 0) >= 0.5;
      for (const r of run) {
        if (r.tStart >= tCursor - 0.002) break;
        const vt = r.tpl.video3Tag;
        if (!vt) continue;
        if ((vt.waterGroundTo ?? 0) >= 0.5) {
          waterDroppedAtWalk = true;
        } else if ((vt.waterGroundFrom ?? 0) >= 0.5 && (vt.waterGroundTo ?? 0) < 0.5) {
          waterDroppedAtWalk = false;
        } else if (
          vt.waterCarried ||
          vt.heldPropKind === 'skin_water_container'
        ) {
          waterDroppedAtWalk = false;
        }
      }
      const isCampStayRun = run.some(
        (item) =>
          item.tpl.anchorKind === 'campsite_hearth' ||
          item.tpl.anchorKind === 'primitive_shelter' ||
          (item.tpl.pose.sitCampfire ?? 0) > 0.2 ||
          (item.tpl.pose.shelter ?? 0) > 0.2 ||
          (item.tpl.video3Tag?.communityPreset !== undefined &&
            item.tpl.video3Tag.communityPreset !== 'none')
      );

      const emitMaxStayWalk = (wStart: number, wEnd: number, dir: number) => {
        const wDur = wEnd - wStart;
        if (wDur <= 0.02) return;
        result.push({
          tpl: {
            state: CharacterBehaviorState.WALKING,
            durationSec: wDur,
            speedTarget: isCampStayRun ? 0.56 : 0.84,
            pose: { stop: 0, faceViewer: 0.08, facingDir: dir },
            transitionSec: Math.min(0.7, wDur * 0.45),
            lookMode: 'around',
            headPitch: 0,
            exertionDeltaPerSec: -0.02,
            expression: refItem.tpl.expression ?? FacialExpression.DETERMINED,
            video3Tag: sanitizeTagForInsertedWalk(
              refItem.tpl.video3Tag,
              refItem.tStart,
              refItem.tEnd,
              wStart,
              wEnd,
              waterDroppedAtWalk
            ),
          },
          tStart: wStart,
          tEnd: wEnd,
        });
      };

      if (isCampStayRun && walkEnd - tCursor >= 1.6) {
        const wMid = tCursor + (walkEnd - tCursor) * 0.48;
        emitMaxStayWalk(tCursor, wMid, 1);
        emitMaxStayWalk(wMid, walkEnd, -1);
      } else {
        emitMaxStayWalk(tCursor, walkEnd, refItem.tpl.pose.facingDir ?? 1);
      }

      tCursor = walkEnd;
      leftInitialAnchor = true;
      splitIdx++;
    }
  }

  return result;
}

/**
 * Global sitting spacing safeguard: guarantees at least 60 seconds (1 minute) always
 * elapses between the end of any sitting session and the start of the next sitting session.
 * Contiguous sitting spans with no intervening non-sitting span belong to one sitting session;
 * any subsequent sitting session starting < 60s later is converted cleanly to upright standing
 * while keeping camp elders/children/fire and upper-body actions intact.
 */
function enforceMinSittingIntervalRule(
  templates: { tpl: SpanTemplate; tStart: number; tEnd: number }[]
): { tpl: SpanTemplate; tStart: number; tEnd: number }[] {
  const MIN_BETWEEN_SITS_SEC = 60.0;

  const isSittingTemplate = (tpl: SpanTemplate): boolean =>
    tpl.state === CharacterBehaviorState.SITTING ||
    (tpl.pose.sitRock ?? 0) > 0.25 ||
    (tpl.pose.sitLog ?? 0) > 0.25 ||
    (tpl.pose.restTree ?? 0) > 0.25 ||
    (tpl.pose.sitGround ?? 0) > 0.25 ||
    (tpl.pose.sitCampfire ?? 0) > 0.25;

  const toStandingTemplate = (tpl: SpanTemplate): SpanTemplate => ({
    ...tpl,
    state:
      tpl.state === CharacterBehaviorState.SITTING
        ? CharacterBehaviorState.STANDING
        : tpl.state,
    pose: {
      ...tpl.pose,
      stop: 1,
      sitRock: 0,
      sitLog: 0,
      restTree: 0,
      sitGround: 0,
      sitCampfire: 0,
    },
    anchorKind:
      tpl.anchorKind === 'rock' ||
      tpl.anchorKind === 'log' ||
      tpl.anchorKind === 'tree' ||
      tpl.anchorKind === 'grooming_log'
        ? undefined
        : tpl.anchorKind,
    anchorAtStart:
      tpl.anchorKind === 'rock' ||
      tpl.anchorKind === 'log' ||
      tpl.anchorKind === 'tree' ||
      tpl.anchorKind === 'grooming_log'
        ? false
        : tpl.anchorAtStart,
    anchorAtEnd:
      tpl.anchorKind === 'rock' ||
      tpl.anchorKind === 'log' ||
      tpl.anchorKind === 'tree' ||
      tpl.anchorKind === 'grooming_log'
        ? false
        : tpl.anchorAtEnd,
  });

  const result: { tpl: SpanTemplate; tStart: number; tEnd: number }[] = [];
  let lastSitEndSec = -Infinity;
  let i = 0;

  while (i < templates.length) {
    const item = templates[i];
    if (!isSittingTemplate(item.tpl)) {
      result.push(item);
      i++;
      continue;
    }

    // Group contiguous sitting templates into a single sitting session
    const sessionStart = item.tStart;
    let sessionEnd = item.tEnd;
    let j = i + 1;
    while (j < templates.length && isSittingTemplate(templates[j].tpl)) {
      sessionEnd = Math.max(sessionEnd, templates[j].tEnd);
      j++;
    }

    const isIntentionalActionSit = templates
      .slice(i, j)
      .some(
        (item) =>
          item.tpl.state === CharacterBehaviorState.WASHING_BODY ||
          item.tpl.state === CharacterBehaviorState.RINSING_WATER ||
          item.tpl.state === CharacterBehaviorState.WASHING_CLOTHES ||
          item.tpl.state === CharacterBehaviorState.GROOMING_HAIR ||
          item.tpl.state === CharacterBehaviorState.CLEANING_TEETH ||
          item.tpl.state === CharacterBehaviorState.SOCIAL_CAMP ||
          item.tpl.state === CharacterBehaviorState.CRAMP_PAIN ||
          (item.tpl.video3Tag?.waterPour ?? 0) > 0.05 ||
          (item.tpl.video3Tag?.waterGroundTo ?? 0) > 0.5
      );

    const canSitInSession =
      isIntentionalActionSit || sessionStart - lastSitEndSec >= MIN_BETWEEN_SITS_SEC;
    if (canSitInSession) {
      for (let k = i; k < j; k++) {
        result.push(templates[k]);
      }
      if (!isIntentionalActionSit) {
        lastSitEndSec = sessionEnd;
      }
    } else {
      for (let k = i; k < j; k++) {
        result.push({
          ...templates[k],
          tpl: toStandingTemplate(templates[k].tpl),
        });
      }
    }

    i = j;
  }

  return result;
}

function compileBehaviorTimeline(scenes: SceneConfig[]): CompiledBehaviorTimeline {
  const totalDurationSec = Math.max(
    0.1,
    scenes.reduce((acc, s) => acc + s.durationSec, 0)
  );
  const settings: CharacterActivitySettings =
    scenes[0]?.activitySettings ?? DEFAULT_CHARACTER_ACTIVITY_SETTINGS;
  const settingsSig = `${settings.walkDurationSec}:${settings.restDurationSec}:${settings.fatigueEnabled ? 1 : 0}:${settings.gradualSlowdownEnabled ? 1 : 0}:${settings.heavyBreathingEnabled ? 1 : 0}:${settings.wipeSweatEnabled ? 1 : 0}:${settings.sittingEnabled ? 1 : 0}:${settings.standAndContinueEnabled ? 1 : 0}:${settings.breathingEnabled ? 1 : 0}`;
  const signature = `${settingsSig}||${scenes
    .map(
      (s) =>
        `${s.id}:${s.environment}:${s.durationSec}:${s.actionMode}:${s.expression}:${s.cameraFraming}:${s.weather}:${s.timeOfDay}:${s.manualActionOnly ? 1 : 0}:${s.prop}:${s.gathering?.reusableActionId ?? ''}:${s.gathering?.foodKind ?? ''}:${s.gathering?.itemCount ?? 0}:${s.video3Meta?.zone ?? ''}:${s.video3Meta?.shotRole ?? ''}:${s.video3Meta?.educationalVisual ?? ''}`
    )
    .join('|')}`;

  const isManualPreview = Boolean(scenes.length === 1 && scenes[0]?.manualActionOnly);
  const usesVideo5 = scenes.some(
    (s) =>
      s.id.includes('v5_') ||
      s.video3Meta?.episodeTag === 'video5' ||
      s.actionMode === ActionMode.PREGNANT_WALK_REST ||
      s.actionMode === ActionMode.CHILDBIRTH_SUPPORT ||
      s.actionMode === ActionMode.CARE_NEWBORN ||
      s.actionMode === ActionMode.CARRY_BABY_SLING ||
      typeof s.video3Meta?.pregnancyBelly === 'number' ||
      (s.video3Meta?.babyCareMode !== undefined &&
        s.video3Meta.babyCareMode !== 'none')
  );
  const usesVideo4 =
    !usesVideo5 &&
    scenes.some((s) => s.id.includes('v4_') || s.video3Meta?.episodeTag === 'video4');
  const usesVideo3 = !usesVideo4 && !usesVideo5 && scenes.some((s) => isVideo3ActionMode(s.actionMode));
  const usesGathering = scenes.some(
    (s) => s.gathering !== undefined || isGatheringActionMode(s.actionMode)
  );

  let templates: { tpl: SpanTemplate; tStart: number; tEnd: number }[] = [];
  let pendingMeta: PendingGatheringMeta = createEmptyPendingMeta();

  if (usesVideo5) {
    const res = buildVideo5PregnancySpans(scenes);
    templates = res.templates;
    pendingMeta = res.pendingMeta;
  } else if (usesVideo4) {
    const res = buildVideo4PeriodJourneySpans(scenes);
    templates = res.templates;
    pendingMeta = res.pendingMeta;
  } else if (usesVideo3) {
    const res = buildVideo3JourneySpans(scenes);
    templates = res.templates;
    pendingMeta = res.pendingMeta;
  } else if (usesGathering) {
    const res = buildGatheringJourneySpans(scenes);
    templates = res.templates;
    pendingMeta = res.pendingMeta;
  } else if (isManualPreview) {
    const res = buildManualActionPreviewJourney(scenes[0], totalDurationSec, settings);
    templates = res.templates;
    pendingMeta = res.pendingMeta;
  } else {
    const res = buildManualTimedJourney(scenes, totalDurationSec, settings);
    templates = res.templates;
    pendingMeta = res.pendingMeta;
  }

  if (!usesVideo5) {
    templates = enforceMaxContinuousWalkRule(
      templates,
      scenes,
      pendingMeta,
      settings
    );
  }
  if (!usesVideo4 && !usesVideo5) {
    templates = enforceMaxStationaryStayRule(templates, pendingMeta);
    templates = enforceMinSittingIntervalRule(templates);
  }

  // Convert templates to fully integrated BehaviorSpans with C1 continuity
  const spans: BehaviorSpan[] = [];
  const propAnchors: BehaviorPropAnchor[] = [];
  const nodeDistMap = new Map<string, number>();
  let lastHomePropAnchor: BehaviorPropAnchor | null = null;

  const startSeated =
    isManualPreview &&
    scenes[0]?.actionMode === ActionMode.STAND_UP_RESUME &&
    templates.length > 0;
  const startsStanding =
    templates.length > 0 && (templates[0].tpl.pose.stop ?? 0) >= 0.99;
  let prevPose =
    startSeated || startsStanding
      ? poseFromPartial(templates[0].tpl.pose)
      : zeroPose();
  let prevSpeed = startsStanding ? 0 : (templates[0]?.tpl.speedTarget ?? 0.94);
  let prevDist = 0;
  let prevStride = 0;
  let prevBreath = 0;
  let prevExertion = 0.08;
  let prevHeadPitch = startsStanding ? (templates[0].tpl.headPitch ?? 0) : 0;
  let prevExpr = templates[0]?.tpl.expression ?? scenes[0]?.expression ?? FacialExpression.DETERMINED;

  for (let i = 0; i < templates.length; i++) {
    const { tpl, tStart, tEnd } = templates[i];
    const dur = Math.max(0.05, tEnd - tStart);
    const { scene, index: sceneIndex } = findSceneAtTime(
      scenes,
      (tStart + tEnd) * 0.5
    );

    const toPose = poseFromPartial(tpl.pose);
    const maxExertion = settings.heavyBreathingEnabled ? 1.0 : 0.16;
    const nextExertion = clamp(
      prevExertion + (tpl.exertionDeltaPerSec ?? -0.025) * dur,
      0.05,
      maxExertion
    );

    const breathRateFrom = settings.breathingEnabled
      ? lerp(1.85, 4.75, prevExertion)
      : 0;
    const breathRateTo = settings.breathingEnabled
      ? lerp(1.85, 4.75, nextExertion)
      : 0;
    const breathDepthFrom = settings.breathingEnabled
      ? lerp(0.95, 2.55, prevExertion)
      : 0;
    const breathDepthTo = settings.breathingEnabled
      ? lerp(0.95, 2.55, nextExertion)
      : 0;

    const transitionSec = Math.min(
      dur * 0.92,
      tpl.transitionSec ?? 0.9
    );

    let propAnchor: BehaviorPropAnchor | undefined;
    if (tpl.anchorKind) {
      if (tpl.anchorNodeId) {
        nodeDistMap.set(tpl.anchorNodeId, prevDist);
      }
      propAnchor = {
        id: `anchor_${i}_${tpl.anchorKind}`,
        kind: tpl.anchorKind,
        worldDistUnits: prevDist,
        biome: scene.environment,
        seed: scene.worldSeed + i * 13.7,
        direction: scene.direction,
        foodKind: tpl.anchorFoodKind,
        itemCount: tpl.anchorItemCount,
        gatherNodeId: tpl.anchorNodeId,
        zone: scene.video3Meta?.zone,
        sceneIndex,
        communityPreset: tpl.anchorCommunityPreset,
        communityPresetTimeline:
          tpl.anchorCommunityPreset && tpl.anchorCommunityPreset !== 'none'
            ? [{ fromSec: tStart, preset: tpl.anchorCommunityPreset }]
            : undefined,
        birthCarePhase: tpl.anchorBirthCarePhase,
        spotQuality: tpl.anchorSpotQuality,
        surfaceHeightUnits:
          tpl.anchorKind === 'rock' || tpl.anchorKind === 'wash_rock'
            ? 22
            : tpl.anchorKind === 'log' || tpl.anchorKind === 'grooming_log'
              ? 18
              : tpl.anchorKind === 'tree' || tpl.anchorKind === 'ground' || tpl.anchorKind === 'campfire'
                ? 0
                : undefined,
      };
      propAnchors.push(propAnchor);
      if (
        tpl.anchorKind === 'primitive_shelter' ||
        tpl.anchorKind === 'campsite_hearth' ||
        tpl.anchorKind === 'shelter' ||
        tpl.anchorKind === 'cave_home'
      ) {
        lastHomePropAnchor = propAnchor;
      }
    } else if (
      tpl.reuseHomePreset &&
      tpl.reuseHomePreset !== 'none' &&
      lastHomePropAnchor
    ) {
      const timeline = lastHomePropAnchor.communityPresetTimeline ?? [];
      if (
        timeline.length === 0 &&
        lastHomePropAnchor.communityPreset &&
        lastHomePropAnchor.communityPreset !== 'none'
      ) {
        timeline.push({ fromSec: 0, preset: lastHomePropAnchor.communityPreset });
      }
      const prevEntry = timeline[timeline.length - 1];
      if (!prevEntry || prevEntry.preset !== tpl.reuseHomePreset) {
        timeline.push({ fromSec: tStart, preset: tpl.reuseHomePreset });
      }
      lastHomePropAnchor.communityPresetTimeline = timeline;
    }

    const spanExpr = tpl.expression ?? scene.expression;
    const span: BehaviorSpan = {
      id: `bspan_${i}_${tpl.state}`,
      state: tpl.state,
      startSec: tStart,
      endSec: tEnd,
      sceneIndex,
      scene,
      startDistUnits: prevDist,
      endDistUnits: prevDist,
      startStridePhase: prevStride,
      endStridePhase: prevStride,
      startBreathPhase: prevBreath,
      endBreathPhase: prevBreath,
      samples: [],
      startExertion: prevExertion,
      endExertion: nextExertion,
      speedStart: prevSpeed,
      speedEnd: tpl.speedTarget,
      fromPose: prevPose,
      toPose,
      transitionSec,
      lookMode: tpl.lookMode ?? 'gentle',
      headPitchFrom: prevHeadPitch,
      headPitchTo: tpl.headPitch ?? 0,
      breathRateFrom,
      breathRateTo,
      breathDepthFrom,
      breathDepthTo,
      expression: spanExpr,
      prevExpression: prevExpr,
      propAnchor,
      video3Tag: tpl.video3Tag,
    };
    prevExpr = spanExpr;

    integrateSpanKinematics(span);
    if (propAnchor && tpl.anchorAtEnd) {
      propAnchor.worldDistUnits = span.endDistUnits;
      if (tpl.anchorNodeId) {
        nodeDistMap.set(tpl.anchorNodeId, span.endDistUnits);
      }
    }
    spans.push(span);

    prevPose = toPose;
    prevSpeed = tpl.speedTarget;
    prevDist = span.endDistUnits;
    prevStride = span.endStridePhase;
    prevBreath = span.endBreathPhase;
    prevExertion = nextExertion;
    prevHeadPitch = tpl.headPitch ?? 0;
  }

  // Patch worldDistUnits on digEvents / basketGroundEvents / diggingStickEvents to exact stopped character position
  for (const ev of pendingMeta.digEvents) {
    const exactDist = nodeDistMap.get(ev.nodeId);
    if (exactDist !== undefined) ev.worldDistUnits = exactDist;
  }
  for (const ev of pendingMeta.basketGroundEvents) {
    const matchingSpan =
      spans.find((sp) => Math.abs(sp.endSec - ev.groundedStartSec) < 0.03) ??
      spans.find(
        (sp) =>
          ev.putDownStartSec >= sp.startSec - 0.03 &&
          ev.putDownStartSec < sp.endSec + 0.03
      );
    if (matchingSpan) {
      ev.facingDir = (matchingSpan.toPose.facingDir ?? 1) >= 0 ? 1 : -1;
      ev.sceneIndex = matchingSpan.sceneIndex;
      ev.zone = matchingSpan.scene.video3Meta?.zone;
      if (ev.leaveAtHome) {
        ev.worldDistUnits =
          matchingSpan.endDistUnits + ev.facingDir * ((17.7 * 6) / 580);
      }
    }
    if (!ev.leaveAtHome) {
      const exactDist = nodeDistMap.get(ev.nodeId);
      if (exactDist !== undefined) {
        ev.worldDistUnits = exactDist;
      } else if (matchingSpan) {
        ev.worldDistUnits = matchingSpan.endDistUnits;
      }
    }
  }
  for (const ev of pendingMeta.diggingStickEvents) {
    const exactDist = nodeDistMap.get(ev.nodeId);
    if (exactDist !== undefined) ev.worldDistUnits = exactDist;
  }
  for (const ev of pendingMeta.caveHomeEvents) {
    const exactDist = nodeDistMap.get(ev.nodeId);
    if (exactDist !== undefined) ev.worldDistUnits = exactDist;
  }

  const waterGroundEvents: WaterVesselGroundEvent[] = [];
  const isSkinSpan = (s: BehaviorSpan) =>
    s.video3Tag?.heldPropKind === 'skin_water_container' ||
    (s.scene.prop === PropType.SKIN_WATER_CONTAINER && s.video3Tag?.heldPropKind === undefined);
  const isGourdSpan = (s: BehaviorSpan) =>
    Boolean(s.video3Tag?.waterCarried) ||
    (s.scene.prop === PropType.WATER_CONTAINER && s.video3Tag?.waterCarried !== false);

  for (let i = 0; i < spans.length; i++) {
    const sp = spans[i];
    const v3 = sp.video3Tag;
    if (!v3 || (v3.waterGroundTo ?? 0) < 0.85) continue;
    const skin = isSkinSpan(sp);
    const gourd = !skin && isGourdSpan(sp);
    if (!skin && !gourd) continue;
    const kind: 'gourd' | 'skin_pouch' = skin ? 'skin_pouch' : 'gourd';

    const next = spans[i + 1];
    const nextDrawsDirectly =
      next &&
      (skin ? isSkinSpan(next) : isGourdSpan(next)) &&
      (next.video3Tag?.waterGroundFrom ?? 0) >= 0.85;
    if (nextDrawsDirectly) continue;

    let pickUpStartSec = Infinity;
    for (let j = i + 1; j < spans.length; j++) {
      const cand = spans[j];
      const candMatchesKind = skin ? isSkinSpan(cand) : isGourdSpan(cand);
      if (!candMatchesKind) continue;
      if (
        (cand.video3Tag?.waterGroundFrom ?? 0) >= 0.5 &&
        Math.abs(cand.startDistUnits - sp.endDistUnits) < 0.6
      ) {
        pickUpStartSec = cand.startSec;
        break;
      }
    }

    const facingDir = (sp.toPose.facingDir ?? 1) >= 0 ? 1 : -1;
    const restDxUnits = facingDir * ((24 * 6) / 580);
    waterGroundEvents.push({
      id: `wg_${i}_${kind}`,
      kind,
      putDownStartSec: sp.startSec,
      groundedStartSec: sp.endSec,
      pickUpStartSec,
      worldDistUnits: sp.endDistUnits + restDxUnits,
      fillLevel: clamp(v3.waterFillTo ?? v3.waterFillFrom ?? 0, 0, 1),
      sceneIndex: sp.sceneIndex,
      zone: sp.scene.video3Meta?.zone,
      facingDir,
    });
  }

  waterGroundEvents.sort((a, b) => a.groundedStartSec - b.groundedStartSec);
  pendingMeta.basketGroundEvents.sort((a, b) => a.putDownStartSec - b.putDownStartSec);

  let video4CamKeyframes: Video4CamKeyframe[] | undefined;
  let camKeyframeStepSec: number | undefined;
  if (usesVideo5) {
    const v5Cam = buildVideo5CameraKeyframes(spans, totalDurationSec);
    video4CamKeyframes = v5Cam.keyframes;
    camKeyframeStepSec = v5Cam.stepSec;
  } else if (usesVideo4) {
    video4CamKeyframes = buildVideo4FiveSecCameraKeyframes(spans, totalDurationSec);
    camKeyframeStepSec = 5.0;
  }

  return {
    spans,
    propAnchors,
    foodEvents: pendingMeta.foodEvents,
    digEvents: pendingMeta.digEvents,
    basketGroundEvents: pendingMeta.basketGroundEvents,
    diggingStickEvents: pendingMeta.diggingStickEvents,
    showcaseEvents: pendingMeta.showcaseEvents,
    doubtEvents: pendingMeta.doubtEvents,
    caveHomeEvents: pendingMeta.caveHomeEvents,
    spearPickupEvents: pendingMeta.spearPickupEvents,
    waterGroundEvents,
    totalDurationSec,
    signature,
    isVideo4: usesVideo4,
    isVideo5: usesVideo5,
    camKeyframeStepSec,
    video4CamKeyframes,
  };
}

const timelineCache = new WeakMap<SceneConfig[], CompiledBehaviorTimeline>();

export function getCompiledBehaviorTimeline(
  scenes: SceneConfig[]
): CompiledBehaviorTimeline {
  const cached = timelineCache.get(scenes);
  if (cached) {
    return cached;
  }
  const compiled = compileBehaviorTimeline(scenes);
  timelineCache.set(scenes, compiled);
  return compiled;
}

function findSpanIndexAtTime(
  spans: BehaviorSpan[],
  t: number
): number {
  let lo = 0;
  let hi = spans.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (spans[mid].endSec <= t) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}

function sampleSpanCameraEnvelope(
  s: BehaviorSpan,
  spanIdx: number,
  localT: number
): { zoomMul: number; panXBias: number; panYBias: number } {
  const dur = Math.max(0.001, s.endSec - s.startSec);
  const frac = clamp(localT / dur, 0, 1);
  const ease = smoothstep(0, 1, frac);
  const v3 = s.video3Tag;
  const sweepDir = spanIdx % 2 === 0 ? 1 : -1;
  const contWaveA = Math.sin(localT * 0.46 + spanIdx * 1.65);
  const contWaveB = Math.cos(localT * 0.29 + spanIdx * 0.9);
  if (v3 && (v3.camZoomFrom !== undefined || v3.camZoomTo !== undefined || v3.camPanXOverride !== undefined)) {
    const baseZoom = lerp(v3.camZoomFrom ?? 1.0, v3.camZoomTo ?? v3.camZoomFrom ?? 1.0, ease);
    return {
      zoomMul: baseZoom + contWaveA * 0.032,
      panXBias: (v3.camPanXOverride ?? Math.sin(frac * Math.PI * 1.4) * 0.035 * sweepDir) + contWaveB * 0.015,
      panYBias: Math.sin(frac * Math.PI * 1.2) * 0.014,
    };
  }
  const moving = s.toPose.stop < 0.58 && (s.speedStart > 0.08 || s.speedEnd > 0.08);
  const isSleep = (s.video3Tag?.sleepFrom ?? 0) > 0.4 || (s.video3Tag?.sleepTo ?? 0) > 0.4;
  const isLowAction =
    s.toPose.kneel > 0.35 ||
    s.toPose.crouch > 0.35 ||
    (s.video3Tag?.waterDip ?? 0) > 0.2 ||
    (s.video3Tag?.waterPour ?? 0) > 0.2 ||
    s.toPose.sitRock > 0.35 ||
    s.toPose.sitLog > 0.35;

  if (isSleep) {
    return {
      zoomMul: lerp(0.92, 1.18, ease) + contWaveA * 0.038,
      panXBias: lerp(-0.042, 0.044, ease) * sweepDir,
      panYBias: lerp(-0.026, 0.022, ease),
    };
  }

  if (moving) {
    // Expressive tracking dolly: alternating lead sweep, crane lift/dip, and dynamic push-pull cadence
    return {
      zoomMul: 0.96 + Math.sin(frac * Math.PI) * 0.14 + contWaveA * 0.055,
      panXBias: (0.024 + Math.sin(frac * Math.PI * 1.5) * 0.046) * sweepDir + contWaveB * 0.016,
      panYBias: -0.015 + Math.cos(frac * Math.PI * 1.3 + spanIdx) * 0.024,
    };
  }

  if (s.state === CharacterBehaviorState.OBSERVING) {
    return {
      zoomMul: lerp(1.14, 0.86, ease) + contWaveA * 0.042,
      panXBias: lerp(0.038, -0.072, ease) * sweepDir,
      panYBias: lerp(0.016, -0.038, ease),
    };
  }

  if (s.state === CharacterBehaviorState.THINKING) {
    return {
      zoomMul: lerp(0.95, 1.24, ease) + contWaveA * 0.038,
      panXBias: lerp(0.036, -0.048, ease) * sweepDir,
      panYBias: lerp(-0.012, 0.028, ease),
    };
  }

  if (
    s.state === CharacterBehaviorState.FILLING_WATER ||
    s.state === CharacterBehaviorState.RINSING_WATER ||
    s.state === CharacterBehaviorState.WASHING_BODY ||
    s.state === CharacterBehaviorState.EXAMINING_MATERIALS ||
    s.state === CharacterBehaviorState.PICKING_FRUIT ||
    s.state === CharacterBehaviorState.PICKING_BERRIES ||
    s.state === CharacterBehaviorState.PICKING_NUTS ||
    s.state === CharacterBehaviorState.KNEELING_DIGGING ||
    s.state === CharacterBehaviorState.COLLECTING_DUG_NUTS ||
    s.state === CharacterBehaviorState.COLLECTING_DUG_TUBERS
  ) {
    return {
      zoomMul: lerp(0.96, 1.26, ease) + Math.sin(frac * Math.PI) * 0.06,
      panXBias: lerp(0.04, -0.044, ease) * sweepDir + contWaveB * 0.014,
      panYBias: isLowAction ? lerp(-0.012, 0.036, ease) : lerp(0.0, 0.026, ease),
    };
  }

  if (
    s.state === CharacterBehaviorState.GROOMING_HAIR ||
    s.state === CharacterBehaviorState.CLEANING_TEETH ||
    s.state === CharacterBehaviorState.SOCIAL_CAMP
  ) {
    return {
      zoomMul: lerp(0.98, 1.22, ease) + Math.sin(frac * Math.PI) * 0.05,
      panXBias: (Math.sin(frac * Math.PI * 1.6) * 0.056 - 0.01) * sweepDir,
      panYBias: lerp(-0.008, 0.024, ease),
    };
  }

  // Stationary / teaching / praying / interacting: rich Steadicam sweep so no static scene feels dead
  return {
    zoomMul: lerp(0.94, 1.22, ease) + contWaveA * 0.052,
    panXBias: lerp(-0.046, 0.054, ease) * sweepDir + contWaveB * 0.022,
    panYBias: isLowAction ? lerp(-0.012, 0.032, ease) : lerp(-0.026, 0.022, ease),
  };
}

interface SpanArmIKSample {
  rightArmTarget: Vec3Target | null;
  rightArmTargetBlend: number;
  leftArmTarget: Vec3Target | null;
  leftArmTargetBlend: number;
  spearPickupReaching: boolean;
  waterDipPulse: number;
  waterDipTilt: number;
  waterDripLevel: number;
  waterDrinkPulse: number;
  pourWaterLevel: number;
  splashIntensity: number;
  saponinLatherLevel: number;
}

function lerpOptionalVec3Target(
  a: Vec3Target | null,
  b: Vec3Target | null,
  alpha: number
): Vec3Target | null {
  if (a && b) {
    return {
      x: lerp(a.x, b.x, alpha),
      y: lerp(a.y, b.y, alpha),
      z: lerp(a.z, b.z, alpha),
    };
  }
  return b ?? a ?? null;
}

function evaluateSpanArmIK(
  span: BehaviorSpan,
  compiled: CompiledBehaviorTimeline,
  t: number,
  localT: number,
  pose: PoseTargets,
  stridePhase: number,
  activeFoodEv: FoodGatherEvent | null,
  isCurrentlyDigging: boolean,
  diggingStrikePhase: number,
  basketCarried: boolean,
  activeGroundEv: BasketGroundEvent | null
): SpanArmIKSample {
  const dur = Math.max(0.001, span.endSec - span.startSec);
  const spanFrac = clamp(localT / dur, 0, 1);
  const v3 = span.video3Tag;

  let rightArmTarget: Vec3Target | null = null;
  let rightArmTargetBlend = 0;
  let leftArmTarget: Vec3Target | null = null;
  let leftArmTargetBlend = 0;
  let spearPickupReaching = false;

  if (basketCarried && pose.stop < 0.8) {
    const runTuck = clamp(pose.run, 0, 1);
    const carrySwing =
      (Math.sin(stridePhase - 0.38) * lerp(2.8, 1.8, runTuck) + Math.sin(stridePhase * 2) * 0.6) *
      (1 - pose.stop);
    const carryBob =
      Math.cos(stridePhase * 2 - 0.25) * lerp(1.2, 2.2, runTuck) * (1 - pose.stop);
    leftArmTarget = {
      x: lerp(18, 22, runTuck) + carrySwing,
      y: lerp(74, 80, runTuck) + carryBob,
      z: -11,
    };
    leftArmTargetBlend = 0.92;
  } else if (basketCarried && pose.stop >= 0.8) {
    const crouchDrop = pose.crouch * 30 + pose.kneel * 34;
    const microHold = Math.sin(t * 1.3) * 0.65;
    leftArmTarget = {
      x: 20 + microHold * 0.4,
      y: Math.max(24, 78 - crouchDrop + microHold),
      z: -10,
    };
    leftArmTargetBlend = 0.96;
  }

  const groundBasketTarget: Vec3Target = activeGroundEv?.isSeatedRest
    ? { x: 18, y: 24, z: -12 }
    : { x: 16, y: 24, z: -7 };

  if (span.state === CharacterBehaviorState.PLACING_BASKET) {
    const frac = smoothstep(0.08, 0.92, spanFrac);
    const arcOut = Math.sin(frac * Math.PI) * 4.5;
    leftArmTarget = {
      x: lerp(18, groundBasketTarget.x, frac) + arcOut,
      y: lerp(72, groundBasketTarget.y, frac),
      z: groundBasketTarget.z,
    };
    leftArmTargetBlend = 1;
  } else if (span.state === CharacterBehaviorState.UNLOADING_HARVEST) {
    const scoop = Math.sin(spanFrac * Math.PI * 6) * 0.5 + 0.5;
    rightArmTarget = {
      x: lerp(18, 29, scoop),
      y: lerp(26, 17, scoop),
      z: 4,
    };
    rightArmTargetBlend = 1;
    leftArmTarget = {
      x: lerp(16, 22, scoop * 0.6),
      y: lerp(25, 21, scoop * 0.6),
      z: -6,
    };
    leftArmTargetBlend = 0.95;
  } else if (span.state === CharacterBehaviorState.RETRIEVING_BASKET) {
    const frac = smoothstep(0.08, 0.92, spanFrac);
    const arcOut = Math.sin(frac * Math.PI) * 4.2;
    leftArmTarget = {
      x: lerp(groundBasketTarget.x, 18, frac) + arcOut,
      y: lerp(groundBasketTarget.y, 74, frac),
      z: lerp(groundBasketTarget.z, -9, frac),
    };
    leftArmTargetBlend = 1;
  } else if (span.state === CharacterBehaviorState.SHOWCASING_BASKET) {
    const floatY = Math.sin(t * 1.25) * 1.1;
    leftArmTarget = { x: 22, y: 82 + floatY, z: -10 };
    leftArmTargetBlend = 1;
    rightArmTarget = { x: 20, y: 83 + floatY * 0.85, z: 9 };
    rightArmTargetBlend = 0.88;
  } else if (isCurrentlyDigging) {
    const { plunge, pryForward } = sampleNaturalDigStroke(diggingStrikePhase);
    rightArmTarget = {
      x: lerp(23, 35, plunge) + pryForward * 2.5,
      y: lerp(51, 27, plunge),
      z: 4,
    };
    rightArmTargetBlend = 1;
    leftArmTarget = {
      x: lerp(19, 31, plunge) + pryForward * 1.8,
      y: lerp(59, 35, plunge),
      z: -4,
    };
    leftArmTargetBlend = 1;
  } else if (span.state === CharacterBehaviorState.PICKING_UP_STICK) {
    const pickFrac = smoothstep(0.1, 0.85, spanFrac);
    rightArmTarget = { x: lerp(28, 26, pickFrac), y: lerp(18, 44, pickFrac), z: 4 };
    rightArmTargetBlend = 0.95;
    leftArmTarget = { x: 20, y: lerp(34, 52, pickFrac), z: -5 };
    leftArmTargetBlend = 0.85;
  } else if (activeFoodEv) {
    const ev = activeFoodEv;
    const seatedDropOffset =
      Math.max(pose.sitRock, pose.sitLog, pose.restTree, pose.sitGround, pose.sitCampfire) * 64;
    const basketRim: Vec3Target = ev.useGroundedBasket
      ? { x: 16, y: 28, z: -5 }
      : {
          x: 20,
          y: Math.max(24, 75 - pose.crouch * 28 - pose.kneel * 32),
          z: -6,
        };

    if (ev.eatAfterPick) {
      const mouthX = 18;
      const mouthY = 168 - seatedDropOffset;
      const restX = 16;
      const restY = 114 - seatedDropOffset;

      if (t < ev.graspSec) {
        const reachWinEnd = lerp(ev.reachStartSec, ev.graspSec, 0.9);
        const p = smoothstep(ev.reachStartSec, reachWinEnd, t);
        const isTreeFruit = ev.targetObject === 'fruit_tree';
        const sweepOut = Math.sin(p * Math.PI) * (isTreeFruit ? 4.8 : 2.5);
        rightArmTarget = {
          x: lerp(restX, ev.sourceOffset3D.x, p) + sweepOut,
          y: lerp(restY, ev.sourceOffset3D.y, p),
          z: ev.sourceOffset3D.z,
        };
        rightArmTargetBlend = smoothstep(ev.reachStartSec, ev.reachStartSec + 0.28, t);
      } else if (t < ev.dropSec) {
        const p = clamp((t - ev.graspSec) / Math.max(0.1, ev.dropSec - ev.graspSec), 0, 1);
        const liftMouth = smoothstep(0.0, 0.32, p);
        const biteWave = p > 0.28 && p < 0.85 ? Math.sin(((p - 0.28) / 0.57) * Math.PI * 3) * 2.8 : 0;
        const arcOut = Math.sin(liftMouth * Math.PI) * 5.2;
        rightArmTarget = {
          x: lerp(ev.sourceOffset3D.x, mouthX, liftMouth) + arcOut - biteWave * 0.4,
          y: lerp(ev.sourceOffset3D.y, mouthY, liftMouth) + biteWave,
          z: lerp(ev.sourceOffset3D.z, 5.5, liftMouth),
        };
        rightArmTargetBlend = 1;
      } else {
        const p = smoothstep(ev.dropSec, ev.releaseSec, t);
        rightArmTarget = {
          x: lerp(mouthX, restX, p),
          y: lerp(mouthY, restY, p),
          z: lerp(5.5, 6, p),
        };
        rightArmTargetBlend = 1 - p;
      }
    } else if (t < ev.graspSec) {
      const reachWinEnd = lerp(ev.reachStartSec, ev.graspSec, 0.86);
      let p: number;
      if (ev.hasHesitate) {
        const u = clamp(
          (t - ev.reachStartSec) / Math.max(0.05, reachWinEnd - ev.reachStartSec),
          0,
          1
        );
        if (u < 0.38) {
          p = lerp(0, 0.62, smoothstep(0, 0.38, u));
        } else if (u < 0.68) {
          const h = (u - 0.38) / 0.3;
          p = 0.62 - Math.sin(h * Math.PI) * 0.18 - h * 0.06;
        } else {
          p = lerp(0.56, 1.0, smoothstep(0.68, 1.0, u));
        }
      } else {
        p = smoothstep(ev.reachStartSec, reachWinEnd, t);
      }
      const isTreeFruit = ev.targetObject === 'fruit_tree';
      const sweepOut = Math.sin(p * Math.PI) * (isTreeFruit ? 5.5 : 2.8);
      rightArmTarget = {
        x: lerp(22, ev.sourceOffset3D.x, p) + sweepOut,
        y: lerp(basketRim.y + 8, ev.sourceOffset3D.y, p),
        z: ev.sourceOffset3D.z,
      };
      rightArmTargetBlend = smoothstep(ev.reachStartSec, ev.reachStartSec + 0.28, t);
    } else if (t < ev.dropSec) {
      const p = smoothstep(ev.graspSec, ev.dropSec, t);
      const pluckPhase = p < 0.28 ? Math.sin((p / 0.28) * Math.PI) : 0;
      const arcOut = Math.sin(p * Math.PI) * 6.8;
      const arcLift = Math.sin(p * Math.PI) * 4.5 - pluckPhase * 3.2;
      rightArmTarget = {
        x: lerp(ev.sourceOffset3D.x, basketRim.x, p) + arcOut,
        y: lerp(ev.sourceOffset3D.y, basketRim.y, p) + arcLift * 0.45,
        z: lerp(ev.sourceOffset3D.z, basketRim.z, p) + pluckPhase * 2.2,
      };
      rightArmTargetBlend = 1;
    } else {
      const p = smoothstep(ev.dropSec, ev.releaseSec, t);
      rightArmTarget = {
        x: lerp(basketRim.x, basketRim.x + 3.5, p),
        y: lerp(basketRim.y, basketRim.y + 7.5, p),
        z: lerp(basketRim.z, basketRim.z + 2.5, p),
      };
      rightArmTargetBlend = 1 - p * 0.38;
    }
  }

  for (const spEv of compiled.spearPickupEvents) {
    if (t >= spEv.startSec && t <= spEv.endSec) {
      spearPickupReaching = true;
      if (t < spEv.graspSec) {
        const p = smoothstep(spEv.startSec, spEv.graspSec, t);
        rightArmTarget = {
          x: lerp(22, 40, p),
          y: lerp(78, 74, p),
          z: 6,
        };
        rightArmTargetBlend = smoothstep(spEv.startSec, spEv.startSec + 0.18, t);
      } else {
        const p = smoothstep(spEv.graspSec, spEv.endSec, t);
        rightArmTarget = {
          x: lerp(40, 25, p),
          y: lerp(74, 77, p),
          z: 5,
        };
        rightArmTargetBlend = 1 - p * 0.65;
      }
      break;
    }
  }

  // Organic Video 3 Arm IK modes — never covering or touching the face
  const ikMode = v3?.armIKMode ?? 'none';
  if (ikMode === 'stretch') {
    const s = Math.sin(spanFrac * Math.PI);
    rightArmTarget = { x: lerp(12, 6, s), y: lerp(38, 70, s), z: 7 };
    rightArmTargetBlend = 0.90;
    leftArmTarget = { x: lerp(10, 4, s), y: lerp(36, 68, s), z: -7 };
    leftArmTargetBlend = 0.86;
  } else if (ikMode === 'bedding_brace') {
    const pushUp = smoothstep(0.08, 0.88, spanFrac);
    leftArmTarget = { x: lerp(-18, -6, pushUp), y: lerp(10, 14, pushUp), z: -9 };
    leftArmTargetBlend = 0.92;
    rightArmTarget = { x: lerp(12, 16, pushUp), y: lerp(28, 38, pushUp), z: 6 };
    rightArmTargetBlend = 0.68;
  } else if (ikMode === 'rub_eyes') {
    // Gentle morning shoulder roll & torso stretch (never hands on eyes/face)
    const wakeArc = Math.sin(spanFrac * Math.PI);
    rightArmTarget = { x: lerp(14, 20, wakeArc), y: lerp(54, 74, wakeArc), z: 7 };
    rightArmTargetBlend = 0.86;
    leftArmTarget = { x: -4, y: 18, z: -7 };
    leftArmTargetBlend = 0.72;
  } else if (ikMode === 'leaf_inspect') {
    const inspectOsc = Math.sin(t * 1.6 + Math.sin(t * 0.65) * 0.35) * 2.4 + Math.cos(t * 0.85) * 1.1;
    rightArmTarget = { x: 24 + inspectOsc, y: 66 + Math.cos(t * 1.35) * 1.7, z: 6 };
    rightArmTargetBlend = 0.94;
  } else if (ikMode === 'water_pickup') {
    const reachArc = Math.sin(spanFrac * Math.PI);
    rightArmTarget = { x: lerp(18, 26, reachArc), y: lerp(52, 22, reachArc), z: 5 };
    rightArmTargetBlend = 0.96;
  } else if (ikMode === 'water_dip') {
    // Organic 5-stage riverside complete water immersion & full lift:
    // 1. Reach forward over river bank & tilt vessel into current (0..0.22)
    // 2. Plunge completely underwater into stream channel (0.22..0.36)
    // 3. Sweep/swirl completely submerged as air bubbles escape & right upright underwater (0.36..0.72)
    // 4. Lift steadily out against water weight & surface tension, visibly full (0.72..0.92)
    // 5. Settle comfortably into carry posture (0.92..1.00)
    const u = spanFrac;
    let handX = 46;
    let handY = 33;
    if (u < 0.22) {
      const p = smoothstep(0, 0.22, u);
      handX = lerp(44, 63, p) + Math.sin(p * Math.PI) * 2.2;
      handY = lerp(34, 0, p);
    } else if (u < 0.36) {
      const p = smoothstep(0.22, 0.36, u);
      handX = lerp(63, 68, p);
      handY = lerp(0, -16.8, p);
    } else if (u < 0.72) {
      const scoopU = clamp((u - 0.36) / 0.36, 0, 1);
      const currentSweep = Math.sin(scoopU * Math.PI);
      const microDriftX = Math.sin(t * 1.9 + Math.sin(t * 0.7) * 0.4) * 0.75;
      const microDriftY = Math.cos(t * 1.6) * 0.45;
      handX = 68 + currentSweep * 3.8 + microDriftX;
      handY = -16.8 - Math.sin(scoopU * Math.PI) * 1.5 + microDriftY;
    } else if (u < 0.92) {
      const liftU = clamp((u - 0.72) / 0.20, 0, 1);
      // Slight heavy-load resistance early in lift as full vessel breaks surface tension
      const liftEase = smoothstep(0, 1, Math.pow(liftU, 1.18));
      handX = lerp(67.5, 48.5, liftEase);
      handY = lerp(-16.8, 27, liftEase);
    } else {
      const settleU = smoothstep(0.92, 1.0, u);
      handX = lerp(48.5, 45, settleU);
      handY = lerp(27, 33, settleU) - Math.sin(settleU * Math.PI) * 1.3;
    }
    rightArmTarget = { x: handX, y: handY, z: 5 };
    rightArmTargetBlend = 0.98;

    // Free left hand braces naturally on lead knee/thigh while leaning forward over water
    const braceWeight = smoothstep(0.04, 0.20, u) * (1 - smoothstep(0.84, 0.98, u));
    const deepLean = smoothstep(0.20, 0.36, u) * (1 - smoothstep(0.72, 0.86, u));
    leftArmTarget = {
      x: lerp(14, 25, braceWeight) + deepLean * 2.0,
      y: lerp(36, 28, braceWeight) - deepLean * 2.5,
      z: -8,
    };
    leftArmTargetBlend = lerp(0.55, 0.90, braceWeight);
  } else if (ikMode === 'water_drink') {
    // Lift gourd smoothly in front of chin/mouth line (eyes & nose stay unobstructed), pause to sip, lower cleanly
    const seatedDrop =
      Math.max(pose.sitRock, pose.sitLog, pose.restTree, pose.sitGround, pose.sitCampfire) * 64.5;
    const sipHold = smoothstep(0.06, 0.24, spanFrac) * (1 - smoothstep(0.76, 0.96, spanFrac));
    const swallowPulse = Math.sin(t * 2.1) * 0.9 * sipHold;
    rightArmTarget = {
      x: lerp(20, 22, sipHold),
      y: lerp(124 - seatedDrop, 159 - seatedDrop, sipHold) + swallowPulse,
      z: 6,
    };
    rightArmTargetBlend = 0.95;
    leftArmTarget = {
      x: lerp(10, 14, sipHold),
      y: lerp(110 - seatedDrop, 128 - seatedDrop, sipHold),
      z: -6,
    };
    leftArmTargetBlend = 0.65 * sipHold;
  } else if (ikMode === 'water_pour_wash') {
    // Lift water vessel cleanly above shoulder height so water cascades slowly over chest, shoulders & fur while wiping with free hand
    const seatedDrop =
      Math.max(pose.sitRock, pose.sitLog, pose.restTree, pose.sitGround, pose.sitCampfire) * 60.5;
    const kneelDrop = Math.max(pose.kneel, pose.crouch * 0.85) * 30;
    const dropY = Math.max(seatedDrop, kneelDrop);
    const pourHold = smoothstep(0.05, 0.16, spanFrac) * (1 - smoothstep(0.84, 0.97, spanFrac));
    const microSweep = Math.sin(t * 0.95 + Math.sin(t * 0.45) * 0.3) * 2.2 * pourHold;
    const stroke = (0.5 - 0.5 * Math.cos(t * 1.9 + Math.sin(t * 0.75) * 0.3)) * pourHold;
    rightArmTarget = {
      x: lerp(18, 22, pourHold) + microSweep,
      y: lerp(62 - dropY * 0.5, 150 - dropY, pourHold),
      z: 7,
    };
    rightArmTargetBlend = 0.96;
    leftArmTarget = {
      x: lerp(12, 16, stroke * 0.85),
      y: lerp(56 - dropY * 0.4, 124 - dropY * 0.88, pourHold) - stroke * 16,
      z: -5,
    };
    leftArmTargetBlend = 0.94;
  } else if (ikMode === 'water_bathe_body') {
    // Two-handed rhythmic shoulder, upper-arm & torso bathing wipe after pouring river water from container
    const seatedDrop =
      Math.max(pose.sitRock, pose.sitLog, pose.restTree, pose.sitGround, pose.sitCampfire) * 60.5;
    const kneelDrop = Math.max(pose.kneel, pose.crouch * 0.85) * 30;
    const dropY = Math.max(seatedDrop, kneelDrop);
    const wipeWave = Math.sin(t * 2.4 + Math.sin(t * 0.9) * 0.35);
    const armPhase = Math.sin(t * 1.35);
    rightArmTarget = {
      x: 16 + wipeWave * 3.2,
      y: lerp(108, 134, 0.5 + 0.5 * armPhase) - dropY,
      z: 6,
    };
    rightArmTargetBlend = 0.94;
    leftArmTarget = {
      x: 15 - wipeWave * 2.8,
      y: lerp(102, 130, 0.5 - 0.5 * armPhase) - dropY,
      z: -6,
    };
    leftArmTargetBlend = 0.92;
  } else if (ikMode === 'water_wash_hands') {
    // Unhurried alternating forearm/palm scrub followed by gentle natural drip-shake at end
    const shakeEnd = smoothstep(0.76, 0.94, spanFrac);
    const activeScrub = 1 - shakeEnd * 0.75;
    const washPhase = t * 2.35 + Math.sin(t * 0.95) * 0.35;
    const glide = Math.sin(washPhase) * 2.8 * activeScrub;
    const dipCycle = smoothstep(0.22, 0.82, Math.max(0, Math.sin(t * 0.85))) * activeScrub;
    const flick = shakeEnd * Math.sin(t * 5.4) * 2.4;
    rightArmTarget = {
      x: 23 + glide,
      y: lerp(54, 43, dipCycle * 0.42) + Math.cos(washPhase * 0.85) * 2.2 * activeScrub - Math.abs(flick),
      z: 5,
    };
    rightArmTargetBlend = 0.95;
    leftArmTarget = {
      x: 21 - glide * 0.75,
      y: lerp(53, 43, dipCycle * 0.42) + Math.sin(washPhase * 0.78) * 1.8 * activeScrub - Math.abs(flick) * 0.8,
      z: -5,
    };
    leftArmTargetBlend = 0.91;
  } else if (ikMode === 'water_wash_face') {
    // Slow natural riverbank scoop -> rinse forearms, shoulders & collarbone cleanly below face/chin
    const cyc = ((t * 0.46 + Math.sin(t * 0.65) * 0.03) % 1 + 1) % 1;
    const liftUp = smoothstep(0.18, 0.54, cyc) * (1 - smoothstep(0.74, 0.96, cyc));
    const gentleWipe = Math.sin(t * 2.4) * 2.0 * liftUp;
    rightArmTarget = { x: lerp(28, 19, liftUp) + gentleWipe, y: lerp(18, 74, liftUp), z: 5 };
    rightArmTargetBlend = 0.94;
    leftArmTarget = { x: lerp(26, 17, liftUp) - gentleWipe * 0.75, y: lerp(16, 71, liftUp), z: -5 };
    leftArmTargetBlend = 0.89;
  } else if (ikMode === 'water_rinse_clothes') {
    const agitateEnv = 0.65 + 0.35 * Math.tanh(Math.sin(t * 1.1) * 1.6);
    const agitate = Math.sin(t * 3.9 + Math.sin(t * 1.4) * 0.45) * 4.0 * agitateEnv;
    rightArmTarget = { x: 30 + agitate, y: 8 + Math.cos(t * 3.5) * 2.8 * agitateEnv, z: 4 };
    rightArmTargetBlend = 0.96;
    leftArmTarget = { x: 26 - agitate * 0.75, y: 12 + Math.sin(t * 3.2) * 2.3 * agitateEnv, z: -4 };
    leftArmTargetBlend = 0.92;
  } else if (ikMode === 'hair_comb') {
    // Natural 4-phase combing & finger-detangling along back/side hair locks (relative to seated/standing head height)
    const seatedDrop =
      Math.max(pose.sitRock, pose.sitLog, pose.restTree, pose.sitGround, pose.sitCampfire) * 64.5;
    const headBaseY = 184 - seatedDrop;
    const engageBlend = smoothstep(0.04, 0.16, spanFrac) * (1 - smoothstep(0.86, 0.98, spanFrac));
    const cyc = ((t * 0.62 + Math.sin(t * 0.48) * 0.03) % 1 + 1) % 1;
    let combX = -26;
    let combY = headBaseY - 36;
    if (cyc < 0.22) {
      const p = smoothstep(0, 0.22, cyc);
      combX = lerp(-28, -19, p) - Math.sin(p * Math.PI) * 7.5;
      combY = lerp(headBaseY - 34, headBaseY + 5, p);
    } else if (cyc < 0.72) {
      const p = smoothstep(0.22, 0.72, cyc);
      const detangleRipple = Math.sin(p * Math.PI * 2) * 1.1;
      combX = lerp(-19, -23, p) + detangleRipple;
      combY = lerp(headBaseY + 5, headBaseY - 35, p);
    } else if (cyc < 0.88) {
      const p = smoothstep(0.72, 0.88, cyc);
      combX = lerp(-23, -29, p);
      combY = lerp(headBaseY - 35, headBaseY - 41, p);
    } else {
      const p = smoothstep(0.88, 1.0, cyc);
      combX = lerp(-29, -28, p);
      combY = lerp(headBaseY - 41, headBaseY - 34, p);
    }
    rightArmTarget = {
      x: lerp(8, combX, engageBlend),
      y: lerp(headBaseY - 44, combY, engageBlend),
      z: 10,
    };
    rightArmTargetBlend = 0.95;
    // Free hand gently steadies the lower hair lock at shoulder height while combing
    const steadySway = Math.sin(t * 1.8) * 1.2;
    leftArmTarget = {
      x: lerp(14, -10 + steadySway, engageBlend),
      y: lerp(headBaseY - 46, headBaseY - 32 + steadySway * 0.5, engageBlend),
      z: -9,
    };
    leftArmTargetBlend = 0.80 * engageBlend;
  } else if (ikMode === 'tooth_cheek_react') {
    // Open surprised chest-level hand recoil while cheek puff plays cleanly on unobstructed face
    const seatedDrop =
      Math.max(pose.sitRock, pose.sitLog, pose.restTree, pose.sitGround, pose.sitCampfire) * 64.5;
    const reactOsc = Math.sin(t * 2.3 + Math.sin(t * 1.0) * 0.3) * 1.4;
    rightArmTarget = { x: 21 + reactOsc * 0.5, y: 138.5 - seatedDrop + Math.cos(t * 2.1) * 1.3, z: 6 };
    rightArmTargetBlend = 0.90;
  } else if (ikMode === 'tooth_twig') {
    // Hold chew-twig forward below chin line so hand stays clearly off face
    const seatedDrop =
      Math.max(pose.sitRock, pose.sitLog, pose.restTree, pose.sitGround, pose.sitCampfire) * 64.5;
    const brushGate = clamp(0.68 + 0.48 * Math.sin(t * 1.45), 0.16, 1.0);
    const brushOsc = (Math.sin(t * 3.8 + Math.sin(t * 1.5) * 0.35) * 1.8 + Math.sin(t * 2.1) * 0.65) * brushGate;
    rightArmTarget = { x: 23 + brushOsc, y: 148.5 - seatedDrop + Math.cos(t * 3.4) * 1.2 * brushGate, z: 6 };
    rightArmTargetBlend = 0.94;
  } else if (ikMode === 'adornment_adjust') {
    // Adjust shell necklace cleanly at collarbone/chest height
    const seatedDrop =
      Math.max(pose.sitRock, pose.sitLog, pose.restTree, pose.sitGround, pose.sitCampfire) * 64.5;
    const adj = smoothstep(0.15, 0.85, Math.sin(t * 1.55 + Math.sin(t * 0.6) * 0.3) * 0.5 + 0.5);
    rightArmTarget = { x: lerp(16, 12, adj), y: lerp(128.5, 142.5, adj) - seatedDrop, z: 6 };
    rightArmTargetBlend = 0.91;
  } else if (ikMode === 'eat_food') {
    const seatedDrop =
      Math.max(pose.sitRock, pose.sitLog, pose.restTree, pose.sitGround, pose.sitCampfire) * 64;
    const biteCycle = smoothstep(0.14, 0.86, 0.5 - 0.5 * Math.cos(t * 1.65));
    rightArmTarget = {
      x: lerp(20, 18, biteCycle),
      y: lerp(132 - seatedDrop, 168 - seatedDrop, biteCycle),
      z: 6,
    };
    rightArmTargetBlend = 0.92;
  } else if (ikMode === 'swat_insect') {
    const seatedDrop =
      Math.max(pose.sitRock, pose.sitLog, pose.restTree, pose.sitGround, pose.sitCampfire) * 64.5;
    const swatGate = smoothstep(0.32, 0.86, Math.sin(t * 1.85 + Math.sin(t * 0.7) * 0.9));
    const wave = Math.sin(t * 5.8) * 5.0 * swatGate;
    rightArmTarget = { x: 26 + wave, y: lerp(132.5, 156.5, swatGate) - seatedDrop, z: 7 };
    rightArmTargetBlend = 0.90;
  } else if (ikMode === 'belly_comfort') {
    const pBelly = clamp(v3?.pregnancyBellyTo ?? v3?.pregnancyBellyFrom ?? 0, 0, 1);
    const seatedDrop =
      Math.max(pose.sitRock, pose.sitLog, pose.restTree, pose.sitGround, pose.sitCampfire) * 64.5;
    const sway = Math.sin(t * 1.15) * 0.85 + Math.sin(t * 0.52) * 0.4;
    rightArmTarget = { x: 14 + pBelly * 3.0, y: 91.5 - pBelly * 1.1 - seatedDrop + sway, z: 5 };
    rightArmTargetBlend = 0.92;
    leftArmTarget = { x: 13 + pBelly * 2.8, y: 90.5 - pBelly * 1.1 - seatedDrop - sway * 0.5, z: -5 };
    leftArmTargetBlend = 0.85;
  } else if (ikMode === 'clutch_abdomen') {
    const pBelly = clamp(v3?.pregnancyBellyTo ?? v3?.pregnancyBellyFrom ?? 0, 0, 1);
    const seatedDrop =
      Math.max(pose.sitRock, pose.sitLog, pose.restTree, pose.sitGround, pose.sitCampfire) * 62;
    const throb = Math.sin(t * 2.4) * 1.1;
    rightArmTarget = { x: 14 + pBelly * 2.8 + pose.crampBend * 4, y: 88 - pBelly * 1.0 - seatedDrop - pose.crampBend * 8 + throb, z: 5 };
    rightArmTargetBlend = 0.95;
    leftArmTarget = { x: 12 + pBelly * 2.6 + pose.crampBend * 4, y: 87 - pBelly * 1.0 - seatedDrop - pose.crampBend * 8 - throb * 0.6, z: -5 };
    leftArmTargetBlend = 0.92;
  } else if (ikMode === 'twist_fibres' || ikMode === 'examine_moss_rock') {
    const seatedDrop =
      Math.max(pose.sitRock, pose.sitLog, pose.restTree, pose.sitGround, pose.sitCampfire, pose.crouch * 0.6) * 58;
    const twistOsc = Math.sin(t * 3.6) * 3.0;
    rightArmTarget = { x: 24 + twistOsc, y: 112 - seatedDrop + Math.cos(t * 3.2) * 2.0, z: 4 };
    rightArmTargetBlend = 0.94;
    leftArmTarget = { x: 22 - twistOsc * 0.85, y: 110 - seatedDrop - Math.cos(t * 3.2) * 1.6, z: -4 };
    leftArmTargetBlend = 0.92;
  } else if (ikMode === 'wash_clothes_stream') {
    const scrub = Math.sin(t * 4.4) * 3.8;
    rightArmTarget = { x: 30 + scrub, y: 18 + Math.cos(t * 4.0) * 2.5, z: 4 };
    rightArmTargetBlend = 0.95;
    leftArmTarget = { x: 26 - scrub * 0.8, y: 16 - Math.cos(t * 4.0) * 2.2, z: -4 };
    leftArmTargetBlend = 0.92;
  } else if (ikMode === 'hang_clothes') {
    const liftArc = Math.sin(spanFrac * Math.PI);
    rightArmTarget = { x: 20, y: lerp(96, 154, liftArc), z: 6 };
    rightArmTargetBlend = 0.92;
    leftArmTarget = { x: 18, y: lerp(92, 150, liftArc), z: -6 };
    leftArmTargetBlend = 0.90;
  } else if (ikMode === 'lean_tree_pain') {
    const leanSway = Math.sin(t * 1.3) * 0.9;
    rightArmTarget = { x: 24, y: 126 + leanSway, z: 4 };
    rightArmTargetBlend = 0.92;
    leftArmTarget = { x: 14, y: 88 - leanSway, z: -5 };
    leftArmTargetBlend = 0.88;
  } else if (ikMode === 'tossing_sleep') {
    const toss = Math.sin(t * 1.7) * 5;
    rightArmTarget = { x: 22 + toss, y: 24 + Math.cos(t * 1.5) * 4, z: 5 };
    rightArmTargetBlend = 0.88;
    leftArmTarget = { x: 14 - toss * 0.6, y: 20, z: -6 };
    leftArmTargetBlend = 0.84;
  } else if (ikMode === 'deep_breathe') {
    const seatedDrop =
      Math.max(pose.sitRock, pose.sitLog, pose.restTree, pose.sitGround, pose.sitCampfire) * 62;
    const breathRise = Math.sin(t * 1.45) * 2.2;
    rightArmTarget = { x: 15, y: 94 - seatedDrop + breathRise, z: 5 };
    rightArmTargetBlend = 0.92;
    leftArmTarget = { x: 13, y: 93 - seatedDrop + breathRise, z: -5 };
    leftArmTargetBlend = 0.88;
  } else if (ikMode === 'hands_on_lap') {
    const seatedDrop =
      Math.max(pose.sitRock, pose.sitLog, pose.restTree, pose.sitGround, pose.sitCampfire) * 62;
    rightArmTarget = { x: 19, y: 82 - seatedDrop, z: 4 };
    rightArmTargetBlend = 0.92;
    leftArmTarget = { x: 17, y: 81 - seatedDrop, z: -4 };
    leftArmTargetBlend = 0.90;
  } else if (ikMode === 'belly_hold') {
    const seatedDrop =
      Math.max(pose.sitRock, pose.sitLog, pose.restTree, pose.sitGround, pose.sitCampfire) * 60;
    const breathLift = Math.sin(t * 1.5) * 0.9;
    rightArmTarget = { x: 18.8, y: 86.2 - seatedDrop + breathLift, z: 5 };
    rightArmTargetBlend = 0.94;
  } else if (ikMode === 'belly_rest_two_hands') {
    const seatedDrop =
      Math.max(pose.sitRock, pose.sitLog, pose.restTree, pose.sitGround, pose.sitCampfire) * 60;
    const sway = Math.sin(t * 1.35) * 1.0;
    rightArmTarget = { x: 19.8, y: 88.2 - seatedDrop + sway, z: 5 };
    rightArmTargetBlend = 0.94;
    leftArmTarget = { x: 18.6, y: 91.5 - seatedDrop - sway * 0.6, z: -5 };
    leftArmTargetBlend = 0.90;
  } else if (ikMode === 'prepare_food') {
    const seatedDrop =
      Math.max(pose.sitRock, pose.sitLog, pose.restTree, pose.sitGround, pose.sitCampfire) * 58;
    const stirX = Math.sin(t * 2.1) * 3.4;
    const stirY = Math.cos(t * 2.1) * 1.8;
    rightArmTarget = { x: 25 + stirX, y: 96 - seatedDrop + stirY, z: 5 };
    rightArmTargetBlend = 0.93;
    leftArmTarget = { x: 20 - stirX * 0.5, y: 94 - seatedDrop, z: -5 };
    leftArmTargetBlend = 0.88;
  } else if (
    ikMode === 'cradle_baby' ||
    ikMode === 'nurse_baby' ||
    ikMode === 'sling_steady'
  ) {
    const seatedBlendMax = Math.max(
      pose.sitRock,
      pose.sitLog,
      pose.restTree,
      pose.sitGround,
      pose.sitCampfire
    );
    const wExplicit = pose.sitRock + pose.sitLog;
    const wFallback = pose.restTree + pose.sitGround + pose.sitCampfire;
    const avgDrop =
      wExplicit > 0.05
        ? (pose.sitRock * 60.5 + pose.sitLog * 64.5) / wExplicit
        : wFallback > 0.01
          ? (pose.restTree * 64.5 + pose.sitGround * 60.5 + pose.sitCampfire * 64.5) /
            wFallback
          : 0;
    const seatedDrop = avgDrop * seatedBlendMax;
    if (ikMode === 'cradle_baby') {
      const rockX = Math.cos(t * 0.925) * 1.1;
      const rockY = Math.sin(t * 1.85) * 2.0;
      rightArmTarget = { x: 24.5 + rockX, y: 113.5 - seatedDrop + rockY, z: 7 };
      rightArmTargetBlend = 0.96;
      leftArmTarget = { x: 14.5 + rockX * 0.4, y: 122.0 - seatedDrop + rockY * 0.65, z: -6 };
      leftArmTargetBlend = 0.95;
    } else if (ikMode === 'nurse_baby') {
      const pulse = Math.sin(t * 1.25) * 0.75;
      rightArmTarget = { x: 22.0, y: 117.5 - seatedDrop + pulse, z: 7 };
      rightArmTargetBlend = 0.96;
      leftArmTarget = { x: 13.0, y: 125.5 - seatedDrop + pulse * 0.6, z: -6 };
      leftArmTargetBlend = 0.95;
    } else {
      rightArmTarget = { x: 15.5, y: 117.5 - seatedDrop + Math.sin(t * 1.55) * 0.85, z: 7 };
      rightArmTargetBlend = 0.92;
    }
  }

  // Immersion depth, container tilt (tilts into current -> rights upright while completely submerged -> lifts out full), and exit drips
  const dipEnv = smoothstep(0.18, 0.32, spanFrac) * (1 - smoothstep(0.71, 0.86, spanFrac));
  let dipTilt = 0.08;
  if (v3?.waterDip) {
    if (spanFrac < 0.22) {
      dipTilt = lerp(0.08, 0.84, smoothstep(0.04, 0.22, spanFrac));
    } else if (spanFrac < 0.38) {
      dipTilt = lerp(0.84, 1.06, smoothstep(0.22, 0.38, spanFrac));
    } else if (spanFrac < 0.54) {
      dipTilt = 1.06 + Math.sin(((spanFrac - 0.38) / 0.16) * Math.PI) * 0.08;
    } else if (spanFrac < 0.72) {
      // Smoothly right vessel upright WHILE STILL COMPLETELY SUBMERGED so collected water stays trapped inside
      dipTilt = lerp(1.06, 0.10, smoothstep(0.54, 0.72, spanFrac));
    } else {
      dipTilt = lerp(0.10, 0.06, smoothstep(0.72, 0.92, spanFrac));
    }
  }
  const dripEnv = smoothstep(0.72, 0.83, spanFrac) * (1 - smoothstep(0.93, 1.0, spanFrac));

  const drinkEnv = smoothstep(0.06, 0.24, spanFrac) * (1 - smoothstep(0.76, 0.96, spanFrac));
  const pourEnv = smoothstep(0.05, 0.16, spanFrac) * (1 - smoothstep(0.84, 0.97, spanFrac));
  const splashEnv = smoothstep(0.06, 0.18, spanFrac) * (1 - smoothstep(0.84, 0.98, spanFrac));
  const latherEnv = smoothstep(0.10, 0.26, spanFrac) * (1 - smoothstep(0.84, 0.98, spanFrac));

  return {
    rightArmTarget,
    rightArmTargetBlend,
    leftArmTarget,
    leftArmTargetBlend,
    spearPickupReaching,
    waterDipPulse: v3?.waterDip ? dipEnv * v3.waterDip : 0,
    waterDipTilt: v3?.waterDip ? dipTilt : 0.08,
    waterDripLevel: v3?.waterDip ? dripEnv * v3.waterDip : 0,
    waterDrinkPulse: v3?.waterDrink ? drinkEnv * v3.waterDrink : 0,
    pourWaterLevel: v3?.waterPour ? pourEnv * v3.waterPour : 0,
    splashIntensity: v3?.splash ? splashEnv * v3.splash : 0,
    saponinLatherLevel: v3?.saponinLather ? latherEnv * v3.saponinLather : 0,
  };
}

export function resolveTimelineBehavior(
  scenes: SceneConfig[],
  globalTimeSec: number
): TimelineBehaviorResolution {
  const compiled = getCompiledBehaviorTimeline(scenes);
  const t = clamp(globalTimeSec, 0, compiled.totalDurationSec);
  const spanIdx = findSpanIndexAtTime(compiled.spans, t);
  const span = compiled.spans[spanIdx] ?? compiled.spans[0];
  const dur = Math.max(0.001, span.endSec - span.startSec);
  const localT = clamp(t - span.startSec, 0, dur);

  const prevSpan = spanIdx > 0 ? compiled.spans[spanIdx - 1] : null;
  let camZoomMul: number;
  let camPanXBias: number;
  let camPanYBias: number;
  let video4PivotYOverride: number | null = null;
  let video4FocusOverride: Video4FocusTarget | null = null;

  if (
    (compiled.isVideo4 || compiled.isVideo5) &&
    compiled.video4CamKeyframes &&
    compiled.video4CamKeyframes.length >= 2
  ) {
    const keys = compiled.video4CamKeyframes;
    const stepSec = compiled.camKeyframeStepSec ?? 5.0;
    const b = clamp(Math.floor(t / stepSec), 0, keys.length - 2);
    const k0 = keys[b];
    const k1 = keys[b + 1];
    const u = clamp((t - b * stepSec) / stepSec, 0, 1);
    const e = smoothstep(0, 1, u);
    const arcSign = b % 2 === 0 ? 1 : -1;
    const panArcX = Math.sin(u * Math.PI) * 0.022 * arcSign;
    const panArcY = Math.sin(u * Math.PI) * 0.014 * -arcSign;
    camZoomMul = lerp(k0.zoomMul, k1.zoomMul, e);
    camPanXBias = lerp(k0.panXBias, k1.panXBias, e) + panArcX;
    camPanYBias = lerp(k0.panYBias, k1.panYBias, e) + panArcY;
    video4PivotYOverride = lerp(k0.pivotYOffsetMul, k1.pivotYOffsetMul, e);
    const targetKey = e >= 0.35 ? k1 : k0;
    if (targetKey.focus) {
      video4FocusOverride = targetKey.focus;
    }
  } else {
    const curCam = sampleSpanCameraEnvelope(span, spanIdx, localT);
    const prevCam = prevSpan
      ? sampleSpanCameraEnvelope(prevSpan, spanIdx - 1, Math.max(0.001, prevSpan.endSec - prevSpan.startSec))
      : curCam;
    const camEnterDur = Math.min(1.35, Math.max(0.55, span.transitionSec * 1.4), dur * 0.48);
    const camEnterBlend = prevSpan ? smoothstep(0, camEnterDur, localT) : 1;
    camZoomMul = lerp(prevCam.zoomMul, curCam.zoomMul, camEnterBlend);
    camPanXBias = lerp(prevCam.panXBias, curCam.panXBias, camEnterBlend);
    camPanYBias = lerp(prevCam.panYBias, curCam.panYBias, camEnterBlend);
  }

  const { dist, stridePhase, breathPhase } = sampleSpanKinematics(span, localT);

  const instantBlend = smoothstep(0, span.transitionSec, localT);
  const pose = lerpPose(span.fromPose, span.toPose, instantBlend);
  const speedMul = lerp(span.speedStart, span.speedEnd, instantBlend);
  const spanFrac = localT / dur;
  const exertion = lerp(span.startExertion, span.endExertion, spanFrac);
  const breathRate = lerp(span.breathRateFrom, span.breathRateTo, spanFrac);
  const breathDepth = lerp(span.breathDepthFrom, span.breathDepthTo, spanFrac);
  const headPitch = lerp(span.headPitchFrom, span.headPitchTo, instantBlend);

  // Organic human head glances with natural fixation plateaus (smooth dwell rather than robotic pendulum swing)
  const softDwell = (raw: number, amp: number): number =>
    Math.tanh(raw * 1.45) * amp;
  let lookGlance = 0;
  if (span.lookMode === 'gentle') {
    lookGlance = softDwell(Math.sin(t * 0.36) * 0.72 + Math.cos(t * 0.17 + 0.8) * 0.46, 0.22);
  } else if (span.lookMode === 'around') {
    lookGlance = softDwell(Math.sin(t * 0.52) * 0.78 + Math.cos(t * 0.23 + 1.4) * 0.48, 0.42);
  } else if (span.lookMode === 'scan') {
    lookGlance = softDwell(Math.sin(t * 0.76) * 0.82 + Math.cos(t * 0.33 + 0.5) * 0.44, 0.48);
  } else if (span.lookMode === 'horizon') {
    lookGlance = 0.18 + softDwell(Math.sin(t * 0.34) * 0.7 + Math.cos(t * 0.15) * 0.4, 0.18);
  } else if (span.lookMode === 'down') {
    lookGlance = softDwell(Math.sin(t * 0.62) * 0.65 + Math.cos(t * 0.28 + 1.2) * 0.42, 0.14);
  }

  // Stand-up transient impulse during standing transition after sitting/crouching/kneeling
  const risingFromSeated =
    (span.fromPose.sitRock > 0.4 ||
      span.fromPose.sitLog > 0.4 ||
      span.fromPose.restTree > 0.4 ||
      span.fromPose.sitGround > 0.4 ||
      span.fromPose.sitCampfire > 0.4 ||
      span.fromPose.crouch > 0.4 ||
      span.fromPose.kneel > 0.4) &&
    span.toPose.sitRock < 0.2 &&
    span.toPose.sitLog < 0.2 &&
    span.toPose.restTree < 0.2 &&
    span.toPose.sitGround < 0.2 &&
    span.toPose.sitCampfire < 0.2 &&
    span.toPose.crouch < 0.2 &&
    span.toPose.kneel < 0.2;
  const standUpPulse = risingFromSeated
    ? Math.sin(clamp(localT / Math.max(0.5, span.transitionSec), 0, 1) * Math.PI) * 0.85
    : pose.standUp;

  // Resolve scene boundary & backdrop crossfade metadata
  let sceneStartSec = 0;
  for (let i = 0; i < span.sceneIndex; i++) {
    sceneStartSec += scenes[i].durationSec;
  }
  const activeScene = span.scene;
  const prevScene = span.sceneIndex > 0 ? scenes[span.sceneIndex - 1] : null;
  const nextScene =
    span.sceneIndex + 1 < scenes.length ? scenes[span.sceneIndex + 1] : null;
  const sceneLocalTime = clamp(t - sceneStartSec, 0, activeScene.durationSec);
  const remaining = activeScene.durationSec - sceneLocalTime;
  const transitionDur = Math.min(0.85, activeScene.durationSec * 0.2);

  const sameBackdrop =
    nextScene !== null &&
    nextScene.environment === activeScene.environment &&
    nextScene.timeOfDay === activeScene.timeOfDay &&
    nextScene.worldSeed === activeScene.worldSeed &&
    nextScene.customProfile?.label === activeScene.customProfile?.label;

  const blendAlpha =
    nextScene && !sameBackdrop && remaining < transitionDur
      ? clamp(1 - remaining / transitionDur, 0, 1)
      : 0;

  // Evaluate deterministic gathering items, basket contents, cave harvest unloading, digging & IK targets
  const basketItems: FoodKind[] = [];
  const caveUnloadedItems: FoodKind[] = [];
  const pickedNodeItems: Record<string, number> = {};
  const nodeDigProgress: Record<string, number> = {};

  let heldFoodKind: FoodKind | null = null;
  let heldFoodPosBlend = 0;
  let activeFoodEv: FoodGatherEvent | null = null;
  let activeFoleyEvent: BehaviorFrameState['activeFoleyEvent'] = 'none';

  const midpointCaveEv =
    compiled.caveHomeEvents.find((e) => e.kind === 'midpoint_unload') ?? null;
  const activeCaveEv =
    compiled.caveHomeEvents.find((e) => t >= e.startSec && t <= e.endSec) ??
    compiled.caveHomeEvents.find((e) => t >= e.startSec - 4 && t <= e.endSec + 20) ??
    null;

  const beforeCaveItems: FoodKind[] = [];
  const afterCaveItems: FoodKind[] = [];

  const permanentDropEvents = compiled.basketGroundEvents.filter(
    (ev) => ev.leaveAtHome || ev.pickUpStartSec === Infinity
  );
  let latestFinishedHomeDropSec = -Infinity;
  for (const ev of permanentDropEvents) {
    if (t >= ev.groundedStartSec && ev.groundedStartSec > latestFinishedHomeDropSec) {
      latestFinishedHomeDropSec = ev.groundedStartSec;
    }
  }

  for (const ev of compiled.foodEvents) {
    if (ev.eatAfterPick) {
      if (t >= ev.releaseSec) {
        pickedNodeItems[ev.nodeId] = (pickedNodeItems[ev.nodeId] ?? 0) + 1;
      } else if (t >= ev.dropSec) {
        pickedNodeItems[ev.nodeId] = (pickedNodeItems[ev.nodeId] ?? 0) + 1;
        activeFoodEv = ev;
      } else if (t >= ev.graspSec) {
        pickedNodeItems[ev.nodeId] = (pickedNodeItems[ev.nodeId] ?? 0) + 1;
        const eatFrac = clamp(
          (t - ev.graspSec) / Math.max(0.1, ev.dropSec - ev.graspSec),
          0,
          1
        );
        if (eatFrac < 0.72) {
          heldFoodKind = ev.foodKind;
          heldFoodPosBlend = eatFrac;
        }
        activeFoodEv = ev;
        if (t - ev.graspSec < 0.14) {
          activeFoleyEvent = 'pick';
        }
      } else if (t >= ev.reachStartSec) {
        activeFoodEv = ev;
      }
      continue;
    }
    if (t >= ev.dropSec) {
      if (midpointCaveEv && t >= midpointCaveEv.unloadStartSec) {
        if (ev.dropSec < midpointCaveEv.unloadStartSec) {
          beforeCaveItems.push(ev.foodKind);
        } else if (ev.dropSec > latestFinishedHomeDropSec) {
          afterCaveItems.push(ev.foodKind);
        }
      } else if (ev.dropSec > latestFinishedHomeDropSec) {
        basketItems.push(ev.foodKind);
      }
      pickedNodeItems[ev.nodeId] = (pickedNodeItems[ev.nodeId] ?? 0) + 1;
      if (t - ev.dropSec < 0.14) {
        activeFoleyEvent = 'basket_drop';
      }
    } else if (t >= ev.graspSec) {
      pickedNodeItems[ev.nodeId] = (pickedNodeItems[ev.nodeId] ?? 0) + 1;
      heldFoodKind = ev.foodKind;
      heldFoodPosBlend = smoothstep(ev.graspSec, ev.dropSec, t);
      activeFoodEv = ev;
      if (t - ev.graspSec < 0.14) {
        activeFoleyEvent = 'pick';
      }
    } else if (t >= ev.reachStartSec) {
      activeFoodEv = ev;
    }
  }

  let caveCelebrateBlend = 0;
  let caveChildPhase: CaveChildPhase = 'waiting';
  let caveZoomBlend = 0;
  let caveZoomTarget = 1.56;

  if (midpointCaveEv && t >= midpointCaveEv.unloadStartSec) {
    const unloadFrac = clamp(
      (t - midpointCaveEv.unloadStartSec) /
        Math.max(0.1, midpointCaveEv.unloadEndSec - midpointCaveEv.unloadStartSec),
      0,
      1
    );
    const unloadedCount = Math.floor(unloadFrac * beforeCaveItems.length);
    for (let i = 0; i < beforeCaveItems.length; i++) {
      if (i < unloadedCount) {
        caveUnloadedItems.push(beforeCaveItems[i]);
      } else {
        basketItems.push(beforeCaveItems[i]);
      }
    }
    basketItems.push(...afterCaveItems);
  }

  if (activeCaveEv?.kind === 'departure') {
    if (t < activeCaveEv.standUpSec) {
      caveChildPhase = 'sitting_fire';
    } else if (t < activeCaveEv.leaveStartSec) {
      caveChildPhase = 'waiting';
    } else {
      caveChildPhase = 'departing';
    }
    const enterZoom = lerp(
      0.16,
      1.0,
      smoothstep(activeCaveEv.startSec, activeCaveEv.startSec + 2.4, t)
    );
    const exitZoom =
      1 - smoothstep(activeCaveEv.leaveStartSec, activeCaveEv.leaveStartSec + 4.4, t);
    caveZoomBlend = clamp(Math.min(enterZoom, exitZoom), 0, 1);
    caveZoomTarget = 1.56;
  } else if (activeCaveEv?.kind === 'midpoint_unload') {
    if (t < activeCaveEv.unloadStartSec) {
      caveChildPhase = 'waiting';
    } else if (t < activeCaveEv.restStartSec) {
      caveChildPhase = 'unloading';
    } else if (t <= activeCaveEv.restEndSec + 0.35) {
      caveChildPhase = 'celebrating';
    } else {
      caveChildPhase = 'departing';
    }

    if (t >= activeCaveEv.restStartSec - 0.15 && t <= activeCaveEv.restEndSec + 0.4) {
      const enter = smoothstep(activeCaveEv.restStartSec - 0.15, activeCaveEv.restStartSec + 0.25, t);
      const exit = 1 - smoothstep(activeCaveEv.restEndSec, activeCaveEv.restEndSec + 0.4, t);
      caveCelebrateBlend = clamp(Math.min(enter, exit), 0, 1);
    }
  } else if (activeCaveEv?.kind === 'final_return') {
    if (t < activeCaveEv.arriveSec) {
      caveChildPhase = 'waiting';
    } else {
      caveChildPhase = 'celebrating';
      caveCelebrateBlend = smoothstep(activeCaveEv.arriveSec, activeCaveEv.arriveSec + 0.6, t);
    }
    caveZoomBlend =
      smoothstep(activeCaveEv.arriveSec - 2.0, activeCaveEv.arriveSec + 1.8, t) * 0.62;
    caveZoomTarget = 1.44;
  }

  const departureCaveEv =
    compiled.caveHomeEvents.find((e) => e.kind === 'departure') ?? null;

  let carryingSpearNow = false;
  if (departureCaveEv && t >= departureCaveEv.spearPickUpSec) {
    carryingSpearNow = true;
  }
  if (midpointCaveEv) {
    const midPut = midpointCaveEv.spearPutDownSec ?? midpointCaveEv.unloadStartSec;
    if (t >= midPut && t < midpointCaveEv.spearPickUpSec) {
      carryingSpearNow = false;
    } else if (t >= midpointCaveEv.spearPickUpSec) {
      carryingSpearNow = true;
    }
  }

  let caveSpearPickedUp = false;
  if (activeCaveEv?.kind === 'departure') {
    caveSpearPickedUp = t >= activeCaveEv.spearPickUpSec;
  } else if (activeCaveEv?.kind === 'midpoint_unload') {
    const midPut = activeCaveEv.spearPutDownSec ?? activeCaveEv.unloadStartSec;
    caveSpearPickedUp = t < midPut || t >= activeCaveEv.spearPickUpSec;
  } else if (activeCaveEv?.kind === 'final_return') {
    caveSpearPickedUp = true;
  } else {
    caveSpearPickedUp = carryingSpearNow;
  }

  const spearEquipped =
    activeCaveEv?.kind === 'departure' || activeCaveEv?.kind === 'midpoint_unload'
      ? carryingSpearNow || activeScene.prop === PropType.SPEAR
      : activeScene.prop === PropType.SPEAR ||
        Boolean(activeScene.gathering?.hasHuntingSpear) ||
        carryingSpearNow;
  const huntStalkBlend =
    span.state === CharacterBehaviorState.STALKING_PREY
      ? smoothstep(0, 0.45, localT)
      : 0;

  let diggingStrikePhase = 0;
  let isCurrentlyDigging = false;
  for (const ev of compiled.digEvents) {
    if (t >= ev.endSec) {
      nodeDigProgress[ev.nodeId] = 1;
    } else if (t >= ev.startSec) {
      const p = clamp((t - ev.startSec) / Math.max(0.1, ev.endSec - ev.startSec), 0, 1);
      nodeDigProgress[ev.nodeId] = p;
      diggingStrikePhase = (p * 3.5) % 1;
      isCurrentlyDigging = true;
      if (diggingStrikePhase > 0.48 && diggingStrikePhase < 0.64) {
        activeFoleyEvent = 'dig';
      }
    }
  }

  // Basket carry vs grounded world location
  const hasBasketProp =
    span.video3Tag?.basketCarriedOverride !== undefined
      ? span.video3Tag.basketCarriedOverride
      : activeScene.prop === PropType.BASKET;
  let basketCarried = hasBasketProp;
  let basketGroundBlend = 0;
  let basketGroundWorldDist: number | null = null;

  let activeGroundEv: BasketGroundEvent | null = null;
  for (const ev of compiled.basketGroundEvents) {
    if (ev.leaveAtHome) {
      if (t >= ev.putDownStartSec && t < ev.groundedStartSec) {
        activeGroundEv = ev;
        basketGroundWorldDist = ev.worldDistUnits;
        basketGroundBlend = smoothstep(ev.putDownStartSec, ev.groundedStartSec, t);
        break;
      }
      continue;
    }
    if (t >= ev.putDownStartSec && t <= ev.carriedResumeSec) {
      const charAtBasket =
        ev.pickUpStartSec < Infinity && Math.abs(dist - ev.worldDistUnits) <= 0.12;
      if (t < ev.groundedStartSec) {
        activeGroundEv = ev;
        basketGroundWorldDist = ev.worldDistUnits;
        basketGroundBlend = smoothstep(ev.putDownStartSec, ev.groundedStartSec, t);
      } else if (t < ev.pickUpStartSec) {
        basketCarried = false;
        if (charAtBasket) {
          activeGroundEv = ev;
          basketGroundWorldDist = ev.worldDistUnits;
          basketGroundBlend = 1;
        }
      } else {
        activeGroundEv = ev;
        basketGroundWorldDist = ev.worldDistUnits;
        basketGroundBlend = 1 - smoothstep(ev.pickUpStartSec, ev.carriedResumeSec, t);
      }
      break;
    }
  }

  // Digging stick held vs resting beside soil patch
  let diggingStickHeld = false;
  let diggingStickGroundWorldDist: number | null = null;
  for (const ev of compiled.diggingStickEvents) {
    if (t >= ev.pickUpStartSec && t < ev.putDownSec) {
      diggingStickHeld = t >= ev.pickUpStartSec + 0.35;
      break;
    }
    if (t >= ev.putDownSec) {
      diggingStickGroundWorldDist = ev.worldDistUnits;
    }
  }

  // Showcase close-up-then-wide camera curve (Scene 8 / final reveal)
  let basketCloseUpBlend = 0;
  for (const ev of compiled.showcaseEvents) {
    if (t >= ev.startSec && t <= ev.endSec) {
      const enter = smoothstep(ev.startSec, ev.startSec + 1.35, t);
      const exit = 1 - smoothstep(ev.closeUpEndSec - 1.1, ev.closeUpEndSec + 1.2, t);
      basketCloseUpBlend = clamp(Math.min(enter, exit), 0, 1);
      break;
    }
  }

  // Doubt question-marks curve when inspecting unfamiliar wild fruits/berries
  let doubtQuestionBlend = 0;
  let doubtProgress = 0;
  for (const ev of compiled.doubtEvents) {
    if (t >= ev.startSec && t <= ev.fadeEndSec) {
      const enter = ev.startSec <= 0.05 ? 1 : smoothstep(ev.startSec, ev.startSec + 0.35, t);
      const exit = 1 - smoothstep(ev.peakEndSec, ev.fadeEndSec, t);
      doubtQuestionBlend = clamp(Math.min(enter, exit), 0, 1);
      doubtProgress = clamp(
        (t - ev.startSec) / Math.max(0.25, ev.fadeEndSec - ev.startSec),
        0,
        1
      );
      break;
    }
  }

  // Evaluate 3D Arm IK smoothly across span transitions (C1 continuous, never snapping at span edges)
  const curArmIK = evaluateSpanArmIK(
    span,
    compiled,
    t,
    localT,
    pose,
    stridePhase,
    activeFoodEv,
    isCurrentlyDigging,
    diggingStrikePhase,
    basketCarried,
    activeGroundEv
  );

  let rightArmTarget = curArmIK.rightArmTarget;
  let rightArmTargetBlend = curArmIK.rightArmTargetBlend;
  let leftArmTarget = curArmIK.leftArmTarget;
  let leftArmTargetBlend = curArmIK.leftArmTargetBlend;
  const spearPickupReaching = curArmIK.spearPickupReaching;
  let waterDipPulse = curArmIK.waterDipPulse;
  let waterDipTilt = curArmIK.waterDipTilt;
  let waterDripLevel = curArmIK.waterDripLevel;
  let waterDrinkPulse = curArmIK.waterDrinkPulse;
  let pourWaterLevel = curArmIK.pourWaterLevel;
  let splashIntensity = curArmIK.splashIntensity;
  let saponinLatherLevel = curArmIK.saponinLatherLevel;

  const armBlendDur = Math.min(0.68, Math.max(0.32, span.transitionSec * 0.85), dur * 0.48);
  if (prevSpan && localT < armBlendDur) {
    const prevT = Math.max(prevSpan.startSec, prevSpan.endSec - 0.001);
    const prevLocalT = prevT - prevSpan.startSec;
    let prevActiveFood: FoodGatherEvent | null = null;
    for (const ev of compiled.foodEvents) {
      if (prevT >= ev.reachStartSec && prevT < ev.releaseSec) {
        prevActiveFood = ev;
        break;
      }
    }
    let prevDigging = false;
    let prevDigPhase = 0;
    for (const ev of compiled.digEvents) {
      if (prevT >= ev.startSec && prevT < ev.endSec) {
        const p = clamp((prevT - ev.startSec) / Math.max(0.1, ev.endSec - ev.startSec), 0, 1);
        prevDigging = true;
        prevDigPhase = (p * 3.5) % 1;
        break;
      }
    }
    let prevBasketCarried =
      prevSpan.video3Tag?.basketCarriedOverride !== undefined
        ? prevSpan.video3Tag.basketCarriedOverride
        : prevSpan.scene.prop === PropType.BASKET;
    let prevGroundEv: BasketGroundEvent | null = null;
    for (const ev of compiled.basketGroundEvents) {
      if (ev.leaveAtHome) {
        if (prevT >= ev.putDownStartSec && prevT < ev.groundedStartSec) {
          prevGroundEv = ev;
          break;
        }
        continue;
      }
      if (prevT >= ev.putDownStartSec && prevT <= ev.carriedResumeSec) {
        prevGroundEv = ev;
        if (prevT >= ev.groundedStartSec && prevT < ev.pickUpStartSec) {
          prevBasketCarried = false;
        }
        break;
      }
    }
    const prevArmIK = evaluateSpanArmIK(
      prevSpan,
      compiled,
      prevT,
      prevLocalT,
      prevSpan.toPose,
      prevSpan.endStridePhase,
      prevActiveFood,
      prevDigging,
      prevDigPhase,
      prevBasketCarried,
      prevGroundEv
    );
    const ease = smoothstep(0, armBlendDur, localT);
    rightArmTarget = lerpOptionalVec3Target(prevArmIK.rightArmTarget, curArmIK.rightArmTarget, ease);
    rightArmTargetBlend = lerp(prevArmIK.rightArmTargetBlend, curArmIK.rightArmTargetBlend, ease);
    leftArmTarget = lerpOptionalVec3Target(prevArmIK.leftArmTarget, curArmIK.leftArmTarget, ease);
    leftArmTargetBlend = lerp(prevArmIK.leftArmTargetBlend, curArmIK.leftArmTargetBlend, ease);
    waterDipPulse = lerp(prevArmIK.waterDipPulse, curArmIK.waterDipPulse, ease);
    waterDipTilt = lerp(prevArmIK.waterDipTilt, curArmIK.waterDipTilt, ease);
    waterDripLevel = lerp(prevArmIK.waterDripLevel, curArmIK.waterDripLevel, ease);
    waterDrinkPulse = lerp(prevArmIK.waterDrinkPulse, curArmIK.waterDrinkPulse, ease);
    pourWaterLevel = lerp(prevArmIK.pourWaterLevel, curArmIK.pourWaterLevel, ease);
    splashIntensity = lerp(prevArmIK.splashIntensity, curArmIK.splashIntensity, ease);
    saponinLatherLevel = lerp(prevArmIK.saponinLatherLevel, curArmIK.saponinLatherLevel, ease);
  }

  const v3 = span.video3Tag;
  const exprBlendDur = Math.max(0.2, Math.min(0.65, span.transitionSec * 0.85, dur * 0.45));
  const expressionBlend =
    span.prevExpression === span.expression ? 1 : smoothstep(0, exprBlendDur, localT);

  if (!heldFoodKind && v3?.heldFoodKind) {
    heldFoodKind = v3.heldFoodKind;
    heldFoodPosBlend = 1;
  }

  const sleepEase = smoothstep(0.04, 0.92, spanFrac);
  const sleepBlend = v3 ? lerp(v3.sleepFrom ?? 0, v3.sleepTo ?? 0, sleepEase) : 0;
  const wakeEyesOpen = v3 ? lerp(v3.wakeEyesFrom ?? 1, v3.wakeEyesTo ?? 1, smoothstep(0.08, 0.85, spanFrac)) : 1;
  const caveInteriorBlend = v3 ? lerp(v3.caveInteriorFrom ?? 0, v3.caveInteriorTo ?? 0, smoothstep(0, 1, spanFrac)) : 0;
  const waterContainerGroundBlend = v3 ? lerp(v3.waterGroundFrom ?? 0, v3.waterGroundTo ?? 0, smoothstep(0.15, 0.85, spanFrac)) : 0;
  const mouthCheekReactBlend = v3?.cheekReact ? Math.sin(spanFrac * Math.PI) * v3.cheekReact : 0;
  const yawnBlend = v3?.yawnPeak ? Math.sin(spanFrac * Math.PI) * v3.yawnPeak : 0;
  const privacyOccBlend = v3 ? lerp(v3.privacyOccFrom ?? 0, v3.privacyOccTo ?? 0, smoothstep(0, 0.45, spanFrac)) : 0;
  const fillCurve =
    span.state === CharacterBehaviorState.FILLING_WATER
      ? smoothstep(0.30, 0.68, spanFrac)
      : smoothstep(0.08, 0.9, spanFrac);
  const waterContainerFill = v3 ? lerp(v3.waterFillFrom ?? 0.14, v3.waterFillTo ?? 0.14, fillCurve) : 0.14;
  // Finite water cutoff: once vessel runs completely empty (<= 0.015), stop pouring & pouring-splash naturally
  const finiteWaterAllowance = smoothstep(0.015, 0.09, waterContainerFill);
  if (v3?.waterPour) {
    pourWaterLevel *= finiteWaterAllowance;
    if (v3.armIKMode === 'water_pour_wash') {
      splashIntensity *= lerp(0.10, 1.0, finiteWaterAllowance);
    }
  }
  const armDirtLevel = v3 ? lerp(v3.armDirtFrom ?? 0, v3.armDirtTo ?? 0, smoothstep(0.1, 0.9, spanFrac)) : 0;
  const clothesDebrisLevel = v3 ? lerp(v3.clothesDebrisFrom ?? 0, v3.clothesDebrisTo ?? 0, smoothstep(0.1, 0.9, spanFrac)) : 0;
  const educationalCardKind: EducationalCardKind = 'none';
  const educationalCardBlend = 0;
  const endLogoFadeBlend = v3?.endLogoFade ? smoothstep(0.45, 0.98, spanFrac) : 0;
  const communityPreset: CommunityPresetKind =
    v3?.communityPreset ??
    activeScene.video3Meta?.communityPreset ??
    (span.state === CharacterBehaviorState.SOCIAL_CAMP ? 'evening_gathering' : 'none');

  const crampBendBlend =
    v3 && (v3.crampBendFrom !== undefined || v3.crampBendTo !== undefined)
      ? lerp(v3.crampBendFrom ?? pose.crampBend, v3.crampBendTo ?? pose.crampBend, smoothstep(0.05, 0.92, spanFrac))
      : pose.crampBend;
  const painSqueezeBlend = v3
    ? lerp(v3.painSqueezeFrom ?? 0, v3.painSqueezeTo ?? 0, smoothstep(0.06, 0.9, spanFrac))
    : span.expression === FacialExpression.PAIN
      ? 0.85
      : 0;
  const furBloodStain = v3
    ? lerp(v3.furBloodStainFrom ?? 0, v3.furBloodStainTo ?? 0, smoothstep(0.05, 0.92, spanFrac))
    : activeScene.video3Meta?.furBloodStain ?? 0;
  const clothesWetLevel = v3
    ? lerp(v3.clothesWetFrom ?? 0, v3.clothesWetTo ?? 0, smoothstep(0.05, 0.92, spanFrac))
    : activeScene.video3Meta?.clothesWet ?? 0;
  const coldWindLevel = v3?.coldWindLevel ?? activeScene.video3Meta?.coldWindLevel ?? 0;
  const egyptCostumeBlend = 0;
  const rawV4Overlay: Video4OverlayKind =
    v3?.video4Overlay ?? activeScene.video3Meta?.video4Overlay ?? 'none';
  const video4Overlay: Video4OverlayKind =
    rawV4Overlay === 'closing_identity' ? 'closing_identity' : 'none';
  const video4OverlayBlend =
    video4Overlay === 'closing_identity' ? 1 : 0;
  const camPivotYOffsetMul =
    video4PivotYOverride !== null
      ? video4PivotYOverride
      : v3
        ? lerp(v3.camPivotYFrom ?? 0, v3.camPivotYTo ?? v3.camPivotYFrom ?? 0, smoothstep(0.04, 0.94, spanFrac))
        : 0;
  const heldPropKind =
    v3?.heldPropKind ??
    (activeScene.prop === PropType.SKIN_WATER_CONTAINER
      ? 'skin_water_container'
      : activeScene.prop === PropType.PLANT_FIBRES
        ? 'plant_fibres'
        : activeScene.prop === PropType.MOSS_BUNDLE
          ? 'moss_bundle'
          : activeScene.prop === PropType.FIREWOOD_BUNDLE
            ? 'firewood_bundle'
            : 'none');

  const groundedWaterVessels: GroundedWaterVesselState[] = compiled.waterGroundEvents
    .filter((ev) => t >= ev.groundedStartSec && t < ev.pickUpStartSec)
    .map((ev) => ({
      kind: ev.kind,
      worldDistUnits: ev.worldDistUnits,
      fillLevel: ev.fillLevel,
      facingDir: ev.facingDir,
      sceneIndex: ev.sceneIndex,
      zone: ev.zone,
    }));

  const groundedBaskets: GroundedBasketState[] = [];
  let prevHomeDeliveredSec = -Infinity;
  for (const ev of compiled.basketGroundEvents) {
    const isPermanent = Boolean(ev.leaveAtHome) || ev.pickUpStartSec === Infinity;
    const isCharacterAtBasket =
      !ev.leaveAtHome &&
      ev.pickUpStartSec < Infinity &&
      Math.abs(dist - ev.worldDistUnits) <= 0.12;
    if (
      t >= ev.groundedStartSec &&
      t < ev.pickUpStartSec &&
      (ev.leaveAtHome || !isCharacterAtBasket)
    ) {
      const itemsForThisBasket = compiled.foodEvents
        .filter(
          (fe) =>
            !fe.eatAfterPick &&
            fe.dropSec > prevHomeDeliveredSec &&
            fe.dropSec <= ev.groundedStartSec
        )
        .map((fe) => fe.foodKind);
      groundedBaskets.push({
        worldDistUnits: ev.leaveAtHome
          ? ev.worldDistUnits
          : ev.worldDistUnits + (ev.facingDir ?? 1) * ((17.7 * 6) / 580),
        items: itemsForThisBasket,
        facingDir: ev.facingDir ?? 1,
        sceneIndex: ev.sceneIndex ?? span.sceneIndex,
        zone: ev.zone,
      });
    }
    if (isPermanent && t >= ev.groundedStartSec) {
      prevHomeDeliveredSec = Math.max(prevHomeDeliveredSec, ev.groundedStartSec);
    }
  }

  const behavior: BehaviorFrameState = {
    behaviorState: span.state,
    behaviorLabel: CHARACTER_BEHAVIOR_LABELS[span.state],
    speedMultiplier: speedMul,
    distanceUnits: dist,
    stridePhase,
    stopBlend: pose.stop,
    runBlend: pose.run,
    crouchBlend: pose.crouch,
    kneelBlend: pose.kneel,
    bendPickupBlend: pose.bendPickup,
    handsOnKneesBlend: pose.handsOnKnees,
    chinHandBlend: pose.chinHand,
    fatigueBlend: pose.fatigue,
    restBlend: pose.rest,
    wipeSweatBlend: pose.wipeSweat,
    sitRockBlend: pose.sitRock,
    sitLogBlend: pose.sitLog,
    restTreeBlend: pose.restTree,
    sitGroundBlend: pose.sitGround,
    sitCampfireBlend: pose.sitCampfire,
    shelterBlend: pose.shelter,
    lookHorizonBlend: pose.lookHorizon,
    observeWildlifeBlend: pose.observeWildlife,
    lookDownBlend: pose.lookDown,
    standUpBlend: standUpPulse,
    faceViewerBlend: pose.faceViewer,
    lookGlance,
    headPitch,
    breathPhase,
    breathRate,
    breathDepth,
    exertion,
    activeExpression: span.expression,
    isMoving: pose.stop < 0.58 && speedMul > 0.08,
    rightArmTarget,
    rightArmTargetBlend,
    leftArmTarget,
    leftArmTargetBlend,
    basketCarried,
    basketGroundBlend,
    basketGroundWorldDist,
    diggingStickHeld,
    diggingStickGroundWorldDist,
    diggingStrikePhase,
    heldFoodKind,
    heldFoodPosBlend,
    basketItems,
    pickedNodeItems,
    nodeDigProgress,
    basketCloseUpBlend,
    doubtQuestionBlend,
    doubtProgress,
    thoughtBubbleBlend:
      (span.state === CharacterBehaviorState.THINKING || pose.chinHand > 0.45) &&
      doubtQuestionBlend < 0.05 &&
      sleepBlend < 0.1
        ? clamp(
            smoothstep(0, 0.35, localT) *
              (1 - smoothstep(Math.max(0.4, dur - 0.35), dur, localT)),
            0,
            1
          )
        : 0,
    thoughtProgress:
      span.state === CharacterBehaviorState.THINKING || pose.chinHand > 0.45
        ? clamp(localT / Math.max(0.4, dur), 0, 1)
        : 0,
    activeFoleyEvent,
    spearEquipped,
    spearPickupReaching,
    huntStalkBlend,
    caveUnloadedItems,
    caveCelebrateBlend,
    caveChildPhase,
    caveSpearPickedUp,
    caveZoomBlend,
    caveZoomTarget,
    activeCaveNodeId: activeCaveEv?.nodeId ?? null,
    unloadedCaveNodeId:
      midpointCaveEv && t >= midpointCaveEv.unloadStartSec
        ? midpointCaveEv.nodeId
        : null,
    prevExpression: span.prevExpression,
    expressionBlend,
    sleepBlend,
    yawnBlend,
    privacyOccBlend,
    waterContainerCarried: Boolean(v3?.waterCarried) || (activeScene.prop === PropType.WATER_CONTAINER && v3?.waterCarried !== false),
    waterContainerFill,
    waterDipPulse,
    waterDipTilt,
    waterDripLevel,
    waterDrinkPulse,
    splashIntensity,
    armDirtLevel,
    hairGroomPhase: v3?.hairGroom ? spanFrac : 0,
    heldLeafKind: v3?.leafKind ?? (activeScene.prop === PropType.BROAD_LEAF ? 'broad_leaf' : 'none'),
    heldTwigActive: Boolean(v3?.twigActive) || (activeScene.prop === PropType.TOOTH_TWIG && v3?.twigActive !== false),
    heldCombActive: Boolean(v3?.combActive) || (activeScene.prop === PropType.GROOMING_COMB && v3?.combActive !== false),
    educationalCardKind,
    educationalCardBlend,
    endLogoFadeBlend,
    video3Zone: activeScene.video3Meta?.zone ?? 'woodland_trail',
    caveInteriorBlend,
    wakeEyesOpen,
    waterContainerGroundBlend,
    mouthCheekReactBlend,
    communityPreset,
    showNearbyStream: false,
    showIrritantPlant: Boolean(v3?.showIrritantPlant),
    insectLevel: v3?.insectLevel ?? 0,
    clothesDebrisLevel,
    birthCarePhase: v3?.birthCarePhase ?? 'none',
    camZoomMul,
    camPanXBias,
    camPanYBias,
    pourWaterLevel,
    saponinLatherLevel,
    facingDir: pose.facingDir,
    crampBendBlend,
    painSqueezeBlend,
    furBloodStain,
    clothesWetLevel,
    coldWindLevel,
    egyptCostumeBlend,
    video4Overlay,
    video4OverlayBlend,
    video4OverlayProgress: spanFrac,
    video4Focus:
      video4FocusOverride ??
      v3?.video4Focus ??
      activeScene.video3Meta?.video4Focus ??
      'default',
    camPivotYOffsetMul,
    heldPropKind,
    fibreTwistPhase: span.state === CharacterBehaviorState.TWISTING_FIBRES ? t : 0,
    groundedWaterVessels,
    groundedBaskets,
    pregnancyBelly: 0,
    babyCareMode: 'none',
    activeWaterFoley: v3?.foley ?? 'none',
  };

  return {
    behavior,
    activeSpan: span,
    activeScene,
    prevScene,
    nextScene,
    sceneLocalTime,
    blendAlpha,
    totalDurationSec: compiled.totalDurationSec,
    propAnchors: compiled.propAnchors,
  };
}

export function getSuggestedGaitForBehavior(
  behavior: BehaviorFrameState,
  fallback: GaitStyle
): GaitStyle {
  if (behavior.fatigueBlend > 0.45) return GaitStyle.TIRED;
  if (behavior.lookDownBlend > 0.35 || behavior.observeWildlifeBlend > 0.35) {
    return GaitStyle.CAUTIOUS;
  }
  return fallback;
}
