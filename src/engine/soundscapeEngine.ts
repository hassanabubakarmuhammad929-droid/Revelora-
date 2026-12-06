import {
  ActionMode,
  AudioTrackState,
  BabyCareMode,
  CharacterBehaviorState,
  EnvironmentId,
  PropType,
  SceneConfig,
  SoundDesignConfig,
  WeatherType,
} from '../types/animation';
import type { BehaviorFrameState } from './behaviorController';
import {
  AudioVisualContext,
  evaluateAudioVisualContext,
  GroundSurfaceKind,
} from './environmentRenderer';
import {
  getSpeciesSpec,
  isMegafaunaSpecies,
  WildlifeAudioGroup,
  WildlifeSpecies,
} from './wildlifeCatalog';
import { MegafaunaVocalKind } from './wildlifeSimulation';

export const DEFAULT_SOUND_DESIGN_CONFIG: SoundDesignConfig = {
  enabled: true,
  narrationDuckDb: -22, // Rich documentary presence underneath narration
  ambienceLevel: 0.66, // 15% quieter environmental bed (0.78 * 0.85)
  foleyLevel: 0.86,
  wildlifeLevel: 0.70, // 15% quieter environmental wildlife bed (0.82 * 0.85)
  atmosphereLevel: 0.76,
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function dbToLinear(db: number): number {
  return Math.pow(10, db / 20);
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Extracts a smooth 10 Hz voice-activity envelope [0..1] from narration audio.
 * Values near 1 indicate active speech; values near 0 indicate narration pauses
 * where footsteps, fire crackle, and natural ambience can subtly breathe upward.
 */
export function computeNarrationSpeechEnvelope(buffer: AudioBuffer): Float32Array {
  const sampleRate = buffer.sampleRate;
  const channel = buffer.getChannelData(0);
  const hopSamples = Math.max(1, Math.floor(sampleRate * 0.1)); // 10 Hz
  const numFrames = Math.max(1, Math.ceil(channel.length / hopSamples));
  const env = new Float32Array(numFrames);

  let smoothed = 0;
  for (let i = 0; i < numFrames; i++) {
    const start = i * hopSamples;
    const end = Math.min(channel.length, start + hopSamples);
    let sumSq = 0;
    for (let j = start; j < end; j++) {
      const s = channel[j];
      sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, end - start));
    // Speech RMS typically sits between 0.015 and 0.25
    const active = clamp((rms - 0.012) / 0.075, 0, 1);
    const coeff = active > smoothed ? 0.65 : 0.22; // fast duck attack, gentle release
    smoothed = smoothed + (active - smoothed) * coeff;
    env[i] = smoothed;
  }
  return env;
}

function sampleSpeechActivityAtTime(
  audioTrack: AudioTrackState | null,
  timeSec: number
): number {
  if (
    !audioTrack ||
    !audioTrack.speechEnvelope ||
    audioTrack.durationSec <= 0 ||
    timeSec < 0 ||
    timeSec >= audioTrack.durationSec
  ) {
    return 0;
  }
  const env = audioTrack.speechEnvelope;
  const idxF = timeSec * 10;
  const i0 = Math.min(env.length - 1, Math.floor(idxF));
  const i1 = Math.min(env.length - 1, i0 + 1);
  const frac = idxF - Math.floor(idxF);
  return env[i0] * (1 - frac) + env[i1] * frac;
}

interface MixGainTargets {
  ambienceGain: number;
  foleyGain: number;
  wildlifeGain: number;
  atmosphereGain: number;
}

function computeDynamicMixGains(
  config: SoundDesignConfig,
  hasNarration: boolean,
  speechActivity: number
): MixGainTargets {
  if (!config.enabled) {
    return { ambienceGain: 0, foleyGain: 0, wildlifeGain: 0, atmosphereGain: 0 };
  }

  // Broadcast documentary presence (-22 dB default under narration, lifting during pauses)
  const baseUnderNarration = dbToLinear(clamp(config.narrationDuckDb, -40, -12));

  if (!hasNarration) {
    // Rich, enveloping documentary soundscape when playing without voiceover
    const soloGain = clamp(baseUnderNarration * 2.8, 0.09, 0.34);
    return {
      ambienceGain: soloGain * config.ambienceLevel,
      foleyGain: soloGain * 1.24 * config.foleyLevel,
      wildlifeGain: soloGain * 1.06 * config.wildlifeLevel,
      atmosphereGain: soloGain * 0.92 * config.atmosphereLevel,
    };
  }

  // Smoothly let footsteps, water foley, fire crackle, and wildlife bloom during pauses
  const pauseLift = 1 - clamp(speechActivity, 0, 1);
  return {
    ambienceGain: baseUnderNarration * (0.9 + pauseLift * 0.5) * config.ambienceLevel,
    foleyGain: baseUnderNarration * (1.1 + pauseLift * 0.65) * config.foleyLevel,
    wildlifeGain: baseUnderNarration * (0.9 + pauseLift * 0.55) * config.wildlifeLevel,
    atmosphereGain: baseUnderNarration * (0.8 + pauseLift * 0.45) * config.atmosphereLevel,
  };
}

interface NoiseBank {
  pinkLoop: AudioBuffer;
  brownLoop: AudioBuffer;
  burstWhite: AudioBuffer;
  burstGritty: AudioBuffer;
}

function createNoiseBank(ctx: BaseAudioContext): NoiseBank {
  const sr = ctx.sampleRate;
  const loopLen = Math.floor(sr * 4.0);
  const crossLen = Math.floor(sr * 0.25);

  // 1. Pink noise loop (Voss-McCartney / Paul Kellet filter)
  const pinkLoop = ctx.createBuffer(2, loopLen, sr);
  const brownLoop = ctx.createBuffer(2, loopLen, sr);

  for (let ch = 0; ch < 2; ch++) {
    const pData = pinkLoop.getChannelData(ch);
    const bData = brownLoop.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    let lastBrown = 0;
    const rawLen = loopLen + crossLen;
    const rawPink = new Float32Array(rawLen);
    const rawBrown = new Float32Array(rawLen);

    for (let i = 0; i < rawLen; i++) {
      const white = seededRand(i * 1.13 + ch * 719.3) * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      rawPink[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;

      lastBrown = (lastBrown + 0.024 * white) / 1.024;
      rawBrown[i] = clamp(lastBrown * 3.2, -1, 1);
    }

    // Seamless crossfade wrap so loop boundary has zero click
    for (let i = 0; i < loopLen; i++) {
      if (i < crossLen) {
        const w = i / crossLen;
        pData[i] = rawPink[i] * w + rawPink[loopLen + i] * (1 - w);
        bData[i] = rawBrown[i] * w + rawBrown[loopLen + i] * (1 - w);
      } else {
        pData[i] = rawPink[i];
        bData[i] = rawBrown[i];
      }
    }
  }

  // 2. Short transient noise buffers
  const burstLen = Math.floor(sr * 0.5);
  const burstWhite = ctx.createBuffer(1, burstLen, sr);
  const burstGritty = ctx.createBuffer(1, burstLen, sr);
  const wArr = burstWhite.getChannelData(0);
  const gArr = burstGritty.getChannelData(0);
  for (let i = 0; i < burstLen; i++) {
    const n1 = seededRand(i * 3.7 + 9.2) * 2 - 1;
    const n2 = seededRand(i * 7.1 + 2.4);
    wArr[i] = n1;
    // Gritty impulse spikes for snow/sand/gravel/fire crackle
    gArr[i] = n2 > 0.72 ? n1 * 1.45 : n1 * 0.35;
  }

  return { pinkLoop, brownLoop, burstWhite, burstGritty };
}

interface BiomeAmbienceTarget {
  windLowGain: number;
  windHighGain: number;
  windHighFreq: number;
  coldWindGain: number;
  foliageGain: number;
  riverGain: number;
  rainGain: number;
  fireBedGain: number;
  caveAirGain: number;
  droneGain: number;
  droneColorGain: number;
  discoveryPadGain: number;
  reverbWetGain: number;
}

function evaluateBiomeAmbienceTargets(
  ctxState: AudioVisualContext
): BiomeAmbienceTarget {
  const {
    primaryBiome,
    secondaryBiome,
    biomeBlend,
    activeScene,
    riverProximity,
    campfireProximity,
    caveResonance,
    discoveryMoment,
    behavior,
  } = ctxState;

  const weightFor = (biome: EnvironmentId): number => {
    let w = primaryBiome === biome ? 1 - biomeBlend : 0;
    if (secondaryBiome === biome) w += biomeBlend;
    return w;
  };

  const savannaW = weightFor(EnvironmentId.AFRICAN_SAVANNA);
  const forestW = weightFor(EnvironmentId.ANCIENT_FOREST);
  const rockyW = weightFor(EnvironmentId.ROCKY_WILDERNESS);
  const mountainW = weightFor(EnvironmentId.MOUNTAIN_LANDSCAPE);
  const grasslandsW = weightFor(EnvironmentId.GRASSLANDS);
  const desertW = weightFor(EnvironmentId.DESERT);
  const riverW = weightFor(EnvironmentId.RIVER_VALLEY);
  const caveW = weightFor(EnvironmentId.CAVE_SURROUNDINGS);
  const snowyW = weightFor(EnvironmentId.SNOWY_LANDSCAPE);

  const weatherInt = activeScene.weatherIntensity;
  const isDust = activeScene.weather === WeatherType.DUST;
  const isSnow = activeScene.weather === WeatherType.SNOW;
  const isRain = activeScene.weather === WeatherType.RAIN;
  const isMist = activeScene.weather === WeatherType.MIST;

  const coldWindExtra = clamp(behavior.coldWindLevel ?? 0, 0, 1);
  const closingFadeOutMul =
    behavior.video4Overlay === 'closing_identity'
      ? 1 - clamp(((behavior.video4OverlayProgress ?? 0) - 0.52) / 0.36, 0, 1)
      : 1;

  const weatherWindBoost =
    ((isSnow || isDust ? 0.16 + weatherInt * 0.2 : isRain ? 0.1 : 0.04) +
      coldWindExtra * 0.25) *
    (1 - caveResonance * 0.65);

  const windGainScale = 0.75; // 25% quieter wind across all biomes & weather

  const windLowGain =
    (0.11 +
      snowyW * 0.12 +
      mountainW * 0.1 +
      desertW * 0.09 +
      rockyW * 0.08 +
      grasslandsW * 0.06 +
      savannaW * 0.06 +
      weatherWindBoost * 0.38) *
    (1 - caveResonance * 0.5) *
    closingFadeOutMul *
    windGainScale;

  const windHighGain =
    (0.032 +
      snowyW * 0.07 +
      mountainW * 0.065 +
      desertW * 0.06 +
      rockyW * 0.05 +
      savannaW * 0.03 +
      weatherWindBoost * 0.22) *
    (1 - caveResonance * 0.7) *
    (isMist ? 0.68 : 1) *
    closingFadeOutMul *
    windGainScale;

  const coldWindGain =
    clamp((coldWindExtra * 0.18 + snowyW * 0.06) * (1 - caveResonance * 0.6), 0, 0.24) *
    closingFadeOutMul *
    windGainScale;

  const windHighFreq =
    520 + snowyW * 320 + mountainW * 260 + desertW * 200 - forestW * 140 + coldWindExtra * 210;

  const foliageGain =
    (forestW * 0.14 +
      savannaW * 0.09 +
      grasslandsW * 0.11 +
      riverW * 0.09 +
      mountainW * 0.05) *
    (0.5 + weatherInt * 0.45) *
    (1 - caveResonance * 0.8) *
    closingFadeOutMul;

  const riverGain = clamp(riverProximity, 0, 1) * 0.34 * closingFadeOutMul;
  const rainGain =
    (isRain ? (0.14 + weatherInt * 0.28) * (1 - caveResonance * 0.62) : 0) * closingFadeOutMul;

  const fireBedGain = clamp(campfireProximity, 0, 1) * 0.25 * closingFadeOutMul;
  const caveAirGain = (clamp(caveResonance, 0, 1) * 0.18 + caveW * 0.06) * closingFadeOutMul;

  // Adaptive harmonic documentary drone & emotional swell
  const intensityMood = clamp(
    (behavior.painSqueezeBlend ?? 0) * 0.55 +
      (behavior.crampBendBlend ?? 0) * 0.55 +
      behavior.fatigueBlend * 0.4 +
      behavior.huntStalkBlend * 0.45 +
      (behavior.runBlend ?? 0) * 0.35,
    0,
    1
  );
  const droneGain =
    (0.058 + (behavior.stopBlend > 0.4 ? 0.022 : 0) + intensityMood * 0.028) *
    closingFadeOutMul;
  const droneColorGain =
    (0.018 + intensityMood * 0.036 + clamp(discoveryMoment, 0, 1) * 0.032) * closingFadeOutMul;
  const discoveryPadGain = clamp(discoveryMoment * 0.085, 0, 0.11) * closingFadeOutMul;

  // Stereo spatial depth scales naturally from open savanna (0.16) to stone cavern (0.58)
  const reverbWetGain = clamp(
    0.16 + caveResonance * 0.42 + mountainW * 0.1 + forestW * 0.06,
    0.14,
    0.6
  );

  return {
    windLowGain,
    windHighGain,
    windHighFreq,
    coldWindGain,
    foliageGain,
    riverGain,
    rainGain,
    fireBedGain,
    caveAirGain,
    droneGain,
    droneColorGain,
    discoveryPadGain,
    reverbWetGain,
  };
}

interface ContinuousBedNodes {
  ambienceBus: GainNode;
  foleyBus: GainNode;
  wildlifeBus: GainNode;
  atmosphereBus: GainNode;
  windLowGain: GainNode;
  windHighGain: GainNode;
  windHighFilter: BiquadFilterNode;
  coldWindGain: GainNode;
  foliageGain: GainNode;
  riverGain: GainNode;
  rainGain: GainNode;
  fireBedGain: GainNode;
  caveAirGain: GainNode;
  droneGain: GainNode;
  droneColorGain: GainNode;
  discoveryPadGain: GainNode;
  reverbReturnGain: GainNode;
  cleanup: () => void;
}

function buildContinuousSoundscapeGraph(
  ctx: BaseAudioContext,
  destination: AudioNode,
  bank: NoiseBank,
  startTime: number,
  loopPhaseSec = 0
): ContinuousBedNodes {
  const ambienceBus = ctx.createGain();
  const foleyBus = ctx.createGain();
  const wildlifeBus = ctx.createGain();
  const atmosphereBus = ctx.createGain();

  // Broadcast limiter to preserve rich loudness while preventing peaks
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-9, startTime);
  compressor.knee.setValueAtTime(14, startTime);
  compressor.ratio.setValueAtTime(3.2, startTime);
  compressor.attack.setValueAtTime(0.008, startTime);
  compressor.release.setValueAtTime(0.18, startTime);

  // Stereo Early-Reflection Acoustic Space Bus (cross-fed short taps + air damping)
  const reverbSend = ctx.createGain();
  reverbSend.gain.setValueAtTime(1.0, startTime);
  const reverbAirLpf = ctx.createBiquadFilter();
  reverbAirLpf.type = 'lowpass';
  reverbAirLpf.frequency.setValueAtTime(1850, startTime);
  const reverbReturnGain = ctx.createGain();
  reverbReturnGain.gain.setValueAtTime(0.18, startTime);

  const tapDelays = [0.029, 0.053, 0.087];
  const tapPans = [-0.42, 0.38, -0.22];
  const tapGains = [0.46, 0.34, 0.24];
  for (let i = 0; i < tapDelays.length; i++) {
    const d = ctx.createDelay(0.2);
    d.delayTime.setValueAtTime(tapDelays[i], startTime);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(tapGains[i], startTime);
    reverbSend.connect(d);
    d.connect(tg);
    connectWithPan(ctx, tg, reverbAirLpf, tapPans[i]);
  }
  reverbAirLpf.connect(reverbReturnGain);
  reverbReturnGain.connect(compressor);

  const foleyRevSend = ctx.createGain();
  foleyRevSend.gain.setValueAtTime(0.24, startTime);
  const wildlifeRevSend = ctx.createGain();
  wildlifeRevSend.gain.setValueAtTime(0.45, startTime);
  const atmoRevSend = ctx.createGain();
  atmoRevSend.gain.setValueAtTime(0.55, startTime);

  ambienceBus.connect(compressor);
  foleyBus.connect(compressor);
  foleyBus.connect(foleyRevSend);
  foleyRevSend.connect(reverbSend);
  wildlifeBus.connect(compressor);
  wildlifeBus.connect(wildlifeRevSend);
  wildlifeRevSend.connect(reverbSend);
  atmosphereBus.connect(compressor);
  atmosphereBus.connect(atmoRevSend);
  atmoRevSend.connect(reverbSend);
  compressor.connect(destination);

  const startedSources: AudioScheduledSourceNode[] = [];

  const startLoopBuffer = (buffer: AudioBuffer, rate = 1): AudioBufferSourceNode => {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.playbackRate.setValueAtTime(rate, startTime);
    const offset =
      buffer.duration > 0 && loopPhaseSec > 0
        ? (loopPhaseSec * rate) % buffer.duration
        : 0;
    src.start(startTime, offset);
    startedSources.push(src);
    return src;
  };

  // 1. Low Wind Body (brown noise -> smooth 240 Hz lowpass with slow gust LFO)
  const windBrownSrc = startLoopBuffer(bank.brownLoop, 0.94);
  const windLowFilter = ctx.createBiquadFilter();
  windLowFilter.type = 'lowpass';
  windLowFilter.frequency.setValueAtTime(240, startTime);
  windLowFilter.Q.setValueAtTime(0.7, startTime);
  const windLowGain = ctx.createGain();
  windLowGain.gain.setValueAtTime(0, startTime);

  const gustLfo = ctx.createOscillator();
  gustLfo.frequency.setValueAtTime(0.11, startTime);
  const gustDepth = ctx.createGain();
  gustDepth.gain.setValueAtTime(65, startTime);
  gustLfo.connect(gustDepth);
  gustDepth.connect(windLowFilter.frequency);
  gustLfo.start(startTime);
  startedSources.push(gustLfo);

  windBrownSrc.connect(windLowFilter);
  windLowFilter.connect(windLowGain);
  windLowGain.connect(ambienceBus);

  // 2. High Wind Reed/Tundra Air (panned slightly left for stereo width)
  const windPinkSrc = startLoopBuffer(bank.pinkLoop, 1.03);
  const windHighFilter = ctx.createBiquadFilter();
  windHighFilter.type = 'bandpass';
  windHighFilter.frequency.setValueAtTime(750, startTime);
  windHighFilter.Q.setValueAtTime(1.4, startTime);
  const windHighGain = ctx.createGain();
  windHighGain.gain.setValueAtTime(0, startTime);

  const airLfo = ctx.createOscillator();
  airLfo.frequency.setValueAtTime(0.17, startTime);
  const airDepth = ctx.createGain();
  airDepth.gain.setValueAtTime(140, startTime);
  airLfo.connect(airDepth);
  airDepth.connect(windHighFilter.frequency);
  airLfo.start(startTime);
  startedSources.push(airLfo);

  windPinkSrc.connect(windHighFilter);
  windHighFilter.connect(windHighGain);
  connectWithPan(ctx, windHighGain, ambienceBus, -0.24);

  // 2b. Exposed Cold Wind Howl (Ice-Age / ridge breeze overtone)
  const coldSrc = startLoopBuffer(bank.pinkLoop, 0.97);
  const coldFilter = ctx.createBiquadFilter();
  coldFilter.type = 'bandpass';
  coldFilter.frequency.setValueAtTime(680, startTime);
  coldFilter.Q.setValueAtTime(3.1, startTime);
  const coldLfo = ctx.createOscillator();
  coldLfo.frequency.setValueAtTime(0.13, startTime);
  const coldDepth = ctx.createGain();
  coldDepth.gain.setValueAtTime(160, startTime);
  coldLfo.connect(coldDepth);
  coldDepth.connect(coldFilter.frequency);
  coldLfo.start(startTime);
  startedSources.push(coldLfo);
  const coldWindGain = ctx.createGain();
  coldWindGain.gain.setValueAtTime(0, startTime);
  coldSrc.connect(coldFilter);
  coldFilter.connect(coldWindGain);
  connectWithPan(ctx, coldWindGain, ambienceBus, 0.16);

  // 3. Rustling Vegetation Bed (panned slightly right opposite wind air)
  const foliageSrc = startLoopBuffer(bank.pinkLoop, 1.15);
  const foliageFilter = ctx.createBiquadFilter();
  foliageFilter.type = 'bandpass';
  foliageFilter.frequency.setValueAtTime(2100, startTime);
  foliageFilter.Q.setValueAtTime(0.95, startTime);
  const foliageGain = ctx.createGain();
  foliageGain.gain.setValueAtTime(0, startTime);
  foliageSrc.connect(foliageFilter);
  foliageFilter.connect(foliageGain);
  connectWithPan(ctx, foliageGain, ambienceBus, 0.24);

  // 5. Flowing River Water Current (warm body + modulated shoreline shimmer)
  const riverLowSrc = startLoopBuffer(bank.pinkLoop, 0.88);
  const riverLowFilter = ctx.createBiquadFilter();
  riverLowFilter.type = 'bandpass';
  riverLowFilter.frequency.setValueAtTime(380, startTime);
  riverLowFilter.Q.setValueAtTime(0.7, startTime);
  const riverHighFilter = ctx.createBiquadFilter();
  riverHighFilter.type = 'bandpass';
  riverHighFilter.frequency.setValueAtTime(1650, startTime);
  riverHighFilter.Q.setValueAtTime(0.85, startTime);
  const riverLfo = ctx.createOscillator();
  riverLfo.frequency.setValueAtTime(0.42, startTime);
  const riverLfoDepth = ctx.createGain();
  riverLfoDepth.gain.setValueAtTime(240, startTime);
  riverLfo.connect(riverLfoDepth);
  riverLfoDepth.connect(riverHighFilter.frequency);
  riverLfo.start(startTime);
  startedSources.push(riverLfo);

  const riverGain = ctx.createGain();
  riverGain.gain.setValueAtTime(0, startTime);
  const riverHighMix = ctx.createGain();
  riverHighMix.gain.setValueAtTime(0.48, startTime);
  connectWithPan(ctx, riverLowFilter, riverGain, 0.12);
  riverLowSrc.connect(riverLowFilter);
  riverLowSrc.connect(riverHighFilter);
  riverHighFilter.connect(riverHighMix);
  connectWithPan(ctx, riverHighMix, riverGain, -0.16);
  riverGain.connect(ambienceBus);

  // 6. Soft Rainfall Bed
  const rainSrc = startLoopBuffer(bank.pinkLoop, 1.32);
  const rainFilter = ctx.createBiquadFilter();
  rainFilter.type = 'bandpass';
  rainFilter.frequency.setValueAtTime(1800, startTime);
  rainFilter.Q.setValueAtTime(0.65, startTime);
  const rainGain = ctx.createGain();
  rainGain.gain.setValueAtTime(0, startTime);
  rainSrc.connect(rainFilter);
  rainFilter.connect(rainGain);
  rainGain.connect(ambienceBus);

  // 7. Warm Fire Thermal Bed (low combustion rumble + gentle hiss)
  const fireSrc = startLoopBuffer(bank.brownLoop, 1.18);
  const fireFilter = ctx.createBiquadFilter();
  fireFilter.type = 'bandpass';
  fireFilter.frequency.setValueAtTime(220, startTime);
  fireFilter.Q.setValueAtTime(0.9, startTime);
  const fireBedGain = ctx.createGain();
  fireBedGain.gain.setValueAtTime(0, startTime);
  fireSrc.connect(fireFilter);
  fireFilter.connect(fireBedGain);
  fireBedGain.connect(ambienceBus);

  // 8. Cave Subterranean Air Resonance
  const caveSrc = startLoopBuffer(bank.brownLoop, 0.72);
  const caveFilter = ctx.createBiquadFilter();
  caveFilter.type = 'bandpass';
  caveFilter.frequency.setValueAtTime(135, startTime);
  caveFilter.Q.setValueAtTime(1.8, startTime);
  const caveAirGain = ctx.createGain();
  caveAirGain.gain.setValueAtTime(0, startTime);
  caveSrc.connect(caveFilter);
  caveFilter.connect(caveAirGain);
  caveAirGain.connect(ambienceBus);

  // 9. Evolving Prehistoric Cinematic Drone (pure fifth + warm 2nd octave color)
  const droneRoot = ctx.createOscillator();
  droneRoot.type = 'sine';
  droneRoot.frequency.setValueAtTime(55.0, startTime); // A1
  const droneFifth = ctx.createOscillator();
  droneFifth.type = 'triangle';
  droneFifth.frequency.setValueAtTime(82.41, startTime); // E2
  const droneSub = ctx.createGain();
  droneSub.gain.setValueAtTime(0.24, startTime);
  const droneLpf = ctx.createBiquadFilter();
  droneLpf.type = 'lowpass';
  droneLpf.frequency.setValueAtTime(155, startTime);
  const droneGain = ctx.createGain();
  droneGain.gain.setValueAtTime(0, startTime);

  droneRoot.connect(droneLpf);
  droneFifth.connect(droneSub);
  droneSub.connect(droneLpf);
  droneLpf.connect(droneGain);
  droneGain.connect(atmosphereBus);
  droneRoot.start(startTime);
  droneFifth.start(startTime);
  startedSources.push(droneRoot, droneFifth);

  const droneColorOsc = ctx.createOscillator();
  droneColorOsc.type = 'sine';
  droneColorOsc.frequency.setValueAtTime(110.0, startTime); // A2 warm harmonic
  const droneColorLpf = ctx.createBiquadFilter();
  droneColorLpf.type = 'lowpass';
  droneColorLpf.frequency.setValueAtTime(220, startTime);
  const droneColorGain = ctx.createGain();
  droneColorGain.gain.setValueAtTime(0, startTime);
  droneColorOsc.connect(droneColorLpf);
  droneColorLpf.connect(droneColorGain);
  droneColorGain.connect(atmosphereBus);
  droneColorOsc.start(startTime);
  startedSources.push(droneColorOsc);

  // 10. Subtle Discovery / Mystery Shimmer Pad (warm fifth + octave)
  const discOsc1 = ctx.createOscillator();
  discOsc1.type = 'sine';
  discOsc1.frequency.setValueAtTime(110.0, startTime);
  const discOsc2 = ctx.createOscillator();
  discOsc2.type = 'sine';
  discOsc2.frequency.setValueAtTime(164.81, startTime);
  const discLpf = ctx.createBiquadFilter();
  discLpf.type = 'lowpass';
  discLpf.frequency.setValueAtTime(320, startTime);
  const discoveryPadGain = ctx.createGain();
  discoveryPadGain.gain.setValueAtTime(0, startTime);

  discOsc1.connect(discLpf);
  discOsc2.connect(discLpf);
  discLpf.connect(discoveryPadGain);
  discoveryPadGain.connect(atmosphereBus);
  discOsc1.start(startTime);
  discOsc2.start(startTime);
  startedSources.push(discOsc1, discOsc2);

  return {
    ambienceBus,
    foleyBus,
    wildlifeBus,
    atmosphereBus,
    windLowGain,
    windHighGain,
    windHighFilter,
    coldWindGain,
    foliageGain,
    riverGain,
    rainGain,
    fireBedGain,
    caveAirGain,
    droneGain,
    droneColorGain,
    discoveryPadGain,
    reverbReturnGain,
    cleanup: () => {
      for (const s of startedSources) {
        try {
          s.stop();
        } catch {
          // ignore
        }
      }
      try {
        ambienceBus.disconnect();
        foleyBus.disconnect();
        wildlifeBus.disconnect();
        atmosphereBus.disconnect();
        reverbSend.disconnect();
        reverbReturnGain.disconnect();
        compressor.disconnect();
      } catch {
        // ignore
      }
    },
  };
}

function connectWithPan(
  ctx: BaseAudioContext,
  node: AudioNode,
  dest: AudioNode,
  pan: number
) {
  if (typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.value = clamp(pan, -0.9, 0.9);
    node.connect(panner);
    panner.connect(dest);
  } else {
    node.connect(dest);
  }
}

/**
 * Strictly ensures footstep foley only triggers when the character is actively
 * walking, running, or stealth-stalking forward (never while standing, stopping,
 * sitting, crouching, kneeling, sleeping, or bent at the riverbank).
 */
function isActivelyWalkingForFootsteps(behavior: BehaviorFrameState): boolean {
  const isLocomotionState =
    behavior.behaviorState === CharacterBehaviorState.WALKING ||
    behavior.behaviorState === CharacterBehaviorState.SLOW_WALKING ||
    behavior.behaviorState === CharacterBehaviorState.RUNNING ||
    behavior.behaviorState === CharacterBehaviorState.STALKING_PREY;
  if (!isLocomotionState || !behavior.isMoving) return false;
  if (behavior.stopBlend > 0.35 || behavior.speedMultiplier <= 0.18) return false;
  if (behavior.sleepBlend > 0.15 || behavior.kneelBlend > 0.25) return false;
  if (
    behavior.behaviorState !== CharacterBehaviorState.STALKING_PREY &&
    behavior.crouchBlend > 0.3
  ) {
    return false;
  }
  const maxSitRest = Math.max(
    behavior.sitRockBlend,
    behavior.sitLogBlend,
    behavior.restTreeBlend,
    behavior.sitGroundBlend,
    behavior.sitCampfireBlend,
    behavior.shelterBlend
  );
  if (maxSitRest > 0.2) return false;
  return true;
}

/**
 * Triggers a realistic surface-matched footstep + leather/equipment movement foley.
 */
function triggerFootstepAndGear(
  ctx: BaseAudioContext,
  dest: AudioNode,
  bank: NoiseBank,
  when: number,
  surface: GroundSurfaceKind,
  isRunning: boolean,
  isPuddle: boolean,
  isLog: boolean,
  prop: PropType,
  stepSeed: number,
  intensity = 1.0
) {
  const v1 = seededRand(stepSeed * 3.17);
  const v2 = seededRand(stepSeed * 7.83);
  const pitchJitter = 0.9 + v1 * 0.22;
  const vol = clamp(intensity * (isRunning ? 1.24 : 0.95) * (0.88 + v2 * 0.24), 0.25, 1.5);
  const footPan = stepSeed % 2 === 0 ? -0.14 : 0.14;

  // 1. Heel body thump
  const bodyOsc = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  bodyOsc.type = 'sine';
  let startFreq = 96;
  let endFreq = 44;
  let bodyDur = 0.065;
  let bodyLevel = 0.28 * vol;

  if (surface === 'snow') {
    startFreq = 82;
    endFreq = 38;
    bodyLevel = 0.19 * vol;
  } else if (surface === 'sand') {
    startFreq = 70;
    endFreq = 34;
    bodyLevel = 0.16 * vol;
  } else if (surface === 'rocks') {
    startFreq = 260;
    endFreq = 95;
    bodyDur = 0.036;
    bodyLevel = 0.24 * vol;
  } else if (isLog) {
    startFreq = 165;
    endFreq = 82;
    bodyDur = 0.048;
    bodyLevel = 0.28 * vol;
  }

  bodyOsc.frequency.setValueAtTime(startFreq * pitchJitter, when);
  bodyOsc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq * pitchJitter), when + bodyDur);
  bodyGain.gain.setValueAtTime(0.0001, when);
  bodyGain.gain.linearRampToValueAtTime(bodyLevel, when + 0.004);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, when + bodyDur + 0.015);
  bodyOsc.connect(bodyGain);
  connectWithPan(ctx, bodyGain, dest, footPan);
  bodyOsc.start(when);
  bodyOsc.stop(when + bodyDur + 0.025);

  // 2. Surface texture scuff / crunch
  const texSrc = ctx.createBufferSource();
  texSrc.buffer = surface === 'snow' || surface === 'sand' ? bank.burstGritty : bank.burstWhite;
  texSrc.playbackRate.setValueAtTime(0.85 + v2 * 0.35, when);

  const texFilter = ctx.createBiquadFilter();
  const texGain = ctx.createGain();
  let texDur = 0.085;
  let texPeak = 0.24 * vol;

  if (surface === 'snow') {
    texFilter.type = 'bandpass';
    texFilter.frequency.setValueAtTime(2850 * pitchJitter, when);
    texFilter.Q.setValueAtTime(1.1, when);
    texDur = 0.115;
    texPeak = 0.32 * vol;
  } else if (surface === 'grass') {
    texFilter.type = 'bandpass';
    texFilter.frequency.setValueAtTime(1650 * pitchJitter, when);
    texFilter.Q.setValueAtTime(1.2, when);
    texDur = 0.105;
    texPeak = 0.22 * vol;
  } else if (surface === 'sand') {
    texFilter.type = 'bandpass';
    texFilter.frequency.setValueAtTime(1850 * pitchJitter, when);
    texFilter.Q.setValueAtTime(0.85, when);
    texDur = 0.135;
    texPeak = 0.25 * vol;
  } else if (surface === 'rocks') {
    texFilter.type = 'bandpass';
    texFilter.frequency.setValueAtTime(2150 * pitchJitter, when);
    texFilter.Q.setValueAtTime(2.4, when);
    texDur = 0.045;
    texPeak = 0.26 * vol;
  } else {
    // dirt
    texFilter.type = 'bandpass';
    texFilter.frequency.setValueAtTime(920 * pitchJitter, when);
    texFilter.Q.setValueAtTime(1.4, when);
    texDur = 0.082;
    texPeak = 0.24 * vol;
  }

  texGain.gain.setValueAtTime(0.0001, when);
  texGain.gain.linearRampToValueAtTime(texPeak, when + 0.012);
  texGain.gain.exponentialRampToValueAtTime(0.0001, when + texDur);

  texSrc.connect(texFilter);
  texFilter.connect(texGain);
  connectWithPan(ctx, texGain, dest, footPan);
  const startOffset = clamp(v1 * 0.25, 0, 0.25);
  texSrc.start(when, startOffset, texDur + 0.02);

  // 3. Optional water puddle / damp riverbank squelch
  if (isPuddle) {
    const spSrc = ctx.createBufferSource();
    spSrc.buffer = bank.burstWhite;
    const spFilter = ctx.createBiquadFilter();
    spFilter.type = 'bandpass';
    spFilter.frequency.setValueAtTime(850, when);
    spFilter.frequency.exponentialRampToValueAtTime(2400, when + 0.14);
    spFilter.Q.setValueAtTime(1.1, when);
    const spGain = ctx.createGain();
    spGain.gain.setValueAtTime(0.0001, when);
    spGain.gain.linearRampToValueAtTime(0.32 * vol, when + 0.015);
    spGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.16);
    spSrc.connect(spFilter);
    spFilter.connect(spGain);
    connectWithPan(ctx, spGain, dest, footPan);
    spSrc.start(when, v2 * 0.2, 0.18);
  }

  // 4. Subtle fur tunic / leather boot / equipment movement synced to stride
  const clothSrc = ctx.createBufferSource();
  clothSrc.buffer = bank.burstWhite;
  const clothFilter = ctx.createBiquadFilter();
  clothFilter.type = 'bandpass';
  clothFilter.frequency.setValueAtTime(580 * pitchJitter, when + 0.02);
  clothFilter.Q.setValueAtTime(1.6, when + 0.02);
  const clothGain = ctx.createGain();
  clothGain.gain.setValueAtTime(0.0001, when + 0.02);
  clothGain.gain.linearRampToValueAtTime(0.095 * vol, when + 0.045);
  clothGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.13);
  clothSrc.connect(clothFilter);
  clothFilter.connect(clothGain);
  clothGain.connect(dest);
  clothSrc.start(when + 0.02, v1 * 0.2, 0.13);

  // 5. Carried prop micro-sound (Satchel bone charm, basket creak, water slosh)
  if (prop === PropType.SATCHEL && v2 > 0.45) {
    const charmOsc = ctx.createOscillator();
    charmOsc.type = 'sine';
    charmOsc.frequency.setValueAtTime(2780 * pitchJitter, when + 0.02);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.0001, when + 0.02);
    cg.gain.linearRampToValueAtTime(0.022 * vol, when + 0.024);
    cg.gain.exponentialRampToValueAtTime(0.0001, when + 0.055);
    charmOsc.connect(cg);
    cg.connect(dest);
    charmOsc.start(when + 0.02);
    charmOsc.stop(when + 0.06);
  } else if (
    (prop === PropType.WATER_CONTAINER || prop === PropType.SKIN_WATER_CONTAINER) &&
    v1 > 0.45
  ) {
    const slosh = ctx.createBufferSource();
    slosh.buffer = bank.burstWhite;
    const sf = ctx.createBiquadFilter();
    sf.type = 'bandpass';
    sf.frequency.setValueAtTime(640 + v2 * 220, when + 0.03);
    sf.Q.setValueAtTime(2.6, when + 0.03);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, when + 0.03);
    sg.gain.linearRampToValueAtTime(0.036 * vol, when + 0.055);
    sg.gain.exponentialRampToValueAtTime(0.0001, when + 0.14);
    slosh.connect(sf);
    sf.connect(sg);
    sg.connect(dest);
    slosh.start(when + 0.03, v2 * 0.15, 0.15);
  }
}

