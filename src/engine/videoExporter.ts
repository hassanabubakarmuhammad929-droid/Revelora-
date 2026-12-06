import { FFmpeg } from '@ffmpeg/ffmpeg';
import { Muxer, StreamTarget } from 'mp4-muxer';
import {
  AspectRatio,
  AudioTrackState,
  ExportResolution,
  ExportSettings,
  OverlayConfig,
  SceneConfig,
  SoundDesignConfig,
} from '../types/animation';
import { renderDocumentaryFrame } from './environmentRenderer';
import { preloadBrandingAssets } from './brandingOverlay';
import {
  computeNarrationSpeechEnvelope,
  DEFAULT_SOUND_DESIGN_CONFIG,
  renderSoundscapeChunkPcm,
} from './soundscapeEngine';

export function getExportDimensions(
  resolution: ExportResolution = '1080p'
): { width: number; height: number } {
  switch (resolution) {
    case '480p':
      return { width: 848, height: 480 };
    case '720p':
      return { width: 1280, height: 720 };
    case '1080p':
    default:
      return { width: 1920, height: 1080 };
  }
}

export function supportsHardwareVideoExport(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof VideoEncoder !== 'undefined' &&
    typeof VideoFrame !== 'undefined'
  );
}

export function isLikelyMobileDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  const ua = navigator.userAgent || '';
  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua)) {
    return true;
  }
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(max-width: 768px)').matches &&
    (navigator.maxTouchPoints ?? 0) > 0
  );
}

export async function decodeNarrationAudio(
  file: File
): Promise<AudioTrackState> {
  const objectUrl = URL.createObjectURL(file);
  const arrayBuffer = await file.arrayBuffer();
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const buffer = await ctx.decodeAudioData(arrayBuffer);
    const channel = buffer.getChannelData(0);
    const numBars = 120;
    const blockSize = Math.max(1, Math.floor(channel.length / numBars));
    const peaks: number[] = [];
    for (let i = 0; i < numBars; i++) {
      let maxVal = 0;
      const start = i * blockSize;
      const end = Math.min(channel.length, start + blockSize);
      for (let j = start; j < end; j++) {
        const abs = Math.abs(channel[j]);
        if (abs > maxVal) maxVal = abs;
      }
      peaks.push(Math.max(0.08, Math.min(1, maxVal)));
    }
    const speechEnvelope = computeNarrationSpeechEnvelope(buffer);
    return {
      fileName: file.name,
      durationSec: buffer.duration,
      buffer,
      peaks,
      speechEnvelope,
      objectUrl,
      sourceFile: file,
    };
  } finally {
    await ctx.close();
  }
}

export type ExportStage =
  | 'initializing_ffmpeg'
  | 'rendering_frames'
  | 'encoding_video'
  | 'processing_audio'
  | 'combining_av'
  | 'finalizing_mp4';

export const EXPORT_STAGE_LABELS: Record<ExportStage, string> = {
  initializing_ffmpeg: 'Preparing video encoder',
  rendering_frames: 'Rendering animation frames',
  encoding_video: 'Encoding smooth H.264 video',
  processing_audio: 'Processing audio tracks',
  combining_av: 'Combining audio and video',
  finalizing_mp4: 'Finalizing MP4 container',
};

export interface ExportProgress {
  stage: ExportStage;
  stageLabel: string;
  elapsedSec: number;
  totalSec: number;
  percent: number;
  currentFrame: number;
  totalFrames: number;
  formatLabel: string;
  detailText?: string;
}

export interface ExportResult {
  blob: Blob;
  url: string;
  fileName: string;
  durationSec: number;
  width: number;
  height: number;
  mimeType: string;
}

export interface ExportPauseController {
  isPaused: () => boolean;
  waitIfPaused: (signal: AbortSignal) => Promise<void>;
}

const WORK_DIR = '/work';

/**
 * Memory-efficient 1 MiB page store for StreamTarget muxing.
 * Prevents multi-hundred-MB contiguous ArrayBuffer reallocations that crash mobile browsers.
 */
class PagedByteStore {
  private readonly pageSize = 1024 * 1024;
  private pages: (Uint8Array<ArrayBuffer> | undefined)[] = [];
  public totalLength = 0;

  writeAt(data: Uint8Array, position: number): void {
    let srcOff = 0;
    while (srcOff < data.byteLength) {
      const absPos = position + srcOff;
      const pageIdx = Math.floor(absPos / this.pageSize);
      const pageOff = absPos - pageIdx * this.pageSize;
      const take = Math.min(this.pageSize - pageOff, data.byteLength - srcOff);
      let page = this.pages[pageIdx];
      if (!page) {
        page = new Uint8Array(new ArrayBuffer(this.pageSize));
        this.pages[pageIdx] = page;
      }
      page.set(data.subarray(srcOff, srcOff + take), pageOff);
      srcOff += take;
    }
    const endPos = position + data.byteLength;
    if (endPos > this.totalLength) {
      this.totalLength = endPos;
    }
  }

  readBytes(position: number, length: number): Uint8Array {
    const avail = Math.max(0, Math.min(length, this.totalLength - position));
    const out = new Uint8Array(avail);
    let dstOff = 0;
    while (dstOff < avail) {
      const absPos = position + dstOff;
      const pageIdx = Math.floor(absPos / this.pageSize);
      const pageOff = absPos - pageIdx * this.pageSize;
      const take = Math.min(this.pageSize - pageOff, avail - dstOff);
      const page = this.pages[pageIdx];
      if (page) {
        out.set(page.subarray(pageOff, pageOff + take), dstOff);
      }
      dstOff += take;
    }
    return out;
  }

  toBlobParts(): BlobPart[] {
    if (this.totalLength === 0) return [];
    const lastPageIdx = Math.floor((this.totalLength - 1) / this.pageSize);
    const parts: BlobPart[] = [];
    for (let i = 0; i <= lastPageIdx; i++) {
      const page =
        this.pages[i] ?? new Uint8Array(new ArrayBuffer(this.pageSize));
      if (i === lastPageIdx) {
        const rem = this.totalLength - i * this.pageSize;
        parts.push(page.subarray(0, rem));
      } else {
        parts.push(page);
      }
    }
    return parts;
  }

  toUint8Array(): Uint8Array<ArrayBuffer> {
    const out = new Uint8Array(new ArrayBuffer(this.totalLength));
    let offset = 0;
    const lastPageIdx =
      this.totalLength > 0
        ? Math.floor((this.totalLength - 1) / this.pageSize)
        : -1;
    for (let i = 0; i <= lastPageIdx; i++) {
      const page = this.pages[i];
      const take = Math.min(this.pageSize, this.totalLength - offset);
      if (page) {
        out.set(page.subarray(0, take), offset);
      }
      offset += take;
    }
    return out;
  }

  clear(): void {
    this.pages.length = 0;
    this.totalLength = 0;
  }
}

function yieldToMainThread(preferFastChannel = true): Promise<void> {
  if (
    preferFastChannel &&
    typeof MessageChannel !== 'undefined' &&
    typeof document !== 'undefined' &&
    !document.hidden
  ) {
    return new Promise((resolve) => {
      const ch = new MessageChannel();
      ch.port1.onmessage = () => {
        ch.port1.close();
        ch.port2.close();
        resolve();
      };
      ch.port2.postMessage(null);
    });
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function throwIfAborted(signal: AbortSignal): void {
  if (signal.aborted) {
    throw new DOMException('Export cancelled', 'AbortError');
  }
}

function isOutOfMemoryError(err: unknown): boolean {
  const msg =
    err instanceof Error
      ? `${err.name} ${err.message}`
      : typeof err === 'string'
        ? err
        : String(err);
  return /out of memory|cannot enlarge memory|oom|array buffer allocation failed|rangeerror|enomem|allocation failed/i.test(
    msg
  );
}

function normalizeExportError(
  err: unknown,
  resolution: ExportResolution,
  ffmpegLogs: string[]
): Error {
  if (err instanceof DOMException && err.name === 'AbortError') {
    return err;
  }
  if (isOutOfMemoryError(err)) {
    return new Error(
      `Out of memory while exporting at ${resolution}. Try 720p or 480p for lower-memory devices.`
    );
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (ffmpegLogs.length > 0 && !msg.includes('FFmpeg')) {
    const tail = ffmpegLogs.slice(-4).join(' | ');
    return new Error(`${msg} (${tail})`);
  }
  return err instanceof Error ? err : new Error(msg);
}

function decodeBase64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const len = bin.length;
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function canvasToJpegBytesFast(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Uint8Array> {
  try {
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx > 0 && dataUrl.startsWith('data:image/jpeg')) {
      return Promise.resolve(decodeBase64ToBytes(dataUrl.slice(commaIdx + 1)));
    }
  } catch {
    // Fallback to async toBlob if synchronous encoding is unavailable
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(
            new Error(
              'Canvas frame allocation failed — device memory may be exhausted.'
            )
          );
          return;
        }
        try {
          const buf = await blob.arrayBuffer();
          resolve(new Uint8Array(buf));
        } catch (err) {
          reject(err);
        }
      },
      'image/jpeg',
      quality
    );
  });
}

