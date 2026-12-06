import {
  CustomEnvironmentProfile,
  EnvironmentId,
  FacialExpression,
  HistoricalEra,
  SceneConfig,
  VegetationStyle,
  WalkDirection,
  WorldRegion,
} from '../types/animation';
import { DEFAULT_CHARACTER_ACTIVITY_SETTINGS } from '../data/presets';
import {
  getCompiledBehaviorTimeline,
  resolveTimelineBehavior,
  WORLD_PX_PER_UNIT_720,
} from './behaviorController';
import {
  getCompatibleSpeciesForScene,
  getSpeciesSpec,
  isMegafaunaSpecies,
  WildlifeAudioGroup,
  WildlifeCategory,
  WildlifeSpecies,
} from './wildlifeCatalog';
import {
  BirdRenderState,
  ElephantTrunkGesture,
  getWildlifeStridePxPerCycle,
  WildlifeBehavior,
} from './wildlifeRenderer';

export { isMegafaunaSpecies } from './wildlifeCatalog';

export type MegafaunaVocalKind = 'none' | 'rumble' | 'trumpet' | 'snort';

export type EffectiveBiome = Exclude<EnvironmentId, EnvironmentId.CUSTOM_ENVIRONMENT>;

export interface MidgroundObstacleCircle {
  worldX720: number;
  radius720: number;
  kind: 'tree' | 'outcrop' | 'cave';
  isHardBarrier: boolean;
  treeScale?: number;
  canopyYOffset720?: number;
  branchHalfWidth720?: number;
  isPerchableTree?: boolean;
  isSwingingCanopyTree?: boolean;
}

export interface WildlifeFrameSample {
  id: string;
  herdId: string;
  species: WildlifeSpecies;
  category: WildlifeCategory;
  audioGroup: WildlifeAudioGroup;
  layer: 'far' | 'mid' | 'trail' | 'canopy';
  worldX720: number;
  yOffset720: number; // offset relative to groundY in 720p pixels
  facing: 1 | -1;
  speed720: number; // current world X speed magnitude (720p px/sec)
  speedBlend: number; // 0..1 smooth leg stride blend
  strideCycle: number; // integrated strictly from displacement / stridePxPerCycle
  distanceTraveled720: number;
  behavior: WildlifeBehavior;
  heightScaleMul: number; // relative to womanHeightPx
  hasHornsOrAntlers: boolean;
  coatVariant: number;
  radius720: number;
  phaseOffset: number;
  trunkGesture: ElephantTrunkGesture;
  trunkLift: number;
  trunkReach: number;
  trunkCurl: number;
  earFlare: number;
  headLift: number;
  vocalKind: MegafaunaVocalKind;
  vocalIntensity: number;
  vocalEventId: number;
  wingPhase: number;
  glideFactor: number;
  birdState?: BirdRenderState;
  isSubmerged: boolean;
  isCanopy: boolean;
  hopArc: number;
  groupCount: number;
  protagonistReaction: FacialExpression;
}

export interface BirdFlockSample {
  id: string;
  species: WildlifeSpecies;
  tier: 0 | 1 | 2;
  parallax: number;
  worldX720: number;
  yFrac: number;
  scale: number;
  alpha: number;
  count: number;
  vx720: number;
  wingPhase: number;
  glideFactor: number;
}

