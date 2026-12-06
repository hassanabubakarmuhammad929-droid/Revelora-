import {
  ActionMode,
  BehaviorPropAnchor,
  BoilTarget,
  CameraFraming,
  CharacterBehaviorState,
  CommunityPresetKind,
  CustomEnvironmentProfile,
  EnvironmentId,
  FacialExpression,
  FoodKind,
  OverlayConfig,
  PropType,
  SceneConfig,
  SceneRegionProfile,
  TimeOfDay,
  WalkDirection,
  WeatherType,
} from '../types/animation';
import {
  BehaviorFrameState,
  drawBiblicalCastFigure,
  renderBiblicalCharacter,
  SceneLightingContext,
} from './characterRenderer';
import {
  CHARACTER_SIZE_MULTIPLIER,
  resolveTimelineBehavior,
  WORLD_PX_PER_UNIT_720,
} from './behaviorController';
import { applyBoilingLineShader } from './boilingShader';
import {
  BotanicalLight,
  drawAndeanPunaTussock,
  drawDesertScrubBush,
  drawExcavationSurveyMarkers,
  drawFallenBranchAndRoots,
  drawMediterraneanOliveCypress,
  drawNaturalGrassCluster,
  drawNilePapyrusAndPalm,
  drawRealisticAcacia,
  drawRealisticAncientOak,
  drawRealisticConifer,
  drawRealisticDeadSnag,
  drawRealisticTreeFern,
  drawRestingBoulder,
  drawRestingLog,
  drawSandstoneOutcrop,
} from './botanicalRenderer';
import {
  drawBerryBushNode,
  drawFruitTreeNode,
  drawNutTreeAndFallenNutsNode,
  drawSoilPatchDigNode,
  drawWovenBasketDetailed,
} from './gatheringRenderer';
import { drawCaveHomeWithChildren } from './caveHomeRenderer';
import {
  drawLeafAndGrassPatch,
  drawNaturalStreamAndBank,
  drawNaturalStreamSurfaceOverlay,
  drawPrehistoricCaveInterior,
  drawPrehistoricWoodlandCamp,
  drawPrivacyThicketAndCutaway,
  drawWaterContainerProp,
  drawWoodlandInsects,
} from './hygieneRenderer';
import {
  drawDogonVillageWorld,
  drawDryingRackWorld,
  drawDzudzuanaCaveWorld,
  drawEgyptTempleWorld,
  drawExcavationSiteWorld,
  drawHadzaCampWorld,
  drawPrimitiveShelterWorld,
  drawSkinWaterContainerProp,
  drawVideo4DocumentaryOverlay,
} from './video4Renderer';
import {
  drawArmaVeiranaNeveWorld,
  drawLakeBaikalBurialWorld,
  drawStoneToolsAndTeethWorld,
  drawTsimaneCooperationWorld,
  drawUpwardSunRiverWorld,
} from './video5Renderer';
import {
  drawBiblicalVillageWorld,
  drawEmptyTombWorld,
  drawGalileeShoresWorld,
  drawGethsemaneOrGolgothaWorld,
  drawJordanRiverWorld,
  drawSecondTempleJerusalemWorld,
  drawUpperRoomAndSynagogueWorld,
} from './biblicalWorldRenderer';
import {
  drawCatalogWildlifeSample,
  drawRealisticAntelope,
  drawRealisticCamelid,
  drawRealisticDeer,
  drawRealisticElephant,
  drawRealisticMammoth,
  WildlifeBehavior,
  WildlifeLight,
  WildlifeSpecies,
} from './wildlifeRenderer';
import { drawRealisticBird } from './microWildlifeRenderer';
import { getSpeciesSpec, WildlifeAudioGroup } from './wildlifeCatalog';
import {
  getWildlifeDepthScale,
  MegafaunaVocalKind,
  resolveActiveEncounterReaction,
  resolveBirdFlocksFrame,
  resolveWildlifeFrame,
} from './wildlifeSimulation';
import {
  drawAnimatedChannelTitleOverlay,
  drawDocumentaryBrandingOverlays,
} from './brandingOverlay';

let offscreenCharCanvas: HTMLCanvasElement | null = null;
let offscreenFullCanvas: HTMLCanvasElement | null = null;

function getOffscreenLayer(
  existing: HTMLCanvasElement | null,
  width: number,
  height: number
): HTMLCanvasElement {
  const c = existing ?? document.createElement('canvas');
  if (c.width !== width || c.height !== height) {
    c.width = width;
    c.height = height;
  }
  return c;
}

interface EnvPalette {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  sunColor: string;
  sunAlpha: number;
  farHill: string;
  midHill: string;
  nearHill: string;
  nearProp: string;
  groundTop: string;
  groundBottom: string;
  pathColor: string;
  silhouette: string;
  accentGlow: string;
}

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function lerpHex(hexA: string, hexB: string, t: number): string {
  const u = clamp(t, 0, 1);
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * u);
  const g = Math.round(g1 + (g2 - g1) * u);
  const b = Math.round(b1 + (b2 - b1) * u);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function lerpPalette(a: EnvPalette, b: EnvPalette, t: number): EnvPalette {
  return {
    skyTop: lerpHex(a.skyTop, b.skyTop, t),
    skyMid: lerpHex(a.skyMid, b.skyMid, t),
    skyHorizon: lerpHex(a.skyHorizon, b.skyHorizon, t),
    sunColor: lerpHex(a.sunColor, b.sunColor, t),
    sunAlpha: a.sunAlpha + (b.sunAlpha - a.sunAlpha) * t,
    farHill: lerpHex(a.farHill, b.farHill, t),
    midHill: lerpHex(a.midHill, b.midHill, t),
    nearHill: lerpHex(a.nearHill, b.nearHill, t),
    nearProp: lerpHex(a.nearProp, b.nearProp, t),
    groundTop: lerpHex(a.groundTop, b.groundTop, t),
    groundBottom: lerpHex(a.groundBottom, b.groundBottom, t),
    pathColor: lerpHex(a.pathColor, b.pathColor, t),
    silhouette: lerpHex(a.silhouette, b.silhouette, t),
    accentGlow: lerpHex(a.accentGlow, b.accentGlow, t),
  };
}

function getEffectiveBiome(
  env: EnvironmentId,
  customProfile?: CustomEnvironmentProfile
): Exclude<EnvironmentId, EnvironmentId.CUSTOM_ENVIRONMENT> {
  if (env === EnvironmentId.CUSTOM_ENVIRONMENT) {
    return customProfile?.baseBiome ?? EnvironmentId.GRASSLANDS;
  }
  return env;
}

function applyRegionProfileToPalette(
  base: EnvPalette,
  regionProfile?: SceneRegionProfile
): EnvPalette {
  if (!regionProfile) return base;
  let out = { ...base };
  const mood = regionProfile.skyMood;

  if (mood === 'high_altitude_crisp') {
    out = {
      ...out,
      skyTop: '#36618C',
      skyMid: '#7FA8C9',
      skyHorizon: '#DCE7F0',
      sunColor: '#FFFDF5',
      sunAlpha: 0.85,
      farHill: '#5A7084',
      midHill: '#637178',
      nearHill: '#5A615B',
      accentGlow: '#C9E1F2',
    };
  } else if (mood === 'cool_daylight') {
    out = {
      ...out,
      skyTop: '#4A6E8C',
      skyMid: '#8FAEC4',
      skyHorizon: '#DCE6ED',
      sunColor: '#FFFBF0',
      sunAlpha: 0.78,
      accentGlow: '#D1E4F0',
    };
  } else if (mood === 'overcast_mist') {
    out = {
      ...out,
      skyTop: '#5B6C6E',
      skyMid: '#8F9FA0',
      skyHorizon: '#CBD4CF',
      sunColor: '#F3F6EE',
      sunAlpha: 0.45,
      accentGlow: '#C7D6CF',
    };
  } else if (mood === 'dawn_cool') {
    out = {
      ...out,
      skyTop: '#445873',
      skyMid: '#919CAE',
      skyHorizon: '#E4CFC2',
      sunColor: '#FFF1DB',
      sunAlpha: 0.78,
    };
  } else if (mood === 'dusk_cool') {
    out = {
      ...out,
      skyTop: '#1E283F',
      skyMid: '#465675',
      skyHorizon: '#98A0B2',
      sunColor: '#E5EBF5',
      sunAlpha: 0.5,
    };
  }

  if (regionProfile.soilTopOverride) {
    out.groundTop = regionProfile.soilTopOverride;
    out.pathColor = lerpHex(regionProfile.soilTopOverride, '#8C806A', 0.28);
  }
  if (regionProfile.soilBottomOverride) {
    out.groundBottom = regionProfile.soilBottomOverride;
    out.silhouette = lerpHex(regionProfile.soilBottomOverride, '#151210', 0.48);
  }
  if (regionProfile.rockToneOverride) {
    out.nearProp = regionProfile.rockToneOverride;
  }

  return out;
}

function getBiomePalette(
  env: EnvironmentId,
  time: TimeOfDay,
  customProfile?: CustomEnvironmentProfile,
  regionProfile?: SceneRegionProfile
): EnvPalette {
  const effective = getEffectiveBiome(env, customProfile);
  const isNightOrFire = time === TimeOfDay.FIRELIGHT;
  const isDusk = time === TimeOfDay.DUSK;
  const isDawn = time === TimeOfDay.DAWN;
  const isGolden = time === TimeOfDay.GOLDEN_HOUR;

  let basePalette: EnvPalette;
  switch (effective) {
    case EnvironmentId.SNOWY_LANDSCAPE:
      if (isNightOrFire) {
        return {
          skyTop: '#111A29',
          skyMid: '#1F3147',
          skyHorizon: '#425970',
          sunColor: '#DCE8F5',
          sunAlpha: 0.45,
          farHill: '#2B3E52',
          midHill: '#3B5166',
          nearHill: '#4C647A',
          nearProp: '#586F82',
          groundTop: '#8FA4B5',
          groundBottom: '#65788A',
          pathColor: '#768B9C',
          silhouette: '#1D2936',
          accentGlow: '#8FBCE6',
        };
      }
      if (isGolden || isDawn) {
        return {
          skyTop: '#4A637D',
          skyMid: '#98A9B8',
          skyHorizon: '#F2C99F',
          sunColor: '#FFE5BD',
          sunAlpha: 0.84,
          farHill: '#72899E',
          midHill: '#889EB2',
          nearHill: '#9EB3C4',
          nearProp: '#A4B8C7',
          groundTop: '#DDE6EE',
          groundBottom: '#B0C2D1',
          pathColor: '#B8C5D0',
          silhouette: '#465769',
          accentGlow: '#F5C487',
        };
      }
      return {
        skyTop: '#6A869E',
        skyMid: '#A5B9C9',
        skyHorizon: '#E1EBF2',
        sunColor: '#FFFDF5',
        sunAlpha: 0.78,
        farHill: '#88A0B5',
        midHill: '#9FB4C7',
        nearHill: '#B4C7D6',
        nearProp: '#96ACC0',
        groundTop: '#E7EFF5',
        groundBottom: '#C0D0DE',
        pathColor: '#C5D2DD',
        silhouette: '#4B5E70',
        accentGlow: '#D6E8F7',
      };

    case EnvironmentId.ANCIENT_FOREST:
      if (isNightOrFire) {
        return {
          skyTop: '#0E1917',
          skyMid: '#1A2D28',
          skyHorizon: '#2D453B',
          sunColor: '#D6E5D8',
          sunAlpha: 0.35,
          farHill: '#172620',
          midHill: '#203329',
          nearHill: '#294033',
          nearProp: '#1A2920',
          groundTop: '#2E3B28',
          groundBottom: '#1C2418',
          pathColor: '#3E3829',
          silhouette: '#121C16',
          accentGlow: '#6E997B',
        };
      }
      return {
        skyTop: isDawn ? '#466156' : '#58786A',
        skyMid: isGolden ? '#9BB296' : '#8BA897',
        skyHorizon: isDawn || isGolden ? '#E6D6AE' : '#D5E3CE',
        sunColor: '#FFF4D2',
        sunAlpha: 0.75,
        farHill: '#4C6657',
        midHill: '#395242',
        nearHill: '#2F4637',
        nearProp: '#24382A',
        groundTop: '#4A5B3B',
        groundBottom: '#2F3B26',
        pathColor: '#69553B',
        silhouette: '#203025',
        accentGlow: '#DFCFA0',
      };

    case EnvironmentId.ROCKY_WILDERNESS:
      if (isNightOrFire || isDusk) {
        return {
          skyTop: '#252B36',
          skyMid: '#584B52',
          skyHorizon: '#C7805C',
          sunColor: '#FFD19A',
          sunAlpha: 0.65,
          farHill: '#48454A',
          midHill: '#574F4B',
          nearHill: '#4A433E',
          nearProp: '#5C5248',
          groundTop: '#615548',
          groundBottom: '#3B322A',
          pathColor: '#756657',
          silhouette: '#241F1C',
          accentGlow: '#E8A56B',
        };
      }
      return {
        skyTop: isDawn ? '#5C6978' : '#5B7487',
        skyMid: isGolden ? '#BAA58E' : '#A1B0B8',
        skyHorizon: isGolden ? '#EDD0A3' : '#DED6C6',
        sunColor: '#FFF3D4',
        sunAlpha: 0.82,
        farHill: '#6E7478',
        midHill: '#6A655D',
        nearHill: '#5E564C',
        nearProp: '#706354',
        groundTop: '#766756',
        groundBottom: '#4C4136',
        pathColor: '#8B7965',
        silhouette: '#2B241E',
        accentGlow: '#E2C99A',
      };

    case EnvironmentId.MOUNTAIN_LANDSCAPE:
      if (isNightOrFire || isDusk) {
        return {
          skyTop: '#1A2333',
          skyMid: '#3C4761',
          skyHorizon: '#BA765E',
          sunColor: '#FFD6A0',
          sunAlpha: 0.62,
          farHill: '#394659',
          midHill: '#424E5B',
          nearHill: '#3D464B',
          nearProp: '#394142',
          groundTop: '#4F564F',
          groundBottom: '#303531',
          pathColor: '#66635A',
          silhouette: '#1E2326',
          accentGlow: '#E6AD7E',
        };
      }
      return {
        skyTop: isDawn ? '#465D75' : '#4E6F8C',
        skyMid: isGolden ? '#A89B94' : '#90ABB8',
        skyHorizon: isGolden || isDawn ? '#ECC9A2' : '#DCE4DF',
        sunColor: '#FFF5DA',
        sunAlpha: 0.82,
        farHill: '#63788A',
        midHill: '#5A6D75',
        nearHill: '#4F605C',
        nearProp: '#48524A',
        groundTop: '#646D58',
        groundBottom: '#3E4537',
        pathColor: '#7A7463',
        silhouette: '#262E29',
        accentGlow: '#D8E3E6',
      };

    case EnvironmentId.GRASSLANDS:
      if (isNightOrFire || isDusk) {
        return {
          skyTop: '#23283B',
          skyMid: '#6E4C53',
          skyHorizon: '#D48B57',
          sunColor: '#FFD38E',
          sunAlpha: 0.68,
          farHill: '#4F493C',
          midHill: '#595138',
          nearHill: '#4B452B',
          nearProp: '#3E3924',
          groundTop: '#6A6136',
          groundBottom: '#413B20',
          pathColor: '#7D6F47',
          silhouette: '#262315',
          accentGlow: '#E6AE5E',
        };
      }
      return {
        skyTop: isDawn ? '#5C728A' : '#5584A3',
        skyMid: isGolden ? '#C5B084' : '#9BC0CF',
        skyHorizon: isGolden ? '#F2D399' : '#EAE4C8',
        sunColor: '#FFF6D4',
        sunAlpha: 0.88,
        farHill: '#7A835F',
        midHill: '#787D49',
        nearHill: '#6B6E3A',
        nearProp: '#595B2E',
        groundTop: '#857C44',
        groundBottom: '#524D29',
        pathColor: '#948354',
        silhouette: '#33311A',
        accentGlow: '#F2D98D',
      };

    case EnvironmentId.DESERT:
      if (isNightOrFire || isDusk) {
        return {
          skyTop: '#241826',
          skyMid: '#6B3438',
          skyHorizon: '#D97443',
          sunColor: '#FFBA70',
          sunAlpha: 0.72,
          farHill: '#6E3C2B',
          midHill: '#7C452C',
          nearHill: '#6B3B25',
          nearProp: '#5B3320',
          groundTop: '#8A522E',
          groundBottom: '#57311B',
          pathColor: '#9E6239',
          silhouette: '#361D12',
          accentGlow: '#F29A52',
        };
      }
      return {
        skyTop: isDawn ? '#7A5F6E' : '#B86F3E',
        skyMid: isDawn ? '#CE8B63' : '#E3A765',
        skyHorizon: '#F7D59C',
        sunColor: '#FFF2C8',
        sunAlpha: 0.9,
        farHill: '#B87A4B',
        midHill: '#B06E3E',
        nearHill: '#9E5F34',
        nearProp: '#854D28',
        groundTop: '#C48449',
        groundBottom: '#8A562B',
        pathColor: '#D19358',
        silhouette: '#4D2B15',
        accentGlow: '#FAD184',
      };

    case EnvironmentId.RIVER_VALLEY:
      if (isNightOrFire || isDusk) {
        return {
          skyTop: '#1C2233',
          skyMid: '#443E57',
          skyHorizon: '#B8725A',
          sunColor: '#FFD19C',
          sunAlpha: 0.55,
          farHill: '#303347',
          midHill: '#3F4152',
          nearHill: '#454852',
          nearProp: '#33363B',
          groundTop: '#4D4B41',
          groundBottom: '#2D2C26',
          pathColor: '#635A49',
          silhouette: '#1F2126',
          accentGlow: '#E89B74',
        };
      }
      return {
        skyTop: isDawn ? '#4E6B80' : '#527B94',
        skyMid: isGolden ? '#A8B09E' : '#8BB0BF',
        skyHorizon: isGolden ? '#EED09D' : '#E8D9B5',
        sunColor: '#FFF6D6',
        sunAlpha: 0.85,
        farHill: '#627B87',
        midHill: '#5D6E6B',
        nearHill: '#566158',
        nearProp: '#4E5348',
        groundTop: '#76725B',
        groundBottom: '#4B483A',
        pathColor: '#8B7B60',
        silhouette: '#2F3633',
        accentGlow: '#9ED4E0',
      };

    case EnvironmentId.CAVE_SURROUNDINGS:
      if (isNightOrFire || isDusk) {
        return {
          skyTop: '#1D141F',
          skyMid: '#3C2430',
          skyHorizon: '#9C4D33',
          sunColor: '#FFAF66',
          sunAlpha: 0.6,
          farHill: '#36242C',
          midHill: '#4A312E',
          nearHill: '#573A32',
          nearProp: '#5C3C30',
          groundTop: '#5E4534',
          groundBottom: '#36271E',
          pathColor: '#75563F',
          silhouette: '#261A18',
          accentGlow: '#FF8D3B',
        };
      }
      return {
        skyTop: '#5A5566',
        skyMid: '#A6785D',
        skyHorizon: '#ECC086',
        sunColor: '#FFE1A8',
        sunAlpha: 0.8,
        farHill: '#6E514A',
        midHill: '#85604F',
        nearHill: '#755240',
        nearProp: '#6B4C3C',
        groundTop: '#8A674C',
        groundBottom: '#573F2D',
        pathColor: '#9C7858',
        silhouette: '#3D2A22',
        accentGlow: '#F09D51',
      };

    case EnvironmentId.AFRICAN_SAVANNA:
    default:
      if (isNightOrFire) {
        return {
          skyTop: '#1B1424',
          skyMid: '#3D273B',
          skyHorizon: '#9C4D32',
          sunColor: '#F5D6A3',
          sunAlpha: 0.45,
          farHill: '#38252E',
          midHill: '#4A312A',
          nearHill: '#472E22',
          nearProp: '#3B261C',
          groundTop: '#5E3D26',
          groundBottom: '#382315',
          pathColor: '#6E492D',
          silhouette: '#241712',
          accentGlow: '#E88846',
        };
      }
      if (isDusk) {
        return {
          skyTop: '#3E2942',
          skyMid: '#9B4C43',
          skyHorizon: '#EDA158',
          sunColor: '#FFD17D',
          sunAlpha: 0.85,
          farHill: '#6E3B36',
          midHill: '#78442E',
          nearHill: '#683B26',
          nearProp: '#57331F',
          groundTop: '#8C522B',
          groundBottom: '#573118',
          pathColor: '#9E6137',
          silhouette: '#361D12',
          accentGlow: '#F59F4E',
        };
      }
      basePalette = {
        skyTop: isDawn ? '#705166' : '#CF7B42',
        skyMid: isDawn ? '#D48155' : '#E8A554',
        skyHorizon: '#FAD48B',
        sunColor: '#FFF0C2',
        sunAlpha: 0.9,
        farHill: '#A35E33',
        midHill: '#8F4D26',
        nearHill: '#7C4220',
        nearProp: '#6E3A1C',
        groundTop: '#A86131',
        groundBottom: '#6E3C1B',
        pathColor: '#BA723E',
        silhouette: '#472512',
        accentGlow: '#FAD17B',
      };
  }
  return applyRegionProfileToPalette(basePalette, regionProfile);
}

interface SolarAtmosphere {
  palette: EnvPalette;
  sunHeight: number;
  sunXFrac: number;
  sunYFrac: number;
  sunsetWarmth: number;
  twilightDepth: number;
  shadowDirX: number;
  shadowLength: number;
  shadowOpacity: number;
  fireFlicker: number;
}

function getFireFlickerPulse(timeSec: number, seedOffset = 0): number {
  const f1 = Math.sin(timeSec * 11.7 + seedOffset) * 0.45;
  const f2 = Math.sin(timeSec * 19.3 + seedOffset * 1.7 + 1.2) * 0.32;
  const f3 = Math.cos(timeSec * 29.1 + seedOffset * 2.3) * 0.23;
  return clamp(0.5 + (f1 + f2 + f3) * 0.5, 0, 1);
}

const BIBLICAL_TARGET_OBJECTS = new Set([
  'nazareth_village',
  'capernaum_village',
  'jerusalem_temple',
  'galilee_boats',
  'jordan_river',
  'synagogue_hall',
  'upper_room',
  'gethsemane_grove',
  'golgotha_hill',
  'empty_tomb',
  'bethany_house',
]);

function isBiblical25DScene(scene: SceneConfig): boolean {
  if (scene.id.startsWith('v4_') || scene.id.includes('v5_')) return false;
  const tgt = scene.gathering?.targetObject;
  return (
    scene.video3Meta?.protagonistId === 'jesus' ||
    scene.id.startsWith('rev_') ||
    Boolean(tgt && BIBLICAL_TARGET_OBJECTS.has(tgt))
  );
}

function computeSolarAtmosphere(
  scene: SceneConfig,
  globalTimeSec: number,
  totalDurationSec: number
): SolarAtmosphere {
  // Subtle natural progression across the full documentary (never jarring sudden jumps)
  const prog = clamp(globalTimeSec / Math.max(60, totalDurationSec), 0, 1);
  const smoothProg = prog * prog * (3 - 2 * prog);
  const travelSign = scene.direction === WalkDirection.LEFT ? -1 : 1;
  const isBiblical25D = isBiblical25DScene(scene);

  const evalPaletteForTime = (tMode: TimeOfDay): EnvPalette => {
    const raw = getBiomePalette(
      scene.environment,
      tMode,
      scene.customProfile,
      scene.regionProfile
    );
    if (!isBiblical25D) return raw;
    if (
      tMode === TimeOfDay.DAYLIGHT &&
      scene.environment !== EnvironmentId.DESERT &&
      scene.environment !== EnvironmentId.CAVE_SURROUNDINGS
    ) {
      return {
        ...raw,
        skyTop: '#2E8CE6',
        skyMid: '#73C2F8',
        skyHorizon: '#C9EBFE',
        sunColor: '#FFFDF0',
        sunAlpha: 0.94,
        farHill: '#6E8DB8',
        midHill: '#79A066',
        nearHill: '#8BAE4B',
        nearProp: '#CFA469',
        groundTop: '#A4B844',
        groundBottom: '#6D822A',
        pathColor: '#E3B97D',
        silhouette: '#2B3A1E',
        accentGlow: '#FFE7A3',
      };
    }
    if (
      tMode === TimeOfDay.GOLDEN_HOUR &&
      scene.environment !== EnvironmentId.DESERT &&
      scene.environment !== EnvironmentId.CAVE_SURROUNDINGS
    ) {
      return {
        ...raw,
        skyTop: '#4188D6',
        skyMid: '#8EC6F2',
        skyHorizon: '#F9DFAA',
        sunColor: '#FFF3C4',
        sunAlpha: 0.94,
        farHill: '#788FB0',
        midHill: '#88A15E',
        nearHill: '#99AD4A',
        nearProp: '#D6A86C',
        groundTop: '#A9B647',
        groundBottom: '#6E7A2B',
        pathColor: '#E5BA7C',
        silhouette: '#2D341C',
        accentGlow: '#FFE291',
      };
    }
    if (
      tMode === TimeOfDay.DAWN &&
      scene.environment !== EnvironmentId.DESERT &&
      scene.environment !== EnvironmentId.CAVE_SURROUNDINGS
    ) {
      return {
        ...raw,
        skyTop: '#3592E8',
        skyMid: '#7DC9FA',
        skyHorizon: '#F9E3C2',
        sunColor: '#FFFDF0',
        sunAlpha: 0.94,
        farHill: '#7090BA',
        midHill: '#78A064',
        nearHill: '#8BAE4B',
        nearProp: '#CFA469',
        groundTop: '#A4B844',
        groundBottom: '#6D822A',
        pathColor: '#E3B97D',
        silhouette: '#2B3A1E',
        accentGlow: '#FFE6A1',
      };
    }
    return raw;
  };

  const skyMood = scene.regionProfile?.skyMood ?? 'default';
  const keepCoolDaylight =
    skyMood === 'high_altitude_crisp' ||
    skyMood === 'cool_daylight' ||
    skyMood === 'overcast_mist';

  let palette = evalPaletteForTime(scene.timeOfDay);
  let sunHeight = 0.56;
  let sunsetWarmth = keepCoolDaylight ? 0.06 : isBiblical25D ? 0.1 : 0.22;
  let twilightDepth = 0.0;

  if (scene.timeOfDay === TimeOfDay.DAYLIGHT) {
    sunHeight = 0.78 - smoothProg * 0.22;
    if (keepCoolDaylight || isBiblical25D) {
      sunsetWarmth = isBiblical25D ? 0.08 : 0.06;
    } else {
      const goldenT = clamp((smoothProg - 0.35) / 0.65, 0, 1) * 0.55;
      palette = lerpPalette(
        evalPaletteForTime(TimeOfDay.DAYLIGHT),
        evalPaletteForTime(TimeOfDay.GOLDEN_HOUR),
        goldenT
      );
      sunsetWarmth = goldenT * 0.65;
    }
  } else if (scene.timeOfDay === TimeOfDay.GOLDEN_HOUR) {
    sunHeight = 0.48 - smoothProg * 0.32;
    const duskT = isBiblical25D
      ? clamp((smoothProg - 0.55) / 0.45, 0, 1) * 0.32
      : clamp((smoothProg - 0.35) / 0.65, 0, 1) * 0.55;
    palette = lerpPalette(
      evalPaletteForTime(TimeOfDay.GOLDEN_HOUR),
      evalPaletteForTime(TimeOfDay.DUSK),
      duskT
    );
    sunsetWarmth = 0.48 + Math.sin(smoothProg * Math.PI * 0.85) * 0.35;
    twilightDepth = duskT * 0.35;
  } else if (scene.timeOfDay === TimeOfDay.DUSK) {
    sunHeight = 0.24 - smoothProg * 0.22;
    const fireT = clamp(smoothProg * 0.65, 0, 1);
    palette = lerpPalette(
      evalPaletteForTime(TimeOfDay.DUSK),
      evalPaletteForTime(TimeOfDay.FIRELIGHT),
      fireT
    );
    sunsetWarmth = skyMood === 'dusk_cool' ? 0.14 : (1 - smoothProg * 0.4) * 0.72;
    twilightDepth = 0.35 + fireT * 0.45;
  } else if (scene.timeOfDay === TimeOfDay.DAWN) {
    sunHeight = isBiblical25D ? 0.46 + smoothProg * 0.26 : 0.14 + smoothProg * 0.42;
    const warmT = isBiblical25D
      ? smoothProg * 0.25
      : skyMood === 'dawn_cool'
        ? smoothProg * 0.2
        : smoothProg * 0.55;
    palette = lerpPalette(
      evalPaletteForTime(TimeOfDay.DAWN),
      evalPaletteForTime(TimeOfDay.GOLDEN_HOUR),
      warmT
    );
    sunsetWarmth = isBiblical25D ? 0.11 : skyMood === 'dawn_cool' ? 0.16 : 0.38 - smoothProg * 0.12;
    twilightDepth = isBiblical25D ? 0.04 : (1 - smoothProg) * 0.2;
  } else {
    sunHeight = 0.04;
    sunsetWarmth = 0.22;
    twilightDepth = 0.72;
  }

  const baseSunX = scene.direction === WalkDirection.LEFT ? 0.28 : 0.72;
  const sunXFrac = baseSunX + (smoothProg - 0.5) * travelSign * 0.08;
  const sunYFrac = clamp(0.82 - sunHeight * 0.66, 0.16, 0.92);

  const relSunX = sunXFrac - 0.5;
  const shadowDirX = clamp(-relSunX * 2.5 - travelSign * 0.1, -0.95, 0.95);
  const clampedSun = Math.max(0.05, sunHeight);
  const shadowLength = clamp(0.78 + (1 - clampedSun) * 1.38, 0.82, 2.25);
  const shadowOpacity = clamp(
    0.30 - twilightDepth * 0.11 + sunsetWarmth * 0.05,
    0.15,
    0.36
  );

  return {
    palette,
    sunHeight,
    sunXFrac,
    sunYFrac,
    sunsetWarmth: clamp(sunsetWarmth, 0, 1),
    twilightDepth: clamp(twilightDepth, 0, 1),
    shadowDirX,
    shadowLength,
    shadowOpacity,
    fireFlicker: getFireFlickerPulse(globalTimeSec),
  };
}