async function fetchAssetAsBlobUrl(
  url: string,
  mimeType: string,
  signal: AbortSignal,
  onDownloadProgress?: (loadedBytes: number, totalBytes: number) => void
): Promise<string> {
  const resp = await fetch(url, { credentials: 'same-origin', signal });
  if (!resp.ok) {
    throw new Error(
      `Failed to load local FFmpeg component (${resp.status} ${resp.statusText}).`
    );
  }
  const totalBytes = parseInt(resp.headers.get('content-length') || '0', 10) || 0;
  const reader = resp.body?.getReader();
  if (!reader) {
    const buf = await resp.arrayBuffer();
    return URL.createObjectURL(new Blob([buf], { type: mimeType }));
  }

  const chunks: Uint8Array[] = [];
  let loadedBytes = 0;
  for (;;) {
    throwIfAborted(signal);
    const { done, value } = await reader.read();
    if (done) break;
    if (value && value.byteLength > 0) {
      chunks.push(value);
      loadedBytes += value.byteLength;
      onDownloadProgress?.(loadedBytes, totalBytes);
    }
  }
  const blob = new Blob(chunks as BlobPart[], { type: mimeType });
  chunks.length = 0;
  return URL.createObjectURL(blob);
}

function verifyMp4ContainerFromReader(
  totalLength: number,
  readSlice: (offset: number, length: number) => Uint8Array
): void {
  if (totalLength < 512) {
    throw new Error('Generated MP4 file is empty or incomplete.');
  }

  let offset = 0;
  let hasFtyp = false;
  let hasMoov = false;
  let hasMdat = false;

  while (offset + 8 <= totalLength) {
    const header = readSlice(offset, 16);
    if (header.byteLength < 8) break;
    const view = new DataView(
      header.buffer,
      header.byteOffset,
      header.byteLength
    );
    let size = view.getUint32(0, false);
    const type = String.fromCharCode(
      header[4],
      header[5],
      header[6],
      header[7]
    );
    if (type === 'ftyp') hasFtyp = true;
    if (type === 'moov') hasMoov = true;
    if (type === 'mdat') hasMdat = true;

    if (size === 1 && header.byteLength >= 16) {
      const hi = view.getUint32(8, false);
      const lo = view.getUint32(12, false);
      size = hi * 4294967296 + lo;
    } else if (size === 0) {
      break;
    }

    if (size < 8 || offset + size > totalLength) {
      break;
    }
    offset += size;
  }

  if (!hasFtyp || !hasMoov || !hasMdat) {
    throw new Error(
      'Generated MP4 failed container verification (missing required MP4 atoms).'
    );
  }
}

function verifyMp4Container(bytes: Uint8Array): void {
  verifyMp4ContainerFromReader(bytes.byteLength, (offset, len) =>
    bytes.subarray(offset, Math.min(bytes.byteLength, offset + len))
  );
}

function getBatchFrameCount(resolution: ExportResolution): number {
  switch (resolution) {
    case '480p':
      return 120;
    case '720p':
      return 90;
    case '1080p':
    default:
      return 60;
  }
}

function getSafeExtension(fileName: string): string {
  const m = fileName.toLowerCase().match(/\.([a-z0-9]{2,5})$/);
  const ext = m?.[1] ?? 'mp3';
  if (['mp3', 'wav', 'm4a', 'aac', 'ogg', 'flac', 'opus', 'webm'].includes(ext)) {
    return ext;
  }
  return 'mp3';
}

function audioBufferToPcmChunk(
  buffer: AudioBuffer,
  startSec: number,
  endSec: number,
  targetRate = 48000
): Uint8Array {
  const dur = Math.max(0.01, endSec - startSec);
  const numSamples = Math.max(1, Math.round(dur * targetRate));
  const out = new Int16Array(numSamples * 2);
  const srcRate = buffer.sampleRate;
  const chL = buffer.getChannelData(0);
  const chR = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : chL;
  const maxSrcIdx = Math.max(0, buffer.length - 1);

  for (let i = 0; i < numSamples; i++) {
    const t = startSec + i / targetRate;
    const srcPos = t * srcRate;
    if (srcPos < 0 || srcPos >= buffer.length) {
      out[i * 2] = 0;
      out[i * 2 + 1] = 0;
      continue;
    }
    const i0 = Math.min(maxSrcIdx, Math.floor(srcPos));
    const i1 = Math.min(maxSrcIdx, i0 + 1);
    const frac = srcPos - i0;
    const l = Math.max(-0.98, Math.min(0.98, chL[i0] * (1 - frac) + chL[i1] * frac));
    const r = Math.max(-0.98, Math.min(0.98, chR[i0] * (1 - frac) + chR[i1] * frac));
    out[i * 2] = l < 0 ? Math.round(l * 32768) : Math.round(l * 32767);
    out[i * 2 + 1] = r < 0 ? Math.round(r * 32768) : Math.round(r * 32767);
  }
  return new Uint8Array(out.buffer);
}

function mixNarrationIntoPlanarChunk(
  buffer: AudioBuffer,
  startSample: number,
  chunkSamples: number,
  sampleRate: number,
  gain: number,
  outL: Float32Array,
  outR: Float32Array
): void {
  const srcRate = buffer.sampleRate;
  const chL = buffer.getChannelData(0);
  const chR = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : chL;
  const maxSrcIdx = Math.max(0, buffer.length - 1);

  for (let i = 0; i < chunkSamples; i++) {
    const t = (startSample + i) / sampleRate;
    const srcPos = t * srcRate;
    if (srcPos < 0 || srcPos >= buffer.length) continue;
    const i0 = Math.min(maxSrcIdx, Math.floor(srcPos));
    const i1 = Math.min(maxSrcIdx, i0 + 1);
    const frac = srcPos - i0;
    outL[i] += (chL[i0] * (1 - frac) + chL[i1] * frac) * gain;
    outR[i] += (chR[i0] * (1 - frac) + chR[i1] * frac) * gain;
  }
}

async function safeDeleteFile(ffmpeg: FFmpeg, path: string): Promise<void> {
  try {
    await ffmpeg.deleteFile(path);
  } catch {
    // ignore missing temp files
  }
}

async function cleanupWorkDir(ffmpeg: FFmpeg): Promise<void> {
  try {
    const entries = await ffmpeg.listDir(WORK_DIR);
    for (const entry of entries) {
      if (entry.name === '.' || entry.name === '..') continue;
      if (!entry.isDir) {
        await safeDeleteFile(ffmpeg, `${WORK_DIR}/${entry.name}`);
      }
    }
  } catch {
    // ignore cleanup failures
  }
}

async function runFfmpegChecked(
  ffmpeg: FFmpeg,
  args: string[],
  signal: AbortSignal,
  logs: string[],
  stepLabel: string
): Promise<void> {
  throwIfAborted(signal);
  const ret = await ffmpeg.exec(args, -1, { signal });
  throwIfAborted(signal);
  if (ret !== 0) {
    const recent = logs.slice(-6).join(' | ');
    throw new Error(
      `FFmpeg failed during ${stepLabel} (exit code ${ret})${recent ? `: ${recent}` : '.'}`
    );
  }
}

