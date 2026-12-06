import {
  ActionMode,
  BiblicalCharacterId,
  BoilTarget,
  CharacterBehaviorState,
  EnvironmentId,
  FacialExpression,
  GaitStyle,
  PropType,
  SceneConfig,
  TimeOfDay,
  WalkDirection,
  WeatherType,
} from '../types/animation';
import {
  CharacterAppearanceProfile,
  getBiblicalCharacterProfile,
} from '../data/characters';
import { CHARACTER_BEHAVIOR_LABELS } from '../data/presets';
import {
  type BehaviorFrameState,
  sampleNaturalDigStroke,
  type Vec3Target,
} from './behaviorController';
import {
  drawFoodItem,
  drawWoodenDiggingStick,
  drawWovenBasketDetailed,
} from './gatheringRenderer';
import {
  drawBroadLeafProp,
  drawGroomingCombProp,
  drawToothTwigProp,
  drawWaterContainerProp,
} from './hygieneRenderer';
import {
  drawFirewoodBundleProp,
  drawMossBundleProp,
  drawPlantFibresProp,
  drawSkinWaterContainerProp,
} from './video4Renderer';
import {
  drawBabyCarryingSling,
  drawNewbornBabyBundle,
} from './video5Renderer';

export type { BehaviorFrameState };

export interface GaitKinematics {
  strideFreqHz: number;
  strideLength: number;
  hipBob: number;
  torsoLean: number;
  kneeBendBase: number;
  armSwingAmp: number;
  headNodAmp: number;
  crouch: number;
}

