import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AudioTrackState,
  OverlayConfig,
  SceneConfig,
  SoundDesignConfig,
  SrtCue,
} from '../types/animation';
import { DEFAULT_SOUND_DESIGN_CONFIG } from '../engine/soundscapeEngine';
import { renderDocumentaryFrame } from '../engine/environmentRenderer';
import { preloadBrandingAssets } from '../engine/brandingOverlay';
import { resolveTimelineBehavior } from '../engine/behaviorController';
import { getActiveSrtCueAtTime } from '../engine/video5Renderer';
import {
  CAMERA_FRAMING_LABELS,
  ENVIRONMENTS,
} from '../data/presets';
import { getBiblicalCharacterProfile } from '../data/characters';

interface StageViewportProps {
  scenes: SceneConfig[];
  overlay: OverlayConfig;
  currentTime: number;
  totalDuration: number;
  isPlaying: boolean;
  hasGenerated: boolean;
  onTogglePlay: () => void;
  onRestart: () => void;
  onSeek: (time: number) => void;
  audioTrack: AudioTrackState | null;
  soundEnabled: boolean;
  soundConfig: SoundDesignConfig;
  onSoundConfigChange: (next: SoundDesignConfig) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onAssembleMp4: () => void;
  hideNarrationCaption?: boolean;
  srtCues?: SrtCue[];
}