function triggerSpearPlantOrShift(
  ctx: BaseAudioContext,
  dest: AudioNode,
  bank: NoiseBank,
  when: number,
  seed: number
) {
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(145 + seededRand(seed) * 25, when);
  osc.frequency.exponentialRampToValueAtTime(62, when + 0.055);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(0.16, when + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.07);
  osc.connect(g);
  g.connect(dest);
  osc.start(when);
  osc.stop(when + 0.08);

  const grip = ctx.createBufferSource();
  grip.buffer = bank.burstWhite;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(760, when);
  f.Q.setValueAtTime(2.0, when);
  const gg = ctx.createGain();
  gg.gain.setValueAtTime(0.0001, when);
  gg.gain.linearRampToValueAtTime(0.09, when + 0.008);
  gg.gain.exponentialRampToValueAtTime(0.0001, when + 0.06);
  grip.connect(f);
  f.connect(gg);
  gg.connect(dest);
  grip.start(when, 0.05, 0.07);
}

function triggerForagePlantRustle(
  ctx: BaseAudioContext,
  dest: AudioNode,
  bank: NoiseBank,
  when: number,
  seed: number
) {
  const src = ctx.createBufferSource();
  src.buffer = bank.burstGritty;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(2200 + seededRand(seed) * 650, when);
  f.Q.setValueAtTime(1.4, when);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(0.14, when + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.24);
  src.connect(f);
  f.connect(g);
  g.connect(dest);
  src.start(when, seededRand(seed + 1.1) * 0.2, 0.26);
}

