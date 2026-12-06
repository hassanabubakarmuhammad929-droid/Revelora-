import {
  ActionMode,
  AudioTrackState,
  BoilTarget,
  CameraFraming,
  CharacterActivitySettings,
  CustomEnvironmentProfile,
  DocumentaryPlan,
  EnvironmentId,
  EnvironmentPlanningDocument,
  EnvironmentSelectionMode,
  FacialExpression,
  GaitStyle,
  NarrationSegment,
  PropType,
  SceneConfig,
  ScenePlanningEntry,
  SceneRegionProfile,
  TimeOfDay,
  VideoDurationMinutes,
  WalkDirection,
  WeatherType,
  WorldRegion,
} from '../types/animation';
import {
  DEFAULT_CHARACTER_ACTIVITY_SETTINGS,
  ENVIRONMENTS,
} from '../data/presets';
import {
  analyzeFullScriptContext,
  analyzeSegmentEnvironment,
  buildPlanningDocumentFromEntries,
  formatTimeRange,
  validateSpeciesId,
} from './historicalIntelligence';
import { getCompatibleSpeciesForScene } from './wildlifeCatalog';

export interface ScriptStats {
  charCount: number;
  wordCount: number;
  paragraphCount: number;
  estimatedNarrationSec: number;
}

const WORDS_PER_SECOND = 140 / 60; // ~140 WPM calm documentary narration cadence

export function analyzeScriptStats(rawScript: string): ScriptStats {
  const charCount = rawScript.length;
  const trimmed = rawScript.trim();
  if (!trimmed) {
    return {
      charCount,
      wordCount: 0,
      paragraphCount: 0,
      estimatedNarrationSec: 0,
    };
  }
  const words = trimmed.split(/\s+/).filter(Boolean);
  const paragraphs = trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
  const pauseSec = Math.max(0, paragraphs.length - 1) * 1.25;
  const estimatedNarrationSec = Math.max(
    4,
    Math.round(words.length / WORDS_PER_SECOND + pauseSec)
  );
  return {
    charCount,
    wordCount: words.length,
    paragraphCount: paragraphs.length,
    estimatedNarrationSec,
  };
}

