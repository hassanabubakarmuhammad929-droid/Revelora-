/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionMode,
  AudioTrackState,
  CameraFraming,
  CharacterActivitySettings,
  ComposerSceneStep,
  ContinuityWarning,
  DocumentaryPlan,
  EnvironmentId,
  EnvironmentPlanningDocument,
  EnvironmentSelectionMode,
  FacialExpression,
  OverlayConfig,
  ProjectVersionSnapshot,
  PropType,
  ReusableActionPreset,
  SoundDesignConfig,
  SrtCue,
  StudioWorkflowMode,
  TimeOfDay,
  Video3Zone,
  VideoDurationMinutes,
} from './types/animation';
import { DEFAULT_CHARACTER_ACTIVITY_SETTINGS } from './data/presets';
import { generateDocumentaryPlan } from './engine/scriptPlanner';
import {
  VIDEO_2_DEFAULT_STEPS,
  VIDEO_3_DEFAULT_NARRATION,
  VIDEO_3_DEFAULT_STEPS,
  VIDEO_3_MAX_RUNTIME_SEC,
  VIDEO_3_TARGET_RUNTIME_SEC,
  VIDEO_4_DEFAULT_NARRATION,
  VIDEO_4_DEFAULT_STEPS,
  VIDEO_4_MAX_RUNTIME_SEC,
  VIDEO_4_TARGET_RUNTIME_SEC,
  VIDEO_5_DEFAULT_NARRATION,
  VIDEO_5_DEFAULT_STEPS,
  VIDEO_5_MAX_RUNTIME_SEC,
  VIDEO_5_TARGET_RUNTIME_SEC,
  buildVideo2GatheringPlan,
  buildVideo3NoToiletsPlan,
  buildVideo4PeriodPlan,
  buildVideo5PregnancyPlan,
  composerStepsToPlan,
  deleteCustomActionPreset,
  fitVideo3StepsToTargetDuration,
  fitVideo4StepsToTargetDuration,
  fitVideo5StepsToTargetDuration,
  loadActionLibrary,
  saveCustomActionPreset,
  syncNarrationTextToVideo3Steps,
  syncNarrationTextToVideo4Steps,
  syncNarrationTextToVideo5Steps,
  syncSrtCuesToVideo5Steps,
} from './engine/actionLibrary';
import { parseSrtContent } from './engine/video5Renderer';
import {
  inferZoneForAction,
  validateSceneContinuity,
} from './engine/continuityEngine';
import { resolveTimelineAtTime } from './engine/environmentRenderer';
import { decodeNarrationAudio } from './engine/videoExporter';
import {
  DEFAULT_SOUND_DESIGN_CONFIG,
  LiveSoundscapeController,
} from './engine/soundscapeEngine';
import { Header, StudioModal } from './components/Header';
import { StudioSetupPanel } from './components/StudioSetupPanel';
import { StageViewport } from './components/StageViewport';
import { Modals } from './components/Modals';
import reveloraTeaserImg from './assets/images/revelora_teaser_thumbnail_1796551978638.jpg';

const END_SCREEN_THUMBNAIL_SRC = reveloraTeaserImg;
const END_SCREEN_TEASER_TITLE = 'Jesus of Nazareth: From Galilee to the Empty Tomb';

const DEFAULT_OVERLAY: OverlayConfig = {
  vignetteStrength: 0.22,
  showChannelTitle: true,
  showSubscribeButton: true,
  endScreenThumbnailSrc: END_SCREEN_THUMBNAIL_SRC,
  endScreenTeaserTitle: END_SCREEN_TEASER_TITLE,
};

const PROJECT_HISTORY_STORAGE_KEY = 'revelora_project_history_v1';

function loadProjectSnapshots(): ProjectVersionSnapshot[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(PROJECT_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ProjectVersionSnapshot[];
    return Array.isArray(parsed)
      ? parsed.filter((item) => item && typeof item.id === 'string')
      : [];
  } catch {
    return [];
  }
}

function persistProjectSnapshots(snapshots: ProjectVersionSnapshot[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      PROJECT_HISTORY_STORAGE_KEY,
      JSON.stringify(snapshots.slice(0, 20))
    );
  } catch {
    // Ignore storage quota issues cleanly
  }
}

const FRAMING_CYCLE: CameraFraming[] = [
  'gentle_tracking',
  'closer_character',
  'wide_establishing',
  'over_shoulder',
  'side_view',
  'pull_back_reveal',
  'camera_orbit',
];