function triggerGatheringFoley(
  ctx: BaseAudioContext,
  dest: AudioNode,
  bank: NoiseBank,
  when: number,
  kind: 'pick' | 'dig' | 'basket_drop',
  seed: number
) {
  const r = seededRand(seed);
  if (kind === 'pick') {
    // Crisp foliage brush + soft stem snap
    const leafSrc = ctx.createBufferSource();
    leafSrc.buffer = bank.burstGritty;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(2400 + r * 700, when);
    f.Q.setValueAtTime(1.8, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.11, when + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.14);
    leafSrc.connect(f);
    f.connect(g);
    g.connect(dest);
    leafSrc.start(when, r * 0.15, 0.16);
  } else if (kind === 'dig') {
    // Rhythmic digging stick soil thud + gritty earth scrape
    const thud = ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(118 + r * 24, when);
    thud.frequency.exponentialRampToValueAtTime(52, when + 0.08);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.0001, when);
    tg.gain.linearRampToValueAtTime(0.15, when + 0.008);
    tg.gain.exponentialRampToValueAtTime(0.0001, when + 0.095);
    thud.connect(tg);
    tg.connect(dest);
    thud.start(when);
    thud.stop(when + 0.1);

    const dirtSrc = ctx.createBufferSource();
    dirtSrc.buffer = bank.burstGritty;
    const df = ctx.createBiquadFilter();
    df.type = 'bandpass';
    df.frequency.setValueAtTime(980 + r * 360, when + 0.02);
    df.Q.setValueAtTime(1.3, when + 0.02);
    const dg = ctx.createGain();
    dg.gain.setValueAtTime(0.0001, when + 0.02);
    dg.gain.linearRampToValueAtTime(0.14, when + 0.05);
    dg.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);
    dirtSrc.connect(df);
    df.connect(dg);
    dg.connect(dest);
    dirtSrc.start(when + 0.02, r * 0.2, 0.23);
  } else if (kind === 'basket_drop') {
    // Gentle woven reed tap when fruit/nut settles into basket
    const reedSrc = ctx.createBufferSource();
    reedSrc.buffer = bank.burstWhite;
    const rf = ctx.createBiquadFilter();
    rf.type = 'bandpass';
    rf.frequency.setValueAtTime(1320 + r * 320, when);
    rf.Q.setValueAtTime(2.6, when);
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.0001, when);
    rg.gain.linearRampToValueAtTime(0.085, when + 0.012);
    rg.gain.exponentialRampToValueAtTime(0.0001, when + 0.095);
    reedSrc.connect(rf);
    rf.connect(rg);
    rg.connect(dest);
    reedSrc.start(when, r * 0.18, 0.11);
  }
}

type Video3FoleyEvent =
  | 'yawn'
  | 'foliage_rustle'
  | 'water_dip'
  | 'water_splash'
  | 'groom_brush'
  | 'twig_tap'
  | 'camp_murmur';

function triggerVideo3HygieneFoley(
  ctx: BaseAudioContext,
  dest: AudioNode,
  bank: NoiseBank,
  when: number,
  kind: Video3FoleyEvent,
  seed: number
) {
  const r = seededRand(seed);
  if (kind === 'yawn') {
    const breath = ctx.createBufferSource();
    breath.buffer = bank.burstWhite;
    const bf = ctx.createBiquadFilter();
    bf.type = 'bandpass';
    bf.frequency.setValueAtTime(420 + r * 60, when);
    bf.frequency.exponentialRampToValueAtTime(250, when + 0.68);
    bf.Q.setValueAtTime(2.2, when);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, when);
    bg.gain.linearRampToValueAtTime(0.068, when + 0.18);
    bg.gain.exponentialRampToValueAtTime(0.0001, when + 0.72);
    breath.connect(bf);
    bf.connect(bg);
    bg.connect(dest);
    breath.start(when, r * 0.15, 0.75);

    const tone = ctx.createOscillator();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(295 + r * 20, when);
    tone.frequency.exponentialRampToValueAtTime(195, when + 0.62);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.0001, when);
    tg.gain.linearRampToValueAtTime(0.024, when + 0.14);
    tg.gain.exponentialRampToValueAtTime(0.0001, when + 0.64);
    tone.connect(tg);
    tg.connect(dest);
    tone.start(when);
    tone.stop(when + 0.66);
  } else if (kind === 'foliage_rustle') {
    const src = ctx.createBufferSource();
    src.buffer = bank.burstGritty;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(1850 + r * 700, when);
    f.Q.setValueAtTime(1.2, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.115, when + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.34);
    connectWithPan(ctx, src, f, -0.15 + r * 0.3);
    f.connect(g);
    g.connect(dest);
    src.start(when, r * 0.2, 0.36);
  } else if (kind === 'water_dip') {
    const bubble = ctx.createOscillator();
    bubble.type = 'sine';
    bubble.frequency.setValueAtTime(180 + r * 40, when);
    bubble.frequency.exponentialRampToValueAtTime(420 + r * 60, when + 0.16);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, when);
    bg.gain.linearRampToValueAtTime(0.085, when + 0.03);
    bg.gain.exponentialRampToValueAtTime(0.0001, when + 0.21);
    bubble.connect(bg);
    bg.connect(dest);
    bubble.start(when);
    bubble.stop(when + 0.23);

    const swirl = ctx.createBufferSource();
    swirl.buffer = bank.burstWhite;
    const sf = ctx.createBiquadFilter();
    sf.type = 'bandpass';
    sf.frequency.setValueAtTime(760, when);
    sf.Q.setValueAtTime(1.8, when);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, when);
    sg.gain.linearRampToValueAtTime(0.11, when + 0.04);
    sg.gain.exponentialRampToValueAtTime(0.0001, when + 0.28);
    swirl.connect(sf);
    sf.connect(sg);
    sg.connect(dest);
    swirl.start(when, r * 0.15, 0.3);
  } else if (kind === 'water_splash') {
    const sp = ctx.createBufferSource();
    sp.buffer = bank.burstWhite;
    const spf = ctx.createBiquadFilter();
    spf.type = 'bandpass';
    spf.frequency.setValueAtTime(1150 + r * 280, when);
    spf.frequency.exponentialRampToValueAtTime(2400, when + 0.19);
    spf.Q.setValueAtTime(1.1, when);
    const spg = ctx.createGain();
    spg.gain.setValueAtTime(0.0001, when);
    spg.gain.linearRampToValueAtTime(0.135, when + 0.025);
    spg.gain.exponentialRampToValueAtTime(0.0001, when + 0.24);
    connectWithPan(ctx, sp, spf, (r - 0.5) * 0.35);
    spf.connect(spg);
    spg.connect(dest);
    sp.start(when, r * 0.2, 0.26);

    const drop = ctx.createOscillator();
    drop.type = 'sine';
    drop.frequency.setValueAtTime(980 + r * 520, when + 0.07);
    drop.frequency.exponentialRampToValueAtTime(1480 + r * 300, when + 0.13);
    const dg = ctx.createGain();
    dg.gain.setValueAtTime(0.0001, when + 0.07);
    dg.gain.linearRampToValueAtTime(0.026, when + 0.08);
    dg.gain.exponentialRampToValueAtTime(0.0001, when + 0.15);
    drop.connect(dg);
    dg.connect(dest);
    drop.start(when + 0.07);
    drop.stop(when + 0.16);
  } else if (kind === 'groom_brush') {
    const br = ctx.createBufferSource();
    br.buffer = bank.burstGritty;
    const bf = ctx.createBiquadFilter();
    bf.type = 'bandpass';
    bf.frequency.setValueAtTime(2150 + r * 450, when);
    bf.Q.setValueAtTime(2.0, when);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, when);
    bg.gain.linearRampToValueAtTime(0.072, when + 0.035);
    bg.gain.exponentialRampToValueAtTime(0.0001, when + 0.17);
    br.connect(bf);
    bf.connect(bg);
    bg.connect(dest);
    br.start(when, r * 0.18, 0.19);
  } else if (kind === 'twig_tap') {
    const tap = ctx.createOscillator();
    tap.type = 'triangle';
    tap.frequency.setValueAtTime(840 + r * 140, when);
    tap.frequency.exponentialRampToValueAtTime(420, when + 0.035);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.0001, when);
    tg.gain.linearRampToValueAtTime(0.045, when + 0.004);
    tg.gain.exponentialRampToValueAtTime(0.0001, when + 0.042);
    tap.connect(tg);
    tg.connect(dest);
    tap.start(when);
    tap.stop(when + 0.05);

    const fiber = ctx.createBufferSource();
    fiber.buffer = bank.burstWhite;
    const ff = ctx.createBiquadFilter();
    ff.type = 'bandpass';
    ff.frequency.setValueAtTime(2600 + r * 350, when + 0.015);
    ff.Q.setValueAtTime(2.4, when + 0.015);
    const fg = ctx.createGain();
    fg.gain.setValueAtTime(0.0001, when + 0.015);
    fg.gain.linearRampToValueAtTime(0.042, when + 0.035);
    fg.gain.exponentialRampToValueAtTime(0.0001, when + 0.11);
    fiber.connect(ff);
    ff.connect(fg);
    fg.connect(dest);
    fiber.start(when + 0.015, r * 0.2, 0.12);
  } else if (kind === 'camp_murmur') {
    const hum = ctx.createOscillator();
    hum.type = 'triangle';
    hum.frequency.setValueAtTime(165 + r * 35, when);
    hum.frequency.linearRampToValueAtTime(145 + r * 25, when + 0.45);
    const hf = ctx.createBiquadFilter();
    hf.type = 'lowpass';
    hf.frequency.setValueAtTime(340, when);
    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0.0001, when);
    hg.gain.linearRampToValueAtTime(0.028, when + 0.12);
    hg.gain.exponentialRampToValueAtTime(0.0001, when + 0.52);
    connectWithPan(ctx, hum, hf, (r - 0.5) * 0.5);
    hf.connect(hg);
    hg.connect(dest);
    hum.start(when);
    hum.stop(when + 0.54);
  }
}

/**
 * 3-stage realistic river container immersion foley:
 * 1) plunge splash when entering water
 * 2) submerged container filling bubble glugs underwater
 * 3) water break & droplet plinks when lifting container
 */