export interface SceneLightingContext {
  shadowDirX: number;
  shadowLength: number;
  shadowOpacity: number;
  fireFlicker: number;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface ProjectedPt {
  sx: number;
  sy: number;
  depth: number;
  persp: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function smoothMin(a: number, b: number, k = 1.4): number {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return lerp(b, a, h) - k * h * (1 - h);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [isNaN(r) ? 200 : r, isNaN(g) ? 160 : g, isNaN(b) ? 130 : b];
  }
  const num = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(num)) return [215, 170, 132];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function lerpHexColor(hexA: string, hexB: string, t: number): string {
  const k = clamp(t, 0, 1);
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(lerp(r1, r2, k));
  const g = Math.round(lerp(g1, g2, k));
  const b = Math.round(lerp(b1, b2, k));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function rgbaFromHex(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

export function getGaitKinematics(gait: GaitStyle, walkSpeed: number): GaitKinematics {
  const speed = clamp(walkSpeed, 0.4, 1.6);
  switch (gait) {
    case GaitStyle.SLOW_JOURNEY:
      return {
        strideFreqHz: 0.84 * speed,
        strideLength: 22,
        hipBob: 3.0,
        torsoLean: 0.03,
        kneeBendBase: 0.03,
        armSwingAmp: 0.50,
        headNodAmp: 0.018,
        crouch: 0,
      };
    case GaitStyle.TIRED:
      return {
        strideFreqHz: 0.72 * speed,
        strideLength: 20,
        hipBob: 2.8,
        torsoLean: 0.08,
        kneeBendBase: 0.04,
        armSwingAmp: 0.34,
        headNodAmp: 0.04,
        crouch: 0,
      };
    case GaitStyle.CAUTIOUS:
      return {
        strideFreqHz: 0.8 * speed,
        strideLength: 21,
        hipBob: 2.6,
        torsoLean: 0.04,
        kneeBendBase: 0.03,
        armSwingAmp: 0.38,
        headNodAmp: 0.018,
        crouch: 0,
      };
    case GaitStyle.NATURAL:
    default:
      return {
        strideFreqHz: 0.92 * speed,
        strideLength: 24,
        hipBob: 3.4,
        torsoLean: 0.03,
        kneeBendBase: 0.03,
        armSwingAmp: 0.56,
        headNodAmp: 0.02,
        crouch: 0,
      };
  }
}

interface InstantMotionSample {
  speedMul: number;
  stopBlend: number;
  run: number;
  crouch: number;
  kneel: number;
  chinHand: number;
  fatigue: number;
  rest: number;
  wipeSweat: number;
  sitRock: number;
  restTree: number;
  lookHorizon: number;
  observeWildlife: number;
  standUp: number;
  faceViewer: number;
  glance: number;
  expr: FacialExpression;
}

function sampleInstantMotion(
  mode: ActionMode,
  localTime: number,
  durationSec: number,
  baseExpression: FacialExpression
): InstantMotionSample {
  const base: InstantMotionSample = {
    speedMul: 1.0,
    stopBlend: 0,
    run: 0,
    crouch: 0,
    kneel: 0,
    chinHand: 0,
    fatigue: 0,
    rest: 0,
    wipeSweat: 0,
    sitRock: 0,
    restTree: 0,
    lookHorizon: 0,
    observeWildlife: 0,
    standUp: 0,
    faceViewer: 0,
    glance: 0,
    expr: baseExpression,
  };

  if (mode === ActionMode.WALK_SLOW) {
    return base;
  }

  if (mode === ActionMode.WALK_LOOK_AROUND) {
    const glance = Math.sin(localTime * 0.55) * 0.48;
    const faceTurn = Math.max(0, Math.sin(localTime * 0.35)) * 0.18;
    return {
      ...base,
      speedMul: 0.92,
      faceViewer: faceTurn,
      glance,
      expr: FacialExpression.CURIOUS,
    };
  }

  if (mode === ActionMode.STOP_OBSERVE) {
    const cycle = Math.min(12, Math.max(9.5, durationSec));
    const u = (localTime % cycle) / cycle;
    const stopBlend = smoothstep(0.24, 0.31, u) * (1 - smoothstep(0.68, 0.75, u));
    const glance = stopBlend > 0.3 ? Math.sin((u - 0.3) * Math.PI * 2.5) * 0.52 : 0;
    return {
      ...base,
      speedMul: Math.max(0, 1 - stopBlend),
      stopBlend,
      faceViewer: stopBlend * 0.25,
      glance,
      expr: stopBlend > 0.35 ? FacialExpression.CURIOUS : baseExpression,
    };
  }

  if (mode === ActionMode.LOOK_THOUGHTFUL) {
    const cycle = Math.min(12, Math.max(9.5, durationSec));
    const u = (localTime % cycle) / cycle;
    const stopBlend = smoothstep(0.22, 0.29, u) * (1 - smoothstep(0.66, 0.73, u));
    const chinHand = smoothstep(0.26, 0.33, u) * (1 - smoothstep(0.61, 0.68, u));
    const glance = stopBlend > 0.4 ? Math.sin((u - 0.3) * Math.PI * 1.8) * 0.28 : 0;
    return {
      ...base,
      speedMul: Math.max(0, 1 - stopBlend),
      stopBlend,
      chinHand,
      faceViewer: stopBlend * 0.32,
      glance,
      expr: stopBlend > 0.35 ? FacialExpression.THOUGHTFUL : baseExpression,
    };
  }

  if (mode === ActionMode.LOOK_TIRED) {
    const cycle = Math.min(12, Math.max(9.5, durationSec));
    const u = (localTime % cycle) / cycle;
    const fatigue = 0.85 * (1 - smoothstep(0.78, 0.92, u));
    const stopBlend = smoothstep(0.26, 0.33, u) * (1 - smoothstep(0.68, 0.75, u));
    const rest = smoothstep(0.31, 0.38, u) * (1 - smoothstep(0.64, 0.71, u));
    return {
      ...base,
      speedMul: 0.74 * (1 - stopBlend),
      stopBlend,
      fatigue,
      rest,
      faceViewer: stopBlend * 0.2,
      expr: fatigue > 0.35 ? FacialExpression.SAD : baseExpression,
    };
  }

  if (mode === ActionMode.WIPE_SWEAT) {
    const cycle = Math.min(12, Math.max(9.5, durationSec));
    const u = (localTime % cycle) / cycle;
    const stopBlend = smoothstep(0.24, 0.31, u) * (1 - smoothstep(0.66, 0.73, u));
    const wipeSweat = smoothstep(0.29, 0.36, u) * (1 - smoothstep(0.60, 0.67, u));
    return {
      ...base,
      speedMul: 0.85 * (1 - stopBlend),
      stopBlend,
      fatigue: 0.55,
      wipeSweat,
      faceViewer: stopBlend * 0.22,
      expr: wipeSweat > 0.3 ? FacialExpression.SAD : baseExpression,
    };
  }

  if (mode === ActionMode.SIT_ROCK) {
    // Walks calmly, sits briefly (<= 5.4s total stay), rises, and continues walking onward
    const cycle = 12.0;
    const tCycle = localTime % cycle;
    const stopBlend = smoothstep(1.2, 1.9, tCycle) * (1 - smoothstep(6.0, 6.7, tCycle));
    const sitRock = smoothstep(1.6, 2.4, tCycle) * (1 - smoothstep(5.0, 5.9, tCycle));
    const standUp = smoothstep(5.0, 5.8, tCycle) * (1 - smoothstep(6.0, 6.8, tCycle));
    const glance = sitRock > 0.5 ? Math.sin(localTime * 0.45) * 0.32 : 0;
    return {
      ...base,
      speedMul: Math.max(0, 1 - stopBlend),
      stopBlend,
      sitRock,
      standUp,
      faceViewer: sitRock * 0.24,
      glance,
      expr: sitRock > 0.5 ? FacialExpression.THOUGHTFUL : baseExpression,
    };
  }

  if (mode === ActionMode.REST_TREE) {
    // Walks beside trailside tree, rests briefly (<= 5.4s total stay), rises, and continues walking onward
    const cycle = 12.0;
    const tCycle = localTime % cycle;
    const stopBlend = smoothstep(1.2, 1.9, tCycle) * (1 - smoothstep(6.0, 6.7, tCycle));
    const restTree = smoothstep(1.6, 2.4, tCycle) * (1 - smoothstep(5.0, 5.9, tCycle));
    const standUp = smoothstep(5.0, 5.8, tCycle) * (1 - smoothstep(6.0, 6.8, tCycle));
    const glance = restTree > 0.5 ? Math.sin(localTime * 0.4) * 0.26 : 0;
    return {
      ...base,
      speedMul: Math.max(0, 1 - stopBlend),
      stopBlend,
      restTree,
      standUp,
      faceViewer: restTree * 0.2,
      glance,
      expr: restTree > 0.5 ? FacialExpression.HAPPY : baseExpression,
    };
  }

  if (mode === ActionMode.LOOK_HORIZON) {
    const cycle = Math.min(12, Math.max(9.5, durationSec));
    const u = (localTime % cycle) / cycle;
    const stopBlend = smoothstep(0.22, 0.29, u) * (1 - smoothstep(0.67, 0.74, u));
    const lookHorizon = smoothstep(0.26, 0.33, u) * (1 - smoothstep(0.63, 0.70, u));
    const glance = lookHorizon * 0.45;
    return {
      ...base,
      speedMul: Math.max(0, 1 - stopBlend),
      stopBlend,
      lookHorizon,
      faceViewer: lookHorizon * 0.14,
      glance,
      expr: lookHorizon > 0.3 ? FacialExpression.CONFIDENT : baseExpression,
    };
  }

  if (mode === ActionMode.OBSERVE_WILDLIFE) {
    const cycle = Math.min(12, Math.max(9.5, durationSec));
    const u = (localTime % cycle) / cycle;
    const stopBlend = smoothstep(0.22, 0.29, u) * (1 - smoothstep(0.67, 0.74, u));
    const observeWildlife = smoothstep(0.26, 0.33, u) * (1 - smoothstep(0.62, 0.69, u));
    const glance = observeWildlife > 0.2 ? Math.sin((u - 0.25) * Math.PI * 2) * 0.42 : 0;
    return {
      ...base,
      speedMul: Math.max(0, 1 - stopBlend),
      stopBlend,
      observeWildlife,
      faceViewer: observeWildlife * 0.18,
      glance,
      expr: observeWildlife > 0.3 ? FacialExpression.CURIOUS : baseExpression,
    };
  }

  if (mode === ActionMode.STAND_UP_RESUME) {
    // Begins from seated height, rises gently over 0..3.4s, then walks slowly onward
    const seatedRemain = 1 - smoothstep(0.5, 2.5, localTime);
    const stopRemain = 1 - smoothstep(2.0, 3.4, localTime);
    return {
      ...base,
      speedMul: Math.max(0, 1 - stopRemain),
      stopBlend: stopRemain,
      sitRock: seatedRemain,
      standUp: smoothstep(0.3, 2.6, localTime) * (1 - smoothstep(2.8, 3.8, localTime)),
      faceViewer: seatedRemain * 0.22,
      expr: baseExpression,
    };
  }

  if (mode === ActionMode.TRACK_FOOTPRINTS) {
    const cycle = Math.min(12, Math.max(9.5, durationSec));
    const u = (localTime % cycle) / cycle;
    const stopBlend = smoothstep(0.18, 0.26, u) * (1 - smoothstep(0.72, 0.80, u));
    const crouch = smoothstep(0.24, 0.34, u) * (1 - smoothstep(0.64, 0.72, u));
    const standUp = smoothstep(0.64, 0.72, u) * (1 - smoothstep(0.74, 0.82, u));
    return {
      ...base,
      speedMul: Math.max(0, 1 - stopBlend),
      stopBlend,
      crouch,
      standUp,
      glance: crouch > 0.2 ? Math.sin(localTime * 1.4) * 0.22 : 0,
      expr: crouch > 0.3 ? FacialExpression.CONCENTRATING : baseExpression,
    };
  }

  if (mode === ActionMode.RUN_JOURNEY) {
    const cycle = Math.min(12, Math.max(9.5, durationSec));
    const u = (localTime % cycle) / cycle;
    const run = smoothstep(0.10, 0.18, u) * (1 - smoothstep(0.56, 0.64, u));
    const stopBlend = smoothstep(0.58, 0.66, u) * (1 - smoothstep(0.84, 0.92, u));
    const rest = smoothstep(0.62, 0.70, u) * (1 - smoothstep(0.82, 0.89, u));
    return {
      ...base,
      speedMul: stopBlend > 0.4 ? Math.max(0, 1 - stopBlend) : lerp(0.95, 1.55, run),
      stopBlend,
      run,
      fatigue: Math.max(run * 0.35, rest * 0.8),
      rest,
      faceViewer: rest * 0.2,
      expr: rest > 0.35 ? FacialExpression.TIRED : run > 0.4 ? FacialExpression.DETERMINED : baseExpression,
    };
  }

  if (mode === ActionMode.COLLECT_WATER || mode === ActionMode.WASH_RIVERBANK) {
    const cycle = Math.min(12, Math.max(9.5, durationSec));
    const u = (localTime % cycle) / cycle;
    const stopBlend = smoothstep(0.18, 0.26, u) * (1 - smoothstep(0.74, 0.82, u));
    const kneel = smoothstep(0.26, 0.35, u) * (1 - smoothstep(0.65, 0.74, u));
    return {
      ...base,
      speedMul: Math.max(0, 1 - stopBlend),
      stopBlend,
      kneel,
      faceViewer: kneel * 0.22,
      expr: kneel > 0.3 ? FacialExpression.CONCENTRATING : baseExpression,
    };
  }

  return base;
}

export function getSceneDistanceUnits(scene: SceneConfig): number {
  const dtStep = 0.05;
  const safeT = Math.max(0, scene.durationSec);
  const steps = Math.floor(safeT / dtStep);
  const rem = safeT - steps * dtStep;
  let dist = 0;
  for (let i = 0; i < steps; i++) {
    const sample = sampleInstantMotion(
      scene.actionMode,
      (i + 0.5) * dtStep,
      scene.durationSec,
      scene.expression
    );
    dist += sample.speedMul * dtStep;
  }
  if (rem > 0) {
    const sample = sampleInstantMotion(
      scene.actionMode,
      steps * dtStep + rem * 0.5,
      scene.durationSec,
      scene.expression
    );
    dist += sample.speedMul * rem;
  }
  return dist;
}

export function resolveBehaviorAtTime(
  scene: SceneConfig,
  sceneLocalTimeSec: number,
  priorDistanceUnits = 0
): BehaviorFrameState {
  const kin = getGaitKinematics(scene.gait, scene.walkSpeed);
  const dtStep = 0.05;
  const safeT = Math.max(0, sceneLocalTimeSec);
  const steps = Math.floor(safeT / dtStep);
  const rem = safeT - steps * dtStep;

  let localDist = 0;
  let strideAccum = 0;

  for (let i = 0; i < steps; i++) {
    const sample = sampleInstantMotion(
      scene.actionMode,
      (i + 0.5) * dtStep,
      scene.durationSec,
      scene.expression
    );
    localDist += sample.speedMul * dtStep;
    const freqMul = 1 - sample.fatigue * 0.16;
    strideAccum += sample.speedMul * Math.max(0.55, freqMul) * dtStep;
  }

  if (rem > 0) {
    const sample = sampleInstantMotion(
      scene.actionMode,
      steps * dtStep + rem * 0.5,
      scene.durationSec,
      scene.expression
    );
    localDist += sample.speedMul * rem;
    const freqMul = 1 - sample.fatigue * 0.16;
    strideAccum += sample.speedMul * Math.max(0.55, freqMul) * rem;
  }

  const instant = sampleInstantMotion(
    scene.actionMode,
    safeT,
    scene.durationSec,
    scene.expression
  );

  const totalDist = priorDistanceUnits + localDist;
  const fallbackState =
    instant.stopBlend > 0.55
      ? instant.crouch > 0.4
        ? CharacterBehaviorState.CROUCHING
        : instant.kneel > 0.4
          ? CharacterBehaviorState.OBSERVING
          : instant.wipeSweat > 0.4
            ? CharacterBehaviorState.WIPING_SWEAT
            : instant.sitRock > 0.4 || instant.restTree > 0.4
              ? CharacterBehaviorState.RESTING
              : instant.fatigue > 0.5
                ? CharacterBehaviorState.FATIGUED
                : instant.chinHand > 0.4
                  ? CharacterBehaviorState.THINKING
                  : CharacterBehaviorState.OBSERVING
      : instant.run > 0.45
        ? CharacterBehaviorState.RUNNING
        : CharacterBehaviorState.WALKING;

  return {
    behaviorState: fallbackState,
    behaviorLabel: CHARACTER_BEHAVIOR_LABELS[fallbackState],
    speedMultiplier: instant.speedMul,
    distanceUnits: totalDist,
    stridePhase: (priorDistanceUnits + strideAccum) * kin.strideFreqHz * Math.PI * 2,
    stopBlend: instant.stopBlend,
    runBlend: instant.run,
    crouchBlend: instant.crouch,
    kneelBlend: instant.kneel,
    bendPickupBlend: 0,
    handsOnKneesBlend: instant.rest,
    chinHandBlend: instant.chinHand,
    fatigueBlend: instant.fatigue,
    restBlend: instant.rest,
    wipeSweatBlend: instant.wipeSweat,
    sitRockBlend: instant.sitRock,
    sitLogBlend: 0,
    restTreeBlend: instant.restTree,
    sitGroundBlend: 0,
    sitCampfireBlend: 0,
    shelterBlend: 0,
    lookHorizonBlend: instant.lookHorizon,
    observeWildlifeBlend: instant.observeWildlife,
    lookDownBlend: Math.max(instant.crouch * 0.78, instant.kneel * 0.42),
    standUpBlend: instant.standUp,
    faceViewerBlend: instant.faceViewer,
    lookGlance: instant.glance,
    headPitch: instant.crouch * 0.2 + instant.kneel * 0.14,
    breathPhase: safeT * (1.9 + instant.fatigue * 2.2),
    breathRate: 1.9 + instant.fatigue * 2.2,
    breathDepth: 0.95 + instant.fatigue * 1.3,
    exertion: instant.fatigue * 0.75,
    activeExpression: instant.expr,
    isMoving: instant.stopBlend < 0.58 && instant.speedMul > 0.08,
    rightArmTarget: null,
    rightArmTargetBlend: 0,
    leftArmTarget: null,
    leftArmTargetBlend: 0,
    basketCarried: false,
    basketGroundBlend: 0,
    basketGroundWorldDist: null,
    diggingStickHeld: false,
    diggingStickGroundWorldDist: null,
    diggingStrikePhase: 0,
    heldFoodKind: null,
    heldFoodPosBlend: 0,
    basketItems: [],
    pickedNodeItems: {},
    nodeDigProgress: {},
    basketCloseUpBlend: 0,
    doubtQuestionBlend: 0,
    doubtProgress: 0,
    thoughtBubbleBlend:
      scene.actionMode === ActionMode.LOOK_THOUGHTFUL &&
      instant.stopBlend > 0.35 &&
      instant.chinHand > 0.25
        ? Math.min(1, Math.max(0, instant.chinHand * 1.15))
        : 0,
    thoughtProgress:
      scene.actionMode === ActionMode.LOOK_THOUGHTFUL
        ? Math.min(
            1,
            Math.max(
              0,
              ((safeT % Math.min(12, Math.max(9.5, scene.durationSec))) /
                Math.min(12, Math.max(9.5, scene.durationSec)) -
                0.25) /
                0.42
            )
          )
        : 0,
    activeFoleyEvent: 'none',
    spearEquipped: scene.prop === PropType.SPEAR,
    huntStalkBlend: 0,
    caveUnloadedItems: [],
    caveCelebrateBlend: 0,
    caveChildPhase: 'waiting',
    caveSpearPickedUp: false,
    caveZoomBlend: 0,
    caveZoomTarget: 1.56,
    activeCaveNodeId: null,
    unloadedCaveNodeId: null,
    spearPickupReaching: false,
    prevExpression: instant.expr,
    expressionBlend: 1,
    sleepBlend: 0,
    yawnBlend: 0,
    privacyOccBlend: 0,
    waterContainerCarried: scene.prop === PropType.WATER_CONTAINER,
    waterContainerFill: scene.video3Meta?.waterFillTarget ?? 0.2,
    waterDipPulse: 0,
    waterDipTilt: 0.08,
    waterDripLevel: 0,
    waterDrinkPulse: 0,
    splashIntensity: 0,
    armDirtLevel: 0,
    hairGroomPhase: 0,
    heldLeafKind: scene.prop === PropType.BROAD_LEAF ? 'broad_leaf' : 'none',
    heldTwigActive: scene.prop === PropType.TOOTH_TWIG,
    heldCombActive: scene.prop === PropType.GROOMING_COMB,
    heldPropKind:
      scene.prop === PropType.SKIN_WATER_CONTAINER
        ? 'skin_water_container'
        : scene.prop === PropType.PLANT_FIBRES
          ? 'plant_fibres'
          : scene.prop === PropType.MOSS_BUNDLE
            ? 'moss_bundle'
            : scene.prop === PropType.FIREWOOD_BUNDLE
              ? 'firewood_bundle'
              : 'none',
    educationalCardKind: 'none',
    educationalCardBlend: 0,
    endLogoFadeBlend: 0,
    video3Zone: scene.video3Meta?.zone ?? 'woodland_trail',
    activeWaterFoley: 'none',
    caveInteriorBlend: 0,
    wakeEyesOpen: 1,
    waterContainerGroundBlend: 0,
    mouthCheekReactBlend: 0,
    communityPreset: 'none',
    showNearbyStream: false,
    showIrritantPlant: false,
    insectLevel: 0,
    clothesDebrisLevel: 0,
    birthCarePhase: 'none',
    camZoomMul: 1,
    camPanXBias: 0,
    camPanYBias: 0,
    pourWaterLevel: 0,
    saponinLatherLevel: 0,
    facingDir: 1,
    crampBendBlend: 0,
    painSqueezeBlend: 0,
    furBloodStain: 0,
    clothesWetLevel: 0,
    coldWindLevel: 0,
    egyptCostumeBlend: 0,
    video4Overlay: 'none',
    video4OverlayBlend: 0,
    video4OverlayProgress: 0,
    video4Focus: 'default',
    camPivotYOffsetMul: 0,
    fibreTwistPhase: 0,
    groundedWaterVessels: [],
    groundedBaskets: [],
    pregnancyBelly: 0,
    babyCareMode: 'none',
  };
}

// Stick-Gen 3D-to-2.5D Weak-Perspective Camera Projection
function projectPoint(
  p: Vec3,
  yawRad: number,
  groundX: number,
  groundY: number,
  scale: number
): ProjectedPt {
  const sinY = Math.sin(yawRad);
  const cosY = Math.cos(yawRad);
  // Rotate local character (x = forward, z = right) into camera frame
  const camX = p.x * sinY + p.z * cosY;
  const camZ = p.x * cosY - p.z * sinY; // +camZ is closer to camera
  const persp = 1 + camZ * 0.0016;
  return {
    sx: groundX + camX * persp * scale,
    sy: groundY - p.y * persp * scale,
    depth: camZ,
    persp: persp * scale,
  };
}

// Analytical 3D Two-Bone IK solver (hip -> knee -> ankle) with forward-bending knee pole
function solveLegIK3D(
  hip: Vec3,
  ankleTarget: Vec3,
  thighLen: number,
  shinLen: number,
  poleVec: Vec3 = { x: 1, y: 0, z: 0 }
): { knee: Vec3; ankle: Vec3 } {
  const dx = ankleTarget.x - hip.x;
  const dy = ankleTarget.y - hip.y;
  const dz = ankleTarget.z - hip.z;
  const rawDist = Math.hypot(dx, dy, dz);
  const hardMaxReach = (thighLen + shinLen) * 0.9945;
  const softThreshold = hardMaxReach - 2.6;
  const minReach = Math.abs(thighLen - shinLen) + 4;
  const safeRaw = Math.max(minReach, rawDist);
  const dist =
    safeRaw <= softThreshold
      ? safeRaw
      : softThreshold + ((safeRaw - softThreshold) * 2.6) / (2.6 + (safeRaw - softThreshold));

  // Clamped ankle target so legs never snap or detach
  const scaleBack = rawDist > 0.001 ? dist / rawDist : 1;
  const ankle: Vec3 = {
    x: hip.x + dx * scaleBack,
    y: hip.y + dy * scaleBack,
    z: hip.z + dz * scaleBack,
  };

  // Law of cosines for knee hinge angle (avoid singular derivative near 1.0)
  const a = clamp(
    (thighLen * thighLen + dist * dist - shinLen * shinLen) /
      (2 * thighLen * dist),
    -0.996,
    0.996
  );
  const cosAngle = a;
  const sinAngle = Math.sqrt(Math.max(0, 1 - cosAngle * cosAngle));

  // Unit vector from hip to ankle
  const ux = (ankle.x - hip.x) / dist;
  const uy = (ankle.y - hip.y) / dist;
  const uz = (ankle.z - hip.z) / dist;

  // Pole vector pointing forward/upward orthogonal to hip->ankle
  const dotPole = poleVec.x * ux + poleVec.y * uy + poleVec.z * uz;
  let px = poleVec.x - dotPole * ux;
  let py = poleVec.y - dotPole * uy;
  let pz = poleVec.z - dotPole * uz;
  const pLen = Math.hypot(px, py, pz);
  if (pLen < 0.001) {
    px = 0;
    py = 1;
    pz = 0.25;
  } else {
    px /= pLen;
    py /= pLen;
    pz /= pLen;
  }

  const knee: Vec3 = {
    x: hip.x + (ux * cosAngle + px * sinAngle) * thighLen,
    y: hip.y + (uy * cosAngle + py * sinAngle) * thighLen,
    z: hip.z + (uz * cosAngle + pz * sinAngle) * thighLen,
  };

  return { knee, ankle };
}

function solveArmIK3D(
  shoulder: Vec3,
  target: Vec3,
  upperArmLen: number,
  foreArmLen: number,
  sideSign: number
): { elbow: Vec3; hand: Vec3 } {
  const dx = target.x - shoulder.x;
  const dy = target.y - shoulder.y;
  const dz = target.z - shoulder.z;
  const rawDist = Math.hypot(dx, dy, dz);
  const maxReach = (upperArmLen + foreArmLen) * 0.992;
  const minReach = Math.abs(upperArmLen - foreArmLen) + 3.5;
  const dist = clamp(rawDist, minReach, maxReach);
  const scaleBack = rawDist > 0.001 ? dist / rawDist : 1;

  const hand: Vec3 = {
    x: shoulder.x + dx * scaleBack,
    y: shoulder.y + dy * scaleBack,
    z: shoulder.z + dz * scaleBack,
  };

  const cosAngle = clamp(
    (upperArmLen * upperArmLen + dist * dist - foreArmLen * foreArmLen) /
      (2 * upperArmLen * dist),
    -0.999,
    0.999
  );
  const sinAngle = Math.sqrt(Math.max(0, 1 - cosAngle * cosAngle));

  const ux = (hand.x - shoulder.x) / dist;
  const uy = (hand.y - shoulder.y) / dist;
  const uz = (hand.z - shoulder.z) / dist;

  // Natural human elbow pole pointing downward and slightly backward/outward
  const rawPoleX = -0.55;
  const rawPoleY = -0.78;
  const rawPoleZ = sideSign * 0.28;
  const dot = rawPoleX * ux + rawPoleY * uy + rawPoleZ * uz;
  let px = rawPoleX - dot * ux;
  let py = rawPoleY - dot * uy;
  let pz = rawPoleZ - dot * uz;
  const pLen = Math.hypot(px, py, pz);
  if (pLen < 0.001) {
    px = -0.5;
    py = -0.8;
    pz = sideSign * 0.3;
  } else {
    px /= pLen;
    py /= pLen;
    pz /= pLen;
  }

  const elbow: Vec3 = {
    x: shoulder.x + (ux * cosAngle + px * sinAngle) * upperArmLen,
    y: shoulder.y + (uy * cosAngle + py * sinAngle) * upperArmLen,
    z: shoulder.z + (uz * cosAngle + pz * sinAngle) * upperArmLen,
  };

  return { elbow, hand };
}

// Synthesize real human foot trajectory in 3D character ground coordinates
function sampleHumanFoot3D(
  u: number, // normalized [0..1)
  sideSign: number, // +1 right, -1 left
  strideHalf: number,
  stanceRatio: number,
  liftHeight: number,
  stopBlend: number,
  restBlend: number,
  sitRockBlend: number,
  sitLogBlend: number,
  restTreeBlend: number,
  sitGroundBlend: number,
  sitCampfireBlend: number,
  crouchBlend: number,
  kneelBlend: number,
  shelterBlend: number,
  runBlend: number,
  obstacleLift = 0,
  idleShift = 0
): { pos: Vec3; footPitch: number } {
  const phase = ((u % 1) + 1) % 1;
  const baseZ = sideSign * 6.5;

  let moveX = 0;
  let moveY = 12; // boot sole-to-ankle height (sole bottom sits at y = 0 = groundY)
  let pitch = 0;

  const toeLift = 3.5 + runBlend * 3.8;
  const toePitch = -0.42 - runBlend * 0.18;
  const heelPitch = 0.28 + runBlend * 0.14;

  if (phase < stanceRatio) {
    const s = phase / stanceRatio;
    moveX = lerp(strideHalf, -strideHalf, s);
    moveY = 12;
    if (s < 0.2) {
      // Smooth heel-strike roll onto flat midfoot
      const heelEase = smoothstep(0, 0.2, s);
      pitch = lerp(heelPitch, 0, heelEase);
      moveY = 12 + (1 - heelEase) * 0.85;
    } else if (s > 0.62) {
      // Natural terminal-stance heel rise & toe push-off
      const p = smoothstep(0.62, 1.0, s);
      pitch = lerp(0, toePitch, p);
      moveY = 12 + p * toeLift;
    }
  } else {
    const w = (phase - stanceRatio) / (1 - stanceRatio);
    const easeW = w * w * (3 - 2 * w);
    const swingPeak = Math.sin(Math.pow(w, 0.84) * Math.PI);
    moveX = lerp(-strideHalf, strideHalf, easeW);
    moveY =
      12 +
      lerp(toeLift, 0, easeW) +
      swingPeak * Math.max(2.2, liftHeight + obstacleLift - toeLift * 0.32);
    pitch = lerp(toePitch, heelPitch, easeW);
  }

  const uprightStance =
    (1 - clamp(crouchBlend, 0, 1)) *
    (1 - clamp(kneelBlend, 0, 1)) *
    (1 - clamp(Math.max(sitRockBlend, sitLogBlend, restTreeBlend, sitGroundBlend, sitCampfireBlend), 0, 1));
  let standX = (sideSign > 0 ? 2.4 : -2.2) + idleShift * 1.15 * uprightStance;
  let standY = 12;
  let standZ = sideSign * lerp(7.2, 10.8, restBlend);
  let standPitch = idleShift * sideSign * 0.025 * uprightStance;

  if (crouchBlend > 0.01) {
    // Tracker crouch: lead foot flat forward, trailing foot braced with lifted heel
    const cX = sideSign > 0 ? 17 : -13;
    const cY = sideSign > 0 ? 12 : 14.5;
    const cZ = sideSign * 8.5;
    const cPitch = sideSign > 0 ? 0.04 : -0.34;
    standX = lerp(standX, cX, crouchBlend);
    standY = lerp(standY, cY, crouchBlend);
    standZ = lerp(standZ, cZ, crouchBlend);
    standPitch = lerp(standPitch, cPitch, crouchBlend);
  }

  if (sitRockBlend > 0.01) {
    // Boots flat on groundY in front of boulder ledge (ledge height = 22)
    const rX = sideSign > 0 ? 27 : 21;
    const rY = 12;
    const rZ = sideSign * 10;
    standX = lerp(standX, rX, sitRockBlend);
    standY = lerp(standY, rY, sitRockBlend);
    standZ = lerp(standZ, rZ, sitRockBlend);
    standPitch = lerp(standPitch, 0.04, sitRockBlend);
  }

  if (sitLogBlend > 0.01) {
    // Boots flat on groundY in front of fallen log (ledge height = 18)
    const lX = sideSign > 0 ? 29 : 23;
    const lY = 12;
    const lZ = sideSign * 10;
    standX = lerp(standX, lX, sitLogBlend);
    standY = lerp(standY, lY, sitLogBlend);
    standZ = lerp(standZ, lZ, sitLogBlend);
    standPitch = lerp(standPitch, 0.05, sitLogBlend);
  }

  const hasExplicitSeat = sitRockBlend > 0.25 || sitLogBlend > 0.25;

  if (restTreeBlend > 0.01 && !hasExplicitSeat) {
    // Legs bent comfortably forward onto ground while seated on log/rock by tree
    const tX = sideSign > 0 ? 31 : 24;
    const tY = 12;
    const tZ = sideSign * 10;
    standX = lerp(standX, tX, restTreeBlend);
    standY = lerp(standY, tY, restTreeBlend);
    standZ = lerp(standZ, tZ, restTreeBlend);
    standPitch = lerp(standPitch, 0.08, restTreeBlend);
  }

  if (sitGroundBlend > 0.01 && !hasExplicitSeat) {
    // Fallback seated foot placement aligned to rock/log height
    const gX = sideSign > 0 ? 28 : 22;
    const gY = 12;
    const gZ = sideSign * 10;
    standX = lerp(standX, gX, sitGroundBlend);
    standY = lerp(standY, gY, sitGroundBlend);
    standZ = lerp(standZ, gZ, sitGroundBlend);
    standPitch = lerp(standPitch, 0.06, sitGroundBlend);
  }

  if (sitCampfireBlend > 0.01 && !hasExplicitSeat) {
    // Grounded relaxed pose seated on log/stone beside campfire
    const fX = sideSign > 0 ? 29 : 23;
    const fY = 12;
    const fZ = sideSign * 10;
    standX = lerp(standX, fX, sitCampfireBlend);
    standY = lerp(standY, fY, sitCampfireBlend);
    standZ = lerp(standZ, fZ, sitCampfireBlend);
    standPitch = lerp(standPitch, 0.06, sitCampfireBlend);
  }

  if (kneelBlend > 0.01) {
    // Grounded kneel: lead foot planted flat in front, trailing foot & knee anchored on ground
    const kX = sideSign > 0 ? 20 : -42;
    const kY = sideSign > 0 ? 12 : 11.5;
    const kZ = sideSign * 8.5;
    const kPitch = sideSign > 0 ? 0.02 : -0.58;
    standX = lerp(standX, kX, kneelBlend);
    standY = lerp(standY, kY, kneelBlend);
    standZ = lerp(standZ, kZ, kneelBlend);
    standPitch = lerp(standPitch, kPitch, kneelBlend);
  }

  if (shelterBlend > 0.01) {
    // Sheltered posture out of rain
    const sX = sideSign > 0 ? 11 : -8;
    const sY = 12;
    const sZ = sideSign * 8.5;
    standX = lerp(standX, sX, shelterBlend);
    standY = lerp(standY, sY, shelterBlend);
    standZ = lerp(standZ, sZ, shelterBlend);
  }

  return {
    pos: {
      x: lerp(moveX, standX, stopBlend),
      y: lerp(moveY, standY, stopBlend),
      z: lerp(baseZ, standZ, stopBlend),
    },
    footPitch: lerp(pitch, standPitch, stopBlend),
  };
}

function drawBootProjected(
  ctx: CanvasRenderingContext2D,
  anklePt: ProjectedPt,
  footPitch: number,
  yawSin: number,
  yawCos: number,
  isDarker: boolean,
  profile?: CharacterAppearanceProfile
) {
  ctx.save();
  ctx.translate(anklePt.sx, anklePt.sy);
  const dirSign = yawSin >= 0 ? 1 : -1;
  const horizScale = Math.max(0.42, Math.abs(yawSin));
  ctx.scale(dirSign * anklePt.persp, anklePt.persp);
  ctx.rotate(-footPitch * horizScale);

  const isJesus = profile?.id === 'jesus';
  const isSoldier = profile?.armorMode === 'roman_centurion';
  const rawSkin = profile?.skinColor ?? '#E8B586';
  const skinBase = isDarker ? lerpHexColor(rawSkin, '#4B2816', 0.18) : rawSkin;
  const skinLight = lerpHexColor(skinBase, '#FFF1E2', 0.26);
  const skinShadow = lerpHexColor(skinBase, '#6C371E', 0.36);
  const skinOutline = rgbaFromHex(lerpHexColor(skinBase, '#2D170C', 0.72), 0.72);
  const strapMain = isDarker ? '#522C13' : isJesus ? '#76421D' : isSoldier ? '#663618' : '#6B3E20';
  const strapLight = lerpHexColor(strapMain, '#C68C58', 0.28);
  const strapDark = lerpHexColor(strapMain, '#261308', 0.45);
  const soleDark = isJesus ? '#472510' : '#331A0B';

  const toeLen = lerp(isJesus ? 11.4 : 10.0, isJesus ? 16.5 : 15.2, horizScale);
  const heelLen = lerp(isJesus ? -5.8 : -5.2, isJesus ? -7.6 : -6.8, horizScale);

  // Sculpted anatomical foot & ankle contour
  ctx.beginPath();
  ctx.moveTo(heelLen + 0.6, 2.5);
  ctx.bezierCurveTo(heelLen + 1.2, -1.6, toeLen * 0.42, -1.2, toeLen * 0.94, 5.1);
  ctx.quadraticCurveTo(toeLen * 0.98, 7.6, toeLen * 0.68, 8.2);
  ctx.lineTo(heelLen + 0.4, 8.2);
  ctx.quadraticCurveTo(heelLen - 0.8, 5.5, heelLen + 0.6, 2.5);
  ctx.closePath();
  const footGrad = ctx.createLinearGradient(0, -1, 0, 8.5);
  footGrad.addColorStop(0, skinLight);
  footGrad.addColorStop(0.55, skinBase);
  footGrad.addColorStop(1, skinShadow);
  ctx.fillStyle = footGrad;
  ctx.fill();
  ctx.lineWidth = 0.95;
  ctx.strokeStyle = skinOutline;
  ctx.stroke();

  // Subtle toe & arch shading hint
  ctx.strokeStyle = rgbaFromHex(skinShadow, 0.65);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(toeLen * 0.76, 5.4);
  ctx.quadraticCurveTo(toeLen * 0.83, 6.8, toeLen * 0.78, 7.8);
  ctx.stroke();

  // Multi-toned worn leather instep strap
  const strapX1 = lerp(heelLen, toeLen, 0.34);
  const strapX2 = lerp(heelLen, toeLen, 0.50);
  ctx.beginPath();
  ctx.moveTo(strapX1, 0.5);
  ctx.lineTo(strapX2, 0.3);
  ctx.quadraticCurveTo(strapX2 + 1.5, 4.1, strapX1 + 1.0, 7.8);
  ctx.lineTo(strapX1 - 1.9, 7.8);
  ctx.quadraticCurveTo(strapX1 - 0.3, 4.1, strapX1, 0.5);
  ctx.closePath();
  const strapGrad = ctx.createLinearGradient(strapX1 - 1, 0, strapX2 + 1, 8);
  strapGrad.addColorStop(0, strapLight);
  strapGrad.addColorStop(0.5, strapMain);
  strapGrad.addColorStop(1, strapDark);
  ctx.fillStyle = strapGrad;
  ctx.fill();
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = rgbaFromHex(strapDark, 0.82);
  ctx.stroke();

  if (Math.abs(yawCos) > 0.45 || isSoldier) {
    // Sculpted leather ankle wrap / Roman caligae straps
    ctx.strokeStyle = rgbaFromHex(strapDark, 0.85);
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3.2, 0.4);
    ctx.lineTo(3.2, 0.4);
    ctx.stroke();
    ctx.strokeStyle = strapLight;
    ctx.lineWidth = 1.0;
    ctx.stroke();
    if (isSoldier) {
      ctx.beginPath();
      ctx.moveTo(-3.0, -2.5);
      ctx.lineTo(3.0, -2.5);
      ctx.strokeStyle = strapMain;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
  }

  // Contoured layered leather sandal sole
  ctx.beginPath();
  ctx.roundRect(heelLen - 0.5, 7.4, toeLen - heelLen + 1.5, 2.7, 1.3);
  const soleGrad = ctx.createLinearGradient(0, 7.4, 0, 10.1);
  soleGrad.addColorStop(0, lerpHexColor(soleDark, '#7A4624', 0.3));
  soleGrad.addColorStop(1, soleDark);
  ctx.fillStyle = soleGrad;
  ctx.fill();
  ctx.lineWidth = 0.95;
  ctx.strokeStyle = rgbaFromHex('#1F1007', 0.8);
  ctx.stroke();

  ctx.restore();
}

function drawTaperedLimbBone(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  rA: number,
  rB: number,
  color: string | CanvasGradient,
  strokeColor?: string,
  strokeWidth = 0.95
) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.max(0.001, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(ax + nx * rA, ay + ny * rA);
  ctx.lineTo(bx + nx * rB, by + ny * rB);
  ctx.arc(bx, by, rB, Math.atan2(ny, nx), Math.atan2(-ny, -nx), true);
  ctx.lineTo(ax - nx * rA, ay - ny * rA);
  ctx.arc(ax, ay, rA, Math.atan2(-ny, -nx), Math.atan2(ny, nx), true);
  ctx.closePath();
  ctx.fill();
  if (strokeColor && strokeWidth > 0) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    ctx.stroke();
  }
}

function drawShadedLimbBone(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  rA: number,
  rB: number,
  skinBase: string,
  isBack: boolean,
  persp: number
) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.max(0.001, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const midX = (ax + bx) * 0.5;
  const midY = (ay + by) * 0.5;
  const halfW = Math.max(rA, rB);

  const toneBase = isBack ? lerpHexColor(skinBase, '#522D18', 0.16) : skinBase;
  const toneLight = lerpHexColor(toneBase, '#FFF2E3', isBack ? 0.12 : 0.26);
  const toneShadow = lerpHexColor(toneBase, '#6C381F', isBack ? 0.42 : 0.30);
  const outlineCol = rgbaFromHex(lerpHexColor(toneBase, '#2E170B', 0.72), isBack ? 0.58 : 0.68);

  const grad = ctx.createLinearGradient(
    midX - nx * halfW,
    midY - ny * halfW,
    midX + nx * halfW,
    midY + ny * halfW
  );
  grad.addColorStop(0, toneShadow);
  grad.addColorStop(0.35, toneBase);
  grad.addColorStop(0.7, toneLight);
  grad.addColorStop(1, toneShadow);

  drawTaperedLimbBone(ctx, ax, ay, bx, by, rA, rB, grad, outlineCol, 0.9 * persp);
}

function drawLimbSegment(
  ctx: CanvasRenderingContext2D,
  p1: ProjectedPt,
  p2: ProjectedPt,
  p3: ProjectedPt,
  isBack: boolean,
  isArm: boolean,
  profile?: CharacterAppearanceProfile,
  isStaffGrip = false
) {
  const skinBase = profile?.skinColor ?? '#E8B586';
  const isSoldier = profile?.armorMode === 'roman_centurion';
  const hasBellSleeve = !isSoldier;

  ctx.save();
  // Natural anatomical human limb tapers (thigh -> knee -> ankle; shoulder -> elbow -> wrist)
  const rUpperStart = (isArm ? 5.1 : 7.4) * p1.persp;
  const rMidJoint = (isArm ? 4.1 : 5.0) * p2.persp;
  const rLowerEnd = (isArm ? 2.9 : 3.3) * p3.persp;

  if (!isArm) {
    drawShadedLimbBone(ctx, p1.sx, p1.sy, p2.sx, p2.sy, rUpperStart, rMidJoint, skinBase, isBack, p1.persp);
    drawShadedLimbBone(ctx, p2.sx, p2.sy, p3.sx, p3.sy, rMidJoint * 0.95, rLowerEnd, skinBase, isBack, p2.persp);
    // Subtle kneecap warmth
    ctx.fillStyle = rgbaFromHex(lerpHexColor(skinBase, '#FFF0E0', 0.25), isBack ? 0.18 : 0.3);
    ctx.beginPath();
    ctx.arc(p2.sx, p2.sy, rMidJoint * 0.55, 0, Math.PI * 2);
    ctx.fill();
  } else if (!hasBellSleeve) {
    drawShadedLimbBone(ctx, p1.sx, p1.sy, p2.sx, p2.sy, rUpperStart * 1.06, rMidJoint * 1.04, skinBase, isBack, p1.persp);
    drawShadedLimbBone(ctx, p2.sx, p2.sy, p3.sx, p3.sy, rMidJoint, rLowerEnd, skinBase, isBack, p2.persp);
  }

  if (isArm) {
    const sleeveMain = isBack
      ? lerpHexColor(profile?.robeMain ?? '#EFE6D0', '#382414', 0.15)
      : (profile?.robeMain ?? '#F7EED3');
    const sleeveLight = lerpHexColor(sleeveMain, '#FFFFFF', isBack ? 0.1 : 0.28);
    const sleeveShade = isBack
      ? lerpHexColor(profile?.robeShadow ?? '#D8C7A4', '#2A1A0E', 0.22)
      : (profile?.robeShadow ?? '#DFCEAA');
    const sleeveEdge = rgbaFromHex(lerpHexColor(sleeveShade, '#1E120A', 0.68), isBack ? 0.66 : 0.78);

    const sx = lerp(p1.sx, p2.sx, hasBellSleeve ? 0.08 : 0.18);
    const sy = lerp(p1.sy, p2.sy, hasBellSleeve ? 0.08 : 0.18);
    const ex = lerp(p2.sx, p3.sx, hasBellSleeve ? 0.14 : 0.56);
    const ey = lerp(p2.sy, p3.sy, hasBellSleeve ? 0.14 : 0.56);
    const sAngle = Math.atan2(p2.sy - p1.sy, p2.sx - p1.sx);
    const sLen = Math.hypot(ex - sx, ey - sy) + (hasBellSleeve ? 2.8 : 1.5) * p1.persp;
    const cuffHalfW = (hasBellSleeve ? 7.4 : 6.4) * p2.persp;
    const shHalfW = 5.4 * p1.persp;
    const cuffEnd = sLen + 2.0 * p2.persp;

    if (hasBellSleeve) {
      drawShadedLimbBone(ctx, p1.sx, p1.sy, p2.sx, p2.sy, rUpperStart, rMidJoint, skinBase, isBack, p1.persp);

      // Draw back sleeve opening & main draped bell body first, then forearm emerging smoothly from the cuff
      ctx.save();
      ctx.translate(p1.sx, p1.sy);
      ctx.rotate(sAngle);

      // Inner dark cuff recess behind emerging forearm
      ctx.beginPath();
      ctx.ellipse(cuffEnd, 0, 2.1 * p2.persp, cuffHalfW * 0.9, 0, 0, Math.PI * 2);
      ctx.fillStyle = lerpHexColor(sleeveShade, '#23140A', 0.45);
      ctx.fill();

      // Smoothly draped bell sleeve cylinder
      ctx.beginPath();
      ctx.moveTo(-2.5 * p1.persp, -shHalfW);
      ctx.quadraticCurveTo(cuffEnd * 0.54, -lerp(shHalfW, cuffHalfW, 0.44), cuffEnd, -cuffHalfW);
      ctx.ellipse(cuffEnd, 0, 2.0 * p2.persp, cuffHalfW, 0, -Math.PI * 0.5, Math.PI * 0.5, false);
      ctx.quadraticCurveTo(cuffEnd * 0.54, lerp(shHalfW, cuffHalfW, 0.44), -2.5 * p1.persp, shHalfW);
      ctx.closePath();

      const sleeveGrad = ctx.createLinearGradient(0, -cuffHalfW, 0, cuffHalfW);
      sleeveGrad.addColorStop(0, sleeveLight);
      sleeveGrad.addColorStop(0.45, sleeveMain);
      sleeveGrad.addColorStop(1, sleeveShade);
      ctx.fillStyle = sleeveGrad;
      ctx.fill();

      // Soft drapery crease highlights inside sleeve
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = rgbaFromHex(sleeveShade, 0.55);
      ctx.lineWidth = 1.15 * p1.persp;
      ctx.beginPath();
      ctx.moveTo(cuffEnd * 0.22, -shHalfW * 0.1);
      ctx.quadraticCurveTo(cuffEnd * 0.65, -cuffHalfW * 0.18, cuffEnd - 1 * p2.persp, -cuffHalfW * 0.25);
      ctx.moveTo(cuffEnd * 0.3, shHalfW * 0.28);
      ctx.quadraticCurveTo(cuffEnd * 0.68, cuffHalfW * 0.35, cuffEnd - 1 * p2.persp, cuffHalfW * 0.42);
      ctx.stroke();
      ctx.restore();

      ctx.lineWidth = 1.05 * p1.persp;
      ctx.strokeStyle = sleeveEdge;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Re-shade dark inner rim of bell sleeve right where forearm emerges
      ctx.beginPath();
      ctx.ellipse(cuffEnd, 0, 1.8 * p2.persp, cuffHalfW * 0.82, 0, Math.PI * 0.52, Math.PI * 1.48);
      ctx.fillStyle = rgbaFromHex(lerpHexColor(sleeveShade, '#1E1008', 0.52), 0.55);
      ctx.fill();

      ctx.restore();

      // Draw emerging forearm cleanly from inside the sleeve cuff to wrist
      const emergeX = lerp(p2.sx, p3.sx, 0.04);
      const emergeY = lerp(p2.sy, p3.sy, 0.04);
      drawShadedLimbBone(ctx, emergeX, emergeY, p3.sx, p3.sy, rMidJoint, rLowerEnd, skinBase, isBack, p2.persp);
    } else {
      // Roman centurion bronze & leather pteruges shoulder guard over muscular bicep
      ctx.save();
      ctx.translate(p1.sx, p1.sy);
      ctx.rotate(sAngle);
      ctx.beginPath();
      ctx.moveTo(-2.0 * p1.persp, -shHalfW * 1.08);
      ctx.quadraticCurveTo(sLen * 0.55, -cuffHalfW * 0.96, sLen + 2.5 * p2.persp, -cuffHalfW);
      ctx.lineTo(sLen + 2.5 * p2.persp, cuffHalfW);
      ctx.quadraticCurveTo(sLen * 0.55, cuffHalfW * 0.96, -2.0 * p1.persp, shHalfW * 1.08);
      ctx.closePath();
      const armorGrad = ctx.createLinearGradient(0, -cuffHalfW, 0, cuffHalfW);
      armorGrad.addColorStop(0, '#DFB468');
      armorGrad.addColorStop(0.45, '#B38036');
      armorGrad.addColorStop(1, '#5D3E13');
      ctx.fillStyle = armorGrad;
      ctx.fill();
      ctx.lineWidth = 1.05 * p1.persp;
      ctx.strokeStyle = 'rgba(42, 24, 10, 0.8)';
      ctx.stroke();
      ctx.restore();
    }

    // Sculpted anatomical human hand (open hand vs compact palm heel when wrapping around shepherd staff)
    const foreAngle = Math.atan2(p3.sy - p2.sy, p3.sx - p2.sx);
    ctx.save();
    ctx.translate(p3.sx, p3.sy);
    ctx.rotate(foreAngle);
    const hs = p3.persp;
    const hTone = isBack ? lerpHexColor(skinBase, '#522D18', 0.16) : skinBase;
    const hLight = lerpHexColor(hTone, '#FFF2E3', isBack ? 0.12 : 0.28);
    const hShadow = lerpHexColor(hTone, '#6C381F', isBack ? 0.42 : 0.30);
    const hOutline = rgbaFromHex(lerpHexColor(hTone, '#2E170B', 0.72), isBack ? 0.6 : 0.72);

    const handGrad = ctx.createLinearGradient(0, -3.5 * hs, 0, 3.5 * hs);
    handGrad.addColorStop(0, hLight);
    handGrad.addColorStop(0.55, hTone);
    handGrad.addColorStop(1, hShadow);

    if (isStaffGrip) {
      // Compact wrist & heel of palm positioned cleanly behind the staff shaft (fingers wrap in front after staff draws)
      ctx.beginPath();
      ctx.moveTo(-1.0 * hs, -2.5 * hs);
      ctx.quadraticCurveTo(1.8 * hs, -3.1 * hs, 3.2 * hs, -2.2 * hs);
      ctx.quadraticCurveTo(3.8 * hs, 0, 3.0 * hs, 2.3 * hs);
      ctx.quadraticCurveTo(1.5 * hs, 3.0 * hs, -1.0 * hs, 2.3 * hs);
      ctx.closePath();
      ctx.fillStyle = handGrad;
      ctx.fill();
      ctx.lineWidth = 0.85 * hs;
      ctx.strokeStyle = hOutline;
      ctx.stroke();
    } else {
      // Palm & naturally tapered fingers
      ctx.beginPath();
      ctx.moveTo(-0.5 * hs, -2.4 * hs);
      ctx.quadraticCurveTo(3.6 * hs, -3.1 * hs, 8.6 * hs, -1.7 * hs);
      ctx.quadraticCurveTo(10.0 * hs, 0.1 * hs, 8.4 * hs, 2.0 * hs);
      ctx.quadraticCurveTo(3.8 * hs, 3.0 * hs, -0.5 * hs, 2.3 * hs);
      ctx.closePath();
      ctx.fillStyle = handGrad;
      ctx.fill();
      ctx.lineWidth = 0.85 * hs;
      ctx.strokeStyle = hOutline;
      ctx.stroke();

      // Articulated thumb
      ctx.beginPath();
      ctx.moveTo(0.2 * hs, -2.0 * hs);
      ctx.quadraticCurveTo(2.4 * hs, -4.4 * hs, 4.9 * hs, -3.7 * hs);
      ctx.quadraticCurveTo(5.2 * hs, -2.2 * hs, 2.6 * hs, -1.6 * hs);
      ctx.closePath();
      ctx.fillStyle = handGrad;
      ctx.fill();
      ctx.stroke();

      // Delicate finger fold hints
      ctx.strokeStyle = rgbaFromHex(hShadow, 0.55);
      ctx.lineWidth = 0.7 * hs;
      ctx.beginPath();
      ctx.moveTo(5.6 * hs, -0.5 * hs);
      ctx.lineTo(8.5 * hs, -0.4 * hs);
      ctx.moveTo(5.6 * hs, 0.7 * hs);
      ctx.lineTo(8.3 * hs, 0.8 * hs);
      ctx.stroke();
    }

    ctx.restore();
  }
  ctx.restore();
}

function drawFurDress3D(
  ctx: CanvasRenderingContext2D,
  hipPt: ProjectedPt,
  shoulderPt: ProjectedPt,
  torsoAngle2D: number,
  yawSin: number,
  yawCos: number,
  stridePhase: number,
  motionFactor: number,
  hairPhysics: boolean,
  hasSatchel: boolean,
  breathInhale = 0,
  seatedTuck = 0,
  clothesDebrisLevel = 0,
  _furBloodStain = 0,
  clothesWetLevel = 0,
  _egyptCostumeBlend = 0,
  coldWindLevel = 0,
  timeSec = 0,
  _pregnancyBelly = 0,
  _babyCareMode: 'none' | 'cradled' | 'nursing' | 'sling' | 'sleeping_near' = 'none',
  profile: CharacterAppearanceProfile = getBiblicalCharacterProfile('jesus')
) {
  ctx.save();
  const midX = (hipPt.sx + shoulderPt.sx) * 0.5;
  const midY = (hipPt.sy + shoulderPt.sy) * 0.5;
  const avgPersp = (hipPt.persp + shoulderPt.persp) * 0.5;
  const dirSign = yawSin >= 0 ? 1 : -1;
  const widthScale =
    lerp(0.84, 1.20, Math.abs(yawCos)) *
    profile.buildScale *
    (1 + breathInhale * 0.028);

  ctx.translate(midX, midY);
  ctx.rotate(torsoAngle2D);
  ctx.scale(dirSign * avgPersp * widthScale, avgPersp);

  const windFlutter =
    coldWindLevel > 0.04
      ? (Math.sin(timeSec * 3.8) * 1.9 + Math.cos(timeSec * 6.3) * 0.7) * coldWindLevel
      : Math.sin(timeSec * 1.9) * 0.45;
  const hemSway = hairPhysics
    ? Math.sin(stridePhase) * 6.0 * motionFactor * Math.abs(yawSin) + windFlutter
    : windFlutter * 0.5;
  const backFlare = hairPhysics
    ? Math.cos(stridePhase) * 3.6 * motionFactor + Math.abs(windFlutter) * 0.65
    : 0;
  const hemDrop = lerp(1.0, 0.84, clamp(seatedTuck, 0, 1));
  const hemLapShift = clamp(seatedTuck, 0, 1) * 7.5;

  // Anatomical torso spans -29 (shoulders) to +29 (hips); hem drops to lower calves/ankles
  const robeBottomY =
    profile.armorMode === 'roman_centurion'
      ? 46 * hemDrop
      : 72 * hemDrop;

  const robeLight = lerpHexColor(profile.robeMain, '#FFFFFF', 0.22);
  const robeMid = profile.robeMain;
  const robeShadow = profile.robeShadow;
  const robeDeep = lerpHexColor(robeShadow, '#26170D', 0.34);
  const robeContour = rgbaFromHex(lerpHexColor(robeShadow, '#1C110A', 0.72), 0.76);

  const drawTunicPath = () => {
    ctx.beginPath();
    ctx.moveTo(-10.4, -28.5);
    ctx.quadraticCurveTo(0, -25.0, 10.4, -28.5);
    ctx.quadraticCurveTo(12.2, -14, 9.8, -1);
    ctx.quadraticCurveTo(
      16.2 + backFlare * 0.35 + hemLapShift * 0.5,
      robeBottomY * 0.48,
      20.2 + hemSway * 0.45 + hemLapShift,
      robeBottomY
    );
    ctx.quadraticCurveTo(
      10 + hemSway * 0.4 + hemLapShift * 0.35,
      robeBottomY + 3.4,
      hemSway * 0.35,
      robeBottomY + 2.4
    );
    ctx.quadraticCurveTo(
      -10 + hemSway * 0.3,
      robeBottomY + 3.4,
      -19.6 - backFlare * 0.3 + hemLapShift * 0.2,
      robeBottomY - 0.8
    );
    ctx.quadraticCurveTo(-15.4, robeBottomY * 0.46, -9.8, -1);
    ctx.quadraticCurveTo(-12.2, -14, -10.4, -28.5);
    ctx.closePath();
  };

  drawTunicPath();
  const robeGrad = ctx.createLinearGradient(-17, -26, 20, robeBottomY);
  robeGrad.addColorStop(0, robeLight);
  robeGrad.addColorStop(0.32, robeMid);
  robeGrad.addColorStop(0.76, robeShadow);
  robeGrad.addColorStop(1, robeDeep);
  ctx.fillStyle = robeGrad;
  ctx.fill();

  // Clip interior drapery folds, highlights, wet sheen, or Roman breastplate
  ctx.save();
  ctx.clip();

  // Smooth painterly vertical cloth folds (soft shadow bands + sunlit highlight ridges)
  const foldOffsets = [-8.5, -1.5, 6.2];
  for (let i = 0; i < foldOffsets.length; i++) {
    const fx = foldOffsets[i];
    const foldGrad = ctx.createLinearGradient(fx - 3.5, 0, fx + 3.5, 0);
    foldGrad.addColorStop(0, rgbaFromHex(robeDeep, 0));
    foldGrad.addColorStop(0.45, rgbaFromHex(robeDeep, i === 2 ? 0.24 : 0.16));
    foldGrad.addColorStop(0.75, rgbaFromHex(robeLight, 0.22));
    foldGrad.addColorStop(1, rgbaFromHex(robeLight, 0));
    ctx.fillStyle = foldGrad;
    ctx.beginPath();
    ctx.moveTo(fx - 3.5, -26);
    ctx.quadraticCurveTo(fx + hemSway * 0.18, robeBottomY * 0.45, fx * 1.45 + hemSway * 0.4 - 4, robeBottomY + 5);
    ctx.lineTo(fx * 1.45 + hemSway * 0.4 + 4.5, robeBottomY + 5);
    ctx.quadraticCurveTo(fx + 3 + hemSway * 0.18, robeBottomY * 0.45, fx + 3.5, -26);
    ctx.closePath();
    ctx.fill();
  }

  // Soft chest/shoulder rim shadow beneath collar & waist cinch
  const chestShade = ctx.createLinearGradient(0, -28, 0, 8);
  chestShade.addColorStop(0, rgbaFromHex(robeDeep, 0.18));
  chestShade.addColorStop(0.5, rgbaFromHex(robeLight, 0.08));
  chestShade.addColorStop(1, rgbaFromHex(robeDeep, 0.14));
  ctx.fillStyle = chestShade;
  ctx.fillRect(-25, -29, 50, 38);

  // Roman Centurion sculpted bronze lorica & pteruges leather strips
  if (profile.armorMode === 'roman_centurion') {
    const armorGrad = ctx.createLinearGradient(-13, -28, 13, 4);
    armorGrad.addColorStop(0, '#DFB56B');
    armorGrad.addColorStop(0.42, '#BA883E');
    armorGrad.addColorStop(1, '#684718');
    ctx.fillStyle = armorGrad;
    ctx.strokeStyle = 'rgba(42, 24, 10, 0.78)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(-12.5, -28, 25, 29, 3.5);
    ctx.fill();
    ctx.stroke();

    // Sculpted bronze chest segment lines
    ctx.strokeStyle = 'rgba(72, 46, 16, 0.68)';
    ctx.lineWidth = 1.0;
    for (const ay of [-20, -13, -6]) {
      ctx.beginPath();
      ctx.moveTo(-11.5, ay);
      ctx.quadraticCurveTo(0, ay + 1.5, 11.5, ay);
      ctx.stroke();
    }

    // Leather pteruges strips below waist
    for (let sx = -10; sx <= 8; sx += 4.5) {
      ctx.fillStyle = sx % 2 === 0 ? '#6E3C1D' : '#582F15';
      ctx.beginPath();
      ctx.roundRect(sx, 1, 3.8, 12, 1.2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(32, 16, 8, 0.65)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }

  if (clothesWetLevel > 0.05) {
    const wetA = clamp(clothesWetLevel, 0, 1);
    ctx.save();
    ctx.globalAlpha = wetA * 0.28;
    const wetGrad = ctx.createLinearGradient(0, 0, 0, robeBottomY);
    wetGrad.addColorStop(0, 'rgba(30, 41, 59, 0)');
    wetGrad.addColorStop(1, 'rgba(15, 23, 42, 0.65)');
    ctx.fillStyle = wetGrad;
    ctx.fillRect(-30, -10, 60, robeBottomY + 20);
    ctx.restore();
  }

  if (clothesDebrisLevel > 0.04) {
    ctx.save();
    ctx.globalAlpha = clamp(clothesDebrisLevel, 0, 1) * 0.26;
    ctx.fillStyle = '#786246';
    ctx.beginPath();
    ctx.ellipse(-6, robeBottomY - 12, 8, 5, 0.15, 0, Math.PI * 2);
    ctx.ellipse(8, robeBottomY - 9, 7, 4, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (hasSatchel) {
    ctx.strokeStyle = '#4B2812';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(8, -29);
    ctx.lineTo(-13, 10);
    ctx.stroke();
  }
  ctx.restore();

  // Soft painterly tunic contour
  drawTunicPath();
  ctx.lineWidth = 1.15;
  ctx.strokeStyle = robeContour;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Natural woven tunic collar hem
  ctx.beginPath();
  if (profile.id === 'jesus') {
    ctx.moveTo(-6.2, -28.0);
    ctx.quadraticCurveTo(0, -22.2, 6.2, -28.0);
  } else {
    ctx.moveTo(-5.0, -28.5);
    ctx.quadraticCurveTo(0, -20.5, 5.0, -28.5);
  }
  ctx.strokeStyle = robeContour;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // 2. Draped cloak / mantle / tallit for supporting characters
  if (profile.cloakColor && profile.id !== 'jesus') {
    const cloakMain = profile.cloakColor;
    const cloakLight = lerpHexColor(cloakMain, '#FFFFFF', 0.18);
    const cloakShade = lerpHexColor(cloakMain, '#140C07', 0.36);
    const cloakEdge = rgbaFromHex(lerpHexColor(cloakMain, '#120A05', 0.7), 0.78);
    ctx.save();
    if (profile.tallitMode) {
      // Pharisee white & navy striped tallit prayer shawl hanging smoothly over shoulders
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 4.5, -29);
        ctx.lineTo(side * 13.5, -25.5);
        ctx.lineTo(side * 15.0 + hemSway * 0.2, 46 * hemDrop);
        ctx.lineTo(side * 5.2 + hemSway * 0.2, 46 * hemDrop);
        ctx.closePath();
        const tGrad = ctx.createLinearGradient(side * 4, -28, side * 15, 46 * hemDrop);
        tGrad.addColorStop(0, cloakLight);
        tGrad.addColorStop(0.7, cloakMain);
        tGrad.addColorStop(1, cloakShade);
        ctx.fillStyle = tGrad;
        ctx.fill();
        ctx.lineWidth = 1.05;
        ctx.strokeStyle = cloakEdge;
        ctx.stroke();
        // Navy prayer shawl stripes near bottom
        ctx.fillStyle = '#1E3A8A';
        ctx.fillRect(side > 0 ? 5.6 + hemSway * 0.15 : -14.2 + hemSway * 0.15, 32 * hemDrop, 8.2, 2.8);
        ctx.fillRect(side > 0 ? 5.6 + hemSway * 0.18 : -14.2 + hemSway * 0.18, 37 * hemDrop, 8.2, 2.2);
      }
    } else if (profile.armorMode === 'roman_centurion') {
      // Crimson Roman centurion shoulder cape
      ctx.beginPath();
      ctx.moveTo(-11.5, -27.5);
      ctx.quadraticCurveTo(-18.5 - backFlare * 0.35, 10, -21 + hemSway * 0.4, 44 * hemDrop);
      ctx.lineTo(-9.5, 34 * hemDrop);
      ctx.lineTo(-8.5, -23);
      ctx.closePath();
      const capeGrad = ctx.createLinearGradient(-20, -26, -8, 44 * hemDrop);
      capeGrad.addColorStop(0, cloakLight);
      capeGrad.addColorStop(0.5, cloakMain);
      capeGrad.addColorStop(1, cloakShade);
      ctx.fillStyle = capeGrad;
      ctx.fill();
      ctx.lineWidth = 1.05;
      ctx.strokeStyle = cloakEdge;
      ctx.stroke();
    } else {
      // Draped Galilean cloak / Mary shawl over chest & shoulders with soft fold shading
      ctx.beginPath();
      ctx.moveTo(-11.5, -28.5);
      ctx.quadraticCurveTo(0, -24.0, 11.8, -26.8);
      ctx.quadraticCurveTo(15.5, 8, 16.0 + hemSway * 0.35, 48 * hemDrop);
      ctx.lineTo(8.2 + hemSway * 0.3, 45 * hemDrop);
      ctx.quadraticCurveTo(6.2, 4, 1.8, -14);
      ctx.quadraticCurveTo(-4.8, 4, -7.2 + hemSway * 0.25, 45 * hemDrop);
      ctx.lineTo(-16.5 - backFlare * 0.25, 42 * hemDrop);
      ctx.quadraticCurveTo(-16.2, 6, -11.5, -28.5);
      ctx.closePath();
      const mGrad = ctx.createLinearGradient(-15, -28, 16, 48 * hemDrop);
      mGrad.addColorStop(0, cloakLight);
      mGrad.addColorStop(0.52, cloakMain);
      mGrad.addColorStop(1, cloakShade);
      ctx.fillStyle = mGrad;
      ctx.fill();
      ctx.lineWidth = 1.05;
      ctx.strokeStyle = cloakEdge;
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. JESUS CHRIST SIGNATURE DIAGONAL CRIMSON SASH WITH SMOOTH SILK DRAPERY
  if (profile.id === 'jesus' && profile.sashColor) {
    const sashRed = profile.sashColor;
    const sashLight = lerpHexColor(sashRed, '#FF8F80', 0.28);
    const sashDark = lerpHexColor(sashRed, '#420404', 0.42);
    const tipX = -21.5 + hemSway * 0.25;
    const tipY = 42.0 * hemDrop;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(2.4, -27.2);
    ctx.lineTo(10.6, -25.8);
    ctx.quadraticCurveTo(8.2, 4, tipX, tipY);
    ctx.quadraticCurveTo(-22.2 + hemSway * 0.2, 26 * hemDrop, -17.2, 6.5);
    ctx.quadraticCurveTo(-5.0, -9.0, 2.4, -27.2);
    ctx.closePath();
    const sashGrad = ctx.createLinearGradient(-18, 22, 10, -26);
    sashGrad.addColorStop(0, sashDark);
    sashGrad.addColorStop(0.45, sashRed);
    sashGrad.addColorStop(0.78, sashLight);
    sashGrad.addColorStop(1, sashRed);
    ctx.fillStyle = sashGrad;
    ctx.fill();

    // Soft sculpted silk fold highlights & shadow troughs
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = rgbaFromHex(sashDark, 0.62);
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(5.6, -22.5);
    ctx.quadraticCurveTo(1.2, -3.5, -15.4 + hemSway * 0.16, 21.5 * hemDrop);
    ctx.moveTo(8.2, -17.0);
    ctx.quadraticCurveTo(3.5, 1.5, -13.5 + hemSway * 0.18, 30.5 * hemDrop);
    ctx.stroke();

    ctx.strokeStyle = rgbaFromHex(sashLight, 0.52);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(4.0, -23.0);
    ctx.quadraticCurveTo(-0.4, -4.5, -16.8 + hemSway * 0.15, 18.0 * hemDrop);
    ctx.stroke();
    ctx.restore();

    ctx.lineWidth = 1.15;
    ctx.strokeStyle = rgbaFromHex(sashDark, 0.84);
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  } else if (profile.sashColor) {
    // Supporting character woven cord/belt with soft cylindrical shading
    const beltGrad = ctx.createLinearGradient(-12, -2, 12, 4);
    beltGrad.addColorStop(0, lerpHexColor(profile.sashColor, '#FFFFFF', 0.16));
    beltGrad.addColorStop(0.5, profile.sashColor);
    beltGrad.addColorStop(1, lerpHexColor(profile.sashColor, '#1A0E06', 0.38));
    ctx.beginPath();
    ctx.roundRect(-12.5, -2.5, 25, 5.2, 2.0);
    ctx.fillStyle = beltGrad;
    ctx.fill();
    ctx.lineWidth = 1.0;
    ctx.strokeStyle = rgbaFromHex(lerpHexColor(profile.sashColor, '#1A0E06', 0.68), 0.78);
    ctx.stroke();
  }

  // Judas Iscariot leather coin pouch
  if (profile.pouchMode) {
    ctx.save();
    ctx.translate(8.5, 5.5);
    ctx.rotate(hemSway * 0.02);
    const pGrad = ctx.createRadialGradient(-1.5, 4, 1, 0, 6, 7);
    pGrad.addColorStop(0, '#9B683A');
    pGrad.addColorStop(1, '#4C2E14');
    ctx.beginPath();
    ctx.ellipse(0, 6, 4.8, 5.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = pGrad;
    ctx.fill();
    ctx.lineWidth = 0.95;
    ctx.strokeStyle = 'rgba(36, 18, 8, 0.8)';
    ctx.stroke();
    ctx.restore();
  }

  if (hasSatchel) {
    ctx.save();
    ctx.translate(-11, 8);
    ctx.rotate(hemSway * 0.025);
    const sGrad = ctx.createLinearGradient(-6, -2, 7, 14);
    sGrad.addColorStop(0, '#945B30');
    sGrad.addColorStop(1, '#4C2A12');
    ctx.beginPath();
    ctx.roundRect(-6.5, -2, 13.5, 14.5, 3.5);
    ctx.fillStyle = sGrad;
    ctx.fill();
    ctx.lineWidth = 1.0;
    ctx.strokeStyle = 'rgba(36, 18, 8, 0.8)';
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawBraidedStrand(
  ctx: CanvasRenderingContext2D,
  xTop: number,
  yTop: number,
  xTip: number,
  yTip: number,
  links: number,
  widthPx: number
) {
  ctx.save();
  for (let i = 0; i < links; i++) {
    const t = i / links;
    const bx = lerp(xTop, xTip, t);
    const by = lerp(yTop, yTip, t);
    const w = widthPx * (1 - t * 0.35);
    ctx.beginPath();
    ctx.ellipse(bx, by, w, w * 0.72, (i % 2 === 0 ? 1 : -1) * 0.4, 0, Math.PI * 2);
    const bGrad = ctx.createRadialGradient(bx - w * 0.25, by - w * 0.2, 0.3, bx, by, w * 1.1);
    bGrad.addColorStop(0, '#5A3623');
    bGrad.addColorStop(1, i % 2 === 0 ? '#24140D' : '#351F14');
    ctx.fillStyle = bGrad;
    ctx.fill();
    ctx.lineWidth = 0.85;
    ctx.strokeStyle = 'rgba(20, 12, 8, 0.7)';
    ctx.stroke();
  }
  ctx.fillStyle = '#9C6635';
  ctx.beginPath();
  ctx.ellipse(xTip, yTip - 2, widthPx * 0.72, 2.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

interface FacialExprParams {
  browLeftInnerY: number;
  browLeftOuterY: number;
  browRightInnerY: number;
  browRightOuterY: number;
  browArch: number;
  eyeScale: number;
  eyeHeightRatio: number; // 1 = normal, <0.4 = squinted/tired/closed
  eyeArcMode: number; // +1 = happy upward arc, -1 = sad downward arc, 0 = open oval
  scleraShow: number; // >0.4 shows white sclera (fear/surprised)
  mouthCurve: number; // +4 = bright smile, -3 = frown, 0 = neutral
  mouthWidth: number;
  mouthOpenY: number; // 0 = closed line, >0.2 = oval/open mouth
  blushAlpha: number;
  noseWrinkle: number;
}

function getFacialExpressionParams(expr: FacialExpression): FacialExprParams {
  const base: FacialExprParams = {
    browLeftInnerY: -8.8,
    browLeftOuterY: -9.0,
    browRightInnerY: -8.8,
    browRightOuterY: -9.0,
    browArch: -1.6,
    eyeScale: 1.0,
    eyeHeightRatio: 1.0,
    eyeArcMode: 0,
    scleraShow: 0,
    mouthCurve: 0.4,
    mouthWidth: 5.2,
    mouthOpenY: 0,
    blushAlpha: 0,
    noseWrinkle: 0,
  };

  switch (expr) {
    case FacialExpression.HAPPY:
      return { ...base, browLeftOuterY: -9.2, browRightOuterY: -9.2, browArch: -2.0, eyeArcMode: 1.0, mouthCurve: 5.4, mouthWidth: 6.0 };
    case FacialExpression.SATISFIED:
      return { ...base, browLeftInnerY: -9.2, browRightInnerY: -9.2, browArch: -2.2, eyeArcMode: 0.85, eyeHeightRatio: 0.72, mouthCurve: 4.5, mouthWidth: 5.8, blushAlpha: 0.14 };
    case FacialExpression.RELIEVED:
      return { ...base, browLeftInnerY: -10.0, browRightInnerY: -10.0, browArch: -1.4, eyeArcMode: 0.75, eyeHeightRatio: 0.6, mouthCurve: 3.4, mouthWidth: 5.4, mouthOpenY: 0.15 };
    case FacialExpression.CONFIDENT:
      return { ...base, browArch: -2.4, eyeScale: 1.02, mouthCurve: 3.0, mouthWidth: 5.8 };
    case FacialExpression.CURIOUS:
      return { ...base, browLeftInnerY: -7.8, browLeftOuterY: -7.8, browRightInnerY: -10.8, browRightOuterY: -11.4, browArch: -2.8, eyeScale: 1.08, mouthCurve: -0.6, mouthWidth: 4.1 };
    case FacialExpression.CONFUSED:
      return { ...base, browLeftInnerY: -7.4, browLeftOuterY: -9.2, browRightInnerY: -11.2, browRightOuterY: -10.4, browArch: -2.1, eyeScale: 1.04, mouthCurve: -1.4, mouthWidth: 4.4 };
    case FacialExpression.CONCENTRATING:
      return { ...base, browLeftInnerY: -6.4, browLeftOuterY: -8.6, browRightInnerY: -6.4, browRightOuterY: -8.6, browArch: -0.6, eyeHeightRatio: 0.86, mouthCurve: 0.2, mouthWidth: 4.2 };
    case FacialExpression.DETERMINED:
      return { ...base, browLeftInnerY: -6.0, browLeftOuterY: -9.2, browRightInnerY: -6.0, browRightOuterY: -9.2, browArch: -0.4, mouthCurve: -0.5, mouthWidth: 5.2 };
    case FacialExpression.ALERT:
      return { ...base, browLeftInnerY: -8.6, browLeftOuterY: -9.6, browRightInnerY: -8.6, browRightOuterY: -9.6, browArch: -3.2, eyeScale: 1.14, mouthCurve: 0.1, mouthWidth: 4.8 };
    case FacialExpression.SURPRISED:
      return { ...base, browLeftInnerY: -11.6, browLeftOuterY: -11.0, browRightInnerY: -11.6, browRightOuterY: -11.0, browArch: -3.0, eyeScale: 1.24, scleraShow: 0.45, mouthWidth: 3.3, mouthOpenY: 4.2 };
    case FacialExpression.FEAR:
      return { ...base, browLeftInnerY: -12.4, browLeftOuterY: -7.6, browRightInnerY: -12.4, browRightOuterY: -7.6, browArch: -2.4, eyeScale: 1.15, scleraShow: 1.0, mouthCurve: -1.2, mouthWidth: 4.8, mouthOpenY: 2.2 };
    case FacialExpression.EMBARRASSED:
      return { ...base, browLeftInnerY: -10.6, browLeftOuterY: -8.4, browRightInnerY: -10.6, browRightOuterY: -8.4, browArch: -1.8, eyeHeightRatio: 0.88, mouthCurve: -1.1, mouthWidth: 4.6, blushAlpha: 0.58 };
    case FacialExpression.DISGUSTED:
      return { ...base, browLeftInnerY: -5.8, browLeftOuterY: -8.8, browRightInnerY: -6.2, browRightOuterY: -9.2, browArch: 0.4, eyeHeightRatio: 0.56, mouthCurve: -2.6, mouthWidth: 5.0, noseWrinkle: 1.0 };
    case FacialExpression.SAD:
      return { ...base, browLeftInnerY: -9.6, browLeftOuterY: -6.6, browRightInnerY: -9.6, browRightOuterY: -6.6, browArch: -0.5, eyeArcMode: -1.0, mouthCurve: -3.6, mouthWidth: 5.0 };
    case FacialExpression.TIRED:
      return { ...base, browLeftInnerY: -8.4, browLeftOuterY: -7.2, browRightInnerY: -8.4, browRightOuterY: -7.2, browArch: -0.4, eyeHeightRatio: 0.44, mouthCurve: -1.6, mouthWidth: 4.4, mouthOpenY: 0.5 };
    case FacialExpression.PAIN:
      return { ...base, browLeftInnerY: -10.8, browLeftOuterY: -6.4, browRightInnerY: -10.8, browRightOuterY: -6.4, browArch: -1.0, eyeHeightRatio: 0.48, mouthCurve: -2.8, mouthWidth: 4.8, mouthOpenY: 2.2, noseWrinkle: 0.45 };
    case FacialExpression.THOUGHTFUL:
    default:
      return { ...base, browArch: -1.5, mouthCurve: -0.3, mouthWidth: 4.4 };
  }
}

function lerpFacialExpressionParams(a: FacialExprParams, b: FacialExprParams, t: number): FacialExprParams {
  return {
    browLeftInnerY: lerp(a.browLeftInnerY, b.browLeftInnerY, t),
    browLeftOuterY: lerp(a.browLeftOuterY, b.browLeftOuterY, t),
    browRightInnerY: lerp(a.browRightInnerY, b.browRightInnerY, t),
    browRightOuterY: lerp(a.browRightOuterY, b.browRightOuterY, t),
    browArch: lerp(a.browArch, b.browArch, t),
    eyeScale: lerp(a.eyeScale, b.eyeScale, t),
    eyeHeightRatio: lerp(a.eyeHeightRatio, b.eyeHeightRatio, t),
    eyeArcMode: lerp(a.eyeArcMode, b.eyeArcMode, t),
    scleraShow: lerp(a.scleraShow, b.scleraShow, t),
    mouthCurve: lerp(a.mouthCurve, b.mouthCurve, t),
    mouthWidth: lerp(a.mouthWidth, b.mouthWidth, t),
    mouthOpenY: lerp(a.mouthOpenY, b.mouthOpenY, t),
    blushAlpha: lerp(a.blushAlpha, b.blushAlpha, t),
    noseWrinkle: lerp(a.noseWrinkle, b.noseWrinkle, t),
  };
}

function drawHeadAndHair3D(
  ctx: CanvasRenderingContext2D,
  headPt: ProjectedPt,
  headTilt: number,
  yawSin: number,
  yawCos: number,
  expression: FacialExpression,
  prevExpression: FacialExpression,
  expressionBlend: number,
  blinkClose: number,
  stridePhase: number,
  motionFactor: number,
  lookGlance: number,
  headPitch: number,
  fatigueBlend: number,
  restBlend: number,
  wipeSweatBlend: number,
  exertion: number,
  breathCycle: number,
  hairPhysics: boolean,
  timeSec: number,
  sleepBlend = 0,
  yawnBlend = 0,
  hairGroomPhase = 0,
  wakeEyesOpen = 1,
  mouthCheekReactBlend = 0,
  _clothesDebrisLevel = 0,
  painSqueezeBlend = 0,
  coldWindLevel = 0,
  profile: CharacterAppearanceProfile = getBiblicalCharacterProfile('jesus')
) {
  ctx.save();
  ctx.translate(headPt.sx, headPt.sy);
  const frontFactor = clamp(Math.abs(yawCos), 0, 1);
  const jTurnNorm = frontFactor;
  const dirSign = yawSin >= 0 ? 1 : -1;
  ctx.rotate(headTilt * dirSign);
  ctx.scale(headPt.persp, headPt.persp);

  const windGust =
    (coldWindLevel > 0.08 ? Math.sin(timeSec * 4.4) * coldWindLevel * 3.8 : Math.sin(timeSec * 2.1) * 0.5) +
    Math.cos(timeSec * 7.1) * coldWindLevel * 0.9;
  const hairBounce =
    (hairPhysics ? Math.sin(stridePhase * 2 - 0.6) * 2.1 * motionFactor : 0) +
    Math.abs(windGust) * 0.4;
  const hairLag =
    (hairPhysics ? Math.cos(stridePhase - 0.5) * 3.6 * motionFactor : 0) -
    windGust;

  const skinBase = profile.skinColor ?? '#F2C08C';
  const skinLight = lerpHexColor(skinBase, '#FFF4E6', 0.28);
  const skinShadow = lerpHexColor(skinBase, '#8E4E2D', 0.32);
  const skinDeep = lerpHexColor(skinBase, '#623018', 0.48);
  const skinOutline = rgbaFromHex(lerpHexColor(skinBase, '#2D160B', 0.72), 0.72);
  const hairBase = profile.hairColor;
  const hairLight = lerpHexColor(hairBase, '#D89E6A', 0.26);
  const hairDark = lerpHexColor(hairBase, '#1A0C06', 0.48);
  const hairContour = rgbaFromHex(lerpHexColor(hairBase, '#140904', 0.76), 0.78);

  const headRx = lerp(13.8, 15.6, frontFactor);
  const headRy = 18.6;

  // 1. Back hair / headscarf / tallit silhouette
  ctx.save();
  if (profile.hairStyle === 'jesus_long') {
    // Deep inner chestnut hair framing back of neck cleanly behind shoulders
    ctx.beginPath();
    ctx.moveTo(-16.5, -2);
    ctx.bezierCurveTo(-19, 10, -16, 22, -11.5, 25 + hairBounce * 0.35);
    ctx.quadraticCurveTo(0, 17, 11.5, 25 + hairBounce * 0.35);
    ctx.bezierCurveTo(16, 22, 19, 10, 16.5, -2);
    ctx.closePath();
    ctx.fillStyle = lerpHexColor(hairBase, '#1B0A04', 0.56);
    ctx.fill();

    // Silky flowing chestnut shoulder-length waves with smooth sunlit auburn sheen
    for (const sgn of [-1, 1]) {
      const isForwardSide = sgn === dirSign;
      const hScale = isForwardSide
        ? smoothstep(0.14, 0.86, jTurnNorm)
        : lerp(1.12, 1.0, jTurnNorm);
      if (hScale < 0.04) continue;
      ctx.save();
      ctx.scale(sgn * hScale, 1);
      ctx.beginPath();
      ctx.moveTo(0, -21.5);
      ctx.bezierCurveTo(10.5, -24.5, 18.5, -19.5, 19.8, -10.2);
      ctx.bezierCurveTo(21.4, -4.5, 19.2, 2.5, 22.8, 9.5);
      ctx.bezierCurveTo(24.6, 15.8, 22.2, 23.0 + hairBounce * 0.45, 21.8, 27.5 + hairBounce * 0.72);
      ctx.quadraticCurveTo(18.5, 31.2 + hairBounce * 0.82, 16.2, 25.4 + hairBounce * 0.6);
      ctx.quadraticCurveTo(14.5, 30.8 + hairBounce * 0.72, 12.2, 29.2 + hairBounce * 0.7);
      ctx.quadraticCurveTo(9.8, 25.0 + hairBounce * 0.5, 8.0, 15.5);
      ctx.closePath();

      const waveGrad = ctx.createLinearGradient(5, -22, 23, 28);
      waveGrad.addColorStop(0, hairLight);
      waveGrad.addColorStop(0.45, hairBase);
      waveGrad.addColorStop(1, hairDark);
      ctx.fillStyle = waveGrad;
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.strokeStyle = rgbaFromHex(hairLight, 0.45);
      ctx.lineWidth = 1.25;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(15.5, -12);
      ctx.bezierCurveTo(20.5, 1, 17.5, 13, 19.2, 24.5 + hairBounce * 0.55);
      ctx.moveTo(12.2, 4);
      ctx.quadraticCurveTo(13.8, 15, 13.0, 25.0 + hairBounce * 0.5);
      ctx.stroke();
      ctx.restore();

      ctx.lineWidth = 1.05;
      ctx.strokeStyle = hairContour;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    }
  } else if (profile.hairStyle === 'veiled_long') {
    const scarf = profile.headscarfColor ?? '#4A6494';
    const sLight = lerpHexColor(scarf, '#FFFFFF', 0.22);
    const sDark = lerpHexColor(scarf, '#140C08', 0.42);
    ctx.beginPath();
    ctx.arc(0, -1, 19.6, Math.PI * 0.88, Math.PI * 2.12);
    ctx.lineTo(19.5 + hairLag * 0.2, 28 + hairBounce * 0.5);
    ctx.quadraticCurveTo(0, 33, -19.5 + hairLag * 0.2, 28 + hairBounce * 0.5);
    ctx.closePath();
    const vGrad = ctx.createLinearGradient(-16, -20, 16, 30);
    vGrad.addColorStop(0, sLight);
    vGrad.addColorStop(0.45, scarf);
    vGrad.addColorStop(1, sDark);
    ctx.fillStyle = vGrad;
    ctx.fill();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = rgbaFromHex(sDark, 0.8);
    ctx.stroke();
  } else if (profile.hairStyle === 'tallit_head') {
    const scarf = profile.headscarfColor ?? '#F2ECE1';
    const sDark = lerpHexColor(scarf, '#241B12', 0.34);
    ctx.beginPath();
    ctx.arc(0, -1, 19.2, Math.PI * 0.9, Math.PI * 2.1);
    ctx.lineTo(17.5, 25);
    ctx.lineTo(-17.5, 25);
    ctx.closePath();
    const tGrad = ctx.createLinearGradient(0, -20, 0, 25);
    tGrad.addColorStop(0, lerpHexColor(scarf, '#FFFFFF', 0.2));
    tGrad.addColorStop(1, sDark);
    ctx.fillStyle = tGrad;
    ctx.fill();
    ctx.lineWidth = 1.05;
    ctx.strokeStyle = rgbaFromHex(sDark, 0.78);
    ctx.stroke();
  } else if (profile.hairStyle === 'braided_band') {
    drawBraidedStrand(ctx, dirSign * -12, 10, dirSign * -14 + hairLag * 0.35, 34 + hairBounce, 5, 3.0);
  }
  ctx.restore();

  // 2. Anatomical Ears (far ear behind head when turned, sculpted helix & concha)
  const showUnhoodedEars =
    profile.hairStyle !== 'veiled_long' &&
    profile.hairStyle !== 'tallit_head' &&
    profile.hairStyle !== 'helmet_crested' &&
    profile.hairStyle !== 'short_hooded';
  const drawAnatomicalEar = (ex: number, ey: number, scX: number, scY: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(ex, ey, 2.55 * scX, 4.15 * scY, 0, 0, Math.PI * 2);
    const eGrad = ctx.createRadialGradient(ex, ey - 0.8, 0.4, ex, ey, 4.2);
    eGrad.addColorStop(0, skinBase);
    eGrad.addColorStop(1, skinShadow);
    ctx.fillStyle = eGrad;
    ctx.fill();
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = skinOutline;
    ctx.stroke();

    ctx.strokeStyle = rgbaFromHex(skinDeep, 0.55);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(ex, ey + 0.2, 1.5 * Math.min(scX, scY), -0.8, Math.PI * 0.85);
    ctx.stroke();
    ctx.restore();
  };

  if (showUnhoodedEars) {
    for (const sgn of [-1, 1]) {
      const earScale = smoothstep(0.42, 0.88, frontFactor);
      if (earScale > 0.06) {
        drawAnatomicalEar(sgn * lerp(13.0, 15.2, frontFactor), 1.4, earScale, earScale);
      }
    }
  }

  // 3. Natural sculpted cranium, cheekbones, jaw & chin silhouette
  const drawSculptedHeadPath = () => {
    const browFwd = dirSign * lerp(0.95, 0, frontFactor);
    ctx.beginPath();
    ctx.moveTo(0, -headRy);
    ctx.bezierCurveTo(headRx * 0.72, -headRy, headRx + Math.max(0, browFwd * 0.6), -headRy * 0.46, headRx + browFwd * 0.45, -1.5);
    ctx.bezierCurveTo(headRx * 0.96, 7.8, headRx * 0.62, headRy * 0.78, 0, headRy);
    ctx.bezierCurveTo(-headRx * 0.62, headRy * 0.78, -headRx * 0.96, 7.8, -headRx + Math.min(0, browFwd * 0.45), -1.5);
    ctx.bezierCurveTo(-headRx + Math.min(0, browFwd * 0.6), -headRy * 0.46, -headRx * 0.72, -headRy, 0, -headRy);
    ctx.closePath();
  };

  drawSculptedHeadPath();
  const faceGrad = ctx.createRadialGradient(
    dirSign * lerp(4.5, 2.2, frontFactor),
    -5.8,
    2.5,
    -dirSign * 2.0,
    2.0,
    headRy * 1.15
  );
  faceGrad.addColorStop(0, skinLight);
  faceGrad.addColorStop(0.55, skinBase);
  faceGrad.addColorStop(1, skinShadow);
  ctx.fillStyle = faceGrad;
  ctx.fill();

  // Subtle volumetric cheek warmth, orbital shadow & jaw shadow
  ctx.save();
  ctx.clip();
  const jawShade = ctx.createLinearGradient(0, 6, 0, headRy + 2);
  jawShade.addColorStop(0, rgbaFromHex(skinShadow, 0));
  jawShade.addColorStop(1, rgbaFromHex(skinDeep, 0.24));
  ctx.fillStyle = jawShade;
  ctx.fillRect(-headRx - 2, 5, headRx * 2 + 4, headRy);

  // Soft healthy cheek subsurface warmth
  ctx.fillStyle = 'rgba(218, 108, 84, 0.11)';
  ctx.beginPath();
  ctx.ellipse(-5.2, 3.2, 4.2, 2.6, 0, 0, Math.PI * 2);
  ctx.ellipse(5.2, 3.2, 4.2, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawSculptedHeadPath();
  ctx.lineWidth = 1.05;
  ctx.strokeStyle = skinOutline;
  ctx.stroke();

  // 4. Top hair / curls / Roman helmet / veil frame
  ctx.save();
  if (profile.hairStyle === 'jesus_long') {
    const partX = dirSign * lerp(4.2, 0, jTurnNorm);
    const leftW = dirSign > 0 ? lerp(1.14, 1.0, jTurnNorm) : lerp(0.58, 1.0, jTurnNorm);
    const rightW = dirSign < 0 ? lerp(1.14, 1.0, jTurnNorm) : lerp(0.58, 1.0, jTurnNorm);
    const lx = (dx: number) => partX - dx * leftW;
    const rx = (dx: number) => partX + dx * rightW;

    ctx.beginPath();
    ctx.moveTo(partX, -14.2);
    ctx.bezierCurveTo(rx(4.0), -22.2, rx(13.2), -22.5, rx(16.8), -12.8);
    ctx.bezierCurveTo(rx(18.2), -7.5, rx(17.5), -1.8, rx(15.2), 1.8);
    ctx.quadraticCurveTo(rx(13.4), -7.2, rx(9.2), -12.2);
    ctx.quadraticCurveTo(rx(4.5), -14.8, partX, -14.0);
    ctx.quadraticCurveTo(lx(4.5), -14.8, lx(9.2), -12.2);
    ctx.quadraticCurveTo(lx(13.4), -7.2, lx(15.2), 1.8);
    ctx.bezierCurveTo(lx(17.5), -1.8, lx(18.2), -7.5, lx(16.8), -12.8);
    ctx.bezierCurveTo(lx(13.2), -22.5, lx(4.0), -22.2, partX, -14.2);
    ctx.closePath();

    const crownGrad = ctx.createLinearGradient(0, -22, 0, 2);
    crownGrad.addColorStop(0, hairLight);
    crownGrad.addColorStop(0.5, hairBase);
    crownGrad.addColorStop(1, hairDark);
    ctx.fillStyle = crownGrad;
    ctx.fill();
    ctx.lineWidth = 1.05;
    ctx.strokeStyle = hairContour;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Silky center part & curved temple wave strands
    ctx.beginPath();
    ctx.moveTo(partX, -19.2);
    ctx.lineTo(partX, -14.0);
    ctx.moveTo(lx(3.2), -18.0);
    ctx.quadraticCurveTo(lx(10.8), -19.2, lx(15.4), -8.4);
    ctx.moveTo(rx(3.2), -18.0);
    ctx.quadraticCurveTo(rx(10.8), -19.2, rx(15.4), -8.4);
    ctx.strokeStyle = rgbaFromHex(hairLight, 0.55);
    ctx.lineWidth = 1.05;
    ctx.stroke();
  } else if (profile.hairStyle === 'curly_short') {
    // Organic sculpted curly salt-and-pepper / brown crown silhouette (no flat ball circles)
    const curlShiftX = -dirSign * lerp(3.4, 0, frontFactor);
    ctx.beginPath();
    ctx.moveTo(-15.5 + curlShiftX * 0.5, -5.5);
    ctx.bezierCurveTo(-17.8 + curlShiftX, -12.0, -14.5 + curlShiftX, -18.5, -9.5 + curlShiftX, -19.2);
    ctx.bezierCurveTo(-6.2 + curlShiftX, -22.4, -1.5 + curlShiftX, -22.6, 1.5 + curlShiftX, -21.2);
    ctx.bezierCurveTo(5.8 + curlShiftX, -22.8, 11.2 + curlShiftX, -21.0, 13.8 + curlShiftX, -16.8);
    ctx.bezierCurveTo(17.5 + curlShiftX, -14.8, 17.8 + curlShiftX, -8.5, 15.2 + curlShiftX * 0.5, -4.8);
    ctx.quadraticCurveTo(11.5, -10.8, 6.2, -11.4);
    ctx.quadraticCurveTo(0, -13.2, -6.2, -11.4);
    ctx.quadraticCurveTo(-11.5, -10.8, -15.5 + curlShiftX * 0.5, -5.5);
    ctx.closePath();

    const curlyGrad = ctx.createLinearGradient(0, -22, 0, -5);
    curlyGrad.addColorStop(0, hairLight);
    curlyGrad.addColorStop(0.55, hairBase);
    curlyGrad.addColorStop(1, hairDark);
    ctx.fillStyle = curlyGrad;
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.strokeStyle = rgbaFromHex(hairLight, 0.45);
    ctx.lineWidth = 1.2;
    for (const [cx, cy] of [[-7, -15], [0, -17], [7, -15], [-11, -11], [11, -11]]) {
      ctx.beginPath();
      ctx.arc(cx + curlShiftX * 0.6, cy, 3.2, 0.2, Math.PI * 1.4);
      ctx.stroke();
    }
    ctx.restore();

    ctx.lineWidth = 1.05;
    ctx.strokeStyle = hairContour;
    ctx.stroke();
  } else if (profile.hairStyle === 'short_neat' || profile.hairStyle === 'parted_dark' || profile.hairStyle === 'short_hooded') {
    ctx.beginPath();
    ctx.moveTo(-16.0, -4.5);
    ctx.bezierCurveTo(-16.5, -16.8, -9.5, -21.0, 0, -20.8);
    ctx.bezierCurveTo(9.5, -21.0, 16.5, -16.8, 16.0, -4.5);
    ctx.quadraticCurveTo(9.0, -11.2, 0, -11.8);
    ctx.quadraticCurveTo(-9.0, -11.2, -16.0, -4.5);
    ctx.closePath();
    const sGrad = ctx.createLinearGradient(0, -21, 0, -4);
    sGrad.addColorStop(0, hairLight);
    sGrad.addColorStop(0.55, hairBase);
    sGrad.addColorStop(1, hairDark);
    ctx.fillStyle = sGrad;
    ctx.fill();
    ctx.lineWidth = 1.05;
    ctx.strokeStyle = hairContour;
    ctx.stroke();
  } else if (profile.hairStyle === 'braided_band') {
    ctx.beginPath();
    ctx.moveTo(-16.2, -4.0);
    ctx.bezierCurveTo(-16.4, -16.8, -9.2, -20.8, 0, -20.6);
    ctx.bezierCurveTo(9.2, -20.8, 16.4, -16.8, 16.2, -4.0);
    ctx.quadraticCurveTo(8.5, -10.8, 0, -12.6);
    ctx.quadraticCurveTo(-8.5, -10.8, -16.2, -4.0);
    ctx.closePath();
    const bGrad = ctx.createLinearGradient(0, -21, 0, -4);
    bGrad.addColorStop(0, hairLight);
    bGrad.addColorStop(0.55, hairBase);
    bGrad.addColorStop(1, hairDark);
    ctx.fillStyle = bGrad;
    ctx.fill();
    ctx.lineWidth = 1.05;
    ctx.strokeStyle = hairContour;
    ctx.stroke();
    // Woven linen headband
    ctx.beginPath();
    ctx.moveTo(-15.0, -11.2);
    ctx.quadraticCurveTo(0, -14.8, 15.0, -11.2);
    ctx.strokeStyle = '#9C9662';
    ctx.lineWidth = 2.8;
    ctx.stroke();
  } else if (profile.hairStyle === 'veiled_long') {
    ctx.beginPath();
    ctx.moveTo(-14.6, -6.5);
    ctx.quadraticCurveTo(0, -17.8, 14.6, -6.5);
    ctx.quadraticCurveTo(7.2, -10.8, 0, -12.2);
    ctx.quadraticCurveTo(-7.2, -10.8, -14.6, -6.5);
    ctx.closePath();
    ctx.fillStyle = hairBase;
    ctx.fill();
    ctx.lineWidth = 1.0;
    ctx.strokeStyle = hairContour;
    ctx.stroke();
  } else if (profile.hairStyle === 'helmet_crested') {
    // Shaded crimson Roman horsehair crest
    const crestGrad = ctx.createLinearGradient(0, -30, 0, -19);
    crestGrad.addColorStop(0, '#DC2626');
    crestGrad.addColorStop(1, '#7F1D1D');
    ctx.fillStyle = crestGrad;
    ctx.strokeStyle = 'rgba(54, 10, 10, 0.8)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.roundRect(-4.2, -30, 8.4, 10.5, 3.2);
    ctx.fill();
    ctx.stroke();

    // Sculpted bronze Roman galea helmet with metallic shading & cheek guards
    const helmGrad = ctx.createLinearGradient(-16, -22, 16, 4);
    helmGrad.addColorStop(0, '#E3BA6F');
    helmGrad.addColorStop(0.45, '#B6843A');
    helmGrad.addColorStop(1, '#5D3E13');
    ctx.beginPath();
    ctx.arc(0, -4.5, 17.2, Math.PI * 1.02, Math.PI * 1.98);
    ctx.lineTo(15.5, 5.5);
    ctx.lineTo(12.2, 4.2);
    ctx.lineTo(12.2, -6.2);
    ctx.lineTo(-12.2, -6.2);
    ctx.lineTo(-12.2, 4.2);
    ctx.lineTo(-15.5, 5.5);
    ctx.closePath();
    ctx.fillStyle = helmGrad;
    ctx.fill();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = 'rgba(42, 24, 10, 0.82)';
    ctx.stroke();
  } else if (profile.hairStyle === 'tallit_head') {
    ctx.beginPath();
    ctx.moveTo(-14.6, -8.5);
    ctx.quadraticCurveTo(0, -17.5, 14.6, -8.5);
    ctx.lineTo(14.6, -12.5);
    ctx.quadraticCurveTo(0, -20.5, -14.6, -12.5);
    ctx.closePath();
    ctx.fillStyle = '#1E293B';
    ctx.fill();
    ctx.lineWidth = 1.0;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.stroke();
  }
  ctx.restore();

  // 5. Smoothly interpolated facial anatomy
  const exprT = smoothstep(0, 1, clamp(expressionBlend, 0, 1));
  const fp = lerpFacialExpressionParams(
    getFacialExpressionParams(prevExpression),
    getFacialExpressionParams(expression),
    exprT
  );

  const faceCenterX = dirSign * lerp(5.4, 0, frontFactor) + lookGlance * 2.2;
  const eyeSpread = lerp(4.0, 5.9, frontFactor);
  const leftEyeX = faceCenterX - eyeSpread;
  const rightEyeX = faceCenterX + eyeSpread;
  const eyeY = -2.4 - Math.abs(lookGlance) * 0.4 + headPitch * 5.0;

  // Soft upper orbital eye-socket shadows for 3D depth
  ctx.save();
  ctx.fillStyle = rgbaFromHex(skinShadow, 0.36);
  ctx.beginPath();
  ctx.ellipse(leftEyeX, eyeY - 0.8, 3.2, 2.0, 0, 0, Math.PI * 2);
  ctx.ellipse(rightEyeX, eyeY - 0.8, 3.2, 2.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 5B. Blended Jaw-Hugging Beard & Mustache (smooth anatomical transition, NO comic mouth cutout)
  if (profile.beardStyle !== 'none') {
    const bCol = profile.beardColor ?? profile.hairColor;
    const bLight = lerpHexColor(bCol, '#A87852', 0.22);
    const bDark = lerpHexColor(bCol, '#160A04', 0.48);
    ctx.save();
    drawSculptedHeadPath();
    ctx.clip();

    if (profile.beardStyle === 'jesus_beard') {
      const bw = 15.6 * lerp(0.92, 1.0, jTurnNorm);
      const leftJawX = Math.max(-headRx, faceCenterX - bw);
      const rightJawX = Math.min(headRx, faceCenterX + bw);
      const chinX = faceCenterX * 0.45;
      ctx.beginPath();
      ctx.moveTo(leftJawX, -0.5);
      ctx.bezierCurveTo(leftJawX * 0.94, 14.0, chinX - 7.5, 19.2, chinX, 19.2);
      ctx.bezierCurveTo(chinX + 7.5, 19.2, rightJawX * 0.94, 14.0, rightJawX, -0.5);
      ctx.quadraticCurveTo(lerp(faceCenterX, rightJawX, 0.72), 6.2, faceCenterX + bw * 0.42, 6.2);
      ctx.quadraticCurveTo(faceCenterX + bw * 0.22, 4.2, faceCenterX, 4.4);
      ctx.quadraticCurveTo(faceCenterX - bw * 0.22, 4.2, faceCenterX - bw * 0.42, 6.2);
      ctx.quadraticCurveTo(lerp(faceCenterX, leftJawX, 0.72), 6.2, leftJawX, -0.5);
      ctx.closePath();

      const beardGrad = ctx.createLinearGradient(0, 2, 0, 19.5);
      beardGrad.addColorStop(0, bLight);
      beardGrad.addColorStop(0.55, bCol);
      beardGrad.addColorStop(1, bDark);
      ctx.fillStyle = beardGrad;
      ctx.fill();

      // Natural lip-area skin gap blended organically inside beard (no dark box outline!)
      ctx.beginPath();
      ctx.ellipse(faceCenterX, 8.6 + headPitch * 1.8, 5.2 * lerp(0.75, 1.0, jTurnNorm), 2.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = skinBase;
      ctx.fill();

      // Soft sculpted mustache curving gently down around lip corners
      ctx.fillStyle = bCol;
      ctx.beginPath();
      ctx.moveTo(faceCenterX, 5.2 + headPitch * 1.6);
      ctx.quadraticCurveTo(faceCenterX + 4.4, 5.2 + headPitch * 1.6, faceCenterX + 6.5, 8.6 + headPitch * 1.8);
      ctx.quadraticCurveTo(faceCenterX + 3.2, 6.8 + headPitch * 1.8, faceCenterX, 6.2 + headPitch * 1.8);
      ctx.quadraticCurveTo(faceCenterX - 3.2, 6.8 + headPitch * 1.8, faceCenterX - 6.5, 8.6 + headPitch * 1.8);
      ctx.quadraticCurveTo(faceCenterX - 4.4, 5.2 + headPitch * 1.6, faceCenterX, 5.2 + headPitch * 1.6);
      ctx.closePath();
      ctx.fill();
    } else if (profile.beardStyle === 'full_curly' || profile.beardStyle === 'pharisee_beard') {
      const jawExtend = profile.beardStyle === 'full_curly' ? 20.5 : 19.5;
      ctx.beginPath();
      ctx.moveTo(faceCenterX - 13.8, 2.5);
      ctx.quadraticCurveTo(faceCenterX - 13.5, jawExtend, faceCenterX, jawExtend + 1.2);
      ctx.quadraticCurveTo(faceCenterX + 13.5, jawExtend, faceCenterX + 13.8, 2.5);
      ctx.quadraticCurveTo(faceCenterX + 8.5, 9.2, faceCenterX + 5.5, 6.6);
      ctx.quadraticCurveTo(faceCenterX, 4.4, faceCenterX - 5.5, 6.6);
      ctx.quadraticCurveTo(faceCenterX - 8.5, 9.2, faceCenterX - 13.8, 2.5);
      ctx.closePath();
      const bGrad = ctx.createLinearGradient(0, 2, 0, jawExtend + 2);
      bGrad.addColorStop(0, bLight);
      bGrad.addColorStop(0.55, bCol);
      bGrad.addColorStop(1, bDark);
      ctx.fillStyle = bGrad;
      ctx.fill();

      // Natural soft skin lip opening (zero black circle outline)
      ctx.beginPath();
      ctx.ellipse(faceCenterX, 8.7 + headPitch * 1.8, 4.8 * lerp(0.76, 1.0, frontFactor), 2.3, 0, 0, Math.PI * 2);
      ctx.fillStyle = skinBase;
      ctx.fill();
    } else if (profile.beardStyle === 'trimmed') {
      ctx.beginPath();
      ctx.moveTo(faceCenterX - 11.2, 5.2);
      ctx.quadraticCurveTo(faceCenterX, 19.5, faceCenterX + 11.2, 5.2);
      ctx.quadraticCurveTo(faceCenterX, 11.5, faceCenterX - 11.2, 5.2);
      ctx.closePath();
      const tGrad = ctx.createLinearGradient(0, 5, 0, 19.5);
      tGrad.addColorStop(0, rgbaFromHex(bCol, 0.85));
      tGrad.addColorStop(1, bDark);
      ctx.fillStyle = tGrad;
      ctx.fill();
    } else if (profile.beardStyle === 'stubble') {
      ctx.beginPath();
      ctx.moveTo(faceCenterX - 11.0, 5.8);
      ctx.quadraticCurveTo(faceCenterX, 18.8, faceCenterX + 11.0, 5.8);
      ctx.quadraticCurveTo(faceCenterX, 12.2, faceCenterX - 11.0, 5.8);
      ctx.closePath();
      ctx.fillStyle = rgbaFromHex(bCol, 0.28);
      ctx.fill();
    }
    ctx.restore();
  }

  // Embarrassed / warm cheek blush
  if (fp.blushAlpha > 0.04) {
    ctx.save();
    ctx.fillStyle = `rgba(232, 102, 102, ${fp.blushAlpha * 0.42})`;
    ctx.beginPath();
    ctx.ellipse(leftEyeX - 1.5, eyeY + 4.4, 3.2, 1.7, 0, 0, Math.PI * 2);
    ctx.ellipse(rightEyeX + 1.5, eyeY + 4.4, 3.2, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 5C. Natural Feathered Eyebrows
  const browColor = lerpHexColor(profile.hairColor, '#1D120B', 0.45);
  const browScaleY = 0.48;
  const browLIn = eyeY + fp.browLeftInnerY * browScaleY;
  const browLOut = eyeY + fp.browLeftOuterY * browScaleY;
  const browRIn = eyeY + fp.browRightInnerY * browScaleY;
  const browROut = eyeY + fp.browRightOuterY * browScaleY;
  const browPeak = fp.browArch * 0.52;

  ctx.strokeStyle = rgbaFromHex(browColor, 0.88);
  ctx.lineWidth = 1.25;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(leftEyeX - 3.1, browLOut);
  ctx.quadraticCurveTo(leftEyeX, (browLOut + browLIn) * 0.5 + browPeak, leftEyeX + 2.8, browLIn);
  ctx.moveTo(rightEyeX - 2.8, browRIn);
  ctx.quadraticCurveTo(rightEyeX, (browROut + browRIn) * 0.5 + browPeak, rightEyeX + 3.1, browROut);
  ctx.stroke();

  // 5D. Realistic Almond Human Eyes with Sclera, Colored Iris, Pupil, Catchlight & Smooth Eyelids
  const eyeOpen = clamp(wakeEyesOpen, 0, 1);
  const sleepyClosed = sleepBlend > 0.25 && eyeOpen < 0.22;
  const blinkAmount = fp.scleraShow < 0.7 ? clamp(blinkClose, 0, 1) : 0;
  const blinkSquash = 1 - blinkAmount * 0.88;
  const drowsySlit = (sleepBlend > 0.12 || eyeOpen < 0.88) && eyeOpen >= 0.22;
  const painSqueezed = painSqueezeBlend > 0.52 && !sleepyClosed;
  const forceClosed = blinkAmount > 0.84 || sleepyClosed;
  const irisColor = profile.id === 'jesus' ? '#5E381B' : '#3E2818';
  const lashColor = '#23140B';

  const drawRealisticEye = (ex: number, ey: number, ew: number, eh: number, gazeOffset: number) => {
    ctx.save();
    // Almond eye path
    ctx.beginPath();
    ctx.moveTo(ex - ew, ey + 0.1);
    ctx.quadraticCurveTo(ex, ey - eh * 1.15, ex + ew, ey + 0.1);
    ctx.quadraticCurveTo(ex, ey + eh * 0.98, ex - ew, ey + 0.1);
    ctx.closePath();

    // Warm off-white sclera
    ctx.fillStyle = '#FBF7F1';
    ctx.fill();

    // Clip iris, pupil & catchlight inside almond opening
    ctx.save();
    ctx.clip();
    const irisR = Math.min(ew * 0.52, 1.52) * Math.max(0.82, Math.sqrt(fp.eyeScale));
    const ix = ex + gazeOffset;
    const iy = ey + 0.05;

    // Colored iris gradient
    const irisGrad = ctx.createRadialGradient(ix - 0.3, iy - 0.3, 0.2, ix, iy, irisR);
    irisGrad.addColorStop(0, lerpHexColor(irisColor, '#A46D3F', 0.28));
    irisGrad.addColorStop(0.75, irisColor);
    irisGrad.addColorStop(1, '#1E1108');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(ix, iy, irisR, 0, Math.PI * 2);
    ctx.fill();

    // Crisp pupil
    ctx.fillStyle = '#100905';
    ctx.beginPath();
    ctx.arc(ix, iy, irisR * 0.48, 0, Math.PI * 2);
    ctx.fill();

    // Specular catchlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.arc(ix + irisR * 0.28, iy - irisR * 0.28, Math.max(0.42, irisR * 0.24), 0, Math.PI * 2);
    ctx.fill();

    // Subtle upper eyelid cast shadow across sclera top
    ctx.fillStyle = 'rgba(72, 42, 24, 0.16)';
    ctx.fillRect(ex - ew - 1, ey - eh * 1.2, ew * 2 + 2, eh * 0.45);
    ctx.restore();

    // Delicate upper lash line & soft lower lash hint
    ctx.strokeStyle = lashColor;
    ctx.lineWidth = 1.15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - ew * 1.02, ey + 0.1);
    ctx.quadraticCurveTo(ex, ey - eh * 1.15, ex + ew * 1.02, ey + 0.1);
    ctx.stroke();

    ctx.strokeStyle = rgbaFromHex(skinDeep, 0.42);
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(ex - ew * 0.8, ey + 0.3);
    ctx.quadraticCurveTo(ex, ey + eh * 0.96, ex + ew * 0.8, ey + 0.3);
    ctx.stroke();

    // Soft natural upper eyelid crease
    ctx.strokeStyle = rgbaFromHex(skinShadow, 0.62);
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(ex - ew * 0.78, ey - eh * 1.25);
    ctx.quadraticCurveTo(ex, ey - eh * 1.65, ex + ew * 0.78, ey - eh * 1.25);
    ctx.stroke();
    ctx.restore();
  };

  if (painSqueezed) {
    ctx.strokeStyle = lashColor;
    ctx.lineWidth = 1.45;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(leftEyeX - 2.3, eyeY - 1.5);
    ctx.lineTo(leftEyeX + 1.3, eyeY);
    ctx.lineTo(leftEyeX - 2.3, eyeY + 1.5);
    ctx.moveTo(rightEyeX + 2.2, eyeY - 1.5);
    ctx.lineTo(rightEyeX - 1.3, eyeY);
    ctx.lineTo(rightEyeX + 2.2, eyeY + 1.5);
    ctx.stroke();
  } else if (forceClosed) {
    ctx.strokeStyle = lashColor;
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(leftEyeX - 2.6, eyeY + 0.2);
    ctx.quadraticCurveTo(leftEyeX, eyeY + 1.0, leftEyeX + 2.6, eyeY + 0.2);
    ctx.moveTo(rightEyeX - 2.6, eyeY + 0.2);
    ctx.quadraticCurveTo(rightEyeX, eyeY + 1.0, rightEyeX + 2.6, eyeY + 0.2);
    ctx.stroke();
  } else {
    const microSaccade = Math.sin(timeSec * 1.15) * 0.22 + Math.sin(timeSec * 3.1) * 0.1;
    const pupilShift = lookGlance * 0.7 + microSaccade;
    const nearLeft = dirSign > 0;
    const farEyeMul = lerp(0.76, 1.0, frontFactor);
    const wBase = 2.85 * fp.eyeScale;
    const wL = wBase * (nearLeft ? 1.0 : farEyeMul);
    const wR = wBase * (nearLeft ? farEyeMul : 0.98);
    const hOpen = drowsySlit
      ? Math.max(0.6, 1.8 * eyeOpen * blinkSquash)
      : fp.eyeArcMode > 0.55
        ? Math.max(0.85, 1.35 * blinkSquash)
        : Math.max(0.65, 1.9 * fp.eyeScale * fp.eyeHeightRatio * blinkSquash);
    drawRealisticEye(leftEyeX, eyeY, wL, hOpen, pupilShift * (nearLeft ? 1 : farEyeMul));
    drawRealisticEye(rightEyeX, eyeY, wR, hOpen * 0.98, pupilShift * (nearLeft ? farEyeMul : 1));
  }

  // 5E. Subtle Sculpted 3D Nose Bridge, Tip Highlight & Soft Nostril Shadow
  const noseX = faceCenterX + dirSign * lerp(2.0, 0, frontFactor);
  const noseTopY = eyeY + 0.8;
  const noseTipY = eyeY + 5.6;
  ctx.save();
  // Soft shadow along nose bridge & underside tip
  ctx.strokeStyle = rgbaFromHex(skinShadow, 0.72);
  ctx.lineWidth = 1.05;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(faceCenterX - dirSign * 0.3, noseTopY);
  ctx.quadraticCurveTo(noseX + dirSign * 0.7, (noseTopY + noseTipY) * 0.55, noseX + dirSign * 0.3, noseTipY - 0.5);
  ctx.stroke();

  // Warm nose tip highlight
  ctx.fillStyle = rgbaFromHex(skinLight, 0.55);
  ctx.beginPath();
  ctx.ellipse(noseX, noseTipY - 0.6, 1.25, 0.95, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft underside nose wing & nostril crescent
  ctx.strokeStyle = rgbaFromHex(skinDeep, 0.65);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(noseX - 1.5, noseTipY + 0.1);
  ctx.quadraticCurveTo(noseX, noseTipY + 0.95, noseX + 1.5, noseTipY + 0.1);
  ctx.stroke();
  ctx.restore();

  // Near side-profile ear tucked cleanly behind jaw seam when turning sideways
  if (showUnhoodedEars && frontFactor < 0.72) {
    const sideEarAlpha = 1 - smoothstep(0.45, 0.72, frontFactor);
    const sideEarX = -dirSign * lerp(8.5, 13.8, frontFactor);
    ctx.save();
    ctx.globalAlpha = sideEarAlpha;
    drawAnatomicalEar(sideEarX, 0.9, 0.92, 0.98);
    ctx.restore();
  }

  if (fp.noseWrinkle > 0.2) {
    ctx.save();
    ctx.globalAlpha = fp.noseWrinkle * 0.65;
    ctx.strokeStyle = rgbaFromHex(skinDeep, 0.7);
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(faceCenterX - 2.0, eyeY + 3.4);
    ctx.quadraticCurveTo(faceCenterX, eyeY + 2.5, faceCenterX + 2.0, eyeY + 3.4);
    ctx.stroke();
    ctx.restore();
  }

  if (mouthCheekReactBlend > 0.08) {
    ctx.save();
    ctx.globalAlpha = clamp(mouthCheekReactBlend, 0, 1);
    const puffX = rightEyeX + dirSign * 1.2;
    const puffY = eyeY + 6.2;
    ctx.fillStyle = 'rgba(232, 118, 118, 0.28)';
    ctx.beginPath();
    ctx.arc(puffX, puffY, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = skinOutline;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.arc(puffX - dirSign * 0.4, puffY, 2.8, -0.7, 0.95);
    ctx.stroke();
    ctx.restore();
  }

  // 5F. Natural Sculpted Human Lips & Expressions
  const mouthX = faceCenterX + mouthCheekReactBlend * dirSign * 1.3;
  const mouthY = 8.6 + headPitch * 1.8;
  const upperLipCol = lerpHexColor(skinBase, '#8D433C', 0.46);
  const lowerLipCol = lerpHexColor(skinBase, '#BC675E', 0.34);
  const mouthLineCol = rgbaFromHex(lerpHexColor(skinBase, '#3E1A14', 0.72), 0.78);

  if (yawnBlend > 0.15) {
    const yRy = lerp(0.9, 3.6, yawnBlend);
    const yRx = lerp(1.9, 3.1, yawnBlend);
    ctx.beginPath();
    ctx.ellipse(mouthX, mouthY + 0.8, yRx, yRy, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#4A2218';
    ctx.fill();
    ctx.strokeStyle = upperLipCol;
    ctx.lineWidth = 1.05;
    ctx.stroke();
  } else if (painSqueezeBlend > 0.45) {
    const openH = lerp(1.1, 2.0, clamp(painSqueezeBlend, 0, 1));
    ctx.beginPath();
    ctx.ellipse(mouthX, mouthY + 0.8, 2.8, openH, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#3B1E14';
    ctx.fill();
    ctx.strokeStyle = upperLipCol;
    ctx.lineWidth = 1.0;
    ctx.stroke();
  } else if (mouthCheekReactBlend > 0.28) {
    ctx.beginPath();
    ctx.ellipse(mouthX, mouthY + 0.7, 2.5, 1.6, -0.18 * dirSign, 0, Math.PI * 2);
    ctx.fillStyle = '#3B1E14';
    ctx.fill();
    ctx.strokeStyle = upperLipCol;
    ctx.lineWidth = 0.95;
    ctx.stroke();
  } else if ((restBlend > 0.42 || exertion > 0.36) && fp.scleraShow < 0.5) {
    const pantDrive = Math.max(restBlend, exertion);
    const pantOpen = (1.1 + Math.max(0, breathCycle) * 1.1) * clamp(pantDrive * 1.15, 0.55, 1.25);
    ctx.beginPath();
    ctx.ellipse(mouthX, mouthY + 1.0, 2.4, pantOpen, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#3B1E14';
    ctx.fill();
    ctx.strokeStyle = upperLipCol;
    ctx.lineWidth = 0.95;
    ctx.stroke();
  } else if (fp.mouthOpenY > 0.65) {
    const openW = Math.max(2.6, fp.mouthWidth * 0.65);
    const openH = Math.min(2.4, fp.mouthOpenY * 0.75);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(mouthX - openW, mouthY - 0.3);
    ctx.quadraticCurveTo(mouthX, mouthY - 0.8, mouthX + openW, mouthY - 0.3);
    ctx.quadraticCurveTo(mouthX, mouthY + openH * 1.85, mouthX - openW, mouthY - 0.3);
    ctx.closePath();
    ctx.fillStyle = '#381912';
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = '#F2ECE4';
    ctx.fillRect(mouthX - openW, mouthY - 1.0, openW * 2, openH * 0.65);
    ctx.restore();
    ctx.strokeStyle = upperLipCol;
    ctx.lineWidth = 1.05;
    ctx.stroke();
  } else {
    const mw = clamp(fp.mouthWidth * 0.72, 2.8, 4.3);
    const curveDrop = clamp(fp.mouthCurve * 0.36, -1.5, 2.0);
    const edgeDrop = -curveDrop * 0.25;

    // Soft upper Cupid's-bow lip
    ctx.fillStyle = upperLipCol;
    ctx.beginPath();
    ctx.moveTo(mouthX - mw, mouthY + edgeDrop);
    ctx.quadraticCurveTo(mouthX - mw * 0.35, mouthY - 1.05, mouthX, mouthY - 0.55);
    ctx.quadraticCurveTo(mouthX + mw * 0.35, mouthY - 1.05, mouthX + mw, mouthY + edgeDrop);
    ctx.quadraticCurveTo(mouthX, mouthY + curveDrop, mouthX - mw, mouthY + edgeDrop);
    ctx.closePath();
    ctx.fill();

    // Soft lower lip fullness
    ctx.fillStyle = lowerLipCol;
    ctx.beginPath();
    ctx.moveTo(mouthX - mw * 0.85, mouthY + edgeDrop * 0.8);
    ctx.quadraticCurveTo(mouthX, mouthY + curveDrop, mouthX + mw * 0.85, mouthY + edgeDrop * 0.8);
    ctx.quadraticCurveTo(mouthX, mouthY + curveDrop + 1.55, mouthX - mw * 0.85, mouthY + edgeDrop * 0.8);
    ctx.closePath();
    ctx.fill();

    // Delicate lip parting seam
    ctx.strokeStyle = mouthLineCol;
    ctx.lineWidth = 0.95;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mouthX - mw, mouthY + edgeDrop);
    ctx.quadraticCurveTo(mouthX, mouthY + curveDrop, mouthX + mw, mouthY + edgeDrop);
    ctx.stroke();
  }

  // Falling stray twig/leaf specks brushed cleanly out of hair during combing passes
  if (hairGroomPhase > 0.05 && hairGroomPhase < 0.85) {
    const combCyc = ((timeSec * 0.62 + Math.sin(timeSec * 0.48) * 0.03) % 1 + 1) % 1;
    const fall = smoothstep(0.32, 0.96, combCyc);
    if (fall > 0.02) {
      ctx.save();
      ctx.globalAlpha = (1 - fall) * clamp(1 - hairGroomPhase * 0.8, 0.25, 1);
      ctx.fillStyle = '#6B8E38';
      ctx.beginPath();
      ctx.ellipse(dirSign * (-15 - fall * 4), 8 + fall * 24, 2.5, 1.1, fall * 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5C3C1E';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(dirSign * (-12 - fall * 3), 11 + fall * 20);
      ctx.lineTo(dirSign * (-8 - fall * 3), 13 + fall * 21);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Subtle sweat droplet when wiping sweat or fatigued
  if (wipeSweatBlend > 0.25 || fatigueBlend > 0.55 || restBlend > 0.4) {
    const dropAlpha = Math.max(wipeSweatBlend * 0.85, fatigueBlend * 0.65, restBlend * 0.8);
    const dropY = -8 + ((timeSec * 12) % 7);
    ctx.save();
    ctx.globalAlpha = dropAlpha;
    ctx.beginPath();
    ctx.moveTo(-12 * dirSign, dropY);
    ctx.quadraticCurveTo(-14 * dirSign, dropY + 4, -12 * dirSign, dropY + 5);
    ctx.quadraticCurveTo(-10 * dirSign, dropY + 4, -12 * dirSign, dropY);
    ctx.fillStyle = '#BAE6FD';
    ctx.fill();
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = 'rgba(30, 58, 138, 0.55)';
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawNecklaceProjected(
  _ctx: CanvasRenderingContext2D,
  _shoulderPt: ProjectedPt,
  _yawSin: number,
  _yawCos: number,
  _sway: number
) {
  // No bone/tooth necklace in REVELORA biblical character rendering
}

function drawDoubtQuestionMarks(
  ctx: CanvasRenderingContext2D,
  headPt: ProjectedPt,
  doubtBlend: number,
  doubtProgress: number,
  baseDir: number,
  timeSec: number
) {
  if (doubtBlend <= 0.01) return;

  const marks = [
    { ox: 25, oy: -25, scale: 0.92, tilt: 0.14, delay: 0.0 },
    { ox: 37, oy: -43, scale: 1.18, tilt: 0.22, delay: 0.12 },
    { ox: 15, oy: -46, scale: 0.78, tilt: -0.14, delay: 0.24 },
  ];

  ctx.save();
  for (let i = 0; i < marks.length; i++) {
    const m = marks[i];
    const appear = clamp((doubtProgress - m.delay) / 0.22, 0, 1);
    const elastic = appear < 1
      ? Math.sin(appear * Math.PI * 0.5) * (1 + Math.sin(appear * Math.PI) * 0.16)
      : 1;
    const alpha = clamp(doubtBlend * appear, 0, 1);
    if (alpha <= 0.02) continue;

    const bobY = Math.sin(timeSec * 3.8 + i * 1.75) * 2.4;
    const bobX = Math.cos(timeSec * 2.6 + i * 1.2) * 1.1;
    const px = headPt.sx + (m.ox * baseDir + bobX) * headPt.persp;
    const py = headPt.sy + (m.oy + bobY) * headPt.persp;
    const s = headPt.persp * m.scale * (0.7 + 0.3 * elastic);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(px, py);
    ctx.rotate(m.tilt * baseDir + Math.sin(timeSec * 3.1 + i * 2.1) * 0.06);
    ctx.scale(s, s);

    // Subtle soft glow behind question mark so it stays readable against dark foliage or bright sky
    const halo = ctx.createRadialGradient(0, -1, 1, 0, -1, 13);
    halo.addColorStop(0, 'rgba(255, 250, 232, 0.34)');
    halo.addColorStop(1, 'rgba(255, 250, 232, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, -1, 13, 0, Math.PI * 2);
    ctx.fill();

    // Hand-drawn cartoon '?' hook path (unmirrored regardless of walking direction)
    const drawHook = () => {
      ctx.beginPath();
      ctx.moveTo(-4.0, -7.2);
      ctx.bezierCurveTo(-4.2, -12.6, 5.4, -12.8, 5.0, -7.0);
      ctx.bezierCurveTo(4.7, -3.4, 0.2, -2.5, 0.2, 1.5);
    };

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Ink outer stroke
    drawHook();
    ctx.strokeStyle = 'rgba(42, 30, 22, 0.72)';
    ctx.lineWidth = 3.8;
    ctx.stroke();

    // Cream interior stroke
    drawHook();
    ctx.strokeStyle = '#FFF8E6';
    ctx.lineWidth = 2.3;
    ctx.stroke();

    // Soft dot underneath
    ctx.beginPath();
    ctx.arc(0.2, 6.2, 2.55, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(42, 30, 22, 0.72)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0.2, 6.2, 1.55, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF8E6';
    ctx.fill();

    ctx.restore();
  }
  ctx.restore();
}

function drawThoughtBubble(
  ctx: CanvasRenderingContext2D,
  headPt: ProjectedPt,
  thoughtBlend: number,
  thoughtProgress: number,
  baseDir: number,
  timeSec: number
) {
  if (thoughtBlend <= 0.01) return;

  const trailAppear = clamp(thoughtProgress / 0.18, 0, 1);
  const cloudAppear = clamp((thoughtProgress - 0.08) / 0.22, 0, 1);
  const cloudElastic =
    cloudAppear < 1
      ? Math.sin(cloudAppear * Math.PI * 0.5) * (1 + Math.sin(cloudAppear * Math.PI) * 0.14)
      : 1;

  const bobY = Math.sin(timeSec * 2.7) * 2.2;
  const bobX = Math.cos(timeSec * 1.8) * 1.1;

  ctx.save();
  // Trailing ascending mini thought puffs
  const trail = [
    { ox: 15, oy: -21, r: 3.1 },
    { ox: 23, oy: -31, r: 4.8 },
  ];
  for (let i = 0; i < trail.length; i++) {
    const tDot = trail[i];
    const dotAlpha = clamp(thoughtBlend * trailAppear, 0, 1);
    if (dotAlpha <= 0.02) continue;
    const px = headPt.sx + (tDot.ox * baseDir + bobX * (0.4 + i * 0.25)) * headPt.persp;
    const py = headPt.sy + (tDot.oy + bobY * (0.4 + i * 0.25)) * headPt.persp;
    const r = tDot.r * headPt.persp * (0.7 + 0.3 * cloudElastic);
    ctx.save();
    ctx.globalAlpha = dotAlpha;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 250, 238, 0.94)';
    ctx.fill();
    ctx.lineWidth = Math.max(0.85, 1.1 * headPt.persp);
    ctx.strokeStyle = 'rgba(72, 56, 42, 0.45)';
    ctx.stroke();
    ctx.restore();
  }

  // Main scalloped thought cloud
  const cloudAlpha = clamp(thoughtBlend * cloudAppear, 0, 1);
  if (cloudAlpha > 0.02) {
    const cx = headPt.sx + (39 * baseDir + bobX) * headPt.persp;
    const cy = headPt.sy + (-52 + bobY) * headPt.persp;
    const s = headPt.persp * (0.72 + 0.28 * cloudElastic);

    ctx.save();
    ctx.globalAlpha = cloudAlpha;
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    // Subtle soft atmospheric halo behind cloud
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
    halo.addColorStop(0, 'rgba(255, 250, 232, 0.32)');
    halo.addColorStop(1, 'rgba(255, 250, 232, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    // Scalloped cloud silhouette
    const lobes: [number, number, number][] = [
      [-10.5, 2.5, 7.6],
      [-5.5, -5.5, 8.6],
      [4.5, -6.2, 9.0],
      [11.8, 1.5, 7.8],
      [4.8, 6.2, 7.6],
      [-4.2, 6.0, 7.4],
    ];
    ctx.fillStyle = 'rgba(72, 56, 42, 0.35)';
    for (const [lx, ly, lr] of lobes) {
      ctx.beginPath();
      ctx.arc(lx, ly, lr + 1.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 250, 238, 0.96)';
    for (const [lx, ly, lr] of lobes) {
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(0.5, 0.4, 12.5, 8.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Three gentle animated contemplation dots inside the cloud
    for (let d = 0; d < 3; d++) {
      const pulse = 0.65 + 0.35 * Math.sin(timeSec * 3.8 - d * 0.9);
      ctx.beginPath();
      ctx.arc(-6.4 + d * 6.4, 0.6 - pulse * 0.6, 1.7 + pulse * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = '#5C4634';
      ctx.fill();
    }

    ctx.restore();
  }
  ctx.restore();
}

function drawFlintSpearProjected(
  ctx: CanvasRenderingContext2D,
  handPt: ProjectedPt,
  stridePhase: number,
  gait: GaitStyle,
  stopBlend: number,
  runBlend: number,
  yawSin: number,
  huntStalkBlend = 0
) {
  ctx.save();
  ctx.translate(handPt.sx, handPt.sy);
  const dirSign = yawSin >= 0 ? 1 : -1;
  ctx.scale(dirSign * handPt.persp, handPt.persp);
  const walkTilt = gait === GaitStyle.CAUTIOUS ? 0.52 : 0.24;
  const runTilt = 0.68;
  const standTilt = 0.06;
  const baseTilt = lerp(
    lerp(walkTilt, runTilt, runBlend),
    standTilt,
    stopBlend
  );
  const stalkedTilt = lerp(baseTilt, 1.08, huntStalkBlend);
  const bobTilt =
    Math.sin(stridePhase) * lerp(0.04, 0.025, huntStalkBlend) * (1 - stopBlend);
  ctx.rotate((stalkedTilt + bobTilt) * Math.max(0.35, Math.abs(yawSin)));

  ctx.beginPath();
  ctx.roundRect(-2.4, -78, 4.8, 154, 2);
  const woodGrad = ctx.createLinearGradient(-2.6, 0, 2.6, 0);
  woodGrad.addColorStop(0, '#5A341A');
  woodGrad.addColorStop(0.5, '#8E5830');
  woodGrad.addColorStop(1, '#482712');
  ctx.fillStyle = woodGrad;
  ctx.fill();
  ctx.lineWidth = 0.95;
  ctx.strokeStyle = 'rgba(42, 24, 12, 0.55)';
  ctx.stroke();

  ctx.fillStyle = '#B87C3C';
  ctx.fillRect(-3.1, -81, 6.2, 8.5);
  ctx.strokeRect(-3.1, -81, 6.2, 8.5);

  ctx.beginPath();
  ctx.moveTo(0, -112);
  ctx.lineTo(8.5, -83);
  ctx.lineTo(2.8, -80);
  ctx.lineTo(-2.8, -80);
  ctx.lineTo(-8.5, -83);
  ctx.closePath();
  const flintGrad = ctx.createLinearGradient(-8.5, -112, 8.5, -80);
  flintGrad.addColorStop(0, '#E2DDD5');
  flintGrad.addColorStop(0.5, '#A8A298');
  flintGrad.addColorStop(1, '#68625A');
  ctx.fillStyle = flintGrad;
  ctx.fill();
  ctx.lineWidth = 0.95;
  ctx.strokeStyle = 'rgba(45, 42, 38, 0.62)';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -110);
  ctx.lineTo(0, -82);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.0;
  ctx.stroke();

  ctx.restore();
}

function drawFlintSpearBackSlungProjected(
  ctx: CanvasRenderingContext2D,
  thoraxPt: ProjectedPt,
  torsoAngle2D: number,
  yawSin: number
) {
  ctx.save();
  ctx.translate(thoraxPt.sx, thoraxPt.sy);
  const dirSign = yawSin >= 0 ? 1 : -1;
  ctx.scale(dirSign * thoraxPt.persp, thoraxPt.persp);
  ctx.rotate(torsoAngle2D * dirSign - 0.56);

  ctx.beginPath();
  ctx.roundRect(-2.2, -74, 4.4, 146, 2);
  const woodGrad = ctx.createLinearGradient(-2.4, 0, 2.4, 0);
  woodGrad.addColorStop(0, '#5A341A');
  woodGrad.addColorStop(0.5, '#8E5830');
  woodGrad.addColorStop(1, '#482712');
  ctx.fillStyle = woodGrad;
  ctx.fill();
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = 'rgba(42, 24, 12, 0.55)';
  ctx.stroke();

  ctx.fillStyle = '#B87C3C';
  ctx.fillRect(-2.9, -77, 5.8, 8);
  ctx.strokeRect(-2.9, -77, 5.8, 8);

  ctx.beginPath();
  ctx.moveTo(0, -106);
  ctx.lineTo(8.0, -79);
  ctx.lineTo(2.6, -76);
  ctx.lineTo(-2.6, -76);
  ctx.lineTo(-8.0, -79);
  ctx.closePath();
  const flintGrad = ctx.createLinearGradient(-8, -106, 8, -76);
  flintGrad.addColorStop(0, '#E2DDD5');
  flintGrad.addColorStop(0.5, '#A8A298');
  flintGrad.addColorStop(1, '#68625A');
  ctx.fillStyle = flintGrad;
  ctx.fill();
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = 'rgba(45, 42, 38, 0.62)';
  ctx.stroke();

  ctx.restore();
}

function drawFirebrandTorchProjected(
  ctx: CanvasRenderingContext2D,
  handPt: ProjectedPt,
  timeSec: number,
  yawSin: number
) {
  ctx.save();
  ctx.translate(handPt.sx, handPt.sy);
  const dirSign = yawSin >= 0 ? 1 : -1;
  ctx.scale(dirSign * handPt.persp, handPt.persp);
  ctx.rotate(0.32);

  // Shaded wooden shaft
  const shaftGrad = ctx.createLinearGradient(-2.5, 0, 2.5, 0);
  shaftGrad.addColorStop(0, '#784826');
  shaftGrad.addColorStop(0.5, '#5B351A');
  shaftGrad.addColorStop(1, '#3D2210');
  ctx.fillStyle = shaftGrad;
  ctx.strokeStyle = 'rgba(38, 22, 12, 0.55)';
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.roundRect(-2.4, -36, 4.8, 52, 2);
  ctx.fill();
  ctx.stroke();

  // Resin-soaked torch head wrap
  ctx.fillStyle = '#332014';
  ctx.beginPath();
  ctx.roundRect(-4.2, -42, 8.4, 10, 2);
  ctx.fill();
  ctx.stroke();

  // Warm ambient glow
  const flicker = 0.88 + Math.sin(timeSec * 14) * 0.14;
  const glow = ctx.createRadialGradient(0, -52, 2, 0, -52, 46 * flicker);
  glow.addColorStop(0, 'rgba(255, 225, 120, 0.65)');
  glow.addColorStop(0.45, 'rgba(249, 115, 22, 0.28)');
  glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -52, 46 * flicker, 0, Math.PI * 2);
  ctx.fill();

  // Outer flame
  const sway = Math.sin(timeSec * 11) * 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -64 * flicker);
  ctx.quadraticCurveTo(9 + sway, -51, 5, -41);
  ctx.quadraticCurveTo(0, -39, -5, -41);
  ctx.quadraticCurveTo(-9 + sway, -51, 0, -64 * flicker);
  ctx.fillStyle = '#F97316';
  ctx.fill();

  // Inner bright flame
  ctx.beginPath();
  ctx.moveTo(0, -57 * flicker);
  ctx.quadraticCurveTo(4.5 + sway * 0.5, -49, 2.5, -42);
  ctx.quadraticCurveTo(-2.5, -42, -4.5 + sway * 0.5, -49);
  ctx.closePath();
  ctx.fillStyle = '#FEF08A';
  ctx.fill();

  ctx.restore();
}

function drawShepherdStaffProjected(
  ctx: CanvasRenderingContext2D,
  handPt: ProjectedPt,
  stridePhase: number,
  stopBlend: number,
  yawSin: number,
  profile?: CharacterAppearanceProfile,
  showWrappedHand = true
) {
  ctx.save();
  ctx.translate(handPt.sx, handPt.sy);
  const dirSign = yawSin >= 0 ? 1 : -1;
  ctx.scale(dirSign * handPt.persp, handPt.persp);
  const walkTilt =
    lerp(0.11, 0.035, stopBlend) +
    Math.sin(stridePhase) * 0.055 * (1 - stopBlend);
  ctx.rotate(walkTilt * Math.max(0.35, Math.abs(yawSin)));

  // 16% smaller shepherd staff (0.84 scale across shaft height, crook radius, and thickness)
  const staffScale = 0.84;
  const shaftHalfLen = 68 * staffScale;
  const crookR = 8 * staffScale;
  const gripCenterX = 0.8;

  ctx.save();
  ctx.translate(gripCenterX, 0);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, shaftHalfLen);
  ctx.lineTo(0, -shaftHalfLen);
  ctx.arc(-crookR, -shaftHalfLen, crookR, 0, Math.PI * 1.06, true);

  ctx.strokeStyle = 'rgba(42, 24, 12, 0.55)';
  ctx.lineWidth = 4.6 * staffScale;
  ctx.stroke();

  ctx.strokeStyle = '#734520';
  ctx.lineWidth = 3.2 * staffScale;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(182, 130, 82, 0.45)';
  ctx.lineWidth = 1.0 * staffScale;
  ctx.stroke();

  // Subtle carved olive-wood knot markings along shaft
  ctx.fillStyle = '#4B2B13';
  for (const ky of [-34, -14, 19, 39]) {
    ctx.beginPath();
    ctx.ellipse(0.3 * staffScale, ky * staffScale, 0.65 * staffScale, 1.4 * staffScale, 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Natural wrapped fingers & opposable thumb closing in front of the wooden shaft
  if (showWrappedHand) {
    const skinBase = profile?.skinColor ?? '#E8B586';
    const hLight = lerpHexColor(skinBase, '#FFF2E3', 0.28);
    const hShadow = lerpHexColor(skinBase, '#6C381F', 0.34);
    const hOutline = rgbaFromHex(lerpHexColor(skinBase, '#2E170B', 0.74), 0.78);

    const fingerGrad = ctx.createLinearGradient(-2.8, -3.5, 3.0, 3.5);
    fingerGrad.addColorStop(0, hLight);
    fingerGrad.addColorStop(0.55, skinBase);
    fingerGrad.addColorStop(1, hShadow);

    // Thumb crossing diagonally over upper side of shaft to lock the grip
    ctx.beginPath();
    ctx.moveTo(-2.1, -2.5);
    ctx.quadraticCurveTo(-0.3, -4.6, 2.2, -3.5);
    ctx.quadraticCurveTo(2.9, -2.5, 1.8, -1.7);
    ctx.quadraticCurveTo(-0.2, -1.9, -2.1, -2.5);
    ctx.closePath();
    ctx.fillStyle = fingerGrad;
    ctx.fill();
    ctx.lineWidth = 0.78;
    ctx.strokeStyle = hOutline;
    ctx.stroke();

    // Four anatomical fingers curling cleanly around the front of the shaft (index -> pinky)
    const fingerSlots: [number, number, number][] = [
      [-1.9, 1.45, 3.0],
      [-0.45, 1.5, 3.15],
      [1.05, 1.42, 2.95],
      [2.45, 1.26, 2.55],
    ];
    for (const [fy, fh, fxReach] of fingerSlots) {
      ctx.beginPath();
      ctx.moveTo(-1.4, fy - fh * 0.52);
      ctx.quadraticCurveTo(0.8, fy - fh * 0.62, fxReach, fy - fh * 0.28);
      ctx.quadraticCurveTo(fxReach + 0.85, fy, fxReach - 0.15, fy + fh * 0.52);
      ctx.quadraticCurveTo(0.6, fy + fh * 0.62, -1.4, fy + fh * 0.45);
      ctx.closePath();
      ctx.fillStyle = fingerGrad;
      ctx.fill();
      ctx.lineWidth = 0.72;
      ctx.strokeStyle = hOutline;
      ctx.stroke();

      // Subtle knuckle highlight on finger crest
      ctx.fillStyle = rgbaFromHex(hLight, 0.52);
      ctx.beginPath();
      ctx.ellipse(0.45, fy - fh * 0.15, 0.95, fh * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawScrollPropProjected(
  ctx: CanvasRenderingContext2D,
  handPt: ProjectedPt,
  yawSin: number
) {
  ctx.save();
  ctx.translate(handPt.sx, handPt.sy);
  const dirSign = yawSin >= 0 ? 1 : -1;
  ctx.scale(dirSign * handPt.persp, handPt.persp);
  ctx.rotate(0.28);

  const parchGrad = ctx.createLinearGradient(-12, -5, -12, 5);
  parchGrad.addColorStop(0, '#FBF1DA');
  parchGrad.addColorStop(0.55, '#EFE0BE');
  parchGrad.addColorStop(1, '#D6C299');
  ctx.fillStyle = parchGrad;
  ctx.strokeStyle = 'rgba(72, 52, 32, 0.55)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.roundRect(-12, -5, 24, 10, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#6B4226';
  for (const hx of [-13, 11]) {
    ctx.beginPath();
    ctx.roundRect(hx, -7, 2.8, 14, 1);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#A82424';
  ctx.fillRect(-1.5, -5.2, 3, 10.4);
  ctx.restore();
}

function drawBreadLoafPropProjected(
  ctx: CanvasRenderingContext2D,
  handPt: ProjectedPt
) {
  ctx.save();
  ctx.translate(handPt.sx, handPt.sy - 2 * handPt.persp);
  ctx.scale(handPt.persp, handPt.persp);
  const breadGrad = ctx.createRadialGradient(-2, -2, 1, 0, 0, 11);
  breadGrad.addColorStop(0, '#DFA45B');
  breadGrad.addColorStop(0.65, '#C4813E');
  breadGrad.addColorStop(1, '#8D5524');
  ctx.fillStyle = breadGrad;
  ctx.strokeStyle = 'rgba(72, 42, 18, 0.55)';
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.ellipse(0, 0, 10.2, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(98, 56, 20, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-5, -2);
  ctx.lineTo(-2, 2);
  ctx.moveTo(2, -2);
  ctx.lineTo(5, 2);
  ctx.stroke();
  ctx.restore();
}

function drawClayJarPropProjected(
  ctx: CanvasRenderingContext2D,
  handPt: ProjectedPt
) {
  ctx.save();
  ctx.translate(handPt.sx, handPt.sy + 8 * handPt.persp);
  ctx.scale(handPt.persp, handPt.persp);
  const jarGrad = ctx.createLinearGradient(-9, -4, 9, 8);
  jarGrad.addColorStop(0, '#CF7C52');
  jarGrad.addColorStop(0.55, '#B05D37');
  jarGrad.addColorStop(1, '#7D3E22');
  ctx.fillStyle = jarGrad;
  ctx.strokeStyle = 'rgba(66, 32, 18, 0.58)';
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(-4.5, -13);
  ctx.lineTo(4.5, -13);
  ctx.lineTo(3.5, -8);
  ctx.bezierCurveTo(10, -3, 10, 11, 4.5, 14);
  ctx.lineTo(-4.5, 14);
  ctx.bezierCurveTo(-10, 11, -10, -3, -3.5, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawOilLampPropProjected(
  ctx: CanvasRenderingContext2D,
  handPt: ProjectedPt,
  timeSec: number
) {
  ctx.save();
  ctx.translate(handPt.sx + 4 * handPt.persp, handPt.sy - 2 * handPt.persp);
  ctx.scale(handPt.persp, handPt.persp);
  const flicker = 0.88 + Math.sin(timeSec * 12) * 0.14;
  const glow = ctx.createRadialGradient(7, -8, 1, 7, -8, 28 * flicker);
  glow.addColorStop(0, 'rgba(255, 230, 145, 0.7)');
  glow.addColorStop(0.55, 'rgba(245, 158, 11, 0.25)');
  glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(7, -8, 28 * flicker, 0, Math.PI * 2);
  ctx.fill();

  const lampGrad = ctx.createLinearGradient(-8, -4, 8, 4);
  lampGrad.addColorStop(0, '#C7784C');
  lampGrad.addColorStop(1, '#824222');
  ctx.fillStyle = lampGrad;
  ctx.strokeStyle = 'rgba(62, 30, 14, 0.55)';
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(7, -1);
  ctx.quadraticCurveTo(10, -10 * flicker, 7, -12 * flicker);
  ctx.quadraticCurveTo(4, -10 * flicker, 7, -1);
  ctx.fillStyle = '#FCD34D';
  ctx.fill();
  ctx.restore();
}

function drawOliveBranchPropProjected(
  ctx: CanvasRenderingContext2D,
  handPt: ProjectedPt,
  yawSin: number
) {
  ctx.save();
  ctx.translate(handPt.sx, handPt.sy);
  ctx.scale((yawSin >= 0 ? 1 : -1) * handPt.persp, handPt.persp);
  ctx.rotate(-0.45);
  ctx.strokeStyle = '#5B3F24';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.quadraticCurveTo(6, -10, 14, -22);
  ctx.stroke();
  ctx.fillStyle = '#6B8E55';
  ctx.strokeStyle = 'rgba(42, 62, 32, 0.52)';
  ctx.lineWidth = 0.85;
  for (const [lx, ly, rot] of [
    [4, -6, -0.5],
    [8, -11, 0.6],
    [10, -16, -0.4],
    [14, -21, 0.2],
  ] as [number, number, number][]) {
    ctx.beginPath();
    ctx.ellipse(lx, ly, 4.2, 1.8, rot, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawFishingNetPropProjected(
  ctx: CanvasRenderingContext2D,
  handPt: ProjectedPt,
  stridePhase: number,
  stopBlend: number,
  yawSin: number
) {
  ctx.save();
  ctx.translate(handPt.sx, handPt.sy + 3 * handPt.persp);
  const dirSign = yawSin >= 0 ? 1 : -1;
  ctx.scale(dirSign * handPt.persp, handPt.persp);
  const sway = Math.sin(stridePhase - 0.3) * 0.12 * (1 - stopBlend);
  ctx.rotate(0.14 + sway);

  // Wooden gathering hoop / rope handle gripped in hand
  ctx.strokeStyle = 'rgba(48, 30, 16, 0.55)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, -1, 4.6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#8B5A2B';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Draped woven flaxen cast net cone
  ctx.beginPath();
  ctx.moveTo(-4, 2);
  ctx.quadraticCurveTo(-13, 14, -14, 28);
  ctx.quadraticCurveTo(0, 32, 15, 27);
  ctx.quadraticCurveTo(13, 13, 4, 2);
  ctx.closePath();
  ctx.fillStyle = 'rgba(214, 193, 150, 0.72)';
  ctx.fill();
  ctx.lineWidth = 1.0;
  ctx.strokeStyle = 'rgba(84, 62, 38, 0.58)';
  ctx.stroke();

  // Cross-hatched fishing net mesh lines
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(72, 52, 30, 0.58)';
  ctx.lineWidth = 0.95;
  for (let i = -16; i <= 16; i += 5) {
    ctx.beginPath();
    ctx.moveTo(i, 1);
    ctx.lineTo(i + 12, 32);
    ctx.moveTo(i + 12, 1);
    ctx.lineTo(i - 2, 32);
    ctx.stroke();
  }
  ctx.restore();

  // Weighted stone/lead sinker beads & cork floats along bottom net hem
  ctx.fillStyle = '#5E4B3C';
  ctx.strokeStyle = 'rgba(42, 30, 20, 0.55)';
  ctx.lineWidth = 0.85;
  for (const bx of [-11, -5, 1, 7, 13]) {
    ctx.beginPath();
    ctx.arc(bx, 28 + Math.abs(bx) * 0.08, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function renderBiblicalCharacter(
  ctx: CanvasRenderingContext2D,
  scene: SceneConfig,
  timeSec: number,
  behavior: BehaviorFrameState,
  groundX: number,
  groundY: number,
  baseScale: number,
  obstacleLift = 0,
  lightInfo?: SceneLightingContext,
  overrideCharacterId?: BiblicalCharacterId
) {
  const charId: BiblicalCharacterId =
    overrideCharacterId ??
    scene.protagonistId ??
    scene.video3Meta?.protagonistId ??
    'jesus';
  const charProfile = getBiblicalCharacterProfile(charId);
  const sleep = clamp(behavior.sleepBlend ?? 0, 0, 1);
  const gGround = clamp(behavior.waterContainerGroundBlend ?? 0, 0, 1);
  const carriedWaterWeight =
    behavior.waterContainerCarried && gGround < 0.5
      ? clamp((behavior.waterContainerFill ?? 0) - 0.35, 0, 0.65) * (1 - gGround)
      : 0;

  const kin = getGaitKinematics(scene.gait, scene.walkSpeed);
  const stridePhase = behavior.stridePhase;
  const isJesusModel = charProfile.id === 'jesus';
  const charSizeNorm = 0.92 * 1.08;
  const scale = baseScale * scene.characterScale * charProfile.heightScale * charSizeNorm;
  const baseDir = scene.direction === WalkDirection.LEFT ? -1 : 1;
  const facingNorm = clamp(behavior.facingDir ?? 1, -1, 1);
  const activeDir = facingNorm < 0 ? -baseDir : baseDir;

  // Natural non-repetitive gait variation by scene seed, mood & carried water weight
  const gaitMicroVar = 1 + Math.sin(timeSec * 0.55 + scene.worldSeed * 0.7) * 0.04;
  const happyBounce =
    behavior.activeExpression === FacialExpression.RELIEVED ||
    behavior.activeExpression === FacialExpression.HAPPY ||
    behavior.activeExpression === FacialExpression.SATISFIED
      ? 1.12
      : 1.0;

  const profileYaw = baseDir * facingNorm * (Math.PI * 0.345);
  const bodyYaw = lerp(profileYaw, 0, behavior.faceViewerBlend);
  const yawSin = Math.sin(bodyYaw);
  const yawCos = Math.cos(bodyYaw);

  // Organic deterministic smooth blinking (slightly slower/longer when fatigued)
  const blinkSlotLen = behavior.fatigueBlend > 0.5 ? 2.9 : 3.7;
  const blinkSlot = Math.floor(timeSec / blinkSlotLen);
  const blinkSlotFrac = (timeSec % blinkSlotLen) / blinkSlotLen;
  const blinkCenter = 0.72 + (Math.sin(blinkSlot * 47.3) * 0.5 + 0.5) * 0.2;
  const blinkHalfWin = behavior.fatigueBlend > 0.5 ? 0.048 : 0.032;
  const blinkRaw = scene.naturalBlinking
    ? clamp(1 - Math.abs(blinkSlotFrac - blinkCenter) / blinkHalfWin, 0, 1)
    : 0;
  const blinkClose = blinkRaw * blinkRaw * (3 - 2 * blinkRaw);

  const thighLen = 43;
  const shinLen = 41;
  const torsoLen = 58;
  const upperArmLen = 30;
  const foreArmLen = 28;
  const legLenSum = thighLen + shinLen;
  const legScaleNorm = legLenSum / 82;
  const motionFactor = 1 - behavior.stopBlend;

  const uRight = (((stridePhase / (Math.PI * 2)) % 1) + 1) % 1;
  const uLeft = (uRight + 0.5) % 1;

  const stanceRatio = lerp(0.58, 0.42, behavior.runBlend);
  // Keep strideHalf strictly synchronized with behaviorController ground integration (no foot skating)
  const strideHalf =
    kin.strideLength *
    (1 - behavior.fatigueBlend * 0.22) *
    lerp(1.0, 1.28, behavior.runBlend);
  const liftHeight = lerp(11.5, 29, behavior.runBlend) * happyBounce;

  // Slow natural standing weight-shift asymmetry between legs when upright & paused
  const idleStanceShift =
    Math.sin(timeSec * 0.52) * behavior.stopBlend * (1 - sleep);

  // 1. Sample 3D foot positions grounded firmly on floor
  const rFoot = sampleHumanFoot3D(
    uRight,
    1,
    strideHalf,
    stanceRatio,
    liftHeight,
    behavior.stopBlend,
    behavior.restBlend,
    behavior.sitRockBlend,
    behavior.sitLogBlend,
    behavior.restTreeBlend,
    behavior.sitGroundBlend,
    behavior.sitCampfireBlend,
    behavior.crouchBlend,
    behavior.kneelBlend,
    behavior.shelterBlend,
    behavior.runBlend,
    obstacleLift,
    idleStanceShift
  );
  const lFoot = sampleHumanFoot3D(
    uLeft,
    -1,
    strideHalf,
    stanceRatio,
    liftHeight,
    behavior.stopBlend,
    behavior.restBlend,
    behavior.sitRockBlend,
    behavior.sitLogBlend,
    behavior.restTreeBlend,
    behavior.sitGroundBlend,
    behavior.sitCampfireBlend,
    behavior.crouchBlend,
    behavior.kneelBlend,
    behavior.shelterBlend,
    behavior.runBlend,
    obstacleLift,
    idleStanceShift
  );

  // Relaxed knees/boots resting cleanly on the cave hide bedding when sleeping
  if (sleep > 0.01) {
    rFoot.pos.x = lerp(rFoot.pos.x, 54, sleep);
    rFoot.pos.y = lerp(rFoot.pos.y, 12, sleep);
    rFoot.pos.z = lerp(rFoot.pos.z, 8.5, sleep);
    rFoot.footPitch = lerp(rFoot.footPitch, -0.35, sleep);

    lFoot.pos.x = lerp(lFoot.pos.x, 45, sleep);
    lFoot.pos.y = lerp(lFoot.pos.y, 12.5, sleep);
    lFoot.pos.z = lerp(lFoot.pos.z, -8.5, sleep);
    lFoot.footPitch = lerp(lFoot.footPitch, -0.28, sleep);
  }

  const seatedBlend = clamp(
    Math.max(
      behavior.sitRockBlend,
      behavior.sitLogBlend,
      behavior.restTreeBlend,
      behavior.sitGroundBlend,
      behavior.sitCampfireBlend
    ),
    0,
    1
  );

  // 2. Pelvis 3D center of mass aligned strictly to visible surface height (no mid-air sitting/kneeling)
  // Inverted-pendulum weight transfer: full upright extension at midstance, slight natural dip at double support
  const doubleFreq =
    Math.cos(stridePhase * 2 - 0.24) * 0.86 -
    Math.cos(stridePhase * 4 - 0.22) * 0.14;
  const walkDipNorm = clamp((doubleFreq + 1) * 0.5, 0, 1);
  const runFlightBounce = -Math.cos(stridePhase * 2 - 0.2) * kin.hipBob * 1.95;
  const walkPelvisBob = lerp(
    -walkDipNorm * kin.hipBob * 0.95 * happyBounce,
    runFlightBounce,
    behavior.runBlend
  );

  const baseStandPelvisY = thighLen + shinLen + 4;
  const handsOnKneesAmount = Math.max(behavior.restBlend, behavior.handsOnKneesBlend);
  const footprintCrouch = behavior.crouchBlend * (1 - behavior.huntStalkBlend);
  const restCrouch = handsOnKneesAmount * 14 * legScaleNorm;
  const trackerCrouchDrop =
    behavior.crouchBlend * lerp(42, 22, behavior.huntStalkBlend) * legScaleNorm;
  const dipHipSink =
    clamp(behavior.waterDipPulse ?? 0, 0, 1) * 9.5 * behavior.kneelBlend * legScaleNorm;
  const kneelTargetY = 44;
  const kneelDrop =
    behavior.kneelBlend * Math.max(0, baseStandPelvisY - kneelTargetY) + dipHipSink;
  const bendPickupExtra =
    behavior.bendPickupBlend *
    4 *
    legScaleNorm *
    (1 - behavior.kneelBlend) *
    (1 - behavior.crouchBlend * 0.5);
  // Target seat surfaces: rock top ~25.5, log/tree/fire top ~21.5 regardless of character leg length
  const rockSeatDrop = Math.max(0, baseStandPelvisY - 25.5);
  const logSeatDrop = Math.max(0, baseStandPelvisY - 21.5);
  const explicitSeatWeight = behavior.sitRockBlend + behavior.sitLogBlend;
  const fallbackSeatWeight =
    behavior.restTreeBlend + behavior.sitGroundBlend + behavior.sitCampfireBlend;
  const avgSeatDrop =
    explicitSeatWeight > 0.05
      ? (behavior.sitRockBlend * rockSeatDrop + behavior.sitLogBlend * logSeatDrop) /
        explicitSeatWeight
      : fallbackSeatWeight > 0.01
        ? (behavior.restTreeBlend * logSeatDrop +
            behavior.sitGroundBlend * rockSeatDrop +
            behavior.sitCampfireBlend * logSeatDrop) /
          fallbackSeatWeight
        : 0;
  const totalSeatedDrop = avgSeatDrop * seatedBlend;
  const shelterDrop = behavior.shelterBlend * 14 * legScaleNorm;
  const runDrop = behavior.runBlend * 5.5 * legScaleNorm * (1 - seatedBlend);

  const breathCycle = Math.sin(behavior.breathPhase);
  const breathAmp = behavior.breathDepth;
  const breathActiveScale = lerp(0.42, 1.0, behavior.stopBlend);

  // When upright, extend pelvis to full straight-leg standing height
  const uprightPostureFactor =
    (1 - seatedBlend) *
    (1 - clamp(behavior.crouchBlend, 0, 1)) *
    (1 - clamp(behavior.kneelBlend, 0, 1)) *
    (1 - clamp(handsOnKneesAmount, 0, 1)) *
    (1 - clamp(behavior.bendPickupBlend, 0, 1)) *
    (1 - clamp(behavior.shelterBlend, 0, 1)) *
    (1 - clamp(behavior.runBlend, 0, 1));
  const standingStraightLift = 6.5 * uprightPostureFactor;

  const uprightPelvisY =
    thighLen +
    shinLen +
    4 +
    standingStraightLift -
    restCrouch -
    trackerCrouchDrop -
    kneelDrop -
    bendPickupExtra -
    totalSeatedDrop -
    shelterDrop -
    runDrop +
    lerp(walkPelvisBob, breathCycle * breathAmp * 0.14 * (1 - seatedBlend), behavior.stopBlend);

  const tossingShiftX =
    behavior.behaviorState === CharacterBehaviorState.TOSSING_SLEEP
      ? Math.sin(timeSec * 1.9) * 3.8 * sleep
      : 0;
  const sleepPelvisX = 12 * sleep + tossingShiftX;
  const rawPelvisY = lerp(uprightPelvisY, 14.0 + breathCycle * 0.45, sleep);

  // Smooth C1 ground-lock hip height cap: planted feet never yank upward or snap across toe-off
  let pelvisY = rawPelvisY;
  const groundClampGate =
    (1 - smoothstep(0.0, 0.24, sleep)) *
    (1 - smoothstep(0.0, 0.24, seatedBlend)) *
    (1 - smoothstep(0.0, 0.24, behavior.kneelBlend));
  if (groundClampGate > 0.001) {
    const maxSafeLegReach = (thighLen + shinLen) * 0.994;
    const clampHipForFoot = (footPos: Vec3) => {
      const footContactWeight = 1 - smoothstep(12.2, 17.5, footPos.y);
      if (footContactWeight <= 0.001) return;
      const dx = Math.abs(footPos.x - sleepPelvisX);
      const dz = Math.max(0, Math.abs(footPos.z) - 6.5);
      const horizSq = dx * dx + dz * dz;
      const maxDy = Math.sqrt(Math.max(400, maxSafeLegReach * maxSafeLegReach - horizSq));
      const cappedY = smoothMin(pelvisY, footPos.y + maxDy, 1.4);
      pelvisY = lerp(pelvisY, cappedY, groundClampGate * footContactWeight);
    };
    clampHipForFoot(rFoot.pos);
    clampHipForFoot(lFoot.pos);
  }

  const idleWeightSway =
    (Math.sin(timeSec * 0.52) * 1.45 +
      Math.sin(timeSec * 0.96 + 0.85) * 0.65 +
      Math.cos(timeSec * 0.31 + 1.4) * 0.4) *
    behavior.stopBlend *
    (1 - sleep) *
    (1 - behavior.crouchBlend) *
    (1 - behavior.kneelBlend) *
    (1 - seatedBlend * 0.7);
  const weightShiftZ =
    Math.sin(stridePhase) * (4.0 + behavior.runBlend * 1.8) * motionFactor +
    idleWeightSway;
  const pelvisYawOffset =
    -Math.cos(stridePhase - 0.14) * (0.15 + behavior.runBlend * 0.09) * motionFactor +
    Math.sin(timeSec * 0.44 + 0.3) * 0.03 * behavior.stopBlend * (1 - sleep);

  const rawDig = behavior.diggingStickHeld
    ? sampleNaturalDigStroke(behavior.diggingStrikePhase)
    : { plunge: 0, pryForward: 0 };
  const digStroke = behavior.diggingStickHeld
    ? {
        plunge: rawDig.plunge,
        pryWeight: rawDig.pryForward,
        lift: 1 - rawDig.plunge,
      }
    : { plunge: 0, pryWeight: 0, lift: 0 };
  const reachHighNorm =
    behavior.rightArmTarget && behavior.rightArmTarget.y > 105
      ? clamp((behavior.rightArmTarget.y - 105) / 55, 0, 1) * behavior.rightArmTargetBlend
      : 0;

  const rHip: Vec3 = {
    x: sleepPelvisX - Math.sin(pelvisYawOffset) * 6.5,
    y: pelvisY,
    z: weightShiftZ + Math.cos(pelvisYawOffset) * 6.5,
  };
  const lHip: Vec3 = {
    x: sleepPelvisX + Math.sin(pelvisYawOffset) * 6.5,
    y: pelvisY,
    z: weightShiftZ - Math.cos(pelvisYawOffset) * 6.5,
  };

  // 3. Analytical 3D Two-Bone IK for both legs (upward knee pole when lying on bedding)
  const legPole: Vec3 = { x: lerp(1, 0.35, sleep), y: sleep * 0.94, z: 0 };
  const rLegIK = solveLegIK3D(rHip, rFoot.pos, thighLen, shinLen, legPole);
  const lLegIK = solveLegIK3D(lHip, lFoot.pos, thighLen, shinLen, legPole);

  // Organic cramp wave pulsing + cold breeze shiver when damp
  const pregnantAmt = clamp(behavior.pregnancyBelly ?? 0, 0, 1);
  const crampAmt = clamp(behavior.crampBendBlend ?? 0, 0, 1);
  const painAmt = clamp(behavior.painSqueezeBlend ?? 0, 0, 1);
  const coldShiverAmp =
    clamp((behavior.clothesWetLevel ?? 0) * (behavior.coldWindLevel ?? 0), 0, 1) * 0.65 +
    clamp(painAmt * 0.45 + crampAmt * 0.25, 0, 1);
  const crampSpasm =
    crampAmt > 0.05
      ? (Math.sin(timeSec * 3.1) * 0.55 + Math.sin(timeSec * 6.4) * 0.45) * crampAmt
      : 0;
  const subtleTremor =
    coldShiverAmp > 0.12
      ? Math.sin(timeSec * 22.5) * 0.35 * coldShiverAmp
      : 0;

  // 4. Spine, Thorax & Head 3D coordinates with real 3D skeletal reclining + visible breathing + natural pregnant lumbar poise
  const crampPitchExtra = crampAmt * 0.62 + crampSpasm * 0.045;
  const pregnantBackLean = pregnantAmt * 0.055 * (1 - clamp(behavior.bendPickupBlend, 0, 1));
  const movingPitch =
    kin.torsoLean +
    behavior.fatigueBlend * 0.16 +
    carriedWaterWeight * 0.08 +
    behavior.runBlend * 0.22 +
    behavior.huntStalkBlend * 0.28 +
    crampPitchExtra * 0.55 -
    pregnantBackLean;
  const dipReachPulse = clamp(behavior.waterDipPulse ?? 0, 0, 1);
  const stoppedPitch =
    0.015 +
    handsOnKneesAmount * 0.44 +
    behavior.crouchBlend * 0.36 +
    behavior.kneelBlend * 0.28 +
    behavior.bendPickupBlend * 0.98 +
    dipReachPulse * 0.24 +
    behavior.standUpBlend * 0.22 +
    digStroke.plunge * 0.085 +
    digStroke.pryWeight * 0.05 -
    reachHighNorm * 0.065 +
    behavior.sitRockBlend * 0.07 +
    behavior.sitLogBlend * 0.08 +
    behavior.restTreeBlend * 0.05 +
    behavior.sitGroundBlend * 0.06 -
    behavior.sitCampfireBlend * 0.03 +
    behavior.shelterBlend * 0.1 -
    behavior.lookHorizonBlend * 0.04 +
    crampPitchExtra -
    pregnantBackLean * (1 - behavior.kneelBlend * 0.8);
  const walkThoraxPitch = Math.sin(stridePhase * 2 + 0.4) * 0.022 * motionFactor;
  const idleMicroSway = Math.sin(timeSec * 0.65 + 0.4) * 0.014 * behavior.stopBlend * (1 - sleep);
  const uprightTorsoPitch = lerp(movingPitch, stoppedPitch, behavior.stopBlend) + walkThoraxPitch + idleMicroSway;
  const tossingSleepPitch =
    behavior.behaviorState === CharacterBehaviorState.TOSSING_SLEEP
      ? Math.sin(timeSec * 1.9) * 0.16
      : 0;
  const torsoPitch = lerp(uprightTorsoPitch, -1.32 + tossingSleepPitch, sleep);

  const chestRise = breathCycle * breathAmp * 1.15 * breathActiveScale;
  const chestExpand = breathCycle * breathAmp * 0.55 * breathActiveScale;
  const shoulderLift = breathCycle * breathAmp * 1.45 * breathActiveScale + painAmt * 1.6;

  const pelvisCenter: Vec3 = { x: sleepPelvisX, y: pelvisY, z: weightShiftZ };
  const thoraxCenter: Vec3 = {
    x: sleepPelvisX + Math.sin(torsoPitch) * torsoLen + chestExpand * (1 - sleep) + subtleTremor,
    y: pelvisY + Math.cos(torsoPitch) * torsoLen + chestRise * lerp(1, 1.35, sleep) - painAmt * 1.1,
    z: weightShiftZ * 0.6,
  };

  const shoulderYawOffset = -pelvisYawOffset * 1.15;
  const frontIsRight = activeDir < 0;
  const frontShoulderLift =
    reachHighNorm * 6.2 - digStroke.plunge * 2.4 + digStroke.pryWeight * 1.2 - dipReachPulse * 3.0;
  const frontShoulderProtract = dipReachPulse * 3.5;
  const backShoulderLift = -digStroke.plunge * 1.6 + digStroke.lift * 1.4;
  const walkShoulderRoll = Math.cos(stridePhase - 0.14) * 1.45 * motionFactor * (1 - sleep);
  const idleShoulderTilt = idleWeightSway * 0.38 * (1 - sleep);
  const rShoulderReach = frontIsRight ? frontShoulderLift : backShoulderLift;
  const lShoulderReach = frontIsRight ? backShoulderLift : frontShoulderLift;

  const shoulderSpan = 10.6 * charProfile.buildScale;
  const rShoulder: Vec3 = {
    x: thoraxCenter.x - Math.sin(shoulderYawOffset) * shoulderSpan + reachHighNorm * (frontIsRight ? 2.2 : 0) + (frontIsRight ? frontShoulderProtract : 0) + crampAmt * 1.6,
    y:
      thoraxCenter.y -
      4.5 * (1 - sleep * 0.65) +
      shoulderLift * 0.55 +
      rShoulderReach +
      walkShoulderRoll -
      idleShoulderTilt,
    z: thoraxCenter.z + Math.cos(shoulderYawOffset) * shoulderSpan,
  };
  const lShoulder: Vec3 = {
    x: thoraxCenter.x + Math.sin(shoulderYawOffset) * shoulderSpan + reachHighNorm * (!frontIsRight ? 2.2 : 0) + (!frontIsRight ? frontShoulderProtract : 0) + crampAmt * 1.6,
    y:
      thoraxCenter.y -
      4.5 * (1 - sleep * 0.65) +
      shoulderLift * 0.55 +
      lShoulderReach -
      walkShoulderRoll +
      idleShoulderTilt,
    z: thoraxCenter.z - Math.cos(shoulderYawOffset) * shoulderSpan,
  };

  const neckPitch = lerp(torsoPitch * 0.55 + painAmt * 0.08, -1.16, sleep);
  const neckLen = lerp(24.5, 20.5, sleep);
  const headBobLag = Math.sin(stridePhase * 2 - 0.55) * 1.15 * motionFactor * (1 - sleep);
  const idleHeadDriftX =
    Math.sin(timeSec * 0.42 + 1.1) * 0.75 * behavior.stopBlend * (1 - sleep);
  const headPos: Vec3 = {
    x:
      thoraxCenter.x +
      Math.sin(neckPitch) * neckLen * lerp(0.35, 1.0, sleep) +
      behavior.lookDownBlend * 4.5 * (1 - sleep) +
      dipReachPulse * 1.6 +
      idleHeadDriftX +
      subtleTremor * 0.7,
    y:
      thoraxCenter.y +
      Math.cos(neckPitch) * neckLen -
      behavior.fatigueBlend * 1.8 * (1 - sleep) -
      handsOnKneesAmount * 1.8 -
      behavior.lookDownBlend * 1.4 * (1 - sleep) -
      dipReachPulse * 1.0 -
      painAmt * 1.35 * (1 - sleep) +
      shoulderLift * 0.45 +
      headBobLag,
    z: thoraxCenter.z,
  };

  // 5. 3D Arms with natural forearm pendulum follow-through
  const solveArm3D = (
    shoulder: Vec3,
    armPhase: number,
    sideSign: number,
    isFrontPropArm: boolean
  ): { shoulder: Vec3; elbow: Vec3; hand: Vec3 } => {
    const s = Math.sin(armPhase);
    const sFore = Math.sin(armPhase - 0.42);
    const armAmp = kin.armSwingAmp * gaitMicroVar * lerp(1.0, 1.48, behavior.runBlend);
    const idleUpperAngle =
      (0.045 +
        Math.sin(timeSec * 0.48 + sideSign * 0.9) * 0.028 +
        breathCycle * 0.016) *
      (1 - sleep);
    const idleElbowBend =
      (0.24 +
        Math.sin(timeSec * 0.72 + sideSign * 1.2) * 0.042 +
        breathCycle * 0.022) *
      (1 - sleep);
    const moveUpperAngle = lerp(
      idleUpperAngle,
      s * armAmp * (1 - behavior.fatigueBlend * 0.25),
      motionFactor
    );
    const forwardFlex = Math.max(0, sFore);
    const backExtend = Math.max(0, -s);
    const moveElbowBend = lerp(
      idleElbowBend,
      0.20 +
        forwardFlex * 0.34 -
        backExtend * 0.16 +
        (sFore - s) * 0.10 +
        behavior.runBlend * 0.86,
      motionFactor
    );
    const staffActive = scene.prop === PropType.SHEPHERD_STAFF;
    const frontTurnAmt = clamp((Math.abs(yawCos) - 0.28) / 0.52, 0, 1);
    const openArmBlend =
      isJesusModel && !(isFrontPropArm && staffActive)
        ? behavior.stopBlend *
          Math.max(clamp((behavior.faceViewerBlend - 0.2) / 0.5, 0, 1), frontTurnAmt * 0.92) *
          (1 - sleep)
        : 0;
    const elbowSwivelZ =
      sideSign *
      (lerp(6.8, 16.0, openArmBlend) +
        Math.sin(armPhase - 0.25) * 1.35 * motionFactor);

    let elbow: Vec3 = {
      x: shoulder.x + Math.sin(moveUpperAngle) * upperArmLen * lerp(1, 0.35, openArmBlend),
      y: shoulder.y - Math.cos(moveUpperAngle) * upperArmLen,
      z: shoulder.z + elbowSwivelZ,
    };
    const foreExtendOffset = lerp(0.12, 0.03, motionFactor * backExtend);
    const foreAngle = moveUpperAngle + moveElbowBend + foreExtendOffset;
    let hand: Vec3 = {
      x: elbow.x + Math.sin(foreAngle) * foreArmLen * lerp(1, 0.45, openArmBlend),
      y: elbow.y - Math.cos(foreAngle) * foreArmLen,
      z: elbow.z + sideSign * lerp(2.6, 11.5, openArmBlend) * (1 - Math.max(0, s) * 0.28 * motionFactor),
    };

    const spearActive = scene.prop === PropType.SPEAR || behavior.spearEquipped;
    // Natural walking-staff grip pose: bent elbow beside ribs, forearm reaching comfortably forward to plant & steady staff
    if (
      isFrontPropArm &&
      staffActive &&
      !behavior.diggingStickHeld &&
      behavior.rightArmTargetBlend < 0.25 &&
      behavior.chinHandBlend < 0.4 &&
      handsOnKneesAmount < 0.35 &&
      behavior.wipeSweatBlend < 0.3 &&
      footprintCrouch < 0.35 &&
      seatedBlend < 0.35 &&
      sleep < 0.35 &&
      behavior.kneelBlend < 0.35
    ) {
      const staffSwing = Math.sin(stridePhase) * 3.4 * motionFactor;
      const staffLift = Math.max(0, Math.sin(stridePhase + 0.35)) * 1.6 * motionFactor;
      const gripTarget: Vec3 = {
        x: shoulder.x + lerp(19.5, 16.5, behavior.stopBlend) + staffSwing,
        y: shoulder.y - lerp(38.5, 36.0, behavior.stopBlend) + staffLift,
        z: shoulder.z + sideSign * 2.2,
      };
      const staffArmIK = solveArmIK3D(shoulder, gripTarget, upperArmLen, foreArmLen, sideSign);
      elbow = staffArmIK.elbow;
      hand = staffArmIK.hand;
    }

    // Carrying flint spear in front hand (other than basket hand) while walking, stalking, or running
    if (
      isFrontPropArm &&
      spearActive &&
      !behavior.spearPickupReaching &&
      !behavior.diggingStickHeld &&
      behavior.rightArmTargetBlend < 0.25 &&
      behavior.chinHandBlend < 0.4 &&
      handsOnKneesAmount < 0.35 &&
      behavior.wipeSweatBlend < 0.3 &&
      behavior.lookHorizonBlend < 0.35 &&
      behavior.observeWildlifeBlend < 0.35 &&
      footprintCrouch < 0.35 &&
      seatedBlend < 0.35
    ) {
      const bx = Math.sin(stridePhase) * (2.2 + behavior.runBlend * 3.4) * motionFactor;
      const by = Math.cos(stridePhase * 2) * (1.5 + behavior.runBlend * 2.2) * motionFactor;
      elbow = {
        x: shoulder.x + lerp(11, 16, Math.max(behavior.runBlend, behavior.huntStalkBlend)) + bx * 0.5,
        y: shoulder.y - lerp(22, 17, Math.max(behavior.runBlend, behavior.huntStalkBlend)) + by * 0.5,
        z: shoulder.z + sideSign * 3,
      };
      hand = {
        x: elbow.x + lerp(14, 18, behavior.huntStalkBlend) + bx,
        y: elbow.y + lerp(6, 2, behavior.huntStalkBlend) + by,
        z: elbow.z + sideSign * 1,
      };
    }

    // Hands resting on knees when fatigued or catching breath after running
    if (handsOnKneesAmount > 0.01) {
      const kneeTarget = sideSign > 0 ? rLegIK.knee : lLegIK.knee;
      const restElbow: Vec3 = {
        x: lerp(shoulder.x, kneeTarget.x, 0.55) + 4,
        y: lerp(shoulder.y, kneeTarget.y, 0.42),
        z: shoulder.z + sideSign * 6,
      };
      elbow = {
        x: lerp(elbow.x, restElbow.x, handsOnKneesAmount),
        y: lerp(elbow.y, restElbow.y, handsOnKneesAmount),
        z: lerp(elbow.z, restElbow.z, handsOnKneesAmount),
      };
      hand = {
        x: lerp(hand.x, kneeTarget.x + 1, handsOnKneesAmount),
        y: lerp(hand.y, kneeTarget.y + 2, handsOnKneesAmount),
        z: lerp(hand.z, kneeTarget.z, handsOnKneesAmount),
      };
    }

    // Crouching to examine animal footprints on the trail
    if (footprintCrouch > 0.01) {
      const kneeTarget = sideSign > 0 ? rLegIK.knee : lLegIK.knee;
      if (isFrontPropArm) {
        const inspectSweep = Math.sin(timeSec * 2.4) * 3.5;
        const crouchElbow: Vec3 = {
          x: shoulder.x + 16,
          y: shoulder.y - 22,
          z: shoulder.z + sideSign * 5,
        };
        const crouchHand: Vec3 = {
          x: kneeTarget.x + 15 + inspectSweep,
          y: 23,
          z: sideSign * 4,
        };
        elbow = {
          x: lerp(elbow.x, crouchElbow.x, footprintCrouch),
          y: lerp(elbow.y, crouchElbow.y, footprintCrouch),
          z: lerp(elbow.z, crouchElbow.z, footprintCrouch),
        };
        hand = {
          x: lerp(hand.x, crouchHand.x, footprintCrouch),
          y: lerp(hand.y, crouchHand.y, footprintCrouch),
          z: lerp(hand.z, crouchHand.z, footprintCrouch),
        };
      } else {
        const braceElbow: Vec3 = {
          x: shoulder.x + 8,
          y: shoulder.y - 20,
          z: shoulder.z + sideSign * 5,
        };
        const braceHand: Vec3 = {
          x: kneeTarget.x + 2,
          y: kneeTarget.y + 3,
          z: kneeTarget.z,
        };
        elbow = {
          x: lerp(elbow.x, braceElbow.x, footprintCrouch),
          y: lerp(elbow.y, braceElbow.y, footprintCrouch),
          z: lerp(elbow.z, braceElbow.z, footprintCrouch),
        };
        hand = {
          x: lerp(hand.x, braceHand.x, footprintCrouch),
          y: lerp(hand.y, braceHand.y, footprintCrouch),
          z: lerp(hand.z, braceHand.z, footprintCrouch),
        };
      }
    }

    // Seated comfortably on rock or log with subtle natural breathing shift & warm-fire gesture
    if (seatedBlend > 0.01) {
      const kneeTarget = sideSign > 0 ? rLegIK.knee : lLegIK.knee;
      const warmFireHand = isFrontPropArm && behavior.sitCampfireBlend > 0.35;
      const subtleArmBreath = Math.sin(behavior.breathPhase + (isFrontPropArm ? 0 : 0.4)) * 0.9;
      const sitElbow: Vec3 = {
        x: lerp(shoulder.x, kneeTarget.x, 0.45) + (warmFireHand ? 6 : 1),
        y: lerp(shoulder.y, kneeTarget.y, 0.48) - (warmFireHand ? 2 : 4) + subtleArmBreath * 0.5,
        z: shoulder.z + sideSign * 5.5,
      };
      const sitHand: Vec3 = {
        x: warmFireHand ? kneeTarget.x + 12 + Math.sin(timeSec * 1.4) * 1.1 : kneeTarget.x - 3,
        y: (warmFireHand ? kneeTarget.y + 8 : kneeTarget.y + 1) + subtleArmBreath,
        z: kneeTarget.z,
      };
      elbow = {
        x: lerp(elbow.x, sitElbow.x, seatedBlend),
        y: lerp(elbow.y, sitElbow.y, seatedBlend),
        z: lerp(elbow.z, sitElbow.z, seatedBlend),
      };
      hand = {
        x: lerp(hand.x, sitHand.x, seatedBlend),
        y: lerp(hand.y, sitHand.y, seatedBlend),
        z: lerp(hand.z, sitHand.z, seatedBlend),
      };
    }

    // Tired pause: weary hand braced lightly at waist/hip during deep exhale (never touching face)
    if (isFrontPropArm && behavior.wipeSweatBlend > 0.01) {
      const exhaleShift = Math.sin(timeSec * 2.3) * 1.4;
      const hipElbow: Vec3 = {
        x: thoraxCenter.x - 10,
        y: lerp(pelvisCenter.y, thoraxCenter.y, 0.56) + exhaleShift * 0.5,
        z: shoulder.z + sideSign * 8.5,
      };
      const hipHand: Vec3 = {
        x: pelvisCenter.x + 5,
        y: pelvisCenter.y + 13 + exhaleShift,
        z: pelvisCenter.z + sideSign * 6.5,
      };
      elbow = {
        x: lerp(elbow.x, hipElbow.x, behavior.wipeSweatBlend),
        y: lerp(elbow.y, hipElbow.y, behavior.wipeSweatBlend),
        z: lerp(elbow.z, hipElbow.z, behavior.wipeSweatBlend),
      };
      hand = {
        x: lerp(hand.x, hipHand.x, behavior.wipeSweatBlend),
        y: lerp(hand.y, hipHand.y, behavior.wipeSweatBlend),
        z: lerp(hand.z, hipHand.z, behavior.wipeSweatBlend),
      };
    }

    // Looking toward horizon or observing distant wildlife: poised attentive chest/waist posture (no hand on brow/face)
    const gazePose = Math.max(
      behavior.lookHorizonBlend,
      behavior.observeWildlifeBlend * 0.85
    );
    if (isFrontPropArm && gazePose > 0.01) {
      const alertSway = Math.sin(timeSec * 1.6) * 0.9;
      if (staffActive && !behavior.diggingStickHeld) {
        const staffLookTarget: Vec3 = {
          x: shoulder.x + 19,
          y: shoulder.y - 34 + alertSway * 0.5,
          z: shoulder.z + sideSign * 2.5,
        };
        const staffLookIK = solveArmIK3D(shoulder, staffLookTarget, upperArmLen, foreArmLen, sideSign);
        elbow = {
          x: lerp(elbow.x, staffLookIK.elbow.x, gazePose),
          y: lerp(elbow.y, staffLookIK.elbow.y, gazePose),
          z: lerp(elbow.z, staffLookIK.elbow.z, gazePose),
        };
        hand = {
          x: lerp(hand.x, staffLookIK.hand.x, gazePose),
          y: lerp(hand.y, staffLookIK.hand.y, gazePose),
          z: lerp(hand.z, staffLookIK.hand.z, gazePose),
        };
      } else {
        const poiseElbow: Vec3 = {
          x: shoulder.x - 4,
          y: shoulder.y - 23,
          z: shoulder.z + sideSign * 6.5,
        };
        const poiseHand: Vec3 = {
          x: thoraxCenter.x + 14,
          y: thoraxCenter.y - 22 + alertSway,
          z: thoraxCenter.z + sideSign * 5.5,
        };
        elbow = {
          x: lerp(elbow.x, poiseElbow.x, gazePose),
          y: lerp(elbow.y, poiseElbow.y, gazePose),
          z: lerp(elbow.z, poiseElbow.z, gazePose),
        };
        hand = {
          x: lerp(hand.x, poiseHand.x, gazePose),
          y: lerp(hand.y, poiseHand.y, gazePose),
          z: lerp(hand.z, poiseHand.z, gazePose),
        };
      }
    }

    // Thoughtful posture: forearm resting comfortably across lower chest/midriff (never touching chin/face)
    if (isFrontPropArm && behavior.chinHandBlend > 0.01) {
      const thinkBreath = Math.sin(timeSec * 1.45) * 0.9;
      const thinkElbow: Vec3 = {
        x: shoulder.x + 2,
        y: shoulder.y - 24,
        z: shoulder.z + sideSign * 6.5,
      };
      const thinkHand: Vec3 = {
        x: thoraxCenter.x + 15,
        y: thoraxCenter.y - 20 + thinkBreath,
        z: thoraxCenter.z + sideSign * 2.5,
      };
      elbow = {
        x: lerp(elbow.x, thinkElbow.x, behavior.chinHandBlend),
        y: lerp(elbow.y, thinkElbow.y, behavior.chinHandBlend),
        z: lerp(elbow.z, thinkElbow.z, behavior.chinHandBlend),
      };
      hand = {
        x: lerp(hand.x, thinkHand.x, behavior.chinHandBlend),
        y: lerp(hand.y, thinkHand.y, behavior.chinHandBlend),
        z: lerp(hand.z, thinkHand.z, behavior.chinHandBlend),
      };
    }

    // Sleeping tucked arms & gradual waking morning open-shoulder stretch (clear of face)
    if (sleep > 0.01) {
      const restHandTarget: Vec3 = isFrontPropArm
        ? { x: sleepPelvisX + 10, y: pelvisY + 7, z: sideSign * 10 }
        : { x: sleepPelvisX - 8, y: pelvisY + 4, z: sideSign * 10 };
      const ikSleep = solveArmIK3D(shoulder, restHandTarget, upperArmLen, foreArmLen, sideSign);
      elbow = {
        x: lerp(elbow.x, ikSleep.elbow.x, sleep),
        y: lerp(elbow.y, ikSleep.elbow.y, sleep),
        z: lerp(elbow.z, ikSleep.elbow.z, sleep),
      };
      hand = {
        x: lerp(hand.x, ikSleep.hand.x, sleep),
        y: lerp(hand.y, ikSleep.hand.y, sleep),
        z: lerp(hand.z, ikSleep.hand.z, sleep),
      };
    }

    if ((behavior.yawnBlend ?? 0) > 0.05) {
      const yb = clamp(behavior.yawnBlend ?? 0, 0, 1);
      const stretchTarget: Vec3 = isFrontPropArm
        ? { x: shoulder.x - 6, y: shoulder.y + 18 * yb, z: sideSign * 13 }
        : { x: shoulder.x + 6, y: shoulder.y + 16 * yb, z: sideSign * 13 };
      const ikStretch = solveArmIK3D(shoulder, stretchTarget, upperArmLen, foreArmLen, sideSign);
      elbow = {
        x: lerp(elbow.x, ikStretch.elbow.x, yb),
        y: lerp(elbow.y, ikStretch.elbow.y, yb),
        z: lerp(elbow.z, ikStretch.elbow.z, yb),
      };
      hand = {
        x: lerp(hand.x, ikStretch.hand.x, yb),
        y: lerp(hand.y, ikStretch.hand.y, yb),
        z: lerp(hand.z, ikStretch.hand.z, yb),
      };
    }

    // 3D Arm IK target override for gathering (branch reaching, berries, nuts, basket carrying, digging)
    const armTarget: Vec3Target | null = isFrontPropArm
      ? behavior.rightArmTarget
      : behavior.leftArmTarget;
    const armTargetBlend = isFrontPropArm
      ? behavior.rightArmTargetBlend
      : behavior.leftArmTargetBlend;

    if (armTarget && armTargetBlend > 0.01) {
      const ikTarget: Vec3 = {
        x: armTarget.x,
        y: armTarget.y,
        z: sideSign * Math.abs(armTarget.z),
      };
      const ikRes = solveArmIK3D(shoulder, ikTarget, upperArmLen, foreArmLen, sideSign);
      elbow = {
        x: lerp(elbow.x, ikRes.elbow.x, armTargetBlend),
        y: lerp(elbow.y, ikRes.elbow.y, armTargetBlend),
        z: lerp(elbow.z, ikRes.elbow.z, armTargetBlend),
      };
      hand = {
        x: lerp(hand.x, ikRes.hand.x, armTargetBlend),
        y: lerp(hand.y, ikRes.hand.y, armTargetBlend),
        z: lerp(hand.z, ikRes.hand.z, armTargetBlend),
      };
    }

    return { shoulder, elbow, hand };
  };

  const frontSideIsRight = activeDir < 0;
  // True contralateral arm-leg gait phase: when right leg steps forward (stridePhase = 0), left arm swings forward & right arm swings back
  const rArm3D = solveArm3D(
    rShoulder,
    stridePhase - Math.PI * 0.5 + 0.14,
    1,
    frontSideIsRight
  );
  const lArm3D = solveArm3D(
    lShoulder,
    stridePhase + Math.PI * 0.5 + 0.14,
    -1,
    !frontSideIsRight
  );

  // 6. Project entire 3D skeleton into 2.5D camera space
  const pPelvis = projectPoint(pelvisCenter, bodyYaw, groundX, groundY, scale);
  const pThorax = projectPoint(thoraxCenter, bodyYaw, groundX, groundY, scale);
  const pHead = projectPoint(headPos, bodyYaw, groundX, groundY, scale);

  const pRHip = projectPoint(rHip, bodyYaw, groundX, groundY, scale);
  const pRKnee = projectPoint(rLegIK.knee, bodyYaw, groundX, groundY, scale);
  const pRAnkle = projectPoint(rLegIK.ankle, bodyYaw, groundX, groundY, scale);

  const pLHip = projectPoint(lHip, bodyYaw, groundX, groundY, scale);
  const pLKnee = projectPoint(lLegIK.knee, bodyYaw, groundX, groundY, scale);
  const pLAnkle = projectPoint(lLegIK.ankle, bodyYaw, groundX, groundY, scale);

  const pRShoulder = projectPoint(rArm3D.shoulder, bodyYaw, groundX, groundY, scale);
  const pRElbow = projectPoint(rArm3D.elbow, bodyYaw, groundX, groundY, scale);
  const pRHand = projectPoint(rArm3D.hand, bodyYaw, groundX, groundY, scale);

  const pLShoulder = projectPoint(lArm3D.shoulder, bodyYaw, groundX, groundY, scale);
  const pLElbow = projectPoint(lArm3D.elbow, bodyYaw, groundX, groundY, scale);
  const pLHand = projectPoint(lArm3D.hand, bodyYaw, groundX, groundY, scale);

  // Ground cast & contact shadows
  const strideSpread = Math.abs(pRAnkle.sx - pLAnkle.sx) * 0.35;
  const castDir = lightInfo?.shadowDirX ?? -baseDir * 0.65;
  const castLen = lightInfo?.shadowLength ?? 1.1;
  const castAlpha = lightInfo?.shadowOpacity ?? 0.26;

  const bodyLeanShift = (pHead.sx - pPelvis.sx) * 0.38;
  const sleepShadowCenterX = lerp(groundX, (pHead.sx + pRAnkle.sx) * 0.5, sleep);
  const castReach =
    castDir * (34 * castLen * (1 - seatedBlend * 0.25) + bodyLeanShift * 0.25) * (1 - sleep * 0.65) * scale;
  const castRadiusX =
    lerp(
      26 + Math.abs(castDir) * 18 * castLen + strideSpread * 0.45,
      62,
      sleep
    ) * scale;
  const castRadiusY = (5.4 + castLen * 1.4 + sleep * 3.0) * scale;
  const castSkew = castDir * 0.08 * castLen * (1 - sleep);

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(
    sleepShadowCenterX + castReach * 0.55,
    groundY + 3,
    castRadiusX,
    castRadiusY,
    castSkew,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = `rgba(16, 11, 8, ${clamp(castAlpha * 0.62, 0.08, 0.34)})`;
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(
    sleepShadowCenterX,
    groundY + 2,
    lerp(22 + strideSpread * 0.35, 52, sleep) * scale,
    (5.2 + sleep * 2.2) * scale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = `rgba(14, 10, 7, ${clamp(castAlpha, 0.14, 0.38)})`;
  ctx.fill();
  ctx.restore();

  const torsoAngle2D = Math.atan2(
    pThorax.sx - pPelvis.sx,
    pPelvis.sy - pThorax.sy
  );
  const frontArmHand = frontSideIsRight ? pRHand : pLHand;
  const frontArmElbow = frontSideIsRight ? pRElbow : pLElbow;
  const backArmHand = frontSideIsRight ? pLHand : pRHand;
  const backArmElbow = frontSideIsRight ? pLElbow : pRElbow;
  const frontSign = frontSideIsRight ? 1 : -1;

  const staffGripActive =
    scene.prop === PropType.SHEPHERD_STAFF &&
    !behavior.diggingStickHeld &&
    sleep < 0.35 &&
    behavior.rightArmTargetBlend < 0.35;

  const headRenderDepth = Math.max(pHead.depth + 2.5, pPelvis.depth + 2.0);
  const resolveArmRenderDepth = (
    shoulderPt: ProjectedPt,
    elbowPt: ProjectedPt,
    hand3D: Vec3,
    isFrontSide: boolean
  ) => {
    const isNearCamera = isFrontSide || shoulderPt.depth >= pThorax.depth - 1.5;
    if (!isNearCamera) {
      return Math.min(elbowPt.depth - 4, pPelvis.depth - 2.0);
    }
    const isRaisedNearFace =
      hand3D.y > thoraxCenter.y - 4 ||
      (hand3D.x > headPos.x + 12 && hand3D.y > thoraxCenter.y - 12);
    if (isRaisedNearFace) {
      return headRenderDepth + 4.0;
    }
    if (isJesusModel) {
      // Keep Jesus's near arm always in front of his tunic while walking or in side/3-4 profile so backswing never clips behind robe;
      // only tuck shoulder edges gently behind chest sash when standing directly facing the camera without gripping a staff.
      const facingFrontStanding =
        !(isFrontSide && staffGripActive) &&
        behavior.stopBlend > 0.55 &&
        behavior.faceViewerBlend > 0.45 &&
        Math.abs(yawSin) < 0.45;
      return facingFrontStanding
        ? pPelvis.depth - 0.35
        : Math.max(pPelvis.depth + 1.2, Math.min(headRenderDepth - 0.5, elbowPt.depth - 1));
    }
    return Math.max(pPelvis.depth + 1.2, Math.min(headRenderDepth - 0.5, elbowPt.depth - 1));
  };
  const rArmRenderDepth = resolveArmRenderDepth(
    pRShoulder,
    pRElbow,
    rArm3D.hand,
    frontSideIsRight
  );
  const lArmRenderDepth = resolveArmRenderDepth(
    pLShoulder,
    pLElbow,
    lArm3D.hand,
    !frontSideIsRight
  );
  const frontArmRenderDepth = frontSideIsRight ? rArmRenderDepth : lArmRenderDepth;
  const frontArmPropDepth = Math.max(frontArmHand.depth, frontArmRenderDepth);

  interface RenderItem {
    depth: number;
    draw: () => void;
  }

  const isFullRobe =
    isJesusModel || Boolean(charProfile.skinColor && charProfile.armorMode !== 'roman_centurion');

  const renderQueue: RenderItem[] = [
    {
      depth: rArmRenderDepth,
      draw: () =>
        drawLimbSegment(
          ctx,
          pRShoulder,
          pRElbow,
          pRHand,
          pRElbow.depth < 0,
          true,
          charProfile,
          staffGripActive && frontSideIsRight
        ),
    },
    {
      depth: lArmRenderDepth,
      draw: () =>
        drawLimbSegment(
          ctx,
          pLShoulder,
          pLElbow,
          pLHand,
          pLElbow.depth < 0,
          true,
          charProfile,
          staffGripActive && !frontSideIsRight
        ),
    },
    {
      depth: isFullRobe ? Math.min(pRKnee.depth - 2, pPelvis.depth - 0.6) : pRKnee.depth - 2,
      draw: () => {
        drawLimbSegment(ctx, pRHip, pRKnee, pRAnkle, pRKnee.depth < 0, false, charProfile);
        drawBootProjected(
          ctx,
          pRAnkle,
          rFoot.footPitch,
          yawSin,
          yawCos,
          pRKnee.depth < 0,
          charProfile
        );
      },
    },
    {
      depth: isFullRobe ? Math.min(pLKnee.depth - 2, pPelvis.depth - 0.6) : pLKnee.depth - 2,
      draw: () => {
        drawLimbSegment(ctx, pLHip, pLKnee, pLAnkle, pLKnee.depth < 0, false, charProfile);
        drawBootProjected(
          ctx,
          pLAnkle,
          lFoot.footPitch,
          yawSin,
          yawCos,
          pLKnee.depth < 0,
          charProfile
        );
      },
    },
    {
      depth: pPelvis.depth + 0.4,
      draw: () => {
        ctx.save();
        const neckSkin = charProfile.skinColor ?? '#E8B586';
        const neckLight = lerpHexColor(neckSkin, '#FFF2E3', 0.22);
        const neckShade = lerpHexColor(neckSkin, '#743D21', 0.36);
        const neckDeep = lerpHexColor(neckSkin, '#4E2412', 0.52);
        const nx0 = pThorax.sx;
        const ny0 = pThorax.sy - 1.5 * pThorax.persp;
        const nx1 = pHead.sx - yawSin * 1.2 * pHead.persp;
        const ny1 = pHead.sy + 11.5 * pHead.persp;
        const wBot = 6.2 * pThorax.persp;
        const wTop = 4.9 * pHead.persp;

        ctx.beginPath();
        ctx.moveTo(nx0 - wBot, ny0);
        ctx.quadraticCurveTo(lerp(nx0, nx1, 0.5) - wTop * 1.02, lerp(ny0, ny1, 0.5), nx1 - wTop, ny1);
        ctx.lineTo(nx1 + wTop, ny1);
        ctx.quadraticCurveTo(lerp(nx0, nx1, 0.5) + wTop * 1.02, lerp(ny0, ny1, 0.5), nx0 + wBot, ny0);
        ctx.closePath();

        const neckGrad = ctx.createLinearGradient(nx0 - wBot, ny0, nx0 + wBot, ny0);
        neckGrad.addColorStop(0, neckShade);
        neckGrad.addColorStop(0.45, neckSkin);
        neckGrad.addColorStop(0.75, neckLight);
        neckGrad.addColorStop(1, neckShade);
        ctx.fillStyle = neckGrad;
        ctx.fill();

        // Soft cast shadow from jaw onto upper neck
        ctx.save();
        ctx.clip();
        const chinShadow = ctx.createLinearGradient(0, ny1 - 2, 0, ny0);
        chinShadow.addColorStop(0, rgbaFromHex(neckDeep, 0.52));
        chinShadow.addColorStop(0.55, rgbaFromHex(neckDeep, 0));
        ctx.fillStyle = chinShadow;
        ctx.fillRect(nx0 - wBot * 1.5, ny1 - 3, wBot * 3, Math.abs(ny0 - ny1) + 6);
        ctx.restore();

        ctx.strokeStyle = rgbaFromHex(lerpHexColor(neckSkin, '#2D160B', 0.72), 0.65);
        ctx.lineWidth = 0.95 * pThorax.persp;
        ctx.beginPath();
        ctx.moveTo(nx0 - wBot, ny0);
        ctx.quadraticCurveTo(lerp(nx0, nx1, 0.5) - wTop * 1.02, lerp(ny0, ny1, 0.5), nx1 - wTop, ny1);
        ctx.moveTo(nx0 + wBot, ny0);
        ctx.quadraticCurveTo(lerp(nx0, nx1, 0.5) + wTop * 1.02, lerp(ny0, ny1, 0.5), nx1 + wTop, ny1);
        ctx.stroke();
        ctx.restore();
      },
    },
    {
      depth: pPelvis.depth + 0.5,
      draw: () => {
        const isLockedJesus = charProfile.id === 'jesus';
        drawFurDress3D(
          ctx,
          pPelvis,
          pThorax,
          torsoAngle2D,
          yawSin,
          yawCos,
          stridePhase,
          motionFactor,
          scene.hairPhysics,
          isLockedJesus ? false : scene.prop === PropType.SATCHEL,
          breathCycle * clamp(breathAmp * 0.5, 0.3, 1.3) * breathActiveScale,
          seatedBlend,
          isLockedJesus ? 0 : (behavior.clothesDebrisLevel ?? 0),
          0,
          isLockedJesus ? 0 : (behavior.clothesWetLevel ?? 0),
          0,
          behavior.coldWindLevel ?? 0,
          timeSec,
          0,
          'none',
          charProfile
        );
      },
    },
    {
      depth: headRenderDepth,
      draw: () =>
        drawHeadAndHair3D(
          ctx,
          pHead,
          lerp(
            torsoPitch * 0.25 +
              Math.sin(stridePhase * 2 - 0.52) * kin.headNodAmp * motionFactor +
              breathCycle * 0.012 * behavior.stopBlend * (1 - sleep) +
              behavior.fatigueBlend * 0.1 +
              behavior.headPitch * 0.45 -
              behavior.chinHandBlend * 0.06 -
              behavior.lookHorizonBlend * 0.05,
            -1.08,
            sleep
          ),
          yawSin,
          yawCos,
          behavior.activeExpression,
          behavior.prevExpression ?? behavior.activeExpression,
          behavior.expressionBlend ?? 1,
          blinkClose,
          stridePhase,
          motionFactor,
          behavior.lookGlance,
          behavior.headPitch,
          behavior.fatigueBlend,
          Math.max(behavior.restBlend, behavior.handsOnKneesBlend),
          behavior.wipeSweatBlend,
          behavior.exertion,
          breathCycle,
          scene.hairPhysics,
          timeSec,
          sleep,
          behavior.yawnBlend ?? 0,
          behavior.hairGroomPhase ?? 0,
          behavior.wakeEyesOpen ?? 1,
          behavior.mouthCheekReactBlend ?? 0,
          behavior.clothesDebrisLevel ?? 0,
          behavior.painSqueezeBlend ?? 0,
          behavior.coldWindLevel ?? 0,
          charProfile
        ),
    },
  ];

  // Divine golden-white Aura, gentle rotating halo sunbeams & rising light motes around Jesus Christ
  if (isJesusModel) {
    renderQueue.push({
      depth: -999,
      draw: () => {
        ctx.save();
        const auraPulse = 0.94 + Math.sin(timeSec * 2.1) * 0.06;
        const bodyCx = (pThorax.sx + pPelvis.sx) * 0.5;
        const bodyCy = lerp(pThorax.sy, pPelvis.sy, 0.35);
        const bodyPersp = (pThorax.persp + pPelvis.persp) * 0.5;

        // 1. Warm luminous full-body presence aura
        const bodyRx = 74 * bodyPersp * auraPulse;
        const bodyRy = 118 * bodyPersp * auraPulse;
        ctx.save();
        ctx.translate(bodyCx, bodyCy);
        ctx.scale(1, bodyRy / Math.max(1, bodyRx));
        const bodyGrad = ctx.createRadialGradient(0, 0, bodyRx * 0.08, 0, 0, bodyRx);
        bodyGrad.addColorStop(0, 'rgba(255, 250, 224, 0.36)');
        bodyGrad.addColorStop(0.42, 'rgba(253, 224, 118, 0.22)');
        bodyGrad.addColorStop(0.76, 'rgba(245, 185, 66, 0.08)');
        bodyGrad.addColorStop(1, 'rgba(245, 185, 66, 0)');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.arc(0, 0, bodyRx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 2. Radiant divine nimbus / halo behind head
        const hx = pHead.sx;
        const hy = pHead.sy - 2 * pHead.persp;
        const hp = pHead.persp;
        const haloR = 54 * hp * auraPulse;
        const haloGrad = ctx.createRadialGradient(hx, hy, haloR * 0.12, hx, hy, haloR);
        haloGrad.addColorStop(0, 'rgba(255, 254, 240, 0.58)');
        haloGrad.addColorStop(0.38, 'rgba(254, 232, 136, 0.34)');
        haloGrad.addColorStop(0.72, 'rgba(251, 191, 36, 0.11)');
        haloGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = haloGrad;
        ctx.beginPath();
        ctx.arc(hx, hy, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Subtle rotating celestial rays around crown
        const rayCount = 12;
        const rotOffset = timeSec * 0.16;
        for (let r = 0; r < rayCount; r++) {
          const ang = rotOffset + (r * Math.PI * 2) / rayCount;
          const innerR = 17 * hp;
          const outerR = (r % 2 === 0 ? 46 : 36) * hp * auraPulse;
          ctx.fillStyle = r % 2 === 0 ? 'rgba(255, 246, 200, 0.2)' : 'rgba(254, 234, 152, 0.13)';
          ctx.beginPath();
          ctx.moveTo(hx + Math.cos(ang - 0.08) * innerR, hy + Math.sin(ang - 0.08) * innerR);
          ctx.lineTo(hx + Math.cos(ang) * outerR, hy + Math.sin(ang) * outerR);
          ctx.lineTo(hx + Math.cos(ang + 0.08) * innerR, hy + Math.sin(ang + 0.08) * innerR);
          ctx.closePath();
          ctx.fill();
        }

        // Delicate glowing golden halo ring around head
        const ringR = 28 * hp * (0.98 + Math.sin(timeSec * 1.9) * 0.02);
        ctx.strokeStyle = 'rgba(255, 235, 150, 0.42)';
        ctx.lineWidth = 2.0 * hp;
        ctx.beginPath();
        ctx.arc(hx, hy, ringR, 0, Math.PI * 2);
        ctx.stroke();

        // 3. Soft ascending golden light motes within his aura
        for (let m = 0; m < 7; m++) {
          const cyc = (timeSec * (0.28 + (m % 3) * 0.07) + m * 0.17) % 1;
          const sideSpread = Math.sin(m * 2.4 + timeSec * 1.3) * (24 + (m % 3) * 11) * hp;
          const mx = bodyCx + sideSpread;
          const my = lerp(pPelvis.sy + 14 * hp, hy - 34 * hp, cyc);
          const fade = Math.sin(cyc * Math.PI);
          const mr = (1.35 + (m % 2) * 0.65) * hp;
          ctx.fillStyle = `rgba(255, 244, 184, ${(fade * 0.62).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(mx, my, mr, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      },
    });
  }

  if (behavior.doubtQuestionBlend > 0.01) {
    renderQueue.push({
      depth: pHead.depth + 8,
      draw: () =>
        drawDoubtQuestionMarks(
          ctx,
          pHead,
          behavior.doubtQuestionBlend,
          behavior.doubtProgress,
          activeDir,
          timeSec
        ),
    });
  } else if (behavior.thoughtBubbleBlend > 0.01) {
    renderQueue.push({
      depth: pHead.depth + 8,
      draw: () =>
        drawThoughtBubble(
          ctx,
          pHead,
          behavior.thoughtBubbleBlend,
          behavior.thoughtProgress,
          activeDir,
          timeSec
        ),
    });
  }

  // Biblical props (shepherd staff, scroll, bread loaf, clay jar, oil lamp, olive branch; Roman spear only for Roman soldier)
  if (scene.prop === PropType.SHEPHERD_STAFF) {
    renderQueue.push({
      depth: frontArmPropDepth + 0.8,
      draw: () =>
        drawShepherdStaffProjected(
          ctx,
          frontArmHand,
          stridePhase,
          behavior.stopBlend,
          yawSin,
          charProfile,
          staffGripActive
        ),
    });
  } else if (scene.prop === PropType.SCROLL) {
    renderQueue.push({
      depth: frontArmPropDepth + 1.2,
      draw: () => drawScrollPropProjected(ctx, frontArmHand, yawSin),
    });
  } else if (scene.prop === PropType.BREAD_LOAF) {
    renderQueue.push({
      depth: frontArmPropDepth + 1.2,
      draw: () => drawBreadLoafPropProjected(ctx, frontArmHand),
    });
  } else if (scene.prop === PropType.CLAY_JAR) {
    renderQueue.push({
      depth: frontArmPropDepth + 1.2,
      draw: () => drawClayJarPropProjected(ctx, frontArmHand),
    });
  } else if (scene.prop === PropType.OIL_LAMP) {
    renderQueue.push({
      depth: frontArmPropDepth + 1.2,
      draw: () => drawOilLampPropProjected(ctx, frontArmHand, timeSec),
    });
  } else if (scene.prop === PropType.OLIVE_BRANCH) {
    renderQueue.push({
      depth: frontArmPropDepth + 1.2,
      draw: () => drawOliveBranchPropProjected(ctx, frontArmHand, yawSin),
    });
  } else if (scene.prop === PropType.FISHING_NET) {
    renderQueue.push({
      depth: frontArmPropDepth + 1.2,
      draw: () => drawFishingNetPropProjected(ctx, frontArmHand, stridePhase, behavior.stopBlend, yawSin),
    });
  } else if (
    (scene.prop === PropType.SPEAR && charId === 'roman_soldier') ||
    (behavior.spearEquipped && charId === 'roman_soldier')
  ) {
    renderQueue.push({
      depth: frontArmPropDepth + 0.8,
      draw: () =>
        drawFlintSpearProjected(
          ctx,
          frontArmHand,
          stridePhase,
          scene.gait,
          behavior.stopBlend,
          behavior.runBlend,
          yawSin,
          behavior.huntStalkBlend
        ),
    });
  }

  // Wooden digging stick held firmly in two hands during soil excavation
  if (behavior.diggingStickHeld || scene.prop === PropType.DIGGING_STICK) {
    const topHand = backArmHand;
    const lowHand = frontArmHand;
    const pStickTip = projectPoint(
      {
        x: 43 + digStroke.plunge * 4.5 - digStroke.pryWeight * 2.5,
        y: 1.5 + digStroke.lift * 11.5,
        z: 3,
      },
      bodyYaw,
      groundX,
      groundY,
      scale
    );
    const pStickHandle = projectPoint(
      {
        x: 15.5 - digStroke.pryWeight * 4.5 + digStroke.lift * 2.2,
        y: 66 - digStroke.plunge * 5.0,
        z: -5,
      },
      bodyYaw,
      groundX,
      groundY,
      scale
    );
    renderQueue.push({
      depth: Math.max(topHand.depth, frontArmPropDepth) + 0.6,
      draw: () =>
        drawWoodenDiggingStick(
          ctx,
          lerp(pStickHandle.sx, topHand.sx, 0.45),
          lerp(pStickHandle.sy, topHand.sy, 0.45),
          pStickTip.sx,
          pStickTip.sy,
          lowHand.persp
        ),
    });
  }

  // Woven gathering basket (either carried smoothly in hand or transitioning/resting securely on ground)
  if (behavior.basketCarried || behavior.basketGroundBlend > 0.01) {
    const restGroundSpot: Vec3 =
      seatedBlend > 0.12
        ? { x: 18, y: 26, z: frontSign * 15 }
        : { x: 16, y: 26, z: frontSign * 8 };
    const groundedAnchor3D = projectPoint(
      restGroundSpot,
      bodyYaw,
      groundX,
      groundY,
      scale
    );
    const sway =
      (Math.sin(stridePhase - 0.38) * 0.072 +
        Math.sin(stridePhase * 2 - 0.7) * 0.015) *
      motionFactor *
      (1 - behavior.basketGroundBlend);
    const basketX = lerp(backArmHand.sx, groundedAnchor3D.sx, behavior.basketGroundBlend);
    const basketY = lerp(
      backArmHand.sy + 7 * backArmHand.persp,
      groundedAnchor3D.sy,
      behavior.basketGroundBlend
    );
    const basketPersp = lerp(backArmHand.persp, groundedAnchor3D.persp, behavior.basketGroundBlend);

    renderQueue.push({
      depth: lerp(backArmHand.depth, groundedAnchor3D.depth, behavior.basketGroundBlend) + 1.2,
      draw: () =>
        drawWovenBasketDetailed(
          ctx,
          basketX,
          basketY,
          basketPersp * 1.34,
          sway,
          behavior.basketItems,
          behavior.basketGroundBlend > 0.85
        ),
    });
  }

  // Actively grasped food item travelling from tree/bush/soil into basket opening
  if (behavior.heldFoodKind !== null) {
    const heldKind = behavior.heldFoodKind;
    renderQueue.push({
      depth: frontArmPropDepth + 2.2,
      draw: () =>
        drawFoodItem(
          ctx,
          heldKind,
          frontArmHand.sx + 2 * frontArmHand.persp * activeDir,
          frontArmHand.sy + 2 * frontArmHand.persp,
          5.2 * frontArmHand.persp,
          0.18 * activeDir
        ),
    });
  }

  // River water surface Y in screen coords (aligned with drawNaturalStreamSurfaceOverlay at groundY_env + 2 + 5 * scale)
  const waterSurfaceScreenY = groundY - 2 + 5.0 * scale;

  // Video 3 Props: Gourd water vessel (carried smoothly OR grounded on stable riverbank/camp stone)
  if (behavior.waterContainerCarried || gGround > 0.01) {
    const restGroundX = groundX + activeDir * 24 * scale;
    const restGroundY = groundY - 19.5 * scale;
    const submerge = clamp(behavior.waterDipPulse ?? 0, 0, 1) * (1 - gGround);
    const wetDrip = clamp(behavior.waterDripLevel ?? 0, 0, 1) * (1 - gGround);
    const fillFrac = clamp(behavior.waterContainerFill ?? 0.2, 0, 1);
    const pour =
      clamp(behavior.pourWaterLevel ?? 0, 0, 1) *
      smoothstep(0.015, 0.09, fillFrac) *
      (1 - gGround);
    const drink =
      clamp(behavior.waterDrinkPulse ?? 0, 0, 1) *
      smoothstep(0.015, 0.09, fillFrac) *
      (1 - gGround);
    const dipEngagement =
      behavior.behaviorState === CharacterBehaviorState.FILLING_WATER
        ? 1 - gGround
        : clamp(submerge * 2.5 + wetDrip, 0, 1) * (1 - gGround);
    const vesselSway =
      Math.sin(stridePhase - 0.35) *
      lerp(0.08, 0.045, carriedWaterWeight) *
      motionFactor *
      (1 - gGround) *
      (1 - dipEngagement * 0.7) +
      wetDrip * Math.sin(timeSec * 5.2) * 0.04 * activeDir;
    const dipTiltTarget = (behavior.waterDipTilt ?? 0.08) * activeDir;
    const baseTilt = pour > 0.04
      ? lerp(0.08 * activeDir, -1.68 * activeDir, pour)
      : drink > 0.04
        ? lerp(0.08 * activeDir, -0.82 * activeDir, drink)
        : lerp(0.08 * activeDir, dipTiltTarget, dipEngagement);
    const vesselTilt = baseTilt * (1 - gGround);
    const gourdScale = lerp(frontArmHand.persp, scale, gGround) * 1.15;

    // Carry/pour/drink coordinates
    const carryX = frontArmHand.sx + (2 + pour * 3.5 + drink * 2.5) * frontArmHand.persp * activeDir;
    const carryDropOffset = 10 - pour * 13 - drink * 6;
    const carryY = frontArmHand.sy + carryDropOffset * frontArmHand.persp;

    // Grip-locked pivot around the carrying loop/neck during river immersion so hand never detaches
    const gripLocalY = lerp(-10.5, -16.5, submerge);
    const totalRot = vesselTilt + vesselSway;
    const gripX = frontArmHand.sx + gripLocalY * Math.sin(totalRot) * gourdScale;
    const gripY = frontArmHand.sy - gripLocalY * Math.cos(totalRot) * gourdScale;

    const useGripPivot = pour <= 0.04 && drink <= 0.04 ? dipEngagement : 0;
    const carriedX = lerp(carryX, gripX, useGripPivot);
    const carriedY = lerp(carryY, gripY, useGripPivot);

    const gourdX = lerp(carriedX, restGroundX, gGround);
    const gourdY = lerp(carriedY, restGroundY, gGround);

    renderQueue.push({
      depth: lerp(frontArmPropDepth, 20, gGround) + 1.5,
      draw: () =>
        drawWaterContainerProp(
          ctx,
          gourdX,
          gourdY,
          gourdScale,
          fillFrac,
          vesselTilt,
          vesselSway,
          {
            submergedDepth: submerge,
            waterSurfaceScreenY: submerge > 0.01 || wetDrip > 0.01 ? waterSurfaceScreenY : undefined,
            wetDripLevel: wetDrip,
            pouring: pour,
            timeSec,
          }
        ),
    });
  }

  if (behavior.heldLeafKind && behavior.heldLeafKind !== 'none') {
    const leafKind = behavior.heldLeafKind;
    renderQueue.push({
      depth: frontArmPropDepth + 1.9,
      draw: () =>
        drawBroadLeafProp(
          ctx,
          frontArmHand.sx + 4 * frontArmHand.persp * activeDir,
          frontArmHand.sy - 2 * frontArmHand.persp,
          frontArmHand.persp * 1.05,
          leafKind,
          -0.25 * activeDir
        ),
    });
  }

  if (scene.prop === PropType.TOOTH_TWIG || behavior.heldTwigActive) {
    renderQueue.push({
      depth: frontArmPropDepth + 2.1,
      draw: () =>
        drawToothTwigProp(
          ctx,
          frontArmHand.sx + 2 * frontArmHand.persp * activeDir,
          frontArmHand.sy - 4 * frontArmHand.persp,
          frontArmHand.persp * 1.12,
          -0.42 * activeDir
        ),
    });
  }

  if (behavior.heldCombActive) {
    const combCyc = ((timeSec * 0.62 + Math.sin(timeSec * 0.48) * 0.03) % 1 + 1) % 1;
    const inHairSweep = smoothstep(0.18, 0.30, combCyc) * (1 - smoothstep(0.70, 0.84, combCyc));
    const activeCombEngage = (behavior.hairGroomPhase ?? 0) > 0.04 ? 1 : 0;
    const dynamicCombAngle = lerp(
      0.22 * activeDir,
      lerp(-0.28 * activeDir, -1.08 * activeDir, inHairSweep),
      activeCombEngage
    );
    renderQueue.push({
      depth: frontArmPropDepth + 2.0,
      draw: () =>
        drawGroomingCombProp(
          ctx,
          frontArmHand.sx - activeCombEngage * 2.2 * frontArmHand.persp * activeDir,
          frontArmHand.sy + (activeCombEngage ? -1.5 : 1.5) * frontArmHand.persp,
          frontArmHand.persp * 1.05,
          dynamicCombAngle
        ),
    });
  }

  // Video 4 handheld props: skin water pouch, raw/twisted plant fibres, moss bundle, firewood bundle
  if (behavior.heldPropKind && behavior.heldPropKind !== 'none') {
    const sway = Math.sin(stridePhase - 0.35) * 0.075 * motionFactor;
    if (behavior.heldPropKind === 'skin_water_container') {
      const restGroundX = groundX + activeDir * 24 * scale;
      const restGroundY = groundY - 19.5 * scale;
      const submerge = clamp(behavior.waterDipPulse ?? 0, 0, 1) * (1 - gGround);
      const wetDrip = clamp(behavior.waterDripLevel ?? 0, 0, 1) * (1 - gGround);
      const fillFrac = clamp(behavior.waterContainerFill ?? 0.45, 0, 1);
      const pour =
        clamp(behavior.pourWaterLevel ?? 0, 0, 1) *
        smoothstep(0.015, 0.09, fillFrac) *
        (1 - gGround);
      const drink =
        clamp(behavior.waterDrinkPulse ?? 0, 0, 1) *
        smoothstep(0.015, 0.09, fillFrac) *
        (1 - gGround);
      const dipEngagement =
        behavior.behaviorState === CharacterBehaviorState.FILLING_WATER
          ? 1 - gGround
          : clamp(submerge * 2.5 + wetDrip, 0, 1) * (1 - gGround);
      const skinScale = lerp(frontArmHand.persp, scale, gGround) * 1.15;
      const baseTilt =
        pour > 0.04
          ? lerp(0.12 * activeDir, -1.65 * activeDir, pour)
          : drink > 0.04
            ? lerp(0.12 * activeDir, -0.82 * activeDir, drink)
            : lerp(0.12 * activeDir, (behavior.waterDipTilt ?? 0.12) * activeDir, dipEngagement);
      const skinTilt = baseTilt * (1 - gGround);
      const skinSway =
        sway * (1 - gGround) * (1 - dipEngagement * 0.7) +
        wetDrip * Math.sin(timeSec * 5.2) * 0.04 * activeDir;
      const gripLocalY = lerp(-10.0, -16.5, submerge);
      const totalRot = skinTilt + skinSway;
      const carryX =
        frontArmHand.sx + (2 + pour * 3.5 + drink * 2.5) * frontArmHand.persp * activeDir;
      const carryDropOffset = 11 - pour * 13 - drink * 6;
      const carryY = frontArmHand.sy + carryDropOffset * frontArmHand.persp;
      const gripX = frontArmHand.sx + gripLocalY * Math.sin(totalRot) * skinScale;
      const gripY = frontArmHand.sy - gripLocalY * Math.cos(totalRot) * skinScale;
      const useGripPivot = pour <= 0.04 && drink <= 0.04 ? dipEngagement : 0;
      const carriedX = lerp(carryX, gripX, useGripPivot);
      const carriedY = lerp(carryY, gripY, useGripPivot);
      const skinX = lerp(carriedX, restGroundX, gGround);
      const skinY = lerp(carriedY, restGroundY, gGround);
      renderQueue.push({
        depth: lerp(frontArmPropDepth, 20, gGround) + 1.8,
        draw: () =>
          drawSkinWaterContainerProp(
            ctx,
            skinX,
            skinY,
            skinScale,
            skinTilt,
            skinSway,
            {
              fillLevel: fillFrac,
              submergedDepth: submerge,
              waterSurfaceScreenY: submerge > 0.01 || wetDrip > 0.01 ? waterSurfaceScreenY : undefined,
              wetDripLevel: wetDrip,
              pouring: pour,
              timeSec,
            }
          ),
      });
    } else if (behavior.heldPropKind === 'plant_fibres') {
      const midX = (frontArmHand.sx + backArmHand.sx) * 0.5;
      const midY = (frontArmHand.sy + backArmHand.sy) * 0.5;
      renderQueue.push({
        depth: Math.max(frontArmPropDepth, backArmHand.depth) + 1.9,
        draw: () =>
          drawPlantFibresProp(
            ctx,
            midX,
            midY,
            frontArmHand.persp * 1.18,
            0.12 * activeDir,
            behavior.fibreTwistPhase ?? 0
          ),
      });
    } else if (behavior.heldPropKind === 'moss_bundle') {
      const midX = (frontArmHand.sx + backArmHand.sx) * 0.5;
      const midY = (frontArmHand.sy + backArmHand.sy) * 0.5;
      renderQueue.push({
        depth: Math.max(frontArmPropDepth, backArmHand.depth) + 1.9,
        draw: () =>
          drawMossBundleProp(
            ctx,
            midX,
            midY + 2 * frontArmHand.persp,
            frontArmHand.persp * 1.18,
            0.08 * activeDir
          ),
      });
    } else if (behavior.heldPropKind === 'firewood_bundle') {
      renderQueue.push({
        depth: frontArmPropDepth + 1.8,
        draw: () =>
          drawFirewoodBundleProp(
            ctx,
            frontArmHand.sx - 4 * frontArmHand.persp * activeDir,
            frontArmHand.sy - 2 * frontArmHand.persp,
            frontArmHand.persp * 1.25,
            -0.18 * activeDir
          ),
      });
    }
  }

  // Video 5 newborn baby & prehistoric carrying sling rendering (never placed on the ground)
  const activeBabyMode = behavior.babyCareMode ?? 'none';
  if (
    activeBabyMode === 'sling' ||
    (activeBabyMode === 'sleeping_near' &&
      behavior.behaviorState !== CharacterBehaviorState.CRADLING_BABY &&
      behavior.behaviorState !== CharacterBehaviorState.NURSING_BABY)
  ) {
    const midX = (pPelvis.sx + pThorax.sx) * 0.5;
    const midY = (pPelvis.sy + pThorax.sy) * 0.5;
    const avgPersp = (pPelvis.persp + pThorax.persp) * 0.5;
    const dirSign = yawSin >= 0 ? 1 : -1;
    // Layered behind front steadying forearm/hand so mother's hand rests gently outside the lower pouch
    const slingDepth = Math.max(pPelvis.depth + 0.85, frontArmRenderDepth - 0.14);
    renderQueue.push({
      depth: slingDepth,
      draw: () =>
        drawBabyCarryingSling(
          ctx,
          midX,
          midY,
          avgPersp,
          dirSign,
          torsoAngle2D,
          yawCos,
          stridePhase,
          motionFactor,
          timeSec
        ),
    });
  } else if (
    activeBabyMode === 'cradled' ||
    activeBabyMode === 'nursing' ||
    activeBabyMode === 'sleeping_near'
  ) {
    const isNursing = activeBabyMode === 'nursing';
    const rockSway = Math.sin(timeSec * 1.8) * (isNursing ? 0.45 : 1.35);
    const babyPersp = (frontArmHand.persp + backArmHand.persp) * 0.5;

    // Anchor baby's head toward her upper chest / inner back arm and rest his swaddle down across her front forearm & cupped hand
    const chestCrookX = lerp(pThorax.sx + activeDir * 9.5 * scale, backArmHand.sx, 0.48);
    const chestCrookY =
      lerp(pThorax.sy + 18.5 * scale, backArmHand.sy, 0.55) -
      (isNursing ? 4.2 : 1.5) * babyPersp;
    const forearmBridgeX = lerp(frontArmElbow.sx, frontArmHand.sx, 0.68);
    const forearmBridgeY = lerp(frontArmElbow.sy, frontArmHand.sy, 0.68) - 3.6 * babyPersp;

    const babyX = lerp(chestCrookX, forearmBridgeX, 0.44);
    const babyY =
      lerp(chestCrookY, forearmBridgeY, 0.44) -
      (isNursing ? 2.6 : 1.4) * babyPersp +
      rockSway * 0.35;
    const cradleRot = ((isNursing ? 0.34 : 0.25) - rockSway * 0.011) * activeDir;

    // Periodic gentle wakeful crying wave when cradled so baby cries & soothes naturally
    const cryPhase = ((timeSec * 0.125 + 0.25) % 1 + 1) % 1;
    const cryingIntensity = !isNursing
      ? smoothstep(0.08, 0.20, cryPhase) * (1 - smoothstep(0.32, 0.46, cryPhase))
      : 0;

    // Draw between torso+backArm and frontArm so her front forearm & hand visibly cradle the baby's lower wrap
    const babyDepth = Math.max(pPelvis.depth + 0.9, frontArmRenderDepth - 0.14);
    void backArmElbow;
    renderQueue.push({
      depth: babyDepth,
      draw: () =>
        drawNewbornBabyBundle(
          ctx,
          babyX,
          babyY,
          babyPersp * 1.08,
          cradleRot,
          {
            eyesOpen: !isNursing,
            timeSec,
            dirSign: activeDir,
            cryingIntensity,
            mode: isNursing ? 'nursing' : 'cradled',
          }
        ),
    });
  }

  // Visible mud/dirt flecks on forearms that wash cleanly away in Act 5
  if ((behavior.armDirtLevel ?? 0) > 0.05) {
    const dirtA = clamp(behavior.armDirtLevel, 0, 1);
    renderQueue.push({
      depth: Math.max(rArmRenderDepth, lArmRenderDepth) + 1.1,
      draw: () => {
        ctx.save();
        ctx.globalAlpha = dirtA * 0.88;
        ctx.fillStyle = '#6B4423';
        const pts = [
          [lerp(pRElbow.sx, pRHand.sx, 0.35), lerp(pRElbow.sy, pRHand.sy, 0.35)],
          [lerp(pRElbow.sx, pRHand.sx, 0.62), lerp(pRElbow.sy, pRHand.sy, 0.62) + 2],
          [lerp(pLElbow.sx, pLHand.sx, 0.45), lerp(pLElbow.sy, pLHand.sy, 0.45)],
        ];
        for (const [dx, dy] of pts) {
          ctx.beginPath();
          ctx.ellipse(dx, dy, 3.0 * pRHand.persp, 1.8 * pRHand.persp, 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      },
    });
  }

  // Subtle cold-air exhale breath vapor synced with breathPhase during icy wind / snowy scenes
  const coldAirLevel = Math.max(
    clamp(behavior.coldWindLevel ?? 0, 0, 1),
    scene.environment === EnvironmentId.SNOWY_LANDSCAPE ? 0.65 : 0
  );
  if (coldAirLevel > 0.32 && sleep < 0.4) {
    const breathFrac = ((behavior.breathPhase / (Math.PI * 2)) % 1 + 1) % 1;
    // Exhale occurs gently across [0.42..0.92] of breath cycle
    if (breathFrac > 0.42 && breathFrac < 0.94) {
      const exProg = (breathFrac - 0.42) / 0.52;
      const vaporFade = Math.sin(exProg * Math.PI) * coldAirLevel * 0.36;
      const mouthX = pHead.sx + activeDir * 9 * pHead.persp;
      const mouthY = pHead.sy + 3.5 * pHead.persp;
      renderQueue.push({
        depth: headRenderDepth + 4.5,
        draw: () => {
          ctx.save();
          for (let v = 0; v < 3; v++) {
            const vp = clamp(exProg - v * 0.1, 0, 1);
            if (vp <= 0) continue;
            const vx = mouthX + activeDir * (4 + vp * 22 + v * 3) * pHead.persp;
            const vy = mouthY - (vp * 10 + v * 2.5) * pHead.persp;
            const vr = (3.4 + vp * 7.2 + v * 1.4) * pHead.persp;
            const g = ctx.createRadialGradient(vx, vy, 0.5, vx, vy, vr);
            g.addColorStop(0, `rgba(232, 244, 255, ${(vaporFade * (1 - vp * 0.65)).toFixed(3)})`);
            g.addColorStop(1, 'rgba(232, 244, 255, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(vx, vy, vr, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        },
      });
    }
  }

  // Active natural bathing water runoff, wet-skin glistening highlights, gravity drips & plant saponin foam
  const splashA = clamp(behavior.splashIntensity ?? 0, 0, 1);
  const latherA = clamp(behavior.saponinLatherLevel ?? 0, 0, 1);
  if (splashA > 0.06 || latherA > 0.05) {
    renderQueue.push({
      depth: frontArmPropDepth + 3.0,
      draw: () => {
        ctx.save();
        if (splashA > 0.06) {
          // 1. Subtle wet glistening skin sheen & clinging water beads on shoulders, torso & forearms
          const wetPts = [
            [lerp(pLShoulder.sx, pLElbow.sx, 0.45), lerp(pLShoulder.sy, pLElbow.sy, 0.45)],
            [lerp(pLElbow.sx, pLHand.sx, 0.52), lerp(pLElbow.sy, pLHand.sy, 0.52)],
            [lerp(pRShoulder.sx, pRElbow.sx, 0.4), lerp(pRShoulder.sy, pRElbow.sy, 0.4)],
            [lerp(pRElbow.sx, pRHand.sx, 0.58), lerp(pRElbow.sy, pRHand.sy, 0.58)],
            [lerp(pThorax.sx, pPelvis.sx, 0.25), lerp(pThorax.sy, pPelvis.sy, 0.25)],
            [lerp(pThorax.sx, pPelvis.sx, 0.58), lerp(pThorax.sy, pPelvis.sy, 0.58)],
          ];
          for (let w = 0; w < wetPts.length; w++) {
            const [wx, wy] = wetPts[w];
            const shimmer = 0.6 + 0.4 * Math.sin(timeSec * 2.8 + w * 1.7);
            ctx.globalAlpha = splashA * 0.54 * shimmer;
            ctx.fillStyle = '#E0F2FE';
            ctx.beginPath();
            ctx.ellipse(wx, wy, 2.3 * frontArmHand.persp, 1.2 * frontArmHand.persp, -0.35 * activeDir, 0, Math.PI * 2);
            ctx.fill();
          }

          // 2. Gravity-arcing water droplets spilling gently downward off wet shoulders, torso & arms
          const dropOrigins = [
            [lerp(pLElbow.sx, pLHand.sx, 0.65), lerp(pLElbow.sy, pLHand.sy, 0.65)],
            [pLHand.sx, pLHand.sy],
            [pRHand.sx, pRHand.sy],
            [lerp(pLShoulder.sx, pLElbow.sx, 0.55), lerp(pLShoulder.sy, pLElbow.sy, 0.55)],
            [lerp(pRShoulder.sx, pRElbow.sx, 0.45), lerp(pRShoulder.sy, pRElbow.sy, 0.45)],
            [lerp(pThorax.sx, pPelvis.sx, 0.35), lerp(pThorax.sy, pPelvis.sy, 0.35)],
          ];
          for (let i = 0; i < dropOrigins.length; i++) {
            const speed = 1.65 + (i % 3) * 0.35;
            const cycle = (timeSec * speed + i * 0.21) % 1;
            const [ox, oy] = dropOrigins[i];
            const driftX = (i % 2 === 0 ? -1 : 1) * (2.5 + (i % 3) * 2.4) * cycle * frontArmHand.persp;
            const fallY = (-2.5 * cycle + 28 * cycle * cycle) * frontArmHand.persp;
            const rDrop = 1.65 * frontArmHand.persp * (1 - cycle * 0.42);
            ctx.globalAlpha = splashA * (1 - cycle * 0.78) * 0.78;
            ctx.fillStyle = i % 2 === 0 ? '#E0F2FE' : '#BAE6FD';
            ctx.strokeStyle = 'rgba(2, 132, 199, 0.65)';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.ellipse(ox + driftX, oy + fallY, rDrop * 0.78, rDrop * 1.28, driftX * 0.03, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }

          // 3. Asynchronous natural water drips trailing off shoulders, chest, elbows & fingertips
          const dripAnchors = [
            [pRHand.sx, pRHand.sy + 4 * pRHand.persp],
            [pLHand.sx, pLHand.sy + 4 * pLHand.persp],
            [pLElbow.sx, pLElbow.sy + 3 * pLElbow.persp],
            [pHead.sx + 2 * pHead.persp * activeDir, pHead.sy + 18 * pHead.persp],
            [lerp(pThorax.sx, pPelvis.sx, 0.42), lerp(pThorax.sy, pPelvis.sy, 0.42)],
            [pPelvis.sx, pPelvis.sy + 5 * pPelvis.persp],
          ];
          for (let d = 0; d < dripAnchors.length; d++) {
            const dCyc = (timeSec * (1.55 + d * 0.18) + d * 0.31) % 1;
            const [ax, ay] = dripAnchors[d];
            const dy = ay + dCyc * dCyc * 24 * frontArmHand.persp;
            ctx.globalAlpha = splashA * (1 - dCyc) * 0.75;
            ctx.strokeStyle = '#BAE6FD';
            ctx.lineWidth = 1.15 * frontArmHand.persp;
            ctx.beginPath();
            ctx.moveTo(ax, dy - 3.2 * frontArmHand.persp);
            ctx.lineTo(ax, dy + 1.6 * frontArmHand.persp);
            ctx.stroke();
            ctx.fillStyle = '#E0F2FE';
            ctx.beginPath();
            ctx.arc(ax, dy + 2.0 * frontArmHand.persp, 1.3 * frontArmHand.persp, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 4. Natural saponin plant lather foam bubbles around hands when scrubbing in Minute 11
        if (latherA > 0.05) {
          const midHandX = (pRHand.sx + pLHand.sx) * 0.5;
          const midHandY = (pRHand.sy + pLHand.sy) * 0.5;
          for (let b = 0; b < 8; b++) {
            const wobble = Math.sin(timeSec * 3.8 + b * 1.4) * 2.8;
            const bx = midHandX + Math.cos(b * 0.9 + timeSec * 1.2) * 8.2 * frontArmHand.persp + wobble;
            const by = midHandY + Math.sin(b * 1.1 + timeSec * 1.4) * 5.2 * frontArmHand.persp;
            const br = (2.0 + (b % 3) * 0.95) * frontArmHand.persp;
            ctx.globalAlpha = latherA * 0.85;
            ctx.fillStyle = 'rgba(248, 252, 255, 0.92)';
            ctx.strokeStyle = 'rgba(125, 211, 252, 0.78)';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.arc(bx, by, br, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
        ctx.restore();
      },
    });
  }

  renderQueue.sort((a, b) => a.depth - b.depth);
  for (const item of renderQueue) {
    item.draw();
  }
}

export function renderStoneAgeWoman(
  ctx: CanvasRenderingContext2D,
  scene: SceneConfig,
  timeSec: number,
  behavior: BehaviorFrameState,
  groundX: number,
  groundY: number,
  baseScale: number,
  obstacleLift = 0,
  lightInfo?: SceneLightingContext
) {
  renderBiblicalCharacter(
    ctx,
    scene,
    timeSec,
    behavior,
    groundX,
    groundY,
    baseScale,
    obstacleLift,
    lightInfo
  );
}

/**
 * Full 3D-to-2.5D IK articulated supporting biblical cast renderer
 * (disciples, Mary Magdalene, Mary Mother of Jesus, Martha, Roman soldiers, Pharisees, villagers)
 * giving every companion and townsfolk organic knee/elbow locomotion, breathing, blinking,
 * weight-shifted listening gestures, and genuine 2.5D sideways-to-front turning.
 */
export function drawBiblicalCastFigure(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  charId: BiblicalCharacterId,
  options: {
    facing?: 1 | -1;
    pose?: 'stand' | 'walk' | 'sit' | 'listen' | 'kneel';
    actionMode?: ActionMode;
    prop?: PropType;
    gait?: GaitStyle;
    walkSpeed?: number;
    timeSec?: number;
    seed?: number;
    stopBlend?: number;
    stridePhase?: number;
    faceViewerBlend?: number;
    expression?: FacialExpression;
  } = {}
) {
  const profile = getBiblicalCharacterProfile(charId);
  const facing = options.facing ?? 1;
  const pose = options.pose ?? 'stand';
  const t = options.timeSec ?? 0;
  const seed = options.seed ?? 1.7;

  const hasExplicitAction = options.actionMode !== undefined;
  const isWalking = pose === 'walk';
  const resolvedProp: PropType =
    options.prop !== undefined
      ? options.prop
      : profile.armorMode === 'roman_centurion'
        ? PropType.SPEAR
        : PropType.NONE;

  const defaultActionMode = hasExplicitAction
    ? options.actionMode!
    : isWalking
      ? ActionMode.WALK_LOOK_AROUND
      : pose === 'sit'
        ? ActionMode.SIT_ROCK
        : ActionMode.STOP_OBSERVE;

  const expression =
    options.expression ??
    (pose === 'listen'
      ? FacialExpression.HAPPY
      : pose === 'kneel'
        ? FacialExpression.THOUGHTFUL
        : FacialExpression.CURIOUS);

  const synthScene: SceneConfig = {
    id: `cast_${charId}_${Math.round(seed * 10)}`,
    title: profile.name,
    environment: EnvironmentId.GRASSLANDS,
    protagonistId: charId,
    durationSec: 60,
    actionMode: defaultActionMode,
    cameraFraming: 'wide_establishing',
    worldSeed: seed * 11.3,
    expression,
    gait: options.gait ?? GaitStyle.NATURAL,
    prop: resolvedProp,
    walkSpeed: options.walkSpeed ?? 0.9,
    direction: facing < 0 ? WalkDirection.LEFT : WalkDirection.RIGHT,
    timeOfDay: TimeOfDay.DAYLIGHT,
    weather: WeatherType.CLEAR,
    weatherIntensity: 0,
    characterScale: charId === 'jesus' ? 1.0 : 0.96,
    cameraZoom: 1,
    naturalBlinking: true,
    hairPhysics: true,
    parchmentGrain: 0,
    boilEnabled: false,
    boilIntensity: 0,
    boilFps: 12,
    boilTarget: BoilTarget.CHARACTER_INK,
  };

  const resolvedBeh = resolveBehaviorAtTime(synthScene, Math.max(0, t + seed * 0.45));

  // If explicit actionMode is supplied (and caller didn't force an incompatible static pose),
  // use the exact resolved behavior timeline (walking, running, sitting, crouching, thinking, looking, carrying props)
  const stopBlend =
    options.stopBlend !== undefined
      ? clamp(options.stopBlend, 0, 1)
      : hasExplicitAction
        ? resolvedBeh.stopBlend
        : isWalking
          ? 0
          : 1;
  const motionAmt = 1 - stopBlend;
  const stridePhase =
    options.stridePhase !== undefined
      ? options.stridePhase
      : hasExplicitAction
        ? resolvedBeh.stridePhase
        : t * 4.8 + seed * 2.15;

  const naturalIdleTurn = clamp(
    0.34 + Math.sin(t * 0.52 + seed * 2.1) * 0.24 + Math.cos(t * 0.29 + seed * 0.8) * 0.12,
    0.14,
    0.84
  );
  const faceViewerBlend =
    options.faceViewerBlend !== undefined
      ? clamp(options.faceViewerBlend, 0, 1)
      : hasExplicitAction
        ? lerp(resolvedBeh.faceViewerBlend, Math.max(resolvedBeh.faceViewerBlend, naturalIdleTurn * 0.65), stopBlend)
        : pose === 'walk'
          ? lerp(naturalIdleTurn, 0.04, motionAmt)
          : pose === 'sit' || pose === 'kneel'
            ? clamp(0.26 + Math.sin(t * 0.45 + seed * 1.3) * 0.12, 0.12, 0.45)
            : naturalIdleTurn;

  // Conversational gestures & attentive listening movements
  const gestureWave = Math.sin(t * 1.45 + seed * 2.7);
  const gestureWeight =
    pose === 'listen' && !hasExplicitAction && profile.armorMode !== 'roman_centurion' && resolvedProp === PropType.NONE
      ? clamp((Math.sin(t * 0.48 + seed * 1.8) + 0.3) * 0.65, 0, 0.68) * stopBlend
      : 0;
  const thoughtRestWeight =
    hasExplicitAction
      ? resolvedBeh.chinHandBlend
      : pose === 'stand' && resolvedProp === PropType.NONE && Math.sin(t * 0.35 + seed * 2.4) > 0.35
        ? 0.42 * stopBlend
        : 0;

  const castBeh: BehaviorFrameState = hasExplicitAction
    ? {
        ...resolvedBeh,
        stopBlend,
        stridePhase,
        faceViewerBlend,
        isMoving: motionAmt > 0.35,
        activeExpression: options.expression ?? resolvedBeh.activeExpression,
        spearEquipped: resolvedProp === PropType.SPEAR && profile.armorMode === 'roman_centurion',
      }
    : {
        ...resolvedBeh,
        behaviorState:
          pose === 'sit'
            ? CharacterBehaviorState.RESTING
            : pose === 'kneel'
              ? CharacterBehaviorState.OBSERVING
              : isWalking || motionAmt > 0.35
                ? CharacterBehaviorState.WALKING
                : CharacterBehaviorState.OBSERVING,
        speedMultiplier: isWalking ? 0.92 : 0,
        stridePhase,
        stopBlend,
        isMoving: motionAmt > 0.35,
        sitRockBlend: pose === 'sit' ? 1 : 0,
        kneelBlend: pose === 'kneel' ? 1 : 0,
        chinHandBlend: thoughtRestWeight,
        faceViewerBlend,
        lookGlance: Math.sin(t * 0.92 + seed * 3.1) * 0.44,
        headPitch:
          (pose === 'listen' ? Math.sin(t * 1.7 + seed * 1.9) * 0.07 : Math.sin(t * 0.8 + seed) * 0.03) *
          stopBlend,
        breathPhase: t * (1.8 + (seed % 0.45)) + seed * 1.3,
        breathRate: 1.85,
        breathDepth: 1.2,
        activeExpression: expression,
        spearEquipped: resolvedProp === PropType.SPEAR && profile.armorMode === 'roman_centurion',
        rightArmTarget:
          gestureWeight > 0.05
            ? {
                x: 19 + Math.cos(t * 1.2 + seed) * 3,
                y: 84 + gestureWave * 5.5,
                z: 8,
              }
            : null,
        rightArmTargetBlend: gestureWeight,
      };

  renderBiblicalCharacter(
    ctx,
    synthScene,
    t + seed * 0.6,
    castBeh,
    x,
    groundY,
    scale,
    0,
    undefined,
    charId
  );
}