function formatTimecode(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const StageViewport: React.FC<StageViewportProps> = ({
  scenes,
  overlay,
  currentTime,
  totalDuration,
  isPlaying,
  hasGenerated,
  onTogglePlay,
  onRestart,
  onSeek,
  audioTrack,
  soundEnabled,
  soundConfig,
  onSoundConfigChange,
  isMuted,
  onToggleMute,
  onAssembleMp4,
  hideNarrationCaption = false,
  srtCues,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [assetRevision, setAssetRevision] = useState(0);
  const [mixerOpen, setMixerOpen] = useState(false);
  const mixerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mixerOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (mixerRef.current && !mixerRef.current.contains(e.target as Node)) {
        setMixerOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [mixerOpen]);

  useEffect(() => {
    let active = true;
    if (!overlay.endScreenThumbnailSrc) return;
    void preloadBrandingAssets(overlay).then(() => {
      if (active) {
        setAssetRevision((r) => r + 1);
      }
    });
    return () => {
      active = false;
    };
  }, [overlay]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderDocumentaryFrame(
      ctx,
      canvas.width,
      canvas.height,
      scenes,
      overlay,
      currentTime
    );
  }, [scenes, overlay, currentTime, assetRevision]);

  const { activeScene, behavior } = resolveTimelineBehavior(scenes, currentTime);
  const envMeta = ENVIRONMENTS.find((e) => e.id === activeScene.environment);
  const protagonistName = getBiblicalCharacterProfile(
    activeScene.protagonistId ?? activeScene.video3Meta?.protagonistId ?? 'jesus'
  ).name;
  const castCount =
    (activeScene.supportingCharacters?.length ??
      activeScene.video3Meta?.supportingCharacters?.length ??
      0);
  const activeSrtCue =
    srtCues && srtCues.length > 0
      ? getActiveSrtCueAtTime(srtCues, currentTime)
      : null;
  const activeCaptionText =
    activeSrtCue?.text ?? activeScene.narrationExcerpt ?? '';

  return (
    <section className="flex flex-col flex-1 min-h-0 bg-[#0A1120]">
      {/* Stage Top Info Bar */}
      <div className="px-5 py-3 border-b border-[#1E2D4A] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-[#94A3B8] min-w-0">
          <span className="font-medium text-[#F5EFE2] truncate">
            {activeScene.title || envMeta?.name}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-[#D4AF37] whitespace-nowrap hidden md:inline">
            {protagonistName}
            {castCount > 0 ? ` + ${castCount}` : ''}
          </span>
          <span aria-hidden="true" className="hidden md:inline">·</span>
          <span className="truncate">
            {behavior.behaviorLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap hidden sm:inline">
            {CAMERA_FRAMING_LABELS[activeScene.cameraFraming]}
          </span>
          {activeScene.video3Meta?.accuracyBadge && (
            <>
              <span aria-hidden="true" className="hidden xl:inline">·</span>
              <span className="hidden xl:inline font-mono text-[10px] text-[#C5CEDD] whitespace-nowrap">
                {activeScene.video3Meta.accuracyBadge}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="font-mono text-[11px] tabular-nums text-[#94A3B8] whitespace-nowrap">
            16:9 · 1920×1080
          </span>
          {hasGenerated && (
            <button
              type="button"
              onClick={onAssembleMp4}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#141E36] border border-[#D4AF37]/60 text-[#D4AF37] hover:bg-[#1B2846] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Assemble &amp; Download MP4
            </button>
          )}
        </div>
      </div>

      {/* Central 16:9 Canvas Screening Area */}
      <div className="flex-1 min-h-[220px] p-2 sm:p-3 lg:p-4 flex flex-col items-center justify-center gap-2 overflow-hidden bg-[#070C18]">
        <div className="w-full lg:flex-1 min-h-0 flex items-center justify-center">
          <canvas
            ref={canvasRef}
            width={1280}
            height={720}
            className="block w-full lg:w-auto max-w-full max-h-full rounded-lg border border-[#1E2D4A] shadow-2xl"
            style={{ aspectRatio: '16 / 9' }}
          />
        </div>

        {!hideNarrationCaption && activeCaptionText.trim().length > 0 && (
          <p className="max-w-3xl text-center text-xs text-[#C5CEDD] line-clamp-2 px-4 shrink-0">
            “{activeCaptionText.trim()}”
          </p>
        )}
      </div>

      {/* Transport & Scrubber Bar */}
      <div className="px-5 py-3 border-t border-[#1E2D4A] bg-[#0E1729] flex items-center gap-4">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
            className="w-9 h-9 rounded-lg bg-[#D4AF37] text-[#0A1120] hover:bg-[#E5C158] flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onRestart}
            aria-label="Restart timeline"
            title="Restart from 00:00"
            className="w-9 h-9 rounded-lg border border-[#26395E] text-[#C5CEDD] hover:text-[#F5EFE2] hover:bg-[#17223B] flex items-center justify-center transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {(audioTrack || soundEnabled) && (
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Unmute audio preview' : 'Mute audio preview'}
              title={isMuted ? 'Unmute audio' : 'Mute audio'}
              className="w-9 h-9 rounded-lg border border-[#26395E] text-[#C5CEDD] hover:text-[#F5EFE2] hover:bg-[#17223B] flex items-center justify-center transition-colors"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-[#94A3B8]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#D4AF37]" />
              )}
            </button>
          )}

          <div className="relative" ref={mixerRef}>
            <button
              type="button"
              onClick={() => setMixerOpen((v) => !v)}
              aria-label="Soundscape Mix Controls"
              title="Soundscape & Score Mix"
              className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors ${
                mixerOpen
                  ? 'border-[#D4AF37] bg-[#141E36] text-[#D4AF37]'
                  : 'border-[#26395E] text-[#C5CEDD] hover:text-[#F5EFE2] hover:bg-[#17223B]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {mixerOpen && (
              <div className="absolute bottom-12 left-0 z-40 w-64 rounded-xl border border-[#26395E] bg-[#10192D]/95 backdrop-blur-md shadow-2xl p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#F5EFE2]">
                    Soundscape Mix
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSoundConfigChange({ ...DEFAULT_SOUND_DESIGN_CONFIG })}
                      className="text-[11px] text-[#94A3B8] hover:text-[#D4AF37] transition-colors"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSoundConfigChange({ ...soundConfig, enabled: !soundConfig.enabled })
                      }
                      className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                        soundConfig.enabled
                          ? 'bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40'
                          : 'bg-[#17223B] text-[#94A3B8] border border-[#26395E]'
                      }`}
                    >
                      {soundConfig.enabled ? 'On' : 'Off'}
                    </button>
                  </div>
                </div>

                {[
                  { key: 'ambienceLevel' as const, label: 'Nature Ambience' },
                  { key: 'foleyLevel' as const, label: 'Footsteps & Water Foley' },
                  { key: 'wildlifeLevel' as const, label: 'Doves, Sheep & Fauna' },
                  { key: 'atmosphereLevel' as const, label: 'Biblical Score Bed' },
                ].map(({ key, label }) => (
                  <div key={key} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#C5CEDD]">{label}</span>
                      <span className="font-mono tabular-nums text-[#D4AF37]">
                        {Math.round(soundConfig[key] * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1.4}
                      step={0.05}
                      disabled={!soundConfig.enabled}
                      value={soundConfig[key]}
                      onChange={(e) =>
                        onSoundConfigChange({
                          ...soundConfig,
                          [key]: parseFloat(e.target.value),
                        })
                      }
                      className="studio-slider w-full"
                    />
                  </div>
                ))}

                <div className="space-y-1 pt-1 border-t border-[#1E2D4A]">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#C5CEDD]">Master Presence</span>
                    <span className="font-mono tabular-nums text-[#D4AF37]">
                      {soundConfig.narrationDuckDb} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-36}
                    max={-14}
                    step={1}
                    disabled={!soundConfig.enabled}
                    value={soundConfig.narrationDuckDb}
                    onChange={(e) =>
                      onSoundConfigChange({
                        ...soundConfig,
                        narrationDuckDb: parseInt(e.target.value, 10),
                      })
                    }
                    className="studio-slider w-full"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 flex items-center min-w-0">
          <input
            type="range"
            min={0}
            max={Math.max(1, totalDuration)}
            step={0.1}
            value={Math.min(currentTime, totalDuration)}
            onChange={(e) => onSeek(parseFloat(e.target.value))}
            aria-label="Timeline playhead position"
            className="studio-slider w-full"
          />
        </div>

        <div className="font-mono text-xs tabular-nums text-[#C5CEDD] whitespace-nowrap shrink-0">
          <span className="text-[#F5EFE2]">{formatTimecode(currentTime)}</span>
          <span className="text-[#64748B] mx-1">/</span>
          <span>{formatTimecode(totalDuration)}</span>
        </div>
      </div>
    </section>
  );
};
