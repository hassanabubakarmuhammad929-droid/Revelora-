import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  CheckCircle2,
  Compass,
  Copy,
  FileText,
  History,
  Layers,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import {
  ActionMode,
  AudioTrackState,
  BiblicalCharacterId,
  CameraFraming,
  CharacterActivitySettings,
  ComposerSceneStep,
  ContinuityWarning,
  EnvironmentId,
  EnvironmentPlanningDocument,
  EnvironmentSelectionMode,
  FacialExpression,
  FoodKind,
  GatherableObjectKind,
  ProjectVersionSnapshot,
  PropType,
  SceneConfig,
  SrtCue,
  StudioWorkflowMode,
  TimeOfDay,
  VideoDurationMinutes,
} from '../types/animation';
import {
  ACTION_MODE_LABELS,
  CAMERA_FRAMING_LABELS,
  DURATION_PRESETS,
  ENVIRONMENTS,
  REST_DURATION_PRESETS_SEC,
  WALK_DURATION_PRESETS_SEC,
} from '../data/presets';
import { BIBLICAL_CAST_LIST } from '../data/characters';
import {
  FOOD_CATALOG,
  VIDEO_3_MAX_RUNTIME_SEC,
  VIDEO_3_TARGET_RUNTIME_SEC,
  VIDEO_4_MAX_RUNTIME_SEC,
  VIDEO_4_TARGET_RUNTIME_SEC,
  VIDEO_5_MAX_RUNTIME_SEC,
  VIDEO_5_TARGET_RUNTIME_SEC,
} from '../engine/actionLibrary';
import { analyzeScriptStats } from '../engine/scriptPlanner';

interface StudioSetupPanelProps {
  workflowMode: StudioWorkflowMode;
  onWorkflowModeChange: (mode: StudioWorkflowMode) => void;
  video5Steps: ComposerSceneStep[];
  onVideo5StepsChange: (steps: ComposerSceneStep[]) => void;
  video5Narration: string;
  onVideo5NarrationChange: (text: string) => void;
  onSyncVideo5Narration: () => void;
  onFitVideo5Runtime: (targetSec?: number) => void;
  onLoadVideo5Episode: () => void;
  onEditVideo5InComposer: () => void;
  srtCues: SrtCue[];
  srtFileName: string | null;
  onUploadSrt: (rawText: string, fileName: string) => void;
  onClearSrt: () => void;
  onSyncSrtToBeats: () => void;
  video4Steps: ComposerSceneStep[];
  onVideo4StepsChange: (steps: ComposerSceneStep[]) => void;
  video4Narration: string;
  onVideo4NarrationChange: (text: string) => void;
  onSyncVideo4Narration: () => void;
  onFitVideo4Runtime: (targetSec?: number) => void;
  onLoadVideo4Episode: () => void;
  onEditVideo4InComposer: () => void;
  video3Steps: ComposerSceneStep[];
  onVideo3StepsChange: (steps: ComposerSceneStep[]) => void;
  video3Narration: string;
  onVideo3NarrationChange: (text: string) => void;
  onSyncVideo3Narration: () => void;
  onFitVideo3Runtime: (targetSec?: number) => void;
  onLoadVideo3Episode: () => void;
  onEditVideo3InComposer: () => void;
  selectedShotIndex: number;
  onSelectShotIndex: (idx: number) => void;
  onRegenerateShot: (idx: number, guidance?: string) => Promise<void>;
  regeneratingShotIndex: number | null;
  continuityWarnings: ContinuityWarning[];
  onFixContinuityWarning: (warning: ContinuityWarning) => void;
  projectSnapshots: ProjectVersionSnapshot[];
  onSaveSnapshot: (name: string) => void;
  onRestoreSnapshot: (snapshotId: string) => void;
  onDeleteSnapshot: (snapshotId: string) => void;
  composerSteps: ComposerSceneStep[];
  onComposerStepsChange: (steps: ComposerSceneStep[]) => void;
  onLoadVideo2Sequence: () => void;
  onOpenActionLibrary: () => void;
  scenes: SceneConfig[];
  currentTime: number;
  onSeekToTime: (sec: number) => void;
  rawScript: string;
  onScriptChange: (script: string) => void;
  targetDurationMinutes: VideoDurationMinutes;
  onDurationChange: (minutes: VideoDurationMinutes) => void;
  environmentMode: EnvironmentSelectionMode;
  onSelectAutoEnvironment: () => void;
  environment: EnvironmentId;
  onEnvironmentChange: (env: EnvironmentId) => void;
  customEnvironmentDescription: string;
  onCustomEnvironmentChange: (desc: string) => void;
  planningSummary: EnvironmentPlanningDocument['summary'];
  onOpenPlanningDocument: () => void;
  onRefineWithAi: () => void;
  aiRefining: boolean;
  aiRefineError: string | null;
  activitySettings: CharacterActivitySettings;
  onActivitySettingsChange: (next: CharacterActivitySettings) => void;
  audioTrack: AudioTrackState | null;
  audioLoading: boolean;
  audioError: string | null;
  onUploadAudio: (file: File) => void;
  onClearAudio: () => void;
  onGenerateVideo: () => void;
}