function triggerWaterImmersionStage(
  ctx: BaseAudioContext,
  dest: AudioNode,
  bank: NoiseBank,
  when: number,
  stage: 'plunge' | 'submerged_glug' | 'surface_drip' | 'drink_gulp',
  seed: number
) {
  const r = seededRand(seed);
  if (stage === 'plunge') {
    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(155 + r * 30, when);
    thump.frequency.exponentialRampToValueAtTime(64, when + 0.14);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.0001, when);
    tg.gain.linearRampToValueAtTime(0.16, when + 0.015);
    tg.gain.exponentialRampToValueAtTime(0.0001, when + 0.16);
    thump.connect(tg);
    connectWithPan(ctx, tg, dest, (r - 0.5) * 0.25);
    thump.start(when);
    thump.stop(when + 0.18);

    const sp = ctx.createBufferSource();
    sp.buffer = bank.burstWhite;
    const sf = ctx.createBiquadFilter();
    sf.type = 'bandpass';
    sf.frequency.setValueAtTime(980 + r * 260, when);
    sf.frequency.exponentialRampToValueAtTime(480, when + 0.26);
    sf.Q.setValueAtTime(1.2, when);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, when);
    sg.gain.linearRampToValueAtTime(0.18, when + 0.025);
    sg.gain.exponentialRampToValueAtTime(0.0001, when + 0.3);
    sp.connect(sf);
    sf.connect(sg);
    connectWithPan(ctx, sg, dest, (r - 0.5) * 0.25);
    sp.start(when, r * 0.18, 0.32);
  } else if (stage === 'submerged_glug') {
    for (let b = 0; b < 2; b++) {
      const bt = when + b * 0.095;
      const br = seededRand(seed + b * 4.3);
      const glug = ctx.createOscillator();
      glug.type = 'sine';
      const f0 = 210 + br * 85;
      glug.frequency.setValueAtTime(f0, bt);
      glug.frequency.exponentialRampToValueAtTime(f0 * 1.95, bt + 0.075);
      const gg = ctx.createGain();
      gg.gain.setValueAtTime(0.0001, bt);
      gg.gain.linearRampToValueAtTime(0.115, bt + 0.014);
      gg.gain.exponentialRampToValueAtTime(0.0001, bt + 0.09);
      glug.connect(gg);
      connectWithPan(ctx, gg, dest, (br - 0.5) * 0.28);
      glug.start(bt);
      glug.stop(bt + 0.1);
    }

    const swirl = ctx.createBufferSource();
    swirl.buffer = bank.burstWhite;
    const lf = ctx.createBiquadFilter();
    lf.type = 'lowpass';
    lf.frequency.setValueAtTime(560, when);
    const lg = ctx.createGain();
    lg.gain.setValueAtTime(0.0001, when);
    lg.gain.linearRampToValueAtTime(0.075, when + 0.04);
    lg.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);
    swirl.connect(lf);
    lf.connect(lg);
    lg.connect(dest);
    swirl.start(when, r * 0.2, 0.24);
  } else if (stage === 'surface_drip') {
    const numDrops = r > 0.45 ? 2 : 1;
    for (let d = 0; d < numDrops; d++) {
      const dt = when + d * 0.075;
      const dr = seededRand(seed + d * 7.1);
      const drop = ctx.createOscillator();
      drop.type = 'sine';
      const f0 = 920 + dr * 520;
      drop.frequency.setValueAtTime(f0, dt);
      drop.frequency.exponentialRampToValueAtTime(f0 * 1.48, dt + 0.045);
      const dg = ctx.createGain();
      dg.gain.setValueAtTime(0.0001, dt);
      dg.gain.linearRampToValueAtTime(0.048, dt + 0.006);
      dg.gain.exponentialRampToValueAtTime(0.0001, dt + 0.065);
      drop.connect(dg);
      connectWithPan(ctx, dg, dest, (dr - 0.5) * 0.36);
      drop.start(dt);
      drop.stop(dt + 0.075);
    }
  } else {
    // Soft drinking swallow + gourd ripple
    const sip = ctx.createOscillator();
    sip.type = 'sine';
    sip.frequency.setValueAtTime(240 + r * 35, when);
    sip.frequency.exponentialRampToValueAtTime(140, when + 0.09);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, when);
    sg.gain.linearRampToValueAtTime(0.07, when + 0.018);
    sg.gain.exponentialRampToValueAtTime(0.0001, when + 0.11);
    sip.connect(sg);
    sg.connect(dest);
    sip.start(when);
    sip.stop(when + 0.12);
  }
}

function triggerActionDetailFoley(
  ctx: BaseAudioContext,
  dest: AudioNode,
  bank: NoiseBank,
  when: number,
  kind: 'wash_cloth' | 'twist_fibres' | 'hang_cloth' | 'pain_exhale',
  seed: number
) {
  const r = seededRand(seed);
  if (kind === 'wash_cloth') {
    const scrub = ctx.createBufferSource();
    scrub.buffer = bank.burstWhite;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(980 + r * 340, when);
    f.Q.setValueAtTime(1.3, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.11, when + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);
    scrub.connect(f);
    f.connect(g);
    connectWithPan(ctx, g, dest, (r - 0.5) * 0.3);
    scrub.start(when, r * 0.16, 0.24);
  } else if (kind === 'twist_fibres') {
    const reed = ctx.createBufferSource();
    reed.buffer = bank.burstGritty;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(2350 + r * 480, when);
    f.Q.setValueAtTime(2.6, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.068, when + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.15);
    reed.connect(f);
    f.connect(g);
    g.connect(dest);
    reed.start(when, r * 0.18, 0.17);
  } else if (kind === 'hang_cloth') {
    const snap = ctx.createBufferSource();
    snap.buffer = bank.burstWhite;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(720 + r * 220, when);
    f.Q.setValueAtTime(1.2, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.105, when + 0.035);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);
    snap.connect(f);
    f.connect(g);
    g.connect(dest);
    snap.start(when, r * 0.14, 0.24);
  } else {
    const ex = ctx.createBufferSource();
    ex.buffer = bank.burstWhite;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(410 + r * 55, when);
    f.frequency.exponentialRampToValueAtTime(260, when + 0.42);
    f.Q.setValueAtTime(2.4, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.075, when + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.46);
    ex.connect(f);
    f.connect(g);
    g.connect(dest);
    ex.start(when, r * 0.18, 0.48);
  }
}

/**
 * Adaptive prehistoric documentary score elements (on atmosphereBus):
 * - Organic hide frame-drum / heartbeat pulse during cramps, stalking, and sprints
 * - Airy bone flute harmonic swells during scenic horizons and scene transitions
 */
function triggerOrganicDrumPulse(
  ctx: BaseAudioContext,
  dest: AudioNode,
  bank: NoiseBank,
  when: number,
  intensity: number,
  seed: number
) {
  const r = seededRand(seed);
  const level = clamp(intensity, 0.25, 1.0);
  const drum = ctx.createOscillator();
  drum.type = 'sine';
  drum.frequency.setValueAtTime(84 + r * 10, when);
  drum.frequency.exponentialRampToValueAtTime(44, when + 0.22);
  const dg = ctx.createGain();
  dg.gain.setValueAtTime(0.0001, when);
  dg.gain.linearRampToValueAtTime(0.19 * level, when + 0.012);
  dg.gain.exponentialRampToValueAtTime(0.0001, when + 0.28);
  drum.connect(dg);
  dg.connect(dest);
  drum.start(when);
  drum.stop(when + 0.3);

  const skin = ctx.createBufferSource();
  skin.buffer = bank.burstWhite;
  const sf = ctx.createBiquadFilter();
  sf.type = 'bandpass';
  sf.frequency.setValueAtTime(340, when);
  sf.Q.setValueAtTime(1.6, when);
  const sg = ctx.createGain();
  sg.gain.setValueAtTime(0.0001, when);
  sg.gain.linearRampToValueAtTime(0.045 * level, when + 0.008);
  sg.gain.exponentialRampToValueAtTime(0.0001, when + 0.08);
  skin.connect(sf);
  sf.connect(sg);
  sg.connect(dest);
  skin.start(when, r * 0.15, 0.1);
}

function triggerBoneFluteSwell(
  ctx: BaseAudioContext,
  dest: AudioNode,
  bank: NoiseBank,
  when: number,
  seed: number,
  intensity = 1.0
) {
  const r = seededRand(seed);
  // Prehistoric minor pentatonic frequencies around A4 (440, 523.25, 587.33, 659.25)
  const scale = [392.0, 440.0, 523.25, 587.33];
  const f1 = scale[Math.floor(r * scale.length) % scale.length];
  const f2 = scale[(Math.floor(r * scale.length) + 1) % scale.length];

  for (let n = 0; n < 2; n++) {
    const nt = when + n * 0.56;
    const dur = n === 0 ? 0.55 : 0.85;
    const pitch = n === 0 ? f1 : f2;

    const flute = ctx.createOscillator();
    flute.type = 'sine';
    flute.frequency.setValueAtTime(pitch * 0.97, nt);
    flute.frequency.linearRampToValueAtTime(pitch, nt + 0.12);

    const vib = ctx.createOscillator();
    vib.frequency.setValueAtTime(4.8 + n * 0.4, nt);
    const vibG = ctx.createGain();
    vibG.gain.setValueAtTime(3.2, nt);
    vib.connect(vibG);
    vibG.connect(flute.frequency);

    const fg = ctx.createGain();
    fg.gain.setValueAtTime(0.0001, nt);
    fg.gain.linearRampToValueAtTime(0.068 * intensity, nt + 0.14);
    fg.gain.exponentialRampToValueAtTime(0.0001, nt + dur);

    flute.connect(fg);
    connectWithPan(ctx, fg, dest, n === 0 ? -0.18 : 0.18);

    const air = ctx.createBufferSource();
    air.buffer = bank.burstWhite;
    const af = ctx.createBiquadFilter();
    af.type = 'bandpass';
    af.frequency.setValueAtTime(pitch * 1.8, nt);
    af.Q.setValueAtTime(4.2, nt);
    const ag = ctx.createGain();
    ag.gain.setValueAtTime(0.0001, nt);
    ag.gain.linearRampToValueAtTime(0.022 * intensity, nt + 0.1);
    ag.gain.exponentialRampToValueAtTime(0.0001, nt + dur * 0.75);
    air.connect(af);
    af.connect(ag);
    connectWithPan(ctx, ag, dest, n === 0 ? -0.18 : 0.18);

    flute.start(nt);
    vib.start(nt);
    air.start(nt, r * 0.15, dur);
    flute.stop(nt + dur + 0.03);
    vib.stop(nt + dur + 0.03);
  }
}

function triggerTransitionAirBridge(
  ctx: BaseAudioContext,
  dest: AudioNode,
  bank: NoiseBank,
  when: number,
  seed: number
) {
  const r = seededRand(seed);
  const src = ctx.createBufferSource();
  src.buffer = bank.burstWhite;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(320, when);
  f.frequency.exponentialRampToValueAtTime(780, when + 0.25);
  f.frequency.exponentialRampToValueAtTime(280, when + 0.55);
  f.Q.setValueAtTime(1.4, when);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(0.052, when + 0.2);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.58);
  src.connect(f);
  f.connect(g);
  g.connect(dest);
  src.start(when, r * 0.15, 0.6);
}

function triggerHumanBreath(
  ctx: BaseAudioContext,
  dest: AudioNode,
  bank: NoiseBank,
  when: number,
  isHeavyExertion: boolean,
  seed: number
) {
  const dur = isHeavyExertion ? 0.34 : 0.24;
  const src = ctx.createBufferSource();
  src.buffer = bank.burstWhite;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(isHeavyExertion ? 520 : 620, when);
  f.frequency.exponentialRampToValueAtTime(isHeavyExertion ? 310 : 420, when + dur);
  f.Q.setValueAtTime(isHeavyExertion ? 2.1 : 2.7, when);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(isHeavyExertion ? 0.115 : 0.052, when + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  src.connect(f);
  f.connect(g);
  g.connect(dest);
  src.start(when, seededRand(seed) * 0.18, dur + 0.02);
}

function triggerPostureClothRustle(
  ctx: BaseAudioContext,
  dest: AudioNode,
  bank: NoiseBank,
  when: number,
  kind: 'crouch' | 'sit' | 'stand' | 'sweat',
  surface: GroundSurfaceKind,
  seed: number
) {
  const r = seededRand(seed);
  const clothSrc = ctx.createBufferSource();
  clothSrc.buffer = bank.burstWhite;
  const clothFilter = ctx.createBiquadFilter();
  clothFilter.type = 'bandpass';
  clothFilter.frequency.setValueAtTime(
    kind === 'sweat' ? 840 : kind === 'stand' ? 680 : 540,
    when
  );
  clothFilter.Q.setValueAtTime(1.5, when);

  const clothDur = kind === 'sweat' ? 0.16 : 0.22;
  const clothPeak = kind === 'sweat' ? 0.048 : 0.068;
  const cg = ctx.createGain();
  cg.gain.setValueAtTime(0.0001, when);
  cg.gain.linearRampToValueAtTime(clothPeak, when + 0.04);
  cg.gain.exponentialRampToValueAtTime(0.0001, when + clothDur);

  clothSrc.connect(clothFilter);
  clothFilter.connect(cg);
  cg.connect(dest);
  clothSrc.start(when, r * 0.2, clothDur + 0.02);

  if (kind === 'crouch' || kind === 'sit') {
    const grSrc = ctx.createBufferSource();
    grSrc.buffer = surface === 'grass' ? bank.burstWhite : bank.burstGritty;
    const gf = ctx.createBiquadFilter();
    gf.type = 'bandpass';
    gf.frequency.setValueAtTime(
      surface === 'snow' ? 2400 : surface === 'grass' ? 1500 : 1050,
      when + 0.04
    );
    gf.Q.setValueAtTime(1.3, when + 0.04);
    const gg = ctx.createGain();
    gg.gain.setValueAtTime(0.0001, when + 0.04);
    gg.gain.linearRampToValueAtTime(0.045, when + 0.075);
    gg.gain.exponentialRampToValueAtTime(0.0001, when + 0.18);
    grSrc.connect(gf);
    gf.connect(gg);
    gg.connect(dest);
    grSrc.start(when + 0.04, seededRand(seed + 4.3) * 0.2, 0.16);
  }
}

function triggerBabyCry(
  ctx: BaseAudioContext,
  dest: AudioNode,
  bank: NoiseBank,
  when: number,
  babyCareMode: BabyCareMode,
  seed: number,
  intensityMul = 1.0
) {
  if (babyCareMode === 'none') return;
  const r = seededRand(seed);
  const modeScale =
    babyCareMode === 'cradled'
      ? 1.0
      : babyCareMode === 'sling'
        ? 0.84
        : babyCareMode === 'nursing'
          ? 0.56
          : 0.46; // sleeping_near: softer stirring whimper
  const ampScale = clamp(modeScale * intensityMul, 0.25, 1.15);
  const bursts = babyCareMode === 'cradled' ? (r > 0.35 ? 3 : 2) : babyCareMode === 'sleeping_near' ? 1 : 2;
  const basePitch = 435 + r * 55;

  for (let b = 0; b < bursts; b++) {
    const bt = when + b * 0.56;
    const cryDur = (babyCareMode === 'sleeping_near' ? 0.36 : 0.44) + seededRand(seed + b * 7.1) * 0.1;
    const fStart = basePitch * (0.94 + b * 0.03);
    const fPeak = fStart * 1.28;
    const fEnd = fStart * 0.84;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(fStart, bt);
    osc.frequency.exponentialRampToValueAtTime(fPeak, bt + cryDur * 0.24);
    osc.frequency.setValueAtTime(fPeak * 0.96, bt + cryDur * 0.55);
    osc.frequency.exponentialRampToValueAtTime(fEnd, bt + cryDur);

    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(fStart * 0.995, bt);
    sub.frequency.exponentialRampToValueAtTime(fPeak * 0.995, bt + cryDur * 0.24);
    sub.frequency.exponentialRampToValueAtTime(fEnd, bt + cryDur);

    // Subtle vocal vibrato & cry tremor
    const vib = ctx.createOscillator();
    vib.frequency.setValueAtTime(7.2 + r * 1.8, bt);
    const vibGain = ctx.createGain();
    vibGain.gain.setValueAtTime(14, bt);
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);
    vibGain.connect(sub.frequency);

    // Parallel human infant vocal-tract formants (F1 ~1080Hz, F2 ~2320Hz)
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(1020 + r * 140, bt);
    f1.frequency.linearRampToValueAtTime(1240 + r * 120, bt + cryDur * 0.35);
    f1.frequency.linearRampToValueAtTime(920, bt + cryDur);
    f1.Q.setValueAtTime(3.1, bt);

    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(2220 + r * 200, bt);
    f2.frequency.linearRampToValueAtTime(2480 + r * 180, bt + cryDur * 0.35);
    f2.Q.setValueAtTime(3.6, bt);

    const f1Gain = ctx.createGain();
    f1Gain.gain.setValueAtTime(0.75, bt);
    const f2Gain = ctx.createGain();
    f2Gain.gain.setValueAtTime(0.45, bt);

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(3200, bt);

    const env = ctx.createGain();
    const peakGain = 0.165 * ampScale * (1 - b * 0.08);
    env.gain.setValueAtTime(0.0001, bt);
    env.gain.linearRampToValueAtTime(peakGain, bt + 0.045);
    env.gain.setValueAtTime(peakGain * 0.88, bt + cryDur * 0.55);
    env.gain.exponentialRampToValueAtTime(0.0001, bt + cryDur);

    osc.connect(f1);
    osc.connect(f2);
    sub.connect(f1);
    f1.connect(f1Gain);
    f2.connect(f2Gain);
    f1Gain.connect(lpf);
    f2Gain.connect(lpf);
    lpf.connect(env);
    connectWithPan(ctx, env, dest, (r - 0.5) * 0.18);

    // Gentle breathy catch between cry syllables
    const breath = ctx.createBufferSource();
    breath.buffer = bank.burstWhite;
    const bf = ctx.createBiquadFilter();
    bf.type = 'bandpass';
    bf.frequency.setValueAtTime(1450, bt);
    bf.Q.setValueAtTime(2.2, bt);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, bt);
    bg.gain.linearRampToValueAtTime(0.032 * ampScale, bt + 0.035);
    bg.gain.exponentialRampToValueAtTime(0.0001, bt + Math.min(0.24, cryDur * 0.6));
    breath.connect(bf);
    bf.connect(bg);
    connectWithPan(ctx, bg, dest, (r - 0.5) * 0.18);

    osc.start(bt);
    sub.start(bt);
    vib.start(bt);
    breath.start(bt, seededRand(seed + b * 3.3) * 0.18, Math.min(0.26, cryDur));
    osc.stop(bt + cryDur + 0.03);
    sub.stop(bt + cryDur + 0.03);
    vib.stop(bt + cryDur + 0.03);
  }
}