async function requestScreenWakeLock(): Promise<{ release: () => Promise<void> } | null> {
  try {
    const nav = navigator as unknown as {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    if (nav.wakeLock && typeof nav.wakeLock.request === 'function') {
      return await nav.wakeLock.request('screen');
    }
  } catch {
    // Wake Lock not supported or disallowed; continue normally
  }
  return null;
}

/**
 * Balanced bitrates tuned for crisp 2D animation AND smooth, stutter-free playback on phones.
 */
function getTargetVideoBitrate(
  resolution: ExportResolution,
  fps: 30 | 60
): number {
  const is60 = fps >= 50;
  switch (resolution) {
    case '480p':
      return is60 ? 2_200_000 : 1_500_000;
    case '720p':
      return is60 ? 4_000_000 : 2_800_000;
    case '1080p':
    default:
      return is60 ? 6_500_000 : 4_500_000;
  }
}

function testVideoEncoderConfigQuick(cfg: VideoEncoderConfig): boolean {
  let encoder: VideoEncoder | null = null;
  try {
    let failed = false;
    encoder = new VideoEncoder({
      output: () => {},
      error: () => {
        failed = true;
      },
    });
    encoder.configure(cfg);
    return !failed && encoder.state === 'configured';
  } catch {
    return false;
  } finally {
    try {
      if (encoder && encoder.state !== 'closed') {
        encoder.close();
      }
    } catch {
      // ignore
    }
  }
}

function testAudioEncoderConfigQuick(cfg: AudioEncoderConfig): boolean {
  let encoder: AudioEncoder | null = null;
  try {
    let failed = false;
    encoder = new AudioEncoder({
      output: () => {},
      error: () => {
        failed = true;
      },
    });
    encoder.configure(cfg);
    return !failed && encoder.state === 'configured';
  } catch {
    return false;
  } finally {
    try {
      if (encoder && encoder.state !== 'closed') {
        encoder.close();
      }
    } catch {
      // ignore
    }
  }
}

/**
 * Finds all valid WebCodecs H.264 configs ordered for maximum mobile player compatibility
 * (Main/Baseline first to eliminate B-frame decoder stutters on phones, prefer-hardware then no-preference).
 */
async function findCandidateVideoEncoderConfigs(
  width: number,
  height: number,
  fps: 30 | 60,
  resolution: ExportResolution
): Promise<VideoEncoderConfig[]> {
  if (!supportsHardwareVideoExport()) return [];

  const bitrate = getTargetVideoBitrate(resolution, fps);
  const needsLevel42 = width * height * fps > 1920 * 1080 * 32;
  const codecs = needsLevel42
    ? ['avc1.4d402a', 'avc1.42e02a', 'avc1.64002a', 'avc1.4d4032', 'avc1.640032']
    : ['avc1.4d4028', 'avc1.42e028', 'avc1.640028', 'avc1.4d401f', 'avc1.42e01f', 'avc1.64001f'];

  const hwModes: HardwareAcceleration[] = ['prefer-hardware', 'no-preference'];
  const valid: VideoEncoderConfig[] = [];
  const seenKeys = new Set<string>();

  for (const hardwareAcceleration of hwModes) {
    for (const codec of codecs) {
      const cfg: VideoEncoderConfig = {
        codec,
        width,
        height,
        bitrate,
        framerate: fps,
        hardwareAcceleration,
        bitrateMode: 'variable',
        avc: { format: 'avc' },
      };
      try {
        let check = await VideoEncoder.isConfigSupported(cfg);
        if (!check.supported) {
          const simpleCfg: VideoEncoderConfig = {
            codec,
            width,
            height,
            bitrate,
            framerate: fps,
            hardwareAcceleration,
            avc: { format: 'avc' },
          };
          check = await VideoEncoder.isConfigSupported(simpleCfg);
        }
        if (check.supported && check.config) {
          const finalCfg: VideoEncoderConfig = {
            ...check.config,
            avc: { format: 'avc' },
          };
          const key = `${finalCfg.codec}|${finalCfg.hardwareAcceleration ?? ''}`;
          if (!seenKeys.has(key) && testVideoEncoderConfigQuick(finalCfg)) {
            seenKeys.add(key);
            valid.push(finalCfg);
          }
        }
      } catch {
        // Try next codec profile
      }
      if (valid.length >= 3) break;
    }
    if (valid.length >= 3) break;
  }

  return valid;
}

async function findSupportedAudioEncoderConfig(): Promise<AudioEncoderConfig | null> {
  if (
    typeof AudioEncoder === 'undefined' ||
    typeof AudioData === 'undefined'
  ) {
    return null;
  }

  for (const sampleRate of [48000, 44100]) {
    for (const bitrate of [128_000, 160_000]) {
      const cfg: AudioEncoderConfig = {
        codec: 'mp4a.40.2',
        sampleRate,
        numberOfChannels: 2,
        bitrate,
      };
      try {
        const check = await AudioEncoder.isConfigSupported(cfg);
        if (
          check.supported &&
          check.config &&
          testAudioEncoderConfigQuick(check.config)
        ) {
          return check.config;
        }
      } catch {
        // Try next bitrate/sample rate
      }
    }
  }
  return null;
}

async function waitForEncoderQueueDrain(
  encoder: EventTarget & { encodeQueueSize: number },
  maxQueue: number,
  signal: AbortSignal,
  label: string
): Promise<void> {
  let lastSize = encoder.encodeQueueSize;
  let lastProgressMs = performance.now();

  while (encoder.encodeQueueSize >= maxQueue) {
    throwIfAborted(signal);
    const curSize = encoder.encodeQueueSize;
    if (curSize < lastSize) {
      lastSize = curSize;
      lastProgressMs = performance.now();
    } else if (performance.now() - lastProgressMs > 12_000) {
      throw new Error(`${label} stalled on hardware queue.`);
    }

    await new Promise<void>((resolve) => {
      let settled = false;
      let timerId: ReturnType<typeof setTimeout> | null = null;
      const done = () => {
        if (settled) return;
        settled = true;
        if (timerId !== null) clearTimeout(timerId);
        encoder.removeEventListener('dequeue', done);
        resolve();
      };
      encoder.addEventListener('dequeue', done, { once: true });
      timerId = setTimeout(done, 12);
    });
  }
}

async function flushWithWatchdog(
  flushPromise: Promise<void>,
  timeoutMs: number,
  label: string
): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    await Promise.race([
      flushPromise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`${label} timed out while flushing buffered frames.`));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

async function loadLocalFfmpeg(params: {
  ffmpeg: FFmpeg;
  ffmpegLogs: string[];
  signal: AbortSignal;
  onProgressPct: (pct: number, detail: string) => void;
}): Promise<void> {
  const { ffmpeg, ffmpegLogs, signal, onProgressPct } = params;

  ffmpeg.on('log', ({ message }) => {
    if (!message) return;
    ffmpegLogs.push(message);
    if (ffmpegLogs.length > 40) {
      ffmpegLogs.shift();
    }
  });

  const baseHref =
    typeof window !== 'undefined'
      ? new URL(import.meta.env.BASE_URL || '/', window.location.origin).href
      : '/';
  const rawWorkerURL = new URL('ffmpeg/ffmpeg-worker.js', baseHref).href;
  const rawCoreURL = new URL('ffmpeg/ffmpeg-core.js', baseHref).href;
  const rawWasmURL = new URL('ffmpeg/ffmpeg-core.wasm', baseHref).href;

  let workerBlobUrl: string | null = null;
  let coreBlobUrl: string | null = null;
  let wasmBlobUrl: string | null = null;
  try {
    const workerResp = await fetch(rawWorkerURL, {
      credentials: 'same-origin',
      signal,
    });
    if (!workerResp.ok) {
      throw new Error(
        `Failed to load local FFmpeg worker (${workerResp.status} ${workerResp.statusText}).`
      );
    }
    const workerText = await workerResp.text();
    if (/^\s*<!doctype|^\s*<html/i.test(workerText)) {
      throw new Error('Local FFmpeg worker returned HTML instead of JavaScript.');
    }
    workerBlobUrl = URL.createObjectURL(
      new Blob([workerText], { type: 'text/javascript' })
    );

    coreBlobUrl = await fetchAssetAsBlobUrl(
      rawCoreURL,
      'text/javascript',
      signal
    );
    wasmBlobUrl = await fetchAssetAsBlobUrl(
      rawWasmURL,
      'application/wasm',
      signal,
      (loaded, total) => {
        const loadedMb = (loaded / (1024 * 1024)).toFixed(1);
        const totalMb = total > 0 ? (total / (1024 * 1024)).toFixed(1) : '30.7';
        const pct = total > 0 ? 1 + (loaded / total) * 1.5 : 1.5;
        onProgressPct(
          pct,
          `Loading audio/video engine (${loadedMb} / ${totalMb} MB)`
        );
      }
    );

    onProgressPct(2, 'Starting local FFmpeg worker');

    let loadTimeoutId: ReturnType<typeof setTimeout> | null = null;
    await Promise.race([
      ffmpeg.load(
        {
          classWorkerURL: workerBlobUrl,
          coreURL: coreBlobUrl,
          wasmURL: wasmBlobUrl,
        },
        { signal }
      ),
      new Promise<never>((_, reject) => {
        loadTimeoutId = setTimeout(() => {
          reject(
            new Error(
              'FFmpeg WebAssembly worker timed out while starting. Reload the page or try 720p/480p.'
            )
          );
        }, 45000);
      }),
    ]).finally(() => {
      if (loadTimeoutId !== null) clearTimeout(loadTimeoutId);
    });
  } finally {
    if (workerBlobUrl) URL.revokeObjectURL(workerBlobUrl);
    if (coreBlobUrl) URL.revokeObjectURL(coreBlobUrl);
    if (wasmBlobUrl) URL.revokeObjectURL(wasmBlobUrl);
  }

  throwIfAborted(signal);
  try {
    await ffmpeg.createDir(WORK_DIR);
  } catch {
    // directory may already exist
  }
  await cleanupWorkDir(ffmpeg);
}

async function prepareAudioTracksInFfmpeg(params: {
  ffmpeg: FFmpeg;
  ffmpegLogs: string[];
  scenes: SceneConfig[];
  audioTrack: AudioTrackState | null;
  soundConfig: SoundDesignConfig;
  includeNarration: boolean;
  includeSoundscape: boolean;
  totalSec: number;
  totalFrames: number;
  signal: AbortSignal;
  emitAudioProgress: (pct: number, detail: string) => void;
}): Promise<{
  narrationInputPath: string | null;
  soundscapeInputPath: string | null;
}> {
  const {
    ffmpeg,
    ffmpegLogs,
    scenes,
    audioTrack,
    soundConfig,
    includeNarration,
    includeSoundscape,
    totalSec,
    signal,
    emitAudioProgress,
  } = params;

  let narrationInputPath: string | null = null;
  let soundscapeInputPath: string | null = null;
  const AUDIO_CHUNK_SEC = 20;

  if (includeNarration && audioTrack) {
    throwIfAborted(signal);
    if (audioTrack.sourceFile && audioTrack.sourceFile.size <= 25 * 1024 * 1024) {
      const ext = getSafeExtension(audioTrack.fileName);
      narrationInputPath = `${WORK_DIR}/narr_in.${ext}`;
      const rawBytes = new Uint8Array(await audioTrack.sourceFile.arrayBuffer());
      throwIfAborted(signal);
      await ffmpeg.writeFile(narrationInputPath, rawBytes, { signal });
    } else {
      const nFlacChunks: string[] = [];
      const narrDur = Math.min(totalSec, audioTrack.durationSec);
      const totalChunks = Math.max(1, Math.ceil(narrDur / AUDIO_CHUNK_SEC));
      for (let c = 0; c < totalChunks; c++) {
        throwIfAborted(signal);
        const s = c * AUDIO_CHUNK_SEC;
        const e = Math.min(narrDur, (c + 1) * AUDIO_CHUNK_SEC);
        const pcmBytes = audioBufferToPcmChunk(audioTrack.buffer, s, e, 48000);
        const pcmPath = `${WORK_DIR}/narr_tmp.pcm`;
        const flacPath = `${WORK_DIR}/narr_seg_${String(c).padStart(3, '0')}.flac`;
        await ffmpeg.writeFile(pcmPath, pcmBytes, { signal });
        await runFfmpegChecked(
          ffmpeg,
          [
            '-f',
            's16le',
            '-ar',
            '48000',
            '-ac',
            '2',
            '-i',
            pcmPath,
            '-c:a',
            'flac',
            flacPath,
          ],
          signal,
          ffmpegLogs,
          `narration chunk ${c + 1}`
        );
        await safeDeleteFile(ffmpeg, pcmPath);
        nFlacChunks.push(flacPath);
      }

      if (nFlacChunks.length === 1) {
        narrationInputPath = `${WORK_DIR}/narr_in.flac`;
        await ffmpeg.rename(nFlacChunks[0], narrationInputPath, { signal });
      } else {
        narrationInputPath = `${WORK_DIR}/narr_in.flac`;
        const nListPath = `${WORK_DIR}/narr_list.txt`;
        await ffmpeg.writeFile(
          nListPath,
          nFlacChunks.map((p) => `file '${p}'`).join('\n') + '\n',
          { signal }
        );
        await runFfmpegChecked(
          ffmpeg,
          [
            '-f',
            'concat',
            '-safe',
            '0',
            '-i',
            nListPath,
            '-c',
            'copy',
            narrationInputPath,
          ],
          signal,
          ffmpegLogs,
          'narration assembly'
        );
        await safeDeleteFile(ffmpeg, nListPath);
        for (const p of nFlacChunks) await safeDeleteFile(ffmpeg, p);
      }
    }
    emitAudioProgress(87, 'Narration loaded for muxing');
  }

  if (includeSoundscape) {
    const envChunks: string[] = [];
    const totalEnvChunks = Math.max(1, Math.ceil(totalSec / AUDIO_CHUNK_SEC));
    let prevTailL: Float32Array | null = null;
    let prevTailR: Float32Array | null = null;

    for (let c = 0; c < totalEnvChunks; c++) {
      throwIfAborted(signal);
      const startSec = c * AUDIO_CHUNK_SEC;
      const endSec = Math.min(totalSec, (c + 1) * AUDIO_CHUNK_SEC);

      const chunkRes = await renderSoundscapeChunkPcm({
        scenes,
        chunkStartSec: startSec,
        chunkEndSec: endSec,
        totalSec,
        audioTrack,
        hasNarration: includeNarration,
        soundConfig,
        sampleRate: 48000,
        prevTailL,
        prevTailR,
      });
      throwIfAborted(signal);

      prevTailL = chunkRes.nextTailL;
      prevTailR = chunkRes.nextTailR;

      const pcmPath = `${WORK_DIR}/env_tmp.pcm`;
      const flacPath = `${WORK_DIR}/env_seg_${String(c).padStart(3, '0')}.flac`;

      await ffmpeg.writeFile(pcmPath, chunkRes.pcmS16Le, { signal });
      await runFfmpegChecked(
        ffmpeg,
        [
          '-f',
          's16le',
          '-ar',
          '48000',
          '-ac',
          '2',
          '-i',
          pcmPath,
          '-c:a',
          'flac',
          flacPath,
        ],
        signal,
        ffmpegLogs,
        `soundscape audio chunk ${c + 1}/${totalEnvChunks}`
      );
      await safeDeleteFile(ffmpeg, pcmPath);
      envChunks.push(flacPath);

      const pct = 87 + ((c + 1) / totalEnvChunks) * 5;
      emitAudioProgress(
        pct,
        `Processed environmental audio ${c + 1}/${totalEnvChunks}`
      );
      await yieldToMainThread(true);
    }

    if (envChunks.length === 1) {
      soundscapeInputPath = `${WORK_DIR}/env_all.flac`;
      await ffmpeg.rename(envChunks[0], soundscapeInputPath, { signal });
    } else {
      soundscapeInputPath = `${WORK_DIR}/env_all.flac`;
      const eListPath = `${WORK_DIR}/env_list.txt`;
      await ffmpeg.writeFile(
        eListPath,
        envChunks.map((p) => `file '${p}'`).join('\n') + '\n',
        { signal }
      );
      await runFfmpegChecked(
        ffmpeg,
        [
          '-f',
          'concat',
          '-safe',
          '0',
          '-i',
          eListPath,
          '-c',
          'copy',
          soundscapeInputPath,
        ],
        signal,
        ffmpegLogs,
        'soundscape track assembly'
      );
      await safeDeleteFile(ffmpeg, eListPath);
      for (const p of envChunks) await safeDeleteFile(ffmpeg, p);
    }
  }

  return { narrationInputPath, soundscapeInputPath };
}

async function muxAudioWithVideoInFfmpeg(params: {
  ffmpeg: FFmpeg;
  ffmpegLogs: string[];
  videoOnlyPath: string;
  narrationInputPath: string | null;
  soundscapeInputPath: string | null;
  outputPath: string;
  exactDurStr: string;
  signal: AbortSignal;
}): Promise<void> {
  const {
    ffmpeg,
    ffmpegLogs,
    videoOnlyPath,
    narrationInputPath,
    soundscapeInputPath,
    outputPath,
    exactDurStr,
    signal,
  } = params;

  if (narrationInputPath && soundscapeInputPath) {
    await runFfmpegChecked(
      ffmpeg,
      [
        '-fflags',
        '+genpts',
        '-i',
        videoOnlyPath,
        '-i',
        narrationInputPath,
        '-i',
        soundscapeInputPath,
        '-filter_complex',
        `[1:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,apad=whole_dur=${exactDurStr},atrim=0:${exactDurStr},volume=0.98[narr];[2:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,apad=whole_dur=${exactDurStr},atrim=0:${exactDurStr},volume=0.88[env];[narr][env]amix=inputs=2:duration=first:normalize=0[aout]`,
        '-map',
        '0:v',
        '-map',
        '[aout]',
        '-c:v',
        'copy',
        '-c:a',
        'aac',
        '-profile:a',
        'aac_low',
        '-b:a',
        '160k',
        '-ar',
        '48000',
        '-ac',
        '2',
        '-t',
        exactDurStr,
        '-avoid_negative_ts',
        'make_zero',
        '-movflags',
        '+faststart',
        outputPath,
      ],
      signal,
      ffmpegLogs,
      'mixing narration and soundscape'
    );
  } else if (narrationInputPath) {
    await runFfmpegChecked(
      ffmpeg,
      [
        '-fflags',
        '+genpts',
        '-i',
        videoOnlyPath,
        '-i',
        narrationInputPath,
        '-filter_complex',
        `[1:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,apad=whole_dur=${exactDurStr},atrim=0:${exactDurStr},volume=0.98[aout]`,
        '-map',
        '0:v',
        '-map',
        '[aout]',
        '-c:v',
        'copy',
        '-c:a',
        'aac',
        '-profile:a',
        'aac_low',
        '-b:a',
        '160k',
        '-ar',
        '48000',
        '-ac',
        '2',
        '-t',
        exactDurStr,
        '-avoid_negative_ts',
        'make_zero',
        '-movflags',
        '+faststart',
        outputPath,
      ],
      signal,
      ffmpegLogs,
      'muxing narration audio'
    );
  } else if (soundscapeInputPath) {
    await runFfmpegChecked(
      ffmpeg,
      [
        '-fflags',
        '+genpts',
        '-i',
        videoOnlyPath,
        '-i',
        soundscapeInputPath,
        '-filter_complex',
        `[1:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,apad=whole_dur=${exactDurStr},atrim=0:${exactDurStr},volume=0.92[aout]`,
        '-map',
        '0:v',
        '-map',
        '[aout]',
        '-c:v',
        'copy',
        '-c:a',
        'aac',
        '-profile:a',
        'aac_low',
        '-b:a',
        '160k',
        '-ar',
        '48000',
        '-ac',
        '2',
        '-t',
        exactDurStr,
        '-avoid_negative_ts',
        'make_zero',
        '-movflags',
        '+faststart',
        outputPath,
      ],
      signal,
      ffmpegLogs,
      'muxing environmental audio'
    );
  } else {
    await runFfmpegChecked(
      ffmpeg,
      [
        '-fflags',
        '+genpts',
        '-i',
        videoOnlyPath,
        '-c:v',
        'copy',
        '-an',
        '-t',
        exactDurStr,
        '-avoid_negative_ts',
        'make_zero',
        '-movflags',
        '+faststart',
        outputPath,
      ],
      signal,
      ffmpegLogs,
      'finalizing silent MP4'
    );
  }
}

async function renderViaWebCodecs(params: {
  scenes: SceneConfig[];
  overlay: OverlayConfig;
  width: number;
  height: number;
  fps: 30 | 60;
  totalSec: number;
  totalFrames: number;
  videoConfig: VideoEncoderConfig;
  audioConfig: AudioEncoderConfig | null;
  includeNarration: boolean;
  includeSoundscape: boolean;
  audioTrack: AudioTrackState | null;
  soundConfig: SoundDesignConfig;
  previewCanvas?: HTMLCanvasElement | null;
  signal: AbortSignal;
  pauseController?: ExportPauseController;
  emitProgress: (
    stage: ExportStage,
    percent: number,
    currentFrame: number,
    elapsedSec: number,
    detailText?: string,
    force?: boolean
  ) => void;
}): Promise<{ store: PagedByteStore; hasMuxedAudio: boolean }> {
  const {
    scenes,
    overlay,
    width,
    height,
    fps,
    totalSec,
    totalFrames,
    videoConfig,
    audioConfig,
    includeNarration,
    includeSoundscape,
    audioTrack,
    soundConfig,
    previewCanvas,
    signal,
    pauseController,
    emitProgress,
  } = params;

  const hasAudio = includeNarration || includeSoundscape;
  const encodeAudioWithWebCodecs = Boolean(hasAudio && audioConfig);
  const muxAudioRate = audioConfig?.sampleRate ?? 48000;
  const exactDurSec = totalFrames / fps;
  const totalAudioSamples = Math.max(1, Math.round(exactDurSec * muxAudioRate));

  const store = new PagedByteStore();
  const muxer = new Muxer({
    target: new StreamTarget({
      chunked: true,
      chunkSize: 1024 * 1024,
      onData: (data, position) => {
        store.writeAt(data, position);
      },
    }),
    video: {
      codec: 'avc',
      width,
      height,
      frameRate: fps,
    },
    audio: encodeAudioWithWebCodecs
      ? {
          codec: 'aac',
          numberOfChannels: 2,
          sampleRate: muxAudioRate,
        }
      : undefined,
    fastStart: {
      expectedVideoChunks: totalFrames + 16,
      expectedAudioChunks: encodeAudioWithWebCodecs
        ? Math.ceil((totalAudioSamples / 1024) * 1.15) + 128
        : 0,
    },
    firstTimestampBehavior: 'offset',
  });

  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const ctx = offscreen.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Unable to initialize 2D canvas context for rendering.');
  }

  const previewCtx = previewCanvas ? previewCanvas.getContext('2d') : null;
  const exportOverlay: OverlayConfig = {
    vignetteStrength: overlay.vignetteStrength,
    showChannelTitle: overlay.showChannelTitle ?? true,
    showSubscribeButton: overlay.showSubscribeButton ?? true,
    endScreenThumbnailSrc: overlay.endScreenThumbnailSrc,
    endScreenTeaserTitle: overlay.endScreenTeaserTitle,
  };

  let videoEncoderError: Error | null = null;
  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => {
      muxer.addVideoChunk(chunk, meta);
    },
    error: (err) => {
      videoEncoderError =
        err instanceof Error ? err : new Error(String(err));
    },
  });

  videoEncoder.configure(videoConfig);

  let lastYieldMs = performance.now();
  let lastPreviewMs = 0;
  const videoProgressSpan = hasAudio ? 80 : 93;
  // 1-second GOP ensures rapid mobile seeking & zero hardware decode stalls
  const keyFrameInterval = fps;

  try {
    for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
      throwIfAborted(signal);
      if (pauseController?.isPaused()) {
        await pauseController.waitIfPaused(signal);
      }
      if (videoEncoderError) throw videoEncoderError;

      const elapsedSec = frameIdx / fps;
      renderDocumentaryFrame(
        ctx,
        width,
        height,
        scenes,
        exportOverlay,
        elapsedSec
      );

      const now = performance.now();
      if (
        previewCanvas &&
        previewCtx &&
        (frameIdx === 0 || now - lastPreviewMs >= 220)
      ) {
        lastPreviewMs = now;
        previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
        previewCtx.drawImage(
          offscreen,
          0,
          0,
          previewCanvas.width,
          previewCanvas.height
        );
      }

      if (videoEncoder.encodeQueueSize >= 4) {
        await waitForEncoderQueueDrain(
          videoEncoder,
          4,
          signal,
          'Video encoder'
        );
        if (videoEncoderError) throw videoEncoderError;
      }

      const timestampUs = Math.round((frameIdx * 1_000_000) / fps);
      const nextTimestampUs = Math.round(((frameIdx + 1) * 1_000_000) / fps);
      const durationUs = Math.max(1, nextTimestampUs - timestampUs);

      const videoFrame = new VideoFrame(offscreen, {
        timestamp: timestampUs,
        duration: durationUs,
      });
      try {
        videoEncoder.encode(videoFrame, {
          keyFrame: frameIdx % keyFrameInterval === 0,
        });
      } finally {
        videoFrame.close();
      }

      const completed = frameIdx + 1;
      const pct = 3 + (completed / totalFrames) * videoProgressSpan;
      emitProgress(
        'encoding_video',
        pct,
        completed,
        elapsedSec,
        `H.264 ${fps} FPS · ${completed.toLocaleString()}/${totalFrames.toLocaleString()} frames`
      );

      if (performance.now() - lastYieldMs >= 24) {
        await yieldToMainThread(true);
        lastYieldMs = performance.now();
      }
    }

    throwIfAborted(signal);
    if (videoEncoderError) throw videoEncoderError;
    await flushWithWatchdog(videoEncoder.flush(), 20_000, 'Video encoder');
    if (videoEncoderError) throw videoEncoderError;
  } catch (err) {
    store.clear();
    throw err;
  } finally {
    try {
      if (videoEncoder.state !== 'closed') {
        videoEncoder.close();
      }
    } catch {
      // ignore close errors
    }
    offscreen.width = 1;
    offscreen.height = 1;
  }

  if (encodeAudioWithWebCodecs && audioConfig) {
    emitProgress(
      'processing_audio',
      84,
      totalFrames,
      totalSec,
      includeNarration && includeSoundscape
        ? 'Mixing narration and environmental soundscape'
        : includeNarration
          ? 'Encoding narration audio (AAC)'
          : 'Synthesizing environmental soundscape (AAC)',
      true
    );

    let audioEncoderError: Error | null = null;
    const audioEncoder = new AudioEncoder({
      output: (chunk, meta) => {
        muxer.addAudioChunk(chunk, meta);
      },
      error: (err) => {
        audioEncoderError =
          err instanceof Error ? err : new Error(String(err));
      },
    });
    audioEncoder.configure(audioConfig);

    const CHUNK_SEC = 10;
    const samplesPerChunk = Math.max(4096, Math.round(CHUNK_SEC * muxAudioRate));
    const PACKET_FRAMES = 2048;
    let prevTailL: Float32Array | null = null;
    let prevTailR: Float32Array | null = null;

    try {
      for (
        let startSample = 0;
        startSample < totalAudioSamples;
        startSample += samplesPerChunk
      ) {
        throwIfAborted(signal);
        if (audioEncoderError) throw audioEncoderError;

        const chunkSamples = Math.min(
          samplesPerChunk,
          totalAudioSamples - startSample
        );
        const startSec = startSample / muxAudioRate;
        const endSec = (startSample + chunkSamples) / muxAudioRate;

        const mixL = new Float32Array(chunkSamples);
        const mixR = new Float32Array(chunkSamples);

        if (includeNarration && audioTrack) {
          mixNarrationIntoPlanarChunk(
            audioTrack.buffer,
            startSample,
            chunkSamples,
            muxAudioRate,
            0.98,
            mixL,
            mixR
          );
        }

        if (includeSoundscape) {
          const chunkRes = await renderSoundscapeChunkPcm({
            scenes,
            chunkStartSec: startSec,
            chunkEndSec: endSec,
            totalSec: exactDurSec,
            audioTrack,
            hasNarration: includeNarration,
            soundConfig,
            sampleRate: muxAudioRate,
            prevTailL,
            prevTailR,
          });
          throwIfAborted(signal);

          prevTailL = chunkRes.nextTailL;
          prevTailR = chunkRes.nextTailR;

          const pcm16 = new Int16Array(
            chunkRes.pcmS16Le.buffer,
            chunkRes.pcmS16Le.byteOffset,
            chunkRes.pcmS16Le.byteLength >> 1
          );
          const envGain = includeNarration ? 0.88 : 0.92;
          const usable = Math.min(chunkSamples, Math.floor(pcm16.length / 2));
          for (let i = 0; i < usable; i++) {
            mixL[i] += (pcm16[i * 2] / 32768) * envGain;
            mixR[i] += (pcm16[i * 2 + 1] / 32768) * envGain;
          }
        }

        for (let i = 0; i < chunkSamples; i++) {
          if (mixL[i] > 0.99) mixL[i] = 0.99;
          else if (mixL[i] < -0.99) mixL[i] = -0.99;
          if (mixR[i] > 0.99) mixR[i] = 0.99;
          else if (mixR[i] < -0.99) mixR[i] = -0.99;
        }

        for (let offset = 0; offset < chunkSamples; offset += PACKET_FRAMES) {
          throwIfAborted(signal);
          if (audioEncoderError) throw audioEncoderError;

          if (audioEncoder.encodeQueueSize >= 8) {
            await waitForEncoderQueueDrain(
              audioEncoder,
              8,
              signal,
              'Audio encoder'
            );
            if (audioEncoderError) throw audioEncoderError;
          }

          const packetFrames = Math.min(PACKET_FRAMES, chunkSamples - offset);
          const planar = new Float32Array(packetFrames * 2);
          planar.set(mixL.subarray(offset, offset + packetFrames), 0);
          planar.set(mixR.subarray(offset, offset + packetFrames), packetFrames);

          const timestampUs = Math.round(
            ((startSample + offset) * 1_000_000) / muxAudioRate
          );
          const audioData = new AudioData({
            format: 'f32-planar',
            sampleRate: muxAudioRate,
            numberOfChannels: 2,
            numberOfFrames: packetFrames,
            timestamp: timestampUs,
            data: planar,
          });
          try {
            audioEncoder.encode(audioData);
          } finally {
            audioData.close();
          }
        }

        const pct = 84 + ((startSample + chunkSamples) / totalAudioSamples) * 11;
        emitProgress(
          'processing_audio',
          pct,
          totalFrames,
          totalSec,
          `Encoding AAC audio · ${Math.min(100, Math.round(((startSample + chunkSamples) / totalAudioSamples) * 100))}%`
        );
        await yieldToMainThread(true);
      }

      throwIfAborted(signal);
      if (audioEncoderError) throw audioEncoderError;
      await flushWithWatchdog(audioEncoder.flush(), 20_000, 'Audio encoder');
      if (audioEncoderError) throw audioEncoderError;
    } catch (err) {
      store.clear();
      throw err;
    } finally {
      try {
        if (audioEncoder.state !== 'closed') {
          audioEncoder.close();
        }
      } catch {
        // ignore close errors
      }
    }
  }

  emitProgress(
    'combining_av',
    97,
    totalFrames,
    totalSec,
    encodeAudioWithWebCodecs
      ? 'Writing faststart MP4 atom index'
      : 'Finalizing H.264 video stream',
    true
  );

  muxer.finalize();
  return {
    store,
    hasMuxedAudio: encodeAudioWithWebCodecs || !hasAudio,
  };
}