function formatDurationEstimate(sec: number): string {
  if (sec <= 0) return '0:00';
  const total = Math.round(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatShortSeconds(sec: number): string {
  if (sec < 60) return `${Math.round(sec)}s`;
  if (sec % 60 === 0) return `${sec / 60} min`;
  return formatDurationEstimate(sec);
}

function parseIntervalInputToSec(
  rawInput: string,
  fallbackUnit: 'sec' | 'min' | 'mmss' = 'mmss',
  minSec = 5,
  maxSec = 3600
): number | null {
  const trimmed = rawInput.trim().toLowerCase();
  if (!trimmed) return null;

  const colonMatch = trimmed.match(/^(\d{1,3}):([0-5]?\d)$/);
  if (colonMatch) {
    const mins = parseInt(colonMatch[1], 10);
    const secs = parseInt(colonMatch[2], 10);
    const total = mins * 60 + secs;
    return Math.max(minSec, Math.min(maxSec, total));
  }

  if (trimmed.endsWith('s')) {
    const num = parseFloat(trimmed.slice(0, -1));
    if (Number.isFinite(num)) {
      return Math.max(minSec, Math.min(maxSec, Math.round(num)));
    }
    return null;
  }

  if (trimmed.endsWith('m')) {
    const num = parseFloat(trimmed.slice(0, -1));
    if (Number.isFinite(num)) {
      return Math.max(minSec, Math.min(maxSec, Math.round(num * 60)));
    }
    return null;
  }

  const num = parseFloat(trimmed);
  if (!Number.isFinite(num)) return null;
  const total =
    fallbackUnit === 'sec'
      ? Math.round(num)
      : Math.round(num * 60);
  return Math.max(minSec, Math.min(maxSec, total));
}

export const StudioSetupPanel: React.FC<StudioSetupPanelProps> = ({
  workflowMode,
  onWorkflowModeChange,
  video5Steps,
  onVideo5StepsChange,
  video5Narration,
  onVideo5NarrationChange,
  onSyncVideo5Narration,
  onFitVideo5Runtime,
  onLoadVideo5Episode,
  onEditVideo5InComposer,
  srtCues,
  srtFileName,
  onUploadSrt,
  onClearSrt,
  onSyncSrtToBeats,
  video4Steps,
  onVideo4StepsChange,
  video4Narration,
  onVideo4NarrationChange,
  onSyncVideo4Narration,
  onFitVideo4Runtime,
  onLoadVideo4Episode,
  onEditVideo4InComposer,
  video3Steps,
  onVideo3StepsChange,
  video3Narration,
  onVideo3NarrationChange,
  onSyncVideo3Narration,
  onFitVideo3Runtime,
  onLoadVideo3Episode,
  onEditVideo3InComposer,
  selectedShotIndex,
  onSelectShotIndex,
  onRegenerateShot,
  regeneratingShotIndex,
  continuityWarnings,
  onFixContinuityWarning,
  projectSnapshots,
  onSaveSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
  composerSteps,
  onComposerStepsChange,
  onLoadVideo2Sequence,
  onOpenActionLibrary,
  scenes,
  currentTime,
  onSeekToTime,
  rawScript,
  onScriptChange,
  targetDurationMinutes,
  onDurationChange,
  environmentMode,
  onSelectAutoEnvironment,
  environment,
  onEnvironmentChange,
  customEnvironmentDescription,
  onCustomEnvironmentChange,
  planningSummary,
  onOpenPlanningDocument,
  onRefineWithAi,
  aiRefining,
  aiRefineError,
  activitySettings,
  onActivitySettingsChange,
  audioTrack,
  audioLoading,
  audioError,
  onUploadAudio,
  onClearAudio,
  onGenerateVideo,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const srtInputRef = useRef<HTMLInputElement | null>(null);
  const [shotGuidance, setShotGuidance] = useState('');
  const [snapshotName, setSnapshotName] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [narrationEditorOpen, setNarrationEditorOpen] = useState(false);
  const stats = useMemo(() => analyzeScriptStats(rawScript), [rawScript]);

  const targetSec = Math.max(10, Math.round(targetDurationMinutes * 60));
  const isDurationPreset = DURATION_PRESETS.some((p) => p.sec === targetSec);
  const [durationCustomOpen, setDurationCustomOpen] = useState(!isDurationPreset);
  const [durationDraft, setDurationDraft] = useState(() =>
    formatDurationEstimate(targetSec)
  );

  const isWalkPreset = WALK_DURATION_PRESETS_SEC.some(
    (p) => p.sec === activitySettings.walkDurationSec
  );
  const isRestPreset = REST_DURATION_PRESETS_SEC.some(
    (p) => p.sec === activitySettings.restDurationSec
  );
  const [walkCustomOpen, setWalkCustomOpen] = useState(!isWalkPreset);
  const [walkCustomUnit, setWalkCustomUnit] = useState<'mmss' | 'sec' | 'min'>(
    activitySettings.walkDurationSec <= 59
      ? 'sec'
      : activitySettings.walkDurationSec % 60 !== 0
        ? 'mmss'
        : 'min'
  );
  const [walkMmssDraft, setWalkMmssDraft] = useState(() =>
    formatDurationEstimate(activitySettings.walkDurationSec)
  );
  const [restCustomOpen, setRestCustomOpen] = useState(!isRestPreset);

  const effectiveNarrationSec = audioTrack
    ? audioTrack.durationSec
    : stats.estimatedNarrationSec;

  const updateActivity = (patch: Partial<CharacterActivitySettings>) => {
    onActivitySettingsChange({ ...activitySettings, ...patch });
  };

  const commitCustomVideoDuration = () => {
    const parsed = parseIntervalInputToSec(durationDraft, 'mmss', 10, 3600);
    if (parsed !== null) {
      onDurationChange(parsed / 60);
      setDurationDraft(formatDurationEstimate(parsed));
    } else {
      setDurationDraft(formatDurationEstimate(targetSec));
    }
  };

  const commitWalkMmss = () => {
    const parsed = parseIntervalInputToSec(walkMmssDraft, 'mmss', 5, 35);
    if (parsed !== null) {
      updateActivity({ walkDurationSec: parsed });
      setWalkMmssDraft(formatDurationEstimate(parsed));
    } else {
      setWalkMmssDraft(
        formatDurationEstimate(Math.min(35, activitySettings.walkDurationSec))
      );
    }
  };

  const walkCustomDisplayVal =
    walkCustomUnit === 'sec'
      ? Math.round(activitySettings.walkDurationSec)
      : Math.max(0.1, Number((activitySettings.walkDurationSec / 60).toFixed(1)));

  const behaviorToggles: {
    key: keyof CharacterActivitySettings;
    label: string;
    sub?: boolean;
  }[] = [
    { key: 'fatigueEnabled', label: 'Fatigue after walking duration' },
    { key: 'gradualSlowdownEnabled', label: 'Gradually slow down', sub: true },
    { key: 'heavyBreathingEnabled', label: 'Show heavier breathing', sub: true },
    { key: 'wipeSweatEnabled', label: 'Stop and wipe sweat', sub: true },
    { key: 'sittingEnabled', label: 'Sit and rest at surface', sub: true },
    { key: 'standAndContinueEnabled', label: 'Stand up and continue', sub: true },
    { key: 'breathingEnabled', label: 'Natural chest breathing' },
    { key: 'wildlifeMovementEnabled', label: 'Wildlife movement' },
  ];

  // Precompute scene start timestamps for chapter & step seeking
  const sceneStartTimes = useMemo(() => {
    const starts: number[] = [];
    let acc = 0;
    for (const s of scenes) {
      starts.push(acc);
      acc += s.durationSec;
    }
    return starts;
  }, [scenes]);

  const totalSequenceSec = useMemo(
    () => scenes.reduce((acc, s) => acc + s.durationSec, 0),
    [scenes]
  );

  const updateComposerStep = (idx: number, patch: Partial<ComposerSceneStep>) => {
    const next = composerSteps.map((st, i) => (i === idx ? { ...st, ...patch } : st));
    onComposerStepsChange(next);
  };

  const moveComposerStep = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= composerSteps.length) return;
    const next = [...composerSteps];
    const [removed] = next.splice(idx, 1);
    next.splice(target, 0, removed);
    onComposerStepsChange(next);
  };

  const duplicateComposerStep = (idx: number) => {
    const src = composerSteps[idx];
    if (!src) return;
    const copy: ComposerSceneStep = {
      ...src,
      id: `step_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      title: `${src.title} (Copy)`,
    };
    const next = [...composerSteps];
    next.splice(idx + 1, 0, copy);
    onComposerStepsChange(next);
  };

  const removeComposerStep = (idx: number) => {
    if (composerSteps.length <= 1) return;
    onComposerStepsChange(composerSteps.filter((_, i) => i !== idx));
  };

  const isVideo5 = workflowMode === 'video5_pregnancy';
  const isVideo4 = workflowMode === 'video4_period';
  const isEpisodeWorkflow =
    isVideo5 || isVideo4 || workflowMode === 'video3_hygiene';
  const activeEpisodeSteps = isVideo5
    ? video5Steps
    : isVideo4
      ? video4Steps
      : video3Steps;
  const activeEpisodeNarration = isVideo5
    ? video5Narration
    : isVideo4
      ? video4Narration
      : video3Narration;
  const activeEpisodeTargetSec = isVideo5
    ? VIDEO_5_TARGET_RUNTIME_SEC
    : isVideo4
      ? VIDEO_4_TARGET_RUNTIME_SEC
      : VIDEO_3_TARGET_RUNTIME_SEC;
  const activeEpisodeMaxSec = isVideo5
    ? VIDEO_5_MAX_RUNTIME_SEC
    : isVideo4
      ? VIDEO_4_MAX_RUNTIME_SEC
      : VIDEO_3_MAX_RUNTIME_SEC;
  const safeShotIndex = Math.max(0, Math.min(activeEpisodeSteps.length - 1, selectedShotIndex));
  const selectedEpStep = activeEpisodeSteps[safeShotIndex];

  const updateActiveEpisodeStep = (idx: number, patch: Partial<ComposerSceneStep>) => {
    const next: ComposerSceneStep[] = activeEpisodeSteps.map((st, i): ComposerSceneStep =>
      i === idx ? { ...st, ...patch } : st
    );
    if (isVideo5) {
      onVideo5StepsChange(next);
    } else if (isVideo4) {
      onVideo4StepsChange(next);
    } else {
      onVideo3StepsChange(next);
    }
  };

  return (
    <aside className="w-full lg:w-[440px] xl:w-[470px] border-b lg:border-b-0 lg:border-r border-[#1E2D4A] bg-[#0E1729] flex flex-col min-h-0 shrink-0">
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* Workflow Mode Switcher */}
        <section className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#C5CEDD]">
              Story Workspace
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
              {scenes.length} {scenes.length === 1 ? 'scene' : 'scenes'} ·{' '}
              {formatDurationEstimate(totalSequenceSec)}
            </span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 rounded-lg border border-[#1E2D4A] bg-[#0A1120] p-1">
            {(
              [
                { id: 'video5_pregnancy', label: 'Life of Jesus' },
                { id: 'video4_period', label: 'Miracles' },
                { id: 'video3_hygiene', label: 'Jerusalem' },
                { id: 'video2_gathering', label: 'Judea' },
                { id: 'action_composer', label: 'Composer' },
                { id: 'script_directed', label: 'Script AI' },
              ] as { id: StudioWorkflowMode; label: string }[]
            ).map((tab) => {
              const active = workflowMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onWorkflowModeChange(tab.id)}
                  className={`py-1.5 px-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap truncate ${
                    active
                      ? 'bg-[#17223B] text-[#D4AF37]'
                      : 'text-[#94A3B8] hover:text-[#F5EFE2]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </section>

        {isEpisodeWorkflow && (
          <>
            <section className="space-y-3">
              <div className="rounded-lg border border-[#D4AF37]/50 bg-[#141E36] p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[#F5EFE2]">
                      {isVideo5
                        ? 'Jesus of Nazareth: From Galilee to the Empty Tomb (18:00)'
                        : isVideo4
                          ? 'Miracles by the Sea of Galilee (16:00)'
                          : 'Jerusalem, the Temple & the Upper Room (16:00)'}
                    </div>
                    <div className="text-[11px] text-[#D4AF37] mt-0.5">
                      {isVideo5
                        ? 'Consistent Jesus Christ Protagonist Across First-Century Galilee & Judea'
                        : isVideo4
                          ? 'Parables, Healing, Fishing Boats & Galilean Villages'
                          : 'Second Temple Courtyards, Last Supper, Gethsemane & Resurrection Dawn'}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md border border-[#26395E] bg-[#0A1120] font-mono text-[10px] tabular-nums text-[#D4AF37] shrink-0">
                    16:9
                  </span>
                </div>
                <p className="text-[11px] text-[#C5CEDD] leading-relaxed">
                  {isVideo5
                    ? 'Full 18-minute animated Bible story following Jesus through Nazareth, the Jordan River, Judean wilderness, Cana, Capernaum, Sea of Galilee, Bethany, Jerusalem, and the Empty Tomb with distinct supporting disciples.'
                    : isVideo4
                      ? 'Full 16-minute Galilean ministry episode featuring wooden fishing boats, Capernaum village, local synagogues, seaside bread & fish, and hilltop parables.'
                      : 'Full 16-minute Passion Week chronicle opening in Bethany and moving through the Second Temple colonnades, Upper Room Passover table, Garden of Gethsemane, Golgotha ridge, and Easter morning.'}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={
                      isVideo5
                        ? onEditVideo5InComposer
                        : isVideo4
                          ? onEditVideo4InComposer
                          : onEditVideo3InComposer
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#26395E] bg-[#0A1120] text-[11px] font-medium text-[#E5DEC9] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Composer</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenActionLibrary}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#26395E] bg-[#0A1120] text-[11px] font-medium text-[#D4AF37] hover:border-[#D4AF37] transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Scene</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenPlanningDocument}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#26395E] bg-[#0A1120] text-[11px] font-medium text-[#C5CEDD] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Storyboard</span>
                  </button>
                  <button
                    type="button"
                    onClick={
                      isVideo5
                        ? onLoadVideo5Episode
                        : isVideo4
                          ? onLoadVideo4Episode
                          : onLoadVideo3Episode
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#26395E] bg-[#0A1120] text-[11px] font-medium text-[#94A3B8] hover:border-[#D4AF37] hover:text-[#F5EFE2] transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Episode</span>
                  </button>
                </div>
              </div>

              {/* Narration Script & SRT Subtitle Sync */}
              <div className="rounded-lg border border-[#1E2D4A] bg-[#10192D] p-3 space-y-2.5">
                <button
                  type="button"
                  onClick={() => setNarrationEditorOpen((o) => !o)}
                  className="w-full flex items-center justify-between text-xs font-medium text-[#E5DEC9] hover:text-[#D4AF37]"
                >
                  <span>Narration Script &amp; SRT Timing</span>
                  <span className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
                    {narrationEditorOpen ? 'Hide' : 'Edit script'}
                  </span>
                </button>
                {narrationEditorOpen && (
                  <div className="space-y-2 pt-1">
                    <textarea
                      value={activeEpisodeNarration}
                      onChange={(e) =>
                        isVideo5
                          ? onVideo5NarrationChange(e.target.value)
                          : isVideo4
                            ? onVideo4NarrationChange(e.target.value)
                            : onVideo3NarrationChange(e.target.value)
                      }
                      rows={5}
                      placeholder={
                        isVideo5
                          ? 'Paste or refine your 18-minute Life of Jesus narration script here...'
                          : isVideo4
                            ? 'Paste or refine your 16-minute Miracles of Galilee narration script here...'
                            : 'Paste or refine your 16-minute Jerusalem & Upper Room narration script here...'
                      }
                      className="w-full rounded-lg border border-[#26395E] bg-[#0A1120] px-2.5 py-2 text-xs text-[#F5EFE2] leading-relaxed focus:outline-none focus:border-[#D4AF37]"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#94A3B8] font-mono tabular-nums">
                        {activeEpisodeNarration.trim()
                          ? activeEpisodeNarration.trim().split(/\s+/).length
                          : 0}{' '}
                        words
                      </span>
                      <button
                        type="button"
                        onClick={
                          isVideo5
                            ? onSyncVideo5Narration
                            : isVideo4
                              ? onSyncVideo4Narration
                              : onSyncVideo3Narration
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#D4AF37]/60 bg-[#17223B] text-[11px] font-semibold text-[#D4AF37] hover:bg-[#1E2C4D]"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Sync Narration to Beats</span>
                      </button>
                    </div>
                  </div>
                )}

                {isVideo5 && (
                  <div className="pt-2 border-t border-[#1E2D4A] space-y-2">
                    <input
                      ref={srtInputRef}
                      type="file"
                      accept=".srt,text/plain"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          void file.text().then((raw) => onUploadSrt(raw, file.name));
                        }
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    {srtCues.length > 0 ? (
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#C5CEDD] truncate">
                          SRT: <span className="text-[#F5EFE2]">{srtFileName ?? 'subtitles.srt'}</span>{' '}
                          <span className="font-mono text-[#94A3B8] tabular-nums">
                            ({srtCues.length} cues · {formatDurationEstimate(srtCues[srtCues.length - 1].endSec)})
                          </span>
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={onSyncSrtToBeats}
                            className="px-2 py-1 rounded border border-[#D4AF37]/60 bg-[#17223B] text-[10px] font-semibold text-[#D4AF37] hover:bg-[#1E2C4D]"
                          >
                            Sync SRT to Beats
                          </button>
                          <button
                            type="button"
                            onClick={onClearSrt}
                            aria-label="Remove SRT file"
                            className="p-1 text-[#94A3B8] hover:text-[#F5EFE2]"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => srtInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 text-[11px] text-[#94A3B8] hover:text-[#D4AF37] transition-colors"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload subtitle timing file (.srt)</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Runtime Budget & Narration Master Timing */}
              {(() => {
                const sumScenesSec = activeEpisodeSteps.reduce(
                  (acc, st) => acc + Math.max(4, st.durationSec),
                  0
                );
                const overLimit = sumScenesSec > activeEpisodeMaxSec;
                const targetLabel = formatDurationEstimate(activeEpisodeTargetSec);
                const maxLabel = formatDurationEstimate(activeEpisodeMaxSec);
                const fitFn = isVideo5
                  ? onFitVideo5Runtime
                  : isVideo4
                    ? onFitVideo4Runtime
                    : onFitVideo3Runtime;
                return (
                  <div
                    className={`rounded-lg border p-3 space-y-2 ${
                      overLimit
                        ? 'border-[#7F1D1D] bg-[#241212]'
                        : 'border-[#1E2D4A] bg-[#10192D]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#E5DEC9]">
                        Estimated Runtime &amp; Scene Sum
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          overLimit ? 'text-[#FCA5A5]' : 'text-[#D4AF37]'
                        }`}
                      >
                        {formatDurationEstimate(sumScenesSec)} / {targetLabel}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
                      <span className="font-mono tabular-nums">
                        {activeEpisodeSteps.length} shots · Sum {sumScenesSec}s (max {maxLabel})
                      </span>
                      <div className="flex items-center gap-1.5">
                        {audioTrack && audioTrack.durationSec > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              fitFn(Math.min(activeEpisodeMaxSec, audioTrack.durationSec))
                            }
                            className="px-2 py-1 rounded border border-[#26395E] bg-[#141E36] text-[10px] font-medium text-[#E5DEC9] hover:border-[#D4AF37]"
                          >
                            Match Audio ({formatDurationEstimate(audioTrack.durationSec)})
                          </button>
                        )}
                        {(overLimit || Math.abs(sumScenesSec - activeEpisodeTargetSec) >= 2) && (
                          <button
                            type="button"
                            onClick={() => fitFn(activeEpisodeTargetSec)}
                            className="px-2 py-1 rounded border border-[#D4AF37]/60 bg-[#17223B] text-[10px] font-semibold text-[#D4AF37] hover:bg-[#1E2C4D]"
                          >
                            Fit to {targetLabel}
                          </button>
                        )}
                      </div>
                    </div>
                    {overLimit && (
                      <p className="text-[11px] text-[#FCA5A5]">
                        Exceeds the {maxLabel} maximum runtime by {sumScenesSec - activeEpisodeMaxSec}s. Fit durations before rendering.
                      </p>
                    )}
                  </div>
                );
              })()}

              {/* Storyboard Shots */}
              <div className="flex items-baseline justify-between gap-2 pt-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#C5CEDD]">
                  {isVideo5
                    ? `18:00 Storyboard (${activeEpisodeSteps.length} Chapters)`
                    : isVideo4
                      ? `16:00 Storyboard (${activeEpisodeSteps.length} Chapters)`
                      : `16:00 Storyboard (${activeEpisodeSteps.length} Chapters)`}
                </span>
                <span className="text-[11px] text-[#94A3B8]">Select shot to seek &amp; edit</span>
              </div>

              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {activeEpisodeSteps.map((step, idx) => {
                  const startSec = sceneStartTimes[idx] ?? 0;
                  const endSec = startSec + step.durationSec;
                  const isPlayingShot = currentTime >= startSec && currentTime < endSec;
                  const isSelected = idx === safeShotIndex;
                  const locLabel =
                    step.video3Meta?.biblicalLocationLabel ??
                    step.video3Meta?.actTitle ??
                    'First-Century Judea';
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => {
                        onSelectShotIndex(idx);
                        onSeekToTime(startSec + 0.05);
                      }}
                      className={`w-full text-left rounded-lg border p-2.5 transition-colors flex items-start justify-between gap-2.5 ${
                        isSelected
                          ? 'border-[#D4AF37] bg-[#17223B]'
                          : isPlayingShot
                            ? 'border-[#6D5B2B] bg-[#141E36]'
                            : 'border-[#1E2D4A] bg-[#10192D] hover:border-[#2C3F66]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-[#F5EFE2] truncate flex items-center gap-1.5">
                          <Play className="w-3 h-3 text-[#D4AF37] shrink-0" />
                          <span className="truncate">{step.title}</span>
                        </div>
                        <div className="text-[11px] text-[#94A3B8] mt-0.5 truncate">
                          {locLabel} · {step.expression} · {CAMERA_FRAMING_LABELS[step.cameraFraming]}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] tabular-nums text-[#94A3B8] shrink-0">
                        {formatDurationEstimate(startSec)} · {step.durationSec}s
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Inline Shot Editor + Scene Regeneration */}
              {selectedEpStep && (
                <div className="rounded-lg border border-[#26395E] bg-[#10192D] p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#D4AF37]">
                      Shot Editor · Chapter {safeShotIndex + 1}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
                      {selectedEpStep.video3Meta?.scriptureReference ??
                        selectedEpStep.video3Meta?.actTitle ??
                        'First-Century Judea & Galilee'}
                    </span>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div>
                      <span className="block text-[11px] text-[#94A3B8] mb-1">Shot Title</span>
                      <input
                        type="text"
                        value={selectedEpStep.title}
                        onChange={(e) => updateActiveEpisodeStep(safeShotIndex, { title: e.target.value })}
                        className="w-full rounded-md border border-[#26395E] bg-[#0A1120] px-2.5 py-1.5 text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="block text-[11px] text-[#94A3B8] mb-1">Action</span>
                        <select
                          value={selectedEpStep.actionMode}
                          onChange={(e) =>
                            updateActiveEpisodeStep(safeShotIndex, {
                              actionMode: e.target.value as ActionMode,
                            })
                          }
                          className="w-full rounded-md border border-[#26395E] bg-[#0A1120] px-2 py-1.5 text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                        >
                          {(
                            [
                              ActionMode.WALK_SLOW,
                              ActionMode.WALK_LOOK_AROUND,
                              ActionMode.STOP_OBSERVE,
                              ActionMode.LOOK_THOUGHTFUL,
                              ActionMode.LOOK_HORIZON,
                              ActionMode.OBSERVE_WILDLIFE,
                              ActionMode.SIT_ROCK,
                              ActionMode.REST_TREE,
                              ActionMode.RUN_JOURNEY,
                              ActionMode.CAVE_DEPARTURE,
                              ActionMode.CAVE_HOMECOMING,
                              ActionMode.FINAL_CAVE_RETURN,
                              ActionMode.COMMUNITY_CAMPSITE,
                              ActionMode.PREPARE_FOOD_FIRE,
                              ActionMode.COLLECT_WATER,
                              ActionMode.WASH_RIVERBANK,
                              ActionMode.EGYPT_PAPYRI,
                              ActionMode.ARCHAEOLOGY_COMPARE,
                              ActionMode.CRAMP_PAIN,
                              ActionMode.GROUP_WALK_STRUGGLE,
                              ActionMode.CLOSING_REFLECTION,
                            ] as ActionMode[]
                          ).map((mode) => (
                            <option key={mode} value={mode}>
                              {ACTION_MODE_LABELS[mode]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <span className="block text-[11px] text-[#94A3B8] mb-1">Expression</span>
                        <select
                          value={selectedEpStep.expression}
                          onChange={(e) =>
                            updateActiveEpisodeStep(safeShotIndex, {
                              expression: e.target.value as FacialExpression,
                            })
                          }
                          className="w-full rounded-md border border-[#26395E] bg-[#0A1120] px-2 py-1.5 text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                        >
                          {Object.values(FacialExpression).map((exp) => (
                            <option key={exp} value={exp}>
                              {exp.charAt(0).toUpperCase() + exp.slice(1)}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <span className="block text-[11px] text-[#94A3B8] mb-1">Camera Framing</span>
                        <select
                          value={selectedEpStep.cameraFraming}
                          onChange={(e) =>
                            updateActiveEpisodeStep(safeShotIndex, {
                              cameraFraming: e.target.value as CameraFraming,
                            })
                          }
                          className="w-full rounded-md border border-[#26395E] bg-[#0A1120] px-2 py-1.5 text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                        >
                          {(
                            [
                              'aerial_establishing',
                              'pull_back_reveal',
                              'front_tracking',
                              'gentle_tracking',
                              'wide_establishing',
                              'wide_scale',
                              'object_focus',
                              'over_shoulder',
                              'closer_character',
                              'side_view',
                              'extreme_closeup',
                              'camera_orbit',
                            ] as CameraFraming[]
                          ).map((fr) => (
                            <option key={fr} value={fr}>
                              {CAMERA_FRAMING_LABELS[fr]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <span className="block text-[11px] text-[#94A3B8] mb-1">Biblical Landmark</span>
                        <select
                          value={selectedEpStep.targetObject}
                          onChange={(e) =>
                            updateActiveEpisodeStep(safeShotIndex, {
                              targetObject: e.target.value as GatherableObjectKind,
                            })
                          }
                          className="w-full rounded-md border border-[#26395E] bg-[#0A1120] px-2 py-1.5 text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                        >
                          <option value="none">Open Countryside Road</option>
                          <option value="nazareth_village">Nazareth Village</option>
                          <option value="capernaum_village">Capernaum Village</option>
                          <option value="jerusalem_temple">Second Temple Jerusalem</option>
                          <option value="galilee_boats">Sea of Galilee &amp; Boats</option>
                          <option value="jordan_river">Jordan Riverbank</option>
                          <option value="synagogue_hall">Galilean Synagogue</option>
                          <option value="bethany_house">Bethany House</option>
                          <option value="upper_room">The Upper Room</option>
                          <option value="gethsemane_grove">Garden of Gethsemane</option>
                          <option value="golgotha_hill">Golgotha Ridge</option>
                          <option value="empty_tomb">Empty Garden Tomb</option>
                        </select>
                      </div>

                      <div>
                        <span className="block text-[11px] text-[#94A3B8] mb-1">Time of Day</span>
                        <select
                          value={selectedEpStep.timeOfDay ?? TimeOfDay.DAYLIGHT}
                          onChange={(e) =>
                            updateActiveEpisodeStep(safeShotIndex, {
                              timeOfDay: e.target.value as TimeOfDay,
                            })
                          }
                          className="w-full rounded-md border border-[#26395E] bg-[#0A1120] px-2 py-1.5 text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                        >
                          <option value={TimeOfDay.DAWN}>Sunrise / Dawn</option>
                          <option value={TimeOfDay.DAYLIGHT}>Daylight</option>
                          <option value={TimeOfDay.GOLDEN_HOUR}>Afternoon Golden Hour</option>
                          <option value={TimeOfDay.DUSK}>Evening Sunset / Dusk</option>
                          <option value={TimeOfDay.FIRELIGHT}>Lamp / Night Vigil</option>
                        </select>
                      </div>

                      <div>
                        <span className="block text-[11px] text-[#94A3B8] mb-1">Held Prop</span>
                        <select
                          value={selectedEpStep.prop}
                          onChange={(e) =>
                            updateActiveEpisodeStep(safeShotIndex, { prop: e.target.value as PropType })
                          }
                          className="w-full rounded-md border border-[#26395E] bg-[#0A1120] px-2 py-1.5 text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                        >
                          <option value={PropType.NONE}>Empty Hands</option>
                          <option value={PropType.SHEPHERD_STAFF}>Shepherd Walking Staff</option>
                          <option value={PropType.SCROLL}>Parchment Scripture Scroll</option>
                          <option value={PropType.BREAD_LOAF}>Flat Loaf of Bread</option>
                          <option value={PropType.CLAY_JAR}>First-Century Clay Water Jar</option>
                          <option value={PropType.OIL_LAMP}>Terracotta Oil Lamp</option>
                          <option value={PropType.OLIVE_BRANCH}>Olive Branch</option>
                          <option value={PropType.FISHING_NET}>Galilean Fishing Net</option>
                        </select>
                      </div>
                    </div>

                    {/* Protagonist & Supporting Cast Controls */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#94A3B8]">Protagonist &amp; Supporting Cast</span>
                        <span className="text-[#D4AF37] font-mono">
                          Lead:{' '}
                          {BIBLICAL_CAST_LIST.find(
                            (c) => c.id === (selectedEpStep.video3Meta?.protagonistId ?? 'jesus')
                          )?.name ?? 'Jesus Christ'}
                        </span>
                      </div>
                      <select
                        aria-label="Scene lead protagonist"
                        value={selectedEpStep.video3Meta?.protagonistId ?? 'jesus'}
                        onChange={(e) =>
                          updateActiveEpisodeStep(safeShotIndex, {
                            video3Meta: {
                              ...selectedEpStep.video3Meta,
                              protagonistId: e.target.value as BiblicalCharacterId,
                            },
                          })
                        }
                        className="w-full rounded-md border border-[#26395E] bg-[#0A1120] px-2 py-1.5 text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                      >
                        {BIBLICAL_CAST_LIST.map((ch) => (
                          <option key={ch.id} value={ch.id}>
                            {ch.name} ({ch.role})
                          </option>
                        ))}
                      </select>

                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {BIBLICAL_CAST_LIST.filter((c) => c.id !== 'jesus').map((ch) => {
                          const currentCast = selectedEpStep.video3Meta?.supportingCharacters ?? [];
                          const active = currentCast.includes(ch.id);
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() => {
                                const nextCast = active
                                  ? currentCast.filter((id) => id !== ch.id)
                                  : [...currentCast, ch.id].slice(0, 4);
                                updateActiveEpisodeStep(safeShotIndex, {
                                  video3Meta: {
                                    ...selectedEpStep.video3Meta,
                                    supportingCharacters: nextCast,
                                  },
                                });
                              }}
                              className={`px-2 py-0.5 rounded border text-[10px] font-medium transition-colors ${
                                active
                                  ? 'border-[#D4AF37] bg-[#17223B] text-[#D4AF37]'
                                  : 'border-[#1E2D4A] bg-[#0A1120] text-[#94A3B8] hover:text-[#F5EFE2]'
                              }`}
                            >
                              {ch.name.split(' ')[0]}
                            </button>
                          );
                        })}
                      </div>

                      {(selectedEpStep.video3Meta?.supportingCharacters ?? []).length > 0 && (
                        <div className="space-y-1.5 pt-1.5 border-t border-[#1E2D4A]">
                          <span className="block text-[10px] uppercase tracking-wider text-[#94A3B8]">
                            Cast Member Actions &amp; Props
                          </span>
                          {(selectedEpStep.video3Meta?.supportingCharacters ?? []).map((cid) => {
                            const charProfile = BIBLICAL_CAST_LIST.find((c) => c.id === cid);
                            const charCfg =
                              selectedEpStep.video3Meta?.supportingCharacterConfigs?.[cid] ?? {};
                            return (
                              <div
                                key={cid}
                                className="grid grid-cols-[90px_1fr_1fr] items-center gap-1.5 rounded border border-[#1E2D4A] bg-[#0A1120] px-2 py-1"
                              >
                                <span className="truncate text-[10px] font-medium text-[#E2E8F0]">
                                  {charProfile?.name.split(' ')[0] ?? cid}
                                </span>
                                <select
                                  aria-label={`${charProfile?.name ?? cid} action`}
                                  value={charCfg.actionMode ?? ''}
                                  onChange={(e) => {
                                    const val = e.target.value as ActionMode | '';
                                    const prevMap =
                                      selectedEpStep.video3Meta?.supportingCharacterConfigs ?? {};
                                    const nextEntry = { ...charCfg };
                                    if (val) {
                                      nextEntry.actionMode = val;
                                    } else {
                                      delete nextEntry.actionMode;
                                    }
                                    updateActiveEpisodeStep(safeShotIndex, {
                                      video3Meta: {
                                        ...selectedEpStep.video3Meta,
                                        supportingCharacterConfigs: {
                                          ...prevMap,
                                          [cid]: nextEntry,
                                        },
                                      },
                                    });
                                  }}
                                  className="rounded border border-[#26395E] bg-[#0F172A] px-1.5 py-0.5 text-[10px] text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                                >
                                  <option value="">Auto Walk &amp; Act</option>
                                  {(
                                    [
                                      ActionMode.WALK_SLOW,
                                      ActionMode.WALK_LOOK_AROUND,
                                      ActionMode.STOP_OBSERVE,
                                      ActionMode.LOOK_THOUGHTFUL,
                                      ActionMode.LOOK_HORIZON,
                                      ActionMode.OBSERVE_WILDLIFE,
                                      ActionMode.SIT_ROCK,
                                      ActionMode.REST_TREE,
                                      ActionMode.RUN_JOURNEY,
                                      ActionMode.TRACK_FOOTPRINTS,
                                      ActionMode.COLLECT_WATER,
                                    ] as ActionMode[]
                                  ).map((mode) => (
                                    <option key={mode} value={mode}>
                                      {ACTION_MODE_LABELS[mode]}
                                    </option>
                                  ))}
                                </select>
                                <select
                                  aria-label={`${charProfile?.name ?? cid} prop`}
                                  value={charCfg.prop ?? ''}
                                  onChange={(e) => {
                                    const val = e.target.value as PropType | '';
                                    const prevMap =
                                      selectedEpStep.video3Meta?.supportingCharacterConfigs ?? {};
                                    const nextEntry = { ...charCfg };
                                    if (val) {
                                      nextEntry.prop = val;
                                    } else {
                                      delete nextEntry.prop;
                                    }
                                    updateActiveEpisodeStep(safeShotIndex, {
                                      video3Meta: {
                                        ...selectedEpStep.video3Meta,
                                        supportingCharacterConfigs: {
                                          ...prevMap,
                                          [cid]: nextEntry,
                                        },
                                      },
                                    });
                                  }}
                                  className="rounded border border-[#26395E] bg-[#0F172A] px-1.5 py-0.5 text-[10px] text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                                >
                                  <option value="">Auto Prop</option>
                                  <option value={PropType.NONE}>Empty Hands</option>
                                  <option value={PropType.SHEPHERD_STAFF}>Staff</option>
                                  <option value={PropType.SCROLL}>Scroll</option>
                                  <option value={PropType.BREAD_LOAF}>Bread</option>
                                  <option value={PropType.CLAY_JAR}>Clay Jar</option>
                                  <option value={PropType.OIL_LAMP}>Oil Lamp</option>
                                  <option value={PropType.OLIVE_BRANCH}>Olive Branch</option>
                                  <option value={PropType.FISHING_NET}>Fishing Net</option>
                                  {cid === 'roman_soldier' && (
                                    <option value={PropType.SPEAR}>Roman Spear</option>
                                  )}
                                </select>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div>
                      <span className="block text-[11px] text-[#94A3B8] mb-1">Duration (sec)</span>
                      <input
                        type="number"
                        min={4}
                        max={240}
                        value={selectedEpStep.durationSec}
                        onChange={(e) =>
                          updateActiveEpisodeStep(safeShotIndex, {
                            durationSec: Math.max(4, Math.min(240, Number(e.target.value) || 4)),
                          })
                        }
                        className="w-full rounded-md border border-[#26395E] bg-[#0A1120] px-2.5 py-1.5 font-mono tabular-nums text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>

                    <div>
                      <span className="block text-[11px] text-[#94A3B8] mb-1">Sound Cue &amp; Foley</span>
                      <input
                        type="text"
                        value={selectedEpStep.video3Meta?.sfxCue ?? ''}
                        onChange={(e) =>
                          updateActiveEpisodeStep(safeShotIndex, {
                            video3Meta: {
                              ...selectedEpStep.video3Meta,
                              sfxCue: e.target.value,
                            },
                          })
                        }
                        placeholder="Natural biblical ambient & foley sound cue..."
                        className="w-full rounded-md border border-[#26395E] bg-[#0A1120] px-2.5 py-1.5 text-[11px] text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>

                    <div>
                      <span className="block text-[11px] text-[#94A3B8] mb-1">Shot Narration</span>
                      <textarea
                        rows={2}
                        value={selectedEpStep.narrationExcerpt ?? ''}
                        onChange={(e) =>
                          updateActiveEpisodeStep(safeShotIndex, { narrationExcerpt: e.target.value })
                        }
                        className="w-full rounded-md border border-[#26395E] bg-[#0A1120] px-2.5 py-1.5 text-xs text-[#F5EFE2] leading-relaxed focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={shotGuidance}
                        onChange={(e) => setShotGuidance(e.target.value)}
                        placeholder="Optional direction note for regenerate..."
                        className="flex-1 rounded-md border border-[#26395E] bg-[#0A1120] px-2.5 py-1.5 text-[11px] text-[#F5EFE2] placeholder:text-[#64748B] focus:outline-none focus:border-[#D4AF37]"
                      />
                      <button
                        type="button"
                        disabled={regeneratingShotIndex === safeShotIndex}
                        onClick={() => void onRegenerateShot(safeShotIndex, shotGuidance)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#D4AF37]/60 bg-[#17223B] text-[11px] font-semibold text-[#D4AF37] hover:bg-[#1E2C4D] disabled:opacity-45 shrink-0"
                      >
                        {regeneratingShotIndex === safeShotIndex ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        <span>Regenerate Scene</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Continuity Validation Inspector */}
              <div className="rounded-lg border border-[#1E2D4A] bg-[#10192D] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E5DEC9]">
                    {continuityWarnings.length === 0 ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-[#F59E0B]" />
                    )}
                    <span>Continuity &amp; Accuracy</span>
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
                    {continuityWarnings.length === 0
                      ? '0 issues'
                      : `${continuityWarnings.length} check${continuityWarnings.length === 1 ? '' : 's'}`}
                  </span>
                </div>

                {continuityWarnings.length === 0 ? (
                  <p className="text-[11px] text-[#94A3B8]">
                    All chapters preserve strict Jesus character consistency, authentic first-century Judea &amp; Galilee environments, and chronological narrative pacing.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {continuityWarnings.map((w) => (
                      <div
                        key={w.id}
                        className="rounded-md border border-[#26395E] bg-[#141E36] p-2 text-[11px] space-y-1.5"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectShotIndex(w.sceneIndex);
                            onSeekToTime((sceneStartTimes[w.sceneIndex] ?? 0) + 0.05);
                          }}
                          className="text-left text-[#E5DEC9] hover:text-[#D4AF37] block w-full"
                        >
                          {w.message}
                        </button>
                        {w.autoFixLabel && (
                          <button
                            type="button"
                            onClick={() => onFixContinuityWarning(w)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#D4AF37]/50 bg-[#17223B] text-[10px] font-medium text-[#D4AF37] hover:bg-[#1E2C4D]"
                          >
                            <Wrench className="w-3 h-3" />
                            <span>{w.autoFixLabel}</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Project History */}
              <div className="rounded-lg border border-[#1E2D4A] bg-[#10192D] p-3 space-y-2">
                <button
                  type="button"
                  onClick={() => setHistoryOpen((o) => !o)}
                  className="w-full flex items-center justify-between text-xs font-medium text-[#E5DEC9] hover:text-[#D4AF37]"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Project History</span>
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
                    {projectSnapshots.length} saved
                  </span>
                </button>

                {historyOpen && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={snapshotName}
                        onChange={(e) => setSnapshotName(e.target.value)}
                        placeholder="Snapshot label (e.g. Fine Cut 1)"
                        className="flex-1 rounded-md border border-[#26395E] bg-[#0A1120] px-2.5 py-1.5 text-[11px] text-[#F5EFE2] placeholder:text-[#64748B] focus:outline-none focus:border-[#D4AF37]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onSaveSnapshot(snapshotName.trim() || `Cut ${projectSnapshots.length + 1}`);
                          setSnapshotName('');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#D4AF37]/60 bg-[#17223B] text-[11px] font-medium text-[#D4AF37] hover:bg-[#1E2C4D]"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>Save</span>
                      </button>
                    </div>

                    {projectSnapshots.length > 0 && (
                      <div className="space-y-1.5 max-h-36 overflow-y-auto">
                        {projectSnapshots.map((snap) => (
                          <div
                            key={snap.id}
                            className="flex items-center justify-between gap-2 rounded-md border border-[#1E2D4A] bg-[#141E36] px-2.5 py-1.5 text-[11px]"
                          >
                            <div className="min-w-0">
                              <div className="font-medium text-[#F5EFE2] truncate">{snap.name}</div>
                              <div className="font-mono text-[10px] tabular-nums text-[#94A3B8]">
                                {snap.sceneCount} shots · {formatDurationEstimate(snap.totalDurationSec)}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => onRestoreSnapshot(snap.id)}
                                className="px-2 py-1 rounded-md border border-[#26395E] bg-[#0A1120] text-[10px] font-medium text-[#D4AF37] hover:border-[#D4AF37]"
                              >
                                Restore
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteSnapshot(snap.id)}
                                aria-label={`Delete snapshot ${snap.name}`}
                                className="p-1 text-[#94A3B8] hover:text-[#FCA5A5]"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Optional Voiceover Audio */}
            <section className="space-y-2 pt-2 border-t border-[#1E2D4A]">
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadAudio(file);
                  e.target.value = '';
                }}
                className="hidden"
              />
              {audioTrack ? (
                <div className="flex items-center justify-between w-full gap-2 text-xs text-[#C5CEDD]">
                  <span className="truncate">
                    Narration audio: <span className="text-[#F5EFE2]">{audioTrack.fileName}</span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span className="font-mono tabular-nums">
                      {formatDurationEstimate(audioTrack.durationSec)}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={onClearAudio}
                    aria-label="Remove narration audio"
                    className="p-1 text-[#94A3B8] hover:text-[#F5EFE2] shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={audioLoading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-[#D4AF37] transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {audioLoading
                      ? 'Decoding narration audio...'
                      : 'Attach episode voiceover audio (.mp3, .wav)'}
                  </span>
                </button>
              )}
              {audioError && <p className="text-xs text-[#F87171]">{audioError}</p>}
            </section>
          </>
        )}

        {workflowMode === 'video2_gathering' && (
          <>
            <section className="space-y-3">
              <div className="rounded-lg border border-[#D4AF37]/50 bg-[#141E36] p-3.5 space-y-2">
                <div className="text-xs font-semibold text-[#F5EFE2]">
                  Journeys Through First-Century Judea &amp; Bethany (15:30)
                </div>
                <p className="text-[11px] text-[#C5CEDD] leading-relaxed">
                  Continuous 15m 30s chronicle across Nazareth, Bethlehem shepherd hills, Jericho wilderness road, Bethany home of Mary &amp; Martha, and the hillsides of Galilee.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onWorkflowModeChange('action_composer')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#26395E] bg-[#0A1120] text-[11px] font-medium text-[#E5DEC9] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Edit in Composer</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenActionLibrary}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#26395E] bg-[#0A1120] text-[11px] font-medium text-[#D4AF37] hover:border-[#D4AF37] transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Action Library</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenPlanningDocument}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#26395E] bg-[#0A1120] text-[11px] font-medium text-[#C5CEDD] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Storyboard</span>
                  </button>
                </div>
              </div>

              <div className="flex items-baseline justify-between gap-2 pt-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#C5CEDD]">
                  Episode Chapters ({scenes.length} Scenes)
                </span>
                <span className="text-[11px] text-[#94A3B8]">Click scene to jump</span>
              </div>

              <div className="space-y-1.5">
                {scenes.map((scene, idx) => {
                  const startSec = sceneStartTimes[idx] ?? 0;
                  const endSec = startSec + scene.durationSec;
                  const isCurrent = currentTime >= startSec && currentTime < endSec;
                  const foodLabel = scene.gathering?.foodKind
                    ? FOOD_CATALOG[scene.gathering.foodKind]?.label
                    : undefined;
                  return (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => onSeekToTime(startSec + 0.05)}
                      className={`w-full text-left rounded-lg border p-2.5 transition-colors flex items-start justify-between gap-2.5 ${
                        isCurrent
                          ? 'border-[#D4AF37] bg-[#17223B]'
                          : 'border-[#1E2D4A] bg-[#10192D] hover:border-[#2C3F66]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-[#F5EFE2] truncate flex items-center gap-1.5">
                          <Play className="w-3 h-3 text-[#D4AF37] shrink-0" />
                          <span className="truncate">{scene.title}</span>
                        </div>
                        <div className="text-[11px] text-[#94A3B8] mt-0.5 truncate">
                          {scene.video3Meta?.biblicalLocationLabel ?? foodLabel ?? scene.planningEntry?.mainCharacterActivity}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] tabular-nums text-[#94A3B8] shrink-0">
                        {formatDurationEstimate(startSec)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Optional Voiceover Audio */}
            <section className="space-y-2 pt-2 border-t border-[#1E2D4A]">
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadAudio(file);
                  e.target.value = '';
                }}
                className="hidden"
              />
              {audioTrack ? (
                <div className="flex items-center justify-between w-full gap-2 text-xs text-[#C5CEDD]">
                  <span className="truncate">
                    Narration audio: <span className="text-[#F5EFE2]">{audioTrack.fileName}</span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span className="font-mono tabular-nums">
                      {formatDurationEstimate(audioTrack.durationSec)}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={onClearAudio}
                    aria-label="Remove narration audio"
                    className="p-1 text-[#94A3B8] hover:text-[#F5EFE2] shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={audioLoading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-[#D4AF37] transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {audioLoading
                      ? 'Decoding narration audio...'
                      : 'Optional: attach episode voiceover (.mp3, .wav)'}
                  </span>
                </button>
              )}
              {audioError && <p className="text-xs text-[#F87171]">{audioError}</p>}
            </section>
          </>
        )}

        {workflowMode === 'action_composer' && (
          <>
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#C5CEDD]">
                  Modular Story Sequence
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onLoadVideo2Sequence}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#94A3B8] hover:text-[#D4AF37] transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Load Judea</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenActionLibrary}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#D4AF37]/60 bg-[#17223B] text-[11px] font-semibold text-[#D4AF37] hover:bg-[#1E2C4D] transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Scene</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {composerSteps.map((step, idx) => {
                  const startSec = sceneStartTimes[idx] ?? 0;
                  const isCurrent =
                    currentTime >= startSec && currentTime < startSec + step.durationSec;
                  return (
                    <div
                      key={step.id}
                      className={`rounded-lg border p-3 space-y-2.5 transition-colors ${
                        isCurrent
                          ? 'border-[#D4AF37] bg-[#17223B]'
                          : 'border-[#1E2D4A] bg-[#10192D]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSeekToTime(startSec + 0.05)}
                          className="text-left min-w-0 flex-1"
                        >
                          <div className="text-xs font-semibold text-[#F5EFE2] truncate">
                            {idx + 1}. {step.title}
                          </div>
                          <div className="font-mono text-[11px] tabular-nums text-[#94A3B8] mt-0.5">
                            {formatDurationEstimate(startSec)} · {step.targetObject.replace(/_/g, ' ')}
                          </div>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveComposerStep(idx, -1)}
                            aria-label="Move step up"
                            className="p-1 text-[#94A3B8] hover:text-[#F5EFE2] disabled:opacity-30"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === composerSteps.length - 1}
                            onClick={() => moveComposerStep(idx, 1)}
                            aria-label="Move step down"
                            className="p-1 text-[#94A3B8] hover:text-[#F5EFE2] disabled:opacity-30"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateComposerStep(idx)}
                            aria-label="Duplicate step"
                            className="p-1 text-[#94A3B8] hover:text-[#D4AF37]"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={composerSteps.length <= 1}
                            onClick={() => removeComposerStep(idx)}
                            aria-label="Remove step"
                            className="p-1 text-[#94A3B8] hover:text-[#FCA5A5] disabled:opacity-30"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-[11px]">
                        <div>
                          <span className="block text-[#94A3B8] mb-0.5">Duration (s)</span>
                          <input
                            type="number"
                            min={4}
                            max={180}
                            step={1}
                            value={step.durationSec}
                            onChange={(e) =>
                              updateComposerStep(idx, {
                                durationSec: Math.max(4, Number(e.target.value) || 4),
                              })
                            }
                            className="w-full rounded border border-[#26395E] bg-[#0A1120] px-2 py-1 font-mono tabular-nums text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                          />
                        </div>
                        <div>
                          <span className="block text-[#94A3B8] mb-0.5">Walk Dist</span>
                          <input
                            type="number"
                            min={0.5}
                            max={10}
                            step={0.2}
                            value={step.walkDistanceUnits}
                            onChange={(e) =>
                              updateComposerStep(idx, {
                                walkDistanceUnits: Math.max(0.5, Number(e.target.value) || 0.5),
                              })
                            }
                            className="w-full rounded border border-[#26395E] bg-[#0A1120] px-2 py-1 font-mono tabular-nums text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                          />
                        </div>
                        <div>
                          <span className="block text-[#94A3B8] mb-0.5">Props</span>
                          <input
                            type="number"
                            min={0}
                            max={8}
                            step={1}
                            value={step.itemCount}
                            onChange={(e) =>
                              updateComposerStep(idx, {
                                itemCount: Math.max(0, Math.min(8, Number(e.target.value) || 0)),
                              })
                            }
                            className="w-full rounded border border-[#26395E] bg-[#0A1120] px-2 py-1 font-mono tabular-nums text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {workflowMode === 'script_directed' && (
          <>
        {/* A. Narration Script */}
        <section className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="narration-script-input"
              className="text-xs font-semibold uppercase tracking-wider text-[#C5CEDD]"
            >
              Bible Story Narration Script
            </label>
            <span className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
              {stats.charCount.toLocaleString()} characters
              <span aria-hidden="true" className="mx-1.5">·</span>
              Est. {formatDurationEstimate(stats.estimatedNarrationSec)}
            </span>
          </div>

          <textarea
            id="narration-script-input"
            value={rawScript}
            onChange={(e) => onScriptChange(e.target.value)}
            placeholder="Paste your complete REVELORA Bible story narration script (Genesis to Revelation, Gospel episodes, or parables). Your words are preserved verbatim and never shortened."
            rows={7}
            className="w-full rounded-lg border border-[#26395E] bg-[#0A1120] px-3.5 py-3 text-sm leading-relaxed text-[#F5EFE2] placeholder:text-[#64748B] focus:outline-none focus:border-[#D4AF37] resize-y min-h-[150px]"
          />

          {/* Optional Voiceover Audio */}
          <div className="flex items-center justify-between gap-3 pt-0.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadAudio(file);
                e.target.value = '';
              }}
              className="hidden"
            />
            {audioTrack ? (
              <div className="flex items-center justify-between w-full gap-2 text-xs text-[#C5CEDD]">
                <span className="truncate">
                  Narration audio: <span className="text-[#F5EFE2]">{audioTrack.fileName}</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span className="font-mono tabular-nums">
                    {formatDurationEstimate(audioTrack.durationSec)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={onClearAudio}
                  aria-label="Remove narration audio"
                  className="p-1 text-[#94A3B8] hover:text-[#F5EFE2] shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={audioLoading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-[#D4AF37] transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {audioLoading
                    ? 'Decoding narration audio...'
                    : 'Optional: attach recorded narration (.mp3, .wav)'}
                </span>
              </button>
            )}
          </div>
          {audioError && <p className="text-xs text-[#F87171]">{audioError}</p>}
        </section>

        {/* B. Video Duration */}
        <section className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#C5CEDD]">
              Video Duration
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
              {targetSec % 60 === 0
                ? `${targetSec / 60} min output`
                : `${formatDurationEstimate(targetSec)} output`}
            </span>
          </div>

          <div
            className="grid grid-cols-4 gap-1.5"
            role="group"
            aria-label="Desired video duration"
          >
            {DURATION_PRESETS.map((preset) => {
              const active = !durationCustomOpen && targetSec === preset.sec;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setDurationCustomOpen(false);
                    setDurationDraft(formatDurationEstimate(preset.sec));
                    onDurationChange(preset.minutes);
                  }}
                  className={`py-2 px-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#D4AF37] bg-[#17223B] text-[#F5EFE2]'
                      : 'border-[#1E2D4A] bg-[#10192D] text-[#94A3B8] hover:text-[#F5EFE2]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setDurationDraft(formatDurationEstimate(targetSec));
                setDurationCustomOpen(true);
              }}
              className={`py-2 px-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                durationCustomOpen || !isDurationPreset
                  ? 'border-[#D4AF37] bg-[#17223B] text-[#F5EFE2]'
                  : 'border-[#1E2D4A] bg-[#10192D] text-[#94A3B8] hover:text-[#F5EFE2]'
              }`}
            >
              Custom
            </button>
          </div>

          {(durationCustomOpen || !isDurationPreset) && (
            <div className="flex items-center gap-2 pt-0.5">
              <input
                type="text"
                inputMode="text"
                aria-label="Custom video duration (e.g. 15:00)"
                value={durationDraft}
                onChange={(e) => {
                  const val = e.target.value;
                  setDurationDraft(val);
                  if (/^\d{1,3}:[0-5]\d$/.test(val.trim())) {
                    const parsed = parseIntervalInputToSec(val, 'mmss', 10, 3600);
                    if (parsed !== null) {
                      onDurationChange(parsed / 60);
                    }
                  }
                }}
                onBlur={commitCustomVideoDuration}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitCustomVideoDuration();
                  }
                }}
                placeholder="15:00"
                className="w-24 rounded-lg border border-[#26395E] bg-[#0A1120] px-2.5 py-1.5 font-mono text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
              />
              <button
                type="button"
                onClick={commitCustomVideoDuration}
                className="px-2.5 py-1.5 rounded-lg border border-[#26395E] bg-[#141E36] text-[11px] font-medium text-[#C5CEDD] hover:text-[#D4AF37] hover:border-[#D4AF37] transition-colors"
              >
                Apply
              </button>
              <span className="text-[11px] text-[#94A3B8]">m:ss (up to 30:00+)</span>
            </div>
          )}

          {effectiveNarrationSec > 0 && (
            <p className="text-[11px] text-[#94A3B8] leading-relaxed">
              {effectiveNarrationSec > targetSec
                ? `Narration runs ${formatDurationEstimate(effectiveNarrationSec)} and plays at natural pace without speeding up or trimming.`
                : `Animation paces ${formatDurationEstimate(effectiveNarrationSec)} of narration naturally and continues calmly across biblical landscapes through ${formatDurationEstimate(targetSec)}.`}
            </p>
          )}
        </section>

        {/* C. Intelligent Biblical Environment & Ecosystem Selector */}
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#C5CEDD]">
              Biblical World &amp; Setting
            </span>
            <span className="text-[11px] text-[#94A3B8]">
              {environmentMode === 'auto' ? 'Script-directed' : 'Manual preset'}
            </span>
          </div>

          <div
            className={`rounded-lg border p-3 space-y-2.5 transition-colors ${
              environmentMode === 'auto'
                ? 'border-[#D4AF37] bg-[#141E36]'
                : 'border-[#1E2D4A] bg-[#10192D]'
            }`}
          >
            <button
              type="button"
              onClick={onSelectAutoEnvironment}
              className="w-full text-left flex items-start gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
            >
              <Compass
                className={`w-4 h-4 mt-0.5 shrink-0 ${
                  environmentMode === 'auto' ? 'text-[#D4AF37]' : 'text-[#94A3B8]'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-[#F5EFE2]">
                  Auto — Directed by Script (Recommended)
                </div>
                <p className="text-[11px] text-[#C5CEDD] leading-relaxed mt-0.5">
                  Reads your complete script (Genesis to Revelation) to select first-century Judean/Galilean towns, supporting cast, wildlife, and accurate historical accuracy tiers.
                </p>
              </div>
            </button>

            <div className="pt-2 border-t border-[#1E2D4A] space-y-1 text-[11px]">
              <div className="flex justify-between gap-2">
                <span className="text-[#94A3B8] shrink-0">Detected era</span>
                <span className="text-[#E5DEC9] text-right truncate">
                  {planningSummary.detectedPeriod}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#94A3B8] shrink-0">Region</span>
                <span className="text-[#E5DEC9] text-right truncate">
                  {planningSummary.primaryRegion}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#94A3B8] shrink-0">Biblical Setting</span>
                <span className="text-[#D4AF37] text-right truncate">
                  {planningSummary.archaeologicalSite}
                </span>
              </div>
              <p className="text-[#94A3B8] leading-relaxed pt-1">
                {planningSummary.climateSummary}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={onOpenPlanningDocument}
                className="inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-md border border-[#26395E] bg-[#0A1120] text-[11px] font-medium text-[#E5DEC9] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors"
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span>Planning Document</span>
              </button>
              <button
                type="button"
                disabled={aiRefining || !rawScript.trim()}
                onClick={onRefineWithAi}
                className="inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-md border border-[#26395E] bg-[#0A1120] text-[11px] font-medium text-[#D4AF37] hover:border-[#D4AF37] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              >
                {aiRefining ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{aiRefining ? 'Refining...' : 'Refine with AI'}</span>
              </button>
            </div>

            {aiRefineError && (
              <p className="text-[11px] text-[#FCA5A5] leading-relaxed pt-0.5">
                {aiRefineError}
              </p>
            )}
          </div>

          <div className="space-y-2 pt-1">
            <span className="block text-[11px] font-medium text-[#94A3B8]">
              Manual setting override (locks uniform biblical backdrop)
            </span>
            <div className="grid grid-cols-2 gap-2">
              {ENVIRONMENTS.map((env) => {
                const active = environmentMode === 'manual' && environment === env.id;
                return (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => onEnvironmentChange(env.id)}
                    className={`text-left rounded-lg border p-2.5 transition-colors flex items-center gap-2.5 ${
                      active
                        ? 'border-[#D4AF37] bg-[#17223B] text-[#F5EFE2]'
                        : 'border-[#1E2D4A] bg-[#10192D] text-[#C5CEDD] hover:text-[#F5EFE2] hover:border-[#2C3F66]'
                    }`}
                  >
                    <span
                      className="w-4 h-7 rounded-xs shrink-0 overflow-hidden flex flex-col border border-black/30"
                      aria-hidden="true"
                    >
                      <span
                        className="h-2/3 w-full"
                        style={{
                          background: `linear-gradient(180deg, ${env.skyPreview[0]}, ${env.skyPreview[1]})`,
                        }}
                      />
                      <span
                        className="h-1/3 w-full"
                        style={{ backgroundColor: env.groundPreview }}
                      />
                    </span>
                    <span className="text-xs font-medium leading-snug">
                      {env.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {environmentMode === 'manual' && environment === EnvironmentId.CUSTOM_ENVIRONMENT && (
            <div className="pt-1">
              <label
                htmlFor="custom-env-input"
                className="block text-[11px] font-medium text-[#C5CEDD] mb-1.5"
              >
                Describe custom biblical environment
              </label>
              <input
                id="custom-env-input"
                type="text"
                value={customEnvironmentDescription}
                onChange={(e) => onCustomEnvironmentChange(e.target.value)}
                placeholder="e.g. Sunlit Capernaum courtyard beside olive groves and Galilean hills"
                className="w-full rounded-lg border border-[#26395E] bg-[#0A1120] px-3 py-2 text-xs text-[#F5EFE2] placeholder:text-[#64748B] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          )}
        </section>

        {/* D. Character Activity Settings */}
        <section className="space-y-3 pt-1 border-t border-[#1E2D4A]">
          <div className="flex items-baseline justify-between gap-2 pt-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#C5CEDD]">
              Character Activity Settings
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
              {formatShortSeconds(activitySettings.walkDurationSec)} walk ·{' '}
              {formatShortSeconds(activitySettings.restDurationSec)} rest
            </span>
          </div>

          {/* Walking Duration Before Pause */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-[#94A3B8]">
              Walking duration before pause (max 35s)
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {WALK_DURATION_PRESETS_SEC.map((preset) => {
                const active =
                  !walkCustomOpen && activitySettings.walkDurationSec === preset.sec;
                return (
                  <button
                    key={preset.sec}
                    type="button"
                    onClick={() => {
                      setWalkCustomOpen(false);
                      setWalkMmssDraft(formatDurationEstimate(preset.sec));
                      updateActivity({ walkDurationSec: preset.sec });
                    }}
                    className={`py-1.5 px-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#D4AF37] bg-[#17223B] text-[#F5EFE2]'
                        : 'border-[#1E2D4A] bg-[#10192D] text-[#94A3B8] hover:text-[#F5EFE2]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setWalkMmssDraft(
                    formatDurationEstimate(
                      Math.min(35, activitySettings.walkDurationSec)
                    )
                  );
                  setWalkCustomOpen(true);
                }}
                className={`py-1.5 px-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  walkCustomOpen || !isWalkPreset
                    ? 'border-[#D4AF37] bg-[#17223B] text-[#F5EFE2]'
                    : 'border-[#1E2D4A] bg-[#10192D] text-[#94A3B8] hover:text-[#F5EFE2]'
                }`}
              >
                Custom
              </button>
            </div>

            {(walkCustomOpen || !isWalkPreset) && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {walkCustomUnit === 'mmss' ? (
                  <input
                    type="text"
                    inputMode="text"
                    aria-label="Custom walking duration in m:ss"
                    value={walkMmssDraft}
                    onChange={(e) => {
                      const val = e.target.value;
                      setWalkMmssDraft(val);
                      if (/^\d{1,3}:[0-5]\d$/.test(val.trim())) {
                        const parsed = parseIntervalInputToSec(val, 'mmss', 5, 35);
                        if (parsed !== null) {
                          updateActivity({ walkDurationSec: parsed });
                        }
                      }
                    }}
                    onBlur={commitWalkMmss}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitWalkMmss();
                      }
                    }}
                    placeholder="0:30"
                    className="w-24 rounded-lg border border-[#26395E] bg-[#0A1120] px-2.5 py-1.5 font-mono text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                  />
                ) : (
                  <input
                    type="number"
                    min={walkCustomUnit === 'sec' ? 5 : 0.1}
                    max={walkCustomUnit === 'sec' ? 35 : 0.58}
                    step={walkCustomUnit === 'sec' ? 1 : 0.1}
                    aria-label="Custom walking duration before fatigue"
                    value={walkCustomDisplayVal}
                    onChange={(e) => {
                      const raw = parseFloat(e.target.value);
                      if (!Number.isFinite(raw)) return;
                      const sec =
                        walkCustomUnit === 'sec'
                          ? Math.max(5, Math.min(35, Math.round(raw)))
                          : Math.max(5, Math.min(35, Math.round(raw * 60)));
                      updateActivity({ walkDurationSec: sec });
                      setWalkMmssDraft(formatDurationEstimate(sec));
                    }}
                    className="w-24 rounded-lg border border-[#26395E] bg-[#0A1120] px-2.5 py-1.5 font-mono text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                  />
                )}
                <div className="inline-flex rounded-lg border border-[#1E2D4A] bg-[#10192D] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      setWalkMmssDraft(
                        formatDurationEstimate(activitySettings.walkDurationSec)
                      );
                      setWalkCustomUnit('mmss');
                    }}
                    className={`px-2 py-1 rounded-md transition-colors ${
                      walkCustomUnit === 'mmss'
                        ? 'bg-[#17223B] text-[#D4AF37]'
                        : 'text-[#94A3B8] hover:text-[#F5EFE2]'
                    }`}
                  >
                    m:ss
                  </button>
                  <button
                    type="button"
                    onClick={() => setWalkCustomUnit('sec')}
                    className={`px-2 py-1 rounded-md transition-colors ${
                      walkCustomUnit === 'sec'
                        ? 'bg-[#17223B] text-[#D4AF37]'
                        : 'text-[#94A3B8] hover:text-[#F5EFE2]'
                    }`}
                  >
                    sec
                  </button>
                  <button
                    type="button"
                    onClick={() => setWalkCustomUnit('min')}
                    className={`px-2 py-1 rounded-md transition-colors ${
                      walkCustomUnit === 'min'
                        ? 'bg-[#17223B] text-[#D4AF37]'
                        : 'text-[#94A3B8] hover:text-[#F5EFE2]'
                    }`}
                  >
                    min
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Rest Duration */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-[#94A3B8]">
              Rest duration
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {REST_DURATION_PRESETS_SEC.map((preset) => {
                const active =
                  !restCustomOpen && activitySettings.restDurationSec === preset.sec;
                return (
                  <button
                    key={preset.sec}
                    type="button"
                    onClick={() => {
                      setRestCustomOpen(false);
                      updateActivity({ restDurationSec: preset.sec });
                    }}
                    className={`py-1.5 px-2 text-xs font-medium rounded-lg border transition-colors ${
                      active
                        ? 'border-[#D4AF37] bg-[#17223B] text-[#F5EFE2]'
                        : 'border-[#1E2D4A] bg-[#10192D] text-[#94A3B8] hover:text-[#F5EFE2]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setRestCustomOpen(true)}
                className={`py-1.5 px-2 text-xs font-medium rounded-lg border transition-colors ${
                  restCustomOpen || !isRestPreset
                    ? 'border-[#D4AF37] bg-[#17223B] text-[#F5EFE2]'
                    : 'border-[#1E2D4A] bg-[#10192D] text-[#94A3B8] hover:text-[#F5EFE2]'
                }`}
              >
                Custom
              </button>
            </div>

            {(restCustomOpen || !isRestPreset) && (
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="number"
                  min={2}
                  max={600}
                  step={1}
                  aria-label="Custom rest duration in seconds"
                  value={Math.round(activitySettings.restDurationSec)}
                  onChange={(e) => {
                    const raw = parseFloat(e.target.value);
                    if (!Number.isFinite(raw)) return;
                    updateActivity({
                      restDurationSec: Math.max(2, Math.min(600, Math.round(raw))),
                    });
                  }}
                  className="w-24 rounded-lg border border-[#26395E] bg-[#0A1120] px-2.5 py-1.5 font-mono text-xs text-[#F5EFE2] focus:outline-none focus:border-[#D4AF37]"
                />
                <span className="text-[11px] text-[#94A3B8]">seconds</span>
              </div>
            )}
          </div>

          {/* Toggleable Movement Behaviours */}
          <div className="space-y-1.5 pt-1">
            <span className="block text-[11px] font-medium text-[#94A3B8]">
              Movement &amp; pacing behaviours
            </span>
            <div className="rounded-lg border border-[#1E2D4A] bg-[#10192D] p-2.5 space-y-2">
              {behaviorToggles.map((item) => {
                const checked = Boolean(activitySettings[item.key]);
                const muted = item.sub && !activitySettings.fatigueEnabled;
                return (
                  <label
                    key={item.key}
                    className={`flex items-center justify-between gap-2 text-xs cursor-pointer select-none ${
                      item.sub ? 'pl-3 border-l border-[#1E2D4A]' : ''
                    } ${muted ? 'opacity-45' : 'text-[#C5CEDD]'}`}
                  >
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        updateActivity({ [item.key]: e.target.checked } as Partial<CharacterActivitySettings>)
                      }
                      className="h-3.5 w-3.5 accent-[#D4AF37] rounded cursor-pointer"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </section>
          </>
        )}
      </div>

      {/* E. Generate Video */}
      <div className="p-5 border-t border-[#1E2D4A] bg-[#0E1729] shrink-0">
        <button
          type="button"
          onClick={onGenerateVideo}
          className="w-full py-3.5 px-5 rounded-lg bg-[#D4AF37] text-[#0A1120] text-sm font-bold tracking-wide hover:bg-[#E5C158] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
        >
          GENERATE STORY VIDEO
        </button>
      </div>
    </aside>
  );
};
