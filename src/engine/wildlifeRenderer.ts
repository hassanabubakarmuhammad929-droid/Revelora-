import {
  CoatPattern,
  getSpeciesSpec,
  HornStyle,
  WildlifeSpecies,
  WildlifeSpeciesSpec,
} from './wildlifeCatalog';
import {
  BirdRenderState,
  drawRealisticBird,
  drawRealisticInsectOrSmallCreature,
  drawRealisticReptileOrAmphibian,
} from './microWildlifeRenderer';

export type { WildlifeSpecies } from './wildlifeCatalog';
export type { BirdRenderState } from './microWildlifeRenderer';

export type WildlifeBehavior =
  | 'walking'
  | 'grazing'
  | 'drinking'
  | 'resting'
  | 'alert';

export type ElephantTrunkGesture =
  | 'walk_swing'
  | 'sniff'
  | 'foraging'
  | 'reaching'
  | 'drinking'
  | 'trumpeting';

export interface WildlifeMotionOptions {
  strideCycle?: number;
  speedBlend?: number; // 0 = stationary, 1 = full gait stride
  trunkGesture?: ElephantTrunkGesture;
  trunkLift?: number; // -1 (ground/water) .. 0 (neutral hang) .. +1 (high reach/trumpet)
  trunkReach?: number; // 0..1 forward extension
  trunkCurl?: number; // -1..+1 tip curl
  earFlare?: number; // 0..1 ear fan intensity
  headLift?: number; // -1 (low) .. 0 (neutral) .. +1 (raised calling)
  vocalIntensity?: number; // 0..1 active vocalization pulse
  wingPhase?: number;
  glideFactor?: number;
  birdState?: BirdRenderState;
  isSubmerged?: boolean;
  isCanopy?: boolean;
  hopArc?: number;
  groupCount?: number;
}

export interface WildlifeLight {
  sunHighlight: string;
  sunDirX: number; // -1..+1
  shadowDirX: number;
  shadowLength: number;
  shadowOpacity: number;
  atmosphereFade: number; // 0..0.75 haze fade into skyHorizon
  skyHorizon: string;
}

const STANCE_FRAC = 0.66;

export function getWildlifeNormHeight(
  species: WildlifeSpecies,
  hasHornsOrAntlers = true
): number {
  const spec = getSpeciesSpec(species);
  if (!hasHornsOrAntlers && (species === 'deer' || spec.archetype === 'antelope')) {
    return Math.round(spec.normHeightPx * 0.82);
  }
  return spec.normHeightPx;
}

export function getWildlifeBaseStrideHalf(species: WildlifeSpecies): number {
  return getSpeciesSpec(species).strideHalfPx;
}

/**
 * Exact world pixels traveled per full 4-beat stride cycle so stance feet remain
 * locked to the ground (zero sliding) when strideCycle += dx / stridePxPerCycle.
 */