function lerpSolarAtmosphere(
  a: SolarAtmosphere,
  b: SolarAtmosphere,
  t: number
): SolarAtmosphere {
  const w = clamp(t, 0, 1);
  return {
    palette: lerpPalette(a.palette, b.palette, w),
    sunHeight: a.sunHeight + (b.sunHeight - a.sunHeight) * w,
    sunXFrac: a.sunXFrac + (b.sunXFrac - a.sunXFrac) * w,
    sunYFrac: a.sunYFrac + (b.sunYFrac - a.sunYFrac) * w,
    sunsetWarmth: a.sunsetWarmth + (b.sunsetWarmth - a.sunsetWarmth) * w,
    twilightDepth: a.twilightDepth + (b.twilightDepth - a.twilightDepth) * w,
    shadowDirX: a.shadowDirX + (b.shadowDirX - a.shadowDirX) * w,
    shadowLength: a.shadowLength + (b.shadowLength - a.shadowLength) * w,
    shadowOpacity: a.shadowOpacity + (b.shadowOpacity - a.shadowOpacity) * w,
    fireFlicker: a.fireFlicker + (b.fireFlicker - a.fireFlicker) * w,
  };
}

function drawAmbientAirborneMotes(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  groundY: number,
  timeSec: number,
  worldScrollPx: number,
  solar: SolarAtmosphere,
  opts: {
    hasFireEmbers: boolean;
    hasStreamGlow: boolean;
    coldAirStr: number;
    exteriorAlpha: number;
    weather: WeatherType;
    padX: number;
  }
) {
  const spanW = width + opts.padX * 2;
  ctx.save();

  // 1. Warm drifting sunlit dust / pollen motes in open sunlit scenes
  if (opts.exteriorAlpha > 0.15 && solar.twilightDepth < 0.55 && opts.weather !== WeatherType.RAIN) {
    const moteAlpha = clamp((1 - solar.twilightDepth * 1.4) * (0.28 + solar.sunsetWarmth * 0.25), 0.1, 0.45);
    const moteColor = solar.sunsetWarmth > 0.25 ? '255, 224, 162' : '255, 246, 222';
    for (let i = 0; i < 20; i++) {
      const r1 = hash(i * 4.7 + 11.2);
      const r2 = hash(i * 9.3 + 5.1);
      const x =
        (((r1 * spanW - worldScrollPx * 0.35 + Math.sin(timeSec * 0.45 + i * 1.7) * 28) %
          spanW +
          spanW) %
          spanW) -
        opts.padX;
      const y =
        height * 0.14 +
        r2 * (groundY - height * 0.12) +
        Math.cos(timeSec * 0.55 + i * 2.1) * 14;
      const pulse = 0.45 + 0.55 * Math.sin(timeSec * 1.6 + i * 2.4);
      const radius = 1.0 + (i % 3) * 0.55;
      ctx.fillStyle = `rgba(${moteColor}, ${(moteAlpha * pulse * opts.exteriorAlpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2. Rising glowing campfire embers near hearth / dusk scenes
  if (opts.hasFireEmbers) {
    for (let i = 0; i < 14; i++) {
      const cyc = (timeSec * (0.26 + (i % 4) * 0.06) + i * 0.19) % 1;
      const baseX = width * (0.25 + ((i * 29) % 55) / 100);
      const swayX = Math.sin(timeSec * 2.4 + i * 1.8) * (10 + cyc * 18);
      const ex = baseX + swayX;
      const ey = groundY + 18 - cyc * height * 0.52;
      const fade = Math.sin(cyc * Math.PI);
      const r = (1.1 + (i % 2) * 0.65) * (1 - cyc * 0.35);
      ctx.fillStyle =
        i % 3 === 0
          ? `rgba(255, 226, 130, ${(fade * 0.72).toFixed(3)})`
          : `rgba(251, 134, 48, ${(fade * 0.65).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Soft shimmering mist wisps over active streams / riverbanks
  if (opts.hasStreamGlow && opts.exteriorAlpha > 0.15) {
    for (let i = 0; i < 5; i++) {
      const drift = (((timeSec * 18 + i * 210 - worldScrollPx * 0.45) % spanW) + spanW) % spanW - opts.padX;
      const wy = groundY - 6 - (i % 3) * 14 + Math.sin(timeSec * 0.9 + i) * 4;
      const grad = ctx.createRadialGradient(drift, wy, 4, drift, wy, 68);
      grad.addColorStop(0, `rgba(224, 242, 248, ${(0.09 * opts.exteriorAlpha).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(224, 242, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(drift, wy, 68, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Crisp drifting ice crystals during exposed cold air
  if (opts.coldAirStr > 0.25 && opts.exteriorAlpha > 0.1) {
    for (let i = 0; i < 16; i++) {
      const cyc = (timeSec * (0.42 + (i % 3) * 0.11) + i * 0.13) % 1;
      const cx = width * (1.08 - cyc * 1.24) + Math.cos(i * 3.1) * 40;
      const cy = height * (0.14 + ((i * 43) % 72) / 100) + Math.sin(timeSec * 2 + i) * 8;
      ctx.fillStyle = `rgba(232, 244, 255, ${(opts.coldAirStr * 0.42).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(cx, cy, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawGeologicalMountainRange(
  ctx: CanvasRenderingContext2D,
  width: number,
  baseY: number,
  amplitude: number,
  scrollOffset: number,
  seed: number,
  baseColor: string,
  solar: SolarAtmosphere,
  jaggedness = 0.35,
  snowLineFrac = 0,
  aerialBlend = 0.25,
  padX = 0
) {
  const step = Math.max(10, Math.floor(width / 84));
  const startX = -padX - step;
  const endX = width + padX + step;
  const smooth01 = (v: number) => {
    const c = Math.max(0, Math.min(1, v));
    return c * c * (3 - 2 * c);
  };
  const pts: { x: number; y: number }[] = [];
  for (let x = startX; x <= endX; x += step) {
    const worldX = x + scrollOffset;
    // Slowly changing geological macro-zones along travel distance:
    // foothills -> flat-topped sandstone mesas -> highland peaks -> wide valley basins
    const mesaZone = smooth01(
      (Math.sin(worldX * 0.00027 + seed * 1.93) * 0.5 + 0.5 - 0.34) / 0.42
    );
    const peakZone = smooth01(
      (Math.cos(worldX * 0.00019 - seed * 2.41) * 0.5 + 0.5 - 0.32) / 0.45
    );
    const valleyDip = smooth01(
      (Math.sin(worldX * 0.00033 + seed * 5.17) * 0.5 + 0.5 - 0.56) / 0.38
    );

    const ampScale = (0.64 + peakZone * 0.68) * (1 - valleyDip * 0.48);
    const localAmp = amplitude * ampScale;

    const asym = Math.sin(worldX * 0.00145 + Math.sin(worldX * 0.00052 + seed) * 1.45);
    const n1 = asym * localAmp * 0.68;
    const n2 = Math.sin(worldX * 0.00293 + seed * 2.31) * (localAmp * 0.42);
    const n3 =
      Math.cos(worldX * 0.00637 + seed * 4.17) *
      (localAmp * 0.25 * (0.55 + jaggedness));
    const n4 =
      Math.sin(worldX * 0.0139 + seed * 6.91) * (localAmp * 0.13 * jaggedness);
    const n5 =
      Math.cos(worldX * 0.0297 + seed * 9.43) * (localAmp * 0.06 * jaggedness);

    let raw = (n1 + n2) * 0.56 + localAmp * 0.48 + n3 + n4 + n5;
    if (mesaZone > 0.05) {
      const plateauCap = localAmp * (0.74 + Math.sin(worldX * 0.0008 + seed) * 0.08);
      const flattened = Math.min(raw, plateauCap) + (raw - plateauCap) * 0.08;
      raw = raw + (flattened - raw) * mesaZone * 0.88;
    }
    const hillHeight = Math.max(0, raw);
    pts.push({ x, y: baseY - hillHeight });
  }

  const ridgeColor = lerpHex(baseColor, solar.palette.skyHorizon, aerialBlend);
  const litSlopeColor = lerpHex(
    ridgeColor,
    lerpHex(solar.palette.sunColor, '#FFAF70', solar.sunsetWarmth * 0.5),
    0.16 + solar.sunsetWarmth * 0.14
  );
  const shadeSlopeColor = lerpHex(ridgeColor, solar.palette.silhouette, 0.22);

  ctx.beginPath();
  ctx.moveTo(startX, baseY + 260);
  for (const p of pts) ctx.lineTo(p.x, p.y);
  ctx.lineTo(pts[pts.length - 1]?.x ?? endX, baseY + 260);
  ctx.closePath();

  const rockGrad = ctx.createLinearGradient(0, baseY - amplitude * 1.15, 0, baseY + 30);
  rockGrad.addColorStop(0, ridgeColor);
  rockGrad.addColorStop(1, shadeSlopeColor);
  ctx.fillStyle = rockGrad;
  ctx.fill();

  const sunDir = solar.sunXFrac - 0.5 >= 0 ? 1 : -1;
  ctx.save();
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const next = pts[i + 1];
    const slope = (next.y - prev.y) / (next.x - prev.x || 1);
    const heightRatio = (baseY - curr.y) / Math.max(1, amplitude);
    if (heightRatio < 0.25) continue;

    const facingSun = slope * sunDir < 0;
    if (facingSun && Math.abs(slope) > 0.12) {
      ctx.fillStyle = litSlopeColor;
      ctx.globalAlpha = Math.min(0.45, Math.abs(slope) * 0.55);
      ctx.beginPath();
      ctx.moveTo(curr.x, curr.y);
      ctx.lineTo(curr.x - sunDir * 14, curr.y + amplitude * 0.24);
      ctx.lineTo(next.x, next.y + amplitude * 0.12);
      ctx.closePath();
      ctx.fill();
    }

    if (snowLineFrac > 0 && heightRatio > snowLineFrac) {
      ctx.fillStyle = lerpHex('#E8F1F8', solar.palette.skyHorizon, aerialBlend * 0.65);
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(curr.x, curr.y);
      ctx.lineTo(next.x, next.y);
      ctx.lineTo(curr.x + 4, curr.y + (baseY - curr.y) * 0.24);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSandDuneLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  baseY: number,
  amplitude: number,
  scrollOffset: number,
  seed: number,
  duneBaseColor: string,
  solar: SolarAtmosphere,
  aerialBlend: number,
  padX = 0
) {
  const step = Math.max(12, Math.floor(width / 72));
  const startX = -padX - step;
  const endX = width + padX + step;
  const pts: { x: number; y: number }[] = [];
  for (let x = startX; x <= endX; x += step) {
    const wx = x + scrollOffset;
    const h =
      Math.sin(wx * 0.0014 + seed) * amplitude * 0.55 +
      Math.sin(wx * 0.0031 + seed * 2.1) * amplitude * 0.28 +
      amplitude * 0.52;
    pts.push({ x, y: baseY - Math.max(2, h) });
  }

  const sunSideColor = lerpHex(
    lerpHex(duneBaseColor, solar.palette.sunColor, 0.25),
    solar.palette.skyHorizon,
    aerialBlend
  );
  const shadowSideColor = lerpHex(
    lerpHex(duneBaseColor, solar.palette.silhouette, 0.28),
    solar.palette.skyHorizon,
    aerialBlend
  );

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(startX, baseY + 220);
  for (const p of pts) ctx.lineTo(p.x, p.y);
  ctx.lineTo(pts[pts.length - 1]?.x ?? endX, baseY + 220);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, baseY - amplitude, 0, baseY + 40);
  grad.addColorStop(0, sunSideColor);
  grad.addColorStop(1, shadowSideColor);
  ctx.fillStyle = grad;
  ctx.fill();

  // Soft slip-face shadow on leeward side of sand dune crests
  ctx.fillStyle = shadowSideColor;
  ctx.globalAlpha = 0.34;
  for (let i = 1; i < pts.length - 1; i++) {
    const curr = pts[i];
    const next = pts[i + 1];
    if (next.y > curr.y + 0.8) {
      ctx.beginPath();
      ctx.moveTo(curr.x, curr.y);
      ctx.lineTo(next.x, next.y);
      ctx.lineTo(next.x + 18, baseY + 20);
      ctx.lineTo(curr.x + 6, baseY + 20);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBiblicalHorizonArchitecture(
  ctx: CanvasRenderingContext2D,
  width: number,
  groundY: number,
  scaleH: number,
  worldScrollPx: number,
  seed: number,
  solar: SolarAtmosphere,
  padX = 0
) {
  const chunkSpan = 880 * scaleH;
  const parallaxScroll = worldScrollPx * 0.28;
  const firstIdx = Math.floor((parallaxScroll - padX) / chunkSpan) - 1;
  const count = Math.ceil((width + padX * 2) / chunkSpan) + 3;

  const hazeBlend = 0.36;
  const wallLit = lerpHex('#EAD8B7', solar.palette.skyHorizon, hazeBlend);
  const wallShade = lerpHex('#BFA984', solar.palette.skyHorizon, hazeBlend);
  const archStone = lerpHex('#D8C39E', solar.palette.skyHorizon, hazeBlend + 0.04);
  const foliageDark = lerpHex('#3E6126', solar.palette.skyHorizon, hazeBlend);
  const inkLine = lerpHex('#2E2219', solar.palette.skyHorizon, 0.28);

  ctx.save();
  ctx.globalAlpha = 0.84;

  for (let i = 0; i < count; i++) {
    const idx = firstIdx + i;
    const h = hash(idx * 17.3 + seed * 0.41);
    const baseX = idx * chunkSpan - parallaxScroll + (h * 0.45 + 0.18) * chunkSpan;
    const ridgeY = groundY - (34 + hash(idx * 5.9 + seed) * 26) * scaleH;
    const motif = ((idx % 3) + 3) % 3;
    const sc = scaleH * (0.86 + hash(idx * 11.1 + seed) * 0.24);

    if (motif === 0) {
      // Distant Galilean Hilltop Village & Neighborhood Synagogue silhouette + cypresses
      ctx.strokeStyle = inkLine;
      ctx.lineWidth = 1.25;

      // Low terraced limestone retaining wall beneath hillside houses
      ctx.fillStyle = wallShade;
      ctx.fillRect(baseX - 96 * sc, ridgeY + 6 * sc, 210 * sc, 9 * sc);
      ctx.strokeRect(baseX - 96 * sc, ridgeY + 6 * sc, 210 * sc, 9 * sc);

      // Flat-roofed & domed whitewashed houses
      const boxes: Array<[number, number, number, number, boolean]> = [
        [-84, -20, 38, 26, false],
        [-38, -28, 44, 34, true],
        [58, -22, 42, 28, false],
      ];
      for (const [bx, by, bw, bh, hasDome] of boxes) {
        ctx.fillStyle = wallLit;
        ctx.fillRect(baseX + bx * sc, ridgeY + by * sc, bw * sc, bh * sc);
        ctx.strokeRect(baseX + bx * sc, ridgeY + by * sc, bw * sc, bh * sc);
        if (hasDome) {
          ctx.beginPath();
          ctx.arc(baseX + (bx + bw * 0.5) * sc, ridgeY + by * sc, bw * 0.28 * sc, Math.PI, 0, false);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Prominent hilltop Synagogue sanctuary with triangular pediment
      ctx.fillStyle = wallLit;
      ctx.fillRect(baseX + 8 * sc, ridgeY - 38 * sc, 46 * sc, 44 * sc);
      ctx.strokeRect(baseX + 8 * sc, ridgeY - 38 * sc, 46 * sc, 44 * sc);
      ctx.fillStyle = wallShade;
      ctx.beginPath();
      ctx.moveTo(baseX + 4 * sc, ridgeY - 38 * sc);
      ctx.lineTo(baseX + 31 * sc, ridgeY - 54 * sc);
      ctx.lineTo(baseX + 58 * sc, ridgeY - 38 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = inkLine;
      ctx.fillRect(baseX + 27 * sc, ridgeY - 22 * sc, 8 * sc, 28 * sc);

      // Slender Mediterranean cypress spears flanking ridge village
      for (const cx of [-94, 4, 108]) {
        ctx.fillStyle = foliageDark;
        ctx.beginPath();
        ctx.moveTo(baseX + (cx - 6) * sc, ridgeY + 6 * sc);
        ctx.quadraticCurveTo(baseX + cx * sc, ridgeY - 52 * sc, baseX + cx * sc, ridgeY - 60 * sc);
        ctx.quadraticCurveTo(baseX + cx * sc, ridgeY - 52 * sc, baseX + (cx + 6) * sc, ridgeY + 6 * sc);
        ctx.closePath();
        ctx.fill();
      }
    } else if (motif === 1) {
      // Ancient Roman / Herodian Stone Aqueduct spanning valley saddle
      const aqTopY = ridgeY - 34 * sc;
      const aqBotY = ridgeY + 20 * sc;
      const spanW = 196 * sc;
      const archCount = 6;
      const pierStep = spanW / archCount;

      ctx.fillStyle = archStone;
      ctx.strokeStyle = inkLine;
      ctx.lineWidth = 1.2;

      // Upper aqueduct masonry channel
      ctx.fillRect(baseX - spanW * 0.5, aqTopY, spanW, 11 * sc);
      ctx.strokeRect(baseX - spanW * 0.5, aqTopY, spanW, 11 * sc);

      // Repeating arched stone piers
      for (let a = 0; a <= archCount; a++) {
        const px = baseX - spanW * 0.5 + a * pierStep;
        ctx.fillStyle = wallShade;
        ctx.fillRect(px - 4.5 * sc, aqTopY + 11 * sc, 9 * sc, aqBotY - (aqTopY + 11 * sc));
        ctx.strokeRect(px - 4.5 * sc, aqTopY + 11 * sc, 9 * sc, aqBotY - (aqTopY + 11 * sc));
        if (a < archCount) {
          const midX = px + pierStep * 0.5;
          ctx.fillStyle = archStone;
          ctx.beginPath();
          ctx.moveTo(px + 4.5 * sc, aqTopY + 11 * sc);
          ctx.lineTo(px + pierStep - 4.5 * sc, aqTopY + 11 * sc);
          ctx.lineTo(px + pierStep - 4.5 * sc, aqTopY + 26 * sc);
          ctx.arc(midX, aqTopY + 26 * sc, (pierStep - 9 * sc) * 0.5, 0, Math.PI, true);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    } else {
      // Distant Judean / Galilean Fortress Ramparts & Watchtower with Date Palm
      ctx.fillStyle = wallShade;
      ctx.strokeStyle = inkLine;
      ctx.lineWidth = 1.25;
      ctx.fillRect(baseX - 88 * sc, ridgeY - 22 * sc, 176 * sc, 30 * sc);
      ctx.strokeRect(baseX - 88 * sc, ridgeY - 22 * sc, 176 * sc, 30 * sc);
      // Wall battlements
      for (let m = -82; m <= 70; m += 24) {
        ctx.fillStyle = wallLit;
        ctx.fillRect(baseX + m * sc, ridgeY - 30 * sc, 14 * sc, 8 * sc);
        ctx.strokeRect(baseX + m * sc, ridgeY - 30 * sc, 14 * sc, 8 * sc);
      }
      // Corner watchtower
      ctx.fillStyle = wallLit;
      ctx.fillRect(baseX + 26 * sc, ridgeY - 54 * sc, 34 * sc, 62 * sc);
      ctx.strokeRect(baseX + 26 * sc, ridgeY - 54 * sc, 34 * sc, 62 * sc);

      // Terraced dry-stone slope steps below rampart
      ctx.strokeStyle = inkLine;
      ctx.lineWidth = 1.1;
      for (let t = 0; t < 2; t++) {
        ctx.beginPath();
        ctx.moveTo(baseX - 115 * sc, ridgeY + (14 + t * 9) * sc);
        ctx.quadraticCurveTo(baseX, ridgeY + (8 + t * 9) * sc, baseX + 118 * sc, ridgeY + (16 + t * 9) * sc);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

function drawRoadsideBiblicalFeature(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  variant: 'terrace_wall' | 'milestone' | 'cypress_pair' | 'desert_palm',
  light: BotanicalLight,
  timeSec: number
) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);
  const tintLight = (hex: string) => lerpHex(hex, light.skyHorizon, light.atmosphereFade);
  const stoneMain = tintLight('#DDD0B6');
  const stoneShade = tintLight('#B4A284');
  const ink = '#15110E';

  if (variant === 'terrace_wall') {
    // Low dry-stone Judean/Galilean field wall beside olive grove
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = ink;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const bx = -44 + c * 22 + (r === 1 ? 8 : 0);
        const by = -14 - r * 10;
        ctx.fillStyle = (c + r) % 2 === 0 ? stoneMain : stoneShade;
        ctx.beginPath();
        ctx.roundRect(bx, by, 21, 10, 3);
        ctx.fill();
        ctx.stroke();
      }
    }
  } else if (variant === 'milestone') {
    // Ancient weathered First-Century Roman limestone road milestone & cairn
    ctx.fillStyle = stoneShade;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(-14, -12, 28, 12, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = stoneMain;
    ctx.beginPath();
    ctx.roundRect(-8, -46, 16, 35, 4);
    ctx.fill();
    ctx.stroke();
  } else if (variant === 'cypress_pair') {
    const foliageDark = tintLight('#335621');
    const foliageLit = tintLight('#5E892D');
    const trunkCol = tintLight('#5E3F24');
    for (const [cx, h] of [
      [-12, 108],
      [16, 86],
    ]) {
      ctx.fillStyle = trunkCol;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.fillRect(cx - 3.5, -18, 7, 19);
      ctx.strokeRect(cx - 3.5, -18, 7, 19);

      ctx.fillStyle = foliageDark;
      ctx.beginPath();
      ctx.moveTo(cx - 12, -16);
      ctx.quadraticCurveTo(cx - 14, -h * 0.58, cx, -h);
      ctx.quadraticCurveTo(cx + 14, -h * 0.58, cx + 12, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = foliageLit;
      ctx.beginPath();
      ctx.moveTo(cx - 8, -22);
      ctx.quadraticCurveTo(cx - 9, -h * 0.58, cx, -h + 4);
      ctx.quadraticCurveTo(cx + 2, -h * 0.58, cx + 2, -22);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Oasis / Jericho / Bethany date palm beside desert road
    const sway = Math.sin(timeSec * 0.8 + x * 0.01) * 2.5;
    ctx.strokeStyle = ink;
    ctx.fillStyle = tintLight('#7A5230');
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4.5, 0);
    ctx.quadraticCurveTo(4, -56, 10 + sway * 0.3, -108);
    ctx.lineTo(15 + sway * 0.3, -108);
    ctx.quadraticCurveTo(10, -56, 4.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const frondDark = tintLight('#3D6422');
    const frondLit = tintLight('#6D9B33');
    for (let i = -3; i <= 3; i++) {
      const ang = i * 0.42;
      const fx = 12 + sway * 0.3 + Math.sin(ang) * 34;
      const fy = -108 + Math.abs(i) * 7 - 6;
      ctx.strokeStyle = i % 2 === 0 ? frondDark : frondLit;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(12 + sway * 0.3, -108);
      ctx.quadraticCurveTo(12 + Math.sin(ang) * 18, -120, fx, fy);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawDriftingClouds(
  ctx: CanvasRenderingContext2D,
  width: number,
  groundY: number,
  worldScrollPx: number,
  timeSec: number,
  worldSeed: number,
  solar: SolarAtmosphere,
  padX = 0,
  isBiblical25D = false
) {
  const palette = solar.palette;
  const crisp25D = isBiblical25D && solar.twilightDepth < 0.3;
  const sunHighlight = crisp25D
    ? '#FFFFFF'
    : lerpHex(palette.sunColor, '#FF9E66', solar.sunsetWarmth * 0.65);
  const cloudBaseColor = crisp25D
    ? '#E3F2FD'
    : lerpHex(palette.skyHorizon, palette.skyMid, 0.24 + solar.twilightDepth * 0.35);

  const layers = [
    {
      spacing: 460,
      parallax: 0.035,
      windSpeed: 5.5,
      scaleY: 0.72,
      alpha: crisp25D ? 0.76 : 0.22,
      yMin: 0.1,
      ySpan: 0.18,
    },
    {
      spacing: 360,
      parallax: 0.065,
      windSpeed: 10.5,
      scaleY: 1.0,
      alpha: crisp25D ? 0.92 : 0.3,
      yMin: 0.16,
      ySpan: 0.25,
    },
  ];

  ctx.save();
  for (let l = 0; l < layers.length; l++) {
    const layer = layers[l];
    const cloudScroll = worldScrollPx * layer.parallax + timeSec * layer.windSpeed;
    const firstCloud = Math.floor((cloudScroll - padX) / layer.spacing) - 1;
    const numClouds = Math.ceil((width + padX * 2) / layer.spacing) + 3;

    for (let i = 0; i < numClouds; i++) {
      const idx = firstCloud + i;
      const h1 = hash(idx * 5.3 + worldSeed + l * 19.1);
      const h2 = hash(idx * 8.9 + worldSeed * 0.3 + l * 7.3);
      if (h1 < 0.18) continue;

      const cx = idx * layer.spacing - cloudScroll + h1 * 150;
      const cy = groundY * (layer.yMin + h2 * layer.ySpan);
      const cw = (92 + h2 * 76) * (l === 0 ? 1.15 : 0.95);
      const ch = (18 + h1 * 12) * layer.scaleY;

      ctx.globalAlpha = layer.alpha * (1 - solar.twilightDepth * 0.32);
      ctx.fillStyle = cloudBaseColor;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw * 0.42, ch, 0, 0, Math.PI * 2);
      ctx.moveTo(cx - cw * 0.28 + cw * 0.32, cy + ch * 0.16);
      ctx.ellipse(cx - cw * 0.28, cy + ch * 0.16, cw * 0.32, ch * 0.78, 0, 0, Math.PI * 2);
      ctx.moveTo(cx + cw * 0.30 + cw * 0.34, cy + ch * 0.14);
      ctx.ellipse(cx + cw * 0.30, cy + ch * 0.14, cw * 0.34, ch * 0.80, 0, 0, Math.PI * 2);
      ctx.moveTo(cx - cw * 0.06 + cw * 0.28, cy - ch * 0.44);
      ctx.ellipse(cx - cw * 0.06, cy - ch * 0.44, cw * 0.28, ch * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = crisp25D ? layer.alpha * 0.96 : layer.alpha * (0.45 + solar.sunsetWarmth * 0.65);
      ctx.fillStyle = sunHighlight;
      ctx.beginPath();
      ctx.ellipse(
        cx + (solar.sunXFrac - 0.5) * 12,
        cy - ch * 0.24,
        cw * 0.34,
        ch * 0.60,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSoaringBirds(
  ctx: CanvasRenderingContext2D,
  allScenes: SceneConfig[],
  width: number,
  height: number,
  groundY: number,
  worldScrollPx: number,
  timeSec: number,
  solar: SolarAtmosphere,
  padX = 0
) {
  const flocks = resolveBirdFlocksFrame(allScenes, timeSec);
  const scaleH = height / 720;
  const skyBirdLight = makeWildlifeLight(solar, 0.34);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const flock of flocks) {
    const flockX = flock.worldX720 * scaleH - worldScrollPx * flock.parallax;
    if (flockX < -padX - 240 || flockX > width + padX + 240) continue;

    const flockY = groundY * flock.yFrac;
    const isMoving = Math.abs(flock.vx720) > 0.5;
    const facing = flock.vx720 < 0 ? -1 : 1;
    const spec = getSpeciesSpec(flock.species);
    ctx.strokeStyle = flock.tier === 0 ? solar.palette.farHill : solar.palette.silhouette;
    ctx.lineWidth = (flock.tier === 0 ? 1.35 : 1.85) * Math.max(0.7, scaleH);
    ctx.globalAlpha = flock.alpha;

    for (let b = 0; b < flock.count; b++) {
      const vOffset = b - (flock.count - 1) * 0.5;
      const wingSweep = Math.abs(vOffset) * (17 * flock.scale * scaleH);
      const scatterX = ((b * 7 + Math.round(flock.tier * 3)) % 3 - 1) * 4.5 * flock.scale * scaleH;
      const ox = flockX - facing * wingSweep + scatterX;
      const waveBob = isMoving
        ? Math.sin(timeSec * 2.1 + b * 1.35 + flock.tier * 0.9) * 2.6 * scaleH
        : 0;
      const oy =
        flockY +
        vOffset * (8.4 * flock.scale * scaleH) +
        waveBob;

      const phase = flock.wingPhase * (1 + (b % 3) * 0.09) + b * 1.35;
      if (flock.tier >= 1 && spec.category === 'bird') {
        drawCatalogWildlifeSample(
          ctx,
          {
            species: flock.species,
            facing,
            behavior: 'walking',
            hasHornsOrAntlers: false,
            coatVariant: (b % 3) * 0.35,
            phaseOffset: b * 0.6,
            strideCycle: 0,
            speedBlend: isMoving ? 1 : 0,
            wingPhase: phase,
            glideFactor: flock.glideFactor,
            birdState: 'flying',
          },
          ox,
          oy,
          (flock.tier === 2 ? 14.5 : 12.0) * flock.scale * scaleH,
          timeSec,
          skyBirdLight
        );
      } else {
        const wingBeat = Math.sin(phase) * (isMoving ? Math.max(0.18, flock.glideFactor) : 0);
        const sizeBias = spec.audioGroup === 'bird_raptor' || spec.audioGroup === 'bird_water' ? 1.24 : 0.96;
        const wingSpan = (7.4 + (b % 2) * 1.4) * flock.scale * scaleH * sizeBias;
        const wingY = (1.2 + wingBeat * 5.2) * flock.scale * scaleH;

        ctx.beginPath();
        ctx.moveTo(ox - wingSpan, oy - wingY);
        ctx.quadraticCurveTo(
          ox - wingSpan * 0.42,
          oy - wingY - 2.4 * flock.scale * scaleH,
          ox,
          oy
        );
        ctx.quadraticCurveTo(
          ox + wingSpan * 0.42,
          oy - wingY - 2.4 * flock.scale * scaleH,
          ox + wingSpan,
          oy - wingY
        );
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawCaveRockShelter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  rockColor: string,
  timeSec: number,
  showFire: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.beginPath();
  ctx.moveTo(-105, 2);
  ctx.lineTo(-92, -104);
  ctx.quadraticCurveTo(-25, -128, 50, -116);
  ctx.lineTo(104, -76);
  ctx.lineTo(112, 2);
  ctx.closePath();
  ctx.fillStyle = rockColor;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-38, 2);
  ctx.quadraticCurveTo(-34, -56, 6, -58);
  ctx.quadraticCurveTo(46, -52, 50, 2);
  ctx.closePath();
  ctx.fillStyle = '#181110';
  ctx.fill();

  if (showFire) {
    const flicker = 0.84 + getFireFlickerPulse(timeSec, x * 0.05) * 0.3;
    const sway = Math.sin(timeSec * 9.2 + x) * 2.2;
    const fireGrad = ctx.createRadialGradient(6, -12, 2, 6, -14, 52 * flicker);
    fireGrad.addColorStop(0, 'rgba(255, 220, 125, 0.85)');
    fireGrad.addColorStop(0.45, 'rgba(245, 115, 38, 0.42)');
    fireGrad.addColorStop(1, 'rgba(245, 115, 38, 0)');
    ctx.fillStyle = fireGrad;
    ctx.beginPath();
    ctx.arc(6, -14, 52 * flicker, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.moveTo(6, -24 * flicker);
    ctx.quadraticCurveTo(15 + sway, -12, 12, -1);
    ctx.lineTo(0, -1);
    ctx.quadraticCurveTo(-3 + sway, -12, 6, -24 * flicker);
    ctx.fill();

    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(6, -17 * flicker);
    ctx.quadraticCurveTo(11 + sway * 0.6, -9, 9, -1);
    ctx.lineTo(3, -1);
    ctx.quadraticCurveTo(1 + sway * 0.6, -9, 6, -17 * flicker);
    ctx.fill();
  }

  // Faint ancient ochre handprint motif on sheltered rock face
  ctx.fillStyle = 'rgba(186, 72, 42, 0.42)';
  ctx.beginPath();
  ctx.arc(-60, -60, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(186, 72, 42, 0.42)';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-64, -64);
  ctx.lineTo(-66, -71);
  ctx.moveTo(-61, -65);
  ctx.lineTo(-61, -73);
  ctx.moveTo(-58, -65);
  ctx.lineTo(-57, -72);
  ctx.moveTo(-55, -63);
  ctx.lineTo(-52, -69);
  ctx.stroke();

  ctx.restore();
}

function drawStoneCampfire(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  timeSec: number
) {
  const pulse = getFireFlickerPulse(timeSec, x * 0.03);
  const flicker = 0.85 + pulse * 0.32;
  const sway = Math.sin(timeSec * 8.2 + x) * 3.4 + Math.cos(timeSec * 14.7) * 1.4;

  ctx.save();
  ctx.translate(x, groundY + 6);
  ctx.scale(scale, scale);

  const glow = ctx.createRadialGradient(0, -24, 6, 0, -24, 145 * flicker);
  glow.addColorStop(0, `rgba(255, 220, 120, ${0.48 + pulse * 0.14})`);
  glow.addColorStop(0.35, `rgba(249, 115, 22, ${0.22 + pulse * 0.08})`);
  glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -24, 145 * flicker, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(220, 210, 200, 0.16)';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -44);
  for (let i = 1; i <= 5; i++) {
    ctx.lineTo(Math.sin(timeSec * 1.9 + i * 0.9) * (3.5 + i * 2.2), -44 - i * 15);
  }
  ctx.stroke();

  ctx.fillStyle = '#3B2112';
  ctx.strokeStyle = '#160E09';
  ctx.lineWidth = 1.8;
  ctx.save();
  ctx.rotate(0.22);
  ctx.beginPath();
  ctx.roundRect(-22, -7, 44, 7, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.rotate(-0.24);
  ctx.beginPath();
  ctx.roundRect(-22, -7, 44, 7, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.moveTo(0, -52 * flicker);
  ctx.quadraticCurveTo(17 + sway, -30, 12, -6);
  ctx.quadraticCurveTo(0, -2, -12, -6);
  ctx.quadraticCurveTo(-17 + sway, -30, 0, -52 * flicker);
  ctx.fillStyle = '#EA580C';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(sway * 0.3, -38 * flicker);
  ctx.quadraticCurveTo(10 + sway * 0.6, -22, 6.5, -6);
  ctx.quadraticCurveTo(0, -3, -6.5, -6);
  ctx.quadraticCurveTo(-10 + sway * 0.6, -22, sway * 0.3, -38 * flicker);
  ctx.fillStyle = '#FACC15';
  ctx.fill();

  const stones: [number, number, number][] = [
    [-22, 1, 7],
    [-12, 3, 6.5],
    [0, 4, 7],
    [12, 3, 6.5],
    [22, 1, 7],
  ];
  for (const [sx, sy, rx] of stones) {
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, 4.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#78716C';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#1C1917';
    ctx.stroke();
  }

  ctx.restore();
}

function drawWeatherParticles(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  weather: WeatherType,
  intensity: number,
  timeSec: number,
  worldScrollPx: number,
  padX = 0,
  padY = 0
) {
  if (weather === WeatherType.CLEAR || intensity <= 0.02) return;

  const spanW = width + padX * 2;
  const spanH = height + padY * 2;
  const count = Math.floor((24 + intensity * 68) * (spanW / Math.max(1, width)));
  ctx.save();

  if (weather === WeatherType.SNOW) {
    ctx.fillStyle = 'rgba(248, 252, 255, 0.78)';
    for (let i = 0; i < count; i++) {
      const r1 = hash(i + 1.3);
      const r2 = hash(i + 7.9);
      const speedY = 38 + r1 * 56;
      const x =
        (((r1 * spanW - worldScrollPx * 0.45 + Math.sin(timeSec * 1.2 + i) * 16) %
          spanW +
          spanW) %
          spanW) -
        padX;
      const y = (((r2 * spanH + timeSec * speedY) % spanH + spanH) % spanH) - padY;
      const size = 1.4 + r1 * 2.4;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === WeatherType.DUST) {
    for (let i = 0; i < count; i++) {
      const r1 = hash(i + 12.4);
      const r2 = hash(i + 23.1);
      const x =
        (((r1 * spanW - worldScrollPx * 0.55 - timeSec * 14) % spanW + spanW) %
          spanW) -
        padX;
      const y =
        (((r2 * spanH + Math.sin(timeSec * 0.8 + i) * 18) % spanH + spanH) %
          spanH) -
        padY;
      const size = 1.1 + r2 * 2.1;
      ctx.fillStyle =
        i % 4 === 0
          ? `rgba(255, 195, 105, ${0.22 + r1 * 0.36})`
          : `rgba(250, 224, 175, ${0.15 + r1 * 0.28})`;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === WeatherType.RAIN) {
    ctx.strokeStyle = `rgba(205, 225, 240, ${0.24 + intensity * 0.22})`;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < count + 24; i++) {
      const r1 = hash(i + 4.1);
      const r2 = hash(i + 9.2);
      const x = (((r1 * spanW - worldScrollPx * 0.6) % spanW + spanW) % spanW) - padX;
      const y = (((r2 * spanH + timeSec * 460) % spanH + spanH) % spanH) - padY;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 18);
      ctx.stroke();
    }
  } else if (weather === WeatherType.MIST) {
    for (let i = 0; i < 6; i++) {
      const bandY = height * (0.48 + i * 0.08);
      const wrapW = spanW + 420;
      const offset =
        (((i * 260 - worldScrollPx * 0.28 - timeSec * 10) % wrapW) + wrapW) %
          wrapW -
        padX -
        210;
      const grad = ctx.createRadialGradient(
        offset,
        bandY,
        20,
        offset,
        bandY,
        width * 0.42
      );
      grad.addColorStop(0, `rgba(235, 244, 238, ${0.07 + intensity * 0.09})`);
      grad.addColorStop(1, 'rgba(235, 244, 238, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(-padX, bandY - 90, spanW, 180);
    }
  }

  ctx.restore();
}

function drawGroundBlowingDust(
  ctx: CanvasRenderingContext2D,
  width: number,
  groundY: number,
  timeSec: number,
  worldScrollPx: number,
  solar: SolarAtmosphere,
  weather: WeatherType,
  weatherIntensity: number,
  direction: WalkDirection,
  effectiveBiome: Exclude<EnvironmentId, EnvironmentId.CUSTOM_ENVIRONMENT>,
  padX = 0
) {
  if (
    effectiveBiome === EnvironmentId.SNOWY_LANDSCAPE ||
    effectiveBiome === EnvironmentId.ANCIENT_FOREST ||
    weather === WeatherType.RAIN
  ) {
    return;
  }

  const dirMul = direction === WalkDirection.LEFT ? -1 : 1;
  const isDry =
    effectiveBiome === EnvironmentId.DESERT ||
    effectiveBiome === EnvironmentId.AFRICAN_SAVANNA ||
    effectiveBiome === EnvironmentId.ROCKY_WILDERNESS;
  const dustPower =
    weather === WeatherType.DUST
      ? 0.55 + weatherIntensity * 0.65
      : isDry
        ? 0.38
        : 0.18;

  const dustColor = lerpHex(
    '#E6C99E',
    solar.palette.sunColor,
    0.38 + solar.sunsetWarmth * 0.35
  );
  const [dr, dg, db] = hexToRgb(dustColor);

  ctx.save();
  const windScroll = timeSec * 96 * dirMul + worldScrollPx * 1.15;
  const wispCount = Math.floor((6 + dustPower * 10) * ((width + padX * 2) / Math.max(1, width)));
  for (let i = 0; i < wispCount; i++) {
    const r1 = hash(i * 17.3 + 4.1);
    const r2 = hash(i * 29.1 + 8.7);
    const wrapW = width + padX * 2 + 260;
    const x = (((r1 * wrapW - windScroll - i * 95) % wrapW) + wrapW) % wrapW - padX - 130;
    const y = groundY - 8 + r2 * 24 + Math.sin(timeSec * 2.4 + i * 1.4) * 3.0;
    const len = 55 + r1 * 85;
    const thickness = 4.5 + r2 * 6.5;

    const grad = ctx.createLinearGradient(x - len * 0.5, y, x + len * 0.5, y);
    const alpha = (0.08 + r2 * 0.11) * dustPower;
    grad.addColorStop(0, `rgba(${dr}, ${dg}, ${db}, 0)`);
    grad.addColorStop(0.45, `rgba(${dr}, ${dg}, ${db}, ${alpha})`);
    grad.addColorStop(1, `rgba(${dr}, ${dg}, ${db}, 0)`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, len * 0.5, thickness, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGroundCastShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  widthRadius: number,
  heightRadius: number,
  solar: SolarAtmosphere,
  swayOffset = 0
) {
  ctx.save();
  const reach =
    solar.shadowDirX * widthRadius * solar.shadowLength * 0.85 + swayOffset;
  ctx.fillStyle = `rgba(14, 10, 7, ${(solar.shadowOpacity * 0.65).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(
    x + reach * 0.55,
    y + 2,
    widthRadius * (0.75 + solar.shadowLength * 0.32),
    heightRadius,
    solar.shadowDirX * 0.06,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();
}

function makeBotanicalLight(
  solar: SolarAtmosphere,
  fade: number,
  ink25D = false
): BotanicalLight {
  return {
    sunHighlight: lerpHex(solar.palette.sunColor, '#FF9E5E', solar.sunsetWarmth * 0.45),
    sunDirX: solar.sunXFrac - 0.5 >= 0 ? 1 : -1,
    atmosphereFade: fade,
    skyHorizon: solar.palette.skyHorizon,
    ink25D,
  };
}

function makeWildlifeLight(solar: SolarAtmosphere, fade: number): WildlifeLight {
  return {
    sunHighlight: lerpHex(solar.palette.sunColor, '#FF9E5E', solar.sunsetWarmth * 0.45),
    sunDirX: solar.sunXFrac - 0.5 >= 0 ? 1 : -1,
    shadowDirX: solar.shadowDirX,
    shadowLength: solar.shadowLength,
    shadowOpacity: solar.shadowOpacity,
    atmosphereFade: fade,
    skyHorizon: solar.palette.skyHorizon,
  };
}



function drawBiomeProceduralChunks(
  ctx: CanvasRenderingContext2D,
  scene: SceneConfig,
  allScenes: SceneConfig[],
  effectiveBiome: Exclude<EnvironmentId, EnvironmentId.CUSTOM_ENVIRONMENT>,
  solar: SolarAtmosphere,
  width: number,
  height: number,
  groundY: number,
  worldScrollPx: number,
  timeSec: number,
  womanHeightPx: number,
  padX = 0
) {
  const palette = solar.palette;
  const custom = scene.customProfile;
  const hasSnow =
    effectiveBiome === EnvironmentId.SNOWY_LANDSCAPE || Boolean(custom?.hasSnow);
  const hasCave =
    effectiveBiome === EnvironmentId.CAVE_SURROUNDINGS || Boolean(custom?.hasCave);
  const hasCampfire =
    Boolean(custom?.hasCampfire) ||
    (hasCave &&
      (scene.timeOfDay === TimeOfDay.FIRELIGHT ||
        scene.timeOfDay === TimeOfDay.DUSK));
  const showTrees =
    scene.environment === EnvironmentId.CUSTOM_ENVIRONMENT && custom
      ? custom.hasTrees
      : effectiveBiome !== EnvironmentId.DESERT &&
        effectiveBiome !== EnvironmentId.ROCKY_WILDERNESS;

  const scaleH = height / 720;
  const midTileW = 480 * scaleH;
  const midScroll = worldScrollPx * 0.62;
  const firstSlot = Math.floor((midScroll - padX) / midTileW) - 1;
  const numSlots = Math.ceil((width + padX * 2) / midTileW) + 3;

  const biblical25D = isBiblical25DScene(scene);
  const farWildLight = makeWildlifeLight(solar, 0.40);
  const midWildLight = makeWildlifeLight(solar, 0.14);
  const midBotanLight = makeBotanicalLight(solar, 0.14, biblical25D);
  const backBotanLight = makeBotanicalLight(solar, 0.3, biblical25D);

  const simulatedWildlife = resolveWildlifeFrame(allScenes, timeSec);

  // 1. Far distant horizon herds moving continuously in world space
  for (const animal of simulatedWildlife) {
    if (animal.layer !== 'far') continue;
    const screenX = animal.worldX720 * scaleH - worldScrollPx * 0.26;
    if (screenX < -padX - 180 || screenX > width + padX + 180) continue;
    const screenY = groundY + animal.yOffset720 * scaleH;
    const targetH =
      womanHeightPx *
      getWildlifeDepthScale('far', animal.yOffset720, animal.isSubmerged, false) *
      animal.heightScaleMul;
    drawCatalogWildlifeSample(
      ctx,
      animal,
      screenX,
      screenY,
      targetH,
      timeSec,
      farWildLight
    );
  }

  for (let s = 0; s < numSlots; s++) {
    const slotIdx = firstSlot + s;
    const x = slotIdx * midTileW - midScroll;
    const h1 = hash(slotIdx * 13.7 + scene.worldSeed * 0.31);
    const h2 = hash(slotIdx * 29.3 + scene.worldSeed * 0.77);
    const h3 = hash(slotIdx * 47.1 + scene.worldSeed * 1.19);
    const h4 = hash(slotIdx * 61.9 + scene.worldSeed * 1.43);

    // 2. Botanically accurate flora, sandstone outcrops, & cave shelters
    const treeX = x + (48 + h1 * 155) * scaleH;
    const propY = groundY - 8 * scaleH;
    const treeScale = (womanHeightPx / 195) * (0.85 + h2 * 0.58);
    const treeSeed = slotIdx * 17.3 + scene.worldSeed;
    const treeShadowSway = Math.sin(timeSec * 1.2 + slotIdx) * 3.2;
    const vegStyle =
      scene.regionProfile?.vegetationStyle ??
      (effectiveBiome === EnvironmentId.SNOWY_LANDSCAPE ? undefined : 'mediterranean_olive');

    if (scene.regionProfile?.archaeologyMode === 'modern_excavation' && Math.abs(slotIdx) % 2 === 0) {
      drawExcavationSurveyMarkers(
        ctx,
        treeX + 74 * scaleH,
        propY + 4 * scaleH,
        treeScale * 0.92,
        treeSeed + 19,
        midBotanLight
      );
    }

    if (vegStyle === 'andean_puna') {
      if (h3 > 0.45) {
        drawSandstoneOutcrop(
          ctx,
          treeX + 40 * scaleH,
          propY + 2 * scaleH,
          treeScale * 0.88,
          treeSeed + 5,
          palette.nearProp,
          backBotanLight
        );
      }
      drawAndeanPunaTussock(
        ctx,
        treeX - 24 * scaleH,
        propY + 3 * scaleH,
        treeScale * 1.15,
        treeSeed + 2,
        timeSec,
        midBotanLight
      );
      if (h1 > 0.32) {
        drawAndeanPunaTussock(
          ctx,
          treeX + 110 * scaleH,
          propY + 3 * scaleH,
          treeScale * 1.0,
          treeSeed + 9,
          timeSec,
          midBotanLight
        );
      }
    } else if (vegStyle === 'nile_papyrus_palm' && effectiveBiome !== EnvironmentId.DESERT) {
      if (h1 > 0.32) {
        drawNilePapyrusAndPalm(
          ctx,
          treeX + 35 * scaleH,
          propY - 2 * scaleH,
          treeScale * 1.06,
          treeSeed,
          timeSec,
          midBotanLight,
          h2 > 0.38
        );
      }
      drawNilePapyrusAndPalm(
        ctx,
        treeX + 150 * scaleH,
        propY - 1 * scaleH,
        treeScale * 0.94,
        treeSeed + 7,
        timeSec,
        backBotanLight,
        false
      );
    } else if (vegStyle === 'mediterranean_olive' && effectiveBiome !== EnvironmentId.DESERT) {
      if (effectiveBiome === EnvironmentId.RIVER_VALLEY) {
        // Jordan River & Sea of Galilee banks: papyrus/reeds and occasional date palm alongside olives
        drawNilePapyrusAndPalm(
          ctx,
          treeX + 18 * scaleH,
          propY - 2 * scaleH,
          treeScale * 1.02,
          treeSeed + 2,
          timeSec,
          midBotanLight,
          h4 > 0.55
        );
      } else if (biblical25D && Math.abs(slotIdx) % 2 === 0) {
        drawRoadsideBiblicalFeature(
          ctx,
          treeX - 18 * scaleH,
          propY + 3 * scaleH,
          treeScale * 0.94,
          h3 > 0.52 ? 'terrace_wall' : 'milestone',
          midBotanLight,
          timeSec
        );
      } else if (h1 > 0.35) {
        drawSandstoneOutcrop(
          ctx,
          treeX,
          propY + 2 * scaleH,
          treeScale * 0.88,
          treeSeed,
          palette.nearProp,
          backBotanLight
        );
      }
      if (biblical25D && h4 > 0.56) {
        drawRoadsideBiblicalFeature(
          ctx,
          treeX + 62 * scaleH,
          propY + 1 * scaleH,
          treeScale * 0.96,
          effectiveBiome === EnvironmentId.RIVER_VALLEY ? 'desert_palm' : 'cypress_pair',
          backBotanLight,
          timeSec
        );
      }
      if (h2 > 0.38) {
        drawMediterraneanOliveCypress(
          ctx,
          treeX + 125 * scaleH,
          propY + 1 * scaleH,
          treeScale * 1.04,
          treeSeed + 5,
          timeSec,
          midBotanLight
        );
      }
    } else if (effectiveBiome === EnvironmentId.AFRICAN_SAVANNA) {
      const isAfricanSavanna =
        scene.regionProfile?.region === 'east_africa' ||
        scene.regionProfile?.region === 'southern_africa';
      drawGroundCastShadow(
        ctx,
        treeX,
        propY + 2 * scaleH,
        38 * treeScale,
        6.0 * treeScale,
        solar,
        treeShadowSway
      );
      if (h3 > 0.84) {
        drawRealisticDeadSnag(
          ctx,
          treeX,
          propY,
          treeScale * 1.04,
          treeSeed,
          midBotanLight
        );
      } else if (h1 > 0.56) {
        drawRealisticAncientOak(
          ctx,
          treeX,
          propY,
          treeScale * 1.16,
          treeSeed,
          timeSec,
          backBotanLight
        );
        if (h2 > 0.35) {
          if (isAfricanSavanna) {
            drawRealisticAcacia(
              ctx,
              treeX + 162 * scaleH,
              propY - 2 * scaleH,
              treeScale * 1.05,
              treeSeed + 11,
              timeSec,
              midBotanLight
            );
          } else {
            drawMediterraneanOliveCypress(
              ctx,
              treeX + 162 * scaleH,
              propY - 2 * scaleH,
              treeScale * 1.05,
              treeSeed + 11,
              timeSec,
              midBotanLight
            );
          }
        }
      } else if (h1 > 0.16) {
        if (isAfricanSavanna) {
          drawRealisticAcacia(
            ctx,
            treeX,
            propY,
            treeScale * 1.22,
            treeSeed,
            timeSec,
            midBotanLight
          );
        } else {
          drawMediterraneanOliveCypress(
            ctx,
            treeX,
            propY,
            treeScale * 1.15,
            treeSeed,
            timeSec,
            midBotanLight
          );
        }
      }
      if (h4 > 0.62) {
        drawSandstoneOutcrop(
          ctx,
          treeX + 112 * scaleH,
          propY + 2 * scaleH,
          treeScale * 0.78,
          treeSeed + 5,
          palette.nearProp,
          backBotanLight
        );
      }
      drawNaturalGrassCluster(
        ctx,
        treeX - 26 * scaleH,
        propY + 2 * scaleH,
        treeScale * 0.94,
        treeSeed + 2,
        timeSec,
        isAfricanSavanna ? '#7B5628' : '#586B29',
        isAfricanSavanna ? '#D8A652' : '#B7C15B',
        true
      );
      if (h2 > 0.28) {
        drawNaturalGrassCluster(
          ctx,
          treeX + 74 * scaleH,
          propY + 3 * scaleH,
          treeScale * 0.84,
          treeSeed + 7,
          timeSec,
          isAfricanSavanna ? '#5F5B2B' : '#4D6124',
          isAfricanSavanna ? '#CFB25C' : '#A9B652',
          true
        );
      }
    } else if (effectiveBiome === EnvironmentId.ANCIENT_FOREST) {
      drawGroundCastShadow(
        ctx,
        treeX,
        propY + 2 * scaleH,
        38 * treeScale,
        6 * treeScale,
        solar,
        treeShadowSway
      );
      if (h1 > 0.48) {
        drawRealisticAncientOak(
          ctx,
          treeX,
          propY,
          treeScale * 1.26,
          treeSeed,
          timeSec,
          backBotanLight
        );
        drawMediterraneanOliveCypress(
          ctx,
          treeX + 76 * scaleH,
          propY + 2 * scaleH,
          treeScale * 0.92,
          treeSeed + 3,
          timeSec,
          midBotanLight
        );
      } else {
        drawRealisticConifer(
          ctx,
          treeX,
          propY,
          treeScale * 1.3,
          treeSeed,
          timeSec,
          backBotanLight,
          false
        );
      }
      if (h3 > 0.34) {
        drawRealisticConifer(
          ctx,
          treeX + 150 * scaleH,
          propY + 2 * scaleH,
          treeScale * 1.4,
          treeSeed + 7,
          timeSec,
          midBotanLight,
          false
        );
      }
      if (h4 > 0.5) {
        drawFallenBranchAndRoots(
          ctx,
          treeX + 58 * scaleH,
          propY + 4 * scaleH,
          treeScale * 0.92,
          treeSeed + 11,
          midBotanLight
        );
      }
    } else if (effectiveBiome === EnvironmentId.ROCKY_WILDERNESS) {
      if (h1 > 0.25) {
        drawGroundCastShadow(
          ctx,
          treeX,
          propY + 3 * scaleH,
          38 * treeScale,
          6 * treeScale,
          solar
        );
        drawSandstoneOutcrop(
          ctx,
          treeX,
          propY,
          treeScale * 1.05,
          treeSeed,
          palette.nearProp,
          midBotanLight
        );
      }
      if (h3 > 0.68) {
        drawRealisticDeadSnag(
          ctx,
          treeX + 145 * scaleH,
          propY + 2 * scaleH,
          treeScale * 0.94,
          treeSeed + 4,
          midBotanLight
        );
      }
      if (h2 > 0.42) {
        drawDesertScrubBush(
          ctx,
          treeX - 38 * scaleH,
          propY + 3 * scaleH,
          treeScale * 0.9,
          treeSeed + 2,
          timeSec,
          midBotanLight
        );
      }
    } else if (effectiveBiome === EnvironmentId.MOUNTAIN_LANDSCAPE) {
      if (h1 > 0.28) {
        drawGroundCastShadow(
          ctx,
          treeX,
          propY + 2 * scaleH,
          28 * treeScale,
          5 * treeScale,
          solar,
          treeShadowSway
        );
        drawRealisticConifer(
          ctx,
          treeX,
          propY,
          treeScale * 1.18,
          treeSeed,
          timeSec,
          midBotanLight,
          hasSnow
        );
      }
      if (h3 > 0.55) {
        drawSandstoneOutcrop(
          ctx,
          treeX + 142 * scaleH,
          propY + 2 * scaleH,
          treeScale * 0.92,
          treeSeed + 5,
          palette.nearProp,
          backBotanLight
        );
      }
    } else if (effectiveBiome === EnvironmentId.GRASSLANDS) {
      if (h1 > 0.68 && showTrees) {
        drawGroundCastShadow(
          ctx,
          treeX,
          propY + 2 * scaleH,
          34 * treeScale,
          5.5 * treeScale,
          solar,
          treeShadowSway
        );
        drawRealisticAncientOak(
          ctx,
          treeX,
          propY,
          treeScale * 1.06,
          treeSeed,
          timeSec,
          backBotanLight
        );
      }
      drawNaturalGrassCluster(
        ctx,
        treeX - 24 * scaleH,
        propY + 2 * scaleH,
        treeScale * 1.05,
        treeSeed + 2,
        timeSec,
        '#5E582C',
        '#D0BE6B',
        true
      );
      drawNaturalGrassCluster(
        ctx,
        treeX + 95 * scaleH,
        propY + 2 * scaleH,
        treeScale * 0.92,
        treeSeed + 9,
        timeSec,
        '#5E582C',
        '#C9B664',
        true
      );
    } else if (effectiveBiome === EnvironmentId.DESERT) {
      if (biblical25D && h3 > 0.48) {
        drawRoadsideBiblicalFeature(
          ctx,
          treeX + 95 * scaleH,
          propY + 1 * scaleH,
          treeScale * 0.96,
          h4 > 0.52 ? 'desert_palm' : 'milestone',
          midBotanLight,
          timeSec
        );
      }
      if (h2 > 0.56) {
        drawGroundCastShadow(
          ctx,
          treeX + 35 * scaleH,
          propY + 3 * scaleH,
          42 * treeScale,
          6.5 * treeScale,
          solar
        );
        drawSandstoneOutcrop(
          ctx,
          treeX + 35 * scaleH,
          propY,
          treeScale * 1.12,
          treeSeed,
          palette.nearProp,
          backBotanLight
        );
      }
      if (h1 > 0.35) {
        drawDesertScrubBush(
          ctx,
          treeX - 28 * scaleH,
          propY + 3 * scaleH,
          treeScale * 0.85,
          treeSeed + 5,
          timeSec,
          midBotanLight
        );
      }
    } else if (effectiveBiome === EnvironmentId.RIVER_VALLEY) {
      if (h1 > 0.42) {
        drawNilePapyrusAndPalm(
          ctx,
          treeX + 14 * scaleH,
          propY - 10 * scaleH,
          treeScale * 1.05,
          treeSeed,
          timeSec,
          midBotanLight,
          h2 > 0.45
        );
      }
      if (h2 > 0.48) {
        drawRealisticAncientOak(
          ctx,
          treeX + 165 * scaleH,
          propY - 12 * scaleH,
          treeScale * 0.96,
          treeSeed + 8,
          timeSec,
          backBotanLight
        );
      }
      drawNaturalGrassCluster(
        ctx,
        treeX + 55 * scaleH,
        propY - 1 * scaleH,
        treeScale * 1.0,
        treeSeed + 2,
        timeSec,
        '#3B5439',
        '#8A9E62',
        true
      );
    } else if (effectiveBiome === EnvironmentId.CAVE_SURROUNDINGS) {
      if (h2 > 0.34) {
        drawCaveRockShelter(
          ctx,
          treeX + 40 * scaleH,
          propY + 2 * scaleH,
          treeScale * 1.24,
          palette.nearProp,
          timeSec,
          hasCampfire && h4 > 0.35
        );
      } else if (h1 > 0.48) {
        drawSandstoneOutcrop(
          ctx,
          treeX + 20 * scaleH,
          propY + 1 * scaleH,
          treeScale * 1.02,
          treeSeed,
          palette.nearProp,
          midBotanLight
        );
      }
      if (h4 > 0.42) {
        drawDesertScrubBush(
          ctx,
          treeX - 35 * scaleH,
          propY + 3 * scaleH,
          treeScale * 0.85,
          treeSeed + 4,
          timeSec,
          midBotanLight
        );
      }
    } else if (effectiveBiome === EnvironmentId.SNOWY_LANDSCAPE) {
      if (h1 > 0.5) {
        drawGroundCastShadow(
          ctx,
          treeX,
          propY + 2 * scaleH,
          28 * treeScale,
          5 * treeScale,
          solar,
          treeShadowSway
        );
        drawRealisticConifer(
          ctx,
          treeX,
          propY,
          treeScale * 1.04,
          treeSeed,
          timeSec,
          midBotanLight,
          true
        );
      } else if (h2 > 0.68) {
        drawRealisticDeadSnag(
          ctx,
          treeX + 40 * scaleH,
          propY + 1 * scaleH,
          treeScale * 0.9,
          treeSeed + 2,
          midBotanLight
        );
      }
    }

    // Extra custom layers if user combined features in Custom environment
    if (scene.environment === EnvironmentId.CUSTOM_ENVIRONMENT && custom) {
      if (
        custom.hasTrees &&
        effectiveBiome === EnvironmentId.ROCKY_WILDERNESS &&
        h2 > 0.45
      ) {
        drawRealisticConifer(
          ctx,
          treeX + 80 * scaleH,
          propY,
          treeScale * 1.05,
          treeSeed + 12,
          timeSec,
          midBotanLight,
          hasSnow
        );
      }
      if (custom.hasCave && effectiveBiome !== EnvironmentId.CAVE_SURROUNDINGS && h1 > 0.65) {
        drawCaveRockShelter(
          ctx,
          treeX + 120 * scaleH,
          propY + 2 * scaleH,
          treeScale * 1.15,
          palette.nearProp,
          timeSec,
          hasCampfire
        );
      }
      if (custom.hasCampfire && effectiveBiome !== EnvironmentId.CAVE_SURROUNDINGS && h1 > 0.72) {
        drawStoneCampfire(
          ctx,
          x + 185 * scaleH,
          groundY - 10 * scaleH,
          (womanHeightPx / 195) * 0.6,
          timeSec + slotIdx * 0.6
        );
      }
    }
  }

  // 2b. Canopy dwellers resting on branches or moving between trees
  for (const animal of simulatedWildlife) {
    if (animal.layer !== 'canopy') continue;
    const screenX = animal.worldX720 * scaleH - midScroll;
    if (screenX < -padX - 220 || screenX > width + padX + 220) continue;
    const screenY = groundY + animal.yOffset720 * scaleH;
    const targetH =
      womanHeightPx *
      getWildlifeDepthScale('canopy', animal.yOffset720, animal.isSubmerged, true) *
      animal.heightScaleMul;
    drawCatalogWildlifeSample(
      ctx,
      animal,
      screenX,
      screenY,
      targetH,
      timeSec,
      midWildLight
    );
  }

  // 3. Ecosystem-accurate distant-midground & water wildlife sorted back-to-front on the plain
  const midAnimals = simulatedWildlife
    .filter((a) => a.layer === 'mid')
    .sort((a, b) => a.yOffset720 - b.yOffset720);
  for (const animal of midAnimals) {
    const screenX = animal.worldX720 * scaleH - midScroll;
    if (screenX < -padX - 220 || screenX > width + padX + 220) continue;
    const screenY = groundY + animal.yOffset720 * scaleH;
    const depthScale = getWildlifeDepthScale('mid', animal.yOffset720, animal.isSubmerged, false);
    const targetH = womanHeightPx * depthScale * animal.heightScaleMul;
    const depthFade = animal.isSubmerged
      ? 0.16
      : clamp(0.14 + Math.max(0, -animal.yOffset720 - 12) * 0.0085, 0.14, 0.34);
    const animalLight = depthFade <= 0.15 ? midWildLight : makeWildlifeLight(solar, depthFade);
    drawCatalogWildlifeSample(
      ctx,
      animal,
      screenX,
      screenY,
      targetH,
      timeSec,
      animalLight
    );
  }
}

type TrailObstacleKind = 'none' | 'log' | 'boulder' | 'puddle';

function getTrailObstacleInSlot(
  slotIdx: number,
  worldSeed: number,
  allowLogs: boolean,
  allowPuddles: boolean
): { kind: TrailObstacleKind; offsetX: number; scale: number; variant: number } {
  const h1 = hash(slotIdx * 31.7 + worldSeed * 0.19);
  const h2 = hash(slotIdx * 53.3 + worldSeed * 0.61);
  const h3 = hash(slotIdx * 79.1 + worldSeed * 0.93);
  if (h1 < 0.45) {
    return { kind: 'none', offsetX: 250, scale: 1, variant: h3 };
  }
  let kind: TrailObstacleKind = 'boulder';
  if (h1 < 0.64 && allowLogs) kind = 'log';
  else if (h1 < 0.84) kind = 'boulder';
  else if (allowPuddles) kind = 'puddle';

  return {
    kind,
    offsetX: 120 + h2 * 300,
    scale: 0.85 + h3 * 0.3,
    variant: h3,
  };
}

function getTrailObstacleFootLift(
  worldScrollPx: number,
  charX: number,
  worldSeed: number,
  allowLogs: boolean,
  allowPuddles: boolean
): number {
  const slotW = 540;
  const charWorldX = charX + worldScrollPx;
  const centerSlot = Math.floor(charWorldX / slotW);
  let maxLift = 0;

  for (let s = centerSlot - 1; s <= centerSlot + 1; s++) {
    const obs = getTrailObstacleInSlot(s, worldSeed, allowLogs, allowPuddles);
    if (obs.kind === 'none') continue;
    const obsWorldX = s * slotW + obs.offsetX;
    const dist = Math.abs(charWorldX - obsWorldX);
    const radius = obs.kind === 'puddle' ? 44 : 34;
    if (dist < radius) {
      const bell = 0.5 + 0.5 * Math.cos((dist / radius) * Math.PI);
      maxLift = Math.max(maxLift, bell * 12);
    }
  }
  return maxLift;
}

function drawTrailObstacle(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  kind: TrailObstacleKind,
  scale: number,
  variant: number,
  palette: EnvPalette,
  timeSec: number,
  ink25D = false
) {
  if (kind === 'none') return;
  ctx.save();
  ctx.translate(x, groundY + 4);
  ctx.scale(scale, scale);

  if (kind === 'log') {
    const logGrad = ctx.createLinearGradient(0, -12, 0, 1);
    logGrad.addColorStop(0, '#6B492E');
    logGrad.addColorStop(0.65, '#462D1C');
    logGrad.addColorStop(1, '#26170E');
    ctx.fillStyle = logGrad;
    ctx.beginPath();
    ctx.roundRect(-24, -12, 48, 13, 5);
    ctx.fill();
    if (ink25D) {
      ctx.strokeStyle = '#15110E';
      ctx.lineWidth = 1.9;
      ctx.stroke();
    }

    ctx.fillStyle = '#9E7952';
    ctx.beginPath();
    ctx.ellipse(22, -5.5, 4, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    if (ink25D) ctx.stroke();

    ctx.fillStyle = '#5B842D';
    ctx.beginPath();
    ctx.ellipse(-6, -11.5, 13, 3.0, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'boulder') {
    const rockBase = ink25D ? '#D8AF74' : palette.nearProp;
    const rockDark = lerpHex(rockBase, '#3A2616', 0.45);
    const rockLit = lerpHex(rockBase, '#F5DEC0', 0.35);
    const rockGrad = ctx.createLinearGradient(-18, -18, 18, 2);
    rockGrad.addColorStop(0, rockLit);
    rockGrad.addColorStop(0.55, rockBase);
    rockGrad.addColorStop(1, rockDark);

    ctx.fillStyle = rockGrad;
    ctx.beginPath();
    if (ink25D) {
      ctx.moveTo(-21, 2);
      ctx.quadraticCurveTo(-22, -11, -9, -15);
      ctx.quadraticCurveTo(2, -19, 13, -12);
      ctx.quadraticCurveTo(23, -7, 21, 2);
      ctx.quadraticCurveTo(0, 4, -21, 2);
    } else {
      ctx.moveTo(-22, 2);
      ctx.lineTo(-16, -13);
      ctx.lineTo(-3, -18);
      ctx.lineTo(13, -12);
      ctx.lineTo(22, 2);
    }
    ctx.closePath();
    ctx.fill();

    if (ink25D) {
      ctx.strokeStyle = '#15110E';
      ctx.lineWidth = 2.0;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // 2.5D curved shadow side on lower-right slope
      ctx.fillStyle = 'rgba(72, 46, 24, 0.24)';
      ctx.beginPath();
      ctx.moveTo(2, -14);
      ctx.quadraticCurveTo(13, -12, 20, 2);
      ctx.quadraticCurveTo(10, 3, 2, 2);
      ctx.quadraticCurveTo(1, -6, 2, -14);
      ctx.closePath();
      ctx.fill();
    }

    if (variant > 0.45) {
      ctx.fillStyle = ink25D ? 'rgba(116, 152, 54, 0.72)' : 'rgba(138, 152, 102, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-10, -10, 4.5, 2.2, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'puddle') {
    ctx.fillStyle = 'rgba(42, 34, 26, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 4.5, 36, 7.2, 0, 0, Math.PI * 2);
    ctx.fill();

    const waterGrad = ctx.createLinearGradient(0, -2, 0, 10);
    waterGrad.addColorStop(0, lerpHex(palette.skyHorizon, '#567B8C', 0.45));
    waterGrad.addColorStop(1, '#2D4854');
    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.ellipse(0, 4, 32, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 246, 220, 0.38)';
    ctx.lineWidth = 1.1;
    const rip = Math.sin(timeSec * 2.8 + variant * 10) * 4;
    ctx.beginPath();
    ctx.moveTo(-14 + rip, 4);
    ctx.lineTo(12 + rip, 4);
    ctx.stroke();
  }

  ctx.restore();
}

function drawEnvironmentBackdrop(
  ctx: CanvasRenderingContext2D,
  scene: SceneConfig,
  allScenes: SceneConfig[],
  width: number,
  height: number,
  worldScrollPx: number,
  timeSec: number,
  groundY: number,
  womanHeightPx: number,
  solar: SolarAtmosphere,
  showObserveHerd = false,
  padX = 0,
  padY = 0,
  suppressRiver = false,
  camParallaxX = 0
) {
  const palette = solar.palette;
  const effectiveBiome = getEffectiveBiome(scene.environment, scene.customProfile);
  const custom = scene.customProfile;

  const hasMountains =
    effectiveBiome === EnvironmentId.MOUNTAIN_LANDSCAPE ||
    effectiveBiome === EnvironmentId.SNOWY_LANDSCAPE ||
    effectiveBiome === EnvironmentId.ROCKY_WILDERNESS ||
    Boolean(custom?.hasMountains);
  const hasDunes =
    effectiveBiome === EnvironmentId.DESERT || Boolean(custom?.hasDunes);
  const hasSnow =
    effectiveBiome === EnvironmentId.SNOWY_LANDSCAPE || Boolean(custom?.hasSnow);
  const isHomeOrCaveScene =
    scene.video3Meta?.zone === 'campsite' ||
    scene.video3Meta?.zone === 'secluded_thicket' ||
    scene.video3Meta?.zone === 'clearing' ||
    scene.video3Meta?.zone === 'woodland_trail' ||
    scene.actionMode === ActionMode.SLEEP_WAKE_SHELTER ||
    scene.actionMode === ActionMode.CAVE_DEPARTURE ||
    scene.actionMode === ActionMode.CAVE_HOMECOMING ||
    scene.actionMode === ActionMode.FINAL_CAVE_RETURN ||
    scene.actionMode === ActionMode.COMMUNITY_CAMPSITE ||
    scene.actionMode === ActionMode.PREPARE_FOOD_FIRE ||
    scene.actionMode === ActionMode.CHILDBIRTH_SUPPORT ||
    scene.actionMode === ActionMode.CARE_NEWBORN ||
    scene.actionMode === ActionMode.GROOM_HAIR ||
    scene.actionMode === ActionMode.CARE_TEETH ||
    effectiveBiome === EnvironmentId.CAVE_SURROUNDINGS ||
    Boolean(custom?.hasCave);
  const isBiblical25D = isBiblical25DScene(scene);
  const tgtObj = scene.gathering?.targetObject;
  const hasGalileeOrJordanWater =
    tgtObj === 'galilee_boats' || tgtObj === 'jordan_river';
  const hasRiver =
    hasGalileeOrJordanWater ||
    (!suppressRiver &&
      !isHomeOrCaveScene &&
      (effectiveBiome === EnvironmentId.RIVER_VALLEY ||
        Boolean(custom?.hasRiver) ||
        (scene.regionProfile?.waterFeature !== undefined &&
          scene.regionProfile.waterFeature !== 'none')));
  const allowLogs =
    effectiveBiome === EnvironmentId.ANCIENT_FOREST ||
    effectiveBiome === EnvironmentId.RIVER_VALLEY ||
    effectiveBiome === EnvironmentId.MOUNTAIN_LANDSCAPE;
  const allowPuddles =
    scene.weather === WeatherType.RAIN || effectiveBiome === EnvironmentId.RIVER_VALLEY;

  // 1. Sky Gradient (with camera overscan so zoom/pan never exposes edges)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
  skyGrad.addColorStop(0, palette.skyTop);
  skyGrad.addColorStop(0.55, palette.skyMid);
  skyGrad.addColorStop(1, palette.skyHorizon);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-padX, -padY, width + padX * 2, groundY + 4 + padY);

  // 2. Dynamic Sun Disc & Warm Horizon Glow
  const sunX = width * solar.sunXFrac;
  const sunY = groundY * solar.sunYFrac;
  const sunRadius =
    Math.min(width, height) * (0.06 + solar.sunsetWarmth * 0.015);
  const discColor = lerpHex(
    palette.sunColor,
    '#FF7E3B',
    solar.sunsetWarmth * 0.5
  );
  const halo = ctx.createRadialGradient(
    sunX,
    sunY,
    sunRadius * 0.25,
    sunX,
    sunY,
    sunRadius * (3.6 + solar.sunsetWarmth * 1.4)
  );
  halo.addColorStop(0, discColor);
  halo.addColorStop(0.24, `${discColor}AA`);
  halo.addColorStop(1, `${discColor}00`);
  ctx.save();
  ctx.globalAlpha =
    palette.sunAlpha * clamp(solar.sunHeight * 2.2 + 0.35, 0.15, 1);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunRadius * (3.6 + solar.sunsetWarmth * 1.4), 0, Math.PI * 2);
  ctx.fill();

  if (solar.sunsetWarmth > 0.12) {
    const horizonGlow = ctx.createLinearGradient(0, groundY * 0.52, 0, groundY + 6);
    horizonGlow.addColorStop(0, 'rgba(255, 118, 56, 0)');
    horizonGlow.addColorStop(
      1,
      `rgba(255, 108, 48, ${(solar.sunsetWarmth * 0.26).toFixed(3)})`
    );
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(-padX, groundY * 0.52, width + padX * 2, groundY * 0.48 + 6);
  }

  // Subtle volumetric sun shafts descending gently through atmospheric air (skip straight bars in clean 2.5D biblical sky)
  if (
    !isBiblical25D &&
    solar.sunHeight > 0.08 &&
    scene.weather !== WeatherType.RAIN &&
    !isHomeOrCaveScene
  ) {
    const rayAlpha = clamp(0.036 + solar.sunsetWarmth * 0.038, 0.025, 0.075);
    const rayCount = 3;
    for (let r = 0; r < rayCount; r++) {
      const spreadX = (r - 1) * width * 0.22 + (0.5 - solar.sunXFrac) * width * 0.35;
      const targetX = sunX + spreadX;
      const rayW = width * (0.09 + r * 0.025);
      const rayGrad = ctx.createLinearGradient(sunX, sunY, targetX, groundY);
      rayGrad.addColorStop(0, `rgba(255, 240, 200, ${(rayAlpha * 0.9).toFixed(3)})`);
      rayGrad.addColorStop(1, 'rgba(255, 232, 185, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(sunX - rayW * 0.16, sunY);
      ctx.lineTo(sunX + rayW * 0.16, sunY);
      ctx.lineTo(targetX + rayW, groundY + 6);
      ctx.lineTo(targetX - rayW, groundY + 6);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // 3. Drifting Clouds & Soaring Birds (with 2.5D depth parallax from camera pans)
  drawDriftingClouds(
    ctx,
    width,
    groundY,
    worldScrollPx - camParallaxX * 0.55,
    timeSec,
    scene.worldSeed,
    solar,
    padX,
    isBiblical25D
  );
  drawSoaringBirds(
    ctx,
    allScenes,
    width,
    height,
    groundY,
    worldScrollPx - camParallaxX * 0.36,
    timeSec,
    solar,
    padX
  );

  // 4. Parallax Terrain (Mountains, Dunes, or Rolling Prehistoric Horizons)
  if (hasDunes && !hasMountains) {
    drawSandDuneLayer(
      ctx,
      width,
      groundY - 38,
      86,
      worldScrollPx * 0.12 - camParallaxX * 0.45,
      scene.worldSeed * 0.01 + 1.3,
      palette.farHill,
      solar,
      0.34,
      padX
    );
    drawSandDuneLayer(
      ctx,
      width,
      groundY - 18,
      58,
      worldScrollPx * 0.28 - camParallaxX * 0.28,
      scene.worldSeed * 0.02 + 4.4,
      palette.midHill,
      solar,
      0.16,
      padX
    );
    drawSandDuneLayer(
      ctx,
      width,
      groundY - 4,
      32,
      worldScrollPx * 0.46 - camParallaxX * 0.15,
      scene.worldSeed * 0.03 + 8.1,
      palette.nearHill,
      solar,
      0.04,
      padX
    );
  } else {
    // Continuous subtle geographic terrain color & relief drift as she travels miles of savanna
    const terrainDriftA = Math.sin(worldScrollPx * 0.00021 + scene.worldSeed * 0.1) * 0.5 + 0.5;
    const terrainDriftB = Math.cos(worldScrollPx * 0.00014 + scene.worldSeed * 0.2) * 0.5 + 0.5;
    const farHillColor = lerpHex(
      palette.farHill,
      lerpHex('#5B6E7E', '#8A6F56', terrainDriftB),
      0.24 * terrainDriftA
    );
    const midHillColor = lerpHex(
      palette.midHill,
      lerpHex('#7B6644', '#657249', terrainDriftA),
      0.28 * terrainDriftB
    );
    const nearHillColor = lerpHex(
      palette.nearHill,
      lerpHex('#946E42', '#756643', terrainDriftB),
      0.24 * terrainDriftA
    );

    const farAmp =
      effectiveBiome === EnvironmentId.MOUNTAIN_LANDSCAPE ||
      effectiveBiome === EnvironmentId.SNOWY_LANDSCAPE
        ? 148
        : effectiveBiome === EnvironmentId.ROCKY_WILDERNESS ||
            effectiveBiome === EnvironmentId.CAVE_SURROUNDINGS
          ? 124
          : effectiveBiome === EnvironmentId.GRASSLANDS
            ? 56
            : 94 + terrainDriftB * 24;
    const jagged =
      effectiveBiome === EnvironmentId.SNOWY_LANDSCAPE
        ? 0.9
        : effectiveBiome === EnvironmentId.MOUNTAIN_LANDSCAPE
          ? 0.85
          : effectiveBiome === EnvironmentId.ROCKY_WILDERNESS
            ? 0.72
            : 0.34 + terrainDriftA * 0.24;
    const snowLine =
      effectiveBiome === EnvironmentId.SNOWY_LANDSCAPE || hasSnow
        ? 0.45
        : effectiveBiome === EnvironmentId.MOUNTAIN_LANDSCAPE
          ? 0.66
          : 0;

    drawGeologicalMountainRange(
      ctx,
      width,
      groundY - 46,
      farAmp,
      worldScrollPx * 0.18 - camParallaxX * 0.45,
      scene.worldSeed * 0.01 + 1.7,
      farHillColor,
      solar,
      jagged,
      snowLine,
      0.34,
      padX
    );

    // Subtle atmospheric valley mist drifting between distant peaks and mid ridges
    const mistGrad = ctx.createLinearGradient(0, groundY - 96, 0, groundY - 12);
    mistGrad.addColorStop(0, 'rgba(240, 224, 198, 0)');
    mistGrad.addColorStop(0.55, `rgba(240, 224, 198, ${(0.08 + terrainDriftA * 0.08).toFixed(3)})`);
    mistGrad.addColorStop(1, 'rgba(240, 224, 198, 0)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(-padX, groundY - 96, width + padX * 2, 86);

    drawGeologicalMountainRange(
      ctx,
      width,
      groundY - 22,
      effectiveBiome === EnvironmentId.GRASSLANDS ? 38 : 66 + terrainDriftA * 14,
      worldScrollPx * 0.35 - camParallaxX * 0.28,
      scene.worldSeed * 0.02 + 4.9,
      midHillColor,
      solar,
      hasMountains ? 0.45 : 0.26 + terrainDriftB * 0.14,
      0,
      0.16,
      padX
    );

    drawGeologicalMountainRange(
      ctx,
      width,
      groundY - 6,
      effectiveBiome === EnvironmentId.GRASSLANDS ? 24 : 38 + terrainDriftB * 8,
      worldScrollPx * 0.54 - camParallaxX * 0.15,
      scene.worldSeed * 0.03 + 9.2,
      nearHillColor,
      solar,
      0.22,
      0,
      0.04,
      padX
    );
  }

  // First-Century Judea & Galilee Distant Horizon Skyline (hilltop synagogues, aqueducts, terraced ramparts)
  if (isBiblical25D && tgtObj !== 'upper_room' && tgtObj !== 'synagogue_hall') {
    drawBiblicalHorizonArchitecture(
      ctx,
      width,
      groundY,
      height / 720,
      worldScrollPx - camParallaxX * 0.36,
      scene.worldSeed,
      solar,
      padX
    );
  }

  // Soft moving cloud shadows sweeping across hills
  ctx.save();
  const csSpan = 560;
  const csScroll = worldScrollPx * 0.36 + timeSec * 18 - camParallaxX * 0.26;
  const firstCs = Math.floor((csScroll - padX) / csSpan) - 1;
  const numCs = Math.ceil((width + padX * 2) / csSpan) + 3;
  ctx.fillStyle = 'rgba(16, 12, 14, 0.09)';
  for (let c = 0; c < numCs; c++) {
    const idx = firstCs + c;
    if (hash(idx * 9.3 + scene.worldSeed) < 0.4) continue;
    const sx = idx * csSpan - csScroll + hash(idx * 4.1) * 160;
    ctx.beginPath();
    ctx.ellipse(sx, groundY - 20, 130, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 5. Biome Flora, Shelters, Distant Herds & Midground Wildlife
  drawBiomeProceduralChunks(
    ctx,
    scene,
    allScenes,
    effectiveBiome,
    solar,
    width,
    height,
    groundY,
    worldScrollPx - camParallaxX * 0.14,
    timeSec,
    womanHeightPx,
    padX
  );

  // Soft atmospheric morning woodland god-rays (gentle translucent haze, skipped in clean 2.5D biblical sky)
  if (
    !isBiblical25D &&
    (effectiveBiome === EnvironmentId.ANCIENT_FOREST ||
      scene.timeOfDay === TimeOfDay.DAWN ||
      scene.actionMode === ActionMode.SLEEP_WAKE_SHELTER) &&
    scene.timeOfDay !== TimeOfDay.FIRELIGHT &&
    scene.timeOfDay !== TimeOfDay.DUSK
  ) {
    const beamOpacity = scene.timeOfDay === TimeOfDay.DAWN ? 0.058 : 0.034;
    ctx.save();
    for (let r = 0; r < 5; r++) {
      const rx = width * (0.12 + r * 0.19) + Math.sin(timeSec * 0.25 + r) * 8;
      const rayGrad = ctx.createLinearGradient(rx, 0, rx + 135, groundY);
      rayGrad.addColorStop(0, `rgba(255, 240, 190, ${beamOpacity})`);
      rayGrad.addColorStop(0.55, `rgba(255, 224, 156, ${beamOpacity * 0.36})`);
      rayGrad.addColorStop(1, 'rgba(255, 244, 200, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(rx, -padY);
      ctx.lineTo(rx + 78, -padY);
      ctx.lineTo(rx + 210, groundY);
      ctx.lineTo(rx + 96, groundY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Animated flowing river or sunlit Sea of Galilee lake with mountain/sun reflections
  if (hasRiver) {
    const isBiblicalLake = isBiblical25D || hasGalileeOrJordanWater;
    const riverTop = isBiblicalLake ? groundY - 58 : groundY - 30;
    const riverH = isBiblicalLake ? 60 : 34;

    ctx.save();
    ctx.beginPath();
    ctx.rect(-padX, riverTop, width + padX * 2, riverH);
    ctx.clip();

    const reflSky = ctx.createLinearGradient(0, riverTop, 0, riverTop + riverH);
    if (isBiblicalLake) {
      reflSky.addColorStop(0, lerpHex(palette.skyHorizon, '#46B2F2', 0.62));
      reflSky.addColorStop(0.55, '#2A90E0');
      reflSky.addColorStop(1, '#1A6CB8');
    } else {
      reflSky.addColorStop(0, lerpHex(palette.skyHorizon, '#2D5263', 0.38));
      reflSky.addColorStop(0.65, lerpHex(palette.skyMid, '#254352', 0.52));
      reflSky.addColorStop(1, '#1D333D');
    }
    ctx.fillStyle = reflSky;
    ctx.fillRect(-padX, riverTop, width + padX * 2, riverH);

    ctx.fillStyle = isBiblicalLake ? 'rgba(26, 62, 108, 0.24)' : 'rgba(24, 34, 40, 0.30)';
    ctx.beginPath();
    ctx.moveTo(-padX, riverTop);
    for (let rx = -padX; rx <= width + padX + 24; rx += 24) {
      const wx = rx + worldScrollPx * 0.28;
      const mh = (isBiblicalLake ? 13 : 8) + Math.sin(wx * 0.004) * 5 + Math.cos(wx * 0.011) * 4;
      ctx.lineTo(rx, riverTop + mh);
    }
    ctx.lineTo(width + padX + 24, riverTop);
    ctx.closePath();
    ctx.fill();

    const sunReflX = width * solar.sunXFrac;
    for (let s = 0; s < (isBiblicalLake ? 8 : 6); s++) {
      const ry = riverTop + 5 + s * (isBiblicalLake ? 6.2 : 4.8);
      const wobble = Math.sin(timeSec * 2.8 + s * 1.7) * (5 + s * 1.3);
      const rw = (isBiblicalLake ? 34 : 26) + s * 6;
      ctx.fillStyle = isBiblicalLake
        ? `rgba(255, 250, 224, ${(0.44 - s * 0.04).toFixed(3)})`
        : `rgba(255, 224, 156, ${(0.34 - s * 0.04).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(sunReflX + wobble, ry, rw, 1.7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = isBiblicalLake ? 'rgba(235, 250, 255, 0.45)' : 'rgba(235, 245, 248, 0.28)';
    ctx.lineWidth = isBiblicalLake ? 1.5 : 1.2;
    const rippleSpacing = isBiblicalLake ? 95 : 110;
    const rippleScroll = worldScrollPx * 0.72 + timeSec * 16;
    const firstRip = Math.floor((rippleScroll - padX) / rippleSpacing) - 1;
    const numRip = Math.ceil((width + padX * 2) / rippleSpacing) + 3;
    for (let w = 0; w < numRip; w++) {
      const idx = firstRip + w;
      const rx = idx * rippleSpacing - rippleScroll + hash(idx * 3.3) * 50;
      const ry = riverTop + 6 + (Math.abs(idx) % 5) * (isBiblicalLake ? 9.5 : 6.5);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + 28 + Math.sin(timeSec * 2 + idx) * 8, ry);
      ctx.stroke();
    }
    ctx.restore();

    if (isBiblicalLake) {
      // Sunlit green Galilean shore grass band overlapping near water edge
      ctx.fillStyle = '#9DB841';
      ctx.fillRect(-padX, riverTop - 3, width + padX * 2, 5);
      ctx.fillStyle = '#B7CA4D';
      ctx.fillRect(-padX, groundY - 8, width + padX * 2, 9);
    } else {
      ctx.fillStyle = '#3B362D';
      ctx.fillRect(-padX, riverTop - 2, width + padX * 2, 4);
    }
  }

  // 6. Ground Strata, Trail Surface, Flora & Obstacles (1.0x parallax)
  const soilDrift = Math.sin(worldScrollPx * 0.00025 + scene.worldSeed * 0.17) * 0.5 + 0.5;
  const activeGroundTop = isBiblical25D
    ? palette.groundTop
    : lerpHex(palette.groundTop, '#7D663D', soilDrift * 0.2);
  const activePathColor = isBiblical25D
    ? palette.pathColor
    : lerpHex(palette.pathColor, '#B8895C', soilDrift * 0.18);
  const groundGrad = ctx.createLinearGradient(0, groundY, 0, height);
  groundGrad.addColorStop(0, activeGroundTop);
  groundGrad.addColorStop(
    0.28,
    lerpHex(activeGroundTop, palette.groundBottom, 0.45)
  );
  groundGrad.addColorStop(1, palette.groundBottom);
  ctx.fillStyle = groundGrad;
  ctx.fillRect(-padX, groundY - 2, width + padX * 2, height - groundY + 4 + padY);

  if (isBiblical25D) {
    // Broad warm sunlit 2.5D sandstone/earth foreground walking trail
    const trailGrad = ctx.createLinearGradient(0, groundY - 1, 0, height);
    trailGrad.addColorStop(0, activePathColor);
    trailGrad.addColorStop(0.45, lerpHex(activePathColor, '#C89554', 0.55));
    trailGrad.addColorStop(1, lerpHex(activePathColor, '#A47239', 0.8));
    ctx.fillStyle = trailGrad;
    ctx.fillRect(-padX, groundY - 1, width + padX * 2, height - groundY + 4 + padY);
    // Crisp grassy trail border lip at top of road
    ctx.fillStyle = activeGroundTop;
    ctx.fillRect(-padX, groundY - 5, width + padX * 2, 6);
  } else {
    ctx.fillStyle = activePathColor;
    ctx.fillRect(-padX, groundY - 1, width + padX * 2, 20);
    ctx.fillStyle = lerpHex(activePathColor, palette.groundBottom, 0.32);
    ctx.fillRect(-padX, groundY + 18, width + padX * 2, 5);
  }

  const groundTileW = 140;
  const numGroundSlots = Math.ceil((width + padX * 2) / groundTileW) + 3;
  const firstGroundSlot = Math.floor((worldScrollPx - padX) / groundTileW) - 1;
  const trailBotanLight = makeBotanicalLight(solar, 0.02, isBiblical25D);

  for (let s = 0; s < numGroundSlots; s++) {
    const idx = firstGroundSlot + s;
    const gx = idx * groundTileW - worldScrollPx;
    const r = hash(idx * 5.7 + scene.worldSeed * 0.05);
    const r2 = hash(idx * 11.3 + scene.worldSeed * 0.13);

    if (isBiblical25D) {
      // Crisp 2.5D perspective flat trail pebbles with ink contour
      ctx.fillStyle = '#D4A86F';
      ctx.strokeStyle = 'rgba(21, 17, 14, 0.52)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(gx + 32 + r * 42, groundY + 14, 6 + r * 4.5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(gx + 88 + r2 * 30, groundY + 34, 8 + r2 * 6, 3.2, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = palette.silhouette;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.ellipse(
        gx + 32 + r * 42,
        groundY + 10,
        4.5 + r * 4.5,
        2.0,
        0,
        0,
        Math.PI * 2
      );
      ctx.ellipse(
        gx + 88 + r2 * 30,
        groundY + 26,
        6 + r2 * 6,
        2.4,
        0.1,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    if (allowLogs && r2 > 0.8) {
      drawFallenBranchAndRoots(
        ctx,
        gx + 105,
        groundY + 24,
        0.58 * (womanHeightPx / 195),
        idx * 3.1,
        trailBotanLight
      );
    }

    if (scene.regionProfile?.vegetationStyle === 'andean_puna') {
      drawAndeanPunaTussock(
        ctx,
        gx + 22 + r * 55,
        groundY + 1,
        0.82 + r2 * 0.28,
        idx * 2.3,
        timeSec,
        trailBotanLight
      );
    } else if (
      effectiveBiome === EnvironmentId.AFRICAN_SAVANNA ||
      effectiveBiome === EnvironmentId.GRASSLANDS ||
      effectiveBiome === EnvironmentId.RIVER_VALLEY
    ) {
      drawNaturalGrassCluster(
        ctx,
        gx + 22 + r * 55,
        groundY + 1,
        0.85 + r2 * 0.35,
        idx * 2.3,
        timeSec,
        isBiblical25D ? '#4B7420' : effectiveBiome === EnvironmentId.AFRICAN_SAVANNA ? '#6E4B23' : '#4E582F',
        isBiblical25D ? '#9EC43B' : effectiveBiome === EnvironmentId.AFRICAN_SAVANNA ? '#DCA854' : '#C8BD6B',
        r > 0.38,
        isBiblical25D
      );
    } else if (effectiveBiome === EnvironmentId.ANCIENT_FOREST) {
      drawNaturalGrassCluster(
        ctx,
        gx + 40 + r * 40,
        groundY + 1,
        0.9 + r2 * 0.3,
        idx * 2.7,
        timeSec,
        '#253B24',
        '#537A46',
        false
      );
    } else if (effectiveBiome === EnvironmentId.DESERT) {
      if (r > 0.7) {
        drawDesertScrubBush(
          ctx,
          gx + 48,
          groundY + 3,
          0.62,
          idx * 3.7,
          timeSec,
          trailBotanLight
        );
      }
    } else if (hasSnow) {
      ctx.fillStyle = 'rgba(238, 245, 250, 0.54)';
      ctx.beginPath();
      ctx.ellipse(gx + 60, groundY + 1, 36, 4.5, 0, Math.PI, 0);
      ctx.fill();
    }
  }

  const obsSlotW = 540;
  const firstObsSlot = Math.floor((worldScrollPx - padX) / obsSlotW) - 1;
  const numObsSlots = Math.ceil((width + padX * 2) / obsSlotW) + 3;
  for (let s = 0; s < numObsSlots; s++) {
    const slotIdx = firstObsSlot + s;
    const obs = getTrailObstacleInSlot(
      slotIdx,
      scene.worldSeed,
      allowLogs,
      allowPuddles
    );
    if (obs.kind !== 'none') {
      const obsX = slotIdx * obsSlotW + obs.offsetX - worldScrollPx;
      const obsScale = obs.scale * (womanHeightPx / 195);
      if (obs.kind !== 'puddle') {
        drawGroundCastShadow(
          ctx,
          obsX,
          groundY + 4,
          22 * obsScale,
          4.5 * obsScale,
          solar
        );
      }
      drawTrailObstacle(
        ctx,
        obsX,
        groundY,
        obs.kind,
        obsScale,
        obs.variant,
        palette,
        timeSec,
        isBiblical25D
      );
    }
  }

  // Dedicated distant wildlife herd when observing wildlife action mode is selected
  if (scene.actionMode === ActionMode.OBSERVE_WILDLIFE && showObserveHerd) {
    const herdDir = scene.direction === WalkDirection.LEFT ? -1 : 1;
    const herdBaseX = width * (0.5 + herdDir * 0.25);
    const farY = groundY - 46;
    const hScale = womanHeightPx * 0.15;
    const herdLight = makeWildlifeLight(solar, 0.48);
    const herdBehaviors: WildlifeBehavior[] = [
      'grazing',
      'alert',
      'grazing',
      'resting',
    ];
    const region = scene.regionProfile?.region ?? 'middle_east';
    const era = scene.regionProfile?.era ?? 'ancient_historic';

    for (let a = 0; a < 4; a++) {
      const ax = herdBaseX + (a - 1.5) * 30;
      if (region === 'south_america_andes') {
        if (a === 1 || a === 2) {
          drawRealisticCamelid(
            ctx,
            ax,
            farY + (a % 2) * 2,
            a === 2 ? hScale * 0.85 : hScale * 0.96,
            a === 2 ? -herdDir : herdDir,
            herdBehaviors[a],
            timeSec + a * 0.5,
            herdLight,
            undefined,
            getSpeciesSpec('vicuna')
          );
        } else {
          drawRealisticDeer(
            ctx,
            ax,
            farY + (a % 2) * 2,
            a === 3 ? hScale * 0.68 : hScale * 0.88,
            a === 2 ? -herdDir : herdDir,
            a === 0,
            herdBehaviors[a],
            timeSec + a * 0.5,
            herdLight,
            a * 0.3
          );
        }
      } else if (
        effectiveBiome === EnvironmentId.SNOWY_LANDSCAPE &&
        era === 'pleistocene_ice_age' &&
        a === 1
      ) {
        drawRealisticMammoth(
          ctx,
          ax,
          farY,
          hScale * 1.95,
          herdDir,
          'grazing',
          timeSec,
          herdLight
        );
      } else if (
        effectiveBiome === EnvironmentId.AFRICAN_SAVANNA &&
        (!region || region === 'east_africa' || region === 'southern_africa')
      ) {
        if (a === 1) {
          drawRealisticElephant(
            ctx,
            ax,
            farY,
            hScale * 1.85,
            herdDir,
            'walking',
            timeSec,
            herdLight
          );
        } else {
          drawRealisticAntelope(
            ctx,
            ax,
            farY + (a % 2) * 2,
            a === 3 ? hScale * 0.72 : hScale * 0.94,
            a === 2 ? -herdDir : herdDir,
            a === 0,
            herdBehaviors[a],
            timeSec + a * 0.5,
            herdLight,
            a * 0.3
          );
        }
      } else if (region === 'middle_east') {
        const isHillPasture =
          effectiveBiome === EnvironmentId.GRASSLANDS ||
          effectiveBiome === EnvironmentId.AFRICAN_SAVANNA;
        const isRiverShore = effectiveBiome === EnvironmentId.RIVER_VALLEY;
        const isWildernessSlope =
          effectiveBiome === EnvironmentId.DESERT ||
          effectiveBiome === EnvironmentId.ROCKY_WILDERNESS ||
          effectiveBiome === EnvironmentId.MOUNTAIN_LANDSCAPE ||
          effectiveBiome === EnvironmentId.SNOWY_LANDSCAPE;

        if (isRiverShore && (a === 0 || a === 2)) {
          drawRealisticBird(
            ctx,
            ax,
            farY + 2,
            hScale * 0.62,
            a === 2 ? -herdDir : herdDir,
            getSpeciesSpec('stork'),
            timeSec + a * 0.5,
            herdLight,
            { birdState: 'wading' }
          );
        } else if (isHillPasture) {
          const specId: WildlifeSpecies = a === 2 ? 'gazelle' : 'sheep';
          drawRealisticAntelope(
            ctx,
            ax,
            farY + (a % 2) * 2,
            a === 3 ? hScale * 0.66 : hScale * 0.86,
            a === 2 ? -herdDir : herdDir,
            a === 0 || a === 2,
            herdBehaviors[a],
            timeSec + a * 0.5,
            herdLight,
            a * 0.3,
            undefined,
            getSpeciesSpec(specId)
          );
        } else if (isWildernessSlope) {
          const specId: WildlifeSpecies = a >= 2 ? 'goat' : 'ibex';
          drawRealisticAntelope(
            ctx,
            ax,
            farY + (a % 2) * 2,
            a === 3 ? hScale * 0.72 : hScale * 0.9,
            a === 2 ? -herdDir : herdDir,
            a <= 2,
            herdBehaviors[a],
            timeSec + a * 0.5,
            herdLight,
            a * 0.3,
            undefined,
            getSpeciesSpec(specId)
          );
        } else {
          drawRealisticDeer(
            ctx,
            ax,
            farY + (a % 2) * 2,
            a === 3 ? hScale * 0.65 : hScale,
            a === 2 ? -herdDir : herdDir,
            a === 1,
            herdBehaviors[a],
            timeSec + a * 0.5,
            herdLight,
            a * 0.3
          );
        }
      } else if (
        effectiveBiome === EnvironmentId.GRASSLANDS &&
        (!region || region === 'east_africa' || region === 'southern_africa' || region === 'north_africa_nile')
      ) {
        drawRealisticAntelope(
          ctx,
          ax,
          farY + (a % 2) * 2,
          a === 3 ? hScale * 0.72 : hScale * 0.94,
          a === 2 ? -herdDir : herdDir,
          a === 1,
          herdBehaviors[a],
          timeSec + a * 0.5,
          herdLight,
          a * 0.3
        );
      } else {
        drawRealisticDeer(
          ctx,
          ax,
          farY + (a % 2) * 2,
          a === 3 ? hScale * 0.65 : hScale,
          a === 2 ? -herdDir : herdDir,
          a === 1,
          herdBehaviors[a],
          timeSec + a * 0.5,
          herdLight,
          a * 0.3
        );
      }
    }
  }

  // 7. Gentle windblown dust & seasonal atmosphere
  drawGroundBlowingDust(
    ctx,
    width,
    groundY,
    timeSec,
    worldScrollPx,
    solar,
    scene.weather,
    scene.weatherIntensity,
    scene.direction,
    effectiveBiome,
    padX
  );
  drawWeatherParticles(
    ctx,
    width,
    height,
    scene.weather,
    scene.weatherIntensity,
    timeSec,
    worldScrollPx,
    padX,
    padY
  );
}

function drawForegroundSilhouettes(
  ctx: CanvasRenderingContext2D,
  scene: SceneConfig,
  width: number,
  height: number,
  worldScrollPx: number,
  timeSec: number,
  palette: EnvPalette,
  padX = 0,
  bottomY = height,
  camParallaxX = 0
) {
  const effectiveBiome = getEffectiveBiome(scene.environment, scene.customProfile);
  const isBiblical25D = isBiblical25DScene(scene);

  const fgScroll = worldScrollPx * 1.42 + camParallaxX * 0.34;
  const fgStep = isBiblical25D ? 560 : 480;
  const firstSlot = Math.floor((fgScroll - padX) / fgStep) - 1;
  const slots = Math.ceil((width + padX * 2) / fgStep) + 3;

  ctx.save();
  if (!isBiblical25D) {
    ctx.fillStyle = palette.silhouette;
    ctx.strokeStyle = palette.silhouette;
    ctx.globalAlpha = 0.52;
  }

  for (let s = 0; s < slots; s++) {
    const idx = firstSlot + s;
    if (idx % 2 !== 0) continue;
    const fx = idx * fgStep - fgScroll + hash(idx * 9.1 + scene.worldSeed) * 120;
    const sway = Math.sin(timeSec * 1.6 + idx) * 5;

    if (isBiblical25D) {
      // Crisp 2.5D comic-inked corner foreground boulder + bright leaf cluster at fast 1.42x parallax
      const rockLit = '#E4C088';
      const rockMid = '#C89E62';
      const rockDark = '#8E6739';
      const rockGrad = ctx.createLinearGradient(fx, bottomY - 46, fx + 88, bottomY + 4);
      rockGrad.addColorStop(0, rockLit);
      rockGrad.addColorStop(0.55, rockMid);
      rockGrad.addColorStop(1, rockDark);

      ctx.fillStyle = rockGrad;
      ctx.strokeStyle = '#15110E';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(fx - 12, bottomY + 6);
      ctx.lineTo(fx + 6, bottomY - 30);
      ctx.quadraticCurveTo(fx + 38, bottomY - 44, fx + 68, bottomY - 26);
      ctx.lineTo(fx + 88, bottomY + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sunlit green foreground grass blades beside boulder
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      for (let g = 0; g < 4; g++) {
        const bx = fx + 70 + g * 9;
        ctx.strokeStyle = '#15110E';
        ctx.lineWidth = 4.4;
        ctx.beginPath();
        ctx.moveTo(bx, bottomY + 6);
        ctx.quadraticCurveTo(bx + sway * 0.4, bottomY - 26, bx + sway + g * 4, bottomY - 46 - (g % 2) * 12);
        ctx.stroke();

        ctx.strokeStyle = g % 2 === 0 ? '#78A22E' : '#9DC23D';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      continue;
    }

    if (
      effectiveBiome === EnvironmentId.SNOWY_LANDSCAPE ||
      effectiveBiome === EnvironmentId.ROCKY_WILDERNESS
    ) {
      ctx.beginPath();
      ctx.moveTo(fx, bottomY + 4);
      ctx.lineTo(fx + 18, bottomY - 30);
      ctx.lineTo(fx + 54, bottomY - 24);
      ctx.lineTo(fx + 74, bottomY + 4);
      ctx.closePath();
      ctx.fill();
    } else if (effectiveBiome !== EnvironmentId.DESERT) {
      ctx.lineWidth = 3.0;
      for (let g = 0; g < 4; g++) {
        const bx = fx + g * 12;
        ctx.beginPath();
        ctx.moveTo(bx, bottomY + 6);
        ctx.quadraticCurveTo(
          bx + sway * 0.5,
          bottomY - 34,
          bx + sway + g * 3,
          bottomY - 62 - (g % 2) * 16
        );
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

function drawAnimalFootprintTrail(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  groundY: number,
  scaleNorm: number,
  dirMul: number,
  biome: Exclude<EnvironmentId, EnvironmentId.CUSTOM_ENVIRONMENT>,
  palette: EnvPalette,
  customProfile?: CustomEnvironmentProfile
) {
  const isSnow =
    biome === EnvironmentId.SNOWY_LANDSCAPE || Boolean(customProfile?.hasSnow);
  const isCanineOrForest =
    biome === EnvironmentId.ANCIENT_FOREST ||
    biome === EnvironmentId.CAVE_SURROUNDINGS ||
    biome === EnvironmentId.RIVER_VALLEY;

  const printShadow = isSnow
    ? 'rgba(78, 98, 118, 0.44)'
    : lerpHex(palette.groundBottom, '#120C08', 0.58);
  const printRim = isSnow
    ? 'rgba(255, 255, 255, 0.55)'
    : 'rgba(255, 232, 198, 0.16)';

  ctx.save();
  for (let i = -1; i <= 3; i++) {
    const px = anchorX + i * 21 * scaleNorm * dirMul;
    const py = groundY + (i % 2 === 0 ? 7.5 : 13.0) * scaleNorm;
    const rot = (i % 2 === 0 ? 0.08 : -0.06) * dirMul;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);

    // Subtle sunlit rim
    ctx.fillStyle = printRim;
    ctx.beginPath();
    ctx.ellipse(0, 1.3 * scaleNorm, 6.2 * scaleNorm, 2.8 * scaleNorm, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isSnow) {
      // Broad megafauna / caribou tracks pressed in snow
      ctx.fillStyle = printShadow;
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.2 * scaleNorm, 2.7 * scaleNorm, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (isCanineOrForest && i % 2 === 0) {
      // Pad + four toe impressions
      ctx.fillStyle = printShadow;
      ctx.beginPath();
      ctx.ellipse(-1.2 * scaleNorm, 0.3 * scaleNorm, 3.2 * scaleNorm, 2.1 * scaleNorm, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let t = -1; t <= 2; t++) {
        const tx = 3.2 * scaleNorm * dirMul;
        const ty = (t - 0.5) * 1.3 * scaleNorm;
        ctx.beginPath();
        ctx.ellipse(tx, ty, 1.35 * scaleNorm, 0.9 * scaleNorm, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Cloven hoof track (two halves)
      ctx.fillStyle = printShadow;
      ctx.beginPath();
      ctx.ellipse(0, -1.2 * scaleNorm, 4.6 * scaleNorm, 1.25 * scaleNorm, 0, 0, Math.PI * 2);
      ctx.ellipse(0, 1.2 * scaleNorm, 4.6 * scaleNorm, 1.25 * scaleNorm, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawAnchoredWorldProps(
  ctx: CanvasRenderingContext2D,
  propAnchors: BehaviorPropAnchor[],
  behavior: BehaviorFrameState,
  activeScene: SceneConfig,
  effectiveBiome: Exclude<EnvironmentId, EnvironmentId.CUSTOM_ENVIRONMENT>,
  activeSolar: SolarAtmosphere,
  width: number,
  height: number,
  groundY: number,
  charX: number,
  worldScrollPx: number,
  scaleNorm: number,
  globalTimeSec: number,
  padX = 0,
  activeSceneIdx = 0
) {
  const isVideo4Frame =
    activeScene.id.startsWith('v4_') || activeScene.video3Meta?.episodeTag === 'video4';
  const isVideo5Frame =
    activeScene.id.includes('v5_') || activeScene.video3Meta?.episodeTag === 'video5';
  const isEpisodeScopedFrame = isVideo4Frame || isVideo5Frame;
  const activeV4Zone = activeScene.video3Meta?.zone;
  const drawnWorldDistByKind = new Map<string, number[]>();
  const sortedAnchors = isEpisodeScopedFrame
    ? [...propAnchors].sort(
        (a, b) =>
          Math.abs((a.sceneIndex ?? activeSceneIdx) - activeSceneIdx) -
          Math.abs((b.sceneIndex ?? activeSceneIdx) - activeSceneIdx)
      )
    : propAnchors;

  const dirMul = activeScene.direction === WalkDirection.LEFT ? -1 : 1;
  const pxPerUnit = WORLD_PX_PER_UNIT_720 * (height / 720) * activeScene.characterScale;
  const propLight = makeBotanicalLight(activeSolar, 0.04, isBiblical25DScene(activeScene));

  const cullMargin = Math.max(320, 480 * scaleNorm);
  const homeCullMargin = Math.max(540, 760 * scaleNorm);
  const isHomeAnchorKind = (kind: BehaviorPropAnchor['kind']): boolean =>
    kind === 'cave_home' ||
    kind === 'campsite_hearth' ||
    kind === 'shelter' ||
    kind === 'primitive_shelter' ||
    kind === 'drying_rack';

  const isWaterActionScene =
    activeV4Zone === 'riverbank' ||
    activeScene.actionMode === ActionMode.COLLECT_WATER ||
    activeScene.actionMode === ActionMode.WASH_CLOTHES_STREAM ||
    activeScene.actionMode === ActionMode.WASH_RIVERBANK ||
    behavior.behaviorState === CharacterBehaviorState.FILLING_WATER ||
    behavior.waterDipPulse > 0.05;

  const renderedStreams: Array<{
    screenX: number;
    spotQuality?: BehaviorPropAnchor['spotQuality'];
  }> = [];
  const activeRiverAnchorXs: number[] = [];
  for (const anchor of sortedAnchors) {
    if (anchor.kind !== 'water_stream' && anchor.kind !== 'wash_rock') continue;
    const isThisSceneRiver =
      (isEpisodeScopedFrame && anchor.sceneIndex === activeSceneIdx && isWaterActionScene) ||
      (!isEpisodeScopedFrame && isWaterActionScene);
    if (!isThisSceneRiver && isEpisodeScopedFrame) continue;
    activeRiverAnchorXs.push(
      charX + (anchor.worldDistUnits * pxPerUnit * dirMul - worldScrollPx)
    );
  }

  const isSuppressedHomeInRiverScene = (anchor: BehaviorPropAnchor, sx: number): boolean => {
    if (!isEpisodeScopedFrame || !isWaterActionScene) return false;
    if (!isHomeAnchorKind(anchor.kind)) {
      return false;
    }
    const isAdjacentHomeTransition =
      typeof anchor.sceneIndex === 'number' &&
      (anchor.sceneIndex === activeSceneIdx - 1 || anchor.sceneIndex === activeSceneIdx + 1);
    const overlapRadius = isAdjacentHomeTransition
      ? 560 * scaleNorm
      : 720 * scaleNorm;
    return activeRiverAnchorXs.some(
      (rx) => Math.abs(rx - charX) < 340 * scaleNorm && Math.abs(rx - sx) < overlapRadius
    );
  };

  const resolveAnchorCommunityPreset = (anchor: BehaviorPropAnchor): CommunityPresetKind => {
    if (anchor.communityPresetTimeline && anchor.communityPresetTimeline.length > 0) {
      let chosen = anchor.communityPresetTimeline[0].preset;
      for (let k = 0; k < anchor.communityPresetTimeline.length; k++) {
        if (globalTimeSec >= anchor.communityPresetTimeline[k].fromSec - 0.001) {
          chosen = anchor.communityPresetTimeline[k].preset;
        } else {
          break;
        }
      }
      if (chosen !== 'none') {
        return chosen;
      }
    }
    if (anchor.communityPreset && anchor.communityPreset !== 'none') {
      return anchor.communityPreset;
    }
    return behavior.communityPreset;
  };

  const homeAnchorScreenXs: number[] = [];
  for (const anchor of sortedAnchors) {
    const isFutureCrossZone =
      isEpisodeScopedFrame &&
      typeof anchor.sceneIndex === 'number' &&
      anchor.sceneIndex > activeSceneIdx &&
      Boolean(activeV4Zone && anchor.zone && anchor.zone !== activeV4Zone);
    if (isFutureCrossZone) continue;
    if (
      anchor.kind === 'cave_home' ||
      anchor.kind === 'campsite_hearth' ||
      anchor.kind === 'shelter' ||
      anchor.kind === 'primitive_shelter'
    ) {
      const hx = charX + (anchor.worldDistUnits * pxPerUnit * dirMul - worldScrollPx);
      if (isSuppressedHomeInRiverScene(anchor, hx)) continue;
      homeAnchorScreenXs.push(hx);
    }
  }
  const activeIsHomeScene =
    activeScene.video3Meta?.zone === 'campsite' ||
    activeScene.actionMode === ActionMode.SLEEP_WAKE_SHELTER ||
    activeScene.actionMode === ActionMode.CAVE_DEPARTURE ||
    activeScene.actionMode === ActionMode.CAVE_HOMECOMING ||
    activeScene.actionMode === ActionMode.FINAL_CAVE_RETURN ||
    activeScene.actionMode === ActionMode.COMMUNITY_CAMPSITE ||
    activeScene.actionMode === ActionMode.PREPARE_FOOD_FIRE ||
    activeScene.actionMode === ActionMode.CHILDBIRTH_SUPPORT ||
    activeScene.actionMode === ActionMode.CARE_NEWBORN ||
    activeScene.actionMode === ActionMode.GROOM_HAIR ||
    activeScene.actionMode === ActionMode.CARE_TEETH ||
    effectiveBiome === EnvironmentId.CAVE_SURROUNDINGS ||
    Boolean(activeScene.customProfile?.hasCave) ||
    behavior.caveInteriorBlend > 0.05;

  for (const anchor of sortedAnchors) {
    if (isEpisodeScopedFrame) {
      if (
        anchor.kind === 'dzudzuana_cave' ||
        anchor.kind === 'hadza_camp' ||
        anchor.kind === 'dogon_village' ||
        anchor.kind === 'excavation_site' ||
        anchor.kind === 'egypt_temple'
      ) {
        continue;
      }
      // Allow approaching shelters/camps in the immediately upcoming scene to enter naturally from ahead;
      // defer other cross-zone props until their scene begins so landmarks never pop in mid-frame.
      const isApproachingHomeNext =
        anchor.sceneIndex === activeSceneIdx + 1 &&
        (anchor.kind === 'primitive_shelter' ||
          anchor.kind === 'campsite_hearth' ||
          anchor.kind === 'shelter');
      if (
        !isApproachingHomeNext &&
        typeof anchor.sceneIndex === 'number' &&
        anchor.sceneIndex > activeSceneIdx &&
        activeV4Zone &&
        anchor.zone &&
        anchor.zone !== activeV4Zone
      ) {
        continue;
      }
    }

    const propScreenBaseX =
      charX + (anchor.worldDistUnits * pxPerUnit * dirMul - worldScrollPx);
    const anchorCullMargin = isHomeAnchorKind(anchor.kind) ? homeCullMargin : cullMargin;
    if (
      propScreenBaseX < -padX - anchorCullMargin ||
      propScreenBaseX > width + padX + anchorCullMargin
    ) {
      continue;
    }

    if (isSuppressedHomeInRiverScene(anchor, propScreenBaseX)) {
      continue;
    }

    if (anchor.kind === 'water_stream' || anchor.kind === 'wash_rock') {
      const isActiveRiverScene =
        (isEpisodeScopedFrame && anchor.sceneIndex === activeSceneIdx && isWaterActionScene) ||
        (!isEpisodeScopedFrame && isWaterActionScene);
      const nearHome =
        !isActiveRiverScene &&
        homeAnchorScreenXs.some((hx) => Math.abs(hx - propScreenBaseX) < 360 * scaleNorm);
      const streamIsFutureCrossZone =
        isEpisodeScopedFrame &&
        typeof anchor.sceneIndex === 'number' &&
        anchor.sceneIndex !== activeSceneIdx &&
        activeV4Zone &&
        anchor.zone &&
        anchor.zone !== activeV4Zone;
      if (
        nearHome ||
        (activeIsHomeScene && !isActiveRiverScene) ||
        (!isActiveRiverScene && streamIsFutureCrossZone)
      ) {
        continue;
      }
    }

    // Deduplicate overlapping co-located anchors (including shelter vs hearth & wide biblical compounds) after screen-bounds culling
    const isHomeStructure =
      anchor.kind === 'primitive_shelter' ||
      anchor.kind === 'shelter' ||
      anchor.kind === 'campsite_hearth' ||
      anchor.kind === 'cave_home';
    const isBiblicalCompound =
      anchor.kind === 'nazareth_village' ||
      anchor.kind === 'capernaum_village' ||
      anchor.kind === 'jerusalem_temple' ||
      anchor.kind === 'galilee_boats' ||
      anchor.kind === 'jordan_river' ||
      anchor.kind === 'synagogue_hall' ||
      anchor.kind === 'upper_room' ||
      anchor.kind === 'empty_tomb' ||
      anchor.kind === 'gethsemane_grove' ||
      anchor.kind === 'golgotha_hill' ||
      anchor.kind === 'bethany_house';
    const dedupKey = isHomeStructure ? '__home_structure__' : anchor.kind;
    const drawnList = drawnWorldDistByKind.get(dedupKey) ?? [];
    const minSameKindDist = isBiblicalCompound
      ? 18.0
      : isHomeStructure || anchor.kind === 'drying_rack'
        ? 1.8
        : isEpisodeScopedFrame
          ? 2.2
          : 0.45;
    if (drawnList.some((prevDist) => Math.abs(prevDist - anchor.worldDistUnits) < minSameKindDist)) {
      continue;
    }
    drawnList.push(anchor.worldDistUnits);
    drawnWorldDistByKind.set(dedupKey, drawnList);

    if (anchor.kind === 'tracks') {
      drawAnimalFootprintTrail(
        ctx,
        propScreenBaseX + dirMul * 22 * scaleNorm,
        groundY,
        scaleNorm,
        dirMul,
        effectiveBiome,
        activeSolar.palette,
        activeScene.customProfile
      );
    } else if (anchor.kind === 'tree') {
      // Trunk front face sits right behind leaning back (torsoPitch = -0.18, grounded hips)
      const treeAnchorX = propScreenBaseX - dirMul * 23 * scaleNorm;
      drawGroundCastShadow(
        ctx,
        treeAnchorX,
        groundY + 4,
        36 * scaleNorm,
        5.8 * scaleNorm,
        activeSolar
      );
      const vegStyle =
        activeScene.regionProfile?.vegetationStyle ??
        (effectiveBiome === EnvironmentId.SNOWY_LANDSCAPE ? undefined : 'mediterranean_olive');
      if (vegStyle === 'andean_puna') {
        drawRestingBoulder(
          ctx,
          treeAnchorX,
          groundY,
          scaleNorm,
          activeSolar.palette.nearProp,
          propLight
        );
      } else if (vegStyle === 'nile_papyrus_palm') {
        drawNilePapyrusAndPalm(
          ctx,
          treeAnchorX,
          groundY + 2,
          scaleNorm * 1.1,
          anchor.seed + 31,
          globalTimeSec,
          propLight,
          true
        );
      } else if (vegStyle === 'mediterranean_olive') {
        drawMediterraneanOliveCypress(
          ctx,
          treeAnchorX,
          groundY + 2,
          scaleNorm * 1.12,
          anchor.seed + 31,
          globalTimeSec,
          propLight
        );
      } else if (
        effectiveBiome === EnvironmentId.AFRICAN_SAVANNA &&
        (activeScene.regionProfile?.region === 'east_africa' ||
          activeScene.regionProfile?.region === 'southern_africa')
      ) {
        drawRealisticAcacia(
          ctx,
          treeAnchorX,
          groundY + 2,
          scaleNorm * 1.15,
          anchor.seed + 31,
          globalTimeSec,
          propLight
        );
      } else if (effectiveBiome === EnvironmentId.AFRICAN_SAVANNA) {
        drawMediterraneanOliveCypress(
          ctx,
          treeAnchorX,
          groundY + 2,
          scaleNorm * 1.12,
          anchor.seed + 31,
          globalTimeSec,
          propLight
        );
      } else if (
        effectiveBiome === EnvironmentId.SNOWY_LANDSCAPE ||
        effectiveBiome === EnvironmentId.MOUNTAIN_LANDSCAPE
      ) {
        drawRealisticConifer(
          ctx,
          treeAnchorX,
          groundY + 2,
          scaleNorm * 1.18,
          anchor.seed + 31,
          globalTimeSec,
          propLight,
          effectiveBiome === EnvironmentId.SNOWY_LANDSCAPE
        );
      } else {
        drawRealisticAncientOak(
          ctx,
          treeAnchorX,
          groundY + 2,
          scaleNorm * 1.12,
          anchor.seed + 31,
          globalTimeSec,
          propLight
        );
      }
      // Grounded sitting log or boulder directly beneath seated hips in front of the tree
      const treeSeatX = propScreenBaseX - dirMul * 2 * scaleNorm;
      drawGroundCastShadow(
        ctx,
        treeSeatX,
        groundY + 4,
        34 * scaleNorm,
        5.5 * scaleNorm,
        activeSolar
      );
      if (vegStyle === 'andean_puna' || effectiveBiome === EnvironmentId.DESERT || effectiveBiome === EnvironmentId.ROCKY_WILDERNESS) {
        drawRestingBoulder(
          ctx,
          treeSeatX,
          groundY,
          scaleNorm,
          activeSolar.palette.nearProp,
          propLight
        );
      } else {
        drawRestingLog(ctx, treeSeatX, groundY, scaleNorm, propLight);
      }
    } else if (anchor.kind === 'rock') {
      const rockAnchorX = propScreenBaseX - dirMul * 3 * scaleNorm;
      drawGroundCastShadow(
        ctx,
        rockAnchorX,
        groundY + 4,
        30 * scaleNorm,
        6 * scaleNorm,
        activeSolar
      );
      drawRestingBoulder(
        ctx,
        rockAnchorX,
        groundY,
        scaleNorm,
        activeSolar.palette.nearProp,
        propLight
      );
    } else if (anchor.kind === 'log') {
      const logAnchorX = propScreenBaseX - dirMul * 2 * scaleNorm;
      drawGroundCastShadow(
        ctx,
        logAnchorX,
        groundY + 4,
        36 * scaleNorm,
        5.5 * scaleNorm,
        activeSolar
      );
      drawRestingLog(
        ctx,
        logAnchorX,
        groundY,
        scaleNorm,
        propLight
      );
    } else if (anchor.kind === 'ground') {
      // Never sit on bare dirt: place a natural resting rock directly beneath seated hips
      const fallbackRockX = propScreenBaseX - dirMul * 3 * scaleNorm;
      drawGroundCastShadow(
        ctx,
        fallbackRockX,
        groundY + 4,
        30 * scaleNorm,
        6 * scaleNorm,
        activeSolar
      );
      drawRestingBoulder(
        ctx,
        fallbackRockX,
        groundY,
        scaleNorm,
        activeSolar.palette.nearProp,
        propLight
      );
    } else if (anchor.kind === 'shelter') {
      const shelterX = propScreenBaseX - dirMul * 36 * scaleNorm;
      drawCaveRockShelter(
        ctx,
        shelterX,
        groundY + 3,
        scaleNorm * 1.18,
        activeSolar.palette.nearProp,
        globalTimeSec,
        false
      );
    } else if (anchor.kind === 'campfire') {
      const fireSeatX = propScreenBaseX - dirMul * 2 * scaleNorm;
      drawGroundCastShadow(
        ctx,
        fireSeatX,
        groundY + 4,
        34 * scaleNorm,
        5.5 * scaleNorm,
        activeSolar
      );
      if (effectiveBiome === EnvironmentId.DESERT || effectiveBiome === EnvironmentId.ROCKY_WILDERNESS || effectiveBiome === EnvironmentId.MOUNTAIN_LANDSCAPE || effectiveBiome === EnvironmentId.SNOWY_LANDSCAPE) {
        drawRestingBoulder(
          ctx,
          fireSeatX,
          groundY,
          scaleNorm,
          activeSolar.palette.nearProp,
          propLight
        );
      } else {
        drawRestingLog(ctx, fireSeatX, groundY, scaleNorm, propLight);
      }
      const fireX = propScreenBaseX + dirMul * 68 * scaleNorm;
      drawStoneCampfire(
        ctx,
        fireX,
        groundY + 2,
        scaleNorm * 0.78,
        globalTimeSec
      );
    } else if (anchor.kind === 'cave_home') {
      const matchesActiveCave =
        !behavior.activeCaveNodeId ||
        !anchor.gatherNodeId ||
        anchor.gatherNodeId === behavior.activeCaveNodeId;
      const matchesUnloadCave =
        !behavior.unloadedCaveNodeId ||
        !anchor.gatherNodeId ||
        anchor.gatherNodeId === behavior.unloadedCaveNodeId;
      drawCaveHomeWithChildren(ctx, {
        x: propScreenBaseX,
        groundY,
        scaleNorm,
        dirMul,
        rockColor: activeSolar.palette.nearProp,
        timeSec: globalTimeSec,
        unloadedItems: matchesUnloadCave ? behavior.caveUnloadedItems : [],
        celebrateBlend: matchesActiveCave ? behavior.caveCelebrateBlend : 0,
        phase: matchesActiveCave ? behavior.caveChildPhase : 'waiting',
        spearPickedUp: matchesActiveCave ? behavior.caveSpearPickedUp : false,
        motherScreenX: charX,
        propLight,
      });
    } else if (anchor.kind === 'fruit_tree') {
      const nodeId = anchor.gatherNodeId ?? '';
      const pickedCount = (nodeId && behavior.pickedNodeItems[nodeId]) || 0;
      drawFruitTreeNode(
        ctx,
        propScreenBaseX,
        groundY,
        scaleNorm,
        dirMul,
        (anchor.foodKind ?? 'marula_fruit') as FoodKind,
        anchor.itemCount ?? 3,
        pickedCount,
        globalTimeSec,
        propLight,
        anchor.seed
      );
    } else if (anchor.kind === 'berry_bush') {
      const nodeId = anchor.gatherNodeId ?? '';
      const pickedCount = (nodeId && behavior.pickedNodeItems[nodeId]) || 0;
      drawBerryBushNode(
        ctx,
        propScreenBaseX,
        groundY,
        scaleNorm,
        dirMul,
        (anchor.foodKind ?? 'bush_berry') as FoodKind,
        anchor.itemCount ?? 4,
        pickedCount,
        globalTimeSec,
        anchor.seed
      );
    } else if (anchor.kind === 'nut_tree') {
      const nodeId = anchor.gatherNodeId ?? '';
      const pickedCount = (nodeId && behavior.pickedNodeItems[nodeId]) || 0;
      drawNutTreeAndFallenNutsNode(
        ctx,
        propScreenBaseX,
        groundY,
        scaleNorm,
        dirMul,
        (anchor.foodKind ?? 'fallen_nut') as FoodKind,
        anchor.itemCount ?? 3,
        pickedCount,
        globalTimeSec,
        anchor.seed
      );
    } else if (anchor.kind === 'soil_patch') {
      const nodeId = anchor.gatherNodeId ?? '';
      const pickedCount = (nodeId && behavior.pickedNodeItems[nodeId]) || 0;
      const digProgress = (nodeId && behavior.nodeDigProgress[nodeId]) || 0;
      const isHoldingHere =
        behavior.diggingStickHeld &&
        Math.abs(behavior.distanceUnits - anchor.worldDistUnits) <= 0.6;
      const showStickOnGround =
        !isHoldingHere &&
        (digProgress < 0.02 ||
          digProgress >= 0.99 ||
          (behavior.diggingStickGroundWorldDist !== null &&
            Math.abs(behavior.diggingStickGroundWorldDist - anchor.worldDistUnits) < 0.05));
      drawSoilPatchDigNode(
        ctx,
        propScreenBaseX,
        groundY,
        scaleNorm,
        dirMul,
        (anchor.foodKind ?? 'buried_nut') as FoodKind,
        anchor.itemCount ?? 3,
        pickedCount,
        digProgress,
        behavior.diggingStrikePhase,
        showStickOnGround,
        globalTimeSec,
        anchor.seed
      );
    } else if (anchor.kind === 'campsite_hearth') {
      const resolvedPreset = resolveAnchorCommunityPreset(anchor);
      const resolvedBirthPhase = anchor.birthCarePhase ?? behavior.birthCarePhase;
      const showCommunity =
        activeScene.actionMode === ActionMode.COMMUNITY_CAMPSITE ||
        behavior.behaviorState === CharacterBehaviorState.SOCIAL_CAMP ||
        resolvedPreset !== 'none';
      drawPrehistoricWoodlandCamp(ctx, propScreenBaseX, groundY, scaleNorm, globalTimeSec, {
        showCommunity,
        gourdFullness: behavior.waterContainerFill,
        timeOfDay: activeScene.timeOfDay,
        communityPreset: resolvedPreset,
        showNearbyStream: behavior.showNearbyStream,
        birthCarePhase: resolvedBirthPhase,
      });
    } else if (anchor.kind === 'privacy_thicket') {
      drawPrivacyThicketAndCutaway(
        ctx,
        propScreenBaseX,
        groundY,
        scaleNorm * 1.15,
        globalTimeSec,
        'back',
        behavior.privacyOccBlend
      );
    } else if (anchor.kind === 'leaf_patch') {
      drawLeafAndGrassPatch(
        ctx,
        propScreenBaseX + dirMul * 28 * scaleNorm,
        groundY + 2,
        scaleNorm,
        globalTimeSec,
        {
          showMoss: true,
          showIrritantPlant: behavior.showIrritantPlant,
        }
      );
    } else if (anchor.kind === 'water_stream' || anchor.kind === 'wash_rock') {
      const streamScreenX = propScreenBaseX + dirMul * 36 * scaleNorm;
      const atThisStream = Math.abs(streamScreenX - charX) < 95 * scaleNorm;
      drawNaturalStreamAndBank(
        ctx,
        streamScreenX,
        groundY + 2,
        scaleNorm,
        globalTimeSec,
        {
          dipPulse: atThisStream ? behavior.waterDipPulse : 0,
          splashIntensity: atThisStream ? behavior.splashIntensity : 0,
          showWashRock: anchor.spotQuality !== 'muddy_shallows',
          spotQuality: anchor.spotQuality,
          dirMul,
        }
      );
      renderedStreams.push({
        screenX: streamScreenX,
        spotQuality: anchor.spotQuality,
      });
    } else if (anchor.kind === 'grooming_log') {
      const logAnchorX = propScreenBaseX - dirMul * 2 * scaleNorm;
      drawGroundCastShadow(
        ctx,
        logAnchorX,
        groundY + 4,
        36 * scaleNorm,
        5.5 * scaleNorm,
        activeSolar
      );
      drawRestingLog(ctx, logAnchorX, groundY, scaleNorm, propLight);
    } else if (anchor.kind === 'primitive_shelter') {
      drawPrimitiveShelterWorld(
        ctx,
        propScreenBaseX - dirMul * 40 * scaleNorm,
        groundY + 2,
        scaleNorm * 1.05,
        globalTimeSec,
        activeScene.timeOfDay,
        behavior.coldWindLevel ?? 0.55,
        resolveAnchorCommunityPreset(anchor)
      );
    } else if (anchor.kind === 'drying_rack') {
      drawDryingRackWorld(
        ctx,
        propScreenBaseX + dirMul * 54 * scaleNorm,
        groundY + 2,
        scaleNorm * 1.04,
        globalTimeSec,
        Math.max(0.45, behavior.clothesWetLevel ?? 0.6),
        behavior.coldWindLevel ?? 0.75
      );
    } else if (anchor.kind === 'dzudzuana_cave') {
      drawDzudzuanaCaveWorld(
        ctx,
        propScreenBaseX + dirMul * 46 * scaleNorm,
        groundY + 2,
        scaleNorm * 1.05
      );
    } else if (anchor.kind === 'hadza_camp') {
      drawHadzaCampWorld(
        ctx,
        propScreenBaseX + dirMul * 78 * scaleNorm,
        groundY + 2,
        scaleNorm * 1.02,
        globalTimeSec
      );
    } else if (anchor.kind === 'dogon_village') {
      drawDogonVillageWorld(
        ctx,
        propScreenBaseX + dirMul * 82 * scaleNorm,
        groundY + 2,
        scaleNorm * 1.02,
        globalTimeSec
      );
    } else if (anchor.kind === 'excavation_site') {
      drawExcavationSiteWorld(
        ctx,
        propScreenBaseX + dirMul * 58 * scaleNorm,
        groundY + 2,
        scaleNorm * 1.04,
        globalTimeSec
      );
    } else if (anchor.kind === 'egypt_temple') {
      drawEgyptTempleWorld(
        ctx,
        propScreenBaseX + dirMul * 46 * scaleNorm,
        groundY + 2,
        scaleNorm * 1.05
      );
    } else if (anchor.kind === 'tsimane_coop') {
      drawTsimaneCooperationWorld(
        ctx,
        propScreenBaseX + dirMul * 76 * scaleNorm,
        groundY + 2,
        scaleNorm * 1.04,
        globalTimeSec
      );
    } else if (anchor.kind === 'baikal_burial') {
      drawLakeBaikalBurialWorld(
        ctx,
        propScreenBaseX + dirMul * 68 * scaleNorm,
        groundY + 2,
        scaleNorm * 1.04,
        globalTimeSec
      );
    } else if (anchor.kind === 'arma_veirana_cave') {
      drawArmaVeiranaNeveWorld(
        ctx,
        propScreenBaseX + dirMul * 62 * scaleNorm,
        groundY + 2,
        scaleNorm * 1.05,
        globalTimeSec
      );
    } else if (anchor.kind === 'upward_sun_pit') {
      drawUpwardSunRiverWorld(
        ctx,
        propScreenBaseX + dirMul * 66 * scaleNorm,
        groundY + 2,
        scaleNorm * 1.04,
        globalTimeSec
      );
    } else if (anchor.kind === 'stone_tools_teeth') {
      drawStoneToolsAndTeethWorld(
        ctx,
        propScreenBaseX + dirMul * 54 * scaleNorm,
        groundY + 2,
        scaleNorm * 1.05,
        globalTimeSec
      );
    } else if (
      anchor.kind === 'nazareth_village' ||
      anchor.kind === 'capernaum_village' ||
      anchor.kind === 'bethany_house'
    ) {
      drawBiblicalVillageWorld(
        ctx,
        propScreenBaseX + dirMul * 68 * scaleNorm,
        groundY + 2,
        scaleNorm * 1.05,
        anchor.kind === 'bethany_house'
          ? 'bethany'
          : anchor.kind === 'capernaum_village'
            ? 'capernaum'
            : 'nazareth',
        globalTimeSec,
        activeScene.supportingCharacters ?? activeScene.video3Meta?.supportingCharacters ?? [],
        activeScene.supportingCharacterConfigs ?? activeScene.video3Meta?.supportingCharacterConfigs,
        anchor.seed
      );
    } else if (anchor.kind === 'jerusalem_temple') {
      drawSecondTempleJerusalemWorld(
        ctx,
        propScreenBaseX + dirMul * 72 * scaleNorm,
        groundY + 2,
        scaleNorm * 1.06,
        globalTimeSec,
        activeScene.supportingCharacters ?? activeScene.video3Meta?.supportingCharacters ?? [],
        activeScene.supportingCharacterConfigs ?? activeScene.video3Meta?.supportingCharacterConfigs
      );
    } else if (anchor.kind === 'jordan_river') {
      drawJordanRiverWorld(
        ctx,
        propScreenBaseX + dirMul * 64 * scaleNorm,
        groundY + 2,
        scaleNorm * 1.05,
        globalTimeSec,
        activeScene.supportingCharacters ?? activeScene.video3Meta?.supportingCharacters ?? [],
        activeScene.supportingCharacterConfigs ?? activeScene.video3Meta?.supportingCharacterConfigs
      );
    } else if (anchor.kind === 'galilee_boats') {
      drawGalileeShoresWorld(
        ctx,
        propScreenBaseX + dirMul * 64 * scaleNorm,
        groundY + 2,
        scaleNorm * 1.05,
        globalTimeSec,
        activeScene.supportingCharacters ?? activeScene.video3Meta?.supportingCharacters ?? [],
        activeScene.supportingCharacterConfigs ?? activeScene.video3Meta?.supportingCharacterConfigs
      );
    } else if (anchor.kind === 'synagogue_hall' || anchor.kind === 'upper_room') {
      drawUpperRoomAndSynagogueWorld(
        ctx,
        propScreenBaseX + dirMul * 60 * scaleNorm,
        groundY + 2,
        scaleNorm * 1.05,
        anchor.kind === 'synagogue_hall' ? 'synagogue' : 'upper_room',
        globalTimeSec,
        activeScene.supportingCharacters ?? activeScene.video3Meta?.supportingCharacters ?? [],
        activeScene.supportingCharacterConfigs ?? activeScene.video3Meta?.supportingCharacterConfigs
      );
    } else if (anchor.kind === 'empty_tomb') {
      drawEmptyTombWorld(
        ctx,
        propScreenBaseX + dirMul * 66 * scaleNorm,
        groundY + 2,
        scaleNorm * 1.06,
        globalTimeSec,
        activeScene.supportingCharacters ?? activeScene.video3Meta?.supportingCharacters ?? [],
        activeScene.supportingCharacterConfigs ?? activeScene.video3Meta?.supportingCharacterConfigs
      );
    } else if (anchor.kind === 'gethsemane_grove' || anchor.kind === 'golgotha_hill') {
      drawGethsemaneOrGolgothaWorld(
        ctx,
        propScreenBaseX + dirMul * 68 * scaleNorm,
        groundY + 2,
        scaleNorm * 1.06,
        anchor.kind === 'golgotha_hill' ? 'golgotha' : 'gethsemane',
        globalTimeSec,
        activeScene.supportingCharacters ?? activeScene.video3Meta?.supportingCharacters ?? [],
        activeScene.supportingCharacterConfigs ?? activeScene.video3Meta?.supportingCharacterConfigs
      );
    }
  }

  for (const vessel of behavior.groundedWaterVessels ?? []) {
    if (
      isEpisodeScopedFrame &&
      typeof vessel.sceneIndex === 'number' &&
      vessel.sceneIndex > activeSceneIdx &&
      activeV4Zone &&
      vessel.zone &&
      vessel.zone !== activeV4Zone
    ) {
      continue;
    }
    const vx = charX + (vessel.worldDistUnits * pxPerUnit * dirMul - worldScrollPx);
    if (vx < -padX - cullMargin || vx > width + padX + cullMargin) {
      continue;
    }
    drawGroundCastShadow(
      ctx,
      vx,
      groundY + 4,
      15 * scaleNorm,
      3.2 * scaleNorm,
      activeSolar
    );
    const vy = groundY + 4 - 19.5 * scaleNorm;
    const vScale = scaleNorm * 1.15;
    if (vessel.kind === 'skin_pouch') {
      drawSkinWaterContainerProp(ctx, vx, vy, vScale, 0, 0, {
        fillLevel: vessel.fillLevel,
        timeSec: globalTimeSec,
      });
    } else {
      drawWaterContainerProp(ctx, vx, vy, vScale, vessel.fillLevel, 0, 0, {
        timeSec: globalTimeSec,
      });
    }
  }

  for (const basket of behavior.groundedBaskets ?? []) {
    if (
      isEpisodeScopedFrame &&
      typeof basket.sceneIndex === 'number' &&
      basket.sceneIndex > activeSceneIdx &&
      activeV4Zone &&
      basket.zone &&
      basket.zone !== activeV4Zone
    ) {
      continue;
    }
    const bx = charX + (basket.worldDistUnits * pxPerUnit * dirMul - worldScrollPx);
    if (bx < -padX - cullMargin || bx > width + padX + cullMargin) {
      continue;
    }
    drawWovenBasketDetailed(
      ctx,
      bx,
      groundY + 4 - 26 * scaleNorm,
      scaleNorm * 1.34,
      0,
      basket.items,
      true
    );
  }

  return renderedStreams;
}

export interface TimelineFrameLookup {
  activeScene: SceneConfig;
  prevScene: SceneConfig | null;
  nextScene: SceneConfig | null;
  prevAction: ActionMode | null;
  blendAlpha: number;
  sceneLocalTime: number;
  priorDistanceUnits: number;
  activeSceneTotalDistanceUnits: number;
  totalDurationSec: number;
}

export function resolveTimelineAtTime(
  scenes: SceneConfig[],
  globalTimeSec: number
): TimelineFrameLookup {
  if (scenes.length === 0) {
    throw new Error('At least one scene is required');
  }
  const resolved = resolveTimelineBehavior(scenes, globalTimeSec);
  return {
    activeScene: resolved.activeScene,
    prevScene: resolved.prevScene,
    nextScene: resolved.nextScene,
    prevAction: resolved.prevScene ? resolved.prevScene.actionMode : null,
    blendAlpha: resolved.blendAlpha,
    sceneLocalTime: resolved.sceneLocalTime,
    priorDistanceUnits: resolved.behavior.distanceUnits,
    activeSceneTotalDistanceUnits: 0,
    totalDurationSec: resolved.totalDurationSec,
  };
}

function getCameraFramingValues(
  framing: CameraFraming,
  sceneFrac: number,
  timeSec = 0,
  sceneSeed = 0
): { zoom: number; panYBias: number; leadBias: number; tiltRad: number } {
  const ease = smoothstep(0, 1, sceneFrac);
  const sOff = (sceneSeed % 17) * 0.37;
  const contZoom =
    Math.sin(timeSec * 0.44 + sOff) * 0.085 +
    Math.cos(timeSec * 0.23 + sOff * 1.3) * 0.055;
  const contPanX =
    Math.sin(timeSec * 0.34 + sOff * 0.8) * 0.048 +
    Math.cos(timeSec * 0.19 + sOff * 1.7) * 0.026;
  const contPanY =
    Math.cos(timeSec * 0.31 + sOff * 1.1) * 0.024 +
    Math.sin(timeSec * 0.52 + sOff * 0.5) * 0.012;
  const contTilt =
    Math.sin(timeSec * 0.38 + sOff) * 0.0065 +
    Math.cos(timeSec * 0.21 + sOff * 1.4) * 0.0035;

  const multiWave = Math.sin(sceneFrac * Math.PI * 3.5) * 0.075;
  const panWave = Math.sin(sceneFrac * Math.PI * 2.8 - 0.4) * 0.042;
  switch (framing) {
    case 'wide_establishing':
      return {
        zoom:
          lerp(0.68, 1.12, smoothstep(0.03, 0.94, sceneFrac)) +
          Math.sin(sceneFrac * Math.PI * 2.4) * 0.08 +
          contZoom * 0.75,
        panYBias:
          lerp(-0.105, -0.004, ease) +
          Math.sin(sceneFrac * Math.PI * 2.2) * 0.026 +
          contPanY * 0.75,
        leadBias:
          lerp(-0.075, 0.085, ease) + panWave + contPanX * 0.85,
        tiltRad:
          Math.sin(sceneFrac * Math.PI * 2) * 0.009 + contTilt * 0.7,
      };
    case 'aerial_establishing':
      return {
        zoom:
          lerp(0.66, 1.18, smoothstep(0, 0.94, sceneFrac)) +
          Math.sin(sceneFrac * Math.PI * 2.6) * 0.07 +
          contZoom * 0.7,
        panYBias:
          lerp(-0.145, 0.018, smoothstep(0, 0.94, sceneFrac)) + contPanY * 0.7,
        leadBias:
          0.088 * Math.sin(sceneFrac * Math.PI * 1.85) + contPanX * 0.85,
        tiltRad:
          Math.sin(sceneFrac * Math.PI * 1.8) * 0.012 + contTilt * 0.8,
      };
    case 'wide_scale':
      return {
        zoom:
          0.74 +
          Math.sin(sceneFrac * Math.PI) * 0.28 +
          Math.sin(sceneFrac * Math.PI * 3.2) * 0.085 +
          contZoom * 0.8,
        panYBias:
          -0.058 +
          Math.sin(sceneFrac * Math.PI * 2.1) * 0.048 +
          contPanY * 0.8,
        leadBias:
          0.092 * Math.sin(sceneFrac * Math.PI * 2.2 - 0.3) + contPanX * 0.9,
        tiltRad:
          Math.cos(sceneFrac * Math.PI * 2) * 0.01 + contTilt * 0.75,
      };
    case 'pull_back_reveal':
      return {
        zoom:
          lerp(1.56, 0.7, smoothstep(0.05, 0.95, sceneFrac)) +
          Math.sin(sceneFrac * Math.PI * 2.6) * 0.075 +
          contZoom * 0.65,
        panYBias:
          lerp(0.036, -0.088, smoothstep(0.05, 0.95, sceneFrac)) + contPanY * 0.65,
        leadBias:
          lerp(-0.052, 0.082, ease) + panWave + contPanX * 0.7,
        tiltRad:
          Math.sin(sceneFrac * Math.PI * 2.2) * 0.009 + contTilt * 0.6,
      };
    case 'slow_zoom':
      return {
        zoom:
          lerp(0.84, 1.54, smoothstep(0.03, 0.96, sceneFrac)) +
          Math.sin(sceneFrac * Math.PI * 3.2) * 0.065 +
          contZoom * 0.7,
        panYBias:
          lerp(-0.048, 0.032, ease) +
          Math.sin(sceneFrac * Math.PI * 2.2) * 0.02 +
          contPanY * 0.7,
        leadBias:
          lerp(-0.055, 0.062, ease) + contPanX * 0.75,
        tiltRad:
          Math.sin(sceneFrac * Math.PI * 1.7) * 0.008 + contTilt * 0.65,
      };
    case 'closer_character':
      return {
        zoom:
          1.22 +
          Math.sin(sceneFrac * Math.PI) * 0.3 +
          Math.sin(sceneFrac * Math.PI * 3.2) * 0.1 +
          contZoom * 0.85,
        panYBias:
          0.012 +
          Math.sin(sceneFrac * Math.PI * 2.4) * 0.026 +
          contPanY * 0.85,
        leadBias:
          0.056 * Math.sin(sceneFrac * Math.PI * 2.4) + contPanX * 0.85,
        tiltRad:
          Math.sin(sceneFrac * Math.PI * 2.1) * 0.008 + contTilt * 0.75,
      };
    case 'extreme_closeup':
      return {
        zoom:
          1.44 +
          Math.sin(sceneFrac * Math.PI) * 0.36 +
          Math.sin(sceneFrac * Math.PI * 3.6) * 0.11 +
          contZoom * 0.8,
        panYBias:
          0.022 +
          Math.sin(sceneFrac * Math.PI * 2.3) * 0.022 +
          contPanY * 0.75,
        leadBias:
          0.044 * Math.cos(sceneFrac * Math.PI * 2.4) + contPanX * 0.75,
        tiltRad:
          Math.sin(sceneFrac * Math.PI * 2.4) * 0.0065 + contTilt * 0.65,
      };
    case 'object_focus':
      return {
        zoom:
          1.08 +
          Math.sin(sceneFrac * Math.PI) * 0.56 +
          Math.sin(sceneFrac * Math.PI * 3.2) * 0.1 +
          contZoom * 0.75,
        panYBias:
          0.016 +
          Math.sin(sceneFrac * Math.PI * 2.2) * 0.038 +
          contPanY * 0.75,
        leadBias:
          0.062 * Math.sin(sceneFrac * Math.PI * 2.0) + contPanX * 0.8,
        tiltRad:
          Math.cos(sceneFrac * Math.PI * 2) * 0.008 + contTilt * 0.7,
      };
    case 'front_tracking':
      return {
        zoom:
          0.98 +
          Math.sin(sceneFrac * Math.PI * 2.2) * 0.28 +
          Math.cos(sceneFrac * Math.PI * 3.4) * 0.08 +
          contZoom * 0.85,
        panYBias:
          -0.01 +
          Math.cos(sceneFrac * Math.PI * 2.4) * 0.028 +
          contPanY * 0.85,
        leadBias:
          0.078 * Math.sin(sceneFrac * Math.PI * 2.1) + contPanX * 0.9,
        tiltRad:
          Math.sin(sceneFrac * Math.PI * 2.2) * 0.009 + contTilt * 0.8,
      };
    case 'over_shoulder':
      return {
        zoom:
          1.08 +
          Math.sin(sceneFrac * Math.PI) * 0.34 +
          Math.sin(sceneFrac * Math.PI * 3.2) * 0.09 +
          contZoom * 0.8,
        panYBias:
          0.01 +
          Math.sin(sceneFrac * Math.PI * 2.3) * 0.026 +
          contPanY * 0.8,
        leadBias:
          lerp(-0.088, 0.078, smoothstep(0.04, 0.96, sceneFrac)) + panWave + contPanX * 0.8,
        tiltRad:
          Math.cos(sceneFrac * Math.PI * 1.9) * 0.009 + contTilt * 0.75,
      };
    case 'camera_orbit':
      return {
        zoom:
          0.98 +
          Math.cos(sceneFrac * Math.PI * 2.6) * 0.24 +
          Math.sin(sceneFrac * Math.PI * 1.6) * 0.14 +
          contZoom * 0.85,
        panYBias:
          Math.sin(sceneFrac * Math.PI * 2.6) * 0.044 + contPanY * 0.9,
        leadBias:
          Math.sin(sceneFrac * Math.PI * 2.6) * 0.105 + contPanX * 0.95,
        tiltRad:
          Math.sin(sceneFrac * Math.PI * 2.6) * 0.012 + contTilt * 0.9,
      };
    case 'side_view':
      return {
        zoom:
          0.92 +
          Math.sin(sceneFrac * Math.PI * 1.8) * 0.26 +
          multiWave +
          contZoom * 0.85,
        panYBias:
          -0.016 +
          Math.sin(sceneFrac * Math.PI * 2.3) * 0.032 +
          contPanY * 0.85,
        leadBias:
          0.084 * Math.sin(sceneFrac * Math.PI * 2.1 - 0.2) + contPanX * 0.9,
        tiltRad:
          Math.sin(sceneFrac * Math.PI * 2.1) * 0.009 + contTilt * 0.8,
      };
    case 'basket_closeup_to_wide':
      return {
        zoom:
          lerp(1.66, 0.72, smoothstep(0.06, 0.94, sceneFrac)) + contZoom * 0.65,
        panYBias:
          lerp(0.038, -0.052, smoothstep(0.06, 0.94, sceneFrac)) + contPanY * 0.65,
        leadBias:
          lerp(-0.025, 0.065, ease) + contPanX * 0.7,
        tiltRad:
          Math.sin(sceneFrac * Math.PI * 2) * 0.008 + contTilt * 0.65,
      };
    case 'gentle_tracking':
    default:
      return {
        zoom:
          0.92 +
          Math.sin(sceneFrac * Math.PI * 2.2) * 0.24 +
          Math.cos(sceneFrac * Math.PI * 3.4) * 0.08 +
          contZoom * 0.9,
        panYBias:
          -0.02 +
          Math.sin(sceneFrac * Math.PI * 2.2) * 0.034 +
          contPanY * 0.9,
        leadBias:
          0.086 * Math.sin(sceneFrac * Math.PI * 2.1 - 0.35) + contPanX * 0.95,
        tiltRad:
          Math.sin(sceneFrac * Math.PI * 2.2) * 0.0095 + contTilt * 0.85,
      };
  }
}

export type GroundSurfaceKind = 'dirt' | 'grass' | 'sand' | 'rocks' | 'snow';

export interface VisibleWildlifeAudioCue {
  id: string;
  species: WildlifeSpecies;
  audioGroup?: WildlifeAudioGroup;
  behavior: WildlifeBehavior;
  pan: number;
  proximity: number;
  vocalKind?: MegafaunaVocalKind;
  vocalEventId?: number;
}

export interface AudioVisualContext {
  activeScene: SceneConfig;
  nextScene: SceneConfig | null;
  blendAlpha: number;
  sceneLocalTime: number;
  primaryBiome: EnvironmentId;
  secondaryBiome: EnvironmentId;
  biomeBlend: number;
  behavior: BehaviorFrameState;
  surfaceKind: GroundSurfaceKind;
  isSteppingInPuddle: boolean;
  isSteppingOverLog: boolean;
  birdsVisibleCount: number;
  campfireProximity: number;
  riverProximity: number;
  caveResonance: number;
  discoveryMoment: number;
  twilightDepth: number;
  sunsetWarmth: number;
  footstepActive: boolean;
  windStrength: number;
  visibleWildlife: VisibleWildlifeAudioCue[];
}

function defaultSurfaceForBiome(
  biome: EnvironmentId,
  custom?: CustomEnvironmentProfile
): GroundSurfaceKind {
  const effective = getEffectiveBiome(biome, custom);
  switch (effective) {
    case EnvironmentId.SNOWY_LANDSCAPE:
      return 'snow';
    case EnvironmentId.AFRICAN_SAVANNA:
    case EnvironmentId.DESERT:
      return 'sand';
    case EnvironmentId.ANCIENT_FOREST:
    case EnvironmentId.GRASSLANDS:
      return 'grass';
    case EnvironmentId.ROCKY_WILDERNESS:
    case EnvironmentId.MOUNTAIN_LANDSCAPE:
      return 'rocks';
    case EnvironmentId.RIVER_VALLEY:
    case EnvironmentId.CAVE_SURROUNDINGS:
    default:
      return 'dirt';
  }
}

export function evaluateAudioVisualContext(
  scenes: SceneConfig[],
  globalTimeSec: number
): AudioVisualContext {
  const {
    behavior,
    activeScene,
    nextScene,
    blendAlpha,
    sceneLocalTime,
    totalDurationSec,
    propAnchors,
  } = resolveTimelineBehavior(scenes, globalTimeSec);

  const effectiveBiome = getEffectiveBiome(
    activeScene.environment,
    activeScene.customProfile
  );
  const custom = activeScene.customProfile;

  const refW = 1280;
  const charX =
    activeScene.direction === WalkDirection.LEFT ? refW * 0.56 : refW * 0.44;
  const dirMul = activeScene.direction === WalkDirection.LEFT ? -1 : 1;
  const pxPerUnit = WORLD_PX_PER_UNIT_720 * activeScene.characterScale;
  const worldScrollPx = behavior.distanceUnits * pxPerUnit * dirMul;

  const solar = computeSolarAtmosphere(
    activeScene,
    globalTimeSec,
    totalDurationSec
  );

  let surfaceKind =
    behavior.caveInteriorBlend > 0.4
      ? 'rocks'
      : defaultSurfaceForBiome(activeScene.environment, custom);
  let isSteppingInPuddle = false;
  let isSteppingOverLog = false;

  const allowLogs =
    effectiveBiome === EnvironmentId.ANCIENT_FOREST ||
    effectiveBiome === EnvironmentId.RIVER_VALLEY ||
    effectiveBiome === EnvironmentId.MOUNTAIN_LANDSCAPE;
  const allowPuddles =
    activeScene.weather === WeatherType.RAIN ||
    effectiveBiome === EnvironmentId.RIVER_VALLEY;

  const slotW = 540;
  const charWorldX = charX + worldScrollPx;
  const centerSlot = Math.floor(charWorldX / slotW);
  for (let s = centerSlot - 1; s <= centerSlot + 1; s++) {
    const obs = getTrailObstacleInSlot(
      s,
      activeScene.worldSeed,
      allowLogs,
      allowPuddles
    );
    if (obs.kind === 'none') continue;
    const obsWorldX = s * slotW + obs.offsetX;
    const dist = Math.abs(charWorldX - obsWorldX);
    if (obs.kind === 'puddle' && dist < 44) {
      isSteppingInPuddle = true;
    } else if (obs.kind === 'boulder' && dist < 36) {
      surfaceKind = 'rocks';
    } else if (obs.kind === 'log' && dist < 34) {
      isSteppingOverLog = true;
    }
  }

  // Visible birds count from world-space bird simulation
  let birdsVisibleCount = 0;
  const simulatedBirds = resolveBirdFlocksFrame(scenes, globalTimeSec);
  for (const flock of simulatedBirds) {
    const flockX = flock.worldX720 - worldScrollPx * flock.parallax;
    if (flockX > -60 && flockX < refW + 60) {
      birdsVisibleCount += flock.count;
    }
  }

  let campfireProximity = 0;
  const visibleWildlife: VisibleWildlifeAudioCue[] = [];
  const isHomeOrCaveZone =
    activeScene.video3Meta?.zone === 'campsite' ||
    activeScene.video3Meta?.zone === 'secluded_thicket' ||
    activeScene.video3Meta?.zone === 'clearing' ||
    activeScene.video3Meta?.zone === 'woodland_trail' ||
    activeScene.actionMode === ActionMode.SLEEP_WAKE_SHELTER ||
    activeScene.actionMode === ActionMode.CAVE_DEPARTURE ||
    activeScene.actionMode === ActionMode.CAVE_HOMECOMING ||
    activeScene.actionMode === ActionMode.FINAL_CAVE_RETURN ||
    activeScene.actionMode === ActionMode.COMMUNITY_CAMPSITE ||
    activeScene.actionMode === ActionMode.PREPARE_FOOD_FIRE ||
    activeScene.actionMode === ActionMode.CHILDBIRTH_SUPPORT ||
    activeScene.actionMode === ActionMode.CARE_NEWBORN ||
    activeScene.actionMode === ActionMode.GROOM_HAIR ||
    activeScene.actionMode === ActionMode.CARE_TEETH ||
    effectiveBiome === EnvironmentId.CAVE_SURROUNDINGS ||
    Boolean(custom?.hasCave);
  const hasRiver =
    !isHomeOrCaveZone &&
    (effectiveBiome === EnvironmentId.RIVER_VALLEY ||
      Boolean(custom?.hasRiver) ||
      (activeScene.regionProfile?.waterFeature !== undefined &&
        activeScene.regionProfile.waterFeature !== 'none'));
  const hasCave =
    effectiveBiome === EnvironmentId.CAVE_SURROUNDINGS || Boolean(custom?.hasCave);
  const hasCampfire =
    Boolean(custom?.hasCampfire) ||
    (hasCave &&
      (activeScene.timeOfDay === TimeOfDay.FIRELIGHT ||
        activeScene.timeOfDay === TimeOfDay.DUSK));

  const midTileW = 480;
  const midScroll = worldScrollPx * 0.62;
  const firstMid = Math.floor(midScroll / midTileW) - 1;
  const numMid = Math.ceil(refW / midTileW) + 3;

  for (let s = 0; s < numMid; s++) {
    const slotIdx = firstMid + s;
    const x = slotIdx * midTileW - midScroll;
    const h1 = hash(slotIdx * 13.7 + activeScene.worldSeed * 0.31);
    const h2 = hash(slotIdx * 29.3 + activeScene.worldSeed * 0.77);
    const h4 = hash(slotIdx * 61.9 + activeScene.worldSeed * 1.43);

    if (hasCampfire && h2 > 0.34 && h4 > 0.35) {
      const fireX = x + 48 + h1 * 155 + 40;
      if (fireX > -120 && fireX < refW + 120) {
        const distNorm = Math.abs(fireX - charX) / (refW * 0.55);
        campfireProximity = Math.max(
          campfireProximity,
          Math.max(0.15, 0.72 * (1 - distNorm * 0.65))
        );
      }
    }
  }

  // Visible wildlife cues strictly from world-space wildlife simulation
  const simulatedWildlife = resolveWildlifeFrame(scenes, globalTimeSec);
  for (const animal of simulatedWildlife) {
    const parallax =
      animal.layer === 'far' ? 0.26 : animal.layer === 'trail' ? 1.0 : 0.62;
    const animalX = animal.worldX720 - worldScrollPx * parallax;
    if (animalX > 20 && animalX < refW - 20) {
      const pan = clamp(((animalX / refW) - 0.5) * 1.5, -0.85, 0.85);
      const proximity =
        animal.layer === 'far' ? 0.34 : animal.layer === 'trail' ? 0.85 : 0.68;
      visibleWildlife.push({
        id: animal.id,
        species: animal.species,
        audioGroup: animal.audioGroup,
        behavior: animal.behavior,
        pan,
        proximity,
        vocalKind: animal.vocalKind,
        vocalEventId: animal.vocalEventId,
      });
    }
  }

  // Check proximity to any world-anchored campfire, cave hearth, or woodland stream prop
  let nearCaveHome = false;
  let anchorRiverProx = 0;
  for (const anchor of propAnchors) {
    if (anchor.kind === 'water_stream' || anchor.kind === 'wash_rock') {
      if (isHomeOrCaveZone) {
        continue;
      }
      const propScreenX =
        charX + (anchor.worldDistUnits * pxPerUnit * dirMul - worldScrollPx);
      if (propScreenX > -160 && propScreenX < refW + 160) {
        const distNorm = Math.abs(propScreenX - charX) / (refW * 0.6);
        anchorRiverProx = Math.max(anchorRiverProx, Math.max(0.28, 0.96 * (1 - distNorm * 0.5)));
      }
      continue;
    }
    if (anchor.kind !== 'campfire' && anchor.kind !== 'cave_home' && anchor.kind !== 'campsite_hearth') continue;
    const fireOffset = anchor.kind === 'cave_home' ? 56 : anchor.kind === 'campsite_hearth' ? 128 : 68;
    const propScreenX =
      charX + (anchor.worldDistUnits * pxPerUnit * dirMul - worldScrollPx) + dirMul * fireOffset;
    if (propScreenX > -140 && propScreenX < refW + 140) {
      const distNorm = Math.abs(propScreenX - charX) / (refW * 0.55);
      campfireProximity = Math.max(
        campfireProximity,
        Math.max(0.22, 0.78 * (1 - distNorm * 0.65))
      );
      if (anchor.kind === 'cave_home') {
        nearCaveHome = true;
      }
    }
  }
  if (
    activeScene.actionMode === ActionMode.OBSERVE_WILDLIFE ||
    behavior.observeWildlifeBlend > 0.35 ||
    behavior.behaviorState === CharacterBehaviorState.OBSERVING
  ) {
    const herdPan = dirMul * 0.45;
    const reg = activeScene.regionProfile?.region ?? 'middle_east';
    const era = activeScene.regionProfile?.era ?? 'ancient_historic';
    const primarySpecies: WildlifeSpecies =
      reg === 'south_america_andes'
        ? 'vicuna'
        : effectiveBiome === EnvironmentId.SNOWY_LANDSCAPE && era === 'pleistocene_ice_age'
          ? 'mammoth'
          : (effectiveBiome === EnvironmentId.AFRICAN_SAVANNA || effectiveBiome === EnvironmentId.GRASSLANDS) &&
              (reg === 'east_africa' || reg === 'southern_africa')
            ? 'antelope'
            : reg === 'middle_east'
              ? effectiveBiome === EnvironmentId.GRASSLANDS || effectiveBiome === EnvironmentId.AFRICAN_SAVANNA
                ? 'sheep'
                : effectiveBiome === EnvironmentId.RIVER_VALLEY
                  ? 'stork'
                  : effectiveBiome === EnvironmentId.DESERT ||
                      effectiveBiome === EnvironmentId.ROCKY_WILDERNESS ||
                      effectiveBiome === EnvironmentId.MOUNTAIN_LANDSCAPE ||
                      effectiveBiome === EnvironmentId.SNOWY_LANDSCAPE
                    ? 'ibex'
                    : 'deer'
              : 'deer';
    visibleWildlife.push({
      id: 'observe_herd_primary',
      species: primarySpecies,
      audioGroup: getSpeciesSpec(primarySpecies).audioGroup,
      behavior: 'grazing',
      pan: herdPan,
      proximity: 0.35,
    });
    if (
      effectiveBiome === EnvironmentId.AFRICAN_SAVANNA &&
      (!reg || reg === 'east_africa' || reg === 'southern_africa')
    ) {
      visibleWildlife.push({
        id: 'observe_herd_elephant',
        species: 'elephant',
        audioGroup: 'megafauna',
        behavior: 'walking',
        pan: herdPan,
        proximity: 0.38,
      });
    }
  }
  const riverProximity = nearCaveHome || isHomeOrCaveZone
    ? 0
    : Math.max(
        hasRiver ? 0.92 : 0,
        anchorRiverProx,
        behavior.showNearbyStream ? 0.35 : 0
      );
  if (behavior.communityPreset !== 'none') {
    campfireProximity = Math.max(campfireProximity, 0.25);
  }
  const caveResonance = Math.max(
    hasCave ? 0.45 : nearCaveHome ? 0.3 : 0,
    behavior.caveInteriorBlend * 0.72
  );
  const windStrength =
    effectiveBiome === EnvironmentId.SNOWY_LANDSCAPE ||
    effectiveBiome === EnvironmentId.MOUNTAIN_LANDSCAPE ||
    effectiveBiome === EnvironmentId.DESERT ||
    effectiveBiome === EnvironmentId.ROCKY_WILDERNESS
      ? 0.75
      : 0.45;

  const secondaryBiome = nextScene
    ? getEffectiveBiome(nextScene.environment, nextScene.customProfile)
    : effectiveBiome;

  const discoveryMoment = clamp(
    behavior.lookHorizonBlend * 0.78 +
      behavior.observeWildlifeBlend * 0.88 +
      (behavior.waterDipPulse > 0.3 ? 0.32 : 0) +
      blendAlpha * 0.55,
    0,
    1
  );

  return {
    activeScene,
    nextScene,
    blendAlpha,
    sceneLocalTime,
    primaryBiome: effectiveBiome,
    secondaryBiome,
    biomeBlend: nextScene && secondaryBiome !== effectiveBiome ? blendAlpha : 0,
    behavior,
    surfaceKind,
    isSteppingInPuddle,
    isSteppingOverLog,
    birdsVisibleCount,
    campfireProximity,
    riverProximity,
    caveResonance,
    discoveryMoment,
    twilightDepth: solar.twilightDepth,
    sunsetWarmth: solar.sunsetWarmth,
    footstepActive: behavior.isMoving,
    windStrength,
    visibleWildlife,
  };
}

export function renderDocumentaryFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scenes: SceneConfig[],
  overlay: OverlayConfig,
  globalTimeSec: number
) {
  const {
    behavior,
    activeScene,
    prevScene,
    nextScene,
    blendAlpha,
    sceneLocalTime,
    totalDurationSec,
    propAnchors,
  } = resolveTimelineBehavior(scenes, globalTimeSec);

  const groundY = height * 0.78;
  const charX =
    activeScene.direction === WalkDirection.LEFT ? width * 0.56 : width * 0.44;

  const worldCharScaleRef = height / 580;
  const worldWomanRefPx = 195 * worldCharScaleRef * activeScene.characterScale;
  const baseCharScale = worldCharScaleRef * CHARACTER_SIZE_MULTIPLIER;
  const womanHeightPx = 195 * baseCharScale * activeScene.characterScale;
  const scaleNorm = womanHeightPx / 195;

  const dirMul = activeScene.direction === WalkDirection.LEFT ? -1 : 1;
  const pxPerUnit =
    WORLD_PX_PER_UNIT_720 * (height / 720) * activeScene.characterScale;
  const worldScrollPx = behavior.distanceUnits * pxPerUnit * dirMul;

  const activeSolarRaw = computeSolarAtmosphere(
    activeScene,
    globalTimeSec,
    totalDurationSec
  );
  const nextSolarRaw =
    nextScene && blendAlpha > 0.01
      ? computeSolarAtmosphere(nextScene, globalTimeSec, totalDurationSec)
      : null;
  const activeSolar = nextSolarRaw
    ? lerpSolarAtmosphere(activeSolarRaw, nextSolarRaw, blendAlpha)
    : activeSolarRaw;

  // Slow cinematic camera movement (tracking shots, close-ups, slow zooms, wide vistas, encounter pans)
  const scaleH = height / 720;
  const encounter = resolveActiveEncounterReaction(
    scenes,
    globalTimeSec,
    worldScrollPx / scaleH,
    charX / scaleH
  );

  const sceneDur = Math.max(1, activeScene.durationSec);
  const sceneFrac = clamp(sceneLocalTime / sceneDur, 0, 1);
  const targetFraming = getCameraFramingValues(
    activeScene.cameraFraming,
    sceneFrac,
    globalTimeSec,
    activeScene.worldSeed
  );
  const prevSceneDur = prevScene ? Math.max(1, prevScene.durationSec) : 1;
  const prevFraming = prevScene
    ? getCameraFramingValues(prevScene.cameraFraming, 1.0, globalTimeSec, prevScene.worldSeed)
    : targetFraming;
  const camTransDur = prevScene
    ? Math.min(2.0, sceneDur * 0.32, prevSceneDur * 0.5)
    : 0;
  const camTransition =
    prevScene && camTransDur > 0.05
      ? smoothstep(0, camTransDur, sceneLocalTime)
      : 1.0;

  const framedZoom =
    prevFraming.zoom + (targetFraming.zoom - prevFraming.zoom) * camTransition;
  const framedPanYBias =
    prevFraming.panYBias +
    (targetFraming.panYBias - prevFraming.panYBias) * camTransition;
  const framedLeadBias =
    prevFraming.leadBias +
    (targetFraming.leadBias - prevFraming.leadBias) * camTransition;
  const framedTiltRad =
    prevFraming.tiltRad +
    (targetFraming.tiltRad - prevFraming.tiltRad) * camTransition;

  const closeBasketBlend = behavior.basketCloseUpBlend;
  const caveZoomBlend = behavior.caveZoomBlend;

  // C1-continuous action-driven & Steadicam camera choreography (ensures every scene — walking or stationary — stays alive)
  const waterActionFocus = clamp(
    behavior.waterDipPulse * 1.05 +
      behavior.pourWaterLevel * 1.15 +
      (behavior.waterDrinkPulse ?? 0) * 1.05 +
      behavior.saponinLatherLevel * 1.1,
    0,
    1
  );
  const detailInspectFocus = clamp(
    (behavior.heldLeafKind !== 'none' ? 0.95 : 0) * Math.max(behavior.crouchBlend, behavior.stopBlend) +
      (behavior.heldTwigActive ? 0.95 : 0) +
      (behavior.heldCombActive ? 0.82 : 0) +
      behavior.mouthCheekReactBlend * 0.85,
    0,
    1
  );
  const thoughtFocus = clamp(
    behavior.thoughtBubbleBlend + behavior.doubtQuestionBlend * 0.9,
    0,
    1
  );
  const fruitEatFocus = clamp(
    behavior.heldFoodPosBlend * (behavior.heldFoodKind ? 1 : 0),
    0,
    1
  );
  const horizonLookWide = clamp(
    behavior.lookHorizonBlend * 0.85 + behavior.observeWildlifeBlend * 0.95,
    0,
    1
  );
  const walkSteadicamWeight = 1 - smoothstep(0.15, 0.85, behavior.stopBlend);
  const stationarySweepWeight = smoothstep(0.25, 0.9, behavior.stopBlend);
  const docContinuousWeight = 0.82 + 0.18 * walkSteadicamWeight;
  const walkZoomBreath =
    docContinuousWeight *
    (Math.sin(globalTimeSec * 0.38) * 0.115 +
      Math.cos(globalTimeSec * 0.19 + 0.7) * 0.075 +
      Math.sin(globalTimeSec * 0.64) * 0.032);
  const walkLeadDrift =
    docContinuousWeight *
    (0.02 +
      0.056 * Math.sin(globalTimeSec * 0.28 + 0.4) +
      0.028 * Math.cos(globalTimeSec * 0.14) +
      stationarySweepWeight * 0.035 * Math.sin(globalTimeSec * 0.41 + activeScene.worldSeed));
  const walkCraneDriftY =
    docContinuousWeight *
    (-0.012 +
      0.032 * Math.cos(globalTimeSec * 0.26) +
      0.015 * Math.sin(globalTimeSec * 0.48) +
      stationarySweepWeight * 0.016 * Math.sin(globalTimeSec * 0.33 + 1.1));

  const isVideo4Frame =
    activeScene.id.startsWith('v4_') || activeScene.video3Meta?.episodeTag === 'video4';
  const isVideo5Frame =
    activeScene.id.includes('v5_') || activeScene.video3Meta?.episodeTag === 'video5';
  const hasExplicitVideo4Zoom =
    isVideo4Frame ||
    isVideo5Frame ||
    (behavior.video4Focus && behavior.video4Focus !== 'default') ||
    Math.abs(behavior.camZoomMul - 1.0) > 0.25;
  const actionZoomBoost =
    (hasExplicitVideo4Zoom ? 0 : 1) *
    (waterActionFocus * 0.24 +
      detailInspectFocus * 0.22 +
      fruitEatFocus * 0.18 +
      thoughtFocus * 0.14 -
      horizonLookWide * 0.13 +
      walkZoomBreath);

  const maxZoomAllowed =
    isVideo4Frame || isVideo5Frame || behavior.camZoomMul > 2.02 ? 3.6 : 2.05;
  const baseEffectiveZoom = activeScene.cameraZoom * framedZoom;
  const spanAdjustedZoom = clamp(
    baseEffectiveZoom * behavior.camZoomMul + actionZoomBoost,
    0.66,
    maxZoomAllowed
  );
  const basketTargetZoom = 1.92;
  const zoomAfterBasket =
    spanAdjustedZoom + (basketTargetZoom - spanAdjustedZoom) * closeBasketBlend;
  const dynamicCaveTarget =
    behavior.caveZoomTarget * (0.97 + 0.05 * Math.sin(sceneFrac * Math.PI * 0.5));
  const effectiveZoom = clamp(
    zoomAfterBasket + (dynamicCaveTarget - zoomAfterBasket) * caveZoomBlend,
    0.66,
    maxZoomAllowed
  );
  const invZoom = 1 / Math.max(0.26, effectiveZoom);
  const closeFocusBlend = clamp((effectiveZoom - 1.02) / 0.28, 0, 1);
  const encounterPanPx =
    encounter.cameraFocusBiasX720 *
    scaleH *
    (1 - clamp((effectiveZoom - 1.08) / 0.25, 0, 1));
  const activeDirMul = dirMul * clamp(behavior.facingDir ?? 1, -1, 1);
  const watchPanShift = behavior.observeWildlifeBlend * activeDirMul * width * 0.036;
  const panDamp = 1 - Math.max(closeBasketBlend * 0.85, caveZoomBlend * 0.76);
  const zoomPanScale = 1 / Math.max(1, effectiveZoom * 0.85);
  const focusCenterLock =
    behavior.video4Focus === 'face' ||
    behavior.video4Focus === 'eyes' ||
    behavior.video4Focus === 'abdomen' ||
    behavior.video4Focus === 'hands'
      ? 1
      : 0;
  const totalLeadBias =
    (framedLeadBias +
      horizonLookWide * 0.055 +
      walkLeadDrift * zoomPanScale -
      detailInspectFocus * 0.01) *
    (1 - focusCenterLock);
  const camPanX =
    (behavior.camPanXBias * activeDirMul * width * zoomPanScale -
      totalLeadBias * activeDirMul * width -
      watchPanShift -
      encounterPanPx) *
    panDamp;
  const actionPanYBias =
    (thoughtFocus * 0.024 -
      horizonLookWide * 0.036 +
      walkCraneDriftY * zoomPanScale) *
    (1 - focusCenterLock);
  const camPanY =
    (behavior.camPanYBias * height * zoomPanScale +
      (framedPanYBias + actionPanYBias) * height) *
    panDamp;
  const camTiltRad = clamp(
    (framedTiltRad +
      Math.sin(globalTimeSec * 0.52 + activeScene.worldSeed * 0.3) * 0.004 * docContinuousWeight) *
      panDamp *
      (1 - focusCenterLock * 0.65),
    -0.016,
    0.016
  );

  const abdomenFocusBlend =
    behavior.video4Focus === 'abdomen' && (behavior.pregnancyBelly ?? 0) > 0.2
      ? clamp((effectiveZoom - 1.35) / 0.65, 0, 1) * (1 - closeBasketBlend)
      : 0;
  const abdomenFwdShift =
    12.5 *
    scaleNorm *
    abdomenFocusBlend *
    clamp(1 - behavior.faceViewerBlend * 0.75, 0.25, 1);
  const faceFwdShift =
    behavior.video4Focus === 'face'
      ? ((behavior.crampBendBlend ?? 0) * 11 + behavior.kneelBlend * 6) *
        scaleNorm *
        clamp((effectiveZoom - 1.35) / 0.65, 0, 1) *
        clamp(1 - behavior.faceViewerBlend * 0.6, 0.35, 1)
      : 0;
  const actionFocusX =
    charX +
    activeDirMul * (abdomenFwdShift + faceFwdShift) +
    dirMul *
      (16 * scaleNorm * closeBasketBlend +
        14 * scaleNorm * clamp(waterActionFocus + detailInspectFocus * 0.65, 0, 1) * (1 - closeBasketBlend));
  const caveFocusX = charX + dirMul * 56 * scaleNorm;
  const pivotX = actionFocusX + (caveFocusX - actionFocusX) * caveZoomBlend;
  const seatedPostureMax = Math.max(
    behavior.sitRockBlend,
    behavior.sitLogBlend,
    behavior.restTreeBlend,
    behavior.sitGroundBlend,
    behavior.sitCampfireBlend
  );
  const postureLowerFactor = clamp(
    behavior.crouchBlend * 0.24 +
      behavior.kneelBlend * 0.28 +
      seatedPostureMax * 0.30 +
      behavior.shelterBlend * 0.07 +
      behavior.waterDipPulse * 0.16 -
      thoughtFocus * 0.07,
    -0.08,
    0.40
  );
  const defaultPivotY = groundY - height * 0.14;
  const isJesusProtagonist =
    (activeScene.protagonistId ?? activeScene.video3Meta?.protagonistId ?? 'jesus') === 'jesus';
  const portraitBaseH = isJesusProtagonist ? 0.69 : 0.64;
  const portraitPivotY =
    groundY - womanHeightPx * (portraitBaseH - postureLowerFactor + (behavior.camPivotYOffsetMul ?? 0));
  const basePivotY = defaultPivotY + (portraitPivotY - defaultPivotY) * closeFocusBlend;
  const basketFocusY = groundY - 76 * scaleNorm;
  const caveFocusY = groundY - 68 * scaleNorm;
  const pivotYBase = basePivotY + (basketFocusY - basePivotY) * closeBasketBlend;
  const pivotY = pivotYBase + (caveFocusY - pivotYBase) * caveZoomBlend;

  const tiltMarginX = Math.ceil(height * 0.65 * Math.abs(camTiltRad) * invZoom);
  const tiltMarginY = Math.ceil(width * 0.65 * Math.abs(camTiltRad) * invZoom);
  const worldNeedLeft = Math.max(0, (pivotX + camPanX) * invZoom - pivotX) + tiltMarginX;
  const worldNeedRight = Math.max(0, pivotX + (width - pivotX - camPanX) * invZoom - width) + tiltMarginX;
  const worldNeedTop = Math.max(0, (pivotY + camPanY) * invZoom - pivotY) + tiltMarginY;
  const worldNeedBot = Math.max(0, pivotY + (height - (pivotY + camPanY)) * invZoom - height) + tiltMarginY;
  const padX = Math.ceil(Math.max(width * 0.38, worldNeedLeft, worldNeedRight) + 72);
  const padY = Math.ceil(Math.max(height * 0.34, worldNeedTop, worldNeedBot) + 72);
  const bottomWorldY = pivotY + (height - (pivotY + camPanY)) * invZoom + tiltMarginY;

  const applySubtleCameraTransform = (c: CanvasRenderingContext2D) => {
    const handheldMicroX =
      (Math.sin(globalTimeSec * 1.25) * 3.0 + Math.cos(globalTimeSec * 0.53) * 2.0) *
      (1 - focusCenterLock * 0.45);
    const handheldMicroY =
      (Math.cos(globalTimeSec * 1.02) * 2.3 + Math.sin(globalTimeSec * 0.44) * 1.5) *
      (1 - focusCenterLock * 0.45);
    c.translate(pivotX + camPanX + handheldMicroX, pivotY + camPanY + handheldMicroY);
    c.rotate(camTiltRad);
    c.scale(effectiveZoom, effectiveZoom);
    c.translate(-pivotX, -pivotY);
  };

  const lightContext: SceneLightingContext = {
    shadowDirX: activeSolar.shadowDirX,
    shadowLength: activeSolar.shadowLength,
    shadowOpacity: activeSolar.shadowOpacity,
    fireFlicker: activeSolar.fireFlicker,
  };

  const isBiblicalRender = isBiblical25DScene(activeScene) || Boolean(activeScene.protagonistId);
  const useBoil = !isBiblicalRender && activeScene.boilEnabled && activeScene.boilIntensity > 0.01;
  const boilFull = useBoil && activeScene.boilTarget === BoilTarget.FULL_FRAME;

  let targetCtx = ctx;
  if (boilFull) {
    offscreenFullCanvas = getOffscreenLayer(offscreenFullCanvas, width, height);
    const fullCtx = offscreenFullCanvas.getContext('2d');
    if (fullCtx) {
      targetCtx = fullCtx;
    }
  }

  targetCtx.save();
  targetCtx.clearRect(0, 0, width, height);
  applySubtleCameraTransform(targetCtx);

  const showObserveHerd =
    behavior.observeWildlifeBlend > 0.35 ||
    behavior.behaviorState === CharacterBehaviorState.OBSERVING;

  const activeIsHomeForCrossfade =
    activeScene.video3Meta?.zone === 'campsite' ||
    activeScene.actionMode === ActionMode.SLEEP_WAKE_SHELTER ||
    activeScene.actionMode === ActionMode.CAVE_DEPARTURE ||
    activeScene.actionMode === ActionMode.CAVE_HOMECOMING ||
    activeScene.actionMode === ActionMode.FINAL_CAVE_RETURN ||
    activeScene.actionMode === ActionMode.COMMUNITY_CAMPSITE ||
    activeScene.actionMode === ActionMode.PREPARE_FOOD_FIRE ||
    activeScene.actionMode === ActionMode.CHILDBIRTH_SUPPORT ||
    activeScene.actionMode === ActionMode.CARE_NEWBORN ||
    activeScene.environment === EnvironmentId.CAVE_SURROUNDINGS ||
    Boolean(activeScene.customProfile?.hasCave);

  const activeSceneIdxForBackdrop = Math.max(
    0,
    scenes.findIndex((s) => s.id === activeScene.id)
  );
  const activeZoneForBackdrop = activeScene.video3Meta?.zone;
  const homeVisibleOnScreen = propAnchors.some((anchor) => {
    if (
      anchor.kind !== 'cave_home' &&
      anchor.kind !== 'campsite_hearth' &&
      anchor.kind !== 'shelter' &&
      anchor.kind !== 'primitive_shelter'
    ) {
      return false;
    }
    if (
      typeof anchor.sceneIndex === 'number' &&
      anchor.sceneIndex > activeSceneIdxForBackdrop &&
      activeZoneForBackdrop &&
      anchor.zone &&
      anchor.zone !== activeZoneForBackdrop
    ) {
      return false;
    }
    const hx = charX + (anchor.worldDistUnits * pxPerUnit * dirMul - worldScrollPx);
    return hx >= -padX - 560 * scaleNorm && hx <= width + padX + 560 * scaleNorm;
  });
  const activeTgtObj = activeScene.gathering?.targetObject;
  const isWaterActionBackdrop =
    activeZoneForBackdrop === 'riverbank' ||
    activeTgtObj === 'galilee_boats' ||
    activeTgtObj === 'jordan_river' ||
    activeScene.actionMode === ActionMode.COLLECT_WATER ||
    activeScene.actionMode === ActionMode.WASH_CLOTHES_STREAM ||
    activeScene.actionMode === ActionMode.WASH_RIVERBANK ||
    behavior.behaviorState === CharacterBehaviorState.FILLING_WATER ||
    behavior.waterDipPulse > 0.05;
  const suppressBackgroundRiver =
    !isWaterActionBackdrop && (activeIsHomeForCrossfade || homeVisibleOnScreen);

  const camParallaxX = clamp(camPanX, -width * 0.24, width * 0.24);

  drawEnvironmentBackdrop(
    targetCtx,
    activeScene,
    scenes,
    width,
    height,
    worldScrollPx,
    globalTimeSec,
    groundY,
    worldWomanRefPx,
    activeSolarRaw,
    showObserveHerd,
    padX,
    padY,
    suppressBackgroundRiver,
    camParallaxX
  );

  if (nextScene && nextSolarRaw && blendAlpha > 0.01) {
    targetCtx.save();
    targetCtx.globalAlpha = blendAlpha;
    drawEnvironmentBackdrop(
      targetCtx,
      nextScene,
      scenes,
      width,
      height,
      worldScrollPx,
      globalTimeSec,
      groundY,
      worldWomanRefPx,
      nextSolarRaw,
      showObserveHerd,
      padX,
      padY,
      suppressBackgroundRiver,
      camParallaxX
    );
    targetCtx.restore();
  }

  const effectiveBiome = getEffectiveBiome(
    activeScene.environment,
    activeScene.customProfile
  );
  const allowLogs =
    effectiveBiome === EnvironmentId.AFRICAN_SAVANNA ||
    effectiveBiome === EnvironmentId.ANCIENT_FOREST ||
    effectiveBiome === EnvironmentId.RIVER_VALLEY ||
    effectiveBiome === EnvironmentId.MOUNTAIN_LANDSCAPE;
  const allowPuddles =
    activeScene.weather === WeatherType.RAIN ||
    effectiveBiome === EnvironmentId.RIVER_VALLEY;

  const obstacleLift = getTrailObstacleFootLift(
    worldScrollPx,
    charX,
    activeScene.worldSeed,
    allowLogs,
    allowPuddles
  );

  const exteriorAlpha = smoothstep(0.04, 0.96, 1 - behavior.caveInteriorBlend);
  let renderedStreams: Array<{
    screenX: number;
    spotQuality?: BehaviorPropAnchor['spotQuality'];
  }> = [];

  if (exteriorAlpha > 0.02) {
    targetCtx.save();
    if (exteriorAlpha < 0.99) {
      targetCtx.globalAlpha = exteriorAlpha;
    }

    // World-anchored interactive props (footprints, resting boulders, shade trees, shelters, campfires, foraging flora/soil)
    const activeSceneIdx = Math.max(
      0,
      scenes.findIndex((s) => s.id === activeScene.id)
    );
    renderedStreams = drawAnchoredWorldProps(
      targetCtx,
      propAnchors,
      behavior,
      activeScene,
      effectiveBiome,
      activeSolar,
      width,
      height,
      groundY,
      charX,
      worldScrollPx,
      scaleNorm,
      globalTimeSec,
      padX,
      activeSceneIdx
    );

    // Foreground trail wildlife (reptiles, amphibians, small mammals, insects, ground birds at 1.0x parallax)
    const trailWildLight = makeWildlifeLight(activeSolar, 0.04);
    const trailWildlife = resolveWildlifeFrame(scenes, globalTimeSec);
    for (const animal of trailWildlife) {
      if (animal.layer !== 'trail') continue;
      const screenX = animal.worldX720 * scaleH - worldScrollPx;
      if (screenX < -padX - 180 || screenX > width + padX + 180) continue;
      const screenY = groundY + animal.yOffset720 * scaleH;
      const targetH =
        worldWomanRefPx *
        getWildlifeDepthScale('trail', animal.yOffset720, animal.isSubmerged, false) *
        animal.heightScaleMul;
      drawCatalogWildlifeSample(
        targetCtx,
        animal,
        screenX,
        screenY,
        targetH,
        globalTimeSec,
        trailWildLight
      );
    }

    targetCtx.restore();
  }

  // Natural prehistoric cave interior (Act 1 wake-up & Video 5 Act 9 childbirth inside cave with two companion women)
  if (behavior.caveInteriorBlend > 0.01) {
    const isChildbirthInsideCave =
      behavior.behaviorState === CharacterBehaviorState.CHILDBIRTH_COMFORT ||
      activeScene.actionMode === ActionMode.CHILDBIRTH_SUPPORT ||
      (prevScene?.actionMode === ActionMode.CHILDBIRTH_SUPPORT &&
        behavior.caveInteriorBlend > 0.05);
    drawPrehistoricCaveInterior(
      targetCtx,
      width,
      height,
      groundY + 4,
      charX,
      scaleNorm,
      globalTimeSec,
      behavior.caveInteriorBlend,
      {
        gourdFullness: behavior.waterContainerFill,
        timeOfDay: activeScene.timeOfDay,
        dirMul,
        childbirthSupport: isChildbirthInsideCave,
        contractionIntensity: Math.max(behavior.painSqueezeBlend ?? 0, behavior.crampBendBlend ?? 0),
      }
    );
  }

  // Modulate protagonist facial expression & eye glance cleanly when encountering nearby wildlife
  const isAcuteRestPose =
    behavior.sleepBlend > 0.32 ||
    behavior.yawnBlend > 0.25 ||
    behavior.fatigueBlend > 0.45 ||
    behavior.handsOnKneesBlend > 0.45 ||
    behavior.wipeSweatBlend > 0.45 ||
    behavior.sitCampfireBlend > 0.45 ||
    behavior.shelterBlend > 0.45;
  const behaviorForRender: BehaviorFrameState =
    !activeScene.manualActionOnly &&
    encounter.hasEncounter &&
    encounter.expression &&
    encounter.expressionWeight > 0.32 &&
    !isAcuteRestPose
      ? {
          ...behavior,
          activeExpression: encounter.expression as FacialExpression,
          lookGlance: clamp(
            behavior.lookGlance + encounter.lookDirX * encounter.expressionWeight * 0.42,
            -1,
            1
          ),
        }
      : behavior;

  // Render supporting companions behind/beside Jesus when traveling on open roads or hillside scenes without a biblical architectural anchor
  const hasVisibleBiblicalSiteCastAnchor = propAnchors.some((a) => {
    const isBiblicalAnchor =
      a.kind === 'nazareth_village' ||
      a.kind === 'capernaum_village' ||
      a.kind === 'jerusalem_temple' ||
      a.kind === 'galilee_boats' ||
      a.kind === 'synagogue_hall' ||
      a.kind === 'upper_room' ||
      a.kind === 'gethsemane_grove' ||
      a.kind === 'golgotha_hill' ||
      a.kind === 'empty_tomb' ||
      a.kind === 'bethany_house' ||
      a.kind === 'jordan_river';
    if (!isBiblicalAnchor) return false;
    const sx = charX + (a.worldDistUnits * WORLD_PX_PER_UNIT_720 * activeScene.characterScale * dirMul - worldScrollPx);
    return sx > -padX - 280 && sx < width + padX + 280;
  });
  const trailCast =
    activeScene.supportingCharacters ?? activeScene.video3Meta?.supportingCharacters ?? [];
  const castConfigs =
    activeScene.supportingCharacterConfigs ?? activeScene.video3Meta?.supportingCharacterConfigs;
  const visibleCompanions = hasVisibleBiblicalSiteCastAnchor
    ? trailCast.slice(2, 4)
    : trailCast.slice(0, 3);
  if (visibleCompanions.length > 0 && exteriorAlpha > 0.15) {
    visibleCompanions.forEach((cid, idx) => {
      const slotIdx = hasVisibleBiblicalSiteCastAnchor ? idx + 2 : idx;
      const offsetUnits = slotIdx === 0 ? -96 : slotIdx === 1 ? -168 : slotIdx === 2 ? 114 : 184;
      const organicSway = Math.sin(globalTimeSec * 0.45 + slotIdx * 2.1) * 9 * (1 - behavior.stopBlend);
      const cx = charX + dirMul * (offsetUnits + organicSway) * scaleNorm;
      const companionY = groundY + 2 - (slotIdx % 2 === 1 ? 3 : 0) * scaleNorm;
      const compOverride = castConfigs?.[cid];
      const hasCustomAction = Boolean(compOverride?.actionMode);

      const compStop = clamp(behavior.stopBlend + (slotIdx - 0.5) * 0.05, 0, 1);
      const compWalking = compStop < 0.5;
      const stridePhase = behavior.stridePhase + slotIdx * 1.45;
      const listenFaceBlend = clamp(
        0.34 + Math.sin(globalTimeSec * 0.52 + slotIdx * 1.85) * 0.24,
        0.16,
        0.74
      );
      const defaultProp: PropType =
        compOverride?.prop !== undefined
          ? compOverride.prop
          : cid === 'roman_soldier'
            ? PropType.SPEAR
            : cid === 'pharisee'
              ? PropType.SCROLL
              : cid === 'peter'
                ? PropType.FISHING_NET
                : slotIdx === 1 && (cid === 'disciple' || cid === 'john')
                  ? PropType.SHEPHERD_STAFF
                  : PropType.NONE;

      drawBiblicalCastFigure(
        targetCtx,
        cx,
        companionY,
        scaleNorm * (slotIdx === 0 ? 0.94 : 0.9),
        cid,
        {
          facing: (compWalking ? dirMul : slotIdx >= 2 ? -dirMul : dirMul) as 1 | -1,
          pose: compWalking ? 'walk' : 'listen',
          actionMode: compOverride?.actionMode,
          prop: defaultProp,
          expression: compOverride?.expression,
          timeSec: globalTimeSec + slotIdx * 0.7,
          seed: slotIdx * 1.3 + 0.5,
          stopBlend: hasCustomAction ? undefined : compStop,
          stridePhase: hasCustomAction ? undefined : stridePhase,
          faceViewerBlend: hasCustomAction ? undefined : compWalking ? 0.04 : listenFaceBlend,
        }
      );
    });
  }

  // Render REVELORA protagonist (Jesus Christ by default; consistent white-head cartoon ink aesthetic)
  const stationaryBoilWeight = smoothstep(0.28, 0.88, behavior.stopBlend);
  const effectiveCharBoil = activeScene.boilIntensity * stationaryBoilWeight;
  if (useBoil && !boilFull && effectiveCharBoil > 0.02) {
    const rawBoxW = Math.ceil((womanHeightPx * effectiveZoom * 3.7) / 64) * 64;
    const rawBoxH = Math.ceil((womanHeightPx * effectiveZoom * 2.65) / 64) * 64;
    const boxW = Math.min(width, Math.max(256, rawBoxW));
    const boxH = Math.min(height, Math.max(256, rawBoxH));
    const padUp = womanHeightPx * effectiveZoom * 1.98;
    const screenFootX = pivotX + camPanX + (charX - pivotX) * effectiveZoom;
    const screenFootY = pivotY + camPanY + (groundY + 4 - pivotY) * effectiveZoom;
    const boxX = clamp(Math.round(screenFootX - boxW * 0.5), 0, Math.max(0, width - boxW));
    const boxY = clamp(Math.round(screenFootY - padUp), 0, Math.max(0, height - boxH));

    offscreenCharCanvas = getOffscreenLayer(offscreenCharCanvas, boxW, boxH);
    const charCtx = offscreenCharCanvas.getContext('2d', {
      willReadFrequently: true,
    });
    if (charCtx) {
      charCtx.save();
      charCtx.clearRect(0, 0, boxW, boxH);
      charCtx.translate(-boxX, -boxY);
      applySubtleCameraTransform(charCtx);
      renderBiblicalCharacter(
        charCtx,
        activeScene,
        globalTimeSec,
        behaviorForRender,
        charX,
        groundY + 4,
        baseCharScale,
        obstacleLift,
        lightContext
      );
      charCtx.restore();

      const boiledChar = applyBoilingLineShader(
        offscreenCharCanvas,
        globalTimeSec,
        effectiveCharBoil,
        activeScene.boilFps
      );
      targetCtx.save();
      targetCtx.setTransform(1, 0, 0, 1, 0, 0);
      targetCtx.drawImage(boiledChar, boxX, boxY);
      targetCtx.restore();
    } else {
      renderBiblicalCharacter(
        targetCtx,
        activeScene,
        globalTimeSec,
        behaviorForRender,
        charX,
        groundY + 4,
        baseCharScale,
        obstacleLift,
        lightContext
      );
    }
  } else {
    renderBiblicalCharacter(
      targetCtx,
      activeScene,
      globalTimeSec,
      behaviorForRender,
      charX,
      groundY + 4,
      baseCharScale,
      obstacleLift,
      lightContext
    );
  }

  // Foreground river surface water layer: occludes submerged container & hand with flowing water, meniscus & ripples
  const hasStreamActivity =
    behavior.waterDipPulse > 0.01 ||
    (behavior.waterDripLevel ?? 0) > 0.01 ||
    behavior.splashIntensity > 0.01;
  if (exteriorAlpha > 0.05 && hasStreamActivity) {
    targetCtx.save();
    if (exteriorAlpha < 0.99) {
      targetCtx.globalAlpha = exteriorAlpha;
    }
    for (const stream of renderedStreams) {
      if (Math.abs(stream.screenX - charX) > 95 * scaleNorm) continue;
      drawNaturalStreamSurfaceOverlay(
        targetCtx,
        stream.screenX,
        groundY + 2,
        scaleNorm,
        globalTimeSec,
        {
          dipPulse: behavior.waterDipPulse,
          dripLevel: behavior.waterDripLevel ?? 0,
          splashIntensity: behavior.splashIntensity,
          spotQuality: stream.spotQuality,
          dirMul,
        }
      );
    }
    targetCtx.restore();
  }

  // Subtle buzzing woodland insects during Minute 16 parasite & bug awareness
  if (behavior.insectLevel > 0.03) {
    drawWoodlandInsects(
      targetCtx,
      charX,
      groundY + 4,
      scaleNorm,
      globalTimeSec,
      behavior.insectLevel
    );
  }

  // Tasteful foreground woodland bush occlusion veil during Act 2 privacy scenes (zero explicit anatomy)
  if (behavior.privacyOccBlend > 0.02) {
    drawPrivacyThicketAndCutaway(
      targetCtx,
      charX,
      groundY + 4,
      scaleNorm * 1.15,
      globalTimeSec,
      'front_veil',
      behavior.privacyOccBlend
    );
  }

  // Volumetric airborne motes, campfire embers, riverbank mist & cold crystals
  const hasFireEmbers =
    activeScene.timeOfDay === TimeOfDay.FIRELIGHT ||
    activeScene.actionMode === ActionMode.COMMUNITY_CAMPSITE ||
    activeScene.actionMode === ActionMode.SLEEP_CRAMP_SHELTER ||
    Boolean(activeScene.customProfile?.hasCampfire) ||
    behavior.sitCampfireBlend > 0.25 ||
    behavior.shelterBlend > 0.25;
  drawAmbientAirborneMotes(
    targetCtx,
    width,
    height,
    groundY,
    globalTimeSec,
    worldScrollPx,
    activeSolar,
    {
      hasFireEmbers,
      hasStreamGlow:
        hasStreamActivity ||
        renderedStreams.length > 0 ||
        effectiveBiome === EnvironmentId.RIVER_VALLEY,
      coldAirStr: clamp(behavior.coldWindLevel ?? 0, 0, 1),
      exteriorAlpha,
      weather: activeScene.weather,
      padX,
    }
  );

  if (exteriorAlpha > 0.05) {
    targetCtx.save();
    if (exteriorAlpha < 0.99) {
      targetCtx.globalAlpha = exteriorAlpha;
    }
    drawForegroundSilhouettes(
      targetCtx,
      activeScene,
      width,
      height,
      worldScrollPx,
      globalTimeSec,
      activeSolar.palette,
      padX,
      bottomWorldY,
      camParallaxX
    );
    targetCtx.restore();
  }

  targetCtx.restore();

  if (boilFull && offscreenFullCanvas) {
    const boiledFull = applyBoilingLineShader(
      offscreenFullCanvas,
      globalTimeSec,
      activeScene.boilIntensity,
      activeScene.boilFps,
      true
    );
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(boiledFull, 0, 0);
  }

  // Subtle atmospheric color grading
  if (activeSolar.sunsetWarmth > 0.1 || activeSolar.twilightDepth > 0.15) {
    ctx.save();
    if (activeSolar.sunsetWarmth > 0.1) {
      const sunsetTint = ctx.createLinearGradient(0, 0, 0, height);
      sunsetTint.addColorStop(
        0,
        `rgba(120, 48, 72, ${(activeSolar.sunsetWarmth * 0.08).toFixed(3)})`
      );
      sunsetTint.addColorStop(
        1,
        `rgba(255, 118, 44, ${(activeSolar.sunsetWarmth * 0.1).toFixed(3)})`
      );
      ctx.fillStyle = sunsetTint;
      ctx.fillRect(0, 0, width, height);
    }
    if (activeSolar.twilightDepth > 0.15) {
      ctx.fillStyle = `rgba(18, 22, 42, ${(activeSolar.twilightDepth * 0.12).toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }

  if (activeScene.parchmentGrain > 0.02) {
    ctx.save();
    ctx.fillStyle = `rgba(232, 208, 165, ${activeScene.parchmentGrain * 0.1})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  const focusVignetteBoost = clamp(
    closeFocusBlend * 0.09 +
      (behavior.crampBendBlend ?? 0) * 0.09 +
      (behavior.painSqueezeBlend ?? 0) * 0.08,
    0,
    0.2
  );
  const totalVignetteStrength = overlay.vignetteStrength + focusVignetteBoost;
  if (totalVignetteStrength > 0.01) {
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      Math.min(width, height) * 0.3,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    vig.addColorStop(0, 'rgba(15, 11, 8, 0)');
    vig.addColorStop(1, `rgba(15, 11, 8, ${clamp(totalVignetteStrength * 0.7, 0, 0.85)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }

  // Subtle drifting cold wind streaks during exposed Stone Age wind scenes
  if ((behavior.coldWindLevel ?? 0) > 0.28) {
    const windStr = clamp(behavior.coldWindLevel, 0, 1);
    ctx.save();
    ctx.strokeStyle = `rgba(218, 224, 232, ${(windStr * 0.16).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const cyc = ((globalTimeSec * (0.55 + (i % 3) * 0.14) + i * 0.17) % 1);
      const sx = width * (1.15 - cyc * 1.45);
      const sy = height * (0.16 + ((i * 37) % 70) / 100);
      const len = width * (0.09 + (i % 3) * 0.045);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx - len * 0.5, sy + Math.sin(globalTimeSec * 3 + i) * 7, sx - len, sy + 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Smooth evening finale dark fade while keeping the animated top-middle REVELORA title
  if (behavior.endLogoFadeBlend > 0.02) {
    const fade = clamp(behavior.endLogoFadeBlend, 0, 1);
    ctx.save();
    ctx.fillStyle = `rgba(10, 17, 32, ${(fade * 0.92).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  const suppressSecondaryBrandingForClosing =
    behavior.video4Overlay === 'closing_identity' &&
    (behavior.video4OverlayProgress ?? 0) > 0.42;

  if (!suppressSecondaryBrandingForClosing) {
    drawDocumentaryBrandingOverlays(
      ctx,
      width,
      height,
      globalTimeSec,
      { ...overlay, showChannelTitle: false },
      totalDurationSec
    );
  }

  drawVideo4DocumentaryOverlay(
    ctx,
    width,
    height,
    behavior.video4Overlay ?? 'none',
    behavior.video4OverlayBlend ?? 0,
    behavior.video4OverlayProgress ?? 0,
    globalTimeSec
  );

  // Keep the animated REVELORA channel title glowing & alive throughout the entire video
  drawAnimatedChannelTitleOverlay(ctx, width, height, globalTimeSec, overlay);
}
