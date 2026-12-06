import {
  ActionMode,
  ContinuityWarning,
  PropType,
  SceneConfig,
  TimeOfDay,
  Video3Zone,
} from '../types/animation';

const TIME_ORDER: Record<TimeOfDay, number> = {
  [TimeOfDay.DAWN]: 0,
  [TimeOfDay.DAYLIGHT]: 1,
  [TimeOfDay.GOLDEN_HOUR]: 2,
  [TimeOfDay.DUSK]: 3,
  [TimeOfDay.FIRELIGHT]: 4,
};

export const VIDEO_3_MAX_RUNTIME_SEC_LIMIT = 1800;
export const VIDEO_4_MAX_RUNTIME_SEC_LIMIT = 1800;
export const VIDEO_5_MAX_RUNTIME_SEC_LIMIT = 1800;

const CONNECTED_ZONES: Record<Video3Zone, Video3Zone[]> = {
  campsite: ['campsite', 'woodland_trail', 'clearing', 'riverbank'],
  woodland_trail: ['campsite', 'woodland_trail', 'secluded_thicket', 'riverbank', 'clearing'],
  secluded_thicket: ['secluded_thicket', 'woodland_trail', 'clearing'],
  riverbank: ['riverbank', 'woodland_trail', 'clearing', 'campsite'],
  clearing: ['clearing', 'campsite', 'woodland_trail', 'secluded_thicket', 'riverbank'],
};

export function inferZoneForAction(action: ActionMode, fallback?: Video3Zone): Video3Zone {
  if (fallback) return fallback;
  switch (action) {
    case ActionMode.SLEEP_WAKE_SHELTER:
    case ActionMode.SLEEP_CRAMP_SHELTER:
    case ActionMode.DRY_CLOTHES_SHELTER:
    case ActionMode.GROOM_HAIR:
    case ActionMode.CARE_TEETH:
    case ActionMode.COMMUNITY_CAMPSITE:
    case ActionMode.CAVE_DEPARTURE:
    case ActionMode.CAVE_HOMECOMING:
    case ActionMode.FINAL_CAVE_RETURN:
    case ActionMode.CLOSING_REFLECTION:
    case ActionMode.PREPARE_FOOD_FIRE:
    case ActionMode.CHILDBIRTH_SUPPORT:
    case ActionMode.CARE_NEWBORN:
      return 'campsite';
    case ActionMode.SEEK_PRIVACY:
      return 'secluded_thicket';
    case ActionMode.EXAMINE_NATURAL_MATERIALS:
    case ActionMode.TWIST_FIBRES:
    case ActionMode.BURIAL_ARCHAEOLOGY:
      return 'clearing';
    case ActionMode.COLLECT_WATER:
    case ActionMode.WASH_RIVERBANK:
    case ActionMode.WASH_CLOTHES_STREAM:
      return 'riverbank';
    default:
      return 'woodland_trail';
  }
}

export function propagateContinuityState(scenes: SceneConfig[]): {
  waterFillBySceneIndex: number[];
  zoneBySceneIndex: Video3Zone[];
} {
  const waterFillBySceneIndex: number[] = [];
  const zoneBySceneIndex: Video3Zone[] = [];

  let currentWaterFill = 0.12;
  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    const zone = inferZoneForAction(s.actionMode, s.video3Meta?.zone);
    zoneBySceneIndex.push(zone);

    if (typeof s.video3Meta?.waterFillTarget === 'number') {
      currentWaterFill = Math.max(0, Math.min(1, s.video3Meta.waterFillTarget));
    } else if (s.actionMode === ActionMode.COLLECT_WATER) {
      currentWaterFill = 0.96;
    } else if (s.actionMode === ActionMode.WASH_RIVERBANK) {
      currentWaterFill = Math.max(0.88, currentWaterFill);
    }
    waterFillBySceneIndex.push(currentWaterFill);
  }

  return { waterFillBySceneIndex, zoneBySceneIndex };
}