export interface EncounterReactionResult {
  hasEncounter: boolean;
  expression: FacialExpression | null;
  expressionWeight: number;
  lookDirX: number; // -1..+1 relative glance hint toward animal
  cameraFocusBiasX720: number; // gentle two-shot frame pan offset
  encounterSpecies: WildlifeSpecies | null;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function hash01(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function resolveEffectiveBiome(
  env: EnvironmentId,
  custom?: CustomEnvironmentProfile
): EffectiveBiome {
  if (env === EnvironmentId.CUSTOM_ENVIRONMENT) {
    return custom?.baseBiome ?? EnvironmentId.GRASSLANDS;
  }
  return env;
}

/**
 * Deterministic static obstacle & tree canopy query matching drawBiomeProceduralChunks
 * so ground animals steer around outcrops/shelters and canopy/tree fauna anchor onto branches.
 */
export function getMidgroundObstacleCircles(
  minWorldX720: number,
  maxWorldX720: number,
  biome: EffectiveBiome,
  worldSeed: number,
  custom?: CustomEnvironmentProfile,
  vegetationStyle?: VegetationStyle,
  characterScale = 1
): MidgroundObstacleCircle[] {
  const midTileW = 480;
  const womanHeight720 = 195 * (720 / 580) * characterScale;
  const firstSlot = Math.floor(minWorldX720 / midTileW) - 1;
  const lastSlot = Math.ceil(maxWorldX720 / midTileW) + 1;
  const showTrees =
    custom !== undefined ? custom.hasTrees : biome !== EnvironmentId.DESERT && biome !== EnvironmentId.ROCKY_WILDERNESS;

  const obstacles: MidgroundObstacleCircle[] = [];

  for (let slotIdx = firstSlot; slotIdx <= lastSlot; slotIdx++) {
    const slotBaseX = slotIdx * midTileW;
    const h1 = hash01(slotIdx * 13.7 + worldSeed * 0.31);
    const h2 = hash01(slotIdx * 29.3 + worldSeed * 0.77);
    const h3 = hash01(slotIdx * 47.1 + worldSeed * 1.19);
    const h4 = hash01(slotIdx * 61.9 + worldSeed * 1.43);
    const treeX = slotBaseX + 48 + h1 * 155;
    const treeScale = (womanHeight720 / 195) * (0.85 + h2 * 0.58);
    const treeSeed = slotIdx * 17.3 + worldSeed;
    const propY720 = -8;

    if (vegetationStyle === 'andean_puna') {
      if (h3 > 0.45) {
        obstacles.push({
          worldX720: treeX + 40,
          radius720: 42 * treeScale,
          kind: 'outcrop',
          isHardBarrier: true,
        });
      }
      continue;
    }

    if (vegetationStyle === 'nile_papyrus_palm' && biome !== EnvironmentId.DESERT) {
      if (h1 > 0.32 && h2 > 0.38) {
        const s = treeScale * 1.06;
        const palmH = 118 + hash01(treeSeed * 4.7) * 26;
        const bend = (hash01(treeSeed * 2.3) - 0.5) * 28;
        obstacles.push({
          worldX720: treeX + 35 + bend * s,
          radius720: 18 * s,
          kind: 'tree',
          isHardBarrier: false,
          treeScale,
          canopyYOffset720: propY720 - 2 - palmH * s,
          branchHalfWidth720: 20 * s,
          isPerchableTree: true,
          isSwingingCanopyTree: true,
        });
      }
      continue;
    }

    if (vegetationStyle === 'mediterranean_olive' && biome !== EnvironmentId.DESERT) {
      if (biome === EnvironmentId.RIVER_VALLEY) {
        if (h4 > 0.55) {
          const s = treeScale * 1.02;
          const pSeed = treeSeed + 2;
          const palmH = 118 + hash01(pSeed * 4.7) * 26;
          const bend = (hash01(pSeed * 2.3) - 0.5) * 28;
          obstacles.push({
            worldX720: treeX + 18 + bend * s,
            radius720: 18 * s,
            kind: 'tree',
            isHardBarrier: false,
            treeScale,
            canopyYOffset720: propY720 - 2 - palmH * s,
            branchHalfWidth720: 20 * s,
            isPerchableTree: true,
            isSwingingCanopyTree: true,
          });
        }
      } else if (h1 > 0.35) {
        obstacles.push({
          worldX720: treeX,
          radius720: 40 * treeScale,
          kind: 'outcrop',
          isHardBarrier: true,
        });
      }
      if (h2 > 0.38) {
        const s = treeScale * 1.04;
        obstacles.push({
          worldX720: treeX + 125 - 6 * s,
          radius720: 22 * s,
          kind: 'tree',
          isHardBarrier: false,
          treeScale,
          canopyYOffset720: propY720 + 1 - 72 * s,
          branchHalfWidth720: 22 * s,
          isPerchableTree: true,
          isSwingingCanopyTree: true,
        });
      }
      continue;
    }

    if (biome === EnvironmentId.AFRICAN_SAVANNA) {
      if (h3 > 0.82) {
        const s = treeScale * 1.06;
        obstacles.push({
          worldX720: treeX + 8 * s,
          radius720: 18 * treeScale,
          kind: 'tree',
          isHardBarrier: false,
          treeScale,
          canopyYOffset720: propY720 - 76 * s,
          branchHalfWidth720: 20 * s,
          isPerchableTree: true,
          isSwingingCanopyTree: false,
        });
      } else if (h1 > 0.24) {
        const s = treeScale * 1.2;
        const lean = (hash01(treeSeed * 3.1) - 0.5) * 32;
        const trunkH = 148 + hash01(treeSeed * 7.9) * 40;
        const forkX = lean * 0.45;
        obstacles.push({
          worldX720: treeX + forkX * s,
          radius720: 22 * treeScale,
          kind: 'tree',
          isHardBarrier: false,
          treeScale,
          canopyYOffset720: propY720 - trunkH * 0.90 * s,
          branchHalfWidth720: 52 * s,
          isPerchableTree: true,
          isSwingingCanopyTree: true,
        });
      }
    } else if (biome === EnvironmentId.ANCIENT_FOREST) {
      if (h1 > 0.48) {
        const s = treeScale * 1.26;
        const lean = (hash01(treeSeed * 4.3) - 0.5) * 22;
        const trunkH = 154 + hash01(treeSeed * 9.1) * 36;
        obstacles.push({
          worldX720: treeX + lean * 0.4 * s,
          radius720: 26 * treeScale,
          kind: 'tree',
          isHardBarrier: false,
          treeScale,
          canopyYOffset720: propY720 - trunkH * 0.84 * s,
          branchHalfWidth720: 42 * s,
          isPerchableTree: true,
          isSwingingCanopyTree: true,
        });
      } else {
        const s = treeScale * 1.3;
        const lean = (hash01(treeSeed * 5.7) - 0.5) * 12;
        const hConifer = 182 + hash01(treeSeed * 11.3) * 46;
        obstacles.push({
          worldX720: treeX + lean * 0.7 * s,
          radius720: 26 * treeScale,
          kind: 'tree',
          isHardBarrier: false,
          treeScale,
          canopyYOffset720: propY720 - hConifer * 0.72 * s,
          branchHalfWidth720: 28 * s,
          isPerchableTree: true,
          isSwingingCanopyTree: true,
        });
      }
      if (h3 > 0.34) {
        const s2 = treeScale * 1.4;
        const tSeed2 = treeSeed + 7;
        const lean2 = (hash01(tSeed2 * 5.7) - 0.5) * 12;
        const hConifer2 = 182 + hash01(tSeed2 * 11.3) * 46;
        obstacles.push({
          worldX720: treeX + 150 + lean2 * 0.7 * s2,
          radius720: 26 * treeScale,
          kind: 'tree',
          isHardBarrier: false,
          treeScale,
          canopyYOffset720: propY720 + 2 - hConifer2 * 0.72 * s2,
          branchHalfWidth720: 28 * s2,
          isPerchableTree: true,
          isSwingingCanopyTree: true,
        });
      }
    } else if (biome === EnvironmentId.ROCKY_WILDERNESS) {
      if (h1 > 0.25) {
        obstacles.push({
          worldX720: treeX,
          radius720: 44 * treeScale,
          kind: 'outcrop',
          isHardBarrier: true,
        });
      }
      if (h3 > 0.68) {
        const s = treeScale * 0.94;
        obstacles.push({
          worldX720: treeX + 145 + 6 * s,
          radius720: 18 * treeScale,
          kind: 'tree',
          isHardBarrier: false,
          treeScale,
          canopyYOffset720: propY720 + 2 - 74 * s,
          branchHalfWidth720: 18 * s,
          isPerchableTree: true,
          isSwingingCanopyTree: false,
        });
      }
      if (custom?.hasTrees && h2 > 0.45) {
        const s = treeScale * 1.05;
        const tSeedC = treeSeed + 12;
        const hConifer = 182 + hash01(tSeedC * 11.3) * 46;
        obstacles.push({
          worldX720: treeX + 80,
          radius720: 20 * treeScale,
          kind: 'tree',
          isHardBarrier: false,
          treeScale,
          canopyYOffset720: propY720 - hConifer * 0.72 * s,
          branchHalfWidth720: 24 * s,
          isPerchableTree: true,
          isSwingingCanopyTree: true,
        });
      }
    } else if (biome === EnvironmentId.MOUNTAIN_LANDSCAPE) {
      if (h1 > 0.28) {
        const s = treeScale * 1.18;
        const lean = (hash01(treeSeed * 5.7) - 0.5) * 12;
        const hConifer = 182 + hash01(treeSeed * 11.3) * 46;
        obstacles.push({
          worldX720: treeX + lean * 0.7 * s,
          radius720: 22 * treeScale,
          kind: 'tree',
          isHardBarrier: false,
          treeScale,
          canopyYOffset720: propY720 - hConifer * 0.72 * s,
          branchHalfWidth720: 24 * s,
          isPerchableTree: true,
          isSwingingCanopyTree: true,
        });
      }
      if (h3 > 0.55) {
        obstacles.push({
          worldX720: treeX + 142,
          radius720: 38 * treeScale,
          kind: 'outcrop',
          isHardBarrier: true,
        });
      }
    } else if (biome === EnvironmentId.GRASSLANDS) {
      if (h1 > 0.68 && showTrees) {
        const s = treeScale * 1.06;
        const lean = (hash01(treeSeed * 4.3) - 0.5) * 22;
        const trunkH = 154 + hash01(treeSeed * 9.1) * 36;
        obstacles.push({
          worldX720: treeX + lean * 0.4 * s,
          radius720: 24 * treeScale,
          kind: 'tree',
          isHardBarrier: false,
          treeScale,
          canopyYOffset720: propY720 - trunkH * 0.84 * s,
          branchHalfWidth720: 36 * s,
          isPerchableTree: true,
          isSwingingCanopyTree: true,
        });
      }
    } else if (biome === EnvironmentId.DESERT) {
      if (h2 > 0.56) {
        obstacles.push({
          worldX720: treeX + 35,
          radius720: 46 * treeScale,
          kind: 'outcrop',
          isHardBarrier: true,
        });
      }
    } else if (biome === EnvironmentId.RIVER_VALLEY) {
      if (h1 > 0.42 && h2 > 0.45) {
        const s = treeScale * 1.05;
        const palmH = 118 + hash01(treeSeed * 4.7) * 26;
        const bend = (hash01(treeSeed * 2.3) - 0.5) * 28;
        obstacles.push({
          worldX720: treeX + 14 + bend * s,
          radius720: 18 * s,
          kind: 'tree',
          isHardBarrier: false,
          treeScale,
          canopyYOffset720: propY720 - 10 - palmH * s,
          branchHalfWidth720: 20 * s,
          isPerchableTree: true,
          isSwingingCanopyTree: true,
        });
      }
      if (h2 > 0.48) {
        const s = treeScale * 0.96;
        const tSeedR = treeSeed + 8;
        const lean = (hash01(tSeedR * 4.3) - 0.5) * 22;
        const trunkH = 154 + hash01(tSeedR * 9.1) * 36;
        obstacles.push({
          worldX720: treeX + 165 + lean * 0.4 * s,
          radius720: 22 * treeScale,
          kind: 'tree',
          isHardBarrier: false,
          treeScale,
          canopyYOffset720: propY720 - 12 - trunkH * 0.84 * s,
          branchHalfWidth720: 34 * s,
          isPerchableTree: true,
          isSwingingCanopyTree: true,
        });
      }
    } else if (biome === EnvironmentId.CAVE_SURROUNDINGS) {
      if (h2 > 0.34) {
        obstacles.push({
          worldX720: treeX + 40,
          radius720: 96 * treeScale,
          kind: 'cave',
          isHardBarrier: true,
        });
      } else if (h1 > 0.48) {
        obstacles.push({
          worldX720: treeX + 20,
          radius720: 40 * treeScale,
          kind: 'outcrop',
          isHardBarrier: true,
        });
      }
    } else if (biome === EnvironmentId.SNOWY_LANDSCAPE) {
      if (h1 > 0.5) {
        const s = treeScale * 1.04;
        const lean = (hash01(treeSeed * 5.7) - 0.5) * 12;
        const hConifer = 182 + hash01(treeSeed * 11.3) * 46;
        obstacles.push({
          worldX720: treeX + lean * 0.7 * s,
          radius720: 20 * treeScale,
          kind: 'tree',
          isHardBarrier: false,
          treeScale,
          canopyYOffset720: propY720 - hConifer * 0.72 * s,
          branchHalfWidth720: 22 * s,
          isPerchableTree: true,
          isSwingingCanopyTree: true,
        });
      } else if (h2 > 0.68) {
        const s = treeScale * 0.9;
        obstacles.push({
          worldX720: treeX + 40,
          radius720: 16 * s,
          kind: 'tree',
          isHardBarrier: false,
          treeScale,
          canopyYOffset720: propY720 + 1 - 74 * s,
          branchHalfWidth720: 16 * s,
          isPerchableTree: true,
          isSwingingCanopyTree: false,
        });
      }
    }
  }

  return obstacles;
}

export function getMidgroundTerrainYOffset720(
  worldX720: number,
  biome: EffectiveBiome,
  hasRiver: boolean,
  behavior: WildlifeBehavior,
  laneOffset720: number,
  isSubmerged = false
): number {
  if (hasRiver && (isSubmerged || behavior === 'drinking')) {
    return isSubmerged ? -15 : -22;
  }
  const slopeWave =
    biome === EnvironmentId.MOUNTAIN_LANDSCAPE || biome === EnvironmentId.ROCKY_WILDERNESS
      ? Math.sin(worldX720 * 0.0055) * 4.5
      : biome === EnvironmentId.DESERT
        ? Math.sin(worldX720 * 0.004) * 3.0
        : Math.sin(worldX720 * 0.0035) * 1.6;
  return -9 + laneOffset720 + slopeWave;
}

interface SimAgentDef {
  id: string;
  herdId: string;
  species: WildlifeSpecies;
  category: WildlifeCategory;
  audioGroup: WildlifeAudioGroup;
  layer: 'far' | 'mid' | 'trail' | 'canopy';
  initialWorldX720: number;
  baseLaneOffset720: number;
  canopyYOffset720: number;
  initialFacing: 1 | -1;
  cruiseSpeed720: number;
  heightScaleMul: number;
  hasHornsOrAntlers: boolean;
  coatVariant: number;
  radius720: number;
  stridePxPerCycle720: number;
  hasRiver: boolean;
  phaseOffset: number;
  allowRest: boolean;
  allowGraze: boolean;
  isSubmerged: boolean;
  isCanopy: boolean;
  birdState?: BirdRenderState;
  groupCount: number;
  activeStartSec: number;
  activeEndSec: number;
  anchoredTreeIdx?: number;
  isTreeJumper?: boolean;
  canopySkyBaseY720?: number;
  protagonistReaction: FacialExpression;
  sceneBiome: EffectiveBiome;
  sceneIdx: number;
  preferInitialGraze?: boolean;
}

interface SimAgentRuntime {
  def: SimAgentDef;
  x: number;
  vx: number;
  facing: 1 | -1;
  strideCycle: number;
  distanceTraveled: number;
  behavior: WildlifeBehavior;
  stateTimer: number;
  nextStateDur: number;
  roamSign: 1 | -1;
  cycleCount: number;
  trunkGesture: ElephantTrunkGesture;
  trunkLift: number;
  trunkReach: number;
  trunkCurl: number;
  earFlare: number;
  headLift: number;
  gestureTimer: number;
  gestureDur: number;
  gestureStep: number;
  vocalKind: MegafaunaVocalKind;
  vocalTimer: number;
  vocalDur: number;
  vocalCooldown: number;
  vocalEventId: number;
  wingPhase: number;
  birdState?: BirdRenderState;
  hopArc: number;
  canopyY720: number;
  anchoredTreeIdx?: number;
  leapActive: boolean;
  leapFromX: number;
  leapFromY: number;
  leapToX: number;
  leapToY: number;
  leapToTreeIdx?: number;
  leapElapsedSec: number;
  leapDurationSec: number;
  activated: boolean;
  retired: boolean;
}

interface BirdFlockDef {
  id: string;
  species: WildlifeSpecies;
  tier: 0 | 1 | 2;
  parallax: number;
  initialWorldX720: number;
  baseYFrac: number;
  vx720: number;
  scale: number;
  alpha: number;
  count: number;
  seed: number;
}

interface BirdFlockRuntime {
  def: BirdFlockDef;
  x: number;
  wingPhase: number;
}

interface ActiveAnimalSnapshot {
  defIdx: number;
  x: number;
  yOffset: number;
  facing: 1 | -1;
  speed: number;
  speedBlend: number;
  strideCycle: number;
  distanceTraveled: number;
  behavior: WildlifeBehavior;
  trunkGesture: ElephantTrunkGesture;
  trunkLift: number;
  trunkReach: number;
  trunkCurl: number;
  earFlare: number;
  headLift: number;
  vocalKind: MegafaunaVocalKind;
  vocalIntensity: number;
  vocalEventId: number;
  wingPhase: number;
  glideFactor: number;
  birdState?: BirdRenderState;
  isSubmerged: boolean;
  hopArc: number;
}

interface WildlifeStepSnapshot {
  t: number;
  animals: ActiveAnimalSnapshot[];
  birds: {
    x: number;
    yFrac: number;
    vx: number;
    wingPhase: number;
    glideFactor: number;
  }[];
}

interface CompiledWildlifeSimulation {
  signature: string;
  stepDt: number;
  totalDurationSec: number;
  animalDefs: SimAgentDef[];
  birdDefs: BirdFlockDef[];
  snapshots: WildlifeStepSnapshot[];
}

export function getWildlifeDepthScale(
  layer: 'far' | 'mid' | 'trail' | 'canopy',
  yOffset720: number,
  isSubmerged = false,
  isCanopy = false
): number {
  if (layer === 'far') return 0.155;
  if (layer === 'trail') return 0.86;
  if (layer === 'canopy' || isCanopy) return 0.62;
  if (isSubmerged) return 0.56;
  return clamp(0.60 - Math.max(0, -yOffset720) * 0.0078, 0.34, 0.58);
}

function getAnimalRadius720(
  species: WildlifeSpecies,
  heightScaleMul: number,
  layer: 'far' | 'mid' | 'trail' | 'canopy',
  yOffset720 = -12,
  isSubmerged = false
): number {
  const layerScale = getWildlifeDepthScale(layer, yOffset720, isSubmerged, layer === 'canopy');
  const womanH = 195 * (720 / 580);
  const h = womanH * heightScaleMul * layerScale;
  return isMegafaunaSpecies(species) ? h * 0.48 : Math.max(8, h * 0.48);
}

function pickSkyBirdSpecies(
  biome: EffectiveBiome,
  region: WorldRegion | undefined,
  seed: number
): WildlifeSpecies {
  const r = hash01(seed * 7.3 + 2.9);
  if (region === 'south_america_andes') {
    const pool: WildlifeSpecies[] = ['andean_condor', 'eagle', 'hawk', 'falcon', 'ibis'];
    return pool[Math.floor(r * pool.length) % pool.length];
  }
  if (region === 'south_america_amazon') {
    const pool: WildlifeSpecies[] = ['macaw', 'parrot', 'eagle', 'heron', 'ibis', 'kingfisher', 'swallow'];
    return pool[Math.floor(r * pool.length) % pool.length];
  }
  if (region === 'north_africa_nile') {
    const pool: WildlifeSpecies[] = ['ibis', 'heron', 'egret', 'flamingo', 'falcon', 'eagle', 'swallow', 'bee_eater'];
    return pool[Math.floor(r * pool.length) % pool.length];
  }
  if (region === 'middle_east') {
    const pool: WildlifeSpecies[] = ['dove', 'swallow', 'stork', 'egret', 'crane', 'heron', 'bee_eater', 'eagle', 'hawk', 'falcon', 'vulture', 'pigeon'];
    return pool[Math.floor(r * pool.length) % pool.length];
  }
  if (region === 'arctic') {
    const pool: WildlifeSpecies[] = ['owl', 'eagle', 'crow'];
    return pool[Math.floor(r * pool.length) % pool.length];
  }
  if (region === 'europe' || region === 'central_north_asia' || region === 'north_america') {
    const pool: WildlifeSpecies[] = ['eagle', 'hawk', 'falcon', 'owl', 'crow', 'crane', 'heron', 'swallow'];
    return pool[Math.floor(r * pool.length) % pool.length];
  }
  if (region === 'south_east_asia') {
    const pool: WildlifeSpecies[] = ['hornbill', 'eagle', 'heron', 'egret', 'kingfisher', 'parrot', 'swallow'];
    return pool[Math.floor(r * pool.length) % pool.length];
  }
  if (biome === EnvironmentId.AFRICAN_SAVANNA || biome === EnvironmentId.GRASSLANDS) {
    const pool: WildlifeSpecies[] = ['dove', 'swallow', 'stork', 'egret', 'crane', 'hawk', 'bee_eater', 'eagle', 'vulture', 'crow'];
    return pool[Math.floor(r * pool.length) % pool.length];
  }
  if (biome === EnvironmentId.ANCIENT_FOREST || biome === EnvironmentId.RIVER_VALLEY || biome === EnvironmentId.CAVE_SURROUNDINGS) {
    const pool: WildlifeSpecies[] = ['stork', 'heron', 'egret', 'crane', 'kingfisher', 'swallow', 'bee_eater', 'dove', 'eagle', 'hawk'];
    return pool[Math.floor(r * pool.length) % pool.length];
  }
  if (biome === EnvironmentId.DESERT || biome === EnvironmentId.ROCKY_WILDERNESS || biome === EnvironmentId.MOUNTAIN_LANDSCAPE) {
    const pool: WildlifeSpecies[] = ['falcon', 'vulture', 'eagle', 'hawk', 'crow', 'swallow', 'dove'];
    return pool[Math.floor(r * pool.length) % pool.length];
  }
  return r > 0.55 ? 'owl' : r > 0.25 ? 'eagle' : 'crow';
}

interface SceneSimWindow {
  sceneIdx: number;
  scene: SceneConfig;
  startSec: number;
  endSec: number;
  biome: EffectiveBiome;
  region?: WorldRegion;
  era?: HistoricalEra;
  hasRiver: boolean;
  hasTrees: boolean;
  compatibleAll: ReturnType<typeof getCompatibleSpeciesForScene>;
  midObstacles: MidgroundObstacleCircle[];
  treeAnchors: MidgroundObstacleCircle[];
  perchTrees: MidgroundObstacleCircle[];
  swingTrees: MidgroundObstacleCircle[];
}

function buildSceneSimWindows(
  scenes: SceneConfig[],
  midExtentMin: number,
  midExtentMax: number
): SceneSimWindow[] {
  const windows: SceneSimWindow[] = [];
  let cursor = 0;
  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    const startSec = cursor;
    const endSec = cursor + s.durationSec;
    cursor = endSec;

    const biome = resolveEffectiveBiome(s.environment, s.customProfile);
    const region = s.regionProfile?.region ?? 'middle_east';
    const era = s.regionProfile?.era ?? 'ancient_historic';
    const waterType = s.regionProfile?.waterFeature;
    const hasRiver =
      biome === EnvironmentId.RIVER_VALLEY ||
      Boolean(s.customProfile?.hasRiver) ||
      (waterType !== undefined && waterType !== 'none');
    const vegStyle =
      s.regionProfile?.vegetationStyle ??
      (biome === EnvironmentId.SNOWY_LANDSCAPE ? undefined : 'mediterranean_olive');

    const midObstacles = getMidgroundObstacleCircles(
      midExtentMin,
      midExtentMax,
      biome,
      s.worldSeed,
      s.customProfile,
      vegStyle,
      s.characterScale
    );
    const treeAnchors = midObstacles.filter((o) => o.kind === 'tree');
    const perchTrees = treeAnchors.filter((o) => o.isPerchableTree !== false);
    const swingTrees = treeAnchors.filter((o) => o.isSwingingCanopyTree !== false && o.isPerchableTree !== false);
    const hasTrees = perchTrees.length > 0;

    const compatibleAll = getCompatibleSpeciesForScene({
      biome,
      region,
      era,
      timeOfDay: s.timeOfDay,
      hasRiver,
      customDesc: s.customProfile?.label ?? '',
      allowedSpecies: s.regionProfile?.allowedSpecies,
    });

    windows.push({
      sceneIdx: i,
      scene: s,
      startSec,
      endSec,
      biome,
      region,
      era,
      hasRiver,
      hasTrees,
      compatibleAll,
      midObstacles,
      treeAnchors,
      perchTrees,
      swingTrees,
    });
  }
  return windows;
}

function findWindowAtSec(windows: SceneSimWindow[], tSec: number): SceneSimWindow {
  for (let i = 0; i < windows.length; i++) {
    if (tSec <= windows[i].endSec || i === windows.length - 1) {
      return windows[i];
    }
  }
  return windows[0];
}

function chooseLayerForSpec(
  spec: ReturnType<typeof getSpeciesSpec>,
  hasRiver: boolean,
  hasPerchTrees: boolean,
  hasSwingTrees: boolean,
  h: number
): 'mid' | 'trail' | 'canopy' {
  if (spec.archetype === 'bat') {
    return 'canopy';
  }
  if (spec.niches.includes('canopy')) {
    if (spec.category === 'primate') {
      if (hasSwingTrees && (h > 0.35 || !spec.niches.includes('plain'))) {
        return 'canopy';
      }
      return spec.niches.includes('trail') && h > 0.6 ? 'trail' : 'mid';
    }
    if (spec.category === 'bird') {
      // Aerial birds fly smoothly in sky/canopy layer even in open steppes; tree-perchers sit on real trees when available
      if (spec.niches.includes('sky') || hasPerchTrees) {
        if (h > 0.38 || !spec.niches.includes('plain')) {
          return 'canopy';
        }
      }
    } else if (hasPerchTrees && (h > 0.42 || !spec.niches.includes('plain'))) {
      return 'canopy';
    }
  }
  if ((spec.niches.includes('water') || spec.niches.includes('riverbank')) && hasRiver && !spec.niches.includes('plain')) {
    return 'mid';
  }
  if (spec.category === 'insect' || (spec.niches.includes('trail') && (h > 0.48 || spec.category === 'reptile_amphibian' || spec.category === 'small_mammal'))) {
    return 'trail';
  }
  return 'mid';
}

/**
 * Progressive Encounter Director:
 * Schedules diverse, non-repeating wildlife encounters matched strictly to each scene's
 * historical era, geographic region, and habitat along the complete documentary journey.
 */
const VIEWPORT_LEFT_720 = -460;
const VIEWPORT_RIGHT_720 = 1740;
const ENTRY_LEFT_720 = -150;
const ENTRY_RIGHT_720 = 1430;

function isScreenXOffscreen(sx720: number): boolean {
  return sx720 < VIEWPORT_LEFT_720 || sx720 > VIEWPORT_RIGHT_720;
}

function isTreeJumperSpecies(species: WildlifeSpecies, category: WildlifeCategory): boolean {
  if (species === 'gorilla') return false;
  return category === 'primate' || species === 'squirrel' || species === 'genet';
}

/**
 * Progressive Encounter Director:
 * Schedules diverse, non-repeating wildlife encounters matched strictly to each scene's
 * historical era, geographic region, and habitat along the complete documentary journey.
 */
function buildBiomeAgents(
  scenes: SceneConfig[],
  totalDurationSec: number
): {
  animals: SimAgentDef[];
  birds: BirdFlockDef[];
  sceneWindows: SceneSimWindow[];
  scrollByStep: Float64Array;
  stepDt: number;
} {
  const primary = scenes[0];
  const seed = primary.worldSeed;
  const dirMul = primary.direction === WalkDirection.LEFT ? -1 : 1;

  const stepDt = 0.25;
  const numSteps = Math.max(1, Math.ceil(totalDurationSec / stepDt));
  const scrollByStep = new Float64Array(numSteps + 1);
  for (let step = 0; step <= numSteps; step++) {
    const tStep = Math.min(totalDurationSec, step * stepDt);
    const { behavior, activeScene } = resolveTimelineBehavior(scenes, tStep);
    const sDir = activeScene.direction === WalkDirection.LEFT ? -1 : 1;
    scrollByStep[step] = behavior.distanceUnits * WORLD_PX_PER_UNIT_720 * activeScene.characterScale * sDir;
  }

  const getScroll720 = (tSec: number): number => {
    const t = clamp(tSec, 0, totalDurationSec);
    const idx0 = Math.min(numSteps, Math.max(0, Math.floor(t / stepDt)));
    const idx1 = Math.min(numSteps, idx0 + 1);
    const frac = idx1 > idx0 ? clamp((t - idx0 * stepDt) / stepDt, 0, 1) : 0;
    return scrollByStep[idx0] + (scrollByStep[idx1] - scrollByStep[idx0]) * frac;
  };

  const getScreenX = (worldX720: number, layer: 'far' | 'mid' | 'trail' | 'canopy', tSec: number): number => {
    const p = layer === 'far' ? 0.26 : layer === 'trail' ? 1.0 : 0.62;
    return worldX720 - getScroll720(tSec) * p;
  };

  const getCameraVel720 = (tSec: number): number => {
    const tA = Math.max(0, tSec - 0.5);
    const tB = Math.min(totalDurationSec, tSec + 0.5);
    const dt = Math.max(0.25, tB - tA);
    return (getScroll720(tB) - getScroll720(tA)) / dt;
  };

  let minScroll720 = 0;
  let maxScroll720 = 0;
  for (let i = 0; i <= numSteps; i++) {
    if (scrollByStep[i] < minScroll720) minScroll720 = scrollByStep[i];
    if (scrollByStep[i] > maxScroll720) maxScroll720 = scrollByStep[i];
  }

  const farExtentMin = Math.min(-900, minScroll720 * 0.26 - 1100);
  const farExtentMax = Math.max(2400, maxScroll720 * 0.26 + 2400);

  const midExtentMin = Math.min(-1400, minScroll720 - 1600);
  const midExtentMax = Math.max(2800, maxScroll720 + 2800);
  const sceneWindows = buildSceneSimWindows(scenes, midExtentMin, midExtentMax);

  const womanH720 = 195 * (720 / 580) * primary.characterScale;
  const animals: SimAgentDef[] = [];

  const pushAgent = (opts: {
    id: string;
    herdId: string;
    species: WildlifeSpecies;
    layer: 'far' | 'mid' | 'trail' | 'canopy';
    worldX720: number;
    laneOffset720: number;
    canopyYOffset720?: number;
    canopySkyBaseY720?: number;
    anchoredTreeIdx?: number;
    isTreeJumper?: boolean;
    facing: 1 | -1;
    heightScaleMul?: number;
    hasHornsOrAntlers?: boolean;
    coatVariant: number;
    agentSeed: number;
    hasRiver: boolean;
    sceneBiome: EffectiveBiome;
    sceneIdx: number;
    isSubmerged?: boolean;
    birdState?: BirdRenderState;
    activeStartSec: number;
    activeEndSec: number;
    preferInitialGraze?: boolean;
  }) => {
    const spec = getSpeciesSpec(opts.species);
    const estYOffset =
      opts.layer === 'far'
        ? opts.laneOffset720 - 9
        : opts.layer === 'mid'
          ? opts.isSubmerged
            ? -15
            : -9 + opts.laneOffset720
          : opts.laneOffset720;
    const depthScale = getWildlifeDepthScale(
      opts.layer,
      estYOffset,
      Boolean(opts.isSubmerged),
      opts.layer === 'canopy'
    );
    const hMul = opts.heightScaleMul ?? spec.heightScaleMul;
    const hasHorns = opts.hasHornsOrAntlers ?? (spec.hornStyle !== 'none');
    const targetH720 = womanH720 * hMul * depthScale;
    const layerSpeedMul = opts.layer === 'far' ? 0.28 : opts.layer === 'trail' ? 1.05 : clamp(depthScale / 0.62, 0.62, 1.0);
    const jitter = 0.86 + hash01(opts.agentSeed + 19.1) * 0.28;

    animals.push({
      id: opts.id,
      herdId: opts.herdId,
      species: opts.species,
      category: spec.category,
      audioGroup: spec.audioGroup,
      layer: opts.layer,
      initialWorldX720: opts.worldX720,
      baseLaneOffset720: opts.laneOffset720,
      canopyYOffset720: opts.canopyYOffset720 ?? 0,
      canopySkyBaseY720: opts.canopySkyBaseY720,
      anchoredTreeIdx: opts.anchoredTreeIdx,
      isTreeJumper: opts.isTreeJumper,
      initialFacing: opts.facing,
      cruiseSpeed720: spec.cruiseSpeed720 * jitter * layerSpeedMul,
      heightScaleMul: hMul,
      hasHornsOrAntlers: hasHorns,
      coatVariant: opts.coatVariant,
      radius720: getAnimalRadius720(opts.species, hMul, opts.layer, estYOffset, Boolean(opts.isSubmerged)),
      stridePxPerCycle720: getWildlifeStridePxPerCycle(opts.species, targetH720, hasHorns),
      hasRiver: opts.hasRiver,
      phaseOffset: hash01(opts.agentSeed * 3.3),
      allowRest: spec.allowRest,
      allowGraze: spec.allowGraze,
      isSubmerged: Boolean(opts.isSubmerged),
      isCanopy: opts.layer === 'canopy',
      birdState: opts.birdState,
      groupCount: spec.category === 'insect' ? spec.groupMin : 1,
      activeStartSec: opts.activeStartSec,
      activeEndSec: opts.activeEndSec,
      protagonistReaction: spec.reaction,
      sceneBiome: opts.sceneBiome,
      sceneIdx: opts.sceneIdx,
      preferInitialGraze: opts.preferInitialGraze,
    });
  };

  // Locked one-way direction for all elephants & prehistoric elephant relatives
  const megaMidFacing: 1 | -1 = hash01(seed * 0.61 + 4.3) > 0.42 ? 1 : -1;
  const megaFarFacing: 1 | -1 = hash01(seed * 0.79 + 8.1) > 0.42 ? 1 : -1;

  // 1. Progressive Timeline Encounter Beats (matched to active scene at tBeat)
  const beatSpacing = totalDurationSec <= 90 ? 6.5 : totalDurationSec <= 300 ? 7.0 : 7.2;
  const numBeats = Math.max(5, Math.floor(totalDurationSec / beatSpacing));
  const recentSpecies: WildlifeSpecies[] = [];

  const categoryCycle: WildlifeCategory[][] = [
    ['megafauna', 'ungulate'],
    ['bird'],
    ['ungulate', 'primate'],
    ['reptile_amphibian', 'insect'],
    ['predator', 'small_mammal'],
    ['bird', 'ungulate'],
  ];

  for (let b = 0; b < numBeats; b++) {
    let tBeat = clamp(((b + 0.38) / numBeats) * totalDurationSec, 1.5, Math.max(2, totalDurationSec - 3));
    if (b === 0 && totalDurationSec > 60) {
      // Keep the opening 4s doubt at the red-fruit tree focused & uncluttered, then bring first encounter in as she walks on
      tBeat = Math.max(tBeat, 7.5);
    }
    const win = findWindowAtSec(sceneWindows, tBeat);
    const compatibleAll = win.compatibleAll;
    if (compatibleAll.length === 0) continue;

    // Avoid scheduling a brand-new beat right before a biome cut to another scene
    if (win.sceneIdx < sceneWindows.length - 1 && win.endSec - win.startSec > 10) {
      tBeat = Math.min(tBeat, win.endSec - 4.5);
    }

    const bSeed = win.scene.worldSeed * 0.41 + b * 37.91 + 13.7;
    const sceneDirMul = (win.scene.direction === WalkDirection.LEFT ? -1 : 1) as 1 | -1;

    const preferredCats = categoryCycle[b % categoryCycle.length];
    let candidates = compatibleAll.filter(
      (s) =>
        preferredCats.includes(s.category) &&
        !recentSpecies.includes(s.id) &&
        !s.niches.every((n) => n === 'far_herd')
    );
    if (candidates.length === 0) {
      candidates = compatibleAll.filter((s) => !recentSpecies.includes(s.id));
    }
    if (candidates.length === 0) {
      candidates = compatibleAll;
    }

    let weightSum = 0;
    for (const c of candidates) weightSum += c.encounterWeight;
    let roll = hash01(bSeed + 4.2) * weightSum;
    let chosen = candidates[0];
    for (const c of candidates) {
      roll -= c.encounterWeight;
      if (roll <= 0) {
        chosen = c;
        break;
      }
    }

    recentSpecies.push(chosen.id);
    if (recentSpecies.length > Math.min(18, Math.max(4, Math.floor(compatibleAll.length * 0.65)))) {
      recentSpecies.shift();
    }

    let layer = chooseLayerForSpec(
      chosen,
      win.hasRiver,
      win.perchTrees.length > 0,
      win.swingTrees.length > 0,
      hash01(bSeed + 8.3)
    );
    const mega = Boolean(chosen.isMegafauna);

    const isSubmerged =
      Boolean(chosen.needsWater) &&
      win.hasRiver &&
      (chosen.id === 'hippopotamus' || chosen.id === 'crocodile' || chosen.id === 'forest_crocodile' || chosen.id === 'caiman') &&
      hash01(bSeed + 22.9) > 0.32;

    let birdState: BirdRenderState | undefined;
    if (chosen.category === 'bird') {
      if (isSubmerged || (chosen.archetype === 'wader' && win.hasRiver && hash01(bSeed + 27.1) > 0.35)) {
        birdState = 'wading';
        layer = 'mid';
      } else if (chosen.archetype === 'ratite' || chosen.archetype === 'ground_bird' || chosen.id === 'secretary_bird') {
        birdState = 'walking';
        if (layer === 'canopy') layer = 'mid';
      } else if (layer === 'canopy') {
        if (win.perchTrees.length > 0 && hash01(bSeed + 31.3) > 0.44) {
          birdState = 'perched';
        } else if (chosen.archetype === 'swallow_swift' || chosen.id === 'bee_eater') {
          birdState = hash01(bSeed + 33.7) > 0.45 ? 'swooping_insect' : 'flying';
        } else {
          birdState = 'flying';
        }
      } else {
        // Birds on ground mid/trail layer strictly walk (or fly in canopy layer)
        if (hash01(bSeed + 35.1) > 0.45) {
          layer = 'canopy';
          birdState = chosen.archetype === 'swallow_swift' || chosen.id === 'bee_eater' ? 'swooping_insect' : 'flying';
        } else {
          birdState = 'walking';
        }
      }
    }

    // Never place stationary canopy creatures without a real perchable tree
    const wantsTreeAnchor =
      layer === 'canopy' &&
      chosen.id !== 'bat' &&
      birdState !== 'flying' &&
      birdState !== 'swooping_insect';
    if (wantsTreeAnchor && win.perchTrees.length === 0) {
      layer = chosen.category === 'insect' ? 'trail' : 'mid';
      if (birdState === 'perched') birdState = 'walking';
    }

    const isTreeJumper =
      layer === 'canopy' &&
      isTreeJumperSpecies(chosen.id, chosen.category) &&
      win.swingTrees.length > 0;

    const parallax = layer === 'trail' ? 1.0 : 0.62;
    const camPlaneVel = getCameraVel720(tBeat) * parallax;
    const earlyFrameZero = win.sceneIdx === 0 && tBeat < 7.0;

    const spanCount =
      chosen.groupMin === chosen.groupMax
        ? chosen.groupMin
        : chosen.groupMin + Math.floor(hash01(bSeed + 41.2) * (chosen.groupMax - chosen.groupMin + 1));
    const agentGroupCount = chosen.category === 'insect' ? 1 : Math.min(3, spanCount);

    let facing: 1 | -1 = mega
      ? megaMidFacing
      : hash01(bSeed + 19.4) > 0.45
        ? sceneDirMul
        : ((-sceneDirMul) as 1 | -1);

    let activeStartSec = 0;
    let activeEndSec = Math.min(totalDurationSec, tBeat + (mega ? 16 : 14));
    let baseSpawnX720 = 640 + getScroll720(tBeat) * parallax;
    let anchoredTreeIndices: number[] = [];
    let memberWorldX720: number[] = [];
    let memberCanopyY720: number[] = [];
    let canopySkyBaseY720: number | undefined;

    if (wantsTreeAnchor) {
      // Branch-anchored primate, canopy mammal/reptile, or perched bird
      const poolTrees = isTreeJumper ? win.swingTrees : win.perchTrees;
      const desiredCenterAtBeat = 640 + getScroll720(tBeat) * 0.62 + sceneDirMul * (80 + (hash01(bSeed + 12.1) - 0.5) * 180);

      let chosenTree: MidgroundObstacleCircle | null = null;
      let chosenTreeIdx = -1;
      let chosenStartSec = win.startSec;

      // Sort candidate trees by closeness to desired beat world position
      const rankedTrees = poolTrees
        .map((tree) => ({
          tree,
          treeAnchorIdx: win.treeAnchors.indexOf(tree),
          dist: Math.abs(tree.worldX720 - desiredCenterAtBeat),
        }))
        .filter((entry) => entry.treeAnchorIdx >= 0)
        .sort((a, b2) => a.dist - b2.dist);

      if (earlyFrameZero && rankedTrees.length > 0) {
        chosenTree = rankedTrees[0].tree;
        chosenTreeIdx = rankedTrees[0].treeAnchorIdx;
        chosenStartSec = 0;
      } else {
        for (const cand of rankedTrees) {
          // Find a start time tEnter in [win.startSec, tBeat - 1] when this tree is strictly off-screen
          const earliest = win.startSec;
          const sxAtEarliest = getScreenX(cand.tree.worldX720, 'canopy', earliest);
          if (isScreenXOffscreen(sxAtEarliest) && Math.abs(sxAtEarliest) > 480) {
            // Walk forward from earliest toward tBeat - 1.5 while staying off-screen
            let bestT = earliest;
            const probeLimit = Math.max(earliest, tBeat - 1.5);
            for (let tp = earliest; tp <= probeLimit; tp += 0.5) {
              const sxp = getScreenX(cand.tree.worldX720, 'canopy', tp);
              if (sxp < VIEWPORT_LEFT_720 - 50 || sxp > VIEWPORT_RIGHT_720 + 50) {
                bestT = tp;
              } else {
                break;
              }
            }
            chosenTree = cand.tree;
            chosenTreeIdx = cand.treeAnchorIdx;
            chosenStartSec = bestT;
            break;
          }
        }
      }

      if (chosenTree && chosenTreeIdx >= 0) {
        activeStartSec = chosenStartSec;
        activeEndSec = Math.min(totalDurationSec, Math.max(activeStartSec + 16, tBeat + 13));

        for (let k = 0; k < agentGroupCount; k++) {
          const memberSeed = bSeed + k * 5.71;
          let tObj = chosenTree;
          let tIdx = chosenTreeIdx;
          if (k > 0 && poolTrees.length > 1) {
            // Put partner on next adjacent tree along travel path if close enough, or share branch cleanly
            const alt = poolTrees.find(
              (o) =>
                o !== chosenTree &&
                Math.abs(o.worldX720 - chosenTree!.worldX720) >= 60 &&
                Math.abs(o.worldX720 - chosenTree!.worldX720) <= 460 &&
                (earlyFrameZero || isScreenXOffscreen(getScreenX(o.worldX720, 'canopy', activeStartSec)))
            );
            if (alt) {
              const altIdx = win.treeAnchors.indexOf(alt);
              if (altIdx >= 0) {
                tObj = alt;
                tIdx = altIdx;
              }
            }
          }
          const branchHalf = (tObj.branchHalfWidth720 ?? 34) * 0.52;
          const branchOffset = (hash01(memberSeed + 2.7) - 0.5) * 2 * branchHalf;
          anchoredTreeIndices.push(tIdx);
          memberWorldX720.push(tObj.worldX720 + branchOffset);
          memberCanopyY720.push(
            (tObj.canopyYOffset720 ?? -125) +
              (birdState === 'perched' ? -2 : 0) +
              (k > 0 && tIdx === chosenTreeIdx ? (k % 2 === 0 ? -4 : 3) : 0)
          );
        }
      } else {
        // Fallback safely onto ground layer if no offscreen tree was reachable
        layer = 'mid';
        if (birdState === 'perched') birdState = 'walking';
      }
    }

    let preferInitialGraze = false;
    if (layer === 'canopy' && !wantsTreeAnchor) {
      // Flying birds & bats: strictly high airborne layer, brisk aerial motion outpacing camera scroll, off-screen entry
      const flySpeed = Math.max(92, chosen.cruiseSpeed720 * 1.45);
      const canOvertake = flySpeed > Math.abs(camPlaneVel) + 28;
      const overtake = !earlyFrameZero && canOvertake && hash01(bSeed + 14.3) < 0.36;
      const enterFromRight = overtake ? sceneDirMul < 0 : sceneDirMul > 0;
      facing = enterFromRight ? -1 : 1;
      canopySkyBaseY720 = -(102 + hash01(bSeed + 31.1) * 96);

      if (earlyFrameZero) {
        activeStartSec = 0;
        baseSpawnX720 = 640 + getScroll720(0) * 0.62 + sceneDirMul * (120 + hash01(bSeed + 15.6) * 280);
      } else {
        activeStartSec = clamp(tBeat - (overtake ? 9.0 : 7.5), win.startSec, Math.max(win.startSec, tBeat - 1.5));
        const edgeX = enterFromRight ? ENTRY_RIGHT_720 : ENTRY_LEFT_720;
        baseSpawnX720 = edgeX + getScroll720(activeStartSec) * 0.62;
      }
      activeEndSec = Math.min(totalDurationSec, Math.max(activeStartSec + 22, tBeat + 16));

      for (let k = 0; k < agentGroupCount; k++) {
        const memberSeed = bSeed + k * 5.71;
        // Trailing members follow BEHIND the entry edge so all start off-screen
        const stepAway = enterFromRight ? k * 48 : -k * 48;
        memberWorldX720.push(baseSpawnX720 + stepAway);
        memberCanopyY720.push(canopySkyBaseY720 + (k - (agentGroupCount - 1) * 0.5) * 14);
        if (k === 0 && hash01(memberSeed) < 0) memberWorldX720[0] += 0;
      }
    } else if (layer === 'mid' || layer === 'trail') {
      // Ground & river encounters
      const groundSpeed = chosen.cruiseSpeed720;
      const canOvertake =
        !isSubmerged &&
        birdState !== 'wading' &&
        groundSpeed > Math.abs(camPlaneVel) + 28;
      const overtake = !earlyFrameZero && canOvertake && hash01(bSeed + 12.1) < 0.28;
      const enterFromRight = overtake ? sceneDirMul < 0 : sceneDirMul > 0;

      if (!mega) {
        if (overtake) {
          facing = enterFromRight ? -1 : 1;
        } else if (chosen.allowGraze && hash01(bSeed + 19.4) > 0.45) {
          // Grazing herd ahead: stay calm in-place so the woman walks right past them
          preferInitialGraze = true;
          facing = (hash01(bSeed + 21.7) > 0.5 ? 1 : -1) as 1 | -1;
        } else {
          // Cross-path walker entering from ahead walks toward & past the woman
          facing = enterFromRight ? -1 : 1;
        }
      } else if (!overtake && facing === sceneDirMul && chosen.allowGraze) {
        // Megafauna heading in the same travel direction calmly graze/browse so the woman passes them cleanly
        preferInitialGraze = true;
      }

      if (earlyFrameZero) {
        activeStartSec = 0;
        const farClearance = mega ? 290 : chosen.category === 'ungulate' || chosen.category === 'predator' ? 245 : 210;
        baseSpawnX720 =
          640 +
          getScroll720(0) * parallax +
          sceneDirMul * (farClearance + hash01(bSeed + 15.6) * 240);
      } else {
        activeStartSec = clamp(
          tBeat - (overtake ? 9.5 : 8.5),
          win.startSec,
          Math.max(win.startSec, tBeat - 1.5)
        );
        const edgeX = enterFromRight ? ENTRY_RIGHT_720 : ENTRY_LEFT_720;
        baseSpawnX720 = edgeX + getScroll720(activeStartSec) * parallax;
      }
      activeEndSec = Math.min(totalDurationSec, Math.max(activeStartSec + (mega ? 34 : 28), tBeat + (mega ? 24 : 20)));

      const spacing =
        mega
          ? 240
          : chosen.category === 'bird'
            ? 44
            : chosen.category === 'small_mammal'
              ? 36
              : 105;

      for (let k = 0; k < agentGroupCount; k++) {
        // Group members spaced further into off-screen on entry so zero pop-in happens
        const outDir = earlyFrameZero ? (mega ? -megaMidFacing : 1) : (enterFromRight ? 1 : -1);
        memberWorldX720.push(baseSpawnX720 + outDir * spacing * k);
        memberCanopyY720.push(0);
      }
    }

    const herdId = `enc_${b}_${chosen.id}`;
    for (let k = 0; k < agentGroupCount; k++) {
      const memberSeed = bSeed + k * 5.71;
      const laneOffset =
        layer === 'trail'
          ? 8 + hash01(memberSeed + 2.3) * 14
          : mega || chosen.id === 'giraffe'
            ? -21 - hash01(memberSeed + 4.9) * 8
            : chosen.category === 'ungulate' || chosen.category === 'predator' || chosen.archetype === 'ratite'
              ? -12 - hash01(memberSeed + 4.9) * 8
              : -6 - hash01(memberSeed + 4.9) * 6;

      pushAgent({
        id: `${herdId}_${k}`,
        herdId,
        species: chosen.id,
        layer,
        worldX720: memberWorldX720[k] ?? baseSpawnX720,
        laneOffset720: laneOffset,
        canopyYOffset720: memberCanopyY720[k] ?? 0,
        canopySkyBaseY720,
        anchoredTreeIdx: anchoredTreeIndices[k],
        isTreeJumper: isTreeJumper && anchoredTreeIndices[k] !== undefined,
        facing,
        heightScaleMul:
          k === 1 && chosen.isMegafauna
            ? chosen.heightScaleMul * 0.65
            : chosen.heightScaleMul * (k > 0 ? 0.9 : 1.0),
        hasHornsOrAntlers: chosen.hornStyle !== 'none' && (k === 0 || hash01(memberSeed) > 0.35),
        coatVariant: hash01(memberSeed * 2.1),
        agentSeed: memberSeed,
        hasRiver: win.hasRiver,
        sceneBiome: win.biome,
        sceneIdx: win.sceneIdx,
        isSubmerged: isSubmerged && k === 0,
        birdState,
        activeStartSec,
        activeEndSec,
        preferInitialGraze,
      });
    }

    const hasEgretInScene = compatibleAll.some((s) => s.id === 'egret');
    if (
      hasEgretInScene &&
      layer === 'mid' &&
      (chosen.id === 'sheep' ||
        chosen.id === 'goat' ||
        chosen.id === 'donkey' ||
        chosen.id === 'african_buffalo' ||
        chosen.id === 'elephant' ||
        chosen.id === 'rhinoceros') &&
      b % 2 === 0
    ) {
      const leadX = memberWorldX720[0] ?? baseSpawnX720;
      const awaySign = earlyFrameZero ? -facing : getScreenX(leadX, 'mid', activeStartSec) >= 640 ? 1 : -1;
      pushAgent({
        id: `${herdId}_egret`,
        herdId: `${herdId}_sym`,
        species: 'egret',
        layer: 'mid',
        worldX720: leadX + awaySign * 56,
        laneOffset720: 4,
        facing,
        coatVariant: 0.5,
        agentSeed: bSeed + 91.2,
        hasRiver: win.hasRiver,
        sceneBiome: win.biome,
        sceneIdx: win.sceneIdx,
        birdState: 'walking',
        activeStartSec,
        activeEndSec,
      });
    } else if (b % 3 === 1 && chosen.category !== 'insect' && win.region !== 'arctic') {
      const compatibleInsects = compatibleAll.filter((s) => s.category === 'insect');
      const microId: WildlifeSpecies | null =
        (win.scene.timeOfDay === 'dusk' || win.scene.timeOfDay === 'firelight' || win.scene.timeOfDay === 'dawn') &&
        compatibleInsects.some((s) => s.id === 'firefly')
          ? 'firefly'
          : win.hasRiver && b % 2 === 1 && compatibleInsects.some((s) => s.id === 'dragonfly')
            ? 'dragonfly'
            : compatibleInsects.some((s) => s.id === 'butterfly')
              ? 'butterfly'
              : compatibleInsects[0]?.id ?? null;

      if (microId) {
        const microStart = earlyFrameZero
          ? 0
          : clamp(tBeat - 7.5, win.startSec, Math.max(win.startSec, tBeat - 1.5));
        const microEdgeX = sceneDirMul > 0 ? VIEWPORT_RIGHT_720 + 60 : VIEWPORT_LEFT_720 - 60;
        const microX = earlyFrameZero
          ? 640 + getScroll720(0) + sceneDirMul * (95 + hash01(bSeed + 73) * 140)
          : microEdgeX + getScroll720(microStart);
        pushAgent({
          id: `${herdId}_micro`,
          herdId: `${herdId}_micro`,
          species: microId,
          layer: 'trail',
          worldX720: microX,
          laneOffset720: -18 - hash01(bSeed + 77) * 28,
          facing: (hash01(bSeed + 79) > 0.5 ? 1 : -1) as 1 | -1,
          coatVariant: 0.5,
          agentSeed: bSeed + 83.4,
          hasRiver: win.hasRiver,
          sceneBiome: win.biome,
          sceneIdx: win.sceneIdx,
          activeStartSec: microStart,
          activeEndSec: Math.min(totalDurationSec, Math.max(microStart + 18, tBeat + 12)),
        });
      }
    }
  }

  // 2. Far distant horizon herds grouped across contiguous same-biome spans so distant savannah wildlife remains continuously visible
  interface FarBiomeSpan {
    biome: EffectiveBiome;
    startSec: number;
    endSec: number;
    windows: SceneSimWindow[];
  }
  const farSpans: FarBiomeSpan[] = [];
  for (const win of sceneWindows) {
    const prev = farSpans[farSpans.length - 1];
    if (prev && prev.biome === win.biome) {
      prev.endSec = win.endSec;
      prev.windows.push(win);
    } else {
      farSpans.push({
        biome: win.biome,
        startSec: win.startSec,
        endSec: win.endSec,
        windows: [win],
      });
    }
  }

  const farStep = 175;
  for (let spIdx = 0; spIdx < farSpans.length; spIdx++) {
    const span = farSpans[spIdx];
    const leadWin = span.windows[0];
    // Deduplicate compatible far-horizon species across all windows in this continuous biome span
    const poolMap = new Map<WildlifeSpecies, (typeof leadWin.compatibleAll)[number]>();
    for (const w of span.windows) {
      for (const spec of w.compatibleAll) {
        if (
          spec.niches.includes('far_herd') ||
          spec.category === 'ungulate' ||
          spec.category === 'megafauna' ||
          spec.archetype === 'ratite'
        ) {
          poolMap.set(spec.id, spec);
        }
      }
    }
    const farSpeciesPool = Array.from(poolMap.values());
    if (farSpeciesPool.length === 0) continue;

    // Seed a continuous far-horizon belt [-250 .. +1530] (1800px wrap loop, off-screen edges safely outside [0..1280])
    const spanScrollStart = getScroll720(span.startSec) * 0.26;
    const beltMinScreen = -240;
    const beltMaxScreen = 1510;

    let farGroupIdx = 0;
    for (let sOff = beltMinScreen; sOff <= beltMaxScreen; sOff += farStep) {
      const fSeed = leadWin.scene.worldSeed * 0.73 + farGroupIdx * 31.7 + spIdx * 101.9 + 91.3;
      const baseScreenX = sOff + hash01(fSeed + 3.1) * 75;
      // For subsequent spans switching biomes mid-video, keep initial members offscreen until camera/motion brings them in
      if (spIdx > 0 && !isScreenXOffscreen(baseScreenX)) {
        farGroupIdx++;
        continue;
      }

      const specPick =
        farSpeciesPool[Math.floor(hash01(fSeed + 5.5) * farSpeciesPool.length) % farSpeciesPool.length];
      const baseX = spanScrollStart + baseScreenX;
      const mega = Boolean(specPick.isMegafauna);
      const facing: 1 | -1 = mega ? megaFarFacing : hash01(fSeed + 7.4) > 0.45 ? 1 : -1;
      const herdId = `far_herd_${spIdx}_${farGroupIdx}`;
      const lane = -28 - hash01(fSeed + 11.2) * 15;
      const startSec = spIdx === 0 ? 0 : span.startSec;
      const endSec = Math.min(totalDurationSec, span.endSec);

      const herdSize =
        mega
          ? hash01(fSeed + 6.2) > 0.42
            ? 2
            : 1
          : specPick.groupMax >= 3
            ? 2 + (hash01(fSeed + 8.6) > 0.48 ? 1 : 0)
            : hash01(fSeed + 6.2) > 0.4
              ? 2
              : 1;

      for (let m = 0; m < herdSize; m++) {
        const mSeed = fSeed + (m + 1) * 3.7;
        const memberX = baseX - facing * m * (mega ? 34 : 24) + (m > 0 ? (hash01(mSeed) - 0.5) * 10 : 0);
        const memberScreenX = memberX - spanScrollStart;
        if (spIdx > 0 && !isScreenXOffscreen(memberScreenX)) continue;
        pushAgent({
          id: `${herdId}_${m}`,
          herdId,
          species: specPick.id,
          layer: 'far',
          worldX720: memberX,
          laneOffset720: lane + m * 1.4,
          facing,
          heightScaleMul:
            m === 0
              ? specPick.heightScaleMul
              : mega
                ? specPick.heightScaleMul * 0.68
                : specPick.heightScaleMul * (0.86 + hash01(mSeed + 2.1) * 0.1),
          hasHornsOrAntlers: m === 0 || (!mega && hash01(mSeed + 4.3) > 0.45),
          coatVariant: hash01(mSeed + 1.1),
          agentSeed: mSeed,
          hasRiver: leadWin.hasRiver,
          sceneBiome: span.biome,
          sceneIdx: leadWin.sceneIdx,
          activeStartSec: startSec,
          activeEndSec: endSec,
          preferInitialGraze: m > 0 ? hash01(mSeed + 9.2) > 0.45 : hash01(mSeed + 9.2) > 0.62,
        });
      }
      farGroupIdx++;
    }
  }

  // 2b. Dedicated Ambient Biome Birds (flying canopy flocks, perched branch birds, and riverbank waders)
  const ambientBirdStep = 10.5;
  const numAmbientBirdBeats = Math.max(3, Math.floor(totalDurationSec / ambientBirdStep));
  for (let ab = 0; ab < numAmbientBirdBeats; ab++) {
    const tBird = clamp(((ab + 0.45) / numAmbientBirdBeats) * totalDurationSec, 5.2, Math.max(5.5, totalDurationSec - 2));
    const win = findWindowAtSec(sceneWindows, tBird);
    const birdPool = win.compatibleAll.filter((s) => s.category === 'bird' && s.archetype !== 'ratite');
    if (birdPool.length === 0) continue;

    const abSeed = win.scene.worldSeed * 0.67 + ab * 43.17 + 19.3;
    const chosenBird = birdPool[Math.floor(hash01(abSeed + 3.1) * birdPool.length) % birdPool.length];
    const sceneDirMul = (win.scene.direction === WalkDirection.LEFT ? -1 : 1) as 1 | -1;

    const canPerch = win.perchTrees.length > 0 && chosenBird.archetype !== 'wader' && chosenBird.archetype !== 'swallow_swift';
    const wantWader = chosenBird.archetype === 'wader' && win.hasRiver;

    if (canPerch && hash01(abSeed + 11.4) > 0.52) {
      // Perch 1-2 birds gracefully on an offscreen tree branch ahead
      const ranked = win.perchTrees
        .map((tree) => ({
          tree,
          idx: win.treeAnchors.indexOf(tree),
          sx: getScreenX(tree.worldX720, 'canopy', Math.max(win.startSec, tBird - 4.5)),
        }))
        .filter((e) => e.idx >= 0 && isScreenXOffscreen(e.sx));
      if (ranked.length > 0) {
        const pick = ranked[Math.floor(hash01(abSeed + 14.9) * ranked.length) % ranked.length];
        const branchStart = Math.max(win.startSec, tBird - 5.0);
        const branchEnd = Math.min(totalDurationSec, branchStart + 18);
        const count = hash01(abSeed + 19.1) > 0.45 ? 2 : 1;
        for (let m = 0; m < count; m++) {
          const ms = abSeed + m * 6.3;
          const bOff = (hash01(ms + 2.2) - 0.5) * ((pick.tree.branchHalfWidth720 ?? 32) * 0.9);
          pushAgent({
            id: `amb_perch_${ab}_${m}`,
            herdId: `amb_perch_${ab}`,
            species: chosenBird.id,
            layer: 'canopy',
            worldX720: pick.tree.worldX720 + bOff,
            laneOffset720: -12,
            canopyYOffset720: (pick.tree.canopyYOffset720 ?? -124) - 2 + m * 3,
            anchoredTreeIdx: pick.idx,
            facing: (hash01(ms + 5.1) > 0.5 ? 1 : -1) as 1 | -1,
            coatVariant: hash01(ms + 8.8),
            agentSeed: ms,
            hasRiver: win.hasRiver,
            sceneBiome: win.biome,
            sceneIdx: win.sceneIdx,
            birdState: 'perched',
            activeStartSec: branchStart,
            activeEndSec: branchEnd,
          });
        }
        continue;
      }
    }

    if (wantWader) {
      const wStart = clamp(tBird - 6.5, win.startSec, Math.max(win.startSec, tBird - 1.5));
      const enterRight = sceneDirMul > 0;
      const wX = (enterRight ? ENTRY_RIGHT_720 : ENTRY_LEFT_720) + getScroll720(wStart) * 0.62;
      pushAgent({
        id: `amb_wader_${ab}`,
        herdId: `amb_wader_${ab}`,
        species: chosenBird.id,
        layer: 'mid',
        worldX720: wX,
        laneOffset720: -14,
        facing: (enterRight ? -1 : 1) as 1 | -1,
        coatVariant: hash01(abSeed + 4.4),
        agentSeed: abSeed,
        hasRiver: true,
        sceneBiome: win.biome,
        sceneIdx: win.sceneIdx,
        birdState: 'wading',
        activeStartSec: wStart,
        activeEndSec: Math.min(totalDurationSec, wStart + 20),
      });
    } else {
      // Free-flying canopy/skyward birds (swallows, bee-eaters, hornbills, doves, raptors)
      const fStart = clamp(tBird - 6.0, win.startSec, Math.max(win.startSec, tBird - 1.2));
      const enterRight = hash01(abSeed + 23.7) > 0.35 ? sceneDirMul > 0 : sceneDirMul < 0;
      const fEdge = enterRight ? ENTRY_RIGHT_720 : ENTRY_LEFT_720;
      const fBaseX = fEdge + getScroll720(fStart) * 0.62;
      const fBaseY = -(96 + hash01(abSeed + 27.3) * 102);
      const flockN = chosenBird.archetype === 'raptor' ? 1 : 2 + Math.floor(hash01(abSeed + 29.9) * 2);
      const birdKindState: BirdRenderState =
        chosenBird.archetype === 'swallow_swift' || chosenBird.id === 'bee_eater'
          ? 'swooping_insect'
          : 'flying';
      for (let m = 0; m < flockN; m++) {
        const ms = abSeed + m * 4.7;
        pushAgent({
          id: `amb_fly_${ab}_${m}`,
          herdId: `amb_fly_${ab}`,
          species: chosenBird.id,
          layer: 'canopy',
          worldX720: fBaseX + (enterRight ? m * 36 : -m * 36),
          laneOffset720: -10,
          canopyYOffset720: fBaseY + (m - (flockN - 1) * 0.5) * 14,
          canopySkyBaseY720: fBaseY + (m - (flockN - 1) * 0.5) * 14,
          facing: (enterRight ? -1 : 1) as 1 | -1,
          coatVariant: hash01(ms + 7.1),
          agentSeed: ms,
          hasRiver: win.hasRiver,
          sceneBiome: win.biome,
          sceneIdx: win.sceneIdx,
          birdState: birdKindState,
          activeStartSec: fStart,
          activeEndSec: Math.min(totalDurationSec, fStart + 20),
        });
      }
    }
  }

  // 3. Continuous Region-Matched Sky Bird Flocks across 3 sky depth tiers
  // Spawn across a generous wrap-around sky belt so flocks travel swiftly without running out or stalling
  const birds: BirdFlockDef[] = [];
  const minSkyExtent = -1800;
  const maxSkyExtent = 3080;
  for (let tierIdx = 0; tierIdx < 3; tierIdx++) {
    const tier = tierIdx as 0 | 1 | 2;
    const parallax = tier === 0 ? 0.07 : tier === 1 ? 0.14 : 0.22;
    const span = tier === 0 ? 480 : tier === 1 ? 540 : 620;
    const firstSlot = Math.floor(minSkyExtent / span);
    const lastSlot = Math.floor((maxSkyExtent - 80) / span);
    for (let slot = firstSlot; slot <= lastSlot; slot++) {
      const h = hash01(slot * 19.3 + seed * 0.41 + tier * 31.7);
      if (h < 0.08) continue;
      const dirSign = hash01(slot * 23.1 + tier * 17.9 + seed) > 0.42 ? -1 : 1;
      const baseSpeed = tier === 0 ? 54 : tier === 1 ? 78 : 108;
      const vx = dirSign * baseSpeed * (0.86 + hash01(slot + tier * 9) * 0.38);
      const species = pickSkyBirdSpecies(
        sceneWindows[0].biome,
        sceneWindows[0].region,
        slot * 17.3 + tier * 11 + seed
      );
      const isSoloRaptor = species === 'eagle' || species === 'vulture' || species === 'hawk' || species === 'andean_condor';
      const count = isSoloRaptor && tier >= 1
        ? 1 + (hash01(slot * 5.9 + tier) > 0.65 ? 1 : 0)
        : (tier === 0 ? 4 : 3) + Math.floor(hash01(slot * 11.7 + tier) * 4);
      birds.push({
        id: `bird_${tier}_${slot}`,
        species,
        tier,
        parallax,
        initialWorldX720: slot * span + h * 210,
        baseYFrac:
          (tier === 0 ? 0.17 : tier === 1 ? 0.09 : 0.21) +
          hash01(slot * 7.1 + tier) * 0.22,
        vx720: vx,
        scale: tier === 0 ? 0.72 : tier === 1 ? 1.04 : 1.18,
        alpha: tier === 0 ? 0.46 : tier === 1 ? 0.72 : 0.82,
        count,
        seed: slot * 13.1 + tier * 7.7,
      });
    }
  }

  return { animals, birds, sceneWindows, scrollByStep, stepDt };
}

function chooseNextAnimalPhase(
  rt: SimAgentRuntime,
  agentIdx: number,
  obstacles: MidgroundObstacleCircle[],
  worldSeed: number
): { behavior: WildlifeBehavior; durationSec: number } {
  rt.cycleCount++;
  const h = hash01(rt.cycleCount * 17.3 + agentIdx * 11.7 + worldSeed * 0.19);
  const hDur = hash01(rt.cycleCount * 29.1 + agentIdx * 5.3 + worldSeed * 0.41);
  const mega = isMegafaunaSpecies(rt.def.species);

  if (rt.def.isSubmerged || rt.def.isCanopy) {
    if (rt.def.category === 'bird' || rt.def.species === 'bat') {
      if (rt.birdState === 'flying' || rt.birdState === 'swooping_insect' || rt.def.species === 'bat') {
        return { behavior: 'walking', durationSec: 5.5 + hDur * 3.5 };
      }
      if (rt.birdState === 'perched') {
        if (h > 0.64) {
          rt.birdState = 'flying';
          rt.anchoredTreeIdx = undefined;
          rt.roamSign = (hash01(rt.cycleCount * 7.9 + agentIdx) > 0.5 ? 1 : -1) as 1 | -1;
          rt.facing = rt.roamSign;
          rt.vx = rt.roamSign * Math.max(48, rt.def.cruiseSpeed720);
          return { behavior: 'walking', durationSec: 5.5 + hDur * 3.5 };
        }
        return { behavior: 'alert', durationSec: 3.2 + hDur * 2.6 };
      }
    }
    if (rt.def.isTreeJumper) {
      return { behavior: h > 0.35 ? 'alert' : 'resting', durationSec: 2.2 + hDur * 2.4 };
    }
    return { behavior: 'resting', durationSec: 5.5 + hDur * 3.5 };
  }

  if (rt.behavior === 'walking') {
    if (rt.def.category === 'insect' || rt.def.category === 'bird') {
      return { behavior: 'walking', durationSec: 5.5 + hDur * 4.5 };
    }
    if (rt.def.hasRiver && rt.def.layer === 'mid' && h < 0.28) {
      return { behavior: 'drinking', durationSec: (mega ? 4.4 : 3.8) + hDur * 3.0 };
    }
    if (rt.def.allowGraze && h < 0.68) {
      return { behavior: 'grazing', durationSec: (mega ? 4.8 : 3.6) + hDur * 3.8 };
    }
    if (rt.def.allowRest && h < 0.84) {
      return { behavior: 'resting', durationSec: 4.5 + hDur * 4.2 };
    }
    return { behavior: 'alert', durationSec: (mega ? 3.2 : 2.2) + hDur * 2.6 };
  }

  // Elephants & prehistoric elephant relatives NEVER reverse direction suddenly
  if (mega) {
    rt.roamSign = rt.def.initialFacing;
    rt.facing = rt.def.initialFacing;
    const blockedByBarrier =
      rt.def.layer === 'mid' &&
      obstacles.some(
        (o) =>
          o.isHardBarrier &&
          Math.sign(o.worldX720 - rt.x) === rt.roamSign &&
          Math.abs(o.worldX720 - rt.x) < o.radius720 + rt.def.radius720 + 52
      );
    if (blockedByBarrier) {
      return { behavior: rt.def.allowGraze ? 'grazing' : 'alert', durationSec: 4.5 + hDur * 3.5 };
    }
    return { behavior: 'walking', durationSec: 7.0 + hDur * 6.5 };
  }

  const nearBarrier =
    rt.def.layer === 'mid' &&
    obstacles.some(
      (o) =>
        o.isHardBarrier &&
        Math.sign(o.worldX720 - rt.x) === rt.roamSign &&
        Math.abs(o.worldX720 - rt.x) < o.radius720 + rt.def.radius720 + 48
    );
  if (nearBarrier) {
    rt.roamSign = (rt.roamSign === 1 ? -1 : 1) as 1 | -1;
    rt.facing = rt.roamSign;
  }
  return { behavior: 'walking', durationSec: 5.5 + hDur * 6.5 };
}

function selectMegafaunaTrunkGesture(
  behavior: WildlifeBehavior,
  agentIdx: number,
  gestureStep: number,
  worldSeed: number
): { gesture: ElephantTrunkGesture; durationSec: number } {
  const h = hash01(gestureStep * 23.7 + agentIdx * 13.1 + worldSeed * 0.29);
  const hDur = hash01(gestureStep * 31.3 + agentIdx * 7.9 + worldSeed * 0.53);
  if (behavior === 'drinking') {
    return { gesture: 'drinking', durationSec: 3.4 + hDur * 2.5 };
  }
  if (behavior === 'grazing') {
    if (h < 0.58) return { gesture: 'foraging', durationSec: 3.8 + hDur * 2.8 };
    if (h < 0.82) return { gesture: 'reaching', durationSec: 2.8 + hDur * 2.0 };
    return { gesture: 'sniff', durationSec: 2.4 + hDur * 1.6 };
  }
  if (behavior === 'alert') {
    if (h < 0.42) return { gesture: 'sniff', durationSec: 2.6 + hDur * 1.8 };
    if (h < 0.72) return { gesture: 'reaching', durationSec: 2.8 + hDur * 1.8 };
    return { gesture: 'trumpeting', durationSec: 2.2 + hDur * 1.2 };
  }
  if (h < 0.58) return { gesture: 'walk_swing', durationSec: 3.6 + hDur * 3.0 };
  if (h < 0.82) return { gesture: 'sniff', durationSec: 2.4 + hDur * 1.8 };
  if (h < 0.93) return { gesture: 'reaching', durationSec: 2.4 + hDur * 1.5 };
  return { gesture: 'trumpeting', durationSec: 2.0 + hDur * 1.0 };
}

function getTrunkGestureTargets(
  gesture: ElephantTrunkGesture,
  behavior: WildlifeBehavior,
  stepPhase: number
): {
  lift: number;
  reach: number;
  curl: number;
  earFlare: number;
  headLift: number;
} {
  const wave = Math.sin(stepPhase * 1.15) * 0.65 + Math.cos(stepPhase * 0.48) * 0.35;
  switch (gesture) {
    case 'trumpeting':
      return { lift: 0.92, reach: 0.72, curl: 0.7, earFlare: 0.92, headLift: 0.72 };
    case 'reaching':
      return { lift: 0.76, reach: 0.9, curl: 0.45 + wave * 0.25, earFlare: 0.36, headLift: 0.38 };
    case 'sniff':
      return { lift: 0.34 + wave * 0.1, reach: 0.82, curl: 0.55, earFlare: 0.44, headLift: 0.18 };
    case 'foraging':
      return { lift: -0.84, reach: 0.52, curl: -0.35 + wave * 0.3, earFlare: 0.16, headLift: -0.42 };
    case 'drinking':
      return { lift: -0.94, reach: 0.62, curl: -0.45, earFlare: 0.18, headLift: -0.5 };
    case 'walk_swing':
    default:
      return {
        lift: behavior === 'walking' ? -0.06 + wave * 0.08 : -0.14,
        reach: 0.34,
        curl: 0.25 + wave * 0.35,
        earFlare: 0.2,
        headLift: 0,
      };
  }
}

function buildSimulationSignature(scenes: SceneConfig[]): string {
  const settings = scenes[0]?.activitySettings ?? DEFAULT_CHARACTER_ACTIVITY_SETTINGS;
  const wildlifeMove = settings.wildlifeMovementEnabled;
  const totalDurationSec = Math.max(
    0.5,
    scenes.reduce((acc, s) => acc + s.durationSec, 0)
  );
  const primary = scenes[0];
  const sceneSig = scenes
    .map(
      (s) =>
        `${s.environment}|${s.regionProfile?.region ?? ''}|${s.regionProfile?.era ?? ''}|${s.timeOfDay}|${s.weather}|${s.customProfile?.label ?? ''}|${(s.regionProfile?.allowedSpecies ?? []).slice(0, 5).join(',')}`
    )
    .join(';');
  return `v5:${wildlifeMove ? 1 : 0}:${primary.worldSeed}:${totalDurationSec.toFixed(2)}:${primary.direction}:${sceneSig}`;
}

function compileWildlifeSimulation(scenes: SceneConfig[]): CompiledWildlifeSimulation {
  const settings = scenes[0]?.activitySettings ?? DEFAULT_CHARACTER_ACTIVITY_SETTINGS;
  const wildlifeMove = settings.wildlifeMovementEnabled;
  const totalDurationSec = Math.max(
    0.5,
    scenes.reduce((acc, s) => acc + s.durationSec, 0)
  );
  const primary = scenes[0];

  const signature = buildSimulationSignature(scenes);
  const {
    animals: animalDefs,
    birds: birdDefs,
    sceneWindows,
    scrollByStep,
    stepDt,
  } = buildBiomeAgents(scenes, totalDurationSec);
  const numSteps = scrollByStep.length - 1;

  const getScroll720 = (tSec: number): number => {
    const t = clamp(tSec, 0, totalDurationSec);
    const idx0 = Math.min(numSteps, Math.max(0, Math.floor(t / stepDt)));
    const idx1 = Math.min(numSteps, idx0 + 1);
    const frac = idx1 > idx0 ? clamp((t - idx0 * stepDt) / stepDt, 0, 1) : 0;
    return scrollByStep[idx0] + (scrollByStep[idx1] - scrollByStep[idx0]) * frac;
  };

  const getScreenX = (worldX720: number, layer: 'far' | 'mid' | 'trail' | 'canopy', tSec: number): number => {
    const p = layer === 'far' ? 0.26 : layer === 'trail' ? 1.0 : 0.62;
    return worldX720 - getScroll720(tSec) * p;
  };

  const getSceneObstacles = (sceneIdx: number): MidgroundObstacleCircle[] =>
    sceneWindows[sceneIdx]?.midObstacles ?? sceneWindows[0]?.midObstacles ?? [];

  const getSceneTrees = (sceneIdx: number): MidgroundObstacleCircle[] =>
    sceneWindows[sceneIdx]?.treeAnchors ?? sceneWindows[0]?.treeAnchors ?? [];

  const runtimes: SimAgentRuntime[] = animalDefs.map((def, idx) => {
    const hInit = hash01(def.phaseOffset * 91.3 + idx * 7.7);
    const isAerialFlier =
      def.isCanopy &&
      (def.birdState === 'flying' || def.birdState === 'swooping_insect' || def.species === 'bat');
    const isCanopyBranchResident = def.isCanopy && !isAerialFlier;
    const startWalking = isAerialFlier
      ? true
      : isCanopyBranchResident || def.preferInitialGraze
        ? false
        : wildlifeMove &&
          !def.isSubmerged &&
          def.birdState !== 'wading' &&
          hInit > 0.2;

    const initialBehavior: WildlifeBehavior = isAerialFlier
      ? 'walking'
      : isCanopyBranchResident
        ? hInit > 0.45
          ? 'alert'
          : 'resting'
        : startWalking
          ? 'walking'
          : def.allowGraze && (def.preferInitialGraze || hInit > 0.1)
            ? def.hasRiver && def.layer === 'mid' && !def.preferInitialGraze && hInit < 0.22
              ? 'drinking'
              : 'grazing'
            : 'alert';

    const initialDur = isCanopyBranchResident
      ? 1.8 + hash01(idx * 11.3) * 2.6
      : def.preferInitialGraze
        ? 8.5 + hash01(idx * 19.1) * 5.0
        : startWalking
          ? 4.5 + hash01(idx * 13.7) * 6.0
          : 2.5 + hash01(idx * 19.1) * 3.5;

    const effectiveInitBehavior: WildlifeBehavior = wildlifeMove
      ? initialBehavior
      : isAerialFlier
        ? 'walking'
        : initialBehavior === 'walking'
          ? def.allowGraze
            ? 'grazing'
            : 'alert'
          : initialBehavior;

    const initTrunk = selectMegafaunaTrunkGesture(effectiveInitBehavior, idx, 0, primary.worldSeed);
    const initTargets = getTrunkGestureTargets(
      initTrunk.gesture,
      effectiveInitBehavior,
      def.phaseOffset * Math.PI * 2
    );

    const initSpeed = isAerialFlier
      ? wildlifeMove
        ? Math.max(92, def.cruiseSpeed720 * 1.45)
        : 0
      : startWalking
        ? def.cruiseSpeed720
        : 0;

    return {
      def,
      x: def.initialWorldX720,
      vx: initSpeed > 0 ? def.initialFacing * initSpeed : 0,
      facing: def.initialFacing,
      strideCycle: def.phaseOffset,
      distanceTraveled: 0,
      behavior: effectiveInitBehavior,
      stateTimer: isCanopyBranchResident ? hash01(idx * 3.1) * 1.2 : hash01(idx * 3.1) * 1.5,
      nextStateDur: initialDur,
      roamSign: def.initialFacing,
      cycleCount: 0,
      trunkGesture: initTrunk.gesture,
      trunkLift: initTargets.lift,
      trunkReach: initTargets.reach,
      trunkCurl: initTargets.curl,
      earFlare: initTargets.earFlare,
      headLift: initTargets.headLift,
      gestureTimer: hash01(idx * 5.9) * 1.2,
      gestureDur: initTrunk.durationSec,
      gestureStep: 0,
      vocalKind: 'none',
      vocalTimer: 0,
      vocalDur: 0,
      vocalCooldown: 1.5 + hash01(idx * 17.3 + primary.worldSeed * 0.13) * 5.5,
      vocalEventId: 0,
      wingPhase: def.phaseOffset * Math.PI * 2,
      birdState: def.birdState,
      hopArc: 0,
      canopyY720: isAerialFlier
        ? def.canopySkyBaseY720 ?? -135
        : def.canopyYOffset720,
      anchoredTreeIdx: def.anchoredTreeIdx,
      leapActive: false,
      leapFromX: def.initialWorldX720,
      leapFromY: def.canopyYOffset720,
      leapToX: def.initialWorldX720,
      leapToY: def.canopyYOffset720,
      leapToTreeIdx: def.anchoredTreeIdx,
      leapElapsedSec: 0,
      leapDurationSec: 1.0,
      activated: def.activeStartSec <= 0.01,
      retired: false,
    };
  });

  // Resolve initial peer/barrier spacing cleanly for ground mid/trail agents only
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < runtimes.length; i++) {
      const rt = runtimes[i];
      if (rt.def.layer === 'canopy' || rt.def.layer === 'far') continue;
      if (rt.def.layer === 'mid' && !rt.def.isSubmerged) {
        for (const obs of getSceneObstacles(rt.def.sceneIdx)) {
          if (!obs.isHardBarrier) continue;
          const minGap = obs.radius720 + rt.def.radius720 + 18;
          const dx = rt.x - obs.worldX720;
          if (Math.abs(dx) < minGap) {
            rt.x = obs.worldX720 + (dx >= 0 ? 1 : -1) * minGap;
          }
        }
      }
      for (let j = i + 1; j < runtimes.length; j++) {
        const other = runtimes[j];
        if (other.def.layer !== rt.def.layer) continue;
        if (rt.def.activeEndSec < other.def.activeStartSec || other.def.activeEndSec < rt.def.activeStartSec) continue;
        if (Math.abs(other.def.baseLaneOffset720 - rt.def.baseLaneOffset720) > 10) continue;
        const minGap = rt.def.radius720 + other.def.radius720 + 16;
        const dx = rt.x - other.x;
        if (Math.abs(dx) < minGap) {
          rt.x = other.x + (dx >= 0 ? 1 : -1) * minGap;
        }
      }
    }
  }

  const birdRuntimes: BirdFlockRuntime[] = birdDefs.map((def) => ({
    def,
    x: def.initialWorldX720,
    wingPhase: def.seed,
  }));

  const snapshots: WildlifeStepSnapshot[] = [];

  const captureSnapshot = (t: number): WildlifeStepSnapshot => {
    const activeAnimals: ActiveAnimalSnapshot[] = [];
    for (let i = 0; i < runtimes.length; i++) {
      const rt = runtimes[i];
      if (!rt.activated || rt.retired) {
        continue;
      }
      const speed = Math.abs(rt.vx);
      const isAerialFlier =
        rt.birdState === 'flying' || rt.birdState === 'swooping_insect' || rt.def.species === 'bat';
      const speedBlend = isAerialFlier
        ? wildlifeMove ? 1.0 : 0.0
        : wildlifeMove && rt.def.cruiseSpeed720 > 0.01
          ? clamp(speed / Math.max(3, rt.def.cruiseSpeed720 * 0.45), 0, 1)
          : 0;

      let yOffset: number;
      if (rt.def.layer === 'far') {
        yOffset = rt.def.baseLaneOffset720 - 9;
      } else if (rt.def.isCanopy) {
        yOffset = isAerialFlier
          ? Math.min(-76, (rt.def.canopySkyBaseY720 ?? rt.canopyY720) + Math.sin(t * 2.1 + i) * 14)
          : rt.canopyY720;
      } else if (rt.def.layer === 'trail' && rt.def.category === 'insect' && rt.def.baseLaneOffset720 < -10) {
        yOffset =
          rt.def.baseLaneOffset720 +
          Math.sin(t * 2.4 + rt.def.phaseOffset * 12) * 8;
      } else {
        yOffset = getMidgroundTerrainYOffset720(
          rt.x,
          rt.def.sceneBiome,
          rt.def.hasRiver,
          rt.behavior,
          rt.def.baseLaneOffset720,
          rt.def.isSubmerged
        );
      }

      const vocalFrac =
        rt.vocalTimer > 0 && rt.vocalDur > 0.01
          ? clamp(1 - rt.vocalTimer / rt.vocalDur, 0, 1)
          : 0;
      const vocalIntensity = rt.vocalTimer > 0 ? Math.sin(vocalFrac * Math.PI) : 0;
      const glideFactor = isAerialFlier && wildlifeMove
        ? 0.26 + 0.74 * clamp((0.5 + 0.5 * Math.sin(t * 0.85 + i * 1.1)) * 1.3 - 0.15, 0, 1)
        : 0;

      activeAnimals.push({
        defIdx: i,
        x: rt.x,
        yOffset,
        facing: isMegafaunaSpecies(rt.def.species) ? rt.def.initialFacing : rt.facing,
        speed,
        speedBlend,
        strideCycle: rt.strideCycle,
        distanceTraveled: rt.distanceTraveled,
        behavior: isAerialFlier
          ? 'walking'
          : wildlifeMove
            ? rt.behavior
            : rt.behavior === 'walking'
              ? rt.def.allowGraze
                ? 'grazing'
                : 'alert'
              : rt.behavior,
        trunkGesture: rt.trunkGesture,
        trunkLift: rt.trunkLift,
        trunkReach: rt.trunkReach,
        trunkCurl: rt.trunkCurl,
        earFlare: rt.earFlare,
        headLift: rt.headLift,
        vocalKind: rt.vocalTimer > 0 ? rt.vocalKind : 'none',
        vocalIntensity,
        vocalEventId: rt.vocalEventId,
        wingPhase: rt.wingPhase,
        glideFactor,
        birdState: rt.birdState,
        isSubmerged: rt.def.isSubmerged,
        hopArc: rt.hopArc,
      });
    }

    return {
      t,
      animals: activeAnimals,
      birds: birdRuntimes.map((br, idx) => {
        const thermal = wildlifeMove ? Math.sin(t * 0.48 + idx * 1.7) * 0.015 : 0;
        const flapCycle = 0.5 + 0.5 * Math.sin(t * 0.72 + idx * 1.9);
        const glideFactor = wildlifeMove
          ? 0.22 + 0.78 * clamp(flapCycle * 1.25 - 0.15, 0, 1)
          : 0;
        return {
          x: br.x,
          yFrac: br.def.baseYFrac + thermal,
          vx: wildlifeMove ? br.def.vx720 : (br.def.vx720 < 0 ? -0.001 : 0.001),
          wingPhase: br.wingPhase,
          glideFactor,
        };
      }),
    };
  };

  snapshots.push(captureSnapshot(0));

  for (let step = 1; step <= numSteps; step++) {
    const t = Math.min(totalDurationSec, step * stepDt);

    for (let i = 0; i < runtimes.length; i++) {
      const rt = runtimes[i];
      if (rt.retired) continue;

      const sx = getScreenX(rt.x, rt.def.layer, t);

      // Activation strictly off-screen (or at Frame 0 for initial beats)
      if (!rt.activated) {
        if (t >= rt.def.activeStartSec) {
          if (isScreenXOffscreen(sx) || t <= 0.05) {
            rt.activated = true;
          } else {
            // Do not activate on-screen; wait until it drifts off-screen or keep retired
            if (rt.def.anchoredTreeIdx !== undefined) {
              rt.retired = true;
              continue;
            }
          }
        }
        if (!rt.activated) continue;
      }

      // Retirement ONLY strictly off-screen
      if (t >= rt.def.activeEndSec && isScreenXOffscreen(sx)) {
        rt.retired = true;
        continue;
      }

      const mega = isMegafaunaSpecies(rt.def.species);
      const obsList = getSceneObstacles(rt.def.sceneIdx);
      const treesList = getSceneTrees(rt.def.sceneIdx);
      const isAerialFlier =
        rt.birdState === 'flying' || rt.birdState === 'swooping_insect' || rt.def.species === 'bat';

      if (wildlifeMove) {
        // 1. Tree-jumping primates, squirrels, genets
        if (rt.def.isTreeJumper && rt.def.isCanopy) {
          if (rt.leapActive) {
            rt.leapElapsedSec += stepDt;
            const f = clamp(rt.leapElapsedSec / Math.max(0.25, rt.leapDurationSec), 0, 1);
            rt.x = rt.leapFromX + (rt.leapToX - rt.leapFromX) * f;
            const leapSpan = Math.abs(rt.leapToX - rt.leapFromX);
            const arcPeak = clamp(leapSpan * 0.24, 24, 68);
            rt.canopyY720 =
              rt.leapFromY + (rt.leapToY - rt.leapFromY) * f - Math.sin(f * Math.PI) * arcPeak;
            rt.hopArc = f < 1 ? Math.max(0.12, Math.sin(f * Math.PI)) : 0;
            rt.vx = (rt.leapToX - rt.leapFromX) / Math.max(0.25, rt.leapDurationSec);
            rt.facing = rt.leapToX >= rt.leapFromX ? 1 : -1;
            rt.behavior = 'walking';

            if (f >= 1) {
              rt.leapActive = false;
              rt.anchoredTreeIdx = rt.leapToTreeIdx;
              rt.x = rt.leapToX;
              rt.canopyY720 = rt.leapToY;
              rt.vx = 0;
              rt.hopArc = 0;
              rt.behavior = 'alert';
              rt.stateTimer = 0;
              rt.cycleCount++;
              rt.nextStateDur = 1.8 + hash01(rt.cycleCount * 11.3 + i * 7.1) * 2.5;
            }
          } else {
            rt.vx = 0;
            rt.hopArc = 0;
            const curTree =
              rt.anchoredTreeIdx !== undefined ? treesList[rt.anchoredTreeIdx] : undefined;
            if (curTree) {
              rt.canopyY720 = rt.def.canopyYOffset720;
            }
            rt.stateTimer += stepDt;
            if (rt.stateTimer >= rt.nextStateDur) {
              rt.stateTimer = 0;
              rt.cycleCount++;

              // Pick adjacent real swingable tree <= 520px away
              const neighbors: { tree: MidgroundObstacleCircle; idx: number; dist: number; dir: number }[] = [];
              for (let ti = 0; ti < treesList.length; ti++) {
                const tr = treesList[ti];
                if (ti === rt.anchoredTreeIdx) continue;
                if (tr.isPerchableTree === false || tr.isSwingingCanopyTree === false) continue;
                const d = Math.abs(tr.worldX720 - rt.x);
                if (d >= 45 && d <= 520) {
                  neighbors.push({ tree: tr, idx: ti, dist: d, dir: Math.sign(tr.worldX720 - rt.x) });
                }
              }

              // Prefer continuing along roamSign; reverse or settle if isolated
              const directional = neighbors.filter((n) => n.dir === rt.roamSign);
              const pickPool = directional.length > 0 ? directional : neighbors;
              if (pickPool.length > 0) {
                pickPool.sort((a, b2) => a.dist - b2.dist);
                const pick = pickPool[0];
                const hLand = hash01(rt.cycleCount * 19.3 + i * 5.7);
                const branchHalf = (pick.tree.branchHalfWidth720 ?? 34) * 0.52;
                rt.leapActive = true;
                rt.leapFromX = rt.x;
                rt.leapFromY = rt.canopyY720;
                rt.leapToX = pick.tree.worldX720 + (hLand - 0.5) * 2 * branchHalf;
                rt.leapToY = pick.tree.canopyYOffset720 ?? -125;
                rt.leapToTreeIdx = pick.idx;
                rt.leapElapsedSec = 0;
                const jumpDist = Math.abs(rt.leapToX - rt.leapFromX);
                rt.leapDurationSec = clamp(0.66 + jumpDist / 260, 0.72, 1.55);
                rt.roamSign = (rt.leapToX >= rt.leapFromX ? 1 : -1) as 1 | -1;
                rt.facing = rt.roamSign;
                rt.behavior = 'walking';
              } else {
                rt.behavior = hash01(rt.cycleCount * 7.3 + i) > 0.45 ? 'alert' : 'resting';
                rt.nextStateDur = 2.4 + hash01(rt.cycleCount * 13.9 + i) * 2.4;
              }
            }
          }
          continue;
        }

        // 2. Aerial flying birds & bats: continuous brisk flight & synced wingbeats
        if (isAerialFlier) {
          const flySpeed = Math.max(92, rt.def.cruiseSpeed720 * 1.45);
          rt.vx = rt.facing * flySpeed;
          rt.x += rt.vx * stepDt;
          rt.behavior = 'walking';
          rt.hopArc = 0;
          rt.distanceTraveled += Math.abs(rt.vx * stepDt);
          rt.wingPhase += stepDt * (rt.def.species === 'bat' ? 13.0 : 9.4);
          continue;
        }

        // 3. Tree-perched birds & stationary canopy dwellers (leopard, hyrax, chameleon)
        if (rt.def.isCanopy) {
          rt.vx = 0;
          rt.hopArc = 0;
          rt.stateTimer += stepDt;
          if (rt.birdState === 'perched') {
            rt.behavior = 'alert';
            if (rt.stateTimer >= rt.nextStateDur) {
              rt.stateTimer = 0;
              rt.cycleCount++;
              const hTakeOff = hash01(rt.cycleCount * 17.3 + i * 9.7);
              if (t >= rt.def.activeEndSec || hTakeOff > 0.56) {
                rt.birdState = 'flying';
                rt.anchoredTreeIdx = undefined;
                rt.def.canopySkyBaseY720 = Math.min(-96, rt.canopyY720 - 12);
                const exitDir: 1 | -1 = t >= rt.def.activeEndSec ? (sx >= 640 ? 1 : -1) : (hTakeOff > 0.78 ? 1 : -1);
                rt.roamSign = exitDir;
                rt.facing = exitDir;
                rt.vx = exitDir * Math.max(50, rt.def.cruiseSpeed720);
                rt.behavior = 'walking';
              } else {
                rt.nextStateDur = 2.8 + hash01(rt.cycleCount * 5.9 + i) * 2.5;
              }
            }
          } else {
            rt.behavior = 'resting';
          }
          continue;
        }

        // 4. Ground & water animals
        rt.stateTimer += stepDt;
        if (rt.stateTimer >= rt.nextStateDur) {
          rt.stateTimer = 0;
          const next = chooseNextAnimalPhase(rt, i, obsList, primary.worldSeed);
          rt.behavior = next.behavior;
          rt.nextStateDur = next.durationSec;
        }

        // After activeEndSec, gently prompt stationary ground animals to walk smoothly off-screen rather than vanishing
        if (t > rt.def.activeEndSec + 1.0 && !rt.def.isSubmerged && rt.birdState !== 'wading' && rt.behavior !== 'walking') {
          if (!mega) {
            rt.roamSign = (sx >= 640 ? 1 : -1) as 1 | -1;
            rt.facing = rt.roamSign;
          }
          rt.behavior = 'walking';
          rt.stateTimer = 0;
          rt.nextStateDur = 8.0;
        }

        // Frog / grasshopper periodic parabolic jump cycle
        if (rt.def.species === 'frog' || rt.def.species === 'grasshopper' || rt.def.species === 'cricket') {
          const hopWave = (t * 0.45 + rt.def.phaseOffset * 5) % 1;
          rt.hopArc = hopWave > 0.72 ? (hopWave - 0.72) / 0.28 : 0;
        } else {
          rt.hopArc = 0;
        }

        const canMove =
          !rt.def.isSubmerged &&
          rt.behavior === 'walking' &&
          rt.birdState !== 'perched' &&
          rt.birdState !== 'wading';

        const organicPace =
          0.91 +
          Math.sin(t * 0.42 + rt.def.phaseOffset * 9.3) * 0.09 +
          Math.cos(t * 0.88 + i * 1.7) * 0.05;
        let targetVx = canMove ? rt.roamSign * rt.def.cruiseSpeed720 * organicPace : 0;

        if (rt.def.layer === 'mid' && targetVx !== 0) {
          const dir = Math.sign(targetVx);
          for (const obs of obsList) {
            if (!obs.isHardBarrier) continue;
            const forwardDist = (obs.worldX720 - rt.x) * dir;
            const safeDist = obs.radius720 + rt.def.radius720 + 26;
            if (forwardDist > 0 && forwardDist < safeDist) {
              if (mega) {
                targetVx = 0;
                if (rt.behavior === 'walking') {
                  rt.behavior = rt.def.allowGraze ? 'grazing' : 'alert';
                  rt.stateTimer = 0;
                  rt.nextStateDur = 4.5;
                }
              } else {
                rt.roamSign = (dir === 1 ? -1 : 1) as 1 | -1;
                targetVx = rt.roamSign * rt.def.cruiseSpeed720 * organicPace;
              }
              break;
            }
          }
        }

        if (targetVx !== 0) {
          const dir = Math.sign(targetVx);
          for (let j = 0; j < runtimes.length; j++) {
            if (i === j) continue;
            const other = runtimes[j];
            if (!other.activated || other.retired) continue;
            if (other.def.layer !== rt.def.layer) continue;
            if (Math.abs(other.def.baseLaneOffset720 - rt.def.baseLaneOffset720) > 10) continue;
            const forwardDist = (other.x - rt.x) * dir;
            const minSep = rt.def.radius720 + other.def.radius720 + 18;
            if (forwardDist > 0 && forwardDist < minSep + 34) {
              if (mega) {
                if (other.def.herdId === rt.def.herdId && Math.sign(other.vx) === dir) {
                  targetVx = dir * Math.min(Math.abs(targetVx), Math.max(8, Math.abs(other.vx) * 0.92));
                } else if (isMegafaunaSpecies(other.def.species)) {
                  targetVx *= clamp((forwardDist - minSep) / 34, 0, 1);
                  if (forwardDist < minSep + 8) {
                    targetVx = 0;
                    rt.behavior = 'alert';
                    rt.stateTimer = 0;
                    rt.nextStateDur = 2.8;
                  }
                } else {
                  targetVx *= clamp((forwardDist - minSep * 0.85) / 34, 0.25, 1);
                }
              } else if (isMegafaunaSpecies(other.def.species)) {
                rt.roamSign = (dir === 1 ? -1 : 1) as 1 | -1;
                targetVx = rt.roamSign * rt.def.cruiseSpeed720 * organicPace;
              } else if (other.def.herdId === rt.def.herdId && Math.sign(other.vx) === dir) {
                targetVx = dir * Math.min(Math.abs(targetVx), Math.abs(other.vx) * 0.9);
              } else {
                targetVx *= clamp((forwardDist - minSep) / 30, 0, 1);
              }
            }
          }
        }

        const easeRate = clamp(stepDt * (mega ? 1.85 : 2.9), 0, 1);
        const maxAccel = Math.max(10, rt.def.cruiseSpeed720 * (mega ? 0.88 : 1.35));
        const desiredDv = (targetVx - rt.vx) * easeRate;
        const dv = clamp(desiredDv, -maxAccel * stepDt, maxAccel * stepDt);
        rt.vx += dv;

        let nextX = rt.x + rt.vx * stepDt;
        if (rt.def.layer === 'mid' && !rt.def.isSubmerged) {
          for (const obs of obsList) {
            if (!obs.isHardBarrier) continue;
            const minGap = obs.radius720 + rt.def.radius720 + 6;
            const dist = nextX - obs.worldX720;
            if (Math.abs(dist) < minGap) {
              const side = rt.x >= obs.worldX720 ? 1 : -1;
              nextX = obs.worldX720 + side * minGap;
              rt.vx = 0;
              if (!mega) rt.roamSign = side as 1 | -1;
            }
          }
        }

        const actualDx = nextX - rt.x;
        rt.x = nextX;
        // Seamless off-screen horizon belt wrapping for active far-layer wildlife herds (1800px belt)
        if (rt.def.layer === 'far' && t < rt.def.activeEndSec) {
          const farScreenXNow = getScreenX(rt.x, 'far', t);
          if (farScreenXNow < -260) {
            rt.x += 1800;
          } else if (farScreenXNow > 1540) {
            rt.x -= 1800;
          }
        }
        if (mega) {
          rt.roamSign = rt.def.initialFacing;
          rt.facing = rt.def.initialFacing;
        } else if (Math.abs(rt.vx) > 2.0) {
          rt.facing = rt.vx >= 0 ? 1 : -1;
        }

        const absDx = Math.abs(actualDx);
        rt.distanceTraveled += absDx;
        // Ground-locked stride integration: zero walking-in-place!
        rt.strideCycle += absDx / Math.max(1e-4, rt.def.stridePxPerCycle720);
        rt.wingPhase += stepDt * (rt.def.category === 'insect' ? 18 : 6.2);
      } else if (isAerialFlier) {
        // Freeze wings cleanly when wildlife movement is disabled (never flap while static)
        rt.vx = 0;
      }
    }

    if (wildlifeMove) {
      const beltW = 4880;
      const scrollNow = getScroll720(t);
      for (let bi = 0; bi < birdRuntimes.length; bi++) {
        const br = birdRuntimes[bi];
        br.x += br.def.vx720 * stepDt;
        const camPlaneX = scrollNow * br.def.parallax;
        const minBeltX = camPlaneX - 1800;
        const maxBeltX = camPlaneX + 3080;
        while (br.x < minBeltX) br.x += beltW;
        while (br.x > maxBeltX) br.x -= beltW;
        const flapCycle = 0.5 + 0.5 * Math.sin(t * 0.72 + bi * 1.9);
        const glideBoost = clamp(flapCycle * 1.25 - 0.15, 0, 1);
        br.wingPhase += stepDt * (3.2 + glideBoost * 6.8);
      }
    }

    // Megafauna trunk & vocal life cycle
    for (let i = 0; i < runtimes.length; i++) {
      const rt = runtimes[i];
      if (!rt.activated || rt.retired) continue;
      if (!isMegafaunaSpecies(rt.def.species)) continue;

      const effectiveBehavior: WildlifeBehavior = wildlifeMove
        ? rt.behavior
        : rt.behavior === 'walking'
          ? rt.def.allowGraze
            ? 'grazing'
            : 'alert'
          : rt.behavior;

      rt.gestureTimer += stepDt;
      if (rt.gestureTimer >= rt.gestureDur) {
        rt.gestureTimer = 0;
        rt.gestureStep++;
        const nextG = selectMegafaunaTrunkGesture(effectiveBehavior, i, rt.gestureStep, primary.worldSeed);
        rt.trunkGesture = nextG.gesture;
        rt.gestureDur = nextG.durationSec;
      }

      if (rt.vocalTimer > 0) {
        rt.vocalTimer = Math.max(0, rt.vocalTimer - stepDt);
      } else {
        rt.vocalCooldown -= stepDt;
        if (rt.vocalCooldown <= 0) {
          rt.vocalEventId++;
          const hv = hash01(rt.vocalEventId * 19.7 + i * 11.3 + primary.worldSeed * 0.37);
          const hc = hash01(rt.vocalEventId * 31.1 + i * 7.1 + primary.worldSeed * 0.61);
          if (rt.trunkGesture === 'foraging' || rt.trunkGesture === 'drinking') {
            rt.vocalKind = hv > 0.48 ? 'rumble' : 'snort';
            rt.vocalDur = rt.vocalKind === 'snort' ? 0.75 : 1.5;
          } else if (rt.trunkGesture === 'trumpeting' || hv > 0.62) {
            rt.vocalKind = 'trumpet';
            rt.vocalDur = 1.25;
            rt.trunkGesture = 'trumpeting';
            rt.gestureTimer = 0;
            rt.gestureDur = Math.max(rt.gestureDur, 1.75);
          } else {
            rt.vocalKind = 'rumble';
            rt.vocalDur = 1.5;
          }
          rt.vocalTimer = rt.vocalDur;
          rt.vocalCooldown = 6.5 + hc * 7.5;
        }
      }

      const activeGesture: ElephantTrunkGesture =
        rt.vocalTimer > 0 && rt.vocalKind === 'trumpet'
          ? 'trumpeting'
          : effectiveBehavior === 'drinking'
            ? 'drinking'
            : rt.trunkGesture;
      const targets = getTrunkGestureTargets(activeGesture, effectiveBehavior, t + rt.def.phaseOffset * 6);
      const blendRate = clamp(stepDt * 3.2, 0, 1);
      rt.trunkLift += (targets.lift - rt.trunkLift) * blendRate;
      rt.trunkReach += (targets.reach - rt.trunkReach) * blendRate;
      rt.trunkCurl += (targets.curl - rt.trunkCurl) * blendRate;
      rt.earFlare += (targets.earFlare - rt.earFlare) * blendRate;
      rt.headLift += (targets.headLift - rt.headLift) * blendRate;
    }

    snapshots.push(captureSnapshot(t));
  }

  return {
    signature,
    stepDt,
    totalDurationSec,
    animalDefs,
    birdDefs,
    snapshots,
  };
}

