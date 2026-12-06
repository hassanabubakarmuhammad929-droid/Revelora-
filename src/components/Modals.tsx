import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, FileJson, Loader2, Pause, Play, Sparkles, X } from 'lucide-react';
import {
  ActionMode,
  AspectRatio,
  AudioTrackState,
  ComposerSceneStep,
  EnvironmentPlanningDocument,
  ExportFps,
  ExportResolution,
  ExportSettings,
  FacialExpression,
  OverlayConfig,
  ReusableActionPreset,
  SceneConfig,
  SoundDesignConfig,
} from '../types/animation';
import { ACTION_MODE_LABELS } from '../data/presets';
import {
  BIBLICAL_CAST_LIST,
  BiblicalCharacterId,
  getBiblicalCharacterProfile,
} from '../data/characters';
import { renderDocumentaryFrame } from '../engine/environmentRenderer';
import {
  EXPORT_STAGE_LABELS,
  ExportPauseController,
  ExportProgress,
  ExportResult,
  ExportStage,
  getExportDimensions,
  isLikelyMobileDevice,
  renderAndExportVideo,
  supportsHardwareVideoExport,
} from '../engine/videoExporter';
import { StudioModal } from './Header';
import { ActionLibraryModalView } from './ActionLibraryModal';
import supportingCastSheetImg from '../assets/images/biblical_characters_sheet_clean_1796551993433.jpg';

const JESUS_REFERENCE_SHEETS = [
  {
    id: 'locked',
    label: 'Locked Model',
    path: '/assets/aistudio/file_000000004e448210ae3d59c000db90d8_1bc3ae7d.png',
  },
  {
    id: 'simple',
    label: 'Stick Pose',
    path: '/assets/aistudio/file_00000000ed4881f4956c222d5099a685_504c7151.png',
  },
  {
    id: 'scenic',
    label: 'Galilee Scene',
    path: '/assets/aistudio/file_00000000f30081f4a8cca44314e0e8c3_a653ee58.png',
  },
] as const;

interface ModalsProps {
  activeModal: StudioModal;
  onClose: () => void;
  scenes: SceneConfig[];
  selectedScene: SceneConfig;
  planningDocument: EnvironmentPlanningDocument;
  onRefineWithAi?: () => void;
  aiRefining?: boolean;
  aiRefineError?: string | null;
  hasScript?: boolean;
  overlay: OverlayConfig;
  audioTrack: AudioTrackState | null;
  soundConfig: SoundDesignConfig;
  autoStartExport?: boolean;
  actionPresets: ReusableActionPreset[];
  onAddStepToSequence: (step: ComposerSceneStep) => void;
  onSaveCustomPreset: (preset: Omit<ReusableActionPreset, 'id' | 'isBuiltIn'>) => void;
  onDeleteCustomPreset: (presetId: string) => void;
}