export function validateSceneContinuity(scenes: SceneConfig[]): ContinuityWarning[] {
  const warnings: ContinuityWarning[] = [];
  if (scenes.length === 0) return warnings;

  const totalRuntimeSec = scenes.reduce((acc, s) => acc + Math.max(1, s.durationSec), 0);
  if (totalRuntimeSec > VIDEO_5_MAX_RUNTIME_SEC_LIMIT) {
    const mins = Math.floor(totalRuntimeSec / 60);
    const secs = Math.round(totalRuntimeSec % 60);
    warnings.push({
      id: 'cw_runtime_limit',
      severity: 'warning',
      sceneIndex: 0,
      sceneId: scenes[0].id,
      code: 'RUNTIME_OVER_LIMIT',
      message: `Total scene runtime is ${mins}:${String(secs).padStart(2, '0')}, exceeding the 30:00 maximum long-form episode window by ${Math.round(totalRuntimeSec - VIDEO_5_MAX_RUNTIME_SEC_LIMIT)}s.`,
      autoFixLabel: 'Fit to 18:00',
    });
  }

  let prevTimeOrder = TIME_ORDER[scenes[0].timeOfDay] ?? 0;
  let prevZone = inferZoneForAction(scenes[0].actionMode, scenes[0].video3Meta?.zone);

  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const zone = inferZoneForAction(scene.actionMode, scene.video3Meta?.zone);
    const timeOrd = TIME_ORDER[scene.timeOfDay] ?? 1;

    // 1. Check geographic zone adjacency along 1st-century Judean/Galilean roads
    if (i > 0 && !CONNECTED_ZONES[prevZone].includes(zone)) {
      warnings.push({
        id: `cw_zone_${scene.id}`,
        severity: 'info',
        sceneIndex: i,
        sceneId: scene.id,
        code: 'ZONE_JUMP',
        message: `Scene ${i + 1} shifts location sharply from ${prevZone.replace('_', ' ')} to ${zone.replace('_', ' ')}. Consider a short walking road beat.`,
        autoFixLabel: 'Route via trail',
      });
    }

    // 2. Historical anachronism check (guard against modern Israel / anachronistic props)
    const noteText = `${scene.title} ${scene.narrationExcerpt ?? ''} ${scene.video3Meta?.shotNote ?? ''}`.toLowerCase();
    if (/\b(modern israel|tel aviv|highway|smartphone|concrete skyscraper|electricity)\b/.test(noteText)) {
      warnings.push({
        id: `cw_hist_${scene.id}`,
        severity: 'warning',
        sceneIndex: i,
        sceneId: scene.id,
        code: 'HISTORICAL_GUARDRAIL',
        message: `Scene ${i + 1} references modern elements — keep visual storytelling strictly inside the ancient first-century biblical world.`,
      });
    }

    // 3. Scene pacing sanity
    if (scene.durationSec < 5) {
      warnings.push({
        id: `cw_dur_${scene.id}`,
        severity: 'info',
        sceneIndex: i,
        sceneId: scene.id,
        code: 'SHORT_DURATION',
        message: `Scene ${i + 1} is only ${scene.durationSec}s; biblical story beats breathe better at 6s+.`,
        autoFixLabel: 'Set to 8s',
      });
    }

    // 4. Time-of-day chronological progression hint (skip resurrection dawn transition at finale)
    const isResurrectionDawn =
      scene.gathering?.targetObject === 'empty_tomb' && scene.timeOfDay === TimeOfDay.DAWN;
    if (!isResurrectionDawn && timeOrd < prevTimeOrder && i > 0) {
      warnings.push({
        id: `cw_time_${scene.id}`,
        severity: 'info',
        sceneIndex: i,
        sceneId: scene.id,
        code: 'TIME_REGRESSION',
        message: `Scene ${i + 1} shifts lighting back to ${scene.timeOfDay.replace('_', ' ')} after ${scenes[i - 1].timeOfDay.replace('_', ' ')} (ensure a new day is intended in narration).`,
      });
    }

    // Suppress unused PropType warning if none
    if (scene.prop === PropType.SPEAR && (scene.protagonistId ?? 'jesus') === 'jesus') {
      warnings.push({
        id: `cw_jesus_prop_${scene.id}`,
        severity: 'warning',
        sceneIndex: i,
        sceneId: scene.id,
        code: 'PROTAGONIST_PROP_MISMATCH',
        message: `Scene ${i + 1} equips a spear while Jesus is protagonist — switch prop to None, Shepherd Staff, Scroll, or Olive Branch.`,
      });
    }

    prevZone = zone;
    prevTimeOrder = isResurrectionDawn ? 0 : Math.max(prevTimeOrder, timeOrd);
  }

  return warnings;
}