const wildlifeSimCache = new WeakMap<SceneConfig[], CompiledWildlifeSimulation>();

export function getCompiledWildlifeSimulation(
  scenes: SceneConfig[]
): CompiledWildlifeSimulation {
  const expectedSig = buildSimulationSignature(scenes);

  const cached = wildlifeSimCache.get(scenes);
  if (cached && cached.signature === expectedSig) {
    return cached;
  }
  const sim = compileWildlifeSimulation(scenes);
  wildlifeSimCache.set(scenes, sim);
  return sim;
}

export function resolveWildlifeFrame(
  scenes: SceneConfig[],
  globalTimeSec: number
): WildlifeFrameSample[] {
  const sim = getCompiledWildlifeSimulation(scenes);
  const t = clamp(globalTimeSec, 0, sim.totalDurationSec);
  const idx0 = Math.min(sim.snapshots.length - 1, Math.max(0, Math.floor(t / sim.stepDt)));
  const idx1 = Math.min(sim.snapshots.length - 1, idx0 + 1);
  const s0 = sim.snapshots[idx0];
  const s1 = sim.snapshots[idx1];
  const frac = idx1 > idx0 ? clamp((t - s0.t) / Math.max(1e-5, s1.t - s0.t), 0, 1) : 0;

  const s1Map = new Map<number, ActiveAnimalSnapshot>();
  for (const rec of s1.animals) s1Map.set(rec.defIdx, rec);

  return s0.animals.map((a0) => {
    const a1 = s1Map.get(a0.defIdx) ?? a0;
    const def = sim.animalDefs[a0.defIdx];
    const transitionToFlight = a0.birdState === 'perched' && a1.birdState === 'flying' && frac > 0.08;
    const birdState = transitionToFlight
      ? 'flying'
      : frac > 0.5
        ? a1.birdState
        : a0.birdState;
    const glideFactor =
      birdState === 'flying' || birdState === 'swooping_insect' || def.species === 'bat'
        ? Math.max(0.88, a0.glideFactor + (a1.glideFactor - a0.glideFactor) * frac)
        : a0.glideFactor + (a1.glideFactor - a0.glideFactor) * frac;

    return {
      id: def.id,
      herdId: def.herdId,
      species: def.species,
      category: def.category,
      audioGroup: def.audioGroup,
      layer: def.layer,
      worldX720: a0.x + (a1.x - a0.x) * frac,
      yOffset720: a0.yOffset + (a1.yOffset - a0.yOffset) * frac,
      facing: isMegafaunaSpecies(def.species)
        ? def.initialFacing
        : frac > 0.5
          ? a1.facing
          : a0.facing,
      speed720: a0.speed + (a1.speed - a0.speed) * frac,
      speedBlend: a0.speedBlend + (a1.speedBlend - a0.speedBlend) * frac,
      strideCycle: a0.strideCycle + (a1.strideCycle - a0.strideCycle) * frac,
      distanceTraveled720: a0.distanceTraveled + (a1.distanceTraveled - a0.distanceTraveled) * frac,
      behavior: frac > 0.5 ? a1.behavior : a0.behavior,
      heightScaleMul: def.heightScaleMul,
      hasHornsOrAntlers: def.hasHornsOrAntlers,
      coatVariant: def.coatVariant,
      radius720: def.radius720,
      phaseOffset: def.phaseOffset,
      trunkGesture: frac > 0.5 ? a1.trunkGesture : a0.trunkGesture,
      trunkLift: a0.trunkLift + (a1.trunkLift - a0.trunkLift) * frac,
      trunkReach: a0.trunkReach + (a1.trunkReach - a0.trunkReach) * frac,
      trunkCurl: a0.trunkCurl + (a1.trunkCurl - a0.trunkCurl) * frac,
      earFlare: a0.earFlare + (a1.earFlare - a0.earFlare) * frac,
      headLift: a0.headLift + (a1.headLift - a0.headLift) * frac,
      vocalKind: frac > 0.5 ? a1.vocalKind : a0.vocalKind,
      vocalIntensity: a0.vocalIntensity + (a1.vocalIntensity - a0.vocalIntensity) * frac,
      vocalEventId: frac > 0.5 ? a1.vocalEventId : a0.vocalEventId,
      wingPhase: a0.wingPhase + (a1.wingPhase - a0.wingPhase) * frac,
      glideFactor,
      birdState,
      isSubmerged: a0.isSubmerged,
      isCanopy: def.isCanopy,
      hopArc:
        def.isTreeJumper && (a0.speed > 3 && a1.speed > 3)
          ? Math.max(0.12, a0.hopArc + (a1.hopArc - a0.hopArc) * frac)
          : a0.hopArc + (a1.hopArc - a0.hopArc) * frac,
      groupCount: def.groupCount,
      protagonistReaction: def.protagonistReaction,
    };
  });
}