function triggerFireCrackle(
  ctx: BaseAudioContext,
  dest: AudioNode,
  bank: NoiseBank,
  when: number,
  proximity: number,
  seed: number
) {
  const r = seededRand(seed);
  const src = ctx.createBufferSource();
  src.buffer = bank.burstGritty;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(2200 + r * 2600, when);
  f.Q.setValueAtTime(3.0, when);
  const dur = 0.012 + r * 0.018;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime((0.18 + r * 0.16) * proximity, when + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  src.connect(f);
  f.connect(g);
  g.connect(dest);
  src.start(when, r * 0.3, dur + 0.01);
}

function triggerCaveWaterDrip(
  ctx: BaseAudioContext,
  dest: AudioNode,
  when: number,
  seed: number
) {
  const r = seededRand(seed);
  const baseF = 1050 + r * 420;
  // Original drip + faint cavern echo
  for (let e = 0; e < 2; e++) {
    const t = when + e * 0.19;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseF, t);
    osc.frequency.exponentialRampToValueAtTime(baseF * 1.24, t + 0.045);
    const g = ctx.createGain();
    const amp = e === 0 ? 0.09 : 0.032;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
    osc.connect(g);
    connectWithPan(ctx, g, dest, (r - 0.5) * 1.1);
    osc.start(t);
    osc.stop(t + 0.075);
  }
}

function triggerDistantBirdCall(
  ctx: BaseAudioContext,
  dest: AudioNode,
  when: number,
  biome: EnvironmentId,
  seed: number,
  audioGroup?: WildlifeAudioGroup,
  panOverride?: number,
  atten = 1.0
) {
  const r1 = seededRand(seed * 2.3);
  const r2 = seededRand(seed * 5.9);
  const pan = panOverride !== undefined ? panOverride : (r1 - 0.5) * 1.4;
  const isOpenRaptor =
    audioGroup === 'bird_raptor' ||
    (!audioGroup &&
      (biome === EnvironmentId.AFRICAN_SAVANNA ||
        biome === EnvironmentId.DESERT ||
        biome === EnvironmentId.MOUNTAIN_LANDSCAPE ||
        biome === EnvironmentId.ROCKY_WILDERNESS ||
        biome === EnvironmentId.SNOWY_LANDSCAPE) &&
      r2 > 0.45);

  if (audioGroup === 'bird_owl') {
    // Deep warm double owl hoot
    const base = 360 + r1 * 55;
    for (let h = 0; h < 2; h++) {
      const ht = when + h * 0.34;
      const dur = h === 0 ? 0.19 : 0.32;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * (h === 0 ? 1.05 : 0.96), ht);
      osc.frequency.exponentialRampToValueAtTime(base * 0.88, ht + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, ht);
      g.gain.linearRampToValueAtTime(0.08 * atten, ht + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, ht + dur);
      osc.connect(g);
      connectWithPan(ctx, g, dest, pan);
      osc.start(ht);
      osc.stop(ht + dur + 0.02);
    }
  } else if (audioGroup === 'bird_water') {
    // Distant crane / flamingo / stork nasal call
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const f0 = 720 + r1 * 180;
    osc.frequency.setValueAtTime(f0, when);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.82, when + 0.24);
    const bpf = ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.setValueAtTime(980, when);
    bpf.Q.setValueAtTime(2.4, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.072 * atten, when + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.26);
    osc.connect(bpf);
    bpf.connect(g);
    connectWithPan(ctx, g, dest, pan);
    osc.start(when);
    osc.stop(when + 0.28);
  } else if (audioGroup === 'bird_tropical') {
    // Resonant two-tone hornbill / turaco forest call
    const base = 1150 + r1 * 320;
    for (let n = 0; n < 2; n++) {
      const nt = when + n * 0.16;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(base * (n === 0 ? 1 : 0.84), nt);
      osc.frequency.exponentialRampToValueAtTime(base * (n === 0 ? 1.18 : 0.72), nt + 0.11);
      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(2100, nt);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, nt);
      g.gain.linearRampToValueAtTime(0.075 * atten, nt + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, nt + 0.13);
      osc.connect(lpf);
      lpf.connect(g);
      connectWithPan(ctx, g, dest, pan);
      osc.start(nt);
      osc.stop(nt + 0.14);
    }
  } else if (audioGroup === 'bird_ground') {
    // Dry rhythmic guinea-fowl / ostrich ground cluck
    for (let n = 0; n < 3; n++) {
      const nt = when + n * 0.095;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(540 + r1 * 120, nt);
      osc.frequency.exponentialRampToValueAtTime(290, nt + 0.055);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, nt);
      g.gain.linearRampToValueAtTime(0.065 * atten, nt + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, nt + 0.065);
      osc.connect(g);
      connectWithPan(ctx, g, dest, pan);
      osc.start(nt);
      osc.stop(nt + 0.075);
    }
  } else if (isOpenRaptor) {
    // Distant open-sky hawk/raptor cry (soft, airy, far away)
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const f0 = 1750 + r1 * 280;
    osc.frequency.setValueAtTime(f0, when);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.66, when + 0.34);

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(2200, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.065 * atten, when + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.38);

    osc.connect(lpf);
    lpf.connect(g);
    connectWithPan(ctx, g, dest, pan);
    osc.start(when);
    osc.stop(when + 0.4);
  } else {
    // Realistic woodland / riverside 2-3 note songbird chirp
    const notes = r2 > 0.5 ? 2 : 3;
    const basePitch = 2350 + r1 * 650;
    for (let n = 0; n < notes; n++) {
      const nt = when + n * 0.13;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const f = basePitch * (n === 1 ? 1.16 : 0.96);
      osc.frequency.setValueAtTime(f, nt);
      osc.frequency.exponentialRampToValueAtTime(f * (n % 2 === 0 ? 1.18 : 0.88), nt + 0.075);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, nt);
      g.gain.linearRampToValueAtTime(0.075 * atten, nt + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, nt + 0.088);

      osc.connect(g);
      connectWithPan(ctx, g, dest, pan);
      osc.start(nt);
      osc.stop(nt + 0.095);
    }
  }
}

function triggerMegafaunaVocalization(
  ctx: BaseAudioContext,
  dest: AudioNode,
  bank: NoiseBank,
  when: number,
  species: WildlifeSpecies,
  vocalKind: Exclude<MegafaunaVocalKind, 'none'>,
  pan: number,
  proximity: number,
  seed: number
) {
  const r = seededRand(seed);
  const atten = clamp(proximity, 0.2, 0.95);
  const pitchMul =
    species === 'deinotherium'
      ? 0.82
      : species === 'mammoth'
        ? 0.85
        : species === 'paleoloxodon'
          ? 0.88
          : species === 'forest_elephant'
            ? 1.07
            : 1.0;

  if (vocalKind === 'trumpet') {
    // Distant natural documentary elephant/mammoth trumpet: warm reed formant + trunk breath
    const dur = 0.78 + r * 0.22;
    const fStart = (205 + r * 32) * pitchMul;
    const fPeak = (355 + r * 48) * pitchMul;
    const fEnd = (240 + r * 28) * pitchMul;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(fStart, when);
    osc1.frequency.exponentialRampToValueAtTime(fPeak, when + dur * 0.28);
    osc1.frequency.exponentialRampToValueAtTime(fEnd, when + dur);
    osc2.frequency.setValueAtTime(fStart * 1.008, when);
    osc2.frequency.exponentialRampToValueAtTime(fPeak * 0.994, when + dur * 0.28);
    osc2.frequency.exponentialRampToValueAtTime(fEnd * 1.005, when + dur);

    // Gentle natural vocal vibrato
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vib.frequency.setValueAtTime(7.5 + r * 2.0, when);
    vibGain.gain.setValueAtTime(6.5, when);
    vib.connect(vibGain);
    vibGain.connect(osc1.frequency);

    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(620 + proximity * 240, when);
    formant.frequency.exponentialRampToValueAtTime(780 + proximity * 220, when + dur * 0.3);
    formant.frequency.exponentialRampToValueAtTime(480, when + dur);
    formant.Q.setValueAtTime(1.35, when);

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(980 + proximity * 620, when);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(0.145 * atten, when + 0.075);
    env.gain.setValueAtTime(0.135 * atten, when + dur * 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    osc1.connect(formant);
    osc2.connect(formant);
    formant.connect(lpf);
    lpf.connect(env);
    connectWithPan(ctx, env, dest, pan);

    // Breathy trunk air rush layer
    const air = ctx.createBufferSource();
    air.buffer = bank.burstWhite;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.frequency.setValueAtTime(840, when);
    airFilter.Q.setValueAtTime(1.1, when);
    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.0001, when);
    airGain.gain.linearRampToValueAtTime(0.055 * atten, when + 0.06);
    airGain.gain.exponentialRampToValueAtTime(0.0001, when + dur * 0.9);
    air.connect(airFilter);
    airFilter.connect(airGain);
    connectWithPan(ctx, airGain, dest, pan);

    osc1.start(when);
    osc2.start(when);
    vib.start(when);
    air.start(when, r * 0.15, dur);
    osc1.stop(when + dur + 0.03);
    osc2.stop(when + dur + 0.03);
    vib.stop(when + dur + 0.03);
  } else if (vocalKind === 'snort') {
    // Expressive trunk blow / foraging exhale
    const dur = 0.34 + r * 0.12;
    const puff = ctx.createBufferSource();
    puff.buffer = bank.burstGritty;
    const pf = ctx.createBiquadFilter();
    pf.type = 'bandpass';
    pf.frequency.setValueAtTime(520 + r * 140, when);
    pf.frequency.exponentialRampToValueAtTime(220, when + dur);
    pf.Q.setValueAtTime(1.5, when);
    const pg = ctx.createGain();
    pg.gain.setValueAtTime(0.0001, when);
    pg.gain.linearRampToValueAtTime(0.14 * atten, when + 0.03);
    pg.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    puff.connect(pf);
    pf.connect(pg);
    connectWithPan(ctx, pg, dest, pan);
    puff.start(when, r * 0.2, dur + 0.02);

    const chest = ctx.createOscillator();
    chest.type = 'sine';
    chest.frequency.setValueAtTime(82 * pitchMul, when);
    chest.frequency.exponentialRampToValueAtTime(48 * pitchMul, when + dur * 0.8);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.0001, when);
    cg.gain.linearRampToValueAtTime(0.095 * atten, when + 0.025);
    cg.gain.exponentialRampToValueAtTime(0.0001, when + dur * 0.85);
    chest.connect(cg);
    connectWithPan(ctx, cg, dest, pan);
    chest.start(when);
    chest.stop(when + dur);
  } else {
    // Deep resonant elephantine belly/throat rumble (communicative infrasonic warmth)
    const dur = 1.05 + r * 0.35;
    const f0 = (46 + r * 10) * pitchMul;
    const sub = ctx.createOscillator();
    const harm = ctx.createOscillator();
    sub.type = 'sine';
    harm.type = 'triangle';
    sub.frequency.setValueAtTime(f0, when);
    sub.frequency.exponentialRampToValueAtTime(f0 * 0.84, when + dur);
    harm.frequency.setValueAtTime(f0 * 2.0, when);
    harm.frequency.exponentialRampToValueAtTime(f0 * 1.68, when + dur);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.42, when);

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(220, when);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(0.18 * atten, when + 0.16);
    env.gain.setValueAtTime(0.16 * atten, when + dur * 0.55);
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    sub.connect(lpf);
    harm.connect(harmGain);
    harmGain.connect(lpf);
    lpf.connect(env);
    connectWithPan(ctx, env, dest, pan);

    sub.start(when);
    harm.start(when);
    sub.stop(when + dur + 0.04);
    harm.stop(when + dur + 0.04);
  }
}

function triggerWildlifeCue(
  ctx: BaseAudioContext,
  dest: AudioNode,
  bank: NoiseBank,
  when: number,
  species: WildlifeSpecies,
  behavior: 'grazing' | 'alert' | 'resting' | 'walking' | 'drinking',
  pan: number,
  proximity: number,
  seed: number,
  vocalKind?: MegafaunaVocalKind,
  audioGroup?: WildlifeAudioGroup
) {
  const r = seededRand(seed);
  const atten = clamp(proximity, 0.18, 0.9);
  const group: WildlifeAudioGroup = audioGroup ?? getSpeciesSpec(species).audioGroup;

  if (
    group === 'bird_raptor' ||
    group === 'bird_tropical' ||
    group === 'bird_water' ||
    group === 'bird_owl' ||
    group === 'bird_ground' ||
    group === 'bird_song'
  ) {
    triggerDistantBirdCall(
      ctx,
      dest,
      when,
      EnvironmentId.AFRICAN_SAVANNA,
      seed,
      group,
      pan,
      atten
    );
    return;
  }

  if (group === 'megafauna' || isMegafaunaSpecies(species)) {
    if (vocalKind && vocalKind !== 'none') {
      triggerMegafaunaVocalization(
        ctx,
        dest,
        bank,
        when,
        species,
        vocalKind,
        pan,
        proximity,
        seed
      );
      return;
    }
    if (behavior === 'walking') {
      // Heavy ground compression step + soft earth scuff
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(56, when);
      osc.frequency.exponentialRampToValueAtTime(27, when + 0.14);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(0.22 * atten, when + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.16);
      osc.connect(g);
      connectWithPan(ctx, g, dest, pan);
      osc.start(when);
      osc.stop(when + 0.17);
      if (r > 0.55) {
        triggerMegafaunaVocalization(
          ctx,
          dest,
          bank,
          when + 0.12,
          species,
          'rumble',
          pan,
          proximity * 0.85,
          seed + 3.1
        );
      }
    } else {
      const kind: Exclude<MegafaunaVocalKind, 'none'> =
        behavior === 'alert' && r > 0.55
          ? 'trumpet'
          : behavior === 'grazing' || behavior === 'drinking'
            ? r > 0.5
              ? 'snort'
              : 'rumble'
            : 'rumble';
      triggerMegafaunaVocalization(
        ctx,
        dest,
        bank,
        when,
        species,
        kind,
        pan,
        proximity,
        seed
      );
    }
    return;
  }

  if (group === 'ungulate_light' || group === 'zebra') {
    if (group === 'zebra' && behavior === 'alert' && r > 0.5) {
      // Characteristic two-part zebra bark ("kwa-ha")
      for (let s = 0; s < 2; s++) {
        const st = when + s * 0.14;
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(s === 0 ? 410 + r * 40 : 270, st);
        osc.frequency.exponentialRampToValueAtTime(s === 0 ? 290 : 190, st + 0.1);
        const bpf = ctx.createBiquadFilter();
        bpf.type = 'bandpass';
        bpf.frequency.setValueAtTime(720, st);
        bpf.Q.setValueAtTime(1.8, st);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, st);
        g.gain.linearRampToValueAtTime(0.075 * atten, st + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 0.11);
        osc.connect(bpf);
        bpf.connect(g);
        connectWithPan(ctx, g, dest, pan);
        osc.start(st);
        osc.stop(st + 0.12);
      }
      return;
    }
    if (behavior === 'grazing') {
      const src = ctx.createBufferSource();
      src.buffer = bank.burstGritty;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(1750 + r * 350, when);
      f.Q.setValueAtTime(1.5, when);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(0.09 * atten, when + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.15);
      src.connect(f);
      f.connect(g);
      connectWithPan(ctx, g, dest, pan);
      src.start(when, r * 0.2, 0.17);
    } else if (behavior === 'walking') {
      for (let h = 0; h < 2; h++) {
        const ht = when + h * 0.24;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(175 + r * 30, ht);
        osc.frequency.exponentialRampToValueAtTime(68, ht + 0.045);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, ht);
        g.gain.linearRampToValueAtTime(0.095 * atten, ht + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, ht + 0.055);
        osc.connect(g);
        connectWithPan(ctx, g, dest, pan);
        osc.start(ht);
        osc.stop(ht + 0.065);
      }
    } else if (behavior === 'drinking') {
      const src = ctx.createBufferSource();
      src.buffer = bank.burstWhite;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(1150, when);
      f.Q.setValueAtTime(1.8, when);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(0.075 * atten, when + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.12);
      src.connect(f);
      f.connect(g);
      connectWithPan(ctx, g, dest, pan);
      src.start(when, r * 0.2, 0.14);
    }
    return;
  }

  if (group === 'ungulate_heavy' || group === 'suid') {
    if (behavior === 'walking') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(84 + r * 14, when);
      osc.frequency.exponentialRampToValueAtTime(36, when + 0.08);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(0.15 * atten, when + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.095);
      osc.connect(g);
      connectWithPan(ctx, g, dest, pan);
      osc.start(when);
      osc.stop(when + 0.11);
    } else if (group === 'suid' && r > 0.45) {
      // Soft warthog/bushpig throat grunt
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(135 + r * 30, when);
      osc.frequency.exponentialRampToValueAtTime(92, when + 0.18);
      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(340, when);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(0.08 * atten, when + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.2);
      osc.connect(lpf);
      lpf.connect(g);
      connectWithPan(ctx, g, dest, pan);
      osc.start(when);
      osc.stop(when + 0.22);
    } else if (behavior === 'grazing') {
      const src = ctx.createBufferSource();
      src.buffer = bank.burstWhite;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(260 + r * 60, when);
      f.Q.setValueAtTime(2.0, when);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(0.11 * atten, when + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.25);
      src.connect(f);
      f.connect(g);
      connectWithPan(ctx, g, dest, pan);
      src.start(when, r * 0.2, 0.27);
    }
    return;
  }

  if (group === 'hippo') {
    // Low resonant water snort / bubble exhalation
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(98 + r * 22, when);
    osc.frequency.exponentialRampToValueAtTime(52, when + 0.28);
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(260, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.14 * atten, when + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.32);
    osc.connect(lpf);
    lpf.connect(g);
    connectWithPan(ctx, g, dest, pan);
    osc.start(when);
    osc.stop(when + 0.34);
    return;
  }

  if (group === 'big_cat' && r > 0.52) {
    // Low velvety distant lion/leopard breathy rumble
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(92 + r * 18, when);
    osc.frequency.exponentialRampToValueAtTime(58, when + 0.45);
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(240, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.085 * atten, when + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.5);
    osc.connect(lpf);
    lpf.connect(g);
    connectWithPan(ctx, g, dest, pan);
    osc.start(when);
    osc.stop(when + 0.52);
    return;
  }

  if (group === 'hyena' && r > 0.58) {
    // Distant ascending spotted-hyena "whoop"
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280 + r * 35, when);
    osc.frequency.exponentialRampToValueAtTime(540 + r * 60, when + 0.38);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.068 * atten, when + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.44);
    osc.connect(g);
    connectWithPan(ctx, g, dest, pan);
    osc.start(when);
    osc.stop(when + 0.46);
    return;
  }

  if (group === 'canid' && behavior === 'alert' && r > 0.62) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const f0 = species === 'wolf' ? 375 + r * 40 : 520 + r * 90;
    osc.frequency.setValueAtTime(f0, when);
    osc.frequency.linearRampToValueAtTime(f0 * 1.24, when + 0.22);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.85, when + 0.62);
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(760, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.065 * atten, when + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.68);
    osc.connect(lpf);
    lpf.connect(g);
    connectWithPan(ctx, g, dest, pan);
    osc.start(when);
    osc.stop(when + 0.7);
    return;
  }

  if (group === 'primate_ape' || group === 'primate_monkey') {
    const notes = group === 'primate_ape' ? 2 : 3;
    const base = group === 'primate_ape' ? 240 + r * 40 : 480 + r * 140;
    for (let p = 0; p < notes; p++) {
      const pt = when + p * 0.14;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(base * (1 + p * 0.12), pt);
      osc.frequency.exponentialRampToValueAtTime(base * 0.85, pt + 0.09);
      const bpf = ctx.createBiquadFilter();
      bpf.type = 'bandpass';
      bpf.frequency.setValueAtTime(base * 1.35, pt);
      bpf.Q.setValueAtTime(1.6, pt);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, pt);
      g.gain.linearRampToValueAtTime(0.065 * atten, pt + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, pt + 0.11);
      osc.connect(bpf);
      bpf.connect(g);
      connectWithPan(ctx, g, dest, pan);
      osc.start(pt);
      osc.stop(pt + 0.12);
    }
    return;
  }

  if (group === 'amphibian') {
    // Gentle frog / toad ribbit-croak
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220 + r * 70, when);
    osc.frequency.exponentialRampToValueAtTime(165, when + 0.14);
    const bpf = ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.setValueAtTime(420, when);
    bpf.Q.setValueAtTime(2.6, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.06 * atten, when + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.16);
    osc.connect(bpf);
    bpf.connect(g);
    connectWithPan(ctx, g, dest, pan);
    osc.start(when);
    osc.stop(when + 0.18);
    return;
  }

  if (group === 'insect_night' || group === 'insect_day') {
    // Delicate cricket/cicada pulse (high shimmer, very subtle)
    const pulses = group === 'insect_night' ? 3 : 2;
    const freq = group === 'insect_night' ? 3650 + r * 350 : 2850 + r * 300;
    for (let i = 0; i < pulses; i++) {
      const it = when + i * 0.065;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, it);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, it);
      g.gain.linearRampToValueAtTime(0.026 * atten, it + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, it + 0.045);
      osc.connect(g);
      connectWithPan(ctx, g, dest, pan);
      osc.start(it);
      osc.stop(it + 0.055);
    }
    return;
  }

  // Reptile / small mammal subtle grass rustle
  if (r > 0.55) {
    const src = ctx.createBufferSource();
    src.buffer = bank.burstWhite;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(1950 + r * 400, when);
    f.Q.setValueAtTime(1.4, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.048 * atten, when + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.12);
    src.connect(f);
    f.connect(g);
    connectWithPan(ctx, g, dest, pan);
    src.start(when, r * 0.2, 0.13);
  }
}