export function resolveCustomEnvironmentProfile(
  description: string
): CustomEnvironmentProfile {
  const lower = description.toLowerCase();

  let baseBiome: CustomEnvironmentProfile['baseBiome'] =
    EnvironmentId.GRASSLANDS;

  if (/\b(snow|ice|glacier|tundra|frozen|arctic|frost|winter|blizzard)\b/.test(lower)) {
    baseBiome = EnvironmentId.SNOWY_LANDSCAPE;
  } else if (/\b(desert|dune|dunes|sahara|sand|sands|arid|oasis|canyon|mesa)\b/.test(lower)) {
    baseBiome = EnvironmentId.DESERT;
  } else if (/\b(savanna|savannah|serengeti|acacia|africa|elephant|baobab)\b/.test(lower)) {
    baseBiome = EnvironmentId.AFRICAN_SAVANNA;
  } else if (/\b(cave|cavern|grotto|shelter|hearth|cliff dwelling)\b/.test(lower)) {
    baseBiome = EnvironmentId.CAVE_SURROUNDINGS;
  } else if (/\b(river|valley|stream|creek|lake|shore|delta|wetland|marsh)\b/.test(lower)) {
    baseBiome = EnvironmentId.RIVER_VALLEY;
  } else if (/\b(forest|woodland|woods|jungle|rainforest|pine|oak|taiga|canopy)\b/.test(lower)) {
    baseBiome = EnvironmentId.ANCIENT_FOREST;
  } else if (/\b(mountain|alpine|peak|summit|ridge|highland|himalaya|andes)\b/.test(lower)) {
    baseBiome = EnvironmentId.MOUNTAIN_LANDSCAPE;
  } else if (/\b(rock|rocky|badland|crag|stony|boulder|basalt|volcanic)\b/.test(lower)) {
    baseBiome = EnvironmentId.ROCKY_WILDERNESS;
  }

  const isCaveHomeDesc = baseBiome === EnvironmentId.CAVE_SURROUNDINGS || /\b(cave|cavern|grotto|shelter|hearth|campsite|home)\b/.test(lower);
  const hasRiver =
    !isCaveHomeDesc &&
    (baseBiome === EnvironmentId.RIVER_VALLEY ||
      /\b(river|stream|creek|water|brook|lake|waterfall|shore)\b/.test(lower));
  const hasSnow =
    baseBiome === EnvironmentId.SNOWY_LANDSCAPE ||
    /\b(snow|glacier|ice|frost|frozen)\b/.test(lower);
  const hasDunes =
    baseBiome === EnvironmentId.DESERT ||
    /\b(dune|dunes|sand|sands|desert)\b/.test(lower);
  const hasMountains =
    baseBiome === EnvironmentId.MOUNTAIN_LANDSCAPE ||
    baseBiome === EnvironmentId.SNOWY_LANDSCAPE ||
    /\b(mountain|peak|ridge|alpine|cliff)\b/.test(lower);
  const hasCave =
    baseBiome === EnvironmentId.CAVE_SURROUNDINGS ||
    /\b(cave|cavern|rock shelter|overhang)\b/.test(lower);
  const hasCampfire =
    /\b(fire|campfire|hearth|ember|smoke)\b/.test(lower) ||
    (baseBiome === EnvironmentId.CAVE_SURROUNDINGS && /\b(night|evening|twilight|dusk)\b/.test(lower));
  const hasTrees =
    /\b(tree|trees|forest|wood|woodland|acacia|oak|pine|fern|grove)\b/.test(lower) ||
    baseBiome === EnvironmentId.ANCIENT_FOREST ||
    baseBiome === EnvironmentId.AFRICAN_SAVANNA ||
    baseBiome === EnvironmentId.RIVER_VALLEY ||
    baseBiome === EnvironmentId.MOUNTAIN_LANDSCAPE;

  return {
    baseBiome,
    hasRiver,
    hasTrees,
    hasSnow,
    hasDunes,
    hasMountains,
    hasCave,
    hasCampfire,
    label: description.trim() || 'First-century Galilee countryside',
  };
}

function splitScriptVerbatimIntoChunks(rawScript: string, targetCount: number): string[] {
  const trimmed = rawScript.trim();
  if (!trimmed) {
    return Array.from({ length: targetCount }, () => '');
  }

  // Split first by natural paragraphs without changing a single word
  const paragraphs = trimmed
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  // If fewer paragraphs than target segments, split long paragraphs by sentence boundaries cleanly
  const units: string[] = [];
  for (const para of paragraphs) {
    const sentences = para.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g);
    if (sentences && sentences.length > 1) {
      for (const s of sentences) {
        const clean = s.trim();
        if (clean) units.push(clean);
      }
    } else {
      units.push(para);
    }
  }

  if (units.length <= 1) {
    return [trimmed];
  }

  const bucketCount = Math.max(1, Math.min(targetCount, units.length));
  const totalWords = units.reduce((sum, u) => sum + u.split(/\s+/).length, 0);
  const targetWordsPerBucket = Math.max(1, totalWords / bucketCount);

  const buckets: string[] = [];
  let current: string[] = [];
  let currentWords = 0;

  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    const w = u.split(/\s+/).length;
    current.push(u);
    currentWords += w;

    const remainingUnits = units.length - i - 1;
    const remainingBuckets = bucketCount - buckets.length - 1;

    if (
      remainingBuckets > 0 &&
      (currentWords >= targetWordsPerBucket || remainingUnits <= remainingBuckets)
    ) {
      buckets.push(current.join(' '));
      current = [];
      currentWords = 0;
    }
  }

  if (current.length > 0) {
    buckets.push(current.join(' '));
  }

  return buckets;
}

function biomeSupportsTrees(
  env: EnvironmentId,
  customProfile?: CustomEnvironmentProfile
): boolean {
  if (env === EnvironmentId.CUSTOM_ENVIRONMENT && customProfile) {
    return customProfile.hasTrees;
  }
  return (
    env === EnvironmentId.AFRICAN_SAVANNA ||
    env === EnvironmentId.ANCIENT_FOREST ||
    env === EnvironmentId.GRASSLANDS ||
    env === EnvironmentId.RIVER_VALLEY ||
    env === EnvironmentId.MOUNTAIN_LANDSCAPE
  );
}