export function resolveBirdFlocksFrame(
  scenes: SceneConfig[],
  globalTimeSec: number
): BirdFlockSample[] {
  const sim = getCompiledWildlifeSimulation(scenes);
  const t = clamp(globalTimeSec, 0, sim.totalDurationSec);
  const idx0 = Math.min(sim.snapshots.length - 1, Math.max(0, Math.floor(t / sim.stepDt)));
  const idx1 = Math.min(sim.snapshots.length - 1, idx0 + 1);
  const s0 = sim.snapshots[idx0];
  const s1 = sim.snapshots[idx1];
  const frac = idx1 > idx0 ? clamp((t - s0.t) / Math.max(1e-5, s1.t - s0.t), 0, 1) : 0;

  return sim.birdDefs.map((def, i) => {
    const b0 = s0.birds[i];
    const b1 = s1.birds[i];
    const isWrapJump = Math.abs(b1.x - b0.x) > 1000;
    return {
      id: def.id,
      species: def.species,
      tier: def.tier,
      parallax: def.parallax,
      worldX720: isWrapJump ? (frac > 0.5 ? b1.x : b0.x) : b0.x + (b1.x - b0.x) * frac,
      yFrac: b0.yFrac + (b1.yFrac - b0.yFrac) * frac,
      scale: def.scale,
      alpha: def.alpha,
      count: def.count,
      vx720: b0.vx + (b1.vx - b0.vx) * frac,
      wingPhase: b0.wingPhase + (b1.wingPhase - b0.wingPhase) * frac,
      glideFactor: b0.glideFactor + (b1.glideFactor - b0.glideFactor) * frac,
    };
  });
}