export default function App() {
  const [rawScript, setRawScript] = useState<string>('');
  const [targetDurationMinutes, setTargetDurationMinutes] =
    useState<VideoDurationMinutes>(15);
  const [environmentMode, setEnvironmentMode] =
    useState<EnvironmentSelectionMode>('auto');
  const [environment, setEnvironment] = useState<EnvironmentId>(
    EnvironmentId.GRASSLANDS
  );
  const [customEnvironmentDescription, setCustomEnvironmentDescription] =
    useState<string>('');
  const [activitySettings, setActivitySettings] =
    useState<CharacterActivitySettings>(() => ({
      ...DEFAULT_CHARACTER_ACTIVITY_SETTINGS,
    }));

  const [aiOverridePlan, setAiOverridePlan] =
    useState<EnvironmentPlanningDocument | null>(null);
  const [aiRefining, setAiRefining] = useState(false);
  const [aiRefineError, setAiRefineError] = useState<string | null>(null);

  const [audioTrack, setAudioTrack] = useState<AudioTrackState | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [soundConfig, setSoundConfig] = useState<SoundDesignConfig>(
    DEFAULT_SOUND_DESIGN_CONFIG
  );

  const [workflowMode, setWorkflowMode] =
    useState<StudioWorkflowMode>('video5_pregnancy');
  const [video5Steps, setVideo5Steps] = useState<ComposerSceneStep[]>(() => [
    ...VIDEO_5_DEFAULT_STEPS,
  ]);
  const [video5Narration, setVideo5Narration] = useState<string>(
    VIDEO_5_DEFAULT_NARRATION
  );
  const [srtCues, setSrtCues] = useState<SrtCue[]>([]);
  const [srtFileName, setSrtFileName] = useState<string | null>(null);
  const [video4Steps, setVideo4Steps] = useState<ComposerSceneStep[]>(() => [
    ...VIDEO_4_DEFAULT_STEPS,
  ]);
  const [video4Narration, setVideo4Narration] = useState<string>(
    VIDEO_4_DEFAULT_NARRATION
  );
  const [video3Steps, setVideo3Steps] = useState<ComposerSceneStep[]>(() => [
    ...VIDEO_3_DEFAULT_STEPS,
  ]);
  const [video3Narration, setVideo3Narration] = useState<string>(
    VIDEO_3_DEFAULT_NARRATION
  );
  const [selectedShotIndex, setSelectedShotIndex] = useState<number>(0);
  const [regeneratingShotIndex, setRegeneratingShotIndex] = useState<number | null>(
    null
  );

  const [composerSteps, setComposerSteps] = useState<ComposerSceneStep[]>(() => [
    ...VIDEO_2_DEFAULT_STEPS,
  ]);
  const [actionPresets, setActionPresets] = useState<ReusableActionPreset[]>(() =>
    loadActionLibrary()
  );
  const [projectSnapshots, setProjectSnapshots] = useState<ProjectVersionSnapshot[]>(
    () => loadProjectSnapshots()
  );

  const [plan, setPlan] = useState<DocumentaryPlan>(() =>
    buildVideo5PregnancyPlan()
  );
  const [hasGenerated, setHasGenerated] = useState(true);
  const [autoStartExport, setAutoStartExport] = useState(false);

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [activeModal, setActiveModal] = useState<StudioModal>('none');

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const soundscapeRef = useRef<LiveSoundscapeController | null>(null);
  const lastFrameTimeRef = useRef<number | null>(null);

  const scenes = plan.scenes;
  const totalDuration = useMemo(
    () => scenes.reduce((acc, s) => acc + s.durationSec, 0),
    [scenes]
  );

  const activeScene = useMemo(
    () => resolveTimelineAtTime(scenes, currentTime).activeScene,
    [scenes, currentTime]
  );

  const continuityWarnings = useMemo(
    () => validateSceneContinuity(scenes),
    [scenes]
  );

  // Main 60fps animation clock (pauses cleanly when a modal is open or playback finishes)
  useEffect(() => {
    if (!isPlaying || activeModal !== 'none') {
      lastFrameTimeRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (lastFrameTimeRef.current !== null) {
        const dt = Math.min(0.1, (now - lastFrameTimeRef.current) / 1000);
        setCurrentTime((prev) => {
          if (totalDuration <= 0) return 0;
          return Math.min(totalDuration, prev + dt);
        });
      }
      lastFrameTimeRef.current = now;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, activeModal, totalDuration]);

  useEffect(() => {
    if (isPlaying && totalDuration > 0 && currentTime >= totalDuration) {
      setIsPlaying(false);
    }
  }, [isPlaying, currentTime, totalDuration]);

  // Synchronized live biblical ambient & environmental audio bed
  useEffect(() => {
    if (!soundscapeRef.current) {
      soundscapeRef.current = new LiveSoundscapeController();
    }
    soundscapeRef.current.update({
      scenes,
      currentTimeSec: currentTime,
      isPlaying: isPlaying && activeModal === 'none',
      isMuted,
      audioTrack,
      soundConfig,
    });
  }, [scenes, currentTime, isPlaying, activeModal, isMuted, audioTrack, soundConfig]);

  useEffect(() => {
    return () => {
      soundscapeRef.current?.dispose();
      soundscapeRef.current = null;
    };
  }, []);

  const latestAudioUrlRef = useRef<string | null>(null);
  useEffect(() => {
    latestAudioUrlRef.current = audioTrack?.objectUrl ?? null;
  }, [audioTrack]);

  useEffect(() => {
    return () => {
      if (latestAudioUrlRef.current) {
        URL.revokeObjectURL(latestAudioUrlRef.current);
      }
    };
  }, []);

  // Sync optional uploaded narration audio WITHOUT looping or stretching
  useEffect(() => {
    const audio = audioElRef.current;
    if (!audio || !audioTrack) return;
    audio.muted = isMuted;
    const withinNarration =
      audioTrack.durationSec > 0 && currentTime < audioTrack.durationSec;

    if (isPlaying && activeModal === 'none' && withinNarration) {
      if (Math.abs(audio.currentTime - currentTime) > 0.35) {
        audio.currentTime = currentTime;
      }
      if (audio.paused) {
        audio.play().catch(() => {});
      }
    } else if (!audio.paused) {
      audio.pause();
    }
  }, [isPlaying, activeModal, audioTrack, isMuted, currentTime]);

  // Spacebar play/pause shortcut when not typing in script or custom environment fields
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space' && activeModal === 'none') {
        e.preventDefault();
        setIsPlaying((p) => {
          if (!p && currentTime >= totalDuration) {
            setCurrentTime(0);
          }
          return !p;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal, currentTime, totalDuration]);

  const handleSeek = useCallback(
    (time: number) => {
      const clamped = Math.max(0, Math.min(totalDuration, time));
      setCurrentTime(clamped);
      if (audioElRef.current && audioTrack) {
        audioElRef.current.currentTime = Math.min(clamped, audioTrack.durationSec);
      }
    },
    [totalDuration, audioTrack]
  );

  const handleScriptChange = useCallback(
    (nextScript: string) => {
      setRawScript(nextScript);
      setAiOverridePlan(null);
      setAiRefineError(null);
      if (environmentMode === 'auto') {
        const nextPlan = generateDocumentaryPlan({
          rawScript: nextScript,
          targetDurationMinutes,
          environmentMode: 'auto',
          environment,
          customEnvironmentDescription,
          audioTrack,
          activitySettings,
          overridePlanningDocument: null,
        });
        setPlan(nextPlan);
      }
    },
    [
      environmentMode,
      targetDurationMinutes,
      environment,
      customEnvironmentDescription,
      audioTrack,
      activitySettings,
    ]
  );

  const handleSelectAutoEnvironment = useCallback(() => {
    setEnvironmentMode('auto');
    setAiRefineError(null);
    const nextPlan = generateDocumentaryPlan({
      rawScript,
      targetDurationMinutes,
      environmentMode: 'auto',
      environment,
      customEnvironmentDescription,
      audioTrack,
      activitySettings,
      overridePlanningDocument: aiOverridePlan,
    });
    setPlan(nextPlan);
    setCurrentTime(0);
  }, [
    rawScript,
    targetDurationMinutes,
    environment,
    customEnvironmentDescription,
    audioTrack,
    activitySettings,
    aiOverridePlan,
  ]);

  // Manual biome override
  const handleSelectEnvironment = useCallback(
    (nextEnv: EnvironmentId) => {
      setEnvironmentMode('manual');
      setEnvironment(nextEnv);
      const nextPlan = generateDocumentaryPlan({
        rawScript,
        targetDurationMinutes,
        environmentMode: 'manual',
        environment: nextEnv,
        customEnvironmentDescription,
        audioTrack,
        activitySettings,
        overridePlanningDocument: null,
      });
      setPlan(nextPlan);
      setCurrentTime(0);
    },
    [
      rawScript,
      targetDurationMinutes,
      customEnvironmentDescription,
      audioTrack,
      activitySettings,
    ]
  );

  const handleCustomEnvironmentChange = useCallback(
    (nextDesc: string) => {
      setCustomEnvironmentDescription(nextDesc);
      if (
        environmentMode === 'manual' &&
        environment === EnvironmentId.CUSTOM_ENVIRONMENT
      ) {
        const nextPlan = generateDocumentaryPlan({
          rawScript,
          targetDurationMinutes,
          environmentMode: 'manual',
          environment: EnvironmentId.CUSTOM_ENVIRONMENT,
          customEnvironmentDescription: nextDesc,
          audioTrack,
          activitySettings,
          overridePlanningDocument: null,
        });
        setPlan(nextPlan);
      }
    },
    [
      environmentMode,
      environment,
      rawScript,
      targetDurationMinutes,
      audioTrack,
      activitySettings,
    ]
  );

  const handleDurationChange = useCallback(
    (mins: VideoDurationMinutes) => {
      setTargetDurationMinutes(mins);
      setAiOverridePlan(null);
      const nextPlan = generateDocumentaryPlan({
        rawScript,
        targetDurationMinutes: mins,
        environmentMode,
        environment,
        customEnvironmentDescription,
        audioTrack,
        activitySettings,
        overridePlanningDocument: null,
      });
      setPlan(nextPlan);
      setCurrentTime(0);
    },
    [
      rawScript,
      environmentMode,
      environment,
      customEnvironmentDescription,
      audioTrack,
      activitySettings,
    ]
  );

  const handleActivitySettingsChange = useCallback(
    (nextSettings: CharacterActivitySettings) => {
      setActivitySettings(nextSettings);
      const nextPlan = generateDocumentaryPlan({
        rawScript,
        targetDurationMinutes,
        environmentMode,
        environment,
        customEnvironmentDescription,
        audioTrack,
        activitySettings: nextSettings,
        overridePlanningDocument:
          environmentMode === 'auto' ? aiOverridePlan : null,
      });
      setPlan(nextPlan);
    },
    [
      rawScript,
      targetDurationMinutes,
      environmentMode,
      environment,
      customEnvironmentDescription,
      audioTrack,
      aiOverridePlan,
    ]
  );

  const handleRefineWithAi = useCallback(async () => {
    if (!rawScript.trim() || aiRefining) return;
    setAiRefining(true);
    setAiRefineError(null);

    try {
      const basePlan = generateDocumentaryPlan({
        rawScript,
        targetDurationMinutes,
        environmentMode: 'auto',
        environment,
        customEnvironmentDescription,
        audioTrack,
        activitySettings,
      });

      const response = await fetch('/api/analyze-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawScript,
          segments: basePlan.planningDocument.scenes.map((s) => ({
            sceneNumber: s.sceneNumber,
            sceneId: s.sceneId,
            timeRangeLabel: s.timeRangeLabel,
            narration: s.narration,
          })),
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        planningDocument?: EnvironmentPlanningDocument;
        error?: string;
      };

      if (!response.ok || !data.planningDocument) {
        throw new Error(
          data.error ||
            'Gemini AI script refinement failed. Please check your configuration.'
        );
      }

      setEnvironmentMode('auto');
      setAiOverridePlan(data.planningDocument);
      const refinedPlan = generateDocumentaryPlan({
        rawScript,
        targetDurationMinutes,
        environmentMode: 'auto',
        environment,
        customEnvironmentDescription,
        audioTrack,
        activitySettings,
        overridePlanningDocument: data.planningDocument,
      });
      setPlan(refinedPlan);
      setCurrentTime(0);
    } catch (err) {
      setAiRefineError(
        err instanceof Error
          ? err.message
          : 'Unable to refine script with Gemini AI right now.'
      );
    } finally {
      setAiRefining(false);
    }
  }, [
    rawScript,
    aiRefining,
    targetDurationMinutes,
    environment,
    customEnvironmentDescription,
    audioTrack,
    activitySettings,
  ]);

  const handleWorkflowModeChange = useCallback(
    (nextMode: StudioWorkflowMode) => {
      setWorkflowMode(nextMode);
      setSelectedShotIndex(0);
      if (nextMode === 'video5_pregnancy') {
        setPlan(buildVideo5PregnancyPlan({ steps: video5Steps }));
      } else if (nextMode === 'video4_period') {
        setPlan(buildVideo4PeriodPlan({ steps: video4Steps }));
      } else if (nextMode === 'video3_hygiene') {
        setPlan(buildVideo3NoToiletsPlan({ steps: video3Steps }));
      } else if (nextMode === 'video2_gathering') {
        setPlan(buildVideo2GatheringPlan());
      } else if (nextMode === 'action_composer') {
        setPlan(composerStepsToPlan(composerSteps));
      } else {
        setPlan(
          generateDocumentaryPlan({
            rawScript,
            targetDurationMinutes,
            environmentMode,
            environment,
            customEnvironmentDescription,
            audioTrack,
            activitySettings,
            overridePlanningDocument:
              environmentMode === 'auto' ? aiOverridePlan : null,
          })
        );
      }
      setCurrentTime(0);
    },
    [
      video5Steps,
      video4Steps,
      video3Steps,
      composerSteps,
      rawScript,
      targetDurationMinutes,
      environmentMode,
      environment,
      customEnvironmentDescription,
      audioTrack,
      activitySettings,
      aiOverridePlan,
    ]
  );

  const handleVideo5StepsChange = useCallback((nextSteps: ComposerSceneStep[]) => {
    setVideo5Steps(nextSteps);
    setPlan(buildVideo5PregnancyPlan({ steps: nextSteps }));
  }, []);

  const handleSyncVideo5Narration = useCallback(() => {
    const synced = syncNarrationTextToVideo5Steps(
      video5Narration,
      video5Steps,
      audioTrack?.durationSec
    );
    setVideo5Steps(synced);
    setPlan(buildVideo5PregnancyPlan({ steps: synced }));
  }, [video5Narration, video5Steps, audioTrack]);

  const handleFitVideo5Runtime = useCallback(
    (targetSec?: number) => {
      const fitted = fitVideo5StepsToTargetDuration(
        video5Steps,
        targetSec ?? VIDEO_5_TARGET_RUNTIME_SEC
      );
      setVideo5Steps(fitted);
      setPlan(buildVideo5PregnancyPlan({ steps: fitted }));
    },
    [video5Steps]
  );

  const handleLoadVideo5Episode = useCallback(() => {
    const resetSteps = [...VIDEO_5_DEFAULT_STEPS];
    setVideo5Steps(resetSteps);
    setVideo5Narration(VIDEO_5_DEFAULT_NARRATION);
    setSrtCues([]);
    setSrtFileName(null);
    setSelectedShotIndex(0);
    setPlan(buildVideo5PregnancyPlan({ steps: resetSteps }));
    handleSeek(0);
  }, [handleSeek]);

  const handleEditVideo5InComposer = useCallback(() => {
    const cloned = video5Steps.map((st) => ({ ...st }));
    setComposerSteps(cloned);
    setWorkflowMode('action_composer');
    setPlan(
      composerStepsToPlan(cloned, {
        title: 'Life of Jesus — Custom Episode Composer Edit',
        detectedPeriod: 'First-Century CE (c. 4 BCE – 33 CE)',
        primaryRegion: 'First-Century Galilee, Judea & Jerusalem',
        archaeologicalSite: 'REVELORA — Life of Jesus Action Composer Timeline',
      })
    );
    handleSeek(0);
  }, [video5Steps, handleSeek]);

  const handleUploadSrt = useCallback(
    (rawText: string, fileName: string) => {
      const parsed = parseSrtContent(rawText);
      if (parsed.length === 0) return;
      setSrtCues(parsed);
      setSrtFileName(fileName);
      const synced = syncSrtCuesToVideo5Steps(
        parsed,
        video5Steps,
        audioTrack?.durationSec
      );
      setVideo5Steps(synced);
      setVideo5Narration(parsed.map((c) => c.text).join('\n'));
      if (workflowMode === 'video5_pregnancy') {
        setPlan(buildVideo5PregnancyPlan({ steps: synced }));
      }
      handleSeek(0);
    },
    [video5Steps, audioTrack, workflowMode, handleSeek]
  );

  const handleClearSrt = useCallback(() => {
    setSrtCues([]);
    setSrtFileName(null);
  }, []);

  const handleSyncSrtToBeats = useCallback(() => {
    if (srtCues.length === 0) return;
    const synced = syncSrtCuesToVideo5Steps(
      srtCues,
      video5Steps,
      audioTrack?.durationSec
    );
    setVideo5Steps(synced);
    setPlan(buildVideo5PregnancyPlan({ steps: synced }));
  }, [srtCues, video5Steps, audioTrack]);

  const handleVideo4StepsChange = useCallback((nextSteps: ComposerSceneStep[]) => {
    setVideo4Steps(nextSteps);
    setPlan(buildVideo4PeriodPlan({ steps: nextSteps }));
  }, []);

  const handleSyncVideo4Narration = useCallback(() => {
    const synced = syncNarrationTextToVideo4Steps(
      video4Narration,
      video4Steps,
      audioTrack?.durationSec
    );
    setVideo4Steps(synced);
    setPlan(buildVideo4PeriodPlan({ steps: synced }));
  }, [video4Narration, video4Steps, audioTrack]);

  const handleFitVideo4Runtime = useCallback(
    (targetSec?: number) => {
      const fitted = fitVideo4StepsToTargetDuration(
        video4Steps,
        targetSec ?? VIDEO_4_TARGET_RUNTIME_SEC
      );
      setVideo4Steps(fitted);
      setPlan(buildVideo4PeriodPlan({ steps: fitted }));
    },
    [video4Steps]
  );

  const handleLoadVideo4Episode = useCallback(() => {
    const resetSteps = [...VIDEO_4_DEFAULT_STEPS];
    setVideo4Steps(resetSteps);
    setVideo4Narration(VIDEO_4_DEFAULT_NARRATION);
    setSelectedShotIndex(0);
    setPlan(buildVideo4PeriodPlan({ steps: resetSteps }));
    handleSeek(0);
  }, [handleSeek]);

  const handleEditVideo4InComposer = useCallback(() => {
    const cloned = video4Steps.map((st) => ({ ...st }));
    setComposerSteps(cloned);
    setWorkflowMode('action_composer');
    setPlan(
      composerStepsToPlan(cloned, {
        title: 'Miracles of Galilee — Custom Composer Edit',
        detectedPeriod: 'First-Century CE (Galilean Ministry)',
        primaryRegion: 'Sea of Galilee, Capernaum, Cana & Bethany',
        archaeologicalSite: 'REVELORA — Miracles Composer Timeline',
      })
    );
    handleSeek(0);
  }, [video4Steps, handleSeek]);

  const handleVideo3StepsChange = useCallback((nextSteps: ComposerSceneStep[]) => {
    setVideo3Steps(nextSteps);
    setPlan(buildVideo3NoToiletsPlan({ steps: nextSteps }));
  }, []);

  const handleSyncVideo3Narration = useCallback(() => {
    const synced = syncNarrationTextToVideo3Steps(
      video3Narration,
      video3Steps,
      audioTrack?.durationSec
    );
    setVideo3Steps(synced);
    setPlan(buildVideo3NoToiletsPlan({ steps: synced }));
  }, [video3Narration, video3Steps, audioTrack]);

  const handleFitVideo3Runtime = useCallback(
    (targetSec?: number) => {
      const fitted = fitVideo3StepsToTargetDuration(
        video3Steps,
        targetSec ?? VIDEO_3_TARGET_RUNTIME_SEC
      );
      setVideo3Steps(fitted);
      setPlan(buildVideo3NoToiletsPlan({ steps: fitted }));
    },
    [video3Steps]
  );

  const handleLoadVideo3Episode = useCallback(() => {
    const resetSteps = [...VIDEO_3_DEFAULT_STEPS];
    setVideo3Steps(resetSteps);
    setVideo3Narration(VIDEO_3_DEFAULT_NARRATION);
    setSelectedShotIndex(0);
    setPlan(buildVideo3NoToiletsPlan({ steps: resetSteps }));
    handleSeek(0);
  }, [handleSeek]);

  const handleEditVideo3InComposer = useCallback(() => {
    const cloned = video3Steps.map((st) => ({ ...st }));
    setComposerSteps(cloned);
    setWorkflowMode('action_composer');
    setPlan(
      composerStepsToPlan(cloned, {
        title: 'Jerusalem & Upper Room — Custom Composer Edit',
        detectedPeriod: 'First-Century CE (Passion & Resurrection Week)',
        primaryRegion: 'Jerusalem Second Temple, Gethsemane, Golgotha & Garden Tomb',
        archaeologicalSite: 'REVELORA — Jerusalem Composer Timeline',
      })
    );
    handleSeek(0);
  }, [video3Steps, handleSeek]);

  const handleRegenerateShot = useCallback(
    async (idx: number, guidance?: string) => {
      const isV5 = workflowMode === 'video5_pregnancy';
      const isV4 = workflowMode === 'video4_period';
      const activeSteps = isV5 ? video5Steps : isV4 ? video4Steps : video3Steps;
      const target = activeSteps[idx];
      if (!target) return;
      setRegeneratingShotIndex(idx);

      const applyEpisodeSteps = (nextSteps: ComposerSceneStep[]) => {
        if (isV5) {
          setVideo5Steps(nextSteps);
          setPlan(buildVideo5PregnancyPlan({ steps: nextSteps }));
        } else if (isV4) {
          setVideo4Steps(nextSteps);
          setPlan(buildVideo4PeriodPlan({ steps: nextSteps }));
        } else {
          setVideo3Steps(nextSteps);
          setPlan(buildVideo3NoToiletsPlan({ steps: nextSteps }));
        }
      };

      const currentZone = inferZoneForAction(
        target.actionMode,
        target.video3Meta?.zone
      );

      try {
        const response = await fetch('/api/regenerate-scene', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: target.title,
            narration: target.narrationExcerpt ?? '',
            guidance: guidance ?? '',
            actionMode: target.actionMode,
            zone: currentZone,
            timeOfDay: target.timeOfDay ?? TimeOfDay.DAYLIGHT,
          }),
        });

        const payload = (await response.json().catch(() => ({}))) as {
          regeneratedScene?: {
            title?: string;
            actionMode?: ActionMode;
            expression?: FacialExpression;
            cameraFraming?: CameraFraming;
            prop?: PropType;
            zone?: Video3Zone;
            timeOfDay?: TimeOfDay;
            shotNote?: string;
            cameraAngleNote?: string;
          };
        };

        if (response.ok && payload.regeneratedScene) {
          const reg = payload.regeneratedScene;
          const nextSteps = activeSteps.map((st, i) =>
            i === idx
              ? {
                  ...st,
                  title: reg.title || st.title,
                  actionMode: reg.actionMode || st.actionMode,
                  expression: reg.expression || st.expression,
                  cameraFraming: reg.cameraFraming || st.cameraFraming,
                  prop: reg.prop || st.prop,
                  timeOfDay: reg.timeOfDay || st.timeOfDay,
                  video3Meta: {
                    ...st.video3Meta,
                    zone: reg.zone || currentZone,
                    shotNote: reg.shotNote || st.video3Meta?.shotNote,
                    cameraAngleNote:
                      reg.cameraAngleNote || st.video3Meta?.cameraAngleNote,
                  },
                }
              : st
          );
          applyEpisodeSteps(nextSteps);
          return;
        }
      } catch {
        // Fall back seamlessly to local deterministic shot polish
      } finally {
        setRegeneratingShotIndex(null);
      }

      const framingIdx = FRAMING_CYCLE.indexOf(target.cameraFraming);
      const nextFraming =
        FRAMING_CYCLE[(framingIdx >= 0 ? framingIdx + 1 : idx) % FRAMING_CYCLE.length];
      const nextNote = guidance?.trim()
        ? `${target.video3Meta?.shotNote ? `${target.video3Meta.shotNote} ` : ''}Refined framing: ${guidance.trim().slice(0, 140)}.`
        : target.video3Meta?.shotNote ||
          'Refined camera composition preserving documentary continuity.';

      const polishedSteps = activeSteps.map((st, i) =>
        i === idx
          ? {
              ...st,
              cameraFraming: nextFraming,
              video3Meta: {
                ...st.video3Meta,
                zone: currentZone,
                shotNote: nextNote,
              },
            }
          : st
      );
      applyEpisodeSteps(polishedSteps);
    },
    [workflowMode, video5Steps, video4Steps, video3Steps]
  );

  const handleFixContinuityWarning = useCallback(
    (warning: ContinuityWarning) => {
      const isV5 = workflowMode === 'video5_pregnancy';
      const isV4 = workflowMode === 'video4_period';
      if (warning.code === 'RUNTIME_OVER_LIMIT') {
        if (isV5) {
          const fitted = fitVideo5StepsToTargetDuration(
            video5Steps,
            VIDEO_5_TARGET_RUNTIME_SEC
          );
          setVideo5Steps(fitted);
          setPlan(buildVideo5PregnancyPlan({ steps: fitted }));
        } else if (isV4) {
          const fitted = fitVideo4StepsToTargetDuration(
            video4Steps,
            VIDEO_4_TARGET_RUNTIME_SEC
          );
          setVideo4Steps(fitted);
          setPlan(buildVideo4PeriodPlan({ steps: fitted }));
        } else {
          const fitted = fitVideo3StepsToTargetDuration(
            video3Steps,
            VIDEO_3_TARGET_RUNTIME_SEC
          );
          setVideo3Steps(fitted);
          setPlan(buildVideo3NoToiletsPlan({ steps: fitted }));
        }
        return;
      }

      const activeSteps = isV5 ? video5Steps : isV4 ? video4Steps : video3Steps;
      const idx = warning.sceneIndex;
      if (idx < 0 || idx >= activeSteps.length) return;

      const nextSteps = activeSteps.map((st, i) => {
        if (i !== idx) return st;
        const prev = i > 0 ? activeSteps[i - 1] : undefined;
        switch (warning.code) {
          case 'ZONE_JUMP':
            return {
              ...st,
              video3Meta: {
                ...st.video3Meta,
                zone: 'woodland_trail' as Video3Zone,
              },
            };
          case 'TIME_REGRESSION':
            return {
              ...st,
              timeOfDay: prev?.timeOfDay ?? TimeOfDay.DAYLIGHT,
            };
          case 'PROTAGONIST_PROP_MISMATCH':
            return {
              ...st,
              prop: PropType.NONE,
            };
          case 'SHORT_DURATION':
            return {
              ...st,
              durationSec: Math.max(8, st.durationSec),
            };
          case 'HISTORICAL_GUARDRAIL':
            return {
              ...st,
              environment: EnvironmentId.GRASSLANDS,
            };
          default:
            return st;
        }
      });

      if (isV5) {
        setVideo5Steps(nextSteps);
        setPlan(buildVideo5PregnancyPlan({ steps: nextSteps }));
      } else if (isV4) {
        setVideo4Steps(nextSteps);
        setPlan(buildVideo4PeriodPlan({ steps: nextSteps }));
      } else {
        setVideo3Steps(nextSteps);
        setPlan(buildVideo3NoToiletsPlan({ steps: nextSteps }));
      }
    },
    [workflowMode, video5Steps, video4Steps, video3Steps]
  );

  const handleSaveSnapshot = useCallback(
    (name: string) => {
      const snap: ProjectVersionSnapshot = {
        id: `snap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim() || `Cut ${projectSnapshots.length + 1}`,
        createdAtIso: new Date().toISOString(),
        workflowMode,
        sceneCount: scenes.length,
        totalDurationSec: totalDuration,
        rawScript:
          workflowMode === 'video5_pregnancy'
            ? video5Narration
            : workflowMode === 'video4_period'
              ? video4Narration
              : workflowMode === 'video3_hygiene'
                ? video3Narration
                : rawScript,
        scenes: scenes.map((s) => ({ ...s })),
        composerSteps: (workflowMode === 'video5_pregnancy'
          ? video5Steps
          : workflowMode === 'video4_period'
            ? video4Steps
            : workflowMode === 'video3_hygiene'
              ? video3Steps
              : composerSteps
        ).map((st) => ({ ...st })),
      };
      const updated = [snap, ...projectSnapshots].slice(0, 20);
      setProjectSnapshots(updated);
      persistProjectSnapshots(updated);
    },
    [
      projectSnapshots,
      workflowMode,
      scenes,
      totalDuration,
      video5Narration,
      video4Narration,
      video3Narration,
      rawScript,
      video5Steps,
      video4Steps,
      video3Steps,
      composerSteps,
    ]
  );

  const handleRestoreSnapshot = useCallback(
    (snapshotId: string) => {
      const snap = projectSnapshots.find((s) => s.id === snapshotId);
      if (!snap) return;

      setWorkflowMode(snap.workflowMode);
      setSelectedShotIndex(0);
      if (snap.workflowMode === 'video5_pregnancy') {
        const restoredSteps =
          snap.composerSteps.length > 0
            ? snap.composerSteps
            : [...VIDEO_5_DEFAULT_STEPS];
        setVideo5Steps(restoredSteps);
        if (snap.rawScript.trim()) {
          setVideo5Narration(snap.rawScript);
        }
        setPlan(buildVideo5PregnancyPlan({ steps: restoredSteps }));
      } else if (snap.workflowMode === 'video4_period') {
        const restoredSteps =
          snap.composerSteps.length > 0
            ? snap.composerSteps
            : [...VIDEO_4_DEFAULT_STEPS];
        setVideo4Steps(restoredSteps);
        if (snap.rawScript.trim()) {
          setVideo4Narration(snap.rawScript);
        }
        setPlan(buildVideo4PeriodPlan({ steps: restoredSteps }));
      } else if (snap.workflowMode === 'video3_hygiene') {
        const restoredSteps =
          snap.composerSteps.length > 0
            ? snap.composerSteps
            : [...VIDEO_3_DEFAULT_STEPS];
        setVideo3Steps(restoredSteps);
        if (snap.rawScript.trim()) {
          setVideo3Narration(snap.rawScript);
        }
        setPlan(buildVideo3NoToiletsPlan({ steps: restoredSteps }));
      } else if (snap.workflowMode === 'action_composer') {
        const restoredSteps =
          snap.composerSteps.length > 0
            ? snap.composerSteps
            : [...VIDEO_2_DEFAULT_STEPS];
        setComposerSteps(restoredSteps);
        setPlan(composerStepsToPlan(restoredSteps));
      } else if (snap.workflowMode === 'video2_gathering') {
        setPlan(buildVideo2GatheringPlan());
      } else {
        setRawScript(snap.rawScript);
        setPlan(
          generateDocumentaryPlan({
            rawScript: snap.rawScript,
            targetDurationMinutes,
            environmentMode,
            environment,
            customEnvironmentDescription,
            audioTrack,
            activitySettings,
            overridePlanningDocument: null,
          })
        );
      }
      handleSeek(0);
    },
    [
      projectSnapshots,
      targetDurationMinutes,
      environmentMode,
      environment,
      customEnvironmentDescription,
      audioTrack,
      activitySettings,
      handleSeek,
    ]
  );

  const handleDeleteSnapshot = useCallback(
    (snapshotId: string) => {
      const updated = projectSnapshots.filter((s) => s.id !== snapshotId);
      setProjectSnapshots(updated);
      persistProjectSnapshots(updated);
    },
    [projectSnapshots]
  );

  const handleComposerStepsChange = useCallback(
    (nextSteps: ComposerSceneStep[]) => {
      setComposerSteps(nextSteps);
      setPlan(composerStepsToPlan(nextSteps));
    },
    []
  );

  const handleLoadVideo2Sequence = useCallback(() => {
    const resetSteps = [...VIDEO_2_DEFAULT_STEPS];
    setComposerSteps(resetSteps);
    setPlan(buildVideo2GatheringPlan());
    setCurrentTime(0);
  }, []);

  const handleAddStepToSequence = useCallback(
    (step: ComposerSceneStep) => {
      if (workflowMode === 'video5_pregnancy') {
        const enrichedStep: ComposerSceneStep = {
          ...step,
          video3Meta: {
            episodeTag: 'video5',
            actNumber: Math.min(13, Math.max(1, video5Steps.length + 1)),
            actTitle: 'Custom Storyboard Addition',
            zone: inferZoneForAction(step.actionMode, step.video3Meta?.zone),
            protagonistId: step.video3Meta?.protagonistId ?? 'jesus',
            shotNote: step.video3Meta?.shotNote ?? step.title,
            ...step.video3Meta,
          },
        };
        const nextSteps = [...video5Steps, enrichedStep];
        setVideo5Steps(nextSteps);
        setSelectedShotIndex(nextSteps.length - 1);
        setPlan(buildVideo5PregnancyPlan({ steps: nextSteps }));
        setHasGenerated(true);
        return;
      }

      if (workflowMode === 'video4_period') {
        const enrichedStep: ComposerSceneStep = {
          ...step,
          video3Meta: {
            episodeTag: 'video4',
            actNumber: Math.min(11, Math.max(1, video4Steps.length + 1)),
            actTitle: 'Custom Storyboard Addition',
            zone: inferZoneForAction(step.actionMode, step.video3Meta?.zone),
            protagonistId: step.video3Meta?.protagonistId ?? 'jesus',
            shotNote: step.video3Meta?.shotNote ?? step.title,
            ...step.video3Meta,
          },
        };
        const nextSteps = [...video4Steps, enrichedStep];
        setVideo4Steps(nextSteps);
        setSelectedShotIndex(nextSteps.length - 1);
        setPlan(buildVideo4PeriodPlan({ steps: nextSteps }));
        setHasGenerated(true);
        return;
      }

      if (workflowMode === 'video3_hygiene') {
        const enrichedStep: ComposerSceneStep = {
          ...step,
          video3Meta: {
            actNumber: Math.min(8, Math.max(1, video3Steps.length + 1)),
            actTitle: 'Custom Storyboard Addition',
            zone: inferZoneForAction(step.actionMode, step.video3Meta?.zone),
            protagonistId: step.video3Meta?.protagonistId ?? 'jesus',
            shotNote: step.video3Meta?.shotNote ?? step.title,
            ...step.video3Meta,
          },
        };
        const nextSteps = [...video3Steps, enrichedStep];
        setVideo3Steps(nextSteps);
        setSelectedShotIndex(nextSteps.length - 1);
        setPlan(buildVideo3NoToiletsPlan({ steps: nextSteps }));
        setHasGenerated(true);
        return;
      }

      const nextSteps = [...composerSteps, step];
      setComposerSteps(nextSteps);
      setWorkflowMode('action_composer');
      setPlan(composerStepsToPlan(nextSteps));
      setHasGenerated(true);
    },
    [workflowMode, video5Steps, video4Steps, video3Steps, composerSteps]
  );

  const handleSaveCustomPreset = useCallback(
    (preset: Omit<ReusableActionPreset, 'id' | 'isBuiltIn'>) => {
      const fullPreset: ReusableActionPreset = {
        ...preset,
        id: `custom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        isBuiltIn: false,
      };
      const updated = saveCustomActionPreset(fullPreset);
      setActionPresets(updated);
    },
    []
  );

  const handleDeleteCustomPreset = useCallback((presetId: string) => {
    const updated = deleteCustomActionPreset(presetId);
    setActionPresets(updated);
  }, []);

  const handleGenerateVideo = useCallback(() => {
    soundscapeRef.current?.notifyUserGesture();
    const nextPlan =
      workflowMode === 'video5_pregnancy'
        ? buildVideo5PregnancyPlan({ steps: video5Steps })
        : workflowMode === 'video4_period'
          ? buildVideo4PeriodPlan({ steps: video4Steps })
          : workflowMode === 'video3_hygiene'
            ? buildVideo3NoToiletsPlan({ steps: video3Steps })
            : workflowMode === 'video2_gathering'
              ? buildVideo2GatheringPlan()
              : workflowMode === 'action_composer'
                ? composerStepsToPlan(composerSteps)
                : generateDocumentaryPlan({
                    rawScript,
                    targetDurationMinutes,
                    environmentMode,
                    environment,
                    customEnvironmentDescription,
                    audioTrack,
                    activitySettings,
                    overridePlanningDocument:
                      environmentMode === 'auto' ? aiOverridePlan : null,
                  });
    setPlan(nextPlan);
    setHasGenerated(true);
    setCurrentTime(0);
    setIsPlaying(true);
    if (audioElRef.current) {
      audioElRef.current.currentTime = 0;
    }
  }, [
    workflowMode,
    video5Steps,
    video4Steps,
    video3Steps,
    composerSteps,
    rawScript,
    targetDurationMinutes,
    environmentMode,
    environment,
    customEnvironmentDescription,
    audioTrack,
    activitySettings,
    aiOverridePlan,
  ]);

  const handleUploadAudio = useCallback(
    async (file: File) => {
      setAudioLoading(true);
      setAudioError(null);
      try {
        const decoded = await decodeNarrationAudio(file);
        setAudioTrack((prev) => {
          if (prev) URL.revokeObjectURL(prev.objectUrl);
          return decoded;
        });
        if (workflowMode === 'video5_pregnancy' && decoded.durationSec > 0) {
          const masterSec = Math.min(VIDEO_5_MAX_RUNTIME_SEC, decoded.durationSec);
          const pacedSteps =
            srtCues.length > 0
              ? syncSrtCuesToVideo5Steps(srtCues, video5Steps, masterSec)
              : syncNarrationTextToVideo5Steps(
                  video5Narration,
                  video5Steps,
                  masterSec
                );
          setVideo5Steps(pacedSteps);
          setPlan(buildVideo5PregnancyPlan({ steps: pacedSteps }));
        } else if (workflowMode === 'video4_period' && decoded.durationSec > 0) {
          const masterSec = Math.min(VIDEO_4_MAX_RUNTIME_SEC, decoded.durationSec);
          const pacedSteps = syncNarrationTextToVideo4Steps(
            video4Narration,
            video4Steps,
            masterSec
          );
          setVideo4Steps(pacedSteps);
          setPlan(buildVideo4PeriodPlan({ steps: pacedSteps }));
        } else if (workflowMode === 'video3_hygiene' && decoded.durationSec > 0) {
          const masterSec = Math.min(VIDEO_3_MAX_RUNTIME_SEC, decoded.durationSec);
          const pacedSteps = syncNarrationTextToVideo3Steps(
            video3Narration,
            video3Steps,
            masterSec
          );
          setVideo3Steps(pacedSteps);
          setPlan(buildVideo3NoToiletsPlan({ steps: pacedSteps }));
        }
        setCurrentTime(0);
      } catch {
        setAudioError('Could not decode this audio file. Try MP3, WAV, or M4A.');
      } finally {
        setAudioLoading(false);
      }
    },
    [
      workflowMode,
      srtCues,
      video5Narration,
      video5Steps,
      video4Narration,
      video4Steps,
      video3Narration,
      video3Steps,
    ]
  );

  const handleClearAudio = useCallback(() => {
    setAudioTrack((prev) => {
      if (prev) URL.revokeObjectURL(prev.objectUrl);
      return null;
    });
    setAudioError(null);
  }, []);

  const activeOverlay = useMemo<OverlayConfig>(
    () => ({
      ...DEFAULT_OVERLAY,
      vignetteStrength: DEFAULT_OVERLAY.vignetteStrength,
      showChannelTitle: true,
      showSubscribeButton: true,
      endScreenThumbnailSrc: END_SCREEN_THUMBNAIL_SRC,
      endScreenTeaserTitle: END_SCREEN_TEASER_TITLE,
    }),
    []
  );

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#0A1120] text-[#F5EFE2] overflow-x-hidden lg:overflow-hidden">
      <Header
        activeModal={activeModal}
        onOpenModal={(modal) => {
          setAutoStartExport(false);
          setActiveModal(modal);
        }}
      />

      <main className="flex-1 flex flex-col lg:flex-row min-h-0">
        <StudioSetupPanel
          workflowMode={workflowMode}
          onWorkflowModeChange={handleWorkflowModeChange}
          video5Steps={video5Steps}
          onVideo5StepsChange={handleVideo5StepsChange}
          video5Narration={video5Narration}
          onVideo5NarrationChange={setVideo5Narration}
          onSyncVideo5Narration={handleSyncVideo5Narration}
          onFitVideo5Runtime={handleFitVideo5Runtime}
          onLoadVideo5Episode={handleLoadVideo5Episode}
          onEditVideo5InComposer={handleEditVideo5InComposer}
          srtCues={srtCues}
          srtFileName={srtFileName}
          onUploadSrt={handleUploadSrt}
          onClearSrt={handleClearSrt}
          onSyncSrtToBeats={handleSyncSrtToBeats}
          video4Steps={video4Steps}
          onVideo4StepsChange={handleVideo4StepsChange}
          video4Narration={video4Narration}
          onVideo4NarrationChange={setVideo4Narration}
          onSyncVideo4Narration={handleSyncVideo4Narration}
          onFitVideo4Runtime={handleFitVideo4Runtime}
          onLoadVideo4Episode={handleLoadVideo4Episode}
          onEditVideo4InComposer={handleEditVideo4InComposer}
          video3Steps={video3Steps}
          onVideo3StepsChange={handleVideo3StepsChange}
          video3Narration={video3Narration}
          onVideo3NarrationChange={setVideo3Narration}
          onSyncVideo3Narration={handleSyncVideo3Narration}
          onFitVideo3Runtime={handleFitVideo3Runtime}
          onLoadVideo3Episode={handleLoadVideo3Episode}
          onEditVideo3InComposer={handleEditVideo3InComposer}
          selectedShotIndex={selectedShotIndex}
          onSelectShotIndex={setSelectedShotIndex}
          onRegenerateShot={handleRegenerateShot}
          regeneratingShotIndex={regeneratingShotIndex}
          continuityWarnings={continuityWarnings}
          onFixContinuityWarning={handleFixContinuityWarning}
          projectSnapshots={projectSnapshots}
          onSaveSnapshot={handleSaveSnapshot}
          onRestoreSnapshot={handleRestoreSnapshot}
          onDeleteSnapshot={handleDeleteSnapshot}
          composerSteps={composerSteps}
          onComposerStepsChange={handleComposerStepsChange}
          onLoadVideo2Sequence={handleLoadVideo2Sequence}
          onOpenActionLibrary={() => {
            setAutoStartExport(false);
            setActiveModal('library');
          }}
          scenes={scenes}
          currentTime={currentTime}
          onSeekToTime={(sec) => {
            soundscapeRef.current?.notifyUserGesture();
            handleSeek(sec);
          }}
          rawScript={rawScript}
          onScriptChange={handleScriptChange}
          targetDurationMinutes={targetDurationMinutes}
          onDurationChange={handleDurationChange}
          environmentMode={environmentMode}
          onSelectAutoEnvironment={handleSelectAutoEnvironment}
          environment={environment}
          onEnvironmentChange={handleSelectEnvironment}
          customEnvironmentDescription={customEnvironmentDescription}
          onCustomEnvironmentChange={handleCustomEnvironmentChange}
          planningSummary={plan.planningDocument.summary}
          onOpenPlanningDocument={() => {
            setAutoStartExport(false);
            setActiveModal('planning');
          }}
          onRefineWithAi={handleRefineWithAi}
          aiRefining={aiRefining}
          aiRefineError={aiRefineError}
          activitySettings={activitySettings}
          onActivitySettingsChange={handleActivitySettingsChange}
          audioTrack={audioTrack}
          audioLoading={audioLoading}
          audioError={audioError}
          onUploadAudio={handleUploadAudio}
          onClearAudio={handleClearAudio}
          onGenerateVideo={handleGenerateVideo}
        />

        <StageViewport
          scenes={scenes}
          overlay={activeOverlay}
          hideNarrationCaption={workflowMode === 'video2_gathering'}
          srtCues={workflowMode === 'video5_pregnancy' ? srtCues : undefined}
          currentTime={currentTime}
          totalDuration={totalDuration}
          isPlaying={isPlaying}
          hasGenerated={hasGenerated}
          onTogglePlay={() => {
            soundscapeRef.current?.notifyUserGesture();
            setIsPlaying((p) => {
              if (!p && currentTime >= totalDuration) {
                setCurrentTime(0);
              }
              return !p;
            });
          }}
          onRestart={() => {
            soundscapeRef.current?.notifyUserGesture();
            handleSeek(0);
            setIsPlaying(true);
          }}
          onSeek={(t) => {
            soundscapeRef.current?.notifyUserGesture();
            handleSeek(t);
          }}
          audioTrack={audioTrack}
          soundEnabled={soundConfig.enabled}
          soundConfig={soundConfig}
          onSoundConfigChange={setSoundConfig}
          isMuted={isMuted}
          onToggleMute={() => {
            soundscapeRef.current?.notifyUserGesture();
            setIsMuted((m) => !m);
          }}
          onAssembleMp4={() => {
            setAutoStartExport(false);
            setActiveModal('export');
          }}
        />
      </main>

      {audioTrack && (
        <audio
          ref={audioElRef}
          src={audioTrack.objectUrl}
          preload="auto"
          className="hidden"
        />
      )}

      <Modals
        activeModal={activeModal}
        onClose={() => {
          setAutoStartExport(false);
          setActiveModal('none');
        }}
        scenes={scenes}
        selectedScene={activeScene}
        planningDocument={plan.planningDocument}
        onRefineWithAi={handleRefineWithAi}
        aiRefining={aiRefining}
        aiRefineError={aiRefineError}
        hasScript={rawScript.trim().length > 0}
        overlay={activeOverlay}
        audioTrack={audioTrack}
        soundConfig={soundConfig}
        autoStartExport={autoStartExport}
        actionPresets={actionPresets}
        onAddStepToSequence={handleAddStepToSequence}
        onSaveCustomPreset={handleSaveCustomPreset}
        onDeleteCustomPreset={handleDeleteCustomPreset}
      />
    </div>
  );
}