function isWarmDryBiome(
  env: EnvironmentId,
  customProfile?: CustomEnvironmentProfile
): boolean {
  const effective =
    env === EnvironmentId.CUSTOM_ENVIRONMENT && customProfile
      ? customProfile.baseBiome
      : env;
  return (
    effective === EnvironmentId.AFRICAN_SAVANNA ||
    effective === EnvironmentId.DESERT ||
    effective === EnvironmentId.GRASSLANDS ||
    effective === EnvironmentId.ROCKY_WILDERNESS
  );
}

function resolveCalmWeatherAndTime(
  env: EnvironmentId,
  rawScript: string,
  customProfile?: CustomEnvironmentProfile
): { weather: WeatherType; weatherIntensity: number; timeOfDay: TimeOfDay } {
  const lower = rawScript.toLowerCase();
  const customText = customProfile?.label.toLowerCase() ?? '';
  const combined = `${lower} ${customText}`;

  const effective =
    env === EnvironmentId.CUSTOM_ENVIRONMENT && customProfile
      ? customProfile.baseBiome
      : env;
  const meta = ENVIRONMENTS.find((e) => e.id === effective) ?? ENVIRONMENTS[0];

  let timeOfDay = meta.defaultTime;
  if (/\b(dawn|sunrise|early morning|first light)\b/.test(combined)) {
    timeOfDay = TimeOfDay.DAWN;
  } else if (/\b(sunset|golden hour|evening|dusk)\b/.test(combined)) {
    timeOfDay = TimeOfDay.GOLDEN_HOUR;
  } else if (/\b(night|campfire|hearth|firelight)\b/.test(combined) && effective === EnvironmentId.CAVE_SURROUNDINGS) {
    timeOfDay = TimeOfDay.FIRELIGHT;
  }

  // Automatic weather ONLY when appropriate for the environment and narration
  let weather = meta.defaultWeather;
  let weatherIntensity = weather === WeatherType.CLEAR ? 0.12 : 0.38;

  if (effective === EnvironmentId.SNOWY_LANDSCAPE || customProfile?.hasSnow) {
    weather = WeatherType.SNOW;
    weatherIntensity = /\b(blizzard|heavy snow)\b/.test(combined) ? 0.62 : 0.42;
  } else if (effective === EnvironmentId.DESERT) {
    weather = WeatherType.DUST;
    weatherIntensity = 0.42;
  } else if (
    /\b(rain|monsoon|drizzle|wet season)\b/.test(lower) &&
    (effective === EnvironmentId.ANCIENT_FOREST ||
      effective === EnvironmentId.RIVER_VALLEY ||
      effective === EnvironmentId.GRASSLANDS ||
      effective === EnvironmentId.MOUNTAIN_LANDSCAPE)
  ) {
    weather = WeatherType.RAIN;
    weatherIntensity = 0.44;
  } else if (
    effective === EnvironmentId.ANCIENT_FOREST ||
    effective === EnvironmentId.MOUNTAIN_LANDSCAPE ||
    effective === EnvironmentId.RIVER_VALLEY
  ) {
    weather = WeatherType.MIST;
    weatherIntensity = 0.36;
  } else if (effective === EnvironmentId.AFRICAN_SAVANNA) {
    weather = WeatherType.DUST;
    weatherIntensity = 0.34;
  } else {
    weather = WeatherType.CLEAR;
    weatherIntensity = 0.12;
  }

  return { weather, weatherIntensity, timeOfDay };
}