export const Modals: React.FC<ModalsProps> = ({
  activeModal,
  onClose,
  scenes,
  selectedScene,
  planningDocument,
  onRefineWithAi,
  aiRefining = false,
  aiRefineError = null,
  hasScript = false,
  overlay,
  audioTrack,
  soundConfig,
  autoStartExport = false,
  actionPresets,
  onAddStepToSequence,
  onSaveCustomPreset,
  onDeleteCustomPreset,
}) => {
  const [isExportActive, setIsExportActive] = useState(false);

  if (activeModal === 'none') return null;

  const handleBackdropClick = () => {
    if (activeModal === 'export' && isExportActive) {
      return;
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 lg:p-6"
      role="dialog"
      aria-modal="true"
      onClick={handleBackdropClick}
    >
      <div
        className={`w-full ${activeModal === 'library' ? 'max-w-5xl' : 'max-w-4xl'} max-h-[88vh] bg-[#10192D] border border-[#1E2D4A] rounded-xl shadow-2xl flex flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {activeModal === 'library' && (
          <ActionLibraryModalView
            presets={actionPresets}
            overlay={overlay}
            onAddStepToSequence={onAddStepToSequence}
            onSaveCustomPreset={onSaveCustomPreset}
            onDeleteCustomPreset={onDeleteCustomPreset}
            onClose={onClose}
          />
        )}

        {activeModal === 'planning' && (
          <PlanningDocumentModalView
            planningDocument={planningDocument}
            onRefineWithAi={onRefineWithAi}
            aiRefining={aiRefining}
            aiRefineError={aiRefineError}
            hasScript={hasScript}
            onClose={onClose}
          />
        )}

        {activeModal === 'character' && (
          <CharacterSheetModalView
            baseScene={selectedScene}
            overlay={overlay}
            onClose={onClose}
          />
        )}

        {activeModal === 'export' && (
          <ExportModalView
            scenes={scenes}
            overlay={overlay}
            audioTrack={audioTrack}
            soundConfig={soundConfig}
            autoStart={autoStartExport}
            onExportingChange={setIsExportActive}
            onClose={() => {
              setIsExportActive(false);
              onClose();
            }}
          />
        )}
      </div>
    </div>
  );
};

const ModalHeader: React.FC<{
  title: string;
  subtitle: string;
  onClose: () => void;
  hideClose?: boolean;
}> = ({ title, subtitle, onClose, hideClose = false }) => (
  <div className="px-6 py-4 border-b border-[#1E2D4A] flex items-start justify-between gap-4 shrink-0">
    <div>
      <h2 className="font-display text-lg font-semibold text-[#F5EFE2]">{title}</h2>
      <p className="text-xs text-[#94A3B8] mt-0.5">{subtitle}</p>
    </div>
    {!hideClose && (
      <button
        type="button"
        onClick={onClose}
        aria-label="Close dialog"
        className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F5EFE2] hover:bg-[#17223B] transition-colors"
      >
        <X className="w-5 h-5" />
      </button>
    )}
  </div>
);

function formatPlanningMarkdown(doc: EnvironmentPlanningDocument): string {
  const lines: string[] = [
    '# REVELORA — Biblical Story & Environment Planning Document',
    '',
    '## Global Script Analysis',
    `- **Detected Biblical Period**: ${doc.summary.detectedPeriod}`,
    `- **Primary Region**: ${doc.summary.primaryRegion}`,
    `- **Primary Biblical Setting**: ${doc.summary.archaeologicalSite}`,
    `- **Climate Summary**: ${doc.summary.climateSummary}`,
    `- **Evidence Overview**: ${doc.summary.evidenceOverview}`,
    `- **Analysis Source**: ${doc.summary.analysisSource === 'gemini_ai' ? 'Gemini AI Refinement' : 'Built-in Script Intelligence Engine'}`,
    '',
    '## Key Environmental & Temporal Transitions',
    ...doc.summary.keyTransitions.map((t) => `- ${t}`),
    '',
    '## Scene Breakdown',
    '',
  ];

  for (const s of doc.scenes) {
    const tierLabel =
      s.historicalAccuracyNotes.tier === 'A_documented_evidence'
        ? 'A — Explicit Scripture & Historical Record'
        : s.historicalAccuracyNotes.tier === 'B_scientific_reconstruction'
          ? 'B — First-Century Historical Context'
          : 'C — Creative Dramatization';

    lines.push(
      `### Scene ${s.sceneNumber} (${s.timeRangeLabel})`,
      `1. **Scene #**: ${s.sceneNumber} (${s.timeRangeLabel})`,
      `2. **Narration**: ${s.narration || '(Ambient continuation)'}`,
      `3. **Biblical Period**: ${s.historicalPeriod}`,
      `4. **Geographic Location**: ${s.geographicLocation}`,
      `5. **Selected Environment**: ${s.selectedEnvironment}`,
      `6. **Terrain & Vegetation**: ${s.terrainAndVegetation}`,
      `7. **Selected Animal Species**: ${s.selectedAnimalSpecies.join(', ') || 'Minimal ambient wildlife'}`,
      `8. **Animal Behaviors**: ${s.animalBehaviors}`,
      `9. **Weather & Lighting**: ${s.weatherAndLighting}`,
      `10. **Main Character Activity**: ${s.mainCharacterActivity}`,
      `11. **Camera Composition**: ${s.cameraComposition}`,
      `12. **Environmental Transition**: ${s.environmentalTransition}`,
      `13. **Scriptural & Historical Notes (${tierLabel})**:`,
      ...(s.historicalAccuracyNotes.documentedEvidence.length > 0
        ? [`   - Explicit Scripture (A): ${s.historicalAccuracyNotes.documentedEvidence.join('; ')}`]
        : []),
      ...(s.historicalAccuracyNotes.reconstructionNotes.length > 0
        ? [`   - Historical Context (B): ${s.historicalAccuracyNotes.reconstructionNotes.join('; ')}`]
        : []),
      ...(s.historicalAccuracyNotes.artisticInterpretation.length > 0
        ? [`   - Creative Dramatization (C): ${s.historicalAccuracyNotes.artisticInterpretation.join('; ')}`]
        : []),
      `14. **Reason for Selection**: ${s.reasonForSelection}`,
      `   - Visual Prompt: ${s.visualPrompt}`,
      `   - Animation Prompt: ${s.animationPrompt}`,
      ''
    );
  }

  return lines.join('\n');
}

const PlanningDocumentModalView: React.FC<{
  planningDocument: EnvironmentPlanningDocument;
  onRefineWithAi?: () => void;
  aiRefining: boolean;
  aiRefineError: string | null;
  hasScript: boolean;
  onClose: () => void;
}> = ({
  planningDocument,
  onRefineWithAi,
  aiRefining,
  aiRefineError,
  hasScript,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(formatPlanningMarkdown(planningDocument));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(planningDocument, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'revelora-story-plan.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const formatTier = (
    tier: EnvironmentPlanningDocument['scenes'][number]['historicalAccuracyNotes']['tier']
  ) => {
    if (tier === 'A_documented_evidence') return 'Tier A — Explicit Scripture';
    if (tier === 'B_scientific_reconstruction') return 'Tier B — First-Century Historical Context';
    return 'Tier C — Creative Dramatization';
  };

  return (
    <>
      <ModalHeader
        title="Biblical Story & Environment Planning Document"
        subtitle="14-field scriptural, geographical, first-century historical, and cinematic blueprint directed by your complete script."
        onClose={onClose}
      />

      <div className="px-6 py-3 border-b border-[#1E2D4A] bg-[#0E1729] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <span className="text-xs text-[#94A3B8]">
          Engine:{' '}
          <span className="text-[#D4AF37] font-medium">
            {planningDocument.summary.analysisSource === 'gemini_ai'
              ? 'Gemini AI Refinement'
              : 'Script Intelligence Engine'}
          </span>
          <span aria-hidden="true" className="mx-2">·</span>
          <span>{planningDocument.scenes.length} scenes mapped</span>
        </span>

        <div className="flex flex-wrap items-center gap-2">
          {onRefineWithAi && (
            <button
              type="button"
              disabled={aiRefining || !hasScript}
              onClick={onRefineWithAi}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#26395E] bg-[#141E36] text-xs font-medium text-[#D4AF37] hover:border-[#D4AF37] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
            >
              {aiRefining ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>{aiRefining ? 'Refining with AI...' : 'Refine with AI'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#26395E] bg-[#141E36] text-xs font-medium text-[#E5DEC9] hover:border-[#D4AF37] transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#D4AF37]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied Markdown' : 'Copy Markdown'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#26395E] bg-[#141E36] text-xs font-medium text-[#E5DEC9] hover:border-[#D4AF37] transition-colors"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>Download JSON</span>
          </button>
        </div>
      </div>

      <div className="p-6 overflow-y-auto space-y-6">
        {aiRefineError && (
          <div className="rounded-lg border border-[#7F1D1D] bg-[#241212] px-4 py-3 text-xs text-[#FCA5A5]">
            {aiRefineError}
          </div>
        )}

        {/* Global Script Analysis Overview */}
        <section className="rounded-lg border border-[#1E2D4A] bg-[#141E36] p-4 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
            Global Biblical Context
          </h3>
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2.5 text-xs">
            <div>
              <dt className="text-[#94A3B8]">Detected Biblical Era</dt>
              <dd className="text-[#F5EFE2] font-medium mt-0.5">
                {planningDocument.summary.detectedPeriod}
              </dd>
            </div>
            <div>
              <dt className="text-[#94A3B8]">Primary Geographic Region</dt>
              <dd className="text-[#F5EFE2] font-medium mt-0.5">
                {planningDocument.summary.primaryRegion}
              </dd>
            </div>
            <div>
              <dt className="text-[#94A3B8]">Biblical Setting / Landmarks</dt>
              <dd className="text-[#F5EFE2] mt-0.5">
                {planningDocument.summary.archaeologicalSite}
              </dd>
            </div>
            <div>
              <dt className="text-[#94A3B8]">Climate &amp; Atmosphere</dt>
              <dd className="text-[#C5CEDD] mt-0.5">
                {planningDocument.summary.climateSummary}
              </dd>
            </div>
            <div className="md:col-span-2">
              <dt className="text-[#94A3B8]">Scriptural &amp; Historical Foundation</dt>
              <dd className="text-[#C5CEDD] mt-0.5 leading-relaxed">
                {planningDocument.summary.evidenceOverview}
              </dd>
            </div>
            {planningDocument.summary.keyTransitions.length > 0 && (
              <div className="md:col-span-2">
                <dt className="text-[#94A3B8]">Narrative &amp; Setting Progression</dt>
                <dd className="text-[#C5CEDD] mt-1 space-y-1">
                  {planningDocument.summary.keyTransitions.map((tr, i) => (
                    <div key={i} className="leading-relaxed">
                      • {tr}
                    </div>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        </section>

        {/* Scene-by-Scene 14-Field Entries */}
        <section className="space-y-4">
          {planningDocument.scenes.map((scene) => (
            <article
              key={scene.sceneId || scene.sceneNumber}
              className="rounded-lg border border-[#1E2D4A] bg-[#0E1729] overflow-hidden"
            >
              <div className="px-4 py-2.5 border-b border-[#1E2D4A] bg-[#141E36] flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#F5EFE2]">
                  Scene {scene.sceneNumber}
                  <span aria-hidden="true" className="mx-2 text-[#64748B]">·</span>
                  <span className="text-[#D4AF37]">{scene.selectedEnvironment}</span>
                </div>
                <span className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
                  {scene.timeRangeLabel}
                </span>
              </div>

              <div className="p-4 space-y-3 text-xs">
                <div>
                  <div className="text-[11px] font-medium text-[#94A3B8]">
                    Narration (verbatim)
                  </div>
                  <blockquote className="mt-1 pl-3 border-l-2 border-[#D4AF37]/60 text-[#F5EFE2] leading-relaxed">
                    {scene.narration || 'Ambient biblical landscape continuation without spoken lines.'}
                  </blockquote>
                </div>

                <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-2.5 pt-1">
                  <div>
                    <dt className="text-[11px] text-[#94A3B8]">Historical Era</dt>
                    <dd className="text-[#E5DEC9] mt-0.5">{scene.historicalPeriod}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#94A3B8]">Geographic Location</dt>
                    <dd className="text-[#E5DEC9] mt-0.5">{scene.geographicLocation}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#94A3B8]">Terrain &amp; Vegetation</dt>
                    <dd className="text-[#C5CEDD] mt-0.5 leading-relaxed">
                      {scene.terrainAndVegetation}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#94A3B8]">Weather &amp; Lighting</dt>
                    <dd className="text-[#C5CEDD] mt-0.5 leading-relaxed">
                      {scene.weatherAndLighting}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#94A3B8]">Selected Wildlife</dt>
                    <dd className="text-[#E5DEC9] mt-0.5 leading-relaxed">
                      {scene.selectedAnimalSpecies.join(', ') || 'Quiet ambient backdrop'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#94A3B8]">Animal Behaviors</dt>
                    <dd className="text-[#C5CEDD] mt-0.5 leading-relaxed">
                      {scene.animalBehaviors}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#94A3B8]">Character Activity</dt>
                    <dd className="text-[#E5DEC9] mt-0.5 leading-relaxed">
                      {scene.mainCharacterActivity}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#94A3B8]">Camera Composition</dt>
                    <dd className="text-[#C5CEDD] mt-0.5 leading-relaxed">
                      {scene.cameraComposition}
                    </dd>
                  </div>
                  <div className="md:col-span-2">
                    <dt className="text-[11px] text-[#94A3B8]">Environmental Transition</dt>
                    <dd className="text-[#C5CEDD] mt-0.5 leading-relaxed">
                      {scene.environmentalTransition}
                    </dd>
                  </div>
                  <div className="md:col-span-2">
                    <dt className="text-[11px] text-[#94A3B8]">
                      Scriptural &amp; Historical Accuracy Notes ({formatTier(scene.historicalAccuracyNotes.tier)})
                    </dt>
                    <dd className="text-[#C5CEDD] mt-1 space-y-1 leading-relaxed">
                      {scene.historicalAccuracyNotes.documentedEvidence.length > 0 && (
                        <div>
                          <span className="text-[#D4AF37]">A · Explicit Scripture:</span>{' '}
                          {scene.historicalAccuracyNotes.documentedEvidence.join('; ')}
                        </div>
                      )}
                      {scene.historicalAccuracyNotes.reconstructionNotes.length > 0 && (
                        <div>
                          <span className="text-[#E5DEC9]">B · Historical Context:</span>{' '}
                          {scene.historicalAccuracyNotes.reconstructionNotes.join('; ')}
                        </div>
                      )}
                      {scene.historicalAccuracyNotes.artisticInterpretation.length > 0 && (
                        <div>
                          <span className="text-[#94A3B8]">C · Creative Dramatization:</span>{' '}
                          {scene.historicalAccuracyNotes.artisticInterpretation.join('; ')}
                        </div>
                      )}
                    </dd>
                  </div>
                  <div className="md:col-span-2">
                    <dt className="text-[11px] text-[#94A3B8]">Reason for Selection</dt>
                    <dd className="text-[#C5CEDD] mt-0.5 leading-relaxed">
                      {scene.reasonForSelection}
                    </dd>
                  </div>
                </dl>

                <details className="pt-1 border-t border-[#1E2D4A]">
                  <summary className="cursor-pointer text-[11px] text-[#94A3B8] hover:text-[#D4AF37] select-none py-1">
                    Visual &amp; Animation Direction Prompts
                  </summary>
                  <div className="pt-1.5 space-y-1.5 text-[11px] text-[#94A3B8] leading-relaxed">
                    <div>
                      <span className="text-[#E5DEC9] font-medium">Visual Prompt:</span>{' '}
                      {scene.visualPrompt}
                    </div>
                    <div>
                      <span className="text-[#E5DEC9] font-medium">Animation Prompt:</span>{' '}
                      {scene.animationPrompt}
                    </div>
                  </div>
                </details>
              </div>
            </article>
          ))}
        </section>
      </div>
    </>
  );
};

const CharacterSheetModalView: React.FC<{
  baseScene: SceneConfig;
  overlay: OverlayConfig;
  onClose: () => void;
}> = ({ baseScene, overlay, onClose }) => {
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const [sheetTab, setSheetTab] = useState<'jesus' | 'cast'>('jesus');
  const [jesusRefIdx, setJesusRefIdx] = useState<number>(0);
  const [previewCastId, setPreviewCastId] = useState<BiblicalCharacterId>('jesus');
  const [previewAction, setPreviewAction] = useState<ActionMode>(
    baseScene.actionMode
  );
  const [previewExpr, setPreviewExpr] = useState<FacialExpression>(
    baseScene.expression
  );

  const activeProfile = getBiblicalCharacterProfile(previewCastId);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const previewCycleSec = 12;
    const previewScene: SceneConfig = {
      ...baseScene,
      id: `char_preview_${previewCastId}_${previewAction}_${previewExpr}`,
      protagonistId: previewCastId,
      supportingCharacters: [],
      durationSec: previewCycleSec,
      cameraFraming: 'closer_character',
      cameraZoom: 1.0,
      walkSpeed: 0.78,
      actionMode: previewAction,
      expression: previewExpr,
      manualActionOnly: true,
    };
    const render = (now: number) => {
      const canvas = previewRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const loopTime = ((now - start) / 1000) % previewCycleSec;
          renderDocumentaryFrame(
            ctx,
            canvas.width,
            canvas.height,
            [previewScene],
            { ...overlay, showChannelTitle: false, showSubscribeButton: false },
            loopTime
          );
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [baseScene, overlay, previewCastId, previewAction, previewExpr]);

  const featuredActions: ActionMode[] = [
    ActionMode.WALK_SLOW,
    ActionMode.WALK_LOOK_AROUND,
    ActionMode.STOP_OBSERVE,
    ActionMode.LOOK_THOUGHTFUL,
    ActionMode.LOOK_HORIZON,
    ActionMode.SIT_ROCK,
    ActionMode.REST_TREE,
    ActionMode.COMMUNITY_CAMPSITE,
    ActionMode.PREPARE_FOOD_FIRE,
    ActionMode.CLOSING_REFLECTION,
  ];
  const expressions: { id: FacialExpression; label: string }[] = [
    { id: FacialExpression.THOUGHTFUL, label: 'Thoughtful' },
    { id: FacialExpression.DETERMINED, label: 'Determined' },
    { id: FacialExpression.CONFIDENT, label: 'Peaceful' },
    { id: FacialExpression.CURIOUS, label: 'Observant' },
    { id: FacialExpression.HAPPY, label: 'Joyful' },
    { id: FacialExpression.SAD, label: 'Sorrowful' },
    { id: FacialExpression.ALERT, label: 'Alert' },
    { id: FacialExpression.PAIN, label: 'Gethsemane' },
  ];

  return (
    <>
      <ModalHeader
        title="REVELORA — Character Reference Sheets"
        subtitle="Consistent Jesus Christ protagonist model sheet & supporting biblical cast compared directly with live animation."
        onClose={onClose}
      />
      <div className="p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#E5DEC9]">
              Official Model Sheets
            </span>
            <div className="inline-flex rounded-lg border border-[#1E2D4A] bg-[#0A1120] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setSheetTab('jesus')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  sheetTab === 'jesus'
                    ? 'bg-[#17223B] text-[#D4AF37]'
                    : 'text-[#94A3B8] hover:text-[#F5EFE2]'
                }`}
              >
                Jesus Reference
              </button>
              <button
                type="button"
                onClick={() => setSheetTab('cast')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  sheetTab === 'cast'
                    ? 'bg-[#17223B] text-[#D4AF37]'
                    : 'text-[#94A3B8] hover:text-[#F5EFE2]'
                }`}
              >
                Supporting Cast
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-[#1E2D4A] overflow-hidden bg-[#070C18]">
            <img
              src={
                sheetTab === 'jesus'
                  ? JESUS_REFERENCE_SHEETS[jesusRefIdx].path
                  : supportingCastSheetImg
              }
              alt={
                sheetTab === 'jesus'
                  ? `REVELORA Jesus Christ reference (${JESUS_REFERENCE_SHEETS[jesusRefIdx].label})`
                  : 'REVELORA biblical supporting characters reference sheet'
              }
              className="w-full h-auto block object-contain"
            />
          </div>

          {sheetTab === 'jesus' && (
            <div className="flex items-center gap-1.5">
              {JESUS_REFERENCE_SHEETS.map((ref, idx) => (
                <button
                  key={ref.id}
                  type="button"
                  onClick={() => setJesusRefIdx(idx)}
                  className={`flex-1 py-1.5 px-2 rounded-md text-[11px] border transition-colors ${
                    jesusRefIdx === idx
                      ? 'border-[#D4AF37]/60 bg-[#17223B] text-[#D4AF37] font-medium'
                      : 'border-[#1E2D4A] bg-[#0A1120] text-[#94A3B8] hover:text-[#F5EFE2]'
                  }`}
                >
                  {ref.label}
                </button>
              ))}
            </div>
          )}

          <div className="rounded-lg border border-[#1E2D4A] bg-[#0E1729] p-3 text-[11px] space-y-1">
            <div className="font-semibold text-[#D4AF37]">
              {activeProfile.name} · {activeProfile.role}
            </div>
            <p className="text-[#C5CEDD] leading-relaxed">
              {activeProfile.visualSummary}
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="text-xs font-medium text-[#E5DEC9]">
            Live Character Preview ({activeProfile.name})
          </div>
          <div className="rounded-lg border border-[#1E2D4A] overflow-hidden bg-[#070C18]">
            <canvas
              ref={previewRef}
              width={640}
              height={360}
              className="w-full h-auto block"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#E5DEC9] mb-2">
              Inspect Cast Member
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-36 overflow-y-auto pr-1">
              {BIBLICAL_CAST_LIST.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setPreviewCastId(ch.id)}
                  className={`py-1.5 px-2 text-left text-[11px] font-medium rounded-md border transition-colors truncate ${
                    previewCastId === ch.id
                      ? 'border-[#D4AF37] bg-[#17223B] text-[#F5EFE2]'
                      : 'border-[#1E2D4A] bg-[#0E1729] text-[#94A3B8] hover:text-[#F5EFE2]'
                  }`}
                >
                  {ch.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#E5DEC9] mb-2">
              Preview Action
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-1">
              {featuredActions.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPreviewAction(m)}
                  className={`py-1.5 px-2.5 text-left text-xs font-medium rounded-md border transition-colors ${
                    previewAction === m
                      ? 'border-[#D4AF37] bg-[#17223B] text-[#F5EFE2]'
                      : 'border-[#1E2D4A] bg-[#0E1729] text-[#94A3B8] hover:text-[#F5EFE2]'
                  }`}
                >
                  {ACTION_MODE_LABELS[m]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#E5DEC9] mb-2">
              Expression
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {expressions.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => setPreviewExpr(e.id)}
                  className={`py-1.5 px-2 text-xs font-medium rounded-md border transition-colors ${
                    previewExpr === e.id
                      ? 'border-[#D4AF37] bg-[#17223B] text-[#F5EFE2]'
                      : 'border-[#1E2D4A] bg-[#0E1729] text-[#94A3B8] hover:text-[#F5EFE2]'
                  }`}
                >
                  {e.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

const EXPORT_STAGE_ORDER: ExportStage[] = [
  'initializing_ffmpeg',
  'rendering_frames',
  'encoding_video',
  'processing_audio',
  'combining_av',
  'finalizing_mp4',
];

const RESOLUTION_OPTIONS: {
  id: ExportResolution;
  label: string;
  sublabel: string;
}[] = [
  { id: '1080p', label: '1080p Full HD', sublabel: '1920×1080 · Default' },
  { id: '720p', label: '720p HD', sublabel: '1280×720 · Faster on mobile' },
  { id: '480p', label: '480p SD', sublabel: '848×480 · Low-memory phones' },
];

const FPS_OPTIONS: {
  id: ExportFps;
  label: string;
  sublabel: string;
}[] = [
  { id: 60, label: '60 FPS · Smooth', sublabel: 'Silky motion' },
  { id: 30, label: '30 FPS · Compact', sublabel: 'Smaller file' },
];

const ExportModalView: React.FC<{
  scenes: SceneConfig[];
  overlay: OverlayConfig;
  audioTrack: AudioTrackState | null;
  soundConfig: SoundDesignConfig;
  autoStart: boolean;
  onExportingChange: (active: boolean) => void;
  onClose: () => void;
}> = ({
  scenes,
  overlay,
  audioTrack,
  soundConfig,
  autoStart,
  onExportingChange,
  onClose,
}) => {
  const hasHardware = supportsHardwareVideoExport();
  const isMobile = isLikelyMobileDevice();
  const [settings, setSettings] = useState<ExportSettings>({
    resolution: isMobile ? '720p' : '1080p',
    fps: hasHardware ? 60 : 30,
    includeAudio: Boolean(audioTrack),
    includeSoundscape: soundConfig.enabled,
  });
  const [isExporting, setIsExporting] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [result, setResult] = useState<ExportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const isPausedRef = useRef(false);
  const resumeResolversRef = useRef<Array<() => void>>([]);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const autoStartedRef = useRef(false);
  const activeResultUrlRef = useRef<string | null>(null);

  useEffect(() => {
    onExportingChange(isExporting);
    if (!isExporting) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isExporting, onExportingChange]);

  useEffect(() => {
    activeResultUrlRef.current = result?.url ?? null;
  }, [result]);

  useEffect(() => {
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
      if (activeResultUrlRef.current) {
        URL.revokeObjectURL(activeResultUrlRef.current);
        activeResultUrlRef.current = null;
      }
    };
  }, []);

  const dims = getExportDimensions(settings.resolution);
  const isEpisode = scenes.some((s) => Boolean(s.video3Meta));
  const targetDuration = scenes.reduce((acc, s) => acc + s.durationSec, 0);
  const video3OverLimit = isEpisode && targetDuration > 1800;
  const totalFramesEstimate = Math.max(
    1,
    Math.round(targetDuration * settings.fps)
  );
  const formatDur = (sec: number) => {
    const w = Math.max(0, Math.round(sec));
    const m = Math.floor(w / 60);
    const s = w % 60;
    return m > 0 ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
  };

  const handleStartExport = async () => {
    setError(null);
    if (result) {
      URL.revokeObjectURL(result.url);
      setResult(null);
    }

    const controller = new AbortController();
    abortRef.current = controller;
    isPausedRef.current = false;
    setIsPaused(false);
    resumeResolversRef.current = [];
    setIsExporting(true);

    const pauseController: ExportPauseController = {
      isPaused: () => isPausedRef.current,
      waitIfPaused: (sig: AbortSignal) => {
        if (!isPausedRef.current) return Promise.resolve();
        return new Promise<void>((resolve, reject) => {
          if (sig.aborted) {
            reject(new DOMException('Aborted', 'AbortError'));
            return;
          }
          const finish = () => {
            sig.removeEventListener('abort', onAbortPause);
            resolve();
          };
          const onAbortPause = () => {
            resumeResolversRef.current = resumeResolversRef.current.filter((fn) => fn !== finish);
            reject(new DOMException('Aborted', 'AbortError'));
          };
          sig.addEventListener('abort', onAbortPause, { once: true });
          resumeResolversRef.current.push(finish);
        });
      },
    };

    setProgress({
      stage: 'initializing_ffmpeg',
      stageLabel: EXPORT_STAGE_LABELS.initializing_ffmpeg,
      elapsedSec: 0,
      totalSec: targetDuration,
      percent: 0,
      currentFrame: 0,
      totalFrames: totalFramesEstimate,
      formatLabel: `${settings.resolution.toUpperCase()} · ${settings.fps} FPS H.264 MP4`,
      detailText: hasHardware
        ? 'Starting hardware H.264 video encoder'
        : 'Starting local FFmpeg.wasm worker',
    });

    try {
      const exported = await renderAndExportVideo({
        scenes,
        overlay,
        aspectRatio: AspectRatio.LANDSCAPE_16_9,
        settings,
        audioTrack,
        soundConfig,
        previewCanvas: previewCanvasRef.current,
        signal: controller.signal,
        pauseController,
        onProgress: (p) => setProgress(p),
      });
      setResult(exported);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('Export cancelled. Temporary files were cleaned up.');
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'FFmpeg export failed in this browser.'
        );
      }
    } finally {
      isPausedRef.current = false;
      setIsPaused(false);
      resumeResolversRef.current.forEach((fn) => fn());
      resumeResolversRef.current = [];
      setIsExporting(false);
      abortRef.current = null;
    }
  };

  useEffect(() => {
    if (autoStart && !autoStartedRef.current) {
      autoStartedRef.current = true;
      void handleStartExport();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart]);

  const handleTogglePauseExport = () => {
    const nextPaused = !isPausedRef.current;
    isPausedRef.current = nextPaused;
    setIsPaused(nextPaused);
    if (!nextPaused) {
      const waiters = resumeResolversRef.current.splice(0);
      waiters.forEach((fn) => fn());
    }
  };

  const handleCancel = () => {
    isPausedRef.current = false;
    setIsPaused(false);
    const waiters = resumeResolversRef.current.splice(0);
    waiters.forEach((fn) => fn());
    if (abortRef.current) {
      abortRef.current.abort();
    }
  };

  const currentStageIndex = progress
    ? EXPORT_STAGE_ORDER.indexOf(progress.stage)
    : -1;

  return (
    <>
      <ModalHeader
        title="Assemble & Download MP4 Video"
        subtitle={`Smooth H.264 yuv420p MP4 (${settings.fps} FPS · AAC) rendered directly on your device.`}
        hideClose={isExporting}
        onClose={() => {
          handleCancel();
          onClose();
        }}
      />

      <div className="p-6 overflow-y-auto space-y-5">
        {!isExporting && !result && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-4">
              <div className="rounded-lg border border-[#1E2D4A] bg-[#141E36] p-4 space-y-2.5">
                <div className="text-xs font-semibold text-[#F5EFE2]">
                  Export Resolution
                </div>
                <div className="space-y-1.5">
                  {RESOLUTION_OPTIONS.map((opt) => {
                    const active = settings.resolution === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setSettings((s) => ({ ...s, resolution: opt.id }))
                        }
                        className={`w-full text-left px-3 py-2 rounded-md border transition-colors flex items-center justify-between gap-2 ${
                          active
                            ? 'border-[#D4AF37] bg-[#17223B] text-[#F5EFE2]'
                            : 'border-[#1E2D4A] bg-[#0E1729] text-[#94A3B8] hover:text-[#F5EFE2]'
                        }`}
                      >
                        <span className="text-xs font-medium">{opt.label}</span>
                        <span className="text-[11px] font-mono tabular-nums text-[#94A3B8]">
                          {opt.sublabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-lg border border-[#1E2D4A] bg-[#141E36] p-4 space-y-2.5">
                <div className="text-xs font-semibold text-[#F5EFE2]">
                  Frame Rate
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {FPS_OPTIONS.map((opt) => {
                    const active = settings.fps === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setSettings((s) => ({ ...s, fps: opt.id }))
                        }
                        className={`text-left px-3 py-2 rounded-md border transition-colors ${
                          active
                            ? 'border-[#D4AF37] bg-[#17223B] text-[#F5EFE2]'
                            : 'border-[#1E2D4A] bg-[#0E1729] text-[#94A3B8] hover:text-[#F5EFE2]'
                        }`}
                      >
                        <div className="text-xs font-medium">{opt.label}</div>
                        <div className="text-[11px] text-[#94A3B8]">
                          {opt.sublabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-lg border border-[#1E2D4A] bg-[#141E36] p-4 space-y-3">
                <div className="text-xs font-semibold text-[#F5EFE2]">
                  Audio Layers
                </div>

                {audioTrack ? (
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <span className="text-xs text-[#C5CEDD]">
                      Include Narration Audio ({audioTrack.fileName})
                    </span>
                    <input
                      type="checkbox"
                      checked={settings.includeAudio}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          includeAudio: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 accent-[#D4AF37]"
                    />
                  </label>
                ) : (
                  <p className="text-xs text-[#94A3B8]">
                    No narration audio file attached — exporting subtle biblical ambience &amp; environmental score bed ready for voiceover in editing.
                  </p>
                )}

                <label className="flex items-center justify-between gap-3 cursor-pointer pt-1">
                  <span className="text-xs text-[#C5CEDD]">
                    Include Environmental Soundscape (-36 dB)
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.includeSoundscape}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        includeSoundscape: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#D4AF37]"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-lg border border-[#1E2D4A] bg-[#141E36] p-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="text-xs font-semibold text-[#F5EFE2]">
                  MP4 Output Specification
                </div>
                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-[#94A3B8]">Encoder</dt>
                    <dd className="text-[#F5EFE2]">
                      {hasHardware ? 'Hardware WebCodecs + FFmpeg' : 'Local FFmpeg.wasm'}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#94A3B8]">Resolution</dt>
                    <dd className="font-mono tabular-nums text-[#F5EFE2]">
                      {dims.width} × {dims.height} (16:9)
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#94A3B8]">Sum of Scenes</dt>
                    <dd className="font-mono tabular-nums text-[#F5EFE2]">
                      {scenes.length} shots · {formatDur(targetDuration)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#94A3B8]">Estimated Runtime</dt>
                    <dd
                      className={`font-mono tabular-nums ${
                        video3OverLimit ? 'text-[#FCA5A5] font-semibold' : 'text-[#D4AF37]'
                      }`}
                    >
                      {formatDur(targetDuration)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#94A3B8]">Total Frames</dt>
                    <dd className="font-mono tabular-nums text-[#F5EFE2]">
                      {totalFramesEstimate.toLocaleString()} ({settings.fps} fps)
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#94A3B8]">Video Format</dt>
                    <dd className="font-mono text-[#F5EFE2]">
                      H.264 · yuv420p · MP4
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#94A3B8]">Audio Track</dt>
                    <dd className="text-[#F5EFE2]">
                      {settings.includeAudio && audioTrack && settings.includeSoundscape
                        ? 'Narration + Ambient (AAC)'
                        : settings.includeAudio && audioTrack
                          ? 'Narration Only (AAC)'
                          : settings.includeSoundscape
                            ? 'Environmental Audio (AAC)'
                            : 'Silent Video'}
                    </dd>
                  </div>
                </dl>
              </div>
              <p className="text-[11px] text-[#94A3B8] pt-4 leading-relaxed">
                All frames and audio are processed locally in small batches on your device with zero uploads.
              </p>
            </div>
          </div>
        )}

        {isExporting && progress && (
          <div className="space-y-4">
            <div className="rounded-lg border border-[#1E2D4A] overflow-hidden bg-[#070C18] flex items-center justify-center max-h-56">
              <canvas
                ref={previewCanvasRef}
                width={640}
                height={360}
                className="max-h-56 w-auto object-contain"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-[#F5EFE2] font-medium">
                  {isPaused ? 'Paused — ready to resume' : progress.stageLabel}
                </span>
                <span className="font-mono tabular-nums text-[#D4AF37] whitespace-nowrap">
                  {progress.percent}% · Frame {progress.currentFrame.toLocaleString()} /{' '}
                  {progress.totalFrames.toLocaleString()}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#17223B] overflow-hidden">
                <div
                  className="h-full bg-[#D4AF37] transition-all duration-150"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
              {progress.detailText && (
                <p className="text-[11px] text-[#94A3B8] font-mono tabular-nums">
                  {progress.detailText}
                </p>
              )}
            </div>

            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 rounded-lg border border-[#1E2D4A] bg-[#0E1729] p-3">
              {EXPORT_STAGE_ORDER.map((stageKey, idx) => {
                const isDone =
                  idx < currentStageIndex ||
                  (stageKey === 'finalizing_mp4' && progress.percent === 100);
                const isCurrent = idx === currentStageIndex && !isDone;
                return (
                  <li
                    key={stageKey}
                    className={`flex items-center gap-2 text-xs ${
                      isDone
                        ? 'text-[#C5CEDD]'
                        : isCurrent
                          ? 'text-[#D4AF37] font-medium'
                          : 'text-[#64748B]'
                    }`}
                  >
                    {isDone ? (
                      <Check className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    ) : isCurrent ? (
                      <Loader2 className={`w-3.5 h-3.5 shrink-0 ${isPaused ? '' : 'animate-spin'}`} />
                    ) : (
                      <span className="w-3.5 h-3.5 inline-flex items-center justify-center font-mono text-[10px] shrink-0">
                        {idx + 1}.
                      </span>
                    )}
                    <span className="truncate">
                      {idx + 1}. {EXPORT_STAGE_LABELS[stageKey]}
                    </span>
                  </li>
                );
              })}
            </ol>

            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] text-[#94A3B8]">
                {isPaused
                  ? 'Render loop paused cleanly between frames.'
                  : 'Keep this browser tab open while encoding on your device.'}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleTogglePauseExport}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D4AF37]/60 bg-[#141E36] text-[#D4AF37] hover:bg-[#1B2846]"
                >
                  {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  <span>{isPaused ? 'Resume' : 'Pause'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-[#26395E] text-[#C5CEDD] hover:text-[#F5EFE2] hover:bg-[#17223B]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {result && (
          <div className="space-y-4">
            <div className="rounded-lg border border-[#1E2D4A] overflow-hidden bg-[#070C18]">
              <video
                src={result.url}
                controls
                playsInline
                preload="metadata"
                className="w-full max-h-72 object-contain"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="text-xs text-[#94A3B8]">
                <span className="font-medium text-[#F5EFE2]">{result.fileName}</span>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span className="font-mono tabular-nums">
                  {result.width}×{result.height}
                </span>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span className="font-mono tabular-nums">
                  {(result.blob.size / (1024 * 1024)).toFixed(2)} MB
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(result.url);
                    setResult(null);
                  }}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-[#26395E] text-[#C5CEDD] hover:text-[#F5EFE2]"
                >
                  Render Again
                </button>
                <a
                  href={result.url}
                  download={result.fileName}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#D4AF37] text-[#0A1120] hover:bg-[#E5C158] transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Download MP4
                </a>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-[#7F1D1D] bg-[#241212] px-4 py-3 text-xs text-[#FCA5A5]">
            {error}
          </div>
        )}

        {!isExporting && !result && video3OverLimit && (
          <div className="rounded-lg border border-[#7F1D1D] bg-[#241212] px-4 py-3 text-xs text-[#FCA5A5]">
            Total estimated runtime ({formatDur(targetDuration)}) exceeds the 30m 00s long-form window. Fit durations in the Storyboard panel before rendering.
          </div>
        )}

        {!isExporting && !result && (
          <div className="pt-3 border-t border-[#1E2D4A] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-[#26395E] text-[#C5CEDD] hover:text-[#F5EFE2]"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleStartExport}
              className="px-5 py-2 text-xs font-semibold rounded-lg bg-[#D4AF37] text-[#0A1120] hover:bg-[#E5C158] transition-colors"
            >
              Start Rendering MP4
            </button>
          </div>
        )}
      </div>
    </>
  );
};