export interface SoundscapeChunkResult {
  pcmS16Le: Uint8Array;
  nextTailL: Float32Array | null;
  nextTailR: Float32Array | null;
  sampleCount: number;
}

/**
 * Memory-safe chunked deterministic soundscape synthesizer for FFmpeg.wasm export.
 * Renders small time windows (e.g. 15s) with seamless cosine overlap crossfades so
 * 5–15 minute Android mobile exports never allocate huge AudioBuffers or crash.
 */
export async function renderSoundscapeChunkPcm(params: {
  scenes: SceneConfig[];
  chunkStartSec: number;
  chunkEndSec: number;
  totalSec: number;
  audioTrack: AudioTrackState | null;
  hasNarration: boolean;
  soundConfig: SoundDesignConfig;
  sampleRate?: number;
  prevTailL?: Float32Array | null;
  prevTailR?: Float32Array | null;
}): Promise<SoundscapeChunkResult> {
  const {
    scenes,
    chunkStartSec,
    chunkEndSec,
    totalSec,
    audioTrack,
    hasNarration,
    soundConfig,
    sampleRate = 44100,
    prevTailL = null,
    prevTailR = null,
  } = params;

  const coreDurSec = Math.max(0.01, chunkEndSec - chunkStartSec);
  const coreSamples = Math.max(1, Math.round(coreDurSec * sampleRate));
  const hasNextChunk = chunkEndSec < totalSec - 0.0005;
  const overlapSec = hasNextChunk ? Math.min(0.08, totalSec - chunkEndSec) : 0;
  const overlapSamples = Math.round(overlapSec * sampleRate);
  const renderDurSec = coreDurSec + overlapSec;
  const renderSamples = coreSamples + overlapSamples;

  const offline = new OfflineAudioContext(2, renderSamples, sampleRate);
  const masterGain = offline.createGain();
  masterGain.gain.setValueAtTime(1.0, 0);
  masterGain.connect(offline.destination);

  const bank = createNoiseBank(offline);
  const graph = buildContinuousSoundscapeGraph(
    offline,
    masterGain,
    bank,
    0,
    chunkStartSec
  );

  // Continuous automation every 0.15s mapped to local chunk time
  const autoStep = 0.15;
  for (let localT = 0; localT <= renderDurSec + 0.001; localT += autoStep) {
    const t = Math.min(totalSec, chunkStartSec + localT);
    const clampedLocal = Math.min(renderDurSec, localT);
    const visual = evaluateAudioVisualContext(scenes, t);
    const targets = evaluateBiomeAmbienceTargets(visual);
    const voiceAct = hasNarration ? sampleSpeechActivityAtTime(audioTrack, t) : 0;
    const mix = computeDynamicMixGains(soundConfig, hasNarration, voiceAct);

    graph.ambienceBus.gain.linearRampToValueAtTime(mix.ambienceGain, clampedLocal);
    graph.foleyBus.gain.linearRampToValueAtTime(mix.foleyGain, clampedLocal);
    graph.wildlifeBus.gain.linearRampToValueAtTime(mix.wildlifeGain, clampedLocal);
    graph.atmosphereBus.gain.linearRampToValueAtTime(mix.atmosphereGain, clampedLocal);

    graph.windLowGain.gain.linearRampToValueAtTime(targets.windLowGain, clampedLocal);
    graph.windHighGain.gain.linearRampToValueAtTime(targets.windHighGain, clampedLocal);
    graph.windHighFilter.frequency.linearRampToValueAtTime(
      targets.windHighFreq,
      clampedLocal
    );
    graph.coldWindGain.gain.linearRampToValueAtTime(targets.coldWindGain, clampedLocal);
    graph.foliageGain.gain.linearRampToValueAtTime(targets.foliageGain, clampedLocal);
    graph.riverGain.gain.linearRampToValueAtTime(targets.riverGain, clampedLocal);
    graph.rainGain.gain.linearRampToValueAtTime(targets.rainGain, clampedLocal);
    graph.fireBedGain.gain.linearRampToValueAtTime(targets.fireBedGain, clampedLocal);
    graph.caveAirGain.gain.linearRampToValueAtTime(targets.caveAirGain, clampedLocal);
    graph.droneGain.gain.linearRampToValueAtTime(targets.droneGain, clampedLocal);
    graph.droneColorGain.gain.linearRampToValueAtTime(
      targets.droneColorGain,
      clampedLocal
    );
    graph.discoveryPadGain.gain.linearRampToValueAtTime(
      targets.discoveryPadGain,
      clampedLocal
    );
    graph.reverbReturnGain.gain.linearRampToValueAtTime(
      targets.reverbWetGain,
      clampedLocal
    );
  }

  // Stateless deterministic event-level foley on global 25ms grid (zero cross-chunk drift/duplicates)
  const dt = 0.025;
  const startGrid = Math.max(0, Math.floor(chunkStartSec / dt));
  const endGrid = Math.floor((chunkStartSec + renderDurSec - 0.03) / dt);
  let prevCtxState: AudioVisualContext | null =
    startGrid > 0 ? evaluateAudioVisualContext(scenes, (startGrid - 1) * dt) : null;
  const seenVocalEvents = new Map<string, number>();
  if (prevCtxState) {
    for (const w of prevCtxState.visibleWildlife) {
      if (w.vocalEventId && w.vocalEventId > 0) {
        seenVocalEvents.set(w.id, w.vocalEventId);
      }
    }
  }

  for (let gridIdx = startGrid; gridIdx <= endGrid; gridIdx++) {
    const t = gridIdx * dt;
    const localT = t - chunkStartSec;
    const ctxState = evaluateAudioVisualContext(scenes, t);
    const prevBehavior = prevCtxState ? prevCtxState.behavior : null;
    prevCtxState = ctxState;

    if (localT < 0 || localT >= renderDurSec - 0.03) continue;

    const { behavior, activeScene } = ctxState;
    const isRunning = behavior.runBlend > 0.45;

    // 1. Footsteps synchronized with visible walk/run stride (heavier/wetter near water)
    const halfStepIdx = Math.floor(behavior.stridePhase / Math.PI);
    const prevHalfStepIdx = prevBehavior
      ? Math.floor(prevBehavior.stridePhase / Math.PI)
      : halfStepIdx;
    const isWetStep =
      ctxState.isSteppingInPuddle ||
      (behavior.clothesWetLevel ?? 0) > 0.3 ||
      (ctxState.riverProximity > 0.55 && seededRand(halfStepIdx * 5.3) > 0.45);

    const walkingForFootsteps = isActivelyWalkingForFootsteps(behavior);
    const movedDistance =
      prevBehavior !== null &&
      Math.abs(behavior.distanceUnits - prevBehavior.distanceUnits) > 0.0002;
    if (prevBehavior && halfStepIdx > prevHalfStepIdx && walkingForFootsteps && movedDistance) {
      triggerFootstepAndGear(
        offline,
        graph.foleyBus,
        bank,
        localT,
        ctxState.surfaceKind,
        isRunning,
        isWetStep,
        ctxState.isSteppingOverLog,
        activeScene.prop,
        halfStepIdx,
        (1 - behavior.stopBlend * 0.4) * (isRunning ? 1.15 : 0.95)
      );
    }

    // 2. Spear plant when halting
    const stoppedNow = behavior.stopBlend > 0.55;
    const prevStopped = prevBehavior ? prevBehavior.stopBlend > 0.55 : false;
    if (stoppedNow && !prevStopped && activeScene.prop === PropType.SPEAR) {
      triggerSpearPlantOrShift(offline, graph.foleyBus, bank, localT, t * 13.7);
    }

    // 3. Synchronized human breathing (calm standing/resting vs heavy panting after exertion)
    const breathCycleIdx = Math.floor(behavior.breathPhase / (Math.PI * 2));
    const prevBreathCycleIdx = prevBehavior
      ? Math.floor(prevBehavior.breathPhase / (Math.PI * 2))
      : breathCycleIdx;
    const isHeavyBreath =
      behavior.exertion > 0.36 ||
      behavior.fatigueBlend > 0.45 ||
      behavior.handsOnKneesBlend > 0.35;
    const isCalmStillBreath = behavior.stopBlend > 0.55 && breathCycleIdx % 2 === 0;
    if (
      prevBehavior &&
      breathCycleIdx > prevBreathCycleIdx &&
      (isHeavyBreath || isCalmStillBreath)
    ) {
      triggerHumanBreath(
        offline,
        graph.foleyBus,
        bank,
        localT,
        isHeavyBreath,
        t * 9.1
      );
    }

    // 3b. Subtle movement foley for crouch, sit, stand up, and wiping sweat
    if (prevBehavior) {
      if (behavior.crouchBlend > 0.4 && prevBehavior.crouchBlend <= 0.4) {
        triggerPostureClothRustle(
          offline,
          graph.foleyBus,
          bank,
          localT,
          'crouch',
          ctxState.surfaceKind,
          t * 11.3
        );
      }
      const sitNow =
        behavior.sitRockBlend + behavior.restTreeBlend + behavior.sitCampfireBlend;
      const prevSit =
        prevBehavior.sitRockBlend +
        prevBehavior.restTreeBlend +
        prevBehavior.sitCampfireBlend;
      if (sitNow > 0.4 && prevSit <= 0.4) {
        triggerPostureClothRustle(
          offline,
          graph.foleyBus,
          bank,
          localT,
          'sit',
          ctxState.surfaceKind,
          t * 15.1
        );
      }
      if (
        (behavior.standUpBlend > 0.4 && prevBehavior.standUpBlend <= 0.4) ||
        (behavior.crouchBlend <= 0.4 && prevBehavior.crouchBlend > 0.4)
      ) {
        triggerPostureClothRustle(
          offline,
          graph.foleyBus,
          bank,
          localT,
          'stand',
          ctxState.surfaceKind,
          t * 17.9
        );
      }
      if (behavior.wipeSweatBlend > 0.45 && prevBehavior.wipeSweatBlend <= 0.45) {
        triggerPostureClothRustle(
          offline,
          graph.foleyBus,
          bank,
          localT,
          'sweat',
          ctxState.surfaceKind,
          t * 21.7
        );
      }
    }

    // 3c. Subtle vegetation brush when resting beside a tree or crouching in grass
    const vegSlot = Math.floor(t / 2.6);
    const vegGrid = Math.round((vegSlot * 2.6 + 0.5) / dt);
    if (
      gridIdx === vegGrid &&
      (behavior.restTreeBlend > 0.45 ||
        (behavior.crouchBlend > 0.45 &&
          (ctxState.surfaceKind === 'grass' || ctxState.surfaceKind === 'dirt')))
    ) {
      triggerForagePlantRustle(offline, graph.foleyBus, bank, localT, t * 17.3);
    }

    // 3d. Gathering foley (fruit/berry pick, soil dig, basket drop)
    if (
      behavior.activeFoleyEvent !== 'none' &&
      (!prevBehavior || prevBehavior.activeFoleyEvent !== behavior.activeFoleyEvent)
    ) {
      triggerGatheringFoley(
        offline,
        graph.foleyBus,
        bank,
        localT,
        behavior.activeFoleyEvent,
        t * 27.1
      );
    }

    // 3e. Video 3 hygiene & camp foley cues (excluding water_dip which uses 3-stage physical immersion)
    if (behavior.activeWaterFoley !== 'none' && behavior.activeWaterFoley !== 'water_dip') {
      const changed = !prevBehavior || prevBehavior.activeWaterFoley !== behavior.activeWaterFoley;
      const pulsePeriod =
        behavior.activeWaterFoley === 'water_splash'
          ? 0.9
          : behavior.activeWaterFoley === 'groom_brush'
            ? 0.85
            : behavior.activeWaterFoley === 'twig_tap'
              ? 0.72
              : behavior.activeWaterFoley === 'foliage_rustle'
                ? 1.35
                : behavior.activeWaterFoley === 'camp_murmur'
                  ? 1.85
                  : 99;
      const pulseSlot = Math.floor(t / pulsePeriod);
      const pulseGrid = Math.round((pulseSlot * pulsePeriod + 0.15) / dt);
      if (changed || (pulsePeriod < 10 && gridIdx === pulseGrid)) {
        triggerVideo3HygieneFoley(
          offline,
          graph.foleyBus,
          bank,
          localT,
          behavior.activeWaterFoley,
          t * 31.3
        );
      }
    }

    // 3f. 3-stage realistic river container immersion & drinking foley
    if (prevBehavior) {
      if (behavior.waterDipPulse > 0.28 && prevBehavior.waterDipPulse <= 0.28) {
        triggerWaterImmersionStage(offline, graph.foleyBus, bank, localT, 'plunge', t * 17.7);
      }
      const glugSlot = Math.floor(t / 0.34);
      const glugGrid = Math.round((glugSlot * 0.34 + 0.1) / dt);
      if (behavior.waterDipPulse > 0.72 && gridIdx === glugGrid) {
        triggerWaterImmersionStage(
          offline,
          graph.foleyBus,
          bank,
          localT,
          'submerged_glug',
          t * 23.9
        );
      }
      const dripFoleySlot = Math.floor(t / 0.24);
      const dripFoleyGrid = Math.round((dripFoleySlot * 0.24 + 0.08) / dt);
      if ((behavior.waterDripLevel ?? 0) > 0.22 && gridIdx === dripFoleyGrid) {
        triggerWaterImmersionStage(
          offline,
          graph.foleyBus,
          bank,
          localT,
          'surface_drip',
          t * 29.1
        );
      }
      if ((behavior.waterDrinkPulse ?? 0) > 0.35 && (prevBehavior.waterDrinkPulse ?? 0) <= 0.35) {
        triggerWaterImmersionStage(
          offline,
          graph.foleyBus,
          bank,
          localT,
          'drink_gulp',
          t * 13.1
        );
      }

      // 3g. Clothes washing, fibre twisting, clothes drying & pain/cramp exhale
      const detailSlot = Math.floor(t / 0.44);
      const detailGrid = Math.round((detailSlot * 0.44 + 0.12) / dt);
      if (
        gridIdx === detailGrid &&
        ((behavior.saponinLatherLevel ?? 0) > 0.25 ||
          activeScene.actionMode === ActionMode.WASH_RIVERBANK ||
          activeScene.actionMode === ActionMode.WASH_CLOTHES_STREAM)
      ) {
        triggerActionDetailFoley(offline, graph.foleyBus, bank, localT, 'wash_cloth', t * 19.3);
      } else if (
        gridIdx === detailGrid &&
        (activeScene.actionMode === ActionMode.TWIST_FIBRES ||
          behavior.heldPropKind === 'plant_fibres')
      ) {
        triggerActionDetailFoley(offline, graph.foleyBus, bank, localT, 'twist_fibres', t * 21.1);
      } else if (
        gridIdx === detailGrid &&
        activeScene.actionMode === ActionMode.DRY_CLOTHES_SHELTER
      ) {
        triggerActionDetailFoley(offline, graph.foleyBus, bank, localT, 'hang_cloth', t * 25.3);
      }

      const painSlot = Math.floor(t / 1.65);
      const painGrid = Math.round((painSlot * 1.65 + 0.25) / dt);
      if (
        gridIdx === painGrid &&
        ((behavior.crampBendBlend ?? 0) > 0.4 || (behavior.painSqueezeBlend ?? 0) > 0.4)
      ) {
        triggerActionDetailFoley(offline, graph.foleyBus, bank, localT, 'pain_exhale', t * 15.7);
      }
    }

    const babyCareNow: BabyCareMode = behavior.babyCareMode ?? 'none';
    const prevBabyCare: BabyCareMode = prevBehavior?.babyCareMode ?? 'none';
    if (babyCareNow !== 'none') {
      const enteredBabyScene = prevBehavior !== null && prevBabyCare === 'none';
      const babySlot = Math.floor(t / 4.5);
      const babyGrid = Math.round(
        (babySlot * 4.5 + 0.3 + seededRand(babySlot * 13.7) * 0.75) / dt
      );
      if (enteredBabyScene || gridIdx === babyGrid) {
        triggerBabyCry(
          offline,
          graph.foleyBus,
          bank,
          localT,
          babyCareNow,
          t * 13.3,
          t > totalSec - 3.5 ? clamp((totalSec - t) / 3.5, 0.2, 1.0) : 1.0
        );
      }
    }

    // 3h. Adaptive emotional documentary score: frame drum heartbeat + bone flute swells + scene bridges
    const drumMood = clamp(
      (behavior.crampBendBlend ?? 0) * 0.75 +
        (behavior.painSqueezeBlend ?? 0) * 0.75 +
        (behavior.runBlend ?? 0) * 0.8 +
        behavior.fatigueBlend * 0.55 +
        behavior.huntStalkBlend * 0.85,
      0,
      1
    );
    const drumPeriod = drumMood > 0.7 ? 0.72 : 0.96;
    const drumSlot = Math.floor(t / drumPeriod);
    const drumGrid = Math.round((drumSlot * drumPeriod + 0.1) / dt);
    if (drumMood > 0.36 && gridIdx === drumGrid) {
      triggerOrganicDrumPulse(offline, graph.atmosphereBus, bank, localT, drumMood, t * 7.3);
    }

    const fluteHook = gridIdx === Math.round(0.35 / dt);
    const fluteSight =
      (behavior.lookHorizonBlend > 0.55 || behavior.observeWildlifeBlend > 0.5) &&
      gridIdx === Math.round((Math.floor(t / 7.5) * 7.5 + 0.4) / dt);
    if (fluteHook || fluteSight) {
      triggerBoneFluteSwell(
        offline,
        graph.atmosphereBus,
        bank,
        localT,
        t * 11.7 + (fluteHook ? 1.5 : 0),
        fluteHook ? 0.95 : 0.78
      );
    }

    // Subtle organic air bridge across scene cuts
    if (ctxState.blendAlpha > 0.08 && prevBehavior && !prevCtxState?.nextScene) {
      // fallback not needed if checking prevBlend directly; handled below
    }
    if (gridIdx > startGrid && ctxState.blendAlpha > 0.08 && ctxState.blendAlpha < 0.22) {
      const cutSlot = Math.floor(t / 1.5);
      if (gridIdx === Math.round((cutSlot * 1.5 + 0.1) / dt)) {
        triggerTransitionAirBridge(offline, graph.atmosphereBus, bank, localT, t * 5.9);
      }
    }

    // 4. Campfire crackle when fire is present
    const fireSlot = Math.floor(t / 0.3);
    const fireGrid = Math.round(
      (fireSlot * 0.3 + seededRand(fireSlot * 19.3) * 0.22) / dt
    );
    if (gridIdx === fireGrid && ctxState.campfireProximity > 0.08) {
      triggerFireCrackle(
        offline,
        graph.ambienceBus,
        bank,
        localT,
        ctxState.campfireProximity,
        t * 31.7
      );
    }

    // 5. Cave drip when exploring cave
    const dripSlot = Math.floor(t / 3.2);
    const dripGrid = Math.round(
      (dripSlot * 3.2 + seededRand(dripSlot * 11.7) * 2.1) / dt
    );
    if (gridIdx === dripGrid && ctxState.caveResonance > 0.75) {
      triggerCaveWaterDrip(offline, graph.atmosphereBus, localT, t * 23.1);
    }

    // 6. Birds chirping when birds are visible in sky (and not raining)
    const birdSlot = Math.floor(t / 4.4);
    const birdGrid = Math.round(
      (birdSlot * 4.4 + 0.5 + seededRand(birdSlot * 7.9) * 2.8) / dt
    );
    if (
      gridIdx === birdGrid &&
      ctxState.birdsVisibleCount > 0 &&
      activeScene.weather !== WeatherType.RAIN
    ) {
      triggerDistantBirdCall(
        offline,
        graph.wildlifeBus,
        localT,
        ctxState.primaryBiome,
        t * 13.9
      );
    }

    // 7. Synchronized megafauna trunk vocalizations + ambient wildlife movement/grazing/drinking cues
    for (const w of ctxState.visibleWildlife) {
      if (
        isMegafaunaSpecies(w.species) &&
        w.vocalKind &&
        w.vocalKind !== 'none' &&
        w.vocalEventId
      ) {
        const lastId = seenVocalEvents.get(w.id) ?? 0;
        if (w.vocalEventId > lastId) {
          seenVocalEvents.set(w.id, w.vocalEventId);
          triggerMegafaunaVocalization(
            offline,
            graph.wildlifeBus,
            bank,
            localT,
            w.species,
            w.vocalKind,
            w.pan,
            w.proximity,
            t * 19.7 + w.vocalEventId
          );
        }
      }
    }

    const wildSlot = Math.floor(t / 3.8);
    const wildGrid = Math.round(
      (wildSlot * 3.8 + 0.6 + seededRand(wildSlot * 8.3) * 2.1) / dt
    );
    if (gridIdx === wildGrid && ctxState.visibleWildlife.length > 0) {
      const pick =
        ctxState.visibleWildlife[
          Math.floor(seededRand(t * 4.7) * ctxState.visibleWildlife.length)
        ];
      if (pick) {
        triggerWildlifeCue(
          offline,
          graph.wildlifeBus,
          bank,
          localT,
          pick.species,
          pick.behavior,
          pick.pan,
          pick.proximity,
          t * 29.3,
          pick.vocalKind,
          pick.audioGroup
        );
      }
    }
  }

  const rendered = await offline.startRendering();
  const chL = rendered.getChannelData(0);
  const chR = rendered.numberOfChannels > 1 ? rendered.getChannelData(1) : chL;

  // Seamless overlap crossfade at chunk start
  if (prevTailL && prevTailR) {
    const crossLen = Math.min(coreSamples, prevTailL.length);
    for (let i = 0; i < crossLen; i++) {
      const w = 0.5 - 0.5 * Math.cos((Math.PI * i) / Math.max(1, crossLen - 1));
      chL[i] = prevTailL[i] * (1 - w) + chL[i] * w;
      chR[i] = prevTailR[i] * (1 - w) + chR[i] * w;
    }
  }

  // Smooth fade-in at documentary start
  if (chunkStartSec <= 0.0005) {
    const fadeInSamples = Math.min(coreSamples, Math.round(0.08 * sampleRate));
    for (let i = 0; i < fadeInSamples; i++) {
      const w = i / Math.max(1, fadeInSamples);
      chL[i] *= w;
      chR[i] *= w;
    }
  }

  // Smooth fade-out at documentary end
  if (!hasNextChunk) {
    const fadeOutSamples = Math.min(coreSamples, Math.round(0.35 * sampleRate));
    const startFade = coreSamples - fadeOutSamples;
    for (let i = 0; i < fadeOutSamples; i++) {
      const idx = startFade + i;
      const w = 1 - i / Math.max(1, fadeOutSamples);
      chL[idx] *= w;
      chR[idx] *= w;
    }
  }

  // Save post-roll overlap tail for seamless crossfade into next chunk
  let nextTailL: Float32Array | null = null;
  let nextTailR: Float32Array | null = null;
  if (hasNextChunk && overlapSamples > 0) {
    nextTailL = chL.slice(coreSamples, coreSamples + overlapSamples);
    nextTailR = chR.slice(coreSamples, coreSamples + overlapSamples);
  }

  // Pack core window directly into compact stereo s16le PCM bytes
  const pcm = new Int16Array(coreSamples * 2);
  for (let i = 0; i < coreSamples; i++) {
    const l = clamp(chL[i], -0.98, 0.98);
    const r = clamp(chR[i], -0.98, 0.98);
    pcm[i * 2] = l < 0 ? Math.round(l * 32768) : Math.round(l * 32767);
    pcm[i * 2 + 1] = r < 0 ? Math.round(r * 32768) : Math.round(r * 32767);
  }

  return {
    pcmS16Le: new Uint8Array(pcm.buffer),
    nextTailL,
    nextTailR,
    sampleCount: coreSamples,
  };
}