function selectCalmActionForSegment(
  idx: number,
  totalSegments: number,
  prevAction: ActionMode | null,
  env: EnvironmentId,
  customProfile?: CustomEnvironmentProfile
): ActionMode {
  // Always open and close with calm walking
  if (idx === 0 || idx === totalSegments - 1) {
    return ActionMode.WALK_SLOW;
  }

  // After sitting on a rock or resting beside a tree, slowly get up and continue
  if (prevAction === ActionMode.SIT_ROCK || prevAction === ActionMode.REST_TREE) {
    return ActionMode.STAND_UP_RESUME;
  }

  // Keep predominantly steady calm walking so actions occur naturally and occasionally
  const hasTrees = biomeSupportsTrees(env, customProfile);
  const warmDry = isWarmDryBiome(env, customProfile);

  // Subtle rhythm: ~60% walking variants, ~40% gentle occasional documentary pauses
  const mod = idx % 10;
  if (mod === 1 || mod === 4 || mod === 7) {
    return ActionMode.WALK_SLOW;
  }
  if (mod === 3 || mod === 8) {
    return ActionMode.WALK_LOOK_AROUND;
  }

  const pausePool: ActionMode[] = [
    ActionMode.STOP_OBSERVE,
    ActionMode.TRACK_FOOTPRINTS,
    ActionMode.LOOK_HORIZON,
    ActionMode.OBSERVE_WILDLIFE,
    ActionMode.LOOK_THOUGHTFUL,
    ActionMode.RUN_JOURNEY,
    ActionMode.WALK_LOOK_AROUND,
    ActionMode.STOP_OBSERVE,
    ActionMode.LOOK_THOUGHTFUL,
    ActionMode.TRACK_FOOTPRINTS,
    ActionMode.OBSERVE_WILDLIFE,
    ...(warmDry ? [ActionMode.WIPE_SWEAT, ActionMode.LOOK_TIRED] : [ActionMode.LOOK_HORIZON]),
    ...(idx >= 10 && idx % 14 === 10
      ? [hasTrees && idx % 28 === 24 ? ActionMode.REST_TREE : ActionMode.SIT_ROCK]
      : []),
  ];

  const pick = pausePool[Math.floor(idx / 2) % pausePool.length];
  if (pick === prevAction) {
    return ActionMode.WALK_SLOW;
  }
  return pick;
}

function expressionForAction(action: ActionMode): FacialExpression {
  switch (action) {
    case ActionMode.LOOK_TIRED:
    case ActionMode.WIPE_SWEAT:
      return FacialExpression.TIRED;
    case ActionMode.SLEEP_WAKE_SHELTER:
      return FacialExpression.TIRED;
    case ActionMode.SEEK_PRIVACY:
      return FacialExpression.EMBARRASSED;
    case ActionMode.EXAMINE_NATURAL_MATERIALS:
      return FacialExpression.CURIOUS;
    case ActionMode.COLLECT_WATER:
    case ActionMode.GROOM_HAIR:
    case ActionMode.CARE_TEETH:
      return FacialExpression.CONCENTRATING;
    case ActionMode.WASH_RIVERBANK:
      return FacialExpression.RELIEVED;
    case ActionMode.COMMUNITY_CAMPSITE:
      return FacialExpression.SATISFIED;
    case ActionMode.LOOK_THOUGHTFUL:
    case ActionMode.STOP_OBSERVE:
      return FacialExpression.THOUGHTFUL;
    case ActionMode.OBSERVE_WILDLIFE:
    case ActionMode.TRACK_FOOTPRINTS:
      return FacialExpression.ALERT;
    case ActionMode.WALK_LOOK_AROUND:
      return FacialExpression.CURIOUS;
    case ActionMode.LOOK_HORIZON:
    case ActionMode.STAND_UP_RESUME:
      return FacialExpression.CONFIDENT;
    case ActionMode.SIT_ROCK:
    case ActionMode.REST_TREE:
      return FacialExpression.HAPPY;
    default:
      return FacialExpression.DETERMINED;
  }
}