export function getWildlifeStridePxPerCycle(
  species: WildlifeSpecies,
  targetHeightPx: number,
  hasHornsOrAntlers = true
): number {
  const normH = getWildlifeNormHeight(species, hasHornsOrAntlers);
  const scale = targetHeightPx / Math.max(8, normH);
  const strideHalf = getWildlifeBaseStrideHalf(species);
  return ((2 * strideHalf) / STANCE_FRAC) * scale;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function lerpHex(hexA: string, hexB: string, t: number): string {
  const u = Math.max(0, Math.min(1, t));
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * u);
  const g = Math.round(g1 + (g2 - g1) * u);
  const b = Math.round(b1 + (b2 - b1) * u);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function atmoColor(hex: string, light: WildlifeLight): string {
  return lerpHex(hex, light.skyHorizon, light.atmosphereFade);
}

// 4-beat quadruped foot trajectory: stance sweeps flat along y = 0 (zero sliding when matched to walk speed)
function sampleQuadrupedFoot(
  phase01: number,
  strideHalf: number,
  liftH: number,
  motionBlend: number
): { x: number; y: number; footPitch: number } {
  const blend = Math.max(0, Math.min(1, motionBlend));
  if (blend <= 0.01) {
    return { x: 0, y: 0, footPitch: 0 };
  }
  const u = ((phase01 % 1) + 1) % 1;
  const effHalf = strideHalf * blend;
  const effLift = liftH * blend;
  if (u < STANCE_FRAC) {
    const s = u / STANCE_FRAC;
    const pushOff = s > 0.72 ? Math.pow((s - 0.72) / 0.28, 1.4) : 0;
    return {
      x: effHalf * (1 - 2 * s),
      y: -pushOff * effLift * 0.14,
      footPitch: -pushOff * 0.28,
    };
  }
  const sw = (u - STANCE_FRAC) / (1 - STANCE_FRAC);
  const swingEase = 0.5 - 0.5 * Math.cos(sw * Math.PI);
  return {
    x: effHalf * (-1 + 2 * swingEase),
    y: -Math.sin(Math.pow(sw, 0.86) * Math.PI) * effLift,
    footPitch: (sw - 0.45) * 0.55,
  };
}

function drawAnimalGroundShadow(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  facing: number,
  light: WildlifeLight
) {
  ctx.save();
  const dirLocal = light.shadowDirX * facing;
  const reach = dirLocal * rx * 0.42 * light.shadowLength;
  ctx.fillStyle = `rgba(14, 10, 8, ${(light.shadowOpacity * 0.72).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(
    reach,
    1.5,
    rx * (0.85 + light.shadowLength * 0.2),
    ry,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();
}

function drawTaperedAnimalBone(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  rA: number,
  rB: number,
  color: string
) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.max(0.001, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(ax + nx * rA, ay + ny * rA);
  ctx.lineTo(bx + nx * rB, by + ny * rB);
  ctx.arc(bx, by, rB, Math.atan2(ny, nx), Math.atan2(-ny, -nx), false);
  ctx.lineTo(ax - nx * rA, ay - ny * rA);
  ctx.arc(ax, ay, rA, Math.atan2(-ny, -nx), Math.atan2(ny, nx), false);
  ctx.closePath();
  ctx.fill();
}

// Draw 2-bone Law-of-Cosines articulated quadruped leg with tapered segments & articulated hoof/paw
function drawArticulatedLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  footX: number,
  footY: number,
  kneeForwardDir: number, // +1 for forelimb knee/stifle, -1 for hind hock
  upperW: number,
  lowerW: number,
  hoofW: number,
  coatColor: string,
  hoofColor: string,
  footPitch = 0
) {
  const ankleX = footX;
  const ankleY = footY - 1.25;
  const dx = ankleX - hipX;
  const dy = ankleY - hipY;
  const dist = Math.max(2.0, Math.hypot(dx, dy));

  // Analytical 2-bone IK bend modulated by limb heaviness (elephants flex subtly; antelopes/deer flex crisply)
  const flexScale = Math.min(1, Math.abs(kneeForwardDir) * 0.85 + 0.16);
  const restSpan = Math.max(dist * (1.03 + 0.09 * flexScale), Math.abs(ankleY - hipY) * 1.05);
  const l1 = restSpan * 0.52;
  const l2 = restSpan * 0.51;
  const clampedDist = Math.min(dist, (l1 + l2) * 0.992);
  const cosA = Math.max(-1, Math.min(1, (l1 * l1 + clampedDist * clampedDist - l2 * l2) / (2 * l1 * clampedDist)));
  const bendAngle = Math.acos(cosA);
  const baseAngle = Math.atan2(dy, dx);
  // In local facing-right screen space (+X right, +Y down): forelimb knee (+dir) bends forward (+X => negative angle when going +Y down)
  const dirSign = kneeForwardDir >= 0 ? -1 : 1;
  const kneeAngle = baseAngle + dirSign * bendAngle;

  const mx = hipX + Math.cos(kneeAngle) * l1;
  const my = hipY + Math.sin(kneeAngle) * l1;

  ctx.save();
  // Tapered upper thigh/shoulder muscle -> knee/hock joint -> slender lower cannon bone -> fetlock
  const rHip = Math.max(0.9, upperW * 0.56);
  const rJoint = Math.max(0.65, (upperW * 0.25 + lowerW * 0.45));
  const rAnkle = Math.max(0.5, lowerW * 0.36);

  drawTaperedAnimalBone(ctx, hipX, hipY, mx, my, rHip, rJoint, coatColor);
  drawTaperedAnimalBone(ctx, mx, my, ankleX, ankleY, rJoint * 0.95, rAnkle, coatColor);

  // Articulated hoof / paw tilted during swing phase
  ctx.save();
  ctx.translate(footX + 0.55, footY - 0.75);
  ctx.rotate(footPitch);
  ctx.fillStyle = hoofColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, hoofW, 1.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawArticulatedTrunk(
  ctx: CanvasRenderingContext2D,
  opts: {
    rootX: number;
    rootY: number;
    mouthX: number;
    mouthY: number;
    behavior: WildlifeBehavior;
    timeSec: number;
    walkPhase: number;
    speedBlend: number;
    baseWidth: number;
    tipWidth: number;
    coatMid: string;
    coatDark: string;
    motion?: WildlifeMotionOptions;
  }
) {
  const {
    rootX,
    rootY,
    mouthX,
    mouthY,
    behavior,
    timeSec,
    walkPhase,
    speedBlend,
    baseWidth,
    tipWidth,
    coatMid,
    coatDark,
    motion,
  } = opts;

  const gesture: ElephantTrunkGesture =
    motion?.trunkGesture ??
    (behavior === 'drinking'
      ? 'drinking'
      : behavior === 'grazing'
        ? 'foraging'
        : behavior === 'alert'
          ? 'sniff'
          : 'walk_swing');

  const slowWave =
    Math.sin(timeSec * 0.92 + rootX * 0.05) * 0.7 +
    Math.sin(timeSec * 1.49 + 0.8) * 0.3;
  const tipWave =
    Math.sin(timeSec * 1.95 + 0.4) * 0.65 +
    Math.sin(timeSec * 3.17 + 1.9) * 0.35;

  const defaultLift =
    gesture === 'trumpeting'
      ? 0.92
      : gesture === 'reaching'
        ? 0.78
        : gesture === 'sniff'
          ? 0.36 + slowWave * 0.14
          : gesture === 'foraging' || gesture === 'drinking'
            ? -0.82
            : -0.05 + slowWave * 0.12;

  const trunkLift = Math.max(-1, Math.min(1, motion?.trunkLift ?? defaultLift));
  const trunkReach = Math.max(
    0,
    Math.min(
      1,
      motion?.trunkReach ??
        (gesture === 'reaching' || gesture === 'sniff' || gesture === 'trumpeting'
          ? 0.75
          : 0.35)
    )
  );
  const trunkCurl = motion?.trunkCurl ?? tipWave * 0.55;
  const vocal = motion?.vocalIntensity ?? (gesture === 'trumpeting' ? 0.65 : 0);

  const strideSwing =
    Math.sin(walkPhase * Math.PI * 2 - 0.25) * 3.4 * speedBlend +
    slowWave * 1.9;
  const tremor = vocal > 0.05 ? Math.sin(timeSec * 22) * 0.75 * vocal : 0;

  const p0 = { x: rootX, y: rootY };
  let p1: { x: number; y: number };
  let p2: { x: number; y: number };
  let p3: { x: number; y: number };

  if (trunkLift > 0.08) {
    // Raised trunk pose: sniffing wind, reaching for canopy, or trumpeting S-curve
    const lift = trunkLift;
    p1 = {
      x: rootX + 6.5 + trunkReach * 5.0 + strideSwing * 0.18,
      y: rootY + 5.5 - lift * 10.5,
    };
    p2 = {
      x: rootX + 11.5 + trunkReach * 8.0 + slowWave * 1.6,
      y: rootY + 1.0 - lift * 21.5,
    };
    p3 = {
      x: rootX + 9.5 + trunkReach * 10.5 - lift * 4.5 + tipWave * 1.5 + tremor,
      y: rootY - 2.0 - lift * 27.0 + slowWave * 1.4,
    };
  } else {
    // Lowered / neutral hanging trunk smoothly interpolated toward ground/water
    const low = Math.max(0, -trunkLift);
    const groundTargetY = gesture === 'drinking' ? 1.2 : -2.2;
    const neutralTipY = rootY + 23.0;
    const targetTipY = neutralTipY + (groundTargetY - neutralTipY) * low;
    const sweep =
      (gesture === 'foraging' ? Math.sin(timeSec * 1.85) * 3.6 : strideSwing) *
      (1 - low * 0.35);

    p1 = {
      x: rootX + 5.5 + trunkReach * 4.5 + sweep * 0.32,
      y: rootY + 10.5 + (1 - low) * 1.5,
    };
    p2 = {
      x: rootX + 5.0 + trunkReach * 6.5 + sweep * 0.7,
      y: rootY + 18.5 + (targetTipY - (rootY + 22)) * 0.55,
    };
    p3 = {
      x: rootX + 3.0 + trunkReach * 9.5 + sweep + tipWave * 1.1,
      y: targetTipY,
    };
  }

  // Natural feeding / drinking tuck-to-mouth cycle when foraging or drinking
  if (gesture === 'foraging' || gesture === 'drinking') {
    const cycle = Math.pow(Math.max(0, 0.5 - 0.5 * Math.cos(timeSec * 1.25)), 2.4);
    const tuckWeight = cycle * Math.max(0, Math.min(1, -trunkLift * 1.15));
    if (tuckWeight > 0.01) {
      const m1 = { x: rootX + 9.0, y: rootY + 10.0 };
      const m2 = { x: rootX + 5.5, y: rootY + 17.0 };
      const m3 = { x: mouthX, y: mouthY };
      p1 = {
        x: p1.x + (m1.x - p1.x) * tuckWeight,
        y: p1.y + (m1.y - p1.y) * tuckWeight,
      };
      p2 = {
        x: p2.x + (m2.x - p2.x) * tuckWeight,
        y: p2.y + (m2.y - p2.y) * tuckWeight,
      };
      p3 = {
        x: p3.x + (m3.x - p3.x) * tuckWeight,
        y: p3.y + (m3.y - p3.y) * tuckWeight,
      };
    }
  }

  // Sample cubic Bezier spline into a smooth tapered polygon
  const steps = 12;
  const centerPts: { x: number; y: number }[] = [];
  const leftPts: { x: number; y: number }[] = [];
  const rightPts: { x: number; y: number }[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const px =
      mt * mt * mt * p0.x +
      3 * mt * mt * t * p1.x +
      3 * mt * t * t * p2.x +
      t * t * t * p3.x;
    const py =
      mt * mt * mt * p0.y +
      3 * mt * mt * t * p1.y +
      3 * mt * t * t * p2.y +
      t * t * t * p3.y;

    const dx =
      3 * mt * mt * (p1.x - p0.x) +
      6 * mt * t * (p2.x - p1.x) +
      3 * t * t * (p3.x - p2.x);
    const dy =
      3 * mt * mt * (p1.y - p0.y) +
      6 * mt * t * (p2.y - p1.y) +
      3 * t * t * (p3.y - p2.y);
    const len = Math.max(0.001, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    const hw = (baseWidth * (1 - t * 0.82) + tipWidth * (t * 0.82)) * 0.5;

    centerPts.push({ x: px, y: py });
    leftPts.push({ x: px + nx * hw, y: py + ny * hw });
    rightPts.push({ x: px - nx * hw, y: py - ny * hw });
  }

  ctx.save();
  ctx.fillStyle = coatMid;
  ctx.beginPath();
  ctx.moveTo(leftPts[0].x, leftPts[0].y);
  for (let i = 1; i <= steps; i++) {
    ctx.lineTo(leftPts[i].x, leftPts[i].y);
  }
  for (let i = steps; i >= 0; i--) {
    ctx.lineTo(rightPts[i].x, rightPts[i].y);
  }
  ctx.closePath();
  ctx.fill();

  // Prehensile tip curl finger
  const last = centerPts[steps];
  const prev = centerPts[steps - 1];
  const tipAngle = Math.atan2(last.y - prev.y, last.x - prev.x) + trunkCurl * 0.75;
  const tipHookX = last.x + Math.cos(tipAngle) * 2.1;
  const tipHookY = last.y + Math.sin(tipAngle) * 2.1;
  ctx.strokeStyle = coatMid;
  ctx.lineWidth = tipWidth * 0.95;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(last.x, last.y);
  ctx.lineTo(tipHookX, tipHookY);
  ctx.stroke();

  // Subtle underside shadow & wrinkle creases
  ctx.strokeStyle = coatDark;
  ctx.globalAlpha = 0.36;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(rightPts[1].x, rightPts[1].y);
  for (let i = 2; i <= steps; i++) {
    ctx.lineTo(rightPts[i].x, rightPts[i].y);
  }
  ctx.stroke();

  ctx.lineWidth = 0.65;
  for (const idx of [3, 5, 7]) {
    ctx.beginPath();
    ctx.moveTo(
      centerPts[idx].x * 0.65 + leftPts[idx].x * 0.35,
      centerPts[idx].y * 0.65 + leftPts[idx].y * 0.35
    );
    ctx.lineTo(
      centerPts[idx].x * 0.3 + rightPts[idx].x * 0.7,
      centerPts[idx].y * 0.3 + rightPts[idx].y * 0.7
    );
    ctx.stroke();
  }
  ctx.restore();
}

export function drawRealisticMammoth(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  behavior: WildlifeBehavior,
  timeSec: number,
  light: WildlifeLight,
  motion?: WildlifeMotionOptions
) {
  // Normalized unit height = 64px at crown
  const s = targetHeightPx / 64;
  const speedBlend = motion?.speedBlend ?? (behavior === 'walking' ? 1 : 0);
  const isMoving = speedBlend > 0.02;
  const walkPhase = motion?.strideCycle ?? timeSec * 0.42;

  const coatDark = atmoColor('#3A2519', light);
  const coatMid = atmoColor('#523524', light);
  const coatLit = atmoColor(lerpHex('#754E35', light.sunHighlight, 0.25), light);
  const tuskCol = atmoColor('#EDE2CA', light);
  const footCol = atmoColor('#261811', light);

  const lf = sampleQuadrupedFoot(walkPhase + 0.0, 5.5, 3.2, speedBlend);
  const rh = sampleQuadrupedFoot(walkPhase + 0.25, 5.5, 3.0, speedBlend);
  const rf = sampleQuadrupedFoot(walkPhase + 0.5, 5.5, 3.2, speedBlend);
  const lh = sampleQuadrupedFoot(walkPhase + 0.75, 5.5, 3.0, speedBlend);

  const breath = (Math.sin(timeSec * 0.95 + x * 0.01) * 0.72 + Math.sin(timeSec * 1.62) * 0.28) * 0.55;
  const bodyBob =
    (isMoving ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 1.05 * speedBlend : 0) +
    breath * 0.35;
  const headLift = motion?.headLift ?? (behavior === 'grazing' ? -0.45 : 0);
  const grazeDrop = Math.max(0, -headLift) * 4.5 - Math.max(0, headLift) * 2.2;
  const headNod =
    behavior === 'grazing'
      ? Math.sin(timeSec * 1.45 + x * 0.01) * 0.95 + Math.sin(timeSec * 2.6) * 0.42
      : Math.sin(timeSec * 0.95 + 0.6) * 0.52 + Math.sin(timeSec * 1.73) * 0.22;
  const tailSway =
    Math.sin(timeSec * 1.75 + x * 0.02) * 1.6 +
    Math.sin(timeSec * 3.85 + 1.1) * 0.65;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  drawAnimalGroundShadow(ctx, 34, 4.6, facing, light);

  // Far legs (darker shaded)
  drawArticulatedLeg(ctx, -20, -24 - bodyBob, -21 + lh.x, lh.y, -0.4, 7.2, 6.2, 4.2, coatDark, footCol);
  drawArticulatedLeg(ctx, 13, -24 - bodyBob, 14 + lf.x, lf.y, 0.4, 7.8, 6.6, 4.5, coatDark, footCol);

  // Sloping shaggy body with high shoulder & domed cranium
  ctx.fillStyle = coatMid;
  ctx.beginPath();
  ctx.moveTo(-30, -20 - bodyBob);
  ctx.quadraticCurveTo(-32, -40 - bodyBob, -18, -46 - bodyBob);
  // Characteristic mammoth sloped spine rising to high shoulder hump
  ctx.quadraticCurveTo(-2, -52 - bodyBob, 13, -57 - bodyBob);
  // High domed mammoth cranium
  ctx.quadraticCurveTo(23, -65 - bodyBob + grazeDrop * 0.3, 32, -54 - bodyBob + grazeDrop * 0.6);
  // Brow & trunk root
  ctx.quadraticCurveTo(37, -45 - bodyBob + grazeDrop, 34, -32 - bodyBob + grazeDrop);
  // Belly shaggy skirt
  ctx.lineTo(22, -22 - bodyBob);
  ctx.quadraticCurveTo(2, -16 - bodyBob, -18, -19 - bodyBob);
  ctx.quadraticCurveTo(-27, -18 - bodyBob, -30, -20 - bodyBob);
  ctx.closePath();
  ctx.fill();

  // Sunlit shaggy dorsal ridge highlight
  ctx.fillStyle = coatLit;
  ctx.beginPath();
  ctx.moveTo(-22, -43 - bodyBob);
  ctx.quadraticCurveTo(0, -51 - bodyBob, 14, -56 - bodyBob);
  ctx.quadraticCurveTo(24, -63 - bodyBob + grazeDrop * 0.25, 30, -54 - bodyBob + grazeDrop * 0.5);
  ctx.quadraticCurveTo(18, -50 - bodyBob, 2, -43 - bodyBob);
  ctx.quadraticCurveTo(-12, -39 - bodyBob, -22, -43 - bodyBob);
  ctx.closePath();
  ctx.fill();

  // Shaggy underbelly fur tufts
  ctx.fillStyle = coatDark;
  for (let f = -20; f <= 16; f += 6) {
    ctx.beginPath();
    ctx.moveTo(f - 3, -20 - bodyBob);
    ctx.lineTo(f, -13 - bodyBob);
    ctx.lineTo(f + 3, -20 - bodyBob);
    ctx.fill();
  }

  // Articulated muscular trunk with expressive gesture & prehensile curl
  drawArticulatedTrunk(ctx, {
    rootX: 33,
    rootY: -40 - bodyBob + grazeDrop * 0.7 + headNod,
    mouthX: 25.5,
    mouthY: -28 - bodyBob + grazeDrop * 0.4,
    behavior,
    timeSec,
    walkPhase,
    speedBlend,
    baseWidth: 5.2,
    tipWidth: 2.3,
    coatMid,
    coatDark,
    motion,
  });

  // Long curving ivory tusks
  ctx.strokeStyle = tuskCol;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(28, -36 - bodyBob + grazeDrop * 0.7 + headNod);
  ctx.quadraticCurveTo(49, -24 + grazeDrop * 0.3, 52, -41 + grazeDrop * 0.2);
  ctx.stroke();
  ctx.lineWidth = 2.1;
  ctx.globalAlpha = 0.78;
  ctx.beginPath();
  ctx.moveTo(31, -35 - bodyBob + grazeDrop * 0.7 + headNod);
  ctx.quadraticCurveTo(51, -22 + grazeDrop * 0.3, 54, -38 + grazeDrop * 0.2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Small ear & eye
  const mammothEarTw = Math.sin(timeSec * 1.9 + x * 0.02) * 0.14 + (motion?.earFlare ?? 0) * 0.22;
  ctx.fillStyle = coatDark;
  ctx.beginPath();
  ctx.ellipse(21, -46 - bodyBob + grazeDrop * 0.4, 3.2, 5.2, 0.2 - mammothEarTw, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#140F0C';
  ctx.beginPath();
  ctx.arc(28.5, -49 - bodyBob + grazeDrop * 0.5 + headNod * 0.4, 1.1, 0, Math.PI * 2);
  ctx.fill();

  // Short tufted tail with gentle living swish
  ctx.strokeStyle = coatDark;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-29, -31 - bodyBob);
  ctx.quadraticCurveTo(-34 + tailSway * 0.5, -24 - bodyBob, -32 + tailSway, -16 - bodyBob);
  ctx.stroke();

  // Near legs (lit coat)
  drawArticulatedLeg(ctx, -16, -24 - bodyBob, -17 + rh.x, rh.y, -0.4, 7.6, 6.4, 4.4, coatMid, footCol);
  drawArticulatedLeg(ctx, 17, -24 - bodyBob, 18 + rf.x, rf.y, 0.4, 8.2, 6.8, 4.7, coatMid, footCol);

  ctx.restore();
}

export function drawRealisticSteppeBison(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  behavior: WildlifeBehavior,
  timeSec: number,
  light: WildlifeLight,
  motion?: WildlifeMotionOptions
) {
  // Normalized shoulder crown = 44px
  const s = targetHeightPx / 44;
  const speedBlend = motion?.speedBlend ?? (behavior === 'walking' ? 1 : 0);
  const isMoving = speedBlend > 0.02;
  const isGrazing = behavior === 'grazing' || behavior === 'drinking';
  const walkPhase = motion?.strideCycle ?? timeSec * 0.55;

  const capeDark = atmoColor('#2F1E14', light);
  const hideMid = atmoColor('#543826', light);
  const hideLit = atmoColor(lerpHex('#795439', light.sunHighlight, 0.28), light);
  const hornCol = atmoColor('#D4C9B2', light);
  const hoofCol = atmoColor('#1B130E', light);

  const lf = sampleQuadrupedFoot(walkPhase + 0.0, 4.5, 2.6, speedBlend);
  const rh = sampleQuadrupedFoot(walkPhase + 0.25, 4.5, 2.5, speedBlend);
  const rf = sampleQuadrupedFoot(walkPhase + 0.5, 4.5, 2.6, speedBlend);
  const lh = sampleQuadrupedFoot(walkPhase + 0.75, 4.5, 2.5, speedBlend);

  const bob = isMoving ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 0.85 * speedBlend : 0;
  const headDrop = isGrazing
    ? 12 + Math.sin(timeSec * 1.85 + x * 0.01) * 0.9 + Math.sin(timeSec * 3.4) * 0.45
    : Math.sin(timeSec * 1.15 + x * 0.01) * 0.55 + Math.sin(timeSec * 2.05) * 0.25;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  drawAnimalGroundShadow(ctx, 27, 3.8, facing, light);

  // Far legs
  drawArticulatedLeg(ctx, -18, -16 - bob, -19 + lh.x, lh.y, -0.7, 4.2, 2.4, 2.2, capeDark, hoofCol);
  drawArticulatedLeg(ctx, 11, -17 - bob, 12 + lf.x, lf.y, 0.6, 5.2, 2.6, 2.3, capeDark, hoofCol);

  // Hindquarters (sleeker coat)
  ctx.fillStyle = hideMid;
  ctx.beginPath();
  ctx.moveTo(-24, -17 - bob);
  ctx.quadraticCurveTo(-23, -32 - bob, -10, -33 - bob);
  ctx.lineTo(4, -36 - bob);
  ctx.lineTo(4, -15 - bob);
  ctx.quadraticCurveTo(-12, -14 - bob, -24, -17 - bob);
  ctx.closePath();
  ctx.fill();

  // Massive muscular forequarters & thoracic hump
  ctx.fillStyle = capeDark;
  ctx.beginPath();
  ctx.moveTo(-2, -33 - bob);
  ctx.quadraticCurveTo(8, -45 - bob, 20, -39 - bob);
  ctx.quadraticCurveTo(26, -34 - bob + headDrop * 0.4, 26, -24 - bob + headDrop * 0.6);
  // Shaggy bearded brisket
  ctx.lineTo(19, -11 - bob + headDrop * 0.2);
  ctx.quadraticCurveTo(10, -10 - bob, 2, -14 - bob);
  ctx.closePath();
  ctx.fill();

  // Sunlit hump crest highlight
  ctx.fillStyle = hideLit;
  ctx.beginPath();
  ctx.moveTo(-14, -32 - bob);
  ctx.quadraticCurveTo(6, -44 - bob, 19, -38 - bob);
  ctx.quadraticCurveTo(6, -35 - bob, -14, -30 - bob);
  ctx.closePath();
  ctx.fill();

  // Heavy bearded bison head
  ctx.fillStyle = capeDark;
  ctx.beginPath();
  ctx.moveTo(18, -36 - bob + headDrop * 0.45);
  ctx.quadraticCurveTo(29, -35 - bob + headDrop * 0.7, 32, -24 - bob + headDrop);
  ctx.quadraticCurveTo(29, -16 - bob + headDrop, 21, -17 - bob + headDrop * 0.7);
  ctx.closePath();
  ctx.fill();

  // Curved horns & eye
  ctx.strokeStyle = hornCol;
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(24, -32 - bob + headDrop * 0.6);
  ctx.quadraticCurveTo(29, -39 - bob + headDrop * 0.6, 23, -41 - bob + headDrop * 0.5);
  ctx.stroke();

  ctx.fillStyle = '#120D0A';
  ctx.beginPath();
  ctx.arc(26.5, -28 - bob + headDrop * 0.75, 0.95, 0, Math.PI * 2);
  ctx.fill();

  // Tail
  ctx.strokeStyle = capeDark;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-23, -27 - bob);
  ctx.quadraticCurveTo(-28, -22 - bob, -26, -15 - bob);
  ctx.stroke();

  // Near legs
  drawArticulatedLeg(ctx, -14, -16 - bob, -15 + rh.x, rh.y, -0.7, 4.5, 2.5, 2.3, hideMid, hoofCol);
  drawArticulatedLeg(ctx, 14, -17 - bob, 15 + rf.x, rf.y, 0.6, 5.4, 2.7, 2.4, capeDark, hoofCol);

  ctx.restore();
}

export function drawRealisticDeer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  hasAntlers: boolean,
  behavior: WildlifeBehavior,
  timeSec: number,
  light: WildlifeLight,
  coatVariant = 0.5,
  motion?: WildlifeMotionOptions
) {
  // Normalized shoulder-to-antler crown ~46px (stag) or 38px (hind/fawn)
  const normH = hasAntlers ? 46 : 38;
  const s = targetHeightPx / normH;
  const isResting = behavior === 'resting';
  const speedBlend = isResting ? 0 : (motion?.speedBlend ?? (behavior === 'walking' ? 1 : 0));
  const isMoving = speedBlend > 0.02;
  const isGrazing = behavior === 'grazing' || behavior === 'drinking';
  const walkPhase = motion?.strideCycle ?? (timeSec * 0.68 + coatVariant * 2.1);

  const baseCoat = coatVariant > 0.5 ? '#875736' : '#764B30';
  const coatDark = atmoColor('#52321E', light);
  const coatMid = atmoColor(baseCoat, light);
  const coatLit = atmoColor(lerpHex('#AF764B', light.sunHighlight, 0.28), light);
  const bellyCol = atmoColor('#D9C6AC', light);
  const antlerCol = atmoColor('#CDBB9E', light);
  const hoofCol = atmoColor('#1F1611', light);

  const lf = sampleQuadrupedFoot(walkPhase + 0.0, 4.4, 3.0, speedBlend);
  const rh = sampleQuadrupedFoot(walkPhase + 0.25, 4.4, 2.8, speedBlend);
  const rf = sampleQuadrupedFoot(walkPhase + 0.5, 4.4, 3.0, speedBlend);
  const lh = sampleQuadrupedFoot(walkPhase + 0.75, 4.4, 2.8, speedBlend);

  const bob = isMoving ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 0.85 * speedBlend : 0;
  const bodyDropY = isResting ? 15.5 : -bob;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  drawAnimalGroundShadow(ctx, isResting ? 17 : 18, 2.8, facing, light);

  if (!isResting) {
    // Far articulated slender deer legs (hind hock bends backward, fore knee slight forward)
    drawArticulatedLeg(ctx, -11, -18 + bodyDropY, -12 + lh.x, lh.y, -1.1, 2.9, 1.55, 1.4, coatDark, hoofCol);
    drawArticulatedLeg(ctx, 8, -18 + bodyDropY, 9 + lf.x, lf.y, 0.6, 2.8, 1.55, 1.4, coatDark, hoofCol);
  } else {
    // Folded tucked legs resting cleanly in grass
    ctx.strokeStyle = coatDark;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(-4, -1);
    ctx.lineTo(-12, -0.5);
    ctx.moveTo(8, -4);
    ctx.lineTo(15, -1);
    ctx.lineTo(9, -0.5);
    ctx.stroke();
  }

  // Slender athletic torso (withers, back, haunch)
  const torsoY = bodyDropY;
  ctx.fillStyle = coatMid;
  ctx.beginPath();
  ctx.moveTo(-14, -18 + torsoY);
  ctx.quadraticCurveTo(-15, -28 + torsoY, -4, -27 + torsoY);
  ctx.quadraticCurveTo(5, -29 + torsoY, 12, -26 + torsoY);
  ctx.quadraticCurveTo(16, -21 + torsoY, 12, -16 + torsoY);
  ctx.quadraticCurveTo(0, -14 + torsoY, -14, -18 + torsoY);
  ctx.closePath();
  ctx.fill();

  // Pale underbelly & rump patch
  ctx.fillStyle = bellyCol;
  ctx.beginPath();
  ctx.ellipse(0, -16.5 + torsoY, 9, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-13.8, -22 + torsoY, 2.2, 4.2, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Sunlit dorsal muscle highlight
  ctx.fillStyle = coatLit;
  ctx.beginPath();
  ctx.ellipse(0, -25.5 + torsoY, 10, 2.5, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // Articulated neck & head posture
  const headTwitch =
    behavior === 'alert'
      ? Math.sin(timeSec * 2.4 + coatVariant * 4) * 0.45 + Math.sin(timeSec * 5.1) * 0.22
      : Math.sin(timeSec * 1.35 + coatVariant * 3) * 0.65 + Math.sin(timeSec * 2.27) * 0.3;
  const neckBaseX = 10;
  const neckBaseY = -23 + torsoY;
  let headX = 17;
  let headY = -36 + torsoY + headTwitch;
  let headAngle = 0.08;

  if (isGrazing) {
    const chew = Math.sin(timeSec * 2.35 + coatVariant * 5) * 0.8 + Math.sin(timeSec * 4.7) * 0.35;
    headX = 23;
    headY = behavior === 'drinking' ? 1.0 + chew * 0.4 : -3.5 + chew;
    headAngle = 0.92;
  }

  // Neck
  ctx.fillStyle = coatMid;
  ctx.beginPath();
  ctx.moveTo(neckBaseX - 3, neckBaseY - 3);
  ctx.lineTo(headX - 2, headY - 1);
  ctx.lineTo(headX + 2, headY + 3);
  ctx.lineTo(neckBaseX + 3.5, neckBaseY + 5);
  ctx.closePath();
  ctx.fill();

  // Head & tapered muzzle
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(headAngle);

  ctx.fillStyle = coatMid;
  ctx.beginPath();
  ctx.ellipse(3, 0, 5.4, 2.8, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Dark moist nose tip & eye
  ctx.fillStyle = '#18110D';
  ctx.beginPath();
  ctx.arc(8.1, 0.8, 0.95, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(2.6, -0.8, 0.85, 0, Math.PI * 2);
  ctx.fill();

  // Expressive ears
  const earTwitch = Math.sin(timeSec * 3.8 + coatVariant * 9) * 0.12;
  ctx.fillStyle = coatDark;
  ctx.beginPath();
  ctx.ellipse(-1.4, -3.5, 1.4, 3.6, -0.35 + earTwitch, 0, Math.PI * 2);
  ctx.fill();

  // Branching antlers (stags / caribou)
  if (hasAntlers) {
    ctx.strokeStyle = antlerCol;
    ctx.lineWidth = 1.45;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-0.5, -2.2);
    ctx.quadraticCurveTo(-2, -10, -5, -14);
    ctx.moveTo(-2, -7);
    ctx.lineTo(3, -10.5);
    ctx.moveTo(-3.5, -10.5);
    ctx.lineTo(0.5, -14.5);
    ctx.stroke();
  }
  ctx.restore();

  if (!isResting) {
    // Near articulated legs
    drawArticulatedLeg(ctx, -9, -18 + bodyDropY, -10 + rh.x, rh.y, -1.1, 3.1, 1.65, 1.45, coatMid, hoofCol);
    drawArticulatedLeg(ctx, 10, -18 + bodyDropY, 11 + rf.x, rf.y, 0.6, 3.0, 1.65, 1.45, coatMid, hoofCol);
  }

  ctx.restore();
}

export function drawRealisticWolf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  behavior: WildlifeBehavior,
  timeSec: number,
  light: WildlifeLight,
  motion?: WildlifeMotionOptions
) {
  const s = targetHeightPx / 25;
  const speedBlend = motion?.speedBlend ?? (behavior === 'walking' ? 1 : 0);
  const isMoving = speedBlend > 0.02;
  const walkPhase = motion?.strideCycle ?? timeSec * 0.82;

  const furDark = atmoColor('#3F3D3B', light);
  const furMid = atmoColor('#66625B', light);
  const furRuff = atmoColor(lerpHex('#9C9488', light.sunHighlight, 0.2), light);
  const pawCol = atmoColor('#262321', light);

  const lf = sampleQuadrupedFoot(walkPhase + 0.0, 3.5, 2.2, speedBlend);
  const rh = sampleQuadrupedFoot(walkPhase + 0.25, 3.5, 2.0, speedBlend);
  const rf = sampleQuadrupedFoot(walkPhase + 0.5, 3.5, 2.2, speedBlend);
  const lh = sampleQuadrupedFoot(walkPhase + 0.75, 3.5, 2.0, speedBlend);

  const bob = isMoving ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 0.7 * speedBlend : 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  drawAnimalGroundShadow(ctx, 15, 2.2, facing, light);

  drawArticulatedLeg(ctx, -9, -11 - bob, -10 + lh.x, lh.y, -0.9, 2.4, 1.5, 1.4, furDark, pawCol);
  drawArticulatedLeg(ctx, 7, -11 - bob, 8 + lf.x, lf.y, 0.5, 2.3, 1.5, 1.4, furDark, pawCol);

  // Lean wolf body + thick shoulder ruff
  ctx.fillStyle = furMid;
  ctx.beginPath();
  ctx.ellipse(-1, -13 - bob, 11.5, 4.4, -0.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = furRuff;
  ctx.beginPath();
  ctx.ellipse(6.5, -14 - bob, 5.2, 4.8, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Head, pointed ears, snout & amber eye
  const headDrop = behavior === 'alert' ? -1.5 : Math.sin(timeSec * 1.9) * 0.5;
  ctx.fillStyle = furMid;
  ctx.beginPath();
  ctx.moveTo(8, -16 - bob + headDrop);
  ctx.lineTo(13, -22 - bob + headDrop);
  ctx.lineTo(15, -26 - bob + headDrop);
  ctx.lineTo(17, -21.5 - bob + headDrop);
  ctx.lineTo(24, -19.5 - bob + headDrop);
  ctx.lineTo(22.5, -17 - bob + headDrop);
  ctx.lineTo(12, -12.5 - bob + headDrop);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#D99B38';
  ctx.beginPath();
  ctx.arc(16.2, -19.8 - bob + headDrop, 0.75, 0, Math.PI * 2);
  ctx.fill();

  // Bushy tail
  ctx.fillStyle = furDark;
  ctx.beginPath();
  ctx.moveTo(-11, -14.5 - bob);
  ctx.quadraticCurveTo(-20, -10 - bob, -22, -4.5);
  ctx.quadraticCurveTo(-18, -3.5, -15, -8 - bob);
  ctx.closePath();
  ctx.fill();

  drawArticulatedLeg(ctx, -7, -11 - bob, -8 + rh.x, rh.y, -0.9, 2.5, 1.55, 1.5, furMid, pawCol);
  drawArticulatedLeg(ctx, 9, -11 - bob, 10 + rf.x, rf.y, 0.5, 2.4, 1.55, 1.5, furMid, pawCol);

  ctx.restore();
}

export function drawRealisticElephant(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  behavior: WildlifeBehavior,
  timeSec: number,
  light: WildlifeLight,
  motion?: WildlifeMotionOptions,
  spec?: WildlifeSpeciesSpec
) {
  const normH = spec?.normHeightPx ?? 60;
  const s = targetHeightPx / normH;
  const speedBlend = motion?.speedBlend ?? (behavior === 'walking' ? 1 : 0);
  const isMoving = speedBlend > 0.02;
  const walkPhase = motion?.strideCycle ?? timeSec * 0.36;

  const hideDark = atmoColor(spec?.coatDark ?? '#433F3D', light);
  const hideMid = atmoColor(spec?.coatMain ?? '#625B56', light);
  const hideLit = atmoColor(lerpHex(spec?.coatLight ?? '#877D74', light.sunHighlight, 0.24), light);
  const tuskCol = atmoColor(spec?.accentColor ?? '#EFE4CD', light);
  const nailCol = atmoColor('#2B2623', light);

  const lf = sampleQuadrupedFoot(walkPhase + 0.0, spec?.strideHalfPx ?? 5.2, 2.6, speedBlend);
  const rh = sampleQuadrupedFoot(walkPhase + 0.25, spec?.strideHalfPx ?? 5.2, 2.4, speedBlend);
  const rf = sampleQuadrupedFoot(walkPhase + 0.5, spec?.strideHalfPx ?? 5.2, 2.6, speedBlend);
  const lh = sampleQuadrupedFoot(walkPhase + 0.75, spec?.strideHalfPx ?? 5.2, 2.4, speedBlend);

  const breath = (Math.sin(timeSec * 0.95 + x * 0.01) * 0.72 + Math.sin(timeSec * 1.58) * 0.28) * 0.55;
  const bob =
    (isMoving ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 0.9 * speedBlend : 0) +
    breath * 0.36;
  const strideRock = isMoving ? Math.sin(walkPhase * Math.PI * 2 + 0.5) * 0.016 * speedBlend : 0;
  const earFlare = motion?.earFlare ?? (behavior === 'alert' ? 0.38 : 0.12);
  const earScale = spec?.id === 'forest_elephant' ? 0.78 : spec?.id === 'deinotherium' ? 0.72 : 1.0;
  const earWave =
    Math.sin(timeSec * 1.15 + x * 0.01) * 0.72 +
    Math.sin(timeSec * 2.58 + 0.9) * 0.28;
  const earFan =
    earWave * (1.7 + earFlare * 2.3) + earFlare * 3.8;
  const headLift = motion?.headLift ?? (behavior === 'grazing' ? -0.35 : 0);
  const headOffsetY =
    -headLift * 2.4 +
    (Math.sin(timeSec * 0.95 + x * 0.015) * 0.32 + Math.sin(timeSec * 1.72) * 0.14) +
    (isMoving ? Math.sin(walkPhase * Math.PI * 2 - 0.4) * 0.65 * speedBlend : 0);
  const tailSway =
    Math.sin(timeSec * 1.85 + x * 0.03) * 1.9 + Math.sin(timeSec * 4.35 + 0.8) * 0.75;
  const isDeinotherium = spec?.id === 'deinotherium' || spec?.hornStyle === 'tusks_down';
  const isStraightTusk = spec?.hornStyle === 'tusks_straight';

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  drawAnimalGroundShadow(ctx, 32, 4.4, facing, light);
  ctx.rotate(strideRock);

  // Far pillar legs
  drawArticulatedLeg(ctx, -19, -25 - bob, -20 + lh.x, lh.y, -0.25, 7.6, 6.8, 4.4, hideDark, nailCol, lh.footPitch);
  drawArticulatedLeg(ctx, 13, -25 - bob, 14 + lf.x, lf.y, 0.25, 8.0, 7.0, 4.6, hideDark, nailCol, lf.footPitch);

  // Broad arched elephant back & hindquarters (Deinotherium shows flatter skull & taller shoulders)
  ctx.fillStyle = hideMid;
  ctx.beginPath();
  ctx.moveTo(-29, -23 - bob);
  ctx.quadraticCurveTo(-30, -45 - bob, -15, -50 - bob);
  ctx.quadraticCurveTo(2, (isDeinotherium ? -57 : -55) - bob - breath * 0.4, 18, (isDeinotherium ? -54 : -51) - bob);
  ctx.quadraticCurveTo(28, (isDeinotherium ? -52 : -56) - bob + headOffsetY * 0.6, 33, -44 - bob + headOffsetY);
  ctx.quadraticCurveTo(35, -34 - bob + headOffsetY, 30, -24 - bob + headOffsetY * 0.5);
  ctx.lineTo(18, -21 - bob + breath * 0.35);
  ctx.quadraticCurveTo(0, -19 - bob + breath * 0.45, -20, -22 - bob);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = hideLit;
  ctx.beginPath();
  ctx.moveTo(-22, -45 - bob);
  ctx.quadraticCurveTo(0, -54 - bob - breath * 0.35, 20, -50 - bob);
  ctx.quadraticCurveTo(29, -53 - bob + headOffsetY * 0.6, 31, -44 - bob + headOffsetY * 0.8);
  ctx.quadraticCurveTo(16, -47 - bob, -4, -44 - bob);
  ctx.closePath();
  ctx.fill();

  // Elephant ear (distinct sizing for savanna vs forest vs extinct proboscidean)
  ctx.fillStyle = hideDark;
  ctx.beginPath();
  ctx.moveTo(18, -51 - bob + headOffsetY * 0.4);
  ctx.quadraticCurveTo(
    18 - (13 + earFan * 0.48) * earScale,
    -54 - bob + headOffsetY * 0.3,
    18 - (13.5 + earFan * 0.6) * earScale,
    -36 - bob + headOffsetY * 0.3
  );
  ctx.quadraticCurveTo(18 - (10 + earFan * 0.2) * earScale, -24 - bob, 17, -28 - bob + headOffsetY * 0.3);
  ctx.quadraticCurveTo(23, -38 - bob + headOffsetY * 0.4, 18, -51 - bob + headOffsetY * 0.4);
  ctx.closePath();
  ctx.fill();

  // Articulated trunk
  drawArticulatedTrunk(ctx, {
    rootX: 31,
    rootY: -35 - bob + headOffsetY,
    mouthX: 25,
    mouthY: -26 - bob + headOffsetY * 0.5,
    behavior,
    timeSec,
    walkPhase,
    speedBlend,
    baseWidth: isDeinotherium ? 5.6 : 5.2,
    tipWidth: 2.1,
    coatMid: hideMid,
    coatDark: hideDark,
    motion,
  });

  // Ivory tusks (down-curved jaw tusks on Deinotherium, straight on Forest/Paleoloxodon, curved up on Savannah)
  ctx.strokeStyle = tuskCol;
  ctx.lineWidth = spec?.id === 'forest_elephant' ? 2.0 : 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (isDeinotherium) {
    ctx.moveTo(27, -29 - bob + headOffsetY * 0.7);
    ctx.quadraticCurveTo(32, -18 + headOffsetY * 0.4, 24, -13 + headOffsetY * 0.2);
  } else if (isStraightTusk) {
    ctx.moveTo(27, -33 - bob + headOffsetY * 0.8);
    ctx.quadraticCurveTo(39, -30 + headOffsetY * 0.5, spec?.id === 'paleoloxodon' ? 50 : 44, -27 + headOffsetY * 0.3);
  } else {
    ctx.moveTo(27, -33 - bob + headOffsetY * 0.8);
    ctx.quadraticCurveTo(42, -26 + headOffsetY * 0.5, 46, -36 + headOffsetY * 0.2);
  }
  ctx.stroke();

  ctx.fillStyle = '#15100D';
  ctx.beginPath();
  ctx.arc(26.5, -44 - bob + headOffsetY * 0.7, 1.0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = hideDark;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-28, -32 - bob);
  ctx.quadraticCurveTo(-33 + tailSway * 0.45, -24 - bob, -31 + tailSway, -15 - bob);
  ctx.stroke();

  drawArticulatedLeg(ctx, -15, -25 - bob, -16 + rh.x, rh.y, -0.25, 7.8, 7.0, 4.6, hideMid, nailCol, rh.footPitch);
  drawArticulatedLeg(ctx, 17, -25 - bob, 18 + rf.x, rf.y, 0.25, 8.2, 7.2, 4.8, hideMid, nailCol, rf.footPitch);

  ctx.restore();
}

function drawAntelopeHorns(
  ctx: CanvasRenderingContext2D,
  style: HornStyle,
  hornCol: string
) {
  if (style === 'none') return;
  ctx.strokeStyle = hornCol;
  ctx.lineWidth = style === 'long_straight' || style === 'spiral' ? 1.65 : 1.45;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (style === 'long_straight') {
    // Oryx / Gemsbok sweeping rapier horns
    ctx.moveTo(-0.5, -2.0);
    ctx.quadraticCurveTo(-8, -11, -15, -20);
  } else if (style === 'spiral') {
    // Kudu / Eland / Bongo spiral horns
    ctx.moveTo(-0.5, -2.0);
    ctx.bezierCurveTo(-5, -7, 1, -12, -4, -18);
    ctx.quadraticCurveTo(-6, -21, -2, -23);
  } else if (style === 'short_curved') {
    // Hartebeest / Waterbuck S-curve horns
    ctx.moveTo(-0.5, -2.0);
    ctx.quadraticCurveTo(-4, -8, -1, -13);
    ctx.lineTo(-4, -15);
  } else {
    // Classic lyre gazelle / impala / springbok horns
    ctx.moveTo(-0.5, -2.0);
    ctx.quadraticCurveTo(-4.5, -8.5, -2.5, -14.5);
    ctx.quadraticCurveTo(-1.0, -16.5, 1.2, -15.5);
  }
  ctx.stroke();
}

export function drawRealisticAntelope(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  hasHorns: boolean,
  behavior: WildlifeBehavior,
  timeSec: number,
  light: WildlifeLight,
  coatVariant = 0.5,
  motion?: WildlifeMotionOptions,
  spec?: WildlifeSpeciesSpec
) {
  const baseNorm = spec?.normHeightPx ?? 44;
  const isSheep = spec?.id === 'sheep';
  const isGoat = spec?.id === 'goat';
  const normH = isSheep || isGoat
    ? (hasHorns ? baseNorm : Math.round(baseNorm * 0.94))
    : (hasHorns ? baseNorm : Math.round(baseNorm * 0.82));
  const s = targetHeightPx / normH;
  const isResting = behavior === 'resting';
  const speedBlend = isResting ? 0 : (motion?.speedBlend ?? (behavior === 'walking' ? 1 : 0));
  const isMoving = speedBlend > 0.02;
  const isGrazing = behavior === 'grazing' || behavior === 'drinking';
  const strideHalf = spec?.strideHalfPx ?? 4.4;
  const walkPhase = motion?.strideCycle ?? (timeSec * 0.72 + coatVariant * 2.4);

  const coatMid = atmoColor(
    spec?.coatMain ?? (coatVariant > 0.5 ? '#B67B42' : '#A46C39'),
    light
  );
  const coatDark = atmoColor(spec?.coatDark ?? '#52351C', light);
  const coatLit = atmoColor(lerpHex(spec?.coatLight ?? '#D79D5A', light.sunHighlight, 0.26), light);
  const bellyCol = atmoColor(spec?.bellyColor ?? '#ECE0CA', light);
  const hornCol = atmoColor('#2C241E', light);
  const hoofCol = atmoColor('#1B1410', light);

  const lf = sampleQuadrupedFoot(walkPhase + 0.0, strideHalf, 2.8, speedBlend);
  const rh = sampleQuadrupedFoot(walkPhase + 0.25, strideHalf, 2.6, speedBlend);
  const rf = sampleQuadrupedFoot(walkPhase + 0.5, strideHalf, 2.8, speedBlend);
  const lh = sampleQuadrupedFoot(walkPhase + 0.75, strideHalf, 2.6, speedBlend);

  const breath = Math.sin(timeSec * 1.45 + x * 0.02) * 0.28;
  const bob = (isMoving ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 0.85 * speedBlend : 0) + breath * 0.45;
  const stridePitch = isMoving ? Math.sin(walkPhase * Math.PI * 2 + 0.45) * 0.022 * speedBlend : 0;
  const dropY = isResting ? 15 : -bob;
  const pattern: CoatPattern = spec?.pattern ?? 'flank_stripe';
  const hornStyle: HornStyle = hasHorns ? (spec?.hornStyle ?? 'lyre') : 'none';

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  drawAnimalGroundShadow(ctx, isResting ? 16 : 17, 2.6, facing, light);
  ctx.rotate(stridePitch);

  const legCol = isSheep ? coatDark : coatDark;
  const legR = isSheep ? 1.45 : 1.35;
  if (!isResting) {
    drawArticulatedLeg(ctx, -10, -18 + dropY, -11 + lh.x, lh.y, -1.0, 2.6, legR, 1.3, legCol, hoofCol, lh.footPitch);
    drawArticulatedLeg(ctx, 8, -18 + dropY, 9 + lf.x, lf.y, 0.55, 2.5, legR, 1.3, legCol, hoofCol, lf.footPitch);
  }

  if (isSheep) {
    // Plump woolly Awassi sheep fleece body with scalloped wool puffs and broad fat tail
    ctx.fillStyle = coatMid;
    ctx.beginPath();
    ctx.ellipse(-1, -21 + dropY, 13.5, 7.6, -0.02, 0, Math.PI * 2);
    ctx.fill();
    const woolPuffs: [number, number, number][] = [
      [-10.5, -21.5, 4.4],
      [-5.5, -24.5, 4.8],
      [0.5, -25.0, 4.9],
      [6.5, -24.2, 4.6],
      [10.2, -20.5, 4.2],
      [-7.5, -17.5, 4.3],
      [-1.0, -16.8, 4.6],
      [5.8, -17.4, 4.2],
    ];
    for (const [wx, wy, wr] of woolPuffs) {
      ctx.beginPath();
      ctx.arc(wx, wy + dropY, wr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = coatLit;
    ctx.beginPath();
    ctx.ellipse(0, -25.2 + dropY, 9.5, 3.0, -0.03, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bellyCol;
    ctx.beginPath();
    ctx.ellipse(-1, -15.4 + dropY, 8.8, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = coatMid;
    ctx.beginPath();
    ctx.moveTo(-13, -18 + dropY);
    ctx.quadraticCurveTo(-14, -27 + dropY, -3, -27 + dropY);
    ctx.quadraticCurveTo(6, -28 + dropY, 12, -25 + dropY);
    ctx.quadraticCurveTo(15, -20 + dropY, 11, -16 + dropY);
    ctx.quadraticCurveTo(0, -14 + dropY, -13, -18 + dropY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bellyCol;
    ctx.beginPath();
    ctx.ellipse(0, -16 + dropY, 8.5, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();

    if (pattern === 'bongo_stripes') {
      ctx.strokeStyle = bellyCol;
      ctx.lineWidth = 1.0;
      for (let st = -8; st <= 7; st += 3.5) {
        ctx.beginPath();
        ctx.moveTo(st, -26 + dropY);
        ctx.lineTo(st - 1, -17 + dropY);
        ctx.stroke();
      }
    } else if (pattern === 'flank_stripe') {
      ctx.strokeStyle = coatDark;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-9, -19.5 + dropY);
      ctx.quadraticCurveTo(0, -18.5 + dropY, 9, -19.5 + dropY);
      ctx.stroke();
    }

    ctx.fillStyle = coatLit;
    ctx.beginPath();
    ctx.ellipse(0, -25 + dropY, 9, 2.2, -0.04, 0, Math.PI * 2);
    ctx.fill();
  }

  const strideHeadBob = isMoving ? Math.sin(walkPhase * Math.PI * 2 - 0.45) * 1.1 * speedBlend : 0;
  const headTwitch =
    (behavior === 'alert'
      ? Math.sin(timeSec * 2.3 + coatVariant * 3) * 0.38 + Math.sin(timeSec * 4.9) * 0.18
      : Math.sin(timeSec * 1.22 + coatVariant * 4) * 0.58 + Math.sin(timeSec * 2.14) * 0.25) +
    strideHeadBob * 0.55;
  let headX = (isSheep ? 14.2 : isGoat ? 15.2 : 16.5) + (isMoving ? Math.cos(walkPhase * Math.PI * 2 - 0.3) * 0.9 * speedBlend : 0);
  let headY = (isSheep ? -29.5 : isGoat ? -32.5 : -36.5) + dropY + headTwitch;
  let headAngle = isSheep ? 0.18 : 0.06;

  if (isGrazing) {
    const chew = Math.sin(timeSec * 2.2 + coatVariant * 5) * 0.75 + Math.sin(timeSec * 4.5) * 0.32;
    headX = isSheep ? 19.5 : 22.5;
    headY = behavior === 'drinking' ? 1.2 + chew * 0.35 : -3.0 + chew;
    headAngle = 0.94;
  }

  ctx.fillStyle = isSheep ? coatMid : coatMid;
  ctx.beginPath();
  ctx.moveTo(7.5, -25 + dropY);
  ctx.lineTo(headX - 1.8, headY - 1);
  ctx.lineTo(headX + 2.0, headY + 2.6);
  ctx.lineTo(13, -19 + dropY);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(headAngle);

  // Awassi sheep have warm brown faces; goats & gazelles use their coatMid head
  ctx.fillStyle = isSheep ? coatDark : coatMid;
  ctx.beginPath();
  ctx.ellipse(2.8, 0, isSheep ? 4.5 : 4.9, isSheep ? 2.8 : 2.5, 0.14, 0, Math.PI * 2);
  ctx.fill();

  if (isSheep) {
    // Woolly topknot on sheep crown
    ctx.fillStyle = coatLit;
    ctx.beginPath();
    ctx.arc(0.4, -2.2, 2.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (isGoat) {
    // Classic Syrian goat chin beard tuft
    ctx.fillStyle = coatDark;
    ctx.beginPath();
    ctx.moveTo(4.0, 2.0);
    ctx.lineTo(2.4, 5.8);
    ctx.lineTo(5.6, 2.4);
    ctx.closePath();
    ctx.fill();
  }

  // Animated alert ear flick (Awassi sheep have pendulous drooping ears)
  const earFlick = Math.sin(timeSec * 3.9 + coatVariant * 7) * (behavior === 'alert' ? 0.22 : 0.09);
  ctx.fillStyle = coatDark;
  ctx.beginPath();
  if (isSheep) {
    ctx.ellipse(-1.4, 0.5, 1.35, 3.2, 0.38 + earFlick, 0, Math.PI * 2);
  } else {
    ctx.ellipse(-1.2, -3.0, 1.15, 2.9, -0.34 + earFlick, 0, Math.PI * 2);
  }
  ctx.fill();

  ctx.fillStyle = '#16110D';
  ctx.beginPath();
  ctx.arc(7.1, 0.7, 0.85, 0, Math.PI * 2);
  ctx.arc(2.5, -0.7, 0.8, 0, Math.PI * 2);
  ctx.fill();

  if (isSheep && hasHorns) {
    // Curled ram horns sweeping back and curling under the ear
    ctx.strokeStyle = atmoColor('#9E8A6E', light);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0.2, -2.0);
    ctx.bezierCurveTo(-4.8, -5.8, -6.4, 2.5, -1.6, 3.2);
    ctx.stroke();
  } else {
    drawAntelopeHorns(ctx, hornStyle, hornCol);
  }
  ctx.restore();

  // Tail (broad fat tail for Awassi sheep, perked jaunty tail for goats, flicking tail for antelopes)
  const antTailFlick = Math.sin(timeSec * 3.1 + coatVariant * 6) * 1.4;
  if (isSheep) {
    ctx.fillStyle = coatMid;
    ctx.beginPath();
    ctx.ellipse(-13.6, -18.5 + dropY, 2.3, 3.8, 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (isGoat) {
    ctx.strokeStyle = coatDark;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-12.5, -23.5 + dropY);
    ctx.quadraticCurveTo(-15.0, -27.5 + dropY, -13.6 + antTailFlick * 0.4, -29.0 + dropY);
    ctx.stroke();
  } else {
    ctx.strokeStyle = coatDark;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-12.5, -21 + dropY);
    ctx.quadraticCurveTo(-15.5, -17 + dropY, -14.5 + antTailFlick, -13 + dropY);
    ctx.stroke();
  }

  if (!isResting) {
    const frontLegCol = isSheep ? coatDark : coatMid;
    drawArticulatedLeg(ctx, -8.5, -18 + dropY, -9.5 + rh.x, rh.y, -1.0, 2.8, isSheep ? 1.55 : 1.45, 1.35, frontLegCol, hoofCol, rh.footPitch);
    drawArticulatedLeg(ctx, 10, -18 + dropY, 11 + rf.x, rf.y, 0.55, 2.7, isSheep ? 1.55 : 1.45, 1.35, frontLegCol, hoofCol, rf.footPitch);
  }

  ctx.restore();
}

export function drawRealisticGiraffe(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  behavior: WildlifeBehavior,
  timeSec: number,
  light: WildlifeLight,
  motion?: WildlifeMotionOptions,
  spec?: WildlifeSpeciesSpec
) {
  const s = targetHeightPx / (spec?.normHeightPx ?? 84);
  const speedBlend = motion?.speedBlend ?? (behavior === 'walking' ? 1 : 0);
  const walkPhase = motion?.strideCycle ?? timeSec * 0.45;
  const coatMid = atmoColor(spec?.coatMain ?? '#D8A252', light);
  const coatDark = atmoColor(spec?.coatDark ?? '#6C3D1C', light);
  const cream = atmoColor(spec?.bellyColor ?? '#EFE4CB', light);
  const hoof = atmoColor('#261C14', light);

  const lf = sampleQuadrupedFoot(walkPhase + 0.0, 5.4, 3.0, speedBlend);
  const rh = sampleQuadrupedFoot(walkPhase + 0.2, 5.4, 2.8, speedBlend);
  const rf = sampleQuadrupedFoot(walkPhase + 0.5, 5.4, 3.0, speedBlend);
  const lh = sampleQuadrupedFoot(walkPhase + 0.7, 5.4, 2.8, speedBlend);
  const bob = (speedBlend > 0.02 ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 1.15 * speedBlend : 0) +
    Math.sin(timeSec * 1.1 + x * 0.01) * 0.25;
  const strideRock = speedBlend > 0.02 ? Math.sin(walkPhase * Math.PI * 2 + 0.5) * 0.02 * speedBlend : 0;

  // Browsing acacia canopy vs drinking splay vs iconic giraffe walking neck pendulum
  const browseStretch =
    behavior === 'grazing'
      ? -6.5 + Math.sin(timeSec * 1.45 + x * 0.01) * 1.0 + Math.sin(timeSec * 2.9) * 0.45
      : 0;
  const drinkDrop = behavior === 'drinking' ? 54 : 0;
  const neckPendulum = speedBlend > 0.02 ? Math.sin(walkPhase * Math.PI * 2 - 0.5) * 2.5 * speedBlend : 0;
  const neckTopX =
    behavior === 'drinking'
      ? 28
      : 19 + neckPendulum + Math.sin(timeSec * 0.95 + x * 0.01) * 0.9 + Math.sin(timeSec * 1.85) * 0.35;
  const neckTopY = -78 - bob + browseStretch + drinkDrop - Math.abs(neckPendulum) * 0.3;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  drawAnimalGroundShadow(ctx, 22, 3.4, facing, light);
  ctx.rotate(strideRock);

  // Towering slender giraffe legs
  drawArticulatedLeg(ctx, -11, -34 - bob, -12 + lh.x, lh.y, -0.7, 3.0, 1.9, 1.8, coatDark, hoof, lh.footPitch);
  drawArticulatedLeg(ctx, 7, -37 - bob, 8 + lf.x, lf.y, 0.4, 3.2, 1.95, 1.9, coatDark, hoof, lf.footPitch);

  // Characteristic sloped giraffe torso
  ctx.fillStyle = cream;
  ctx.beginPath();
  ctx.moveTo(-14, -33 - bob);
  ctx.quadraticCurveTo(-13, -44 - bob, -2, -45 - bob);
  ctx.quadraticCurveTo(8, -49 - bob, 13, -42 - bob);
  ctx.lineTo(10, -32 - bob);
  ctx.quadraticCurveTo(-3, -30 - bob, -14, -33 - bob);
  ctx.closePath();
  ctx.fill();

  // Long towering neck
  ctx.beginPath();
  ctx.moveTo(4, -44 - bob);
  ctx.lineTo(neckTopX - 2.5, neckTopY);
  ctx.lineTo(neckTopX + 2.4, neckTopY + 3);
  ctx.lineTo(12, -35 - bob);
  ctx.closePath();
  ctx.fill();

  // Reticulated chestnut patches on torso & neck (following neck sway smoothly)
  ctx.fillStyle = coatMid;
  for (const [px, py, rx, ry] of [
    [-8, -37 - bob, 3.6, 2.8],
    [-1, -39 - bob, 3.8, 3.0],
    [6, -39 - bob, 3.5, 3.2],
    [9 + neckPendulum * 0.25, -49 - bob, 2.2, 3.2],
    [12 + neckPendulum * 0.5, -57 - bob, 2.0, 3.0],
    [15 + neckPendulum * 0.75, -66 - bob, 1.8, 2.8],
  ]) {
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, -0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Short bristled dorsal mane
  ctx.strokeStyle = coatDark;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(4, -44 - bob);
  ctx.lineTo(neckTopX - 2.6, neckTopY);
  ctx.stroke();

  // Head + ossicones
  ctx.save();
  ctx.translate(neckTopX, neckTopY);
  ctx.rotate(behavior === 'drinking' ? 0.85 : behavior === 'grazing' ? -0.28 : 0.06 - neckPendulum * 0.02);
  ctx.fillStyle = coatMid;
  ctx.beginPath();
  ctx.ellipse(3.5, 0.5, 5.4, 2.4, 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = coatDark;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-0.5, -1.8);
  ctx.lineTo(-1.2, -5.8);
  ctx.moveTo(1.2, -1.8);
  ctx.lineTo(0.8, -5.4);
  ctx.stroke();
  ctx.fillStyle = '#15100D';
  ctx.beginPath();
  ctx.arc(3.2, -0.6, 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Slender tasseled tail
  ctx.strokeStyle = coatDark;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-13, -37 - bob);
  ctx.quadraticCurveTo(-18, -30 - bob, -16 + Math.sin(timeSec * 2.2) * 1.8, -21 - bob);
  ctx.stroke();

  drawArticulatedLeg(ctx, -8, -33 - bob, -9 + rh.x, rh.y, -0.7, 3.2, 2.0, 1.9, cream, hoof, rh.footPitch);
  drawArticulatedLeg(ctx, 10, -37 - bob, 11 + rf.x, rf.y, 0.4, 3.4, 2.05, 1.95, cream, hoof, rf.footPitch);

  ctx.restore();
}

export function drawRealisticZebra(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  behavior: WildlifeBehavior,
  timeSec: number,
  light: WildlifeLight,
  motion?: WildlifeMotionOptions,
  spec?: WildlifeSpeciesSpec
) {
  const isDonkey = spec?.id === 'donkey';
  const s = targetHeightPx / (spec?.normHeightPx ?? 38);
  const speedBlend = behavior === 'resting' ? 0 : (motion?.speedBlend ?? (behavior === 'walking' ? 1 : 0));
  const isGrazing = behavior === 'grazing' || behavior === 'drinking';
  const walkPhase = motion?.strideCycle ?? timeSec * 0.65;

  const white = atmoColor(spec?.coatMain ?? '#EAE4D8', light);
  const stripe = atmoColor(spec?.coatDark ?? '#1D1B1A', light);
  const muzzleLit = atmoColor(spec?.bellyColor ?? '#CFC7BA', light);
  const hoof = atmoColor('#1A1817', light);

  const lf = sampleQuadrupedFoot(walkPhase + 0.0, 4.4, 2.6, speedBlend);
  const rh = sampleQuadrupedFoot(walkPhase + 0.25, 4.4, 2.4, speedBlend);
  const rf = sampleQuadrupedFoot(walkPhase + 0.5, 4.4, 2.6, speedBlend);
  const lh = sampleQuadrupedFoot(walkPhase + 0.75, 4.4, 2.4, speedBlend);
  const breath = Math.sin(timeSec * 1.35 + x * 0.02) * 0.25;
  const bob = (speedBlend > 0.02 ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 0.85 * speedBlend : 0) + breath * 0.4;
  const strideRock = speedBlend > 0.02 ? Math.sin(walkPhase * Math.PI * 2 + 0.4) * 0.02 * speedBlend : 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  drawAnimalGroundShadow(ctx, 18, 2.8, facing, light);
  ctx.rotate(strideRock);
  drawArticulatedLeg(ctx, -11, -16 - bob, -12 + lh.x, lh.y, -0.8, 3.0, 1.7, 1.6, white, hoof, lh.footPitch);
  drawArticulatedLeg(ctx, 8, -16 - bob, 9 + lf.x, lf.y, 0.5, 3.0, 1.7, 1.6, white, hoof, lf.footPitch);

  // Muscular equine barrel
  ctx.fillStyle = white;
  ctx.beginPath();
  ctx.ellipse(-1, -21 - bob, 14, 6.2, -0.04, 0, Math.PI * 2);
  ctx.fill();

  if (isDonkey) {
    ctx.fillStyle = muzzleLit;
    ctx.beginPath();
    ctx.ellipse(-1, -16.2 - bob, 9.2, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const strideHeadBob = speedBlend > 0.02 ? Math.sin(walkPhase * Math.PI * 2 - 0.45) * 1.2 * speedBlend : 0;
  const hx = (isGrazing ? 20 : 16) + (speedBlend > 0.02 ? Math.cos(walkPhase * Math.PI * 2) * 0.8 * speedBlend : 0);
  const hy = isGrazing
    ? behavior === 'drinking'
      ? 0
      : -4 + Math.sin(timeSec * 2.1 + x * 0.01) * 0.72 + Math.sin(timeSec * 4.1) * 0.3
    : -32 - bob + strideHeadBob + Math.sin(timeSec * 1.3 + x * 0.02) * 0.45;

  // Arched neck & stiff upright mane
  ctx.fillStyle = white;
  ctx.beginPath();
  ctx.moveTo(7, -25 - bob);
  ctx.lineTo(hx - 2, hy - 1);
  ctx.lineTo(hx + 2, hy + 3);
  ctx.lineTo(13, -18 - bob);
  ctx.closePath();
  ctx.fill();

  if (isDonkey) {
    // Classic Levantine donkey dark dorsal stripe & shoulder cross
    ctx.strokeStyle = stripe;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-12, -25.2 - bob);
    ctx.lineTo(8, -25.8 - bob);
    ctx.moveTo(6.2, -26.0 - bob);
    ctx.quadraticCurveTo(5.6, -21.5 - bob, 6.4, -17.5 - bob);
    ctx.stroke();
  } else {
    // Iconic bold vertical & diagonal zebra stripes
    ctx.strokeStyle = stripe;
    ctx.lineWidth = 1.6;
    for (let sx = -11; sx <= 9; sx += 3.4) {
      ctx.beginPath();
      ctx.moveTo(sx, -26.5 - bob);
      ctx.quadraticCurveTo(sx - 1.5, -21 - bob, sx + (sx < -4 ? -2 : 0), -16 - bob);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = stripe;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(6.8, -25.5 - bob);
  ctx.lineTo(hx - 2.5, hy - 1.5);
  ctx.stroke();

  // Head & muzzle + subtle ear flick
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(isGrazing ? 0.92 : 0.32);
  ctx.fillStyle = white;
  ctx.beginPath();
  ctx.ellipse(3, 0, 5.4, 2.7, 0.08, 0, Math.PI * 2);
  ctx.fill();
  if (isDonkey) {
    ctx.fillStyle = muzzleLit;
    ctx.beginPath();
    ctx.ellipse(7.2, 0.3, 1.9, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = stripe;
  ctx.beginPath();
  ctx.arc(8.0, 0.4, isDonkey ? 0.9 : 1.5, 0, Math.PI * 2);
  ctx.arc(2.5, -0.7, 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = white;
  ctx.beginPath();
  if (isDonkey) {
    // Long upright donkey ears
    ctx.ellipse(-1.4, -5.2, 1.25, 4.4, -0.22 + Math.sin(timeSec * 3.4 + x * 0.04) * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = stripe;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  } else {
    ctx.ellipse(-1.2, -3.2, 1.2, 2.4, -0.2 + Math.sin(timeSec * 3.4 + x * 0.04) * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = isDonkey ? white : stripe;
  ctx.lineWidth = 1.5;
  const tailTipX = -16 + Math.sin(timeSec * 2.4) * 1.5;
  ctx.beginPath();
  ctx.moveTo(-14, -22 - bob);
  ctx.quadraticCurveTo(-18, -16 - bob, tailTipX, -10 - bob);
  ctx.stroke();
  if (isDonkey) {
    ctx.fillStyle = stripe;
    ctx.beginPath();
    ctx.ellipse(tailTipX, -9.4 - bob, 1.1, 1.9, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  drawArticulatedLeg(ctx, -8, -16 - bob, -9 + rh.x, rh.y, -0.8, 3.2, 1.8, 1.65, white, hoof, rh.footPitch);
  drawArticulatedLeg(ctx, 10, -16 - bob, 11 + rf.x, rf.y, 0.5, 3.2, 1.8, 1.65, white, hoof, rf.footPitch);
  ctx.restore();
}

export function drawRealisticBovine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  behavior: WildlifeBehavior,
  timeSec: number,
  light: WildlifeLight,
  motion?: WildlifeMotionOptions,
  spec?: WildlifeSpeciesSpec
) {
  const s = targetHeightPx / (spec?.normHeightPx ?? 44);
  const speedBlend = behavior === 'resting' ? 0 : (motion?.speedBlend ?? (behavior === 'walking' ? 1 : 0));
  const isGrazing = behavior === 'grazing' || behavior === 'drinking';
  const walkPhase = motion?.strideCycle ?? timeSec * 0.55;

  const coat = atmoColor(spec?.coatMain ?? '#342D2A', light);
  const dark = atmoColor(spec?.coatDark ?? '#1B1716', light);
  const lit = atmoColor(lerpHex(spec?.coatLight ?? '#4E4440', light.sunHighlight, 0.25), light);
  const hoof = atmoColor('#181412', light);

  const lf = sampleQuadrupedFoot(walkPhase + 0.0, spec?.strideHalfPx ?? 4.5, 2.5, speedBlend);
  const rh = sampleQuadrupedFoot(walkPhase + 0.25, spec?.strideHalfPx ?? 4.5, 2.4, speedBlend);
  const rf = sampleQuadrupedFoot(walkPhase + 0.5, spec?.strideHalfPx ?? 4.5, 2.5, speedBlend);
  const lh = sampleQuadrupedFoot(walkPhase + 0.75, spec?.strideHalfPx ?? 4.5, 2.4, speedBlend);
  const breath = Math.sin(timeSec * 1.15 + x * 0.015) * 0.25;
  const bob = (speedBlend > 0.02 ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 0.85 * speedBlend : 0) + breath * 0.4;
  const strideRock = speedBlend > 0.02 ? Math.sin(walkPhase * Math.PI * 2 + 0.5) * 0.018 * speedBlend : 0;
  const headDrop = isGrazing
    ? 12 + Math.sin(timeSec * 1.75 + x * 0.01) * 0.8 + Math.sin(timeSec * 3.5) * 0.35
    : Math.sin(timeSec * 1.05 + x * 0.01) * 0.5 + Math.sin(timeSec * 1.95) * 0.22;
  const isWildebeest = spec?.id === 'wildebeest';

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  drawAnimalGroundShadow(ctx, 25, 3.6, facing, light);
  ctx.rotate(strideRock);
  drawArticulatedLeg(ctx, -16, -16 - bob, -17 + lh.x, lh.y, -0.7, 3.8, 2.1, 2.0, dark, hoof, lh.footPitch);
  drawArticulatedLeg(ctx, 11, -17 - bob, 12 + lf.x, lf.y, 0.5, 4.4, 2.2, 2.1, dark, hoof, lf.footPitch);

  // Heavy muscular barrel
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-22, -16 - bob);
  ctx.quadraticCurveTo(-22, -31 - bob, -8, -32 - bob);
  ctx.quadraticCurveTo(6, (isWildebeest ? -40 : -36) - bob, 19, -35 - bob);
  ctx.quadraticCurveTo(23, -24 - bob, 16, -14 - bob);
  ctx.quadraticCurveTo(0, -12 - bob, -22, -16 - bob);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = lit;
  ctx.beginPath();
  ctx.ellipse(2, -32 - bob, 14, 3.2, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Broad bovine head & curved horns (fused buffalo boss or wildebeest gnu horns)
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(23, -26 - bob + headDrop * 0.75, 6.2, 4.0, 0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = spec?.accentColor ?? '#2A2522';
  ctx.lineWidth = isWildebeest ? 2.0 : 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(21, -31 - bob + headDrop * 0.6);
  ctx.quadraticCurveTo(27, -33 - bob + headDrop * 0.6, 26, -39 - bob + headDrop * 0.5);
  ctx.moveTo(21, -31 - bob + headDrop * 0.6);
  ctx.quadraticCurveTo(16, -34 - bob + headDrop * 0.6, 17, -39 - bob + headDrop * 0.5);
  ctx.stroke();

  if (isWildebeest) {
    // Throat beard
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(20, -23 - bob + headDrop * 0.6);
    ctx.lineTo(19, -17 - bob + headDrop * 0.6);
    ctx.stroke();
  }

  const tailSwish = Math.sin(timeSec * 2.3 + x * 0.03) * 1.8;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-21, -26 - bob);
  ctx.quadraticCurveTo(-25, -20 - bob, -23 + tailSwish, -12 - bob);
  ctx.stroke();

  drawArticulatedLeg(ctx, -13, -16 - bob, -14 + rh.x, rh.y, -0.7, 4.0, 2.2, 2.1, coat, hoof, rh.footPitch);
  drawArticulatedLeg(ctx, 13, -17 - bob, 14 + rf.x, rf.y, 0.5, 4.6, 2.3, 2.2, coat, hoof, rf.footPitch);
  ctx.restore();
}

export function drawRealisticRhino(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  behavior: WildlifeBehavior,
  timeSec: number,
  light: WildlifeLight,
  motion?: WildlifeMotionOptions,
  spec?: WildlifeSpeciesSpec
) {
  const s = targetHeightPx / (spec?.normHeightPx ?? 44);
  const speedBlend = behavior === 'resting' ? 0 : (motion?.speedBlend ?? (behavior === 'walking' ? 1 : 0));
  const walkPhase = motion?.strideCycle ?? timeSec * 0.45;
  const hide = atmoColor(spec?.coatMain ?? '#6A6560', light);
  const dark = atmoColor(spec?.coatDark ?? '#45413E', light);
  const lit = atmoColor(lerpHex(spec?.coatLight ?? '#8E8882', light.sunHighlight, 0.2), light);
  const hornCol = atmoColor(spec?.accentColor ?? '#D5CBB8', light);

  const lf = sampleQuadrupedFoot(walkPhase + 0.0, 4.8, 2.2, speedBlend);
  const rh = sampleQuadrupedFoot(walkPhase + 0.25, 4.8, 2.0, speedBlend);
  const rf = sampleQuadrupedFoot(walkPhase + 0.5, 4.8, 2.2, speedBlend);
  const lh = sampleQuadrupedFoot(walkPhase + 0.75, 4.8, 2.0, speedBlend);
  const bob = speedBlend > 0.02 ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 0.7 * speedBlend : 0;
  const graze = behavior === 'grazing' || behavior === 'drinking' ? 5.5 : 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  drawAnimalGroundShadow(ctx, 28, 3.8, facing, light);
  drawArticulatedLeg(ctx, -17, -15 - bob, -18 + lh.x, lh.y, -0.3, 5.6, 4.8, 3.2, dark, '#221E1B');
  drawArticulatedLeg(ctx, 11, -15 - bob, 12 + lf.x, lf.y, 0.3, 5.8, 4.8, 3.2, dark, '#221E1B');

  // Massive armored saddle-back body
  ctx.fillStyle = hide;
  ctx.beginPath();
  ctx.moveTo(-26, -15 - bob);
  ctx.quadraticCurveTo(-27, -34 - bob, -12, -35 - bob);
  ctx.quadraticCurveTo(2, -36 - bob, 14, -40 - bob);
  ctx.quadraticCurveTo(25, -36 - bob + graze * 0.5, 34, -27 - bob + graze);
  ctx.quadraticCurveTo(36, -19 - bob + graze, 26, -16 - bob + graze * 0.5);
  ctx.quadraticCurveTo(0, -11 - bob, -26, -15 - bob);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = lit;
  ctx.beginPath();
  ctx.ellipse(-2, -33 - bob, 15, 3.5, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // Armor fold creases
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(8, -36 - bob);
  ctx.quadraticCurveTo(10, -24 - bob, 7, -15 - bob);
  ctx.moveTo(-12, -34 - bob);
  ctx.quadraticCurveTo(-10, -24 - bob, -12, -14 - bob);
  ctx.stroke();

  // Prominent double nasal horns
  ctx.fillStyle = hornCol;
  ctx.beginPath();
  ctx.moveTo(29, -28 - bob + graze);
  ctx.quadraticCurveTo(37, -37 - bob + graze, 35, -45 - bob + graze);
  ctx.quadraticCurveTo(31, -35 - bob + graze, 33, -27 - bob + graze);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(25, -30 - bob + graze);
  ctx.lineTo(28, -37 - bob + graze);
  ctx.lineTo(29, -29 - bob + graze);
  ctx.closePath();
  ctx.fill();

  drawArticulatedLeg(ctx, -14, -15 - bob, -15 + rh.x, rh.y, -0.3, 5.8, 5.0, 3.3, hide, '#221E1B');
  drawArticulatedLeg(ctx, 14, -15 - bob, 15 + rf.x, rf.y, 0.3, 6.0, 5.0, 3.3, hide, '#221E1B');
  ctx.restore();
}

export function drawRealisticHippo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  behavior: WildlifeBehavior,
  timeSec: number,
  light: WildlifeLight,
  motion?: WildlifeMotionOptions,
  spec?: WildlifeSpeciesSpec
) {
  const s = targetHeightPx / (spec?.normHeightPx ?? 40);
  const hide = atmoColor(spec?.coatMain ?? '#6B565C', light);
  const dark = atmoColor(spec?.coatDark ?? '#46373C', light);
  const pink = atmoColor(spec?.bellyColor ?? '#B08488', light);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  if (motion?.isSubmerged) {
    // Hippo emerging half-submerged in river water with nostrils, eyes & twitching ears
    const bobW = Math.sin(timeSec * 1.4 + x * 0.02) * 0.9;
    ctx.strokeStyle = 'rgba(232, 245, 250, 0.45)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(4, 1, 24 + Math.sin(timeSec * 2.2) * 2.5, 2.4, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = hide;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.quadraticCurveTo(-8, -9 + bobW, 5, -7 + bobW);
    ctx.quadraticCurveTo(10, -13 + bobW, 17, -11 + bobW);
    ctx.quadraticCurveTo(21, -7 + bobW, 27, -6 + bobW);
    ctx.quadraticCurveTo(30, -2 + bobW, 28, 0);
    ctx.closePath();
    ctx.fill();

    // Small rounded pink-tinted ear + raised eye & nostril bump
    ctx.fillStyle = pink;
    ctx.beginPath();
    ctx.arc(11, -13 + bobW, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#181214';
    ctx.beginPath();
    ctx.arc(17, -9.8 + bobW, 1.0, 0, Math.PI * 2);
    ctx.arc(25, -5.8 + bobW, 0.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return;
  }

  const speedBlend = behavior === 'resting' ? 0 : (motion?.speedBlend ?? (behavior === 'walking' ? 1 : 0));
  const walkPhase = motion?.strideCycle ?? timeSec * 0.45;
  const lf = sampleQuadrupedFoot(walkPhase + 0.0, 4.2, 2.0, speedBlend);
  const rh = sampleQuadrupedFoot(walkPhase + 0.25, 4.2, 1.9, speedBlend);
  const rf = sampleQuadrupedFoot(walkPhase + 0.5, 4.2, 2.0, speedBlend);
  const lh = sampleQuadrupedFoot(walkPhase + 0.75, 4.2, 1.9, speedBlend);
  const bob = speedBlend > 0.02 ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 0.75 * speedBlend : 0;

  drawAnimalGroundShadow(ctx, 27, 3.6, facing, light);
  drawArticulatedLeg(ctx, -15, -12 - bob, -16 + lh.x, lh.y, -0.2, 5.8, 4.8, 3.2, dark, '#241C1F');
  drawArticulatedLeg(ctx, 10, -12 - bob, 11 + lf.x, lf.y, 0.2, 5.8, 4.8, 3.2, dark, '#241C1F');

  ctx.fillStyle = hide;
  ctx.beginPath();
  ctx.ellipse(-2, -19 - bob, 20, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pink;
  ctx.beginPath();
  ctx.ellipse(0, -12 - bob, 15, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Heavy boxy hippo head & broad muzzle
  ctx.fillStyle = hide;
  ctx.beginPath();
  ctx.ellipse(20, -19 - bob, 8.5, 6.2, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pink;
  ctx.beginPath();
  ctx.arc(14, -25.5 - bob, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#181214';
  ctx.beginPath();
  ctx.arc(19.5, -21.5 - bob, 1.0, 0, Math.PI * 2);
  ctx.fill();

  drawArticulatedLeg(ctx, -12, -12 - bob, -13 + rh.x, rh.y, -0.2, 6.0, 5.0, 3.3, hide, '#241C1F');
  drawArticulatedLeg(ctx, 12, -12 - bob, 13 + rf.x, rf.y, 0.2, 6.0, 5.0, 3.3, hide, '#241C1F');
  ctx.restore();
}

export function drawRealisticSuid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  behavior: WildlifeBehavior,
  timeSec: number,
  light: WildlifeLight,
  motion?: WildlifeMotionOptions,
  spec?: WildlifeSpeciesSpec
) {
  const s = targetHeightPx / (spec?.normHeightPx ?? 26);
  const speedBlend = motion?.speedBlend ?? (behavior === 'walking' ? 1 : 0);
  const walkPhase = motion?.strideCycle ?? timeSec * 0.75;
  const coat = atmoColor(spec?.coatMain ?? '#665446', light);
  const dark = atmoColor(spec?.coatDark ?? '#3A2E25', light);
  const tusk = atmoColor(spec?.accentColor ?? '#E4DAC2', light);

  const lf = sampleQuadrupedFoot(walkPhase + 0.0, 3.6, 2.0, speedBlend);
  const rh = sampleQuadrupedFoot(walkPhase + 0.25, 3.6, 1.8, speedBlend);
  const rf = sampleQuadrupedFoot(walkPhase + 0.5, 3.6, 2.0, speedBlend);
  const lh = sampleQuadrupedFoot(walkPhase + 0.75, 3.6, 1.8, speedBlend);
  const rootBob = behavior === 'grazing' ? 4.5 + Math.sin(timeSec * 3.8) * 1.1 : 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  drawAnimalGroundShadow(ctx, 14, 2.2, facing, light);
  drawArticulatedLeg(ctx, -9, -10, -10 + lh.x, lh.y, -0.6, 2.5, 1.5, 1.4, dark, '#1A1410');
  drawArticulatedLeg(ctx, 7, -10, 8 + lf.x, lf.y, 0.5, 2.5, 1.5, 1.4, dark, '#1A1410');

  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(-1, -13.5, 11.5, 5.5, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // Snout & curved tusks
  ctx.beginPath();
  ctx.ellipse(11.5, -14 + rootBob, 5.2, 3.4, 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = tusk;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(14.5, -13 + rootBob);
  ctx.quadraticCurveTo(17.5, -14 + rootBob, 16.5, -17.5 + rootBob);
  ctx.stroke();

  // Warthog signature upright tail flag when trotting!
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-12, -15);
  if (speedBlend > 0.2) {
    ctx.quadraticCurveTo(-15, -23, -13, -27);
  } else {
    ctx.quadraticCurveTo(-16, -11, -14, -7);
  }
  ctx.stroke();

  drawArticulatedLeg(ctx, -7, -10, -8 + rh.x, rh.y, -0.6, 2.6, 1.6, 1.5, coat, '#1A1410');
  drawArticulatedLeg(ctx, 9, -10, 10 + rf.x, rf.y, 0.5, 2.6, 1.6, 1.5, coat, '#1A1410');
  ctx.restore();
}

export function drawRealisticFeline(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  behavior: WildlifeBehavior,
  timeSec: number,
  light: WildlifeLight,
  motion?: WildlifeMotionOptions,
  spec?: WildlifeSpeciesSpec
) {
  const normH = spec?.normHeightPx ?? 30;
  const s = targetHeightPx / normH;
  const isResting = behavior === 'resting';
  const speedBlend = isResting ? 0 : (motion?.speedBlend ?? (behavior === 'walking' ? 1 : 0));
  const walkPhase = motion?.strideCycle ?? timeSec * 0.72;
  const coat = atmoColor(spec?.coatMain ?? '#C49652', light);
  const dark = atmoColor(spec?.coatDark ?? '#523418', light);
  const belly = atmoColor(spec?.bellyColor ?? '#E8D5B0', light);

  const lf = sampleQuadrupedFoot(walkPhase + 0.0, spec?.strideHalfPx ?? 4.1, 2.4, speedBlend);
  const rh = sampleQuadrupedFoot(walkPhase + 0.25, spec?.strideHalfPx ?? 4.1, 2.2, speedBlend);
  const rf = sampleQuadrupedFoot(walkPhase + 0.5, spec?.strideHalfPx ?? 4.1, 2.4, speedBlend);
  const lh = sampleQuadrupedFoot(walkPhase + 0.75, spec?.strideHalfPx ?? 4.1, 2.2, speedBlend);
  const bob = speedBlend > 0.02 ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 0.7 * speedBlend : 0;
  const tailCurl =
    Math.sin(timeSec * 1.65 + x * 0.02) * 2.2 + Math.sin(timeSec * 3.15 + 0.7) * 0.9;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  if (isResting) {
    // Leopard draped cleanly along a canopy branch OR lion resting on savannah grass
    if (!motion?.isCanopy) {
      drawAnimalGroundShadow(ctx, 18, 2.5, facing, light);
    }
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.ellipse(-1, -6, 15, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Hanging tail from branch or curled tail on ground
    ctx.strokeStyle = coat;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (motion?.isCanopy) {
      ctx.moveTo(-14, -5);
      ctx.quadraticCurveTo(-20, 4, -17 + tailCurl * 0.4, 14);
    } else {
      ctx.moveTo(-14, -4);
      ctx.quadraticCurveTo(-22, -2, -24, -6);
    }
    ctx.stroke();

    // Paws draped forward
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(15, motion?.isCanopy ? 2 : -1.5, 4.2, 2.2, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.arc(13, -11, 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (spec?.id === 'lion') {
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.ellipse(10.5, -10.5, 6.8, 6.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.arc(14, -11, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  drawAnimalGroundShadow(ctx, 17, 2.4, facing, light);
  drawArticulatedLeg(ctx, -10, -13 - bob, -11 + lh.x, lh.y, -0.9, 3.2, 2.1, 1.8, dark, '#221810');
  drawArticulatedLeg(ctx, 9, -13 - bob, 10 + lf.x, lf.y, 0.5, 3.2, 2.1, 1.8, dark, '#221810');

  // Lithe muscular feline spine
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(-1, -15 - bob, 14, spec?.id === 'cheetah' ? 4.4 : 5.2, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(0, -11.5 - bob, 10, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (spec?.pattern === 'spots_rosette' || spec?.pattern === 'spots_cheetah') {
    ctx.fillStyle = dark;
    for (let i = -9; i <= 8; i += 3.5) {
      ctx.beginPath();
      ctx.arc(i, -16.5 - bob + (i % 2) * 2, spec.id === 'leopard' ? 1.1 : 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Lion mane vs spotted/tufted feline head
  const hx = 14.5;
  const hy = behavior === 'alert' ? -21 - bob : -18.5 - bob;
  if (spec?.id === 'lion') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(hx - 2.5, hy + 1, 7.2, 7.6, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(hx + 1.5, hy, 4.4, 3.5, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E09F38';
  ctx.beginPath();
  ctx.arc(hx + 2.8, hy - 0.8, 0.85, 0, Math.PI * 2);
  ctx.fill();

  // Long expressive S-curved tail
  ctx.strokeStyle = coat;
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -15.5 - bob);
  ctx.quadraticCurveTo(-22, -11 - bob, -26, -17 + tailCurl * 0.5 - bob);
  ctx.stroke();

  drawArticulatedLeg(ctx, -8, -13 - bob, -9 + rh.x, rh.y, -0.9, 3.4, 2.2, 1.9, coat, '#221810');
  drawArticulatedLeg(ctx, 11, -13 - bob, 12 + rf.x, rf.y, 0.5, 3.4, 2.2, 1.9, coat, '#221810');
  ctx.restore();
}

export function drawRealisticHyena(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  behavior: WildlifeBehavior,
  timeSec: number,
  light: WildlifeLight,
  motion?: WildlifeMotionOptions,
  spec?: WildlifeSpeciesSpec
) {
  const s = targetHeightPx / (spec?.normHeightPx ?? 29);
  const speedBlend = motion?.speedBlend ?? (behavior === 'walking' ? 1 : 0);
  const walkPhase = motion?.strideCycle ?? timeSec * 0.72;
  const coat = atmoColor(spec?.coatMain ?? '#A68860', light);
  const dark = atmoColor(spec?.coatDark ?? '#32261C', light);

  const lf = sampleQuadrupedFoot(walkPhase + 0.0, 3.8, 2.1, speedBlend);
  const rh = sampleQuadrupedFoot(walkPhase + 0.25, 3.8, 1.9, speedBlend);
  const rf = sampleQuadrupedFoot(walkPhase + 0.5, 3.8, 2.1, speedBlend);
  const lh = sampleQuadrupedFoot(walkPhase + 0.75, 3.8, 1.9, speedBlend);
  const bob = speedBlend > 0.02 ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 0.75 * speedBlend : 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  drawAnimalGroundShadow(ctx, 16, 2.3, facing, light);
  drawArticulatedLeg(ctx, -10, -10 - bob, -11 + lh.x, lh.y, -0.9, 2.7, 1.6, 1.5, dark, '#1D1712');
  drawArticulatedLeg(ctx, 8, -14 - bob, 9 + lf.x, lf.y, 0.5, 3.2, 1.8, 1.6, dark, '#1D1712');

  // Signature hyena sloped silhouette: taller shoulders, lower hindquarters
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-13, -11 - bob);
  ctx.quadraticCurveTo(-12, -20 - bob, 0, -21 - bob);
  ctx.quadraticCurveTo(9, -24 - bob, 14, -18 - bob);
  ctx.lineTo(10, -11 - bob);
  ctx.quadraticCurveTo(-2, -9 - bob, -13, -11 - bob);
  ctx.closePath();
  ctx.fill();

  // Spots or stripes
  ctx.fillStyle = dark;
  for (let i = -8; i <= 7; i += 3.6) {
    if (spec?.pattern === 'striped_hyena') {
      ctx.fillRect(i, -19 - bob, 1.4, 7.5);
    } else {
      ctx.beginPath();
      ctx.arc(i, -16 - bob + (i % 2) * 1.5, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Thick muscular neck, rounded hyena ears, blunt jaws
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(8, -21 - bob);
  ctx.lineTo(15, -24 - bob);
  ctx.lineTo(17, -27.5 - bob);
  ctx.lineTo(19, -23.5 - bob);
  ctx.lineTo(24, -21 - bob);
  ctx.lineTo(23, -18 - bob);
  ctx.lineTo(12, -13 - bob);
  ctx.closePath();
  ctx.fill();

  drawArticulatedLeg(ctx, -8, -10 - bob, -9 + rh.x, rh.y, -0.9, 2.8, 1.7, 1.55, coat, '#1D1712');
  drawArticulatedLeg(ctx, 10, -14 - bob, 11 + rf.x, rf.y, 0.5, 3.3, 1.9, 1.7, coat, '#1D1712');
  ctx.restore();
}

export function drawRealisticCanidExtended(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  behavior: WildlifeBehavior,
  timeSec: number,
  light: WildlifeLight,
  motion?: WildlifeMotionOptions,
  spec?: WildlifeSpeciesSpec
) {
  if (!spec || spec.id === 'wolf') {
    drawRealisticWolf(ctx, x, y, targetHeightPx, facing, behavior, timeSec, light, motion);
    return;
  }
  const s = targetHeightPx / spec.normHeightPx;
  const speedBlend = motion?.speedBlend ?? (behavior === 'walking' ? 1 : 0);
  const walkPhase = motion?.strideCycle ?? timeSec * 0.85;
  const main = atmoColor(spec.coatMain, light);
  const dark = atmoColor(spec.coatDark, light);
  const lit = atmoColor(spec.coatLight, light);
  const bob = speedBlend > 0.02 ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 0.7 * speedBlend : 0;

  const lf = sampleQuadrupedFoot(walkPhase + 0.0, spec.strideHalfPx, 2.1, speedBlend);
  const rh = sampleQuadrupedFoot(walkPhase + 0.25, spec.strideHalfPx, 1.9, speedBlend);
  const rf = sampleQuadrupedFoot(walkPhase + 0.5, spec.strideHalfPx, 2.1, speedBlend);
  const lh = sampleQuadrupedFoot(walkPhase + 0.75, spec.strideHalfPx, 1.9, speedBlend);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  drawAnimalGroundShadow(ctx, 14, 2.1, facing, light);
  drawArticulatedLeg(ctx, -9, -11 - bob, -10 + lh.x, lh.y, -0.9, 2.3, 1.4, 1.3, dark, '#1E1915');
  drawArticulatedLeg(ctx, 7, -11 - bob, 8 + lf.x, lf.y, 0.5, 2.2, 1.4, 1.3, dark, '#1E1915');

  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.ellipse(-1, -13 - bob, 11, 4.1, -0.05, 0, Math.PI * 2);
  ctx.fill();

  if (spec.pattern === 'painted_dog') {
    // Wild dog mottled patches
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(-5, -14 - bob, 2.2, 0, Math.PI * 2);
    ctx.arc(3, -12 - bob, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lit;
    ctx.beginPath();
    ctx.arc(0, -14 - bob, 2.0, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.pattern === 'saddle_jackal') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(-1, -16 - bob, 8.5, 1.8, -0.05, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.moveTo(8, -15 - bob);
  ctx.lineTo(13, -21 - bob);
  if (spec.id === 'wild_dog') {
    // Broad round radar ear
    ctx.arc(14.5, -23.5 - bob, 2.6, 0, Math.PI * 2);
  } else {
    ctx.lineTo(15, -25.5 - bob);
  }
  ctx.lineTo(17, -21 - bob);
  ctx.lineTo(23.5, -19 - bob);
  ctx.lineTo(22, -16.5 - bob);
  ctx.lineTo(11, -12 - bob);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = lit;
  ctx.beginPath();
  ctx.moveTo(-11, -14 - bob);
  ctx.quadraticCurveTo(-19, -10 - bob, -21, -5 - bob);
  ctx.quadraticCurveTo(-17, -4 - bob, -14, -9 - bob);
  ctx.closePath();
  ctx.fill();

  drawArticulatedLeg(ctx, -7, -11 - bob, -8 + rh.x, rh.y, -0.9, 2.4, 1.5, 1.4, main, '#1E1915');
  drawArticulatedLeg(ctx, 9, -11 - bob, 10 + rf.x, rf.y, 0.5, 2.3, 1.5, 1.4, main, '#1E1915');
  ctx.restore();
}

export function drawRealisticPrimate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  behavior: WildlifeBehavior,
  timeSec: number,
  light: WildlifeLight,
  motion?: WildlifeMotionOptions,
  spec?: WildlifeSpeciesSpec
) {
  const s = targetHeightPx / (spec?.normHeightPx ?? 28);
  const speedBlend = behavior === 'resting' ? 0 : (motion?.speedBlend ?? (behavior === 'walking' ? 1 : 0));
  const walkPhase = motion?.strideCycle ?? timeSec * 0.72;
  const fur = atmoColor(spec?.coatMain ?? '#736548', light);
  const dark = atmoColor(spec?.coatDark ?? '#3F3626', light);
  const lit = atmoColor(spec?.coatLight ?? '#B2B6BE', light);
  const accent = atmoColor(spec?.accentColor ?? '#262019', light);
  const isApe = spec?.archetype === 'ape';
  const isCanopy = Boolean(motion?.isCanopy);
  const hopArc = motion?.hopArc ?? 0;
  const isLeaping = isCanopy && hopArc > 0.04;
  const isBranchPerched = isCanopy && !isLeaping;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  if (!isCanopy) {
    drawAnimalGroundShadow(ctx, isApe ? 15 : 12, 2.4, facing, light);
  }

  const stride = Math.sin(walkPhase * Math.PI * 2) * (spec?.strideHalfPx ?? 3.2) * (isCanopy ? 0 : speedBlend);
  const bob = !isCanopy && speedBlend > 0.02 ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 1.1 * speedBlend : 0;

  if (isLeaping) {
    // Athletic mid-air tree-to-tree leap pose (body pitched along arc, forelimbs reaching forward, hind legs trailing)
    const pitchAngle = -0.22 * hopArc;
    ctx.rotate(pitchAngle);

    if (!isApe) {
      ctx.strokeStyle = spec?.id === 'colobus_monkey' ? lit : fur;
      ctx.lineWidth = spec?.id === 'colobus_monkey' ? 2.8 : 1.7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9, -12);
      ctx.bezierCurveTo(-18, -14, -24, -8, -28, -2);
      ctx.stroke();
    }

    // Trailing far hind leg & reaching far forelimb
    drawArticulatedLeg(ctx, -7, -11, -17, -4, -0.3, isApe ? 4.2 : 2.6, 2.5, 2.0, dark, dark);
    drawArticulatedLeg(ctx, 7, -15, 19, -17, 0.2, isApe ? 4.6 : 2.5, 2.6, 2.1, dark, dark);

    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, isApe ? -15 : -13, isApe ? 12 : 10, isApe ? 7 : 4.6, -0.18, 0, Math.PI * 2);
    ctx.fill();

    if (spec?.id === 'gorilla' || spec?.id === 'colobus_monkey') {
      ctx.fillStyle = lit;
      ctx.beginPath();
      ctx.ellipse(-2, isApe ? -18 : -14.5, isApe ? 6.5 : 6.2, isApe ? 3.0 : 2.6, -0.18, 0, Math.PI * 2);
      ctx.fill();
    }

    const hx = isApe ? 12.5 : 11.5;
    const hy = isApe ? -22 : -18.5;
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.arc(hx, hy, isApe ? 5.2 : 4.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = spec?.id === 'mandrill' || spec?.id === 'chimpanzee' ? accent : dark;
    ctx.beginPath();
    ctx.ellipse(hx + 3.2, hy + 0.8, 2.8, 2.1, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#15100D';
    ctx.beginPath();
    ctx.arc(hx + 2.2, hy - 0.8, 0.8, 0, Math.PI * 2);
    ctx.fill();

    // Near limbs reaching & trailing
    drawArticulatedLeg(ctx, -5, -11, -15, -2, -0.3, isApe ? 4.4 : 2.8, 2.6, 2.1, fur, dark);
    drawArticulatedLeg(ctx, 9, -14, 21, -14, 0.2, isApe ? 4.8 : 2.7, 2.8, 2.2, fur, dark);
    ctx.restore();
    return;
  }

  // Tail on monkeys & baboons (curled upright on ground, hanging below limb when branch-perched)
  if (!isApe) {
    ctx.strokeStyle = spec?.id === 'colobus_monkey' ? lit : fur;
    ctx.lineWidth = spec?.id === 'colobus_monkey' ? 2.8 : 1.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, (isBranchPerched ? -9 : -12) - bob);
    if (isBranchPerched) {
      const sway = Math.sin(timeSec * 1.8 + x * 0.02) * 2.2;
      ctx.bezierCurveTo(-13, -3, -14, 7, -11 + sway, 15);
    } else if (spec?.id === 'colobus_monkey') {
      ctx.bezierCurveTo(-18, -10 - bob, -22, 2, -26, 8);
    } else {
      ctx.bezierCurveTo(-14, -22 - bob, -18, -19 - bob, -20, -11 - bob);
    }
    ctx.stroke();
  }

  if (isBranchPerched) {
    // Perched hunched cleanly atop branch at y = 0, hands gripping slightly ahead
    drawArticulatedLeg(ctx, -6, -8, -4, 0, -0.7, isApe ? 3.8 : 2.5, 2.4, 1.9, dark, dark);
    drawArticulatedLeg(ctx, 6, -12, 8, 1, 0.4, isApe ? 4.2 : 2.4, 2.5, 2.0, dark, dark);

    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(-0.5, isApe ? -13.5 : -11.5, isApe ? 10.5 : 8.5, isApe ? 7.2 : 5.0, -0.52, 0, Math.PI * 2);
    ctx.fill();

    if (spec?.id === 'gorilla' || spec?.id === 'colobus_monkey') {
      ctx.fillStyle = lit;
      ctx.beginPath();
      ctx.ellipse(-2.5, isApe ? -16.5 : -13, isApe ? 6.0 : 5.6, isApe ? 3.0 : 2.6, -0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    const headLook = behavior === 'alert' ? Math.sin(timeSec * 1.9 + x * 0.03) * 1.1 : 0;
    const hx = (isApe ? 8.5 : 7.5) + headLook;
    const hy = isApe ? -22.5 : -19.0;
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.arc(hx, hy, isApe ? 5.1 : 4.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = spec?.id === 'mandrill' || spec?.id === 'chimpanzee' ? accent : dark;
    ctx.beginPath();
    ctx.ellipse(hx + 3.0, hy + 0.9, 2.7, 2.0, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#15100D';
    ctx.beginPath();
    ctx.arc(hx + 2.1, hy - 0.8, 0.8, 0, Math.PI * 2);
    ctx.fill();

    drawArticulatedLeg(ctx, -4, -8, -1, 1, -0.7, isApe ? 4.0 : 2.7, 2.5, 2.0, fur, dark);
    drawArticulatedLeg(ctx, 8, -12, 10, 1.5, 0.4, isApe ? 4.4 : 2.6, 2.6, 2.1, fur, dark);
    ctx.restore();
    return;
  }

  // Ground quadruped stride
  drawArticulatedLeg(ctx, -7, -11 - bob, -7 - stride, 0, -0.5, isApe ? 4.2 : 2.6, 2.5, 2.0, dark, dark);
  drawArticulatedLeg(ctx, 7, -14 - bob, 8 + stride, 0, 0.3, isApe ? 4.6 : 2.5, 2.6, 2.1, dark, dark);

  // Stocky ape torso or slender monkey back
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(0, (isApe ? -16 : -13.5) - bob, isApe ? 11.5 : 9.5, isApe ? 7.5 : 5.0, -0.32, 0, Math.PI * 2);
  ctx.fill();

  if (spec?.id === 'gorilla' || spec?.id === 'colobus_monkey') {
    // Silverback saddle or colobus white mantle cape
    ctx.fillStyle = lit;
    ctx.beginPath();
    ctx.ellipse(-2, (isApe ? -19 : -15) - bob, isApe ? 6.5 : 6.2, isApe ? 3.2 : 2.8, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head & expressive face/snout (mandrill colorful snout / baboon muzzle / chimp face)
  const hx = isApe ? 11.5 : 10.5;
  const hy = (isApe ? -24.5 : -20.5) - bob;
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.arc(hx, hy, isApe ? 5.2 : 4.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = spec?.id === 'mandrill' || spec?.id === 'chimpanzee' ? accent : dark;
  ctx.beginPath();
  ctx.ellipse(hx + 3.2, hy + 1.0, 2.8, 2.1, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#15100D';
  ctx.beginPath();
  ctx.arc(hx + 2.2, hy - 0.8, 0.8, 0, Math.PI * 2);
  ctx.fill();

  // Near limbs
  drawArticulatedLeg(ctx, -5, -11 - bob, -5 + stride, 0, -0.5, isApe ? 4.4 : 2.8, 2.6, 2.1, fur, dark);
  drawArticulatedLeg(ctx, 9, -14 - bob, 10 - stride, 0, 0.3, isApe ? 4.8 : 2.7, 2.8, 2.2, fur, dark);
  ctx.restore();
}

export function drawRealisticSmallMammal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  behavior: WildlifeBehavior,
  timeSec: number,
  light: WildlifeLight,
  motion?: WildlifeMotionOptions,
  spec?: WildlifeSpeciesSpec
) {
  const s = targetHeightPx / (spec?.normHeightPx ?? 20);
  const speedBlend = behavior === 'resting' ? 0 : (motion?.speedBlend ?? (behavior === 'walking' ? 1 : 0));
  const walkPhase = motion?.strideCycle ?? timeSec * 1.1;
  const main = atmoColor(spec?.coatMain ?? '#8F7558', light);
  const dark = atmoColor(spec?.coatDark ?? '#3A2E25', light);
  const lit = atmoColor(spec?.coatLight ?? '#D9D0C0', light);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  if (spec?.archetype === 'bat') {
    // Winged dusky bat in flight or hanging on branch
    const flap = Math.sin((motion?.wingPhase ?? timeSec * 12)) * 8;
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(0, -1);
    ctx.quadraticCurveTo(-5, -10 - flap, -13, -7 - flap);
    ctx.lineTo(-9, 1);
    ctx.lineTo(-4, -1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.2, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (spec?.id === 'meerkat' && behavior === 'alert') {
    // Upright sentinel lookout pose!
    drawAnimalGroundShadow(ctx, 7, 1.8, facing, light);
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(0, -9, 3.6, 8.2, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = main;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-2, -3);
    ctx.lineTo(-8, 0);
    ctx.stroke();
    ctx.fillStyle = lit;
    ctx.beginPath();
    ctx.arc(1.2, -18.5, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(2.6, -18.8, 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (!motion?.isCanopy) {
    drawAnimalGroundShadow(ctx, 10, 1.9, facing, light);
  }
  const hopY = spec?.archetype === 'lagomorph' && speedBlend > 0.15 ? -Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 5 * speedBlend : 0;
  ctx.translate(0, hopY);

  // Specialized silhouette per small mammal guild
  if (spec?.id === 'porcupine') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(-1, -7, 9.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Fanned black & white quills
    ctx.strokeStyle = lit;
    ctx.lineWidth = 1.2;
    for (let q = 0; q < 8; q++) {
      const ang = 2.2 + q * 0.22;
      ctx.beginPath();
      ctx.moveTo(-2, -9);
      ctx.lineTo(-2 + Math.cos(ang) * 14, -9 - Math.sin(ang) * 12);
      ctx.stroke();
    }
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(9, -6, 3.2, 2.4, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec?.archetype === 'lagomorph') {
    // Hare / Rabbit with long ears & cotton tail
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(-1, -6.5, 7.5, 4.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lit;
    ctx.beginPath();
    ctx.arc(-8.5, -6, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.arc(6.5, -10.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(4.8, -16.5, 1.3, 4.4, -0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec?.id === 'aardvark') {
    // Arched back, tubular snout & tall rabbit-like ears
    const step = Math.sin(walkPhase * Math.PI * 2) * 2.5 * speedBlend;
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(-1, -10, 10.5, 5.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, -12);
    ctx.lineTo(18, -6);
    ctx.lineTo(17, -4);
    ctx.lineTo(8, -7);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(8.5, -17, 1.5, 4.5, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo(-7 - step, 0);
    ctx.moveTo(5, -6);
    ctx.lineTo(6 + step, 0);
    ctx.stroke();
  } else if (spec?.id === 'rock_hyrax') {
    // Plump tailless Syrian Rock Hyrax (coney) perched or scurrying on rocks
    const step = Math.sin(walkPhase * Math.PI * 2) * 1.9 * speedBlend;
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(-0.5, -6.0, 8.6, 5.2, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lit;
    ctx.beginPath();
    ctx.ellipse(-1.0, -9.2, 4.8, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(7.8, -6.5, 3.2, 2.4, 0.12, 0, Math.PI * 2);
    ctx.fill();
    // Short rounded hyrax ears & blunt nose
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(5.8, -9.3, 1.35, 0, Math.PI * 2);
    ctx.arc(10.6, -6.2, 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-4.5, -2.8);
    ctx.lineTo(-5.0 - step, 0);
    ctx.moveTo(4.5, -2.8);
    ctx.lineTo(5.0 + step, 0);
    ctx.stroke();
  } else {
    // Scurrying rodent / badger / mongoose / pangolin / hedgehog
    const step = Math.sin(walkPhase * Math.PI * 2) * 2.4 * speedBlend;
    ctx.strokeStyle = main;
    ctx.lineWidth = spec?.archetype === 'rodent' ? 2.4 : 1.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7, -5);
    ctx.quadraticCurveTo(-14, spec?.id === 'squirrel' ? -13 : -4, -15, spec?.id === 'squirrel' ? -8 : -2);
    ctx.stroke();

    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(0, -5.2, 8.2, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    if (spec?.pattern === 'badger_mantle') {
      ctx.fillStyle = lit;
      ctx.beginPath();
      ctx.ellipse(-0.5, -7.8, 7.6, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(8.2, -5.5, 2.8, 2.1, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4, -3);
    ctx.lineTo(-5 - step, 0);
    ctx.moveTo(4, -3);
    ctx.lineTo(5 + step, 0);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawRealisticCamelid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  behavior: WildlifeBehavior,
  timeSec: number,
  light: WildlifeLight,
  motion?: WildlifeMotionOptions,
  spec?: WildlifeSpeciesSpec
) {
  const isCamel = spec?.id === 'camel';
  const s = targetHeightPx / (spec?.normHeightPx ?? 48);
  const speedBlend = motion?.speedBlend ?? (behavior === 'walking' ? 1 : 0);
  const walkPhase = motion?.strideCycle ?? timeSec * 0.72;
  const coat = atmoColor(spec?.coatMain ?? '#C88D48', light);
  const dark = atmoColor(spec?.coatDark ?? '#784C22', light);
  const lit = atmoColor(spec?.coatLight ?? '#E2B474', light);
  const belly = atmoColor(spec?.bellyColor ?? '#F5EFE4', light);

  const lf = sampleQuadrupedFoot(walkPhase + 0.0, spec?.strideHalfPx ?? 4.2, 2.8, speedBlend);
  const rh = sampleQuadrupedFoot(walkPhase + 0.25, spec?.strideHalfPx ?? 4.2, 2.5, speedBlend);
  const rf = sampleQuadrupedFoot(walkPhase + 0.5, spec?.strideHalfPx ?? 4.2, 2.8, speedBlend);
  const lh = sampleQuadrupedFoot(walkPhase + 0.75, spec?.strideHalfPx ?? 4.2, 2.5, speedBlend);
  const bob = speedBlend > 0.02 ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 0.85 * speedBlend : 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  drawAnimalGroundShadow(ctx, isCamel ? 19 : 14, 2.6, facing, light);
  drawArticulatedLeg(ctx, -9, -18 - bob, -10 + lh.x, lh.y, -0.9, 2.8, 1.7, 1.5, dark, '#281E14');
  drawArticulatedLeg(ctx, 8, -18 - bob, 9 + lf.x, lf.y, 0.5, 2.8, 1.7, 1.5, dark, '#281E14');

  // Torso (camel has dorsal hump; vicuna has lean high-altitude back)
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(0, -21 - bob, isCamel ? 14 : 11, isCamel ? 6.5 : 5.2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isCamel) {
    ctx.fillStyle = lit;
    ctx.beginPath();
    ctx.ellipse(-1, -28.5 - bob, 7.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pale fleece chest/bib characteristic of vicuna
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(7, -18.5 - bob, 4.2, 4.4, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Graceful S-curved camelid neck
  const grazingDrop = behavior === 'grazing' || behavior === 'drinking' ? 14 : 0;
  const hx = isCamel ? 18 : 14;
  const hy = (isCamel ? -39 : -37) + grazingDrop - bob;
  ctx.strokeStyle = coat;
  ctx.lineWidth = isCamel ? 5.6 : 4.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -21 - bob);
  ctx.quadraticCurveTo(13, -27 + grazingDrop * 0.4 - bob, hx, hy);
  ctx.stroke();

  // Delicate muzzle & alert pointed ears
  ctx.fillStyle = lit;
  ctx.beginPath();
  ctx.ellipse(hx + 2.4, hy + 0.5, isCamel ? 4.8 : 3.6, isCamel ? 2.6 : 2.1, 0.12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(hx - 0.6, hy - 3.6, 1.1, 2.8, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Short fluffy tail
  ctx.strokeStyle = coat;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-11, -22 - bob);
  ctx.quadraticCurveTo(-15, -20 - bob, -15.5, -16 - bob);
  ctx.stroke();

  drawArticulatedLeg(ctx, -7, -18 - bob, -8 + rh.x, rh.y, -0.9, 3.0, 1.8, 1.6, coat, '#281E14');
  drawArticulatedLeg(ctx, 10, -18 - bob, 11 + rf.x, rf.y, 0.5, 3.0, 1.8, 1.6, coat, '#281E14');
  ctx.restore();
}

export function drawRealisticBear(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  behavior: WildlifeBehavior,
  timeSec: number,
  light: WildlifeLight,
  motion?: WildlifeMotionOptions,
  spec?: WildlifeSpeciesSpec
) {
  const s = targetHeightPx / (spec?.normHeightPx ?? 40);
  const speedBlend = behavior === 'resting' ? 0 : (motion?.speedBlend ?? (behavior === 'walking' ? 1 : 0));
  const walkPhase = motion?.strideCycle ?? timeSec * 0.55;
  const coat = atmoColor(spec?.coatMain ?? '#4F3C2F', light);
  const dark = atmoColor(spec?.coatDark ?? '#291E17', light);
  const lit = atmoColor(spec?.coatLight ?? '#D9B98C', light);

  const lf = sampleQuadrupedFoot(walkPhase + 0.0, 3.8, 2.0, speedBlend);
  const rh = sampleQuadrupedFoot(walkPhase + 0.25, 3.8, 1.8, speedBlend);
  const rf = sampleQuadrupedFoot(walkPhase + 0.5, 3.8, 2.0, speedBlend);
  const lh = sampleQuadrupedFoot(walkPhase + 0.75, 3.8, 1.8, speedBlend);
  const bob = speedBlend > 0.02 ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 0.9 * speedBlend : 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  drawAnimalGroundShadow(ctx, 21, 3.2, facing, light);
  drawArticulatedLeg(ctx, -11, -12 - bob, -12 + lh.x, lh.y, -0.7, 5.2, 4.0, 2.6, dark, '#18120D');
  drawArticulatedLeg(ctx, 10, -13 - bob, 11 + lf.x, lf.y, 0.4, 5.4, 4.0, 2.6, dark, '#18120D');

  // Heavy Ursid torso & shoulder hump
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(-1, -18 - bob, 16.5, 9.2, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(8, -24 - bob, 7.5, 5.4, 0.1, 0, Math.PI * 2);
  ctx.fill();

  const headY = behavior === 'grazing' ? -15 - bob : -23 - bob;
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(18, headY, 6.2, 5.2, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = lit;
  ctx.beginPath();
  ctx.ellipse(22.5, headY + 1.2, 3.2, 2.1, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Rounded bear ears
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(15, headY - 4.8, 1.8, 0, Math.PI * 2);
  ctx.fill();

  drawArticulatedLeg(ctx, -9, -12 - bob, -10 + rh.x, rh.y, -0.7, 5.4, 4.1, 2.8, coat, '#18120D');
  drawArticulatedLeg(ctx, 12, -13 - bob, 13 + rf.x, rf.y, 0.4, 5.6, 4.2, 2.8, coat, '#18120D');
  ctx.restore();
}

export function drawCatalogWildlifeSample(
  ctx: CanvasRenderingContext2D,
  sample: {
    species: WildlifeSpecies;
    facing: number;
    behavior: WildlifeBehavior;
    hasHornsOrAntlers: boolean;
    coatVariant: number;
    phaseOffset: number;
    strideCycle: number;
    speedBlend: number;
    trunkGesture?: ElephantTrunkGesture;
    trunkLift?: number;
    trunkReach?: number;
    trunkCurl?: number;
    earFlare?: number;
    headLift?: number;
    vocalIntensity?: number;
    wingPhase?: number;
    glideFactor?: number;
    birdState?: BirdRenderState;
    isSubmerged?: boolean;
    isCanopy?: boolean;
    hopArc?: number;
    groupCount?: number;
  },
  screenX: number,
  screenY: number,
  targetHeightPx: number,
  timeSec: number,
  light: WildlifeLight
) {
  const spec = getSpeciesSpec(sample.species);
  const tLocal = timeSec + sample.phaseOffset;
  const motion: WildlifeMotionOptions = {
    strideCycle: sample.strideCycle,
    speedBlend: sample.speedBlend,
    trunkGesture: sample.trunkGesture,
    trunkLift: sample.trunkLift,
    trunkReach: sample.trunkReach,
    trunkCurl: sample.trunkCurl,
    earFlare: sample.earFlare,
    headLift: sample.headLift,
    vocalIntensity: sample.vocalIntensity,
    wingPhase: sample.wingPhase,
    glideFactor: sample.glideFactor,
    birdState: sample.birdState,
    isSubmerged: sample.isSubmerged,
    isCanopy: sample.isCanopy,
    hopArc: sample.hopArc,
    groupCount: sample.groupCount,
  };

  if (spec.category === 'bird') {
    drawRealisticBird(ctx, screenX, screenY, targetHeightPx, sample.facing, spec, tLocal, light, motion);
    return;
  }
  if (spec.category === 'reptile_amphibian') {
    drawRealisticReptileOrAmphibian(ctx, screenX, screenY, targetHeightPx, sample.facing, spec, tLocal, light, {
      ...motion,
      isAlert: sample.behavior === 'alert',
    });
    return;
  }
  if (spec.category === 'insect') {
    drawRealisticInsectOrSmallCreature(ctx, screenX, screenY, targetHeightPx, sample.facing, spec, tLocal, light, motion);
    return;
  }

  switch (spec.archetype) {
    case 'mammoth':
      drawRealisticMammoth(
        ctx,
        screenX,
        screenY,
        targetHeightPx,
        sample.facing,
        sample.behavior === 'resting' ? 'grazing' : sample.behavior,
        tLocal,
        light,
        motion
      );
      break;
    case 'elephant':
    case 'deinotherium':
      drawRealisticElephant(
        ctx,
        screenX,
        screenY,
        targetHeightPx,
        sample.facing,
        sample.behavior === 'resting' ? 'alert' : sample.behavior,
        tLocal,
        light,
        motion,
        spec
      );
      break;
    case 'giraffe':
    case 'okapi':
      drawRealisticGiraffe(ctx, screenX, screenY, targetHeightPx, sample.facing, sample.behavior, tLocal, light, motion, spec);
      break;
    case 'zebra':
      drawRealisticZebra(ctx, screenX, screenY, targetHeightPx, sample.facing, sample.behavior, tLocal, light, motion, spec);
      break;
    case 'bison':
      drawRealisticSteppeBison(
        ctx,
        screenX,
        screenY,
        targetHeightPx,
        sample.facing,
        sample.behavior === 'resting' ? 'grazing' : sample.behavior,
        tLocal,
        light,
        motion
      );
      break;
    case 'bovine':
      drawRealisticBovine(ctx, screenX, screenY, targetHeightPx, sample.facing, sample.behavior, tLocal, light, motion, spec);
      break;
    case 'rhino':
      drawRealisticRhino(ctx, screenX, screenY, targetHeightPx, sample.facing, sample.behavior, tLocal, light, motion, spec);
      break;
    case 'hippo':
      drawRealisticHippo(ctx, screenX, screenY, targetHeightPx, sample.facing, sample.behavior, tLocal, light, motion, spec);
      break;
    case 'suid':
      drawRealisticSuid(ctx, screenX, screenY, targetHeightPx, sample.facing, sample.behavior, tLocal, light, motion, spec);
      break;
    case 'big_cat':
    case 'small_cat':
      drawRealisticFeline(ctx, screenX, screenY, targetHeightPx, sample.facing, sample.behavior, tLocal, light, motion, spec);
      break;
    case 'hyena':
      drawRealisticHyena(ctx, screenX, screenY, targetHeightPx, sample.facing, sample.behavior, tLocal, light, motion, spec);
      break;
    case 'canid':
      drawRealisticCanidExtended(ctx, screenX, screenY, targetHeightPx, sample.facing, sample.behavior, tLocal, light, motion, spec);
      break;
    case 'ape':
    case 'monkey':
      drawRealisticPrimate(ctx, screenX, screenY, targetHeightPx, sample.facing, sample.behavior, tLocal, light, motion, spec);
      break;
    case 'burrower':
    case 'lagomorph':
    case 'rodent':
    case 'armored_mammal':
    case 'small_carnivore':
    case 'bat':
      drawRealisticSmallMammal(ctx, screenX, screenY, targetHeightPx, sample.facing, sample.behavior, tLocal, light, motion, spec);
      break;
    case 'deer':
      drawRealisticDeer(
        ctx,
        screenX,
        screenY,
        targetHeightPx,
        sample.facing,
        sample.hasHornsOrAntlers,
        sample.behavior,
        tLocal,
        light,
        sample.coatVariant,
        motion
      );
      break;
    case 'camelid':
      drawRealisticCamelid(
        ctx,
        screenX,
        screenY,
        targetHeightPx,
        sample.facing,
        sample.behavior,
        tLocal,
        light,
        motion,
        spec
      );
      break;
    case 'bear':
      drawRealisticBear(
        ctx,
        screenX,
        screenY,
        targetHeightPx,
        sample.facing,
        sample.behavior,
        tLocal,
        light,
        motion,
        spec
      );
      break;
    case 'antelope':
    default:
      drawRealisticAntelope(
        ctx,
        screenX,
        screenY,
        targetHeightPx,
        sample.facing,
        sample.hasHornsOrAntlers,
        sample.behavior,
        tLocal,
        light,
        sample.coatVariant,
        motion,
        spec
      );
      break;
  }
}