/**
 * Real-time Web Audio controller for live studio preview playback.
 * Automatically tracks scrubbing, play/pause, mute, and live narration ducking.
 */
export class LiveSoundscapeController {
  private ctx: AudioContext | null = null;
  private bank: NoiseBank | null = null;
  private graph: ContinuousBedNodes | null = null;
  private userInteracted = false;
  private gestureAttached = false;

  private lastStepHalfIdx = -1;
  private lastDistanceUnits = 0;
  private lastBreathCycleIdx = -1;
  private lastSceneId = '';
  private lastStopState = false;
  private lastCrouchState = false;
  private lastSitState = false;
  private lastStandState = false;
  private lastSweatState = false;
  private lastGatheringFoley: 'none' | 'pick' | 'dig' | 'basket_drop' = 'none';
  private nextFireCrackleAt = 0;
  private nextBirdAt = 0;
  private nextWildlifeAt = 0;
  private nextDripAt = 0;
  private nextForageAt = 0;
  private lastWallMs = 0;
  private lastTimelineSec = -1;
  private lastVideo3Foley: Video3FoleyEvent | 'none' = 'none';
  private nextVideo3FoleyAt = 0;
  private lastWaterDipActive = false;
  private nextGlugAt = 0;
  private nextDripFoleyAt = 0;
  private lastDrinkActive = false;
  private nextDetailFoleyAt = 0;
  private nextPainExhaleAt = 0;
  private nextDrumAt = 0;
  private nextFluteAt = 0;
  private lastBlendBridgeActive = false;
  private lastBabyActive = false;
  private nextBabyCryAt = 0;
  private seenVocalEvents = new Map<string, number>();