export async function renderAndExportVideo(params: {
  scenes: SceneConfig[];
  overlay: OverlayConfig;
  aspectRatio?: AspectRatio;
  settings: ExportSettings;
  audioTrack: AudioTrackState | null;
  soundConfig?: SoundDesignConfig;
  previewCanvas?: HTMLCanvasElement | null;
  signal: AbortSignal;
  pauseController?: ExportPauseController;
  onProgress: (progress: ExportProgress) => void;
}): Promise<ExportResult> {
  const {
    scenes,
    overlay,
    settings,
    audioTrack,
    previewCanvas,
    signal,
    pauseController,
    onProgress,
  } = params;

  const soundConfig = params.soundConfig ?? DEFAULT_SOUND_DESIGN_CONFIG;
  const { width, height } = getExportDimensions(settings.resolution);
  const fps = settings.fps;
  const totalSec = Math.max(0.1, scenes.reduce((acc, s) => acc + s.durationSec, 0));
  const totalFrames = Math.max(1, Math.round(totalSec * fps));
  const formatLabel = `${settings.resolution.toUpperCase()} · ${fps} FPS H.264 MP4`;

  const includeNarration = Boolean(settings.includeAudio && audioTrack);
  const includeSoundscape = Boolean(settings.includeSoundscape && soundConfig.enabled);
  const hasAudio = includeNarration || includeSoundscape;

  const ffmpeg = new FFmpeg();
  const ffmpegLogs: string[] = [];
  let wakeLock: { release: () => Promise<void> } | null = null;
  let wasHidden = false;

  const onVisibility = () => {
    if (document.hidden) {
      wasHidden = true;
    } else if (!signal.aborted && !wakeLock) {
      void requestScreenWakeLock().then((wl) => {
        if (wl) wakeLock = wl;
      });
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  const onAbort = () => {
    try {
      ffmpeg.terminate();
    } catch {
      // ignore termination race
    }
  };
  signal.addEventListener('abort', onAbort, { once: true });

  let lastProgressEmitMs = 0;
  let lastProgressStage: ExportStage | null = null;

  const emitProgress = (
    stage: ExportStage,
    percent: number,
    currentFrame: number,
    elapsedSec: number,
    detailText?: string,
    force = false
  ) => {
    const now = performance.now();
    const clampedPct = Math.max(0, Math.min(100, Math.round(percent)));
    if (
      !force &&
      stage === lastProgressStage &&
      clampedPct < 100 &&
      now - lastProgressEmitMs < 110
    ) {
      return;
    }
    lastProgressEmitMs = now;
    lastProgressStage = stage;
    onProgress({
      stage,
      stageLabel: EXPORT_STAGE_LABELS[stage],
      elapsedSec: Math.min(totalSec, elapsedSec),
      totalSec,
      percent: clampedPct,
      currentFrame: Math.max(0, Math.min(totalFrames, currentFrame)),
      totalFrames,
      formatLabel,
      detailText,
    });
  };

  try {
    wakeLock = await requestScreenWakeLock();

    emitProgress(
      'initializing_ffmpeg',
      1,
      0,
      0,
      'Checking hardware H.264 & AAC encoders'
    );
    throwIfAborted(signal);
    await preloadBrandingAssets(overlay);
    throwIfAborted(signal);

    // =========================================================================
    // TIER 1 & TIER 2: LOW-MEMORY STREAMING WEBCODECS PIPELINE
    // =========================================================================
    const candidateVideoConfigs = await findCandidateVideoEncoderConfigs(
      width,
      height,
      fps,
      settings.resolution
    );
    const audioConfig = hasAudio ? await findSupportedAudioEncoderConfig() : null;

    if (candidateVideoConfigs.length > 0) {
      let webCodecsOutput: { store: PagedByteStore; hasMuxedAudio: boolean } | null =
        null;

      const audioAttempts: (AudioEncoderConfig | null)[] = audioConfig
        ? [audioConfig, null]
        : [null];

      outer: for (const attemptAudioCfg of audioAttempts) {
        for (let cIdx = 0; cIdx < candidateVideoConfigs.length; cIdx++) {
          throwIfAborted(signal);
          const videoConfig = candidateVideoConfigs[cIdx];
          try {
            emitProgress(
              'encoding_video',
              3,
              0,
              0,
              cIdx === 0 && attemptAudioCfg === audioAttempts[0]
                ? `Encoder ready (${fps} fps)`
                : attemptAudioCfg === null && audioConfig !== null
                  ? `Retrying hardware video + FFmpeg audio (${fps} fps)`
                  : `Retrying with compatible H.264 profile (${fps} fps)`,
              true
            );
            webCodecsOutput = await renderViaWebCodecs({
              scenes,
              overlay,
              width,
              height,
              fps,
              totalSec,
              totalFrames,
              videoConfig,
              audioConfig: attemptAudioCfg,
              includeNarration,
              includeSoundscape,
              audioTrack,
              soundConfig,
              previewCanvas,
              signal,
              pauseController,
              emitProgress,
            });
            break outer;
          } catch (wcErr) {
            if (wcErr instanceof DOMException && wcErr.name === 'AbortError') {
              throw wcErr;
            }
            webCodecsOutput = null;
          }
        }
      }

      if (webCodecsOutput) {
        let finalBlob: Blob | null = null;

        if (webCodecsOutput.hasMuxedAudio || !hasAudio) {
          emitProgress(
            'finalizing_mp4',
            98,
            totalFrames,
            totalSec,
            'Verifying final MP4 file',
            true
          );
          throwIfAborted(signal);

          verifyMp4ContainerFromReader(
            webCodecsOutput.store.totalLength,
            (off, len) => webCodecsOutput!.store.readBytes(off, len)
          );
          const parts = webCodecsOutput.store.toBlobParts();
          finalBlob = new Blob(parts, { type: 'video/mp4' });
          webCodecsOutput.store.clear();
        } else {
          // Tier 2: WebCodecs video + local FFmpeg.wasm audio muxing
          emitProgress(
            'processing_audio',
            83,
            totalFrames,
            totalSec,
            'Initializing local FFmpeg worker for audio track',
            true
          );

          await loadLocalFfmpeg({
            ffmpeg,
            ffmpegLogs,
            signal,
            onProgressPct: (pct, detail) =>
              emitProgress('processing_audio', 82 + pct, totalFrames, totalSec, detail),
          });

          const videoOnlyPath = `${WORK_DIR}/wc_video.mp4`;
          const videoBytes = webCodecsOutput.store.toUint8Array();
          webCodecsOutput.store.clear();
          await ffmpeg.writeFile(videoOnlyPath, videoBytes, { signal });

          const { narrationInputPath, soundscapeInputPath } =
            await prepareAudioTracksInFfmpeg({
              ffmpeg,
              ffmpegLogs,
              scenes,
              audioTrack,
              soundConfig,
              includeNarration,
              includeSoundscape,
              totalSec,
              totalFrames,
              signal,
              emitAudioProgress: (pct, detail) =>
                emitProgress('processing_audio', pct, totalFrames, totalSec, detail),
            });

          emitProgress(
            'combining_av',
            93,
            totalFrames,
            totalSec,
            'Combining audio and video streams',
            true
          );

          const outputPath = `${WORK_DIR}/output.mp4`;
          const exactDurStr = (totalFrames / fps).toFixed(4);
          await muxAudioWithVideoInFfmpeg({
            ffmpeg,
            ffmpegLogs,
            videoOnlyPath,
            narrationInputPath,
            soundscapeInputPath,
            outputPath,
            exactDurStr,
            signal,
          });

          await safeDeleteFile(ffmpeg, videoOnlyPath);
          if (narrationInputPath) await safeDeleteFile(ffmpeg, narrationInputPath);
          if (soundscapeInputPath) await safeDeleteFile(ffmpeg, soundscapeInputPath);

          const rawOut = await ffmpeg.readFile(outputPath, 'binary', { signal });
          if (!(rawOut instanceof Uint8Array)) {
            throw new Error('Unexpected output buffer type returned by FFmpeg.');
          }

          emitProgress(
            'finalizing_mp4',
            98,
            totalFrames,
            totalSec,
            'Verifying final MP4 file',
            true
          );
          throwIfAborted(signal);
          verifyMp4Container(rawOut);
          await safeDeleteFile(ffmpeg, outputPath);

          const copyBuf = new Uint8Array(new ArrayBuffer(rawOut.byteLength));
          copyBuf.set(rawOut);
          finalBlob = new Blob([copyBuf], { type: 'video/mp4' });
        }

        const url = URL.createObjectURL(finalBlob);
        const stamp = new Date().toISOString().slice(0, 10);
        const envSlug = (scenes[0]?.environment ?? 'documentary').replace(/_/g, '-');

        emitProgress(
          'finalizing_mp4',
          100,
          totalFrames,
          totalSec,
          'MP4 verified and ready',
          true
        );

        return {
          blob: finalBlob,
          url,
          fileName: `revelora-${envSlug}-${settings.resolution}-${fps}fps-${stamp}.mp4`,
          durationSec: totalFrames / fps,
          width,
          height,
          mimeType: 'video/mp4',
        };
      }
    }

    // =========================================================================
    // TIER 3: FULL LOCAL FFMPEG.WASM FALLBACK (STANDALONE WORKER + BATCHED H.264)
    // =========================================================================
    emitProgress(
      'initializing_ffmpeg',
      1,
      0,
      0,
      'Loading local FFmpeg.wasm video and audio engine',
      true
    );

    await loadLocalFfmpeg({
      ffmpeg,
      ffmpegLogs,
      signal,
      onProgressPct: (pct, detail) =>
        emitProgress('initializing_ffmpeg', pct, 0, 0, detail),
    });

    emitProgress(
      'initializing_ffmpeg',
      3,
      0,
      0,
      'FFmpeg.wasm ready',
      true
    );

    const offscreen = document.createElement('canvas');
    offscreen.width = width;
    offscreen.height = height;
    const ctx = offscreen.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Unable to initialize 2D canvas context for rendering.');
    }

    const previewCtx = previewCanvas ? previewCanvas.getContext('2d') : null;
    const exportOverlay: OverlayConfig = {
      vignetteStrength: overlay.vignetteStrength,
      showChannelTitle: overlay.showChannelTitle ?? true,
      showSubscribeButton: overlay.showSubscribeButton ?? true,
      endScreenThumbnailSrc: overlay.endScreenThumbnailSrc,
      endScreenTeaserTitle: overlay.endScreenTeaserTitle,
    };

    const batchSize = getBatchFrameCount(settings.resolution);
    const jpegQuality = settings.resolution === '1080p' ? 0.86 : 0.85;
    const crf = settings.resolution === '1080p' ? '23' : '24';
    const maxrate =
      settings.resolution === '1080p'
        ? '4500k'
        : settings.resolution === '720p'
          ? '2800k'
          : '1500k';
    const bufsize =
      settings.resolution === '1080p'
        ? '9000k'
        : settings.resolution === '720p'
          ? '5600k'
          : '3000k';

    const segmentPaths: string[] = [];
    const groupPaths: string[] = [];
    const COMPACT_THRESHOLD = 24;

    let completedFrames = 0;
    let maxReportedFrame = 0;
    let batchIndex = 0;
    let groupIndex = 0;
    let activeBatchEncodingFrames = 0;
    let activeBatchBaseFrames = 0;

    let activeMode: 'batch' | 'combine' | 'idle' = 'idle';
    let batchStartMs = 0;

    ffmpeg.on('progress', ({ progress }) => {
      const safeProgress = Number.isFinite(progress) ? progress : 0;
      if (activeMode === 'batch' && activeBatchEncodingFrames > 0) {
        const subRatio = Math.max(0, Math.min(1, safeProgress));
        const weightedFrame = Math.min(
          totalFrames,
          Math.round(activeBatchBaseFrames + activeBatchEncodingFrames * subRatio)
        );
        maxReportedFrame = Math.max(maxReportedFrame, weightedFrame);
        const pct = 3 + (weightedFrame / totalFrames) * 82;
        emitProgress(
          'encoding_video',
          pct,
          maxReportedFrame,
          maxReportedFrame / fps,
          wasHidden
            ? 'Tab was backgrounded — keeping encoding alive'
            : `Encoding H.264 segment ${batchIndex + 1}`
        );
      } else if (activeMode === 'combine') {
        const subRatio = Math.max(0, Math.min(1, safeProgress));
        const pct = 92 + subRatio * 5;
        emitProgress(
          'combining_av',
          pct,
          totalFrames,
          totalSec,
          'Mixing narration and environmental audio with H.264 stream'
        );
      }
    });

    const mjpegBatchPath = `${WORK_DIR}/batch.mjpeg`;
    let lastYieldMs = performance.now();

    for (let startFrame = 0; startFrame < totalFrames; startFrame += batchSize) {
      throwIfAborted(signal);
      if (pauseController?.isPaused()) {
        await pauseController.waitIfPaused(signal);
      }
      const count = Math.min(batchSize, totalFrames - startFrame);
      const frameChunks: Uint8Array[] = new Array(count);
      let totalBatchBytes = 0;

      for (let i = 0; i < count; i++) {
        throwIfAborted(signal);
        if (pauseController?.isPaused()) {
          await pauseController.waitIfPaused(signal);
        }
        const frameIdx = startFrame + i;
        const elapsedSec = frameIdx / fps;

        renderDocumentaryFrame(
          ctx,
          width,
          height,
          scenes,
          exportOverlay,
          elapsedSec
        );

        if (previewCanvas && previewCtx && frameIdx % 15 === 0) {
          previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
          previewCtx.drawImage(
            offscreen,
            0,
            0,
            previewCanvas.width,
            previewCanvas.height
          );
        }

        const jpgBytes = await canvasToJpegBytesFast(offscreen, jpegQuality);
        throwIfAborted(signal);
        frameChunks[i] = jpgBytes;
        totalBatchBytes += jpgBytes.byteLength;

        completedFrames = frameIdx + 1;
        const weightedFrame = startFrame + (i + 1) * 0.42;
        maxReportedFrame = Math.max(maxReportedFrame, Math.round(weightedFrame));
        emitProgress(
          'rendering_frames',
          3 + (weightedFrame / totalFrames) * 82,
          completedFrames,
          elapsedSec,
          `Batch ${batchIndex + 1} · ${i + 1}/${count} frames`
        );

        if (performance.now() - lastYieldMs >= 20) {
          await yieldToMainThread(true);
          lastYieldMs = performance.now();
        }
      }

      const mergedBatch = new Uint8Array(totalBatchBytes);
      let writeOffset = 0;
      for (let i = 0; i < count; i++) {
        mergedBatch.set(frameChunks[i], writeOffset);
        writeOffset += frameChunks[i].byteLength;
      }
      frameChunks.length = 0;
      await ffmpeg.writeFile(mjpegBatchPath, mergedBatch, { signal });

      const segPath = `${WORK_DIR}/seg_${String(batchIndex).padStart(4, '0')}.mp4`;
      activeMode = 'batch';
      activeBatchBaseFrames = startFrame + count * 0.42;
      activeBatchEncodingFrames = count * 0.58;
      batchStartMs = performance.now();

      maxReportedFrame = Math.max(maxReportedFrame, completedFrames);
      emitProgress(
        'encoding_video',
        3 + ((startFrame + count * 0.42) / totalFrames) * 82,
        maxReportedFrame,
        maxReportedFrame / fps,
        `Encoding H.264 batch ${batchIndex + 1}`,
        true
      );

      await runFfmpegChecked(
        ffmpeg,
        [
          '-f',
          'mjpeg',
          '-framerate',
          String(fps),
          '-i',
          mjpegBatchPath,
          '-frames:v',
          String(count),
          '-sws_flags',
          'fast_bilinear',
          '-c:v',
          'libx264',
          '-preset',
          'ultrafast',
          '-tune',
          'fastdecode',
          '-profile:v',
          'main',
          '-level',
          fps > 32 ? '4.2' : '4.0',
          '-pix_fmt',
          'yuv420p',
          '-colorspace',
          'bt709',
          '-color_primaries',
          'bt709',
          '-color_trc',
          'bt709',
          '-color_range',
          'tv',
          '-crf',
          crf,
          '-maxrate',
          maxrate,
          '-bufsize',
          bufsize,
          '-g',
          String(fps),
          '-keyint_min',
          String(fps),
          '-sc_threshold',
          '0',
          '-bf',
          '0',
          '-refs',
          '1',
          '-r',
          String(fps),
          '-vsync',
          'cfr',
          '-video_track_timescale',
          '60000',
          '-an',
          '-f',
          'mp4',
          segPath,
        ],
        signal,
        ffmpegLogs,
        `video batch ${batchIndex + 1}`
      );

      activeMode = 'idle';

      segmentPaths.push(segPath);
      batchIndex++;

      const afterEncodePct = 3 + (completedFrames / totalFrames) * 82;
      const batchMs = Math.round(performance.now() - batchStartMs);
      emitProgress(
        'encoding_video',
        afterEncodePct,
        completedFrames,
        completedFrames / fps,
        `Encoded ${completedFrames}/${totalFrames} frames (${batchMs}ms batch)`,
        true
      );

      if (segmentPaths.length >= COMPACT_THRESHOLD) {
        const listPath = `${WORK_DIR}/grp_list.txt`;
        const grpPath = `${WORK_DIR}/grp_${String(groupIndex).padStart(3, '0')}.mp4`;
        const listContent =
          segmentPaths.map((p) => `file '${p}'`).join('\n') + '\n';
        await ffmpeg.writeFile(listPath, listContent, { signal });
        await runFfmpegChecked(
          ffmpeg,
          [
            '-fflags',
            '+genpts',
            '-f',
            'concat',
            '-safe',
            '0',
            '-i',
            listPath,
            '-c',
            'copy',
            '-avoid_negative_ts',
            'make_zero',
            '-video_track_timescale',
            '60000',
            grpPath,
          ],
          signal,
          ffmpegLogs,
          `segment compaction ${groupIndex + 1}`
        );
        await safeDeleteFile(ffmpeg, listPath);
        for (const p of segmentPaths) {
          await safeDeleteFile(ffmpeg, p);
        }
        segmentPaths.length = 0;
        groupPaths.push(grpPath);
        groupIndex++;
      }

      await yieldToMainThread(true);
      lastYieldMs = performance.now();
    }

    await safeDeleteFile(ffmpeg, mjpegBatchPath);

    const allVideoInputs = [...groupPaths, ...segmentPaths];
    const videoOnlyPath = `${WORK_DIR}/video_only.mp4`;
    if (allVideoInputs.length === 1) {
      await ffmpeg.rename(allVideoInputs[0], videoOnlyPath, { signal });
    } else {
      const vListPath = `${WORK_DIR}/video_list.txt`;
      const vListContent =
        allVideoInputs.map((p) => `file '${p}'`).join('\n') + '\n';
      await ffmpeg.writeFile(vListPath, vListContent, { signal });
      await runFfmpegChecked(
        ffmpeg,
        [
          '-fflags',
          '+genpts',
          '-f',
          'concat',
          '-safe',
          '0',
          '-i',
          vListPath,
          '-c',
          'copy',
          '-avoid_negative_ts',
          'make_zero',
          '-video_track_timescale',
          '60000',
          videoOnlyPath,
        ],
        signal,
        ffmpegLogs,
        'video track assembly'
      );
      await safeDeleteFile(ffmpeg, vListPath);
      for (const p of allVideoInputs) {
        await safeDeleteFile(ffmpeg, p);
      }
    }

    offscreen.width = 1;
    offscreen.height = 1;

    emitProgress(
      'processing_audio',
      85,
      totalFrames,
      totalSec,
      includeNarration && includeSoundscape
        ? 'Preparing narration and synchronized soundscape'
        : includeNarration
          ? 'Preparing narration audio'
          : includeSoundscape
            ? 'Synthesizing environmental soundscape'
            : 'Preparing silent video container'
    );

    const { narrationInputPath, soundscapeInputPath } =
      await prepareAudioTracksInFfmpeg({
        ffmpeg,
        ffmpegLogs,
        scenes,
        audioTrack,
        soundConfig,
        includeNarration,
        includeSoundscape,
        totalSec,
        totalFrames,
        signal,
        emitAudioProgress: (pct, detail) =>
          emitProgress('processing_audio', pct, totalFrames, totalSec, detail),
      });

    emitProgress(
      'combining_av',
      92,
      totalFrames,
      totalSec,
      'Combining audio and video streams'
    );

    const outputPath = `${WORK_DIR}/output.mp4`;
    const exactDurStr = (totalFrames / fps).toFixed(4);
    activeMode = 'combine';

    await muxAudioWithVideoInFfmpeg({
      ffmpeg,
      ffmpegLogs,
      videoOnlyPath,
      narrationInputPath,
      soundscapeInputPath,
      outputPath,
      exactDurStr,
      signal,
    });

    activeMode = 'idle';

    await safeDeleteFile(ffmpeg, videoOnlyPath);
    if (narrationInputPath) await safeDeleteFile(ffmpeg, narrationInputPath);
    if (soundscapeInputPath) await safeDeleteFile(ffmpeg, soundscapeInputPath);

    emitProgress(
      'finalizing_mp4',
      98,
      totalFrames,
      totalSec,
      'Verifying final MP4 file'
    );
    throwIfAborted(signal);

    const rawOutput = await ffmpeg.readFile(outputPath, 'binary', { signal });
    if (!(rawOutput instanceof Uint8Array)) {
      throw new Error('Unexpected output buffer type returned by FFmpeg.');
    }

    verifyMp4Container(rawOutput);
    await safeDeleteFile(ffmpeg, outputPath);

    const mp4Copy = new Uint8Array(new ArrayBuffer(rawOutput.byteLength));
    mp4Copy.set(rawOutput);
    const blob = new Blob([mp4Copy], { type: 'video/mp4' });
    const url = URL.createObjectURL(blob);
    const stamp = new Date().toISOString().slice(0, 10);
    const envSlug = (scenes[0]?.environment ?? 'documentary').replace(/_/g, '-');

    emitProgress(
      'finalizing_mp4',
      100,
      totalFrames,
      totalSec,
      'MP4 verified and ready'
    );

    return {
      blob,
      url,
      fileName: `revelora-${envSlug}-${settings.resolution}-${fps}fps-${stamp}.mp4`,
      durationSec: totalFrames / fps,
      width,
      height,
      mimeType: 'video/mp4',
    };
  } catch (err) {
    throw normalizeExportError(err, settings.resolution, ffmpegLogs);
  } finally {
    signal.removeEventListener('abort', onAbort);
    document.removeEventListener('visibilitychange', onVisibility);
    if (wakeLock) {
      await wakeLock.release().catch(() => {});
    }
    try {
      await cleanupWorkDir(ffmpeg);
    } catch {
      // ignore
    }
    try {
      ffmpeg.terminate();
    } catch {
      // ignore
    }
  }
}