function framingForSegment(idx: number, action: ActionMode): CameraFraming {
  if (idx === 0) return 'aerial_establishing';
  if (
    action === ActionMode.SIT_ROCK ||
    action === ActionMode.REST_TREE ||
    action === ActionMode.WIPE_SWEAT ||
    action === ActionMode.LOOK_THOUGHTFUL ||
    action === ActionMode.TRACK_FOOTPRINTS ||
    action === ActionMode.STOP_OBSERVE
  ) {
    const quietCycle: CameraFraming[] = [
      'slow_zoom',
      'camera_orbit',
      'closer_character',
      'over_shoulder',
    ];
    return quietCycle[idx % quietCycle.length];
  }
  if (
    action === ActionMode.LOOK_HORIZON ||
    action === ActionMode.OBSERVE_WILDLIFE ||
    action === ActionMode.RUN_JOURNEY
  ) {
    const epicCycle: CameraFraming[] = [
      'pull_back_reveal',
      'wide_scale',
      'front_tracking',
      'gentle_tracking',
    ];
    return epicCycle[idx % epicCycle.length];
  }
  const cycle: CameraFraming[] = [
    'gentle_tracking',
    'camera_orbit',
    'closer_character',
    'over_shoulder',
    'wide_scale',
    'front_tracking',
    'slow_zoom',
    'pull_back_reveal',
    'wide_establishing',
    'side_view',
  ];
  return cycle[idx % cycle.length];
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 1000 + (Math.abs(h) % 8500);
}

function defaultRegionProfileForManualEnv(
  env: EnvironmentId,
  customProfile?: CustomEnvironmentProfile,
  timeOfDay: TimeOfDay = TimeOfDay.DAYLIGHT
): SceneRegionProfile {
  const effective: Exclude<EnvironmentId, EnvironmentId.CUSTOM_ENVIRONMENT> =
    env === EnvironmentId.CUSTOM_ENVIRONMENT
      ? (customProfile?.baseBiome ?? EnvironmentId.GRASSLANDS)
      : env;

  const region: WorldRegion = 'middle_east';

  const vegetationStyle =
    effective === EnvironmentId.SNOWY_LANDSCAPE
      ? 'boreal_conifer'
      : effective === EnvironmentId.DESERT || effective === EnvironmentId.ROCKY_WILDERNESS
        ? 'arid_scrub'
        : 'mediterranean_olive';

  const hasRiver =
    effective === EnvironmentId.RIVER_VALLEY || Boolean(customProfile?.hasRiver);
  const compatible = getCompatibleSpeciesForScene({
    biome: effective,
    region,
    era: 'ancient_historic',
    timeOfDay,
    hasRiver,
    customDesc: customProfile?.label ?? '',
  });

  return {
    region,
    era: 'ancient_historic',
    vegetationStyle,
    waterFeature: hasRiver ? 'river' : 'none',
    skyMood: 'golden_warm',
    archaeologyMode: 'settlement_daily',
    allowedSpecies: compatible.slice(0, 16).map((s) => s.id),
  };
}