  private attachGestureUnlock() {
    if (this.gestureAttached || typeof window === 'undefined') return;
    this.gestureAttached = true;
    const unlock = () => {
      this.userInteracted = true;
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true, once: true });
    window.addEventListener('keydown', unlock, { passive: true, once: true });
  }

  public notifyUserGesture() {
    this.userInteracted = true;
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private ensureInitialized(): boolean {
    if (typeof window === 'undefined') return false;
    this.attachGestureUnlock();
    if (!this.userInteracted && !this.ctx) {
      return false;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.bank = createNoiseBank(this.ctx);
      this.graph = buildContinuousSoundscapeGraph(
        this.ctx,
        this.ctx.destination,
        this.bank,
        this.ctx.currentTime
      );
    }
    if (this.ctx.state === 'suspended' && this.userInteracted) {
      this.ctx.resume().catch(() => {});
    }
    return Boolean(this.ctx && this.bank && this.graph && this.ctx.state === 'running');
  }

  public update(params: {
    scenes: SceneConfig[];
    currentTimeSec: number;
    isPlaying: boolean;
    isMuted: boolean;
    audioTrack: AudioTrackState | null;
    soundConfig: SoundDesignConfig;
  }) {
    const {
      scenes,
      currentTimeSec,
      isPlaying,
      isMuted,
      audioTrack,
      soundConfig,
    } = params;

    if (!isPlaying || isMuted || !soundConfig.enabled || scenes.length === 0) {
      if (this.graph && this.ctx) {
        const now = this.ctx.currentTime;
        this.graph.ambienceBus.gain.setTargetAtTime(0, now, 0.08);
        this.graph.foleyBus.gain.setTargetAtTime(0, now, 0.08);
        this.graph.wildlifeBus.gain.setTargetAtTime(0, now, 0.08);
        this.graph.atmosphereBus.gain.setTargetAtTime(0, now, 0.08);
      }
      this.lastStepHalfIdx = -1;
      this.lastDistanceUnits = 0;
      this.lastBreathCycleIdx = -1;
      this.lastTimelineSec = -1;
      this.lastBabyActive = false;
      return;
    }

    if (!this.ensureInitialized() || !this.ctx || !this.bank || !this.graph) {
      return;
    }

    const now = this.ctx.currentTime;
    const visual = evaluateAudioVisualContext(scenes, currentTimeSec);
    const targets = evaluateBiomeAmbienceTargets(visual);
    const hasNarration = Boolean(audioTrack);
    const speechAct = hasNarration
      ? sampleSpeechActivityAtTime(audioTrack, currentTimeSec)
      : 0;
    const mix = computeDynamicMixGains(soundConfig, hasNarration, speechAct);

    const smoothTau = 0.14;
    this.graph.ambienceBus.gain.setTargetAtTime(mix.ambienceGain, now, smoothTau);
    this.graph.foleyBus.gain.setTargetAtTime(mix.foleyGain, now, smoothTau);
    this.graph.wildlifeBus.gain.setTargetAtTime(mix.wildlifeGain, now, smoothTau);
    this.graph.atmosphereBus.gain.setTargetAtTime(mix.atmosphereGain, now, smoothTau);

    this.graph.windLowGain.gain.setTargetAtTime(targets.windLowGain, now, 0.25);
    this.graph.windHighGain.gain.setTargetAtTime(targets.windHighGain, now, 0.25);
    this.graph.windHighFilter.frequency.setTargetAtTime(targets.windHighFreq, now, 0.25);
    this.graph.coldWindGain.gain.setTargetAtTime(targets.coldWindGain, now, 0.25);
    this.graph.foliageGain.gain.setTargetAtTime(targets.foliageGain, now, 0.25);
    this.graph.riverGain.gain.setTargetAtTime(targets.riverGain, now, 0.25);
    this.graph.rainGain.gain.setTargetAtTime(targets.rainGain, now, 0.25);
    this.graph.fireBedGain.gain.setTargetAtTime(targets.fireBedGain, now, 0.2);
    this.graph.caveAirGain.gain.setTargetAtTime(targets.caveAirGain, now, 0.25);
    this.graph.droneGain.gain.setTargetAtTime(targets.droneGain, now, 0.45);
    this.graph.droneColorGain.gain.setTargetAtTime(targets.droneColorGain, now, 0.45);
    this.graph.discoveryPadGain.gain.setTargetAtTime(targets.discoveryPadGain, now, 0.35);
    this.graph.reverbReturnGain.gain.setTargetAtTime(targets.reverbWetGain, now, 0.3);

    // Reset phase trackers on timeline scrub/seek or scene jump
    const jumped =
      this.lastTimelineSec < 0 ||
      Math.abs(currentTimeSec - this.lastTimelineSec) > 0.4 ||
      this.lastSceneId !== visual.activeScene.id;
    const sceneChangedInPlay =
      this.lastSceneId !== '' &&
      this.lastSceneId !== visual.activeScene.id &&
      Math.abs(currentTimeSec - this.lastTimelineSec) <= 0.4;
    this.lastTimelineSec = currentTimeSec;
    this.lastSceneId = visual.activeScene.id;

    const { behavior } = visual;
    const halfStepIdx = Math.floor(behavior.stridePhase / Math.PI);
    const breathCycleIdx = Math.floor(behavior.breathPhase / (Math.PI * 2));
    const walkingForFootsteps = isActivelyWalkingForFootsteps(behavior);
    const isRunning = behavior.runBlend > 0.45;
    const crouchNow = behavior.crouchBlend > 0.4;
    const sitNow =
      behavior.sitRockBlend + behavior.restTreeBlend + behavior.sitCampfireBlend > 0.4;
    const standNow = behavior.standUpBlend > 0.4;
    const sweatNow = behavior.wipeSweatBlend > 0.45;

    if (jumped) {
      if (sceneChangedInPlay) {
        triggerTransitionAirBridge(this.ctx, this.graph.atmosphereBus, this.bank, now, currentTimeSec * 5.9);
        if (now >= this.nextFluteAt) {
          triggerBoneFluteSwell(this.ctx, this.graph.atmosphereBus, this.bank, now + 0.15, currentTimeSec * 11.7, 0.8);
          this.nextFluteAt = now + 7.5;
        }
      }
      this.lastStepHalfIdx = halfStepIdx;
      this.lastDistanceUnits = behavior.distanceUnits;
      this.lastBreathCycleIdx = breathCycleIdx;
      this.lastStopState = behavior.stopBlend > 0.55;
      this.lastCrouchState = crouchNow;
      this.lastSitState = sitNow;
      this.lastStandState = standNow;
      this.lastSweatState = sweatNow;
      this.lastGatheringFoley = behavior.activeFoleyEvent;
      this.lastVideo3Foley = behavior.activeWaterFoley;
      this.lastWaterDipActive = behavior.waterDipPulse > 0.28;
      this.lastDrinkActive = (behavior.waterDrinkPulse ?? 0) > 0.35;
      this.lastBabyActive = false;
      this.nextBabyCryAt = now + 0.35;
      this.seenVocalEvents.clear();
      for (const w of visual.visibleWildlife) {
        if (w.vocalEventId && w.vocalEventId > 0) {
          this.seenVocalEvents.set(w.id, w.vocalEventId);
        }
      }
      return;
    }

    // Footstep synchronization (strictly walking/running, with wet riverbank emphasis)
    const isWetStep =
      visual.isSteppingInPuddle ||
      (behavior.clothesWetLevel ?? 0) > 0.3 ||
      (visual.riverProximity > 0.55 && seededRand(halfStepIdx * 5.3) > 0.45);
    const movedDistance = Math.abs(behavior.distanceUnits - this.lastDistanceUnits) > 0.0001;
    if (halfStepIdx > this.lastStepHalfIdx && walkingForFootsteps && movedDistance) {
      triggerFootstepAndGear(
        this.ctx,
        this.graph.foleyBus,
        this.bank,
        now,
        visual.surfaceKind,
        isRunning,
        isWetStep,
        visual.isSteppingOverLog,
        visual.activeScene.prop,
        halfStepIdx,
        (1 - behavior.stopBlend * 0.4) * (isRunning ? 1.15 : 0.95)
      );
    }
    this.lastStepHalfIdx = halfStepIdx;
    this.lastDistanceUnits = behavior.distanceUnits;

    // Breathing synced to breathPhase
    const isHeavyBreath =
      behavior.exertion > 0.36 ||
      behavior.fatigueBlend > 0.45 ||
      behavior.handsOnKneesBlend > 0.35;
    const isCalmStillBreath = behavior.stopBlend > 0.55 && breathCycleIdx % 2 === 0;
    if (
      breathCycleIdx !== this.lastBreathCycleIdx &&
      (isHeavyBreath || isCalmStillBreath)
    ) {
      triggerHumanBreath(
        this.ctx,
        this.graph.foleyBus,
        this.bank,
        now,
        isHeavyBreath,
        currentTimeSec * 9.1
      );
    }
    this.lastBreathCycleIdx = breathCycleIdx;

    // Posture movement foley (crouch, sit, stand, sweat wipe)
    if (crouchNow && !this.lastCrouchState) {
      triggerPostureClothRustle(
        this.ctx,
        this.graph.foleyBus,
        this.bank,
        now,
        'crouch',
        visual.surfaceKind,
        currentTimeSec * 11.3
      );
    } else if (!crouchNow && this.lastCrouchState) {
      triggerPostureClothRustle(
        this.ctx,
        this.graph.foleyBus,
        this.bank,
        now,
        'stand',
        visual.surfaceKind,
        currentTimeSec * 17.9
      );
    }
    if (sitNow && !this.lastSitState) {
      triggerPostureClothRustle(
        this.ctx,
        this.graph.foleyBus,
        this.bank,
        now,
        'sit',
        visual.surfaceKind,
        currentTimeSec * 15.1
      );
    }
    if (standNow && !this.lastStandState) {
      triggerPostureClothRustle(
        this.ctx,
        this.graph.foleyBus,
        this.bank,
        now,
        'stand',
        visual.surfaceKind,
        currentTimeSec * 17.9
      );
    }
    if (sweatNow && !this.lastSweatState) {
      triggerPostureClothRustle(
        this.ctx,
        this.graph.foleyBus,
        this.bank,
        now,
        'sweat',
        visual.surfaceKind,
        currentTimeSec * 21.7
      );
    }
    this.lastCrouchState = crouchNow;
    this.lastSitState = sitNow;
    this.lastStandState = standNow;
    this.lastSweatState = sweatNow;

    // Spear plant when halting
    const stoppedNow = behavior.stopBlend > 0.55;
    if (stoppedNow && !this.lastStopState && visual.activeScene.prop === PropType.SPEAR) {
      triggerSpearPlantOrShift(this.ctx, this.graph.foleyBus, this.bank, now, currentTimeSec * 13);
    }
    this.lastStopState = stoppedNow;

    // Gathering & basket foley cues
    if (
      behavior.activeFoleyEvent !== 'none' &&
      behavior.activeFoleyEvent !== this.lastGatheringFoley
    ) {
      triggerGatheringFoley(
        this.ctx,
        this.graph.foleyBus,
        this.bank,
        now,
        behavior.activeFoleyEvent,
        currentTimeSec * 27.1
      );
    }
    this.lastGatheringFoley = behavior.activeFoleyEvent;

    // Video 3 hygiene & camp foley cues (excluding water_dip which uses 3-stage physical immersion)
    if (behavior.activeWaterFoley !== 'none' && behavior.activeWaterFoley !== 'water_dip') {
      const foleyPeriod =
        behavior.activeWaterFoley === 'water_splash'
          ? 0.9
          : behavior.activeWaterFoley === 'groom_brush'
            ? 0.85
            : behavior.activeWaterFoley === 'twig_tap'
              ? 0.72
              : behavior.activeWaterFoley === 'foliage_rustle'
                ? 1.35
                : behavior.activeWaterFoley === 'camp_murmur'
                  ? 1.85
                  : 99;
      if (behavior.activeWaterFoley !== this.lastVideo3Foley || now >= this.nextVideo3FoleyAt) {
        triggerVideo3HygieneFoley(
          this.ctx,
          this.graph.foleyBus,
          this.bank,
          now,
          behavior.activeWaterFoley,
          currentTimeSec * 31.3
        );
        this.nextVideo3FoleyAt = now + foleyPeriod;
      }
    }
    this.lastVideo3Foley = behavior.activeWaterFoley;

    // 3-stage river container immersion & drinking foley
    const waterDipNow = behavior.waterDipPulse > 0.28;
    if (waterDipNow && !this.lastWaterDipActive) {
      triggerWaterImmersionStage(
        this.ctx,
        this.graph.foleyBus,
        this.bank,
        now,
        'plunge',
        currentTimeSec * 17.7
      );
      this.nextGlugAt = now + 0.16;
    }
    this.lastWaterDipActive = waterDipNow;

    if (behavior.waterDipPulse > 0.72 && now >= this.nextGlugAt) {
      triggerWaterImmersionStage(
        this.ctx,
        this.graph.foleyBus,
        this.bank,
        now,
        'submerged_glug',
        currentTimeSec * 23.9
      );
      this.nextGlugAt = now + 0.34;
    }

    if ((behavior.waterDripLevel ?? 0) > 0.22 && now >= this.nextDripFoleyAt) {
      triggerWaterImmersionStage(
        this.ctx,
        this.graph.foleyBus,
        this.bank,
        now,
        'surface_drip',
        currentTimeSec * 29.1
      );
      this.nextDripFoleyAt = now + 0.24;
    }

    const drinkNow = (behavior.waterDrinkPulse ?? 0) > 0.35;
    if (drinkNow && !this.lastDrinkActive) {
      triggerWaterImmersionStage(
        this.ctx,
        this.graph.foleyBus,
        this.bank,
        now,
        'drink_gulp',
        currentTimeSec * 13.1
      );
    }
    this.lastDrinkActive = drinkNow;

    // Detailed action foley (washing clothes, fibre twisting, clothes hanging, cramp breath)
    if (now >= this.nextDetailFoleyAt) {
      if (
        (behavior.saponinLatherLevel ?? 0) > 0.25 ||
        visual.activeScene.actionMode === ActionMode.WASH_RIVERBANK ||
        visual.activeScene.actionMode === ActionMode.WASH_CLOTHES_STREAM
      ) {
        triggerActionDetailFoley(
          this.ctx,
          this.graph.foleyBus,
          this.bank,
          now,
          'wash_cloth',
          currentTimeSec * 19.3
        );
        this.nextDetailFoleyAt = now + 0.44;
      } else if (
        visual.activeScene.actionMode === ActionMode.TWIST_FIBRES ||
        behavior.heldPropKind === 'plant_fibres'
      ) {
        triggerActionDetailFoley(
          this.ctx,
          this.graph.foleyBus,
          this.bank,
          now,
          'twist_fibres',
          currentTimeSec * 21.1
        );
        this.nextDetailFoleyAt = now + 0.44;
      } else if (visual.activeScene.actionMode === ActionMode.DRY_CLOTHES_SHELTER) {
        triggerActionDetailFoley(
          this.ctx,
          this.graph.foleyBus,
          this.bank,
          now,
          'hang_cloth',
          currentTimeSec * 25.3
        );
        this.nextDetailFoleyAt = now + 0.48;
      }
    }

    if (
      ((behavior.crampBendBlend ?? 0) > 0.4 || (behavior.painSqueezeBlend ?? 0) > 0.4) &&
      now >= this.nextPainExhaleAt
    ) {
      triggerActionDetailFoley(
        this.ctx,
        this.graph.foleyBus,
        this.bank,
        now,
        'pain_exhale',
        currentTimeSec * 15.7
      );
      this.nextPainExhaleAt = now + 1.65;
    }

    const babyCareNow: BabyCareMode = behavior.babyCareMode ?? 'none';
    const babyActiveNow = babyCareNow !== 'none';
    if (babyActiveNow && (!this.lastBabyActive || now >= this.nextBabyCryAt)) {
      triggerBabyCry(
        this.ctx,
        this.graph.foleyBus,
        this.bank,
        now,
        babyCareNow,
        currentTimeSec * 13.3,
        1.0
      );
      this.nextBabyCryAt = now + 4.4 + seededRand(currentTimeSec * 5.7) * 0.75;
    }
    this.lastBabyActive = babyActiveNow;

    // Adaptive documentary score (heartbeat drum pulse & bone flute swells)
    const drumMood = clamp(
      (behavior.crampBendBlend ?? 0) * 0.75 +
        (behavior.painSqueezeBlend ?? 0) * 0.75 +
        (behavior.runBlend ?? 0) * 0.8 +
        behavior.fatigueBlend * 0.55 +
        behavior.huntStalkBlend * 0.85,
      0,
      1
    );
    if (drumMood > 0.36 && now >= this.nextDrumAt) {
      triggerOrganicDrumPulse(
        this.ctx,
        this.graph.atmosphereBus,
        this.bank,
        now,
        drumMood,
        currentTimeSec * 7.3
      );
      this.nextDrumAt = now + (drumMood > 0.7 ? 0.72 : 0.96);
    }

    if (
      (behavior.lookHorizonBlend > 0.55 || behavior.observeWildlifeBlend > 0.5 || currentTimeSec < 0.7) &&
      now >= this.nextFluteAt
    ) {
      triggerBoneFluteSwell(
        this.ctx,
        this.graph.atmosphereBus,
        this.bank,
        now,
        currentTimeSec * 11.7,
        currentTimeSec < 0.7 ? 0.95 : 0.78
      );
      this.nextFluteAt = now + 7.5;
    }

    const bridgeNow = visual.blendAlpha > 0.08;
    if (bridgeNow && !this.lastBlendBridgeActive) {
      triggerTransitionAirBridge(
        this.ctx,
        this.graph.atmosphereBus,
        this.bank,
        now,
        currentTimeSec * 5.9
      );
    }
    this.lastBlendBridgeActive = bridgeNow;

    const wallMs = performance.now();
    if (wallMs - this.lastWallMs < 60) return;
    this.lastWallMs = wallMs;

    if (
      (behavior.restTreeBlend > 0.45 ||
        (behavior.crouchBlend > 0.45 &&
          (visual.surfaceKind === 'grass' || visual.surfaceKind === 'dirt'))) &&
      now >= this.nextForageAt
    ) {
      triggerForagePlantRustle(this.ctx, this.graph.foleyBus, this.bank, now, currentTimeSec * 17);
      this.nextForageAt = now + 2.4 + Math.random() * 1.2;
    }

    if (visual.campfireProximity > 0.08 && now >= this.nextFireCrackleAt) {
      triggerFireCrackle(
        this.ctx,
        this.graph.ambienceBus,
        this.bank,
        now,
        visual.campfireProximity,
        currentTimeSec * 29
      );
      this.nextFireCrackleAt = now + 0.16 + Math.random() * 0.48;
    }

    if (visual.caveResonance > 0.75 && now >= this.nextDripAt) {
      triggerCaveWaterDrip(this.ctx, this.graph.atmosphereBus, now, currentTimeSec * 19);
      this.nextDripAt = now + 2.5 + Math.random() * 2.5;
    }

    if (
      visual.birdsVisibleCount > 0 &&
      visual.activeScene.weather !== WeatherType.RAIN &&
      now >= this.nextBirdAt
    ) {
      triggerDistantBirdCall(
        this.ctx,
        this.graph.wildlifeBus,
        now,
        visual.primaryBiome,
        currentTimeSec * 11
      );
      this.nextBirdAt = now + 3.6 + Math.random() * 3.5;
    }

    // Synchronized megafauna trunk vocalizations (rumble, trumpet, snort)
    for (const w of visual.visibleWildlife) {
      if (
        isMegafaunaSpecies(w.species) &&
        w.vocalKind &&
        w.vocalKind !== 'none' &&
        w.vocalEventId
      ) {
        const lastId = this.seenVocalEvents.get(w.id) ?? 0;
        if (w.vocalEventId > lastId) {
          this.seenVocalEvents.set(w.id, w.vocalEventId);
          triggerMegafaunaVocalization(
            this.ctx,
            this.graph.wildlifeBus,
            this.bank,
            now,
            w.species,
            w.vocalKind,
            w.pan,
            w.proximity,
            currentTimeSec * 19.7 + w.vocalEventId
          );
        }
      }
    }

    if (visual.visibleWildlife.length > 0 && now >= this.nextWildlifeAt) {
      const pick =
        visual.visibleWildlife[Math.floor(Math.random() * visual.visibleWildlife.length)];
      if (pick) {
        triggerWildlifeCue(
          this.ctx,
          this.graph.wildlifeBus,
          this.bank,
          now,
          pick.species,
          pick.behavior,
          pick.pan,
          pick.proximity,
          currentTimeSec * 23,
          pick.vocalKind,
          pick.audioGroup
        );
      }
      this.nextWildlifeAt = now + 2.8 + Math.random() * 2.8;
    }
  }

  public dispose() {
    if (this.graph) {
      this.graph.cleanup();
      this.graph = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.bank = null;
  }
}