/**
 * Queries nearby midground / trail / canopy wildlife encounters around the protagonist
 * so facial expressions, head glances, and two-shot camera framing respond organically.
 */
export function resolveActiveEncounterReaction(
  scenes: SceneConfig[],
  globalTimeSec: number,
  worldScroll720: number,
  charX720: number
): EncounterReactionResult {
  const samples = resolveWildlifeFrame(scenes, globalTimeSec);
  let bestScore = -1;
  let bestSample: WildlifeFrameSample | null = null;
  let bestScreenDx = 0;

  for (const s of samples) {
    if (s.layer === 'far') continue;
    const parallax = s.layer === 'trail' ? 1.0 : 0.62;
    const sx = s.worldX720 - worldScroll720 * parallax;
    if (sx < 110 || sx > 1170) continue;

    const dx = sx - charX720;
    const absDx = Math.abs(dx);
    if (absDx > 520) continue;

    const prox = clamp(1 - absDx / 520, 0, 1);
    const catBonus =
      s.category === 'predator'
        ? 1.45
        : s.category === 'megafauna'
          ? 1.35
          : s.category === 'primate' || s.species === 'giraffe'
            ? 1.25
            : s.category === 'reptile_amphibian'
              ? 1.15
              : 0.9;
    const score = prox * catBonus;
    if (score > bestScore) {
      bestScore = score;
      bestSample = s;
      bestScreenDx = dx;
    }
  }

  if (!bestSample || bestScore < 0.22) {
    return {
      hasEncounter: false,
      expression: null,
      expressionWeight: 0,
      lookDirX: 0,
      cameraFocusBiasX720: 0,
      encounterSpecies: null,
    };
  }

  const absDx = Math.abs(bestScreenDx);
  const expressionWeight = clamp((1 - absDx / 500) * 1.15, 0.25, 1.0);
  // Subtle camera pan towards midpoint between protagonist and passing encounter (max ~38px at 720p)
  const cameraFocusBiasX720 = clamp(bestScreenDx * 0.11 * expressionWeight, -38, 38);

  return {
    hasEncounter: true,
    expression: bestSample.protagonistReaction,
    expressionWeight,
    lookDirX: Math.sign(bestScreenDx),
    cameraFocusBiasX720,
    encounterSpecies: bestSample.species,
  };
}