export function generateDocumentaryPlan(params: {
  rawScript: string;
  targetDurationMinutes: VideoDurationMinutes;
  environmentMode?: EnvironmentSelectionMode;
  environment: EnvironmentId;
  customEnvironmentDescription: string;
  audioTrack: AudioTrackState | null;
  activitySettings?: CharacterActivitySettings;
  overridePlanningDocument?: EnvironmentPlanningDocument | null;
}): DocumentaryPlan {
  const {
    rawScript,
    targetDurationMinutes,
    environmentMode = 'auto',
    environment,
    customEnvironmentDescription,
    audioTrack,
    activitySettings = DEFAULT_CHARACTER_ACTIVITY_SETTINGS,
    overridePlanningDocument,
  } = params;

  const normalizedActivity: CharacterActivitySettings = {
    ...DEFAULT_CHARACTER_ACTIVITY_SETTINGS,
    ...activitySettings,
    walkDurationSec: Math.max(5, Math.min(35, Math.round(activitySettings.walkDurationSec))),
    restDurationSec: Math.max(2, Math.min(600, Math.round(activitySettings.restDurationSec))),
  };

  const stats = analyzeScriptStats(rawScript);
  const effectiveDurationSec = Math.max(10, Math.round(targetDurationMinutes * 60));
  const globalCtx = analyzeFullScriptContext(rawScript);

  const manualCustomProfile =
    environment === EnvironmentId.CUSTOM_ENVIRONMENT
      ? resolveCustomEnvironmentProfile(customEnvironmentDescription)
      : undefined;

  const manualSkyWeather = resolveCalmWeatherAndTime(
    environment,
    rawScript,
    manualCustomProfile
  );

  const envMeta =
    ENVIRONMENTS.find((e) => e.id === environment) ?? ENVIRONMENTS[0];
  const worldSeed = hashSeed(
    `${environmentMode}:${environment}:${customEnvironmentDescription.trim()}:${globalCtx.primaryRegion}:${effectiveDurationSec}`
  );

  const maxSegmentsForMinLen = Math.max(1, Math.floor(effectiveDurationSec / 8));
  const desiredCount = Math.min(
    maxSegmentsForMinLen,
    Math.max(4, Math.round(effectiveDurationSec / 30))
  );
  const rawChunks = splitScriptVerbatimIntoChunks(rawScript, desiredCount);
  const segmentCount = Math.max(desiredCount, rawChunks.length);

  const actualNarrationDurationSec = audioTrack
    ? audioTrack.durationSec
    : stats.estimatedNarrationSec;

  const narrationWindowSec =
    actualNarrationDurationSec > 0
      ? Math.min(effectiveDurationSec, actualNarrationDurationSec)
      : effectiveDurationSec;

  const textChunkCount = rawChunks.filter((c) => c.trim().length > 0).length;
  const textChunkWords = rawChunks.map((c) =>
    c.trim() ? c.trim().split(/\s+/).length : 0
  );
  const totalWordsInChunks = textChunkWords.reduce((a, b) => a + b, 0);

  const segments: NarrationSegment[] = [];
  const scenes: SceneConfig[] = [];
  const planningEntries: ScenePlanningEntry[] = [];

  let cursorSec = 0;
  let prevAction: ActionMode | null = null;
  let prevRegion: WorldRegion | null = null;
  let prevBiome: Exclude<EnvironmentId, EnvironmentId.CUSTOM_ENVIRONMENT> | null = null;

  for (let i = 0; i < segmentCount; i++) {
    const text = rawChunks[i] ?? '';
    const words = textChunkWords[i] ?? 0;
    const remainingSegmentsAfter = segmentCount - 1 - i;
    const minReservedAfter = remainingSegmentsAfter * 5;
    const maxAllowedHere = Math.max(4, effectiveDurationSec - cursorSec - minReservedAfter);

    let segDurationSec: number;
    if (i === segmentCount - 1) {
      segDurationSec = Math.max(4, Math.round(effectiveDurationSec - cursorSec));
    } else if (textChunkCount > 0 && i < textChunkCount) {
      const share =
        totalWordsInChunks > 0
          ? words / totalWordsInChunks
          : 1 / textChunkCount;
      segDurationSec = Math.min(
        maxAllowedHere,
        Math.max(6, Math.round(narrationWindowSec * share))
      );
    } else {
      const remainingSegments = segmentCount - i;
      const remainingTime = Math.max(4, effectiveDurationSec - cursorSec);
      segDurationSec = Math.min(
        maxAllowedHere,
        Math.max(6, Math.round(remainingTime / remainingSegments))
      );
    }

    const startSec = cursorSec;
    const endSec = cursorSec + segDurationSec;
    cursorSec = endSec;

    const sceneId = `doc_seg_${i}_${worldSeed}`;
    const timeRangeLabel = formatTimeRange(startSec, endSec);

    if (environmentMode === 'auto') {
      const analysis = analyzeSegmentEnvironment({
        text: text || rawScript,
        segIdx: i,
        totalSegments: segmentCount,
        globalCtx,
        prevAction,
        prevRegion,
        prevBiome,
      });

      // Apply AI-refined entry overrides if user triggered /api/analyze-script refinement
      const aiOverride = overridePlanningDocument?.scenes[i];
      if (aiOverride) {
        const validatedSpecies = aiOverride.selectedAnimalSpecies
          .map((spName) => validateSpeciesId(spName, aiOverride.worldRegion ?? analysis.regionProfile.region, aiOverride.historicalEra ?? analysis.regionProfile.era))
          .filter((x): x is NonNullable<typeof x> => x !== null);
        if (validatedSpecies.length >= 2) {
          analysis.regionProfile.allowedSpecies = validatedSpecies;
        }
        analysis.regionProfile.archaeologyMode = aiOverride.settingContext ?? analysis.regionProfile.archaeologyMode;
        analysis.regionProfile.region = aiOverride.worldRegion ?? analysis.regionProfile.region;
        analysis.regionProfile.era = aiOverride.historicalEra ?? analysis.regionProfile.era;
      }

      prevAction = analysis.actionMode;
      prevRegion = analysis.regionProfile.region;
      prevBiome = analysis.customProfile.baseBiome;

      const finalEntry: ScenePlanningEntry = aiOverride
        ? {
            ...analysis.planningEntry,
            ...aiOverride,
            sceneNumber: i + 1,
            sceneId,
            narration: text,
            timeRangeLabel,
          }
        : {
            ...analysis.planningEntry,
            sceneNumber: i + 1,
            sceneId,
            narration: text,
            timeRangeLabel,
          };

      planningEntries.push(finalEntry);

      segments.push({
        index: i,
        text,
        wordCount: words,
        charCount: text.length,
        startSec,
        endSec,
        actionMode: analysis.actionMode,
        cameraFraming: analysis.cameraFraming,
      });

      scenes.push({
        id: sceneId,
        title: analysis.title,
        environment: analysis.environment,
        customProfile: analysis.customProfile,
        regionProfile: analysis.regionProfile,
        planningEntry: finalEntry,
        protagonistId: analysis.protagonistId,
        supportingCharacters: analysis.supportingCharacters,
        durationSec: segDurationSec,
        actionMode: analysis.actionMode,
        cameraFraming: analysis.cameraFraming,
        worldSeed: worldSeed + i * 7,
        expression: analysis.expression,
        gait: GaitStyle.SLOW_JOURNEY,
        prop: analysis.prop,
        walkSpeed: 0.82,
        direction: WalkDirection.RIGHT,
        timeOfDay: analysis.timeOfDay,
        weather: analysis.weather,
        weatherIntensity: analysis.weatherIntensity,
        characterScale: 1.0,
        cameraZoom: 1.0,
        naturalBlinking: true,
        hairPhysics: true,
        parchmentGrain: 0.14,
        boilEnabled: true,
        boilIntensity: 0.34,
        boilFps: 60,
        boilTarget: BoilTarget.CHARACTER_INK,
        narrationExcerpt: text,
        activitySettings: { ...normalizedActivity },
        gathering:
          analysis.targetObject !== 'none'
            ? {
                reusableActionId: 'script_landmark',
                targetObject: analysis.targetObject,
                walkDistanceUnits: 4.5,
                itemCount: 0,
              }
            : undefined,
        video3Meta: {
          protagonistId: analysis.protagonistId,
          supportingCharacters: analysis.supportingCharacters,
          biblicalLocationLabel: analysis.biblicalLocationLabel,
          scriptureReference: analysis.scriptureReference,
          accuracyBadge:
            analysis.dramatizationLevel === 'explicit_scripture'
              ? 'Explicit Scripture'
              : analysis.dramatizationLevel === 'historical_context'
                ? 'Historical Context'
                : 'Creative Dramatization',
        },
      });
    } else {
      const actionMode = selectCalmActionForSegment(
        i,
        segmentCount,
        prevAction,
        environment,
        manualCustomProfile
      );
      prevAction = actionMode;
      const cameraFraming = framingForSegment(i, actionMode);
      const regionProfile = defaultRegionProfileForManualEnv(
        environment,
        manualCustomProfile,
        manualSkyWeather.timeOfDay
      );

      const envTitle =
        environment === EnvironmentId.CUSTOM_ENVIRONMENT && manualCustomProfile
          ? manualCustomProfile.label
          : envMeta.name;

      const manualEntry: ScenePlanningEntry = {
        sceneNumber: i + 1,
        sceneId,
        narration: text,
        timeRangeLabel,
        historicalPeriod: globalCtx.detectedPeriod,
        geographicLocation: envTitle,
        selectedEnvironment: envTitle,
        terrainAndVegetation: envMeta.summary,
        selectedAnimalSpecies: (regionProfile.allowedSpecies ?? []).slice(0, 5),
        animalBehaviors: 'Calm first-century Judean and Galilean regional fauna moving naturally.',
        weatherAndLighting: `${manualSkyWeather.timeOfDay.replace(/_/g, ' ')}, ${manualSkyWeather.weather}`,
        mainCharacterActivity: actionMode.replace(/_/g, ' '),
        cameraComposition: cameraFraming.replace(/_/g, ' '),
        environmentalTransition: i === 0 ? `Establishes ${envTitle}.` : `Continues through ${envTitle}.`,
        historicalAccuracyNotes: {
          tier: 'B_scientific_reconstruction',
          documentedEvidence: globalCtx.documentedEvidenceBase,
          reconstructionNotes: [`Manual biblical backdrop selected: ${envTitle}.`],
          artisticInterpretation: ['User manually pinned this historical backdrop across scenes.'],
        },
        reasonForSelection: `User selected manual backdrop mode (${envTitle}).`,
        visualPrompt: `${envTitle} at ${manualSkyWeather.timeOfDay}, ${manualSkyWeather.weather} atmosphere.`,
        animationPrompt: `${cameraFraming.replace(/_/g, ' ')} with Jesus ${actionMode.replace(/_/g, ' ')}.`,
        settingContext: 'settlement_daily',
        worldRegion: regionProfile.region,
        historicalEra: regionProfile.era,
      };
      planningEntries.push(manualEntry);

      segments.push({
        index: i,
        text,
        wordCount: words,
        charCount: text.length,
        startSec,
        endSec,
        actionMode,
        cameraFraming,
      });

      scenes.push({
        id: sceneId,
        title: envTitle,
        environment,
        customProfile: manualCustomProfile,
        regionProfile,
        planningEntry: manualEntry,
        protagonistId: 'jesus',
        supportingCharacters: ['peter', 'john'],
        durationSec: segDurationSec,
        actionMode,
        cameraFraming,
        worldSeed,
        expression: expressionForAction(actionMode),
        gait: GaitStyle.SLOW_JOURNEY,
        prop: PropType.NONE,
        walkSpeed: 0.82,
        direction: WalkDirection.RIGHT,
        timeOfDay: manualSkyWeather.timeOfDay,
        weather: manualSkyWeather.weather,
        weatherIntensity: manualSkyWeather.weatherIntensity,
        characterScale: 1.0,
        cameraZoom: 1.0,
        naturalBlinking: true,
        hairPhysics: true,
        parchmentGrain: 0.14,
        boilEnabled: true,
        boilIntensity: 0.34,
        boilFps: 60,
        boilTarget: BoilTarget.CHARACTER_INK,
        narrationExcerpt: text,
        activitySettings: { ...normalizedActivity },
      });
    }
  }

  const planningDocument = buildPlanningDocumentFromEntries({
    globalCtx,
    entries: planningEntries,
    source: overridePlanningDocument?.summary.analysisSource ?? 'script_engine',
  });

  if (overridePlanningDocument?.summary) {
    planningDocument.summary = {
      ...planningDocument.summary,
      ...overridePlanningDocument.summary,
      analysisSource: 'gemini_ai',
    };
  }

  const primaryScene = scenes[0];

  return {
    rawScript,
    charCount: stats.charCount,
    wordCount: stats.wordCount,
    estimatedNarrationSec: stats.estimatedNarrationSec,
    targetDurationMinutes,
    effectiveDurationSec,
    environmentMode,
    environment: environmentMode === 'auto' ? (primaryScene?.environment ?? EnvironmentId.CUSTOM_ENVIRONMENT) : environment,
    customEnvironmentDescription:
      environmentMode === 'auto'
        ? globalCtx.archaeologicalSite
        : customEnvironmentDescription,
    customProfile: environmentMode === 'auto' ? primaryScene?.customProfile : manualCustomProfile,
    weather: primaryScene?.weather ?? manualSkyWeather.weather,
    timeOfDay: primaryScene?.timeOfDay ?? manualSkyWeather.timeOfDay,
    activitySettings: normalizedActivity,
    segments,
    scenes,
    planningDocument,
    generatedAtIso: new Date().toISOString(),
  };
}
