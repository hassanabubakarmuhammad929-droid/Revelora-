import { WildlifeSpeciesSpec } from './wildlifeCatalog';

export type BirdRenderState =
  | 'flying'
  | 'perched'
  | 'walking'
  | 'wading'
  | 'swooping_insect';

export interface MicroWildlifeLight {
  sunHighlight: string;
  sunDirX: number;
  shadowDirX: number;
  shadowLength: number;
  shadowOpacity: number;
  atmosphereFade: number;
  skyHorizon: string;
}

export interface MicroWildlifeMotion {
  strideCycle?: number;
  speedBlend?: number;
  wingPhase?: number;
  glideFactor?: number;
  birdState?: BirdRenderState;
  isSubmerged?: boolean;
  isAlert?: boolean;
  hopArc?: number; // 0..1 jump elevation
  groupCount?: number;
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

function atmoColor(hex: string, light: MicroWildlifeLight): string {
  return lerpHex(hex, light.skyHorizon, light.atmosphereFade);
}

function drawMicroShadow(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  facing: number,
  light: MicroWildlifeLight,
  yOffset = 1
) {
  ctx.save();
  const reach = light.shadowDirX * facing * rx * 0.35 * light.shadowLength;
  ctx.fillStyle = `rgba(12, 9, 7, ${(light.shadowOpacity * 0.58).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(reach, yOffset, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawRealisticBird(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  spec: WildlifeSpeciesSpec,
  timeSec: number,
  light: MicroWildlifeLight,
  motion?: MicroWildlifeMotion
) {
  const s = Math.max(0.2, targetHeightPx / spec.normHeightPx);
  const state: BirdRenderState = motion?.birdState ?? 'flying';
  const speedBlend = motion?.speedBlend ?? (state === 'walking' ? 1 : 0);
  const walkPhase = motion?.strideCycle ?? timeSec * 1.4;
  const wingPhase = motion?.wingPhase ?? timeSec * 7.5;
  const glide = motion?.glideFactor ?? 0.65;

  const main = atmoColor(spec.coatMain, light);
  const dark = atmoColor(spec.coatDark, light);
  const lit = atmoColor(lerpHex(spec.coatLight, light.sunHighlight, 0.2), light);
  const belly = atmoColor(spec.bellyColor, light);
  const accent = atmoColor(spec.accentColor, light);

  // Fast crisp LOD if distant/tiny
  if (targetHeightPx < 9) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s * facing, s);
    const flapAmp = speedBlend > 0.05 ? Math.max(0.16, Math.min(1, glide)) : 0;
    const flap = state === 'flying' || state === 'swooping_insect' ? Math.sin(wingPhase) * 9.5 * flapAmp : 0;
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, -1 - flap);
    ctx.quadraticCurveTo(-4, -3 - flap * 0.45, 0, -2);
    ctx.quadraticCurveTo(4, -3 - flap * 0.45, 11, -1 - flap);
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  if (spec.archetype === 'ratite') {
    // Ostrich: massive feathered body, bare pink/grey thighs, long neck, plume tail
    const bob = speedBlend > 0.05 ? Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 1.8 * speedBlend : 0;
    const legA = Math.sin(walkPhase * Math.PI * 2) * 8 * speedBlend;
    const legB = Math.sin((walkPhase + 0.5) * Math.PI * 2) * 8 * speedBlend;
    drawMicroShadow(ctx, 18, 3.2, facing, light);

    // Far leg
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -24 - bob);
    ctx.lineTo(-4 + legB * 0.4, -12);
    ctx.lineTo(-1 + legB, -1);
    ctx.lineTo(3 + legB, 0);
    ctx.stroke();

    // Plumage body oval + white wing/tail plumes
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(-2, -31 - bob, 14, 9.5, -0.06, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = lit;
    ctx.beginPath();
    ctx.ellipse(-13, -31 - bob, 6.5, 4.8, 0.2, 0, Math.PI * 2);
    ctx.ellipse(-4, -30 - bob, 8.5, 5.2, -0.05, 0, Math.PI * 2);
    ctx.fill();

    // Long slender neck + small flat head + beak
    const neckSway = Math.sin(timeSec * 2.1 + x * 0.02) * 1.4;
    ctx.strokeStyle = belly;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(9, -34 - bob);
    ctx.quadraticCurveTo(13, -46 - bob, 11 + neckSway, -58 - bob);
    ctx.stroke();

    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(12 + neckSway, -59.5 - bob, 3.6, 2.2, 0.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(15 + neckSway, -60 - bob);
    ctx.lineTo(19.5 + neckSway, -59 - bob);
    ctx.lineTo(15 + neckSway, -58 - bob);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#15110E';
    ctx.beginPath();
    ctx.arc(13 + neckSway, -60 - bob, 0.8, 0, Math.PI * 2);
    ctx.fill();

    // Near leg
    ctx.strokeStyle = belly;
    ctx.lineWidth = 2.7;
    ctx.beginPath();
    ctx.moveTo(1, -24 - bob);
    ctx.lineTo(-1 + legA * 0.4, -12);
    ctx.lineTo(2 + legA, -1);
    ctx.lineTo(6 + legA, 0);
    ctx.stroke();

    ctx.restore();
    return;
  }

  if (spec.archetype === 'wader') {
    const isFlying = state === 'flying' || state === 'swooping_insect';
    const isWading = state === 'wading';
    const isStork = spec.id === 'stork';
    if (isFlying) {
      const flapAmp = speedBlend > 0.05 ? Math.max(0.16, Math.min(1, glide)) : 0;
      const flap = Math.sin(wingPhase) * 12.5 * flapAmp;
      // Extended trailing legs & long neck in flight
      ctx.strokeStyle = isStork || spec.id === 'flamingo' ? accent : dark;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(-24, 2);
      ctx.stroke();

      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Flying neck & pointed bill
      ctx.strokeStyle = main;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(8, -1);
      ctx.quadraticCurveTo(15, -3, 22, -2);
      ctx.stroke();
      if (isStork) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(22, -2);
        ctx.lineTo(28.5, -1.6);
        ctx.stroke();
      }

      // Broad flapping wings sweeping clearly above and below the body
      ctx.fillStyle = lit;
      ctx.beginPath();
      ctx.moveTo(3, -1);
      ctx.quadraticCurveTo(-2, -6 - flap * 1.15, -16, -3 - flap);
      ctx.quadraticCurveTo(-9, -2 - flap * 0.35, -4, 0);
      ctx.closePath();
      ctx.fill();

      if (isStork) {
        // White Stork iconic black primary/trailing flight feathers
        ctx.strokeStyle = dark;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-4, -0.2);
        ctx.quadraticCurveTo(-10, -2.5 - flap * 0.45, -16, -3 - flap);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Grounded or wading wader (heron, egret, flamingo, crane, stork)
    const walkSwing = Math.sin(walkPhase * Math.PI * 2) * 5 * speedBlend;
    const peckDip = Math.max(0, Math.sin(timeSec * 1.4 + x * 0.03)) > 0.85 ? 8 : 0;
    if (!isWading) {
      drawMicroShadow(ctx, 11, 2.2, facing, light);
    } else {
      ctx.strokeStyle = 'rgba(235, 248, 255, 0.38)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, -1, 10 + Math.sin(timeSec * 3) * 2, 2.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Stilt legs (coral-red for White Stork & Flamingo)
    const footY = isWading ? 3 : 0;
    ctx.strokeStyle = spec.id === 'flamingo' || isStork ? accent : '#3B342D';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-2, -21);
    ctx.lineTo(-3 - walkSwing * 0.4, -10);
    ctx.lineTo(-1 - walkSwing, footY);
    ctx.moveTo(2, -21);
    ctx.lineTo(1 + walkSwing * 0.4, -10);
    ctx.lineTo(3 + walkSwing, footY);
    ctx.stroke();

    // Body
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(0, -24, 10.5, 5.2, -0.15, 0, Math.PI * 2);
    ctx.fill();
    if (isStork) {
      // Folded black primary wing feathers along rear flank
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.ellipse(-3.5, -23.2, 7.0, 2.4, -0.16, 0, Math.PI * 2);
      ctx.fill();
    } else if (spec.id === 'crane') {
      // Common Crane dark trailing tertial bustle
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.ellipse(-9.0, -22.2, 4.2, 2.6, 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = lit;
    ctx.beginPath();
    ctx.ellipse(isStork ? 1.5 : -2, -25.2, 6.2, 2.8, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Characteristic neck & head
    const headX = spec.id === 'flamingo' ? 11 : 10;
    const headY = (spec.id === 'flamingo' ? -39 : -38) + peckDip * 0.8;
    ctx.strokeStyle = spec.id === 'crane' ? dark : main;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(7, -25);
    if (spec.id === 'flamingo' || spec.id === 'heron' || spec.id === 'egret') {
      ctx.bezierCurveTo(13, -29, 5, -35, headX, headY);
    } else {
      ctx.lineTo(headX, headY);
    }
    ctx.stroke();

    ctx.fillStyle = spec.id === 'crane' ? dark : main;
    ctx.beginPath();
    ctx.arc(headX, headY, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Crown / crest accents (Eurasian Common Crane red crown cap, secretary bird quills)
    if (spec.id === 'crane') {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(headX - 0.5, headY - 2.2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (spec.id === 'secretary_bird') {
      ctx.strokeStyle = dark;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(headX - 1, headY - 1);
      ctx.lineTo(headX - 7, headY - 4);
      ctx.moveTo(headX - 1, headY);
      ctx.lineTo(headX - 6.5, headY - 1);
      ctx.stroke();
    }

    // Specialized beak
    ctx.fillStyle = accent;
    ctx.beginPath();
    if (spec.id === 'flamingo') {
      ctx.moveTo(headX + 2, headY);
      ctx.quadraticCurveTo(headX + 6, headY + 1, headX + 4.5, headY + 5);
      ctx.lineTo(headX + 1.5, headY + 2);
    } else if (spec.id === 'ibis') {
      ctx.moveTo(headX + 2, headY - 1);
      ctx.quadraticCurveTo(headX + 8, headY, headX + 10, headY + 4);
      ctx.lineTo(headX + 2, headY + 1);
    } else {
      ctx.moveTo(headX + 2, headY - 1.2);
      ctx.lineTo(headX + 10, headY + 0.5);
      ctx.lineTo(headX + 2, headY + 1.4);
    }
    ctx.closePath();
    ctx.fill();

    ctx.restore();
    return;
  }

  // Flying birds (raptor, tropical_bird, songbird, swallow_swift, ground_bird)
  if (state === 'flying' || state === 'swooping_insect') {
    const wingSpan = spec.archetype === 'raptor' ? 19 : spec.archetype === 'swallow_swift' ? 14 : 12;
    const flapAmp = speedBlend > 0.05 ? Math.max(0.16, Math.min(1, glide)) : 0;
    const flap = Math.sin(wingPhase) * (spec.archetype === 'raptor' ? 12.5 : 10.5) * flapAmp;
    const pitch = state === 'swooping_insect' ? 0.25 : Math.sin(wingPhase) * 0.08 * flapAmp;

    ctx.rotate(pitch);

    // Tail (forked on swallow/falcon, broad fan on eagle/vulture, long tail on hornbill/turaco)
    ctx.fillStyle = dark;
    ctx.beginPath();
    if (spec.archetype === 'swallow_swift') {
      ctx.moveTo(-6, 0);
      ctx.lineTo(-15, -3.5);
      ctx.lineTo(-10, 0);
      ctx.lineTo(-15, 3.5);
    } else if (spec.archetype === 'tropical_bird') {
      ctx.moveTo(-6, -1.5);
      ctx.lineTo(-19, -2.5);
      ctx.lineTo(-19, 2.5);
      ctx.lineTo(-6, 1.5);
    } else {
      ctx.moveTo(-6, -1);
      ctx.lineTo(-13, -3.5);
      ctx.lineTo(-13, 3.5);
      ctx.lineTo(-6, 1);
    }
    ctx.closePath();
    ctx.fill();

    // Far wing sweeping up and down across centerline
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(2, -1);
    ctx.quadraticCurveTo(-2, -wingSpan * 0.25 - flap * 0.95, -wingSpan * 0.85, -wingSpan * 0.14 - flap);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fill();

    // Streamlined body & head
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.5, 3.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(1, 1.3, 5.2, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = spec.id === 'eagle' ? lit : main;
    ctx.beginPath();
    ctx.arc(7.5, -0.5, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Beak (open snap if catching insects!)
    ctx.fillStyle = accent;
    ctx.beginPath();
    if (state === 'swooping_insect') {
      ctx.moveTo(9.5, -1);
      ctx.lineTo(13.5, -2.5);
      ctx.lineTo(10, 0);
      ctx.lineTo(13, 2);
      ctx.lineTo(9.5, 1);
    } else {
      ctx.moveTo(9.5, -1.3);
      ctx.lineTo(spec.id === 'hornbill' ? 15.5 : 13, 0);
      ctx.lineTo(9.5, 1.2);
    }
    ctx.closePath();
    ctx.fill();

    // Near wing with full upstroke & downstroke amplitude
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.moveTo(3, 0);
    ctx.quadraticCurveTo(0, -wingSpan * 0.28 - flap * 1.15, -wingSpan, -wingSpan * 0.15 - flap);
    ctx.quadraticCurveTo(-wingSpan * 0.45, -flap * 0.35, -3, 1);
    ctx.closePath();
    ctx.fill();

    if (spec.archetype === 'tropical_bird') {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.ellipse(-5, -wingSpan * 0.12 - flap * 0.55, 4.2, 1.5, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  // Perched or ground-walking bird
  const isWalking = state === 'walking';
  const headBob = isWalking ? Math.sin(walkPhase * Math.PI * 4) * 1.1 : Math.sin(timeSec * 2.2 + x * 0.03) * 0.5;
  const stepX = isWalking ? Math.sin(walkPhase * Math.PI * 2) * 3.5 * speedBlend : 0;

  if (isWalking) {
    drawMicroShadow(ctx, 8, 2.0, facing, light);
  }

  // Legs
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-1.5, -6);
  ctx.lineTo(-1.5 - stepX, 0);
  ctx.moveTo(1.5, -6);
  ctx.lineTo(1.5 + stepX, 0);
  ctx.stroke();

  // Peacock ornate tail train or standard tail
  if (spec.id === 'peacock') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-4, -10);
    ctx.lineTo(-26, -6);
    ctx.lineTo(-24, -1);
    ctx.lineTo(-3, -6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent;
    for (let e = 0; e < 3; e++) {
      ctx.beginPath();
      ctx.arc(-11 - e * 5, -5.5 + e * 1.1, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-4, -9);
    ctx.lineTo(-14, spec.archetype === 'tropical_bird' ? -4 : -7);
    ctx.lineTo(-13, spec.archetype === 'tropical_bird' ? -1 : -4.5);
    ctx.lineTo(-3, -6.5);
    ctx.closePath();
    ctx.fill();
  }

  // Plump chest & wing body
  const bodyAngle = spec.archetype === 'raptor' || spec.id === 'woodpecker' ? -0.82 : -0.36;
  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.ellipse(0, -10.5, spec.archetype === 'ground_bird' ? 8.5 : 6.8, 4.6, bodyAngle, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(1.5, -10, 4.4, 3.1, bodyAngle, 0, Math.PI * 2);
  ctx.fill();

  if (spec.pattern === 'speckled') {
    ctx.fillStyle = lit;
    for (let spI = 0; spI < 5; spI++) {
      ctx.beginPath();
      ctx.arc(-4 + spI * 2.1, -11 + (spI % 2) * 2.2, 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Head
  const hx = (spec.archetype === 'ground_bird' ? 6.5 : 4.5) + headBob * 0.5;
  const hy = spec.archetype === 'raptor' ? -17.5 : -15.5;
  ctx.fillStyle = spec.id === 'eagle' ? lit : main;
  ctx.beginPath();
  ctx.arc(hx, hy, spec.id === 'owl' ? 3.8 : 3.0, 0, Math.PI * 2);
  ctx.fill();

  if (spec.id === 'turaco' || spec.id === 'woodpecker' || spec.id === 'peacock') {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(hx - 1, hy - 2.6);
    ctx.lineTo(hx + 1.5, hy - 5.6);
    ctx.lineTo(hx - 3, hy - 3.6);
    ctx.closePath();
    ctx.fill();
  }

  // Beak
  ctx.fillStyle = accent;
  ctx.beginPath();
  if (spec.id === 'hornbill') {
    ctx.moveTo(hx + 2, hy - 1.5);
    ctx.quadraticCurveTo(hx + 8, hy - 3.2, hx + 9.5, hy + 0.5);
    ctx.lineTo(hx + 2, hy + 1.4);
  } else if (spec.archetype === 'raptor') {
    ctx.moveTo(hx + 2.2, hy - 1.2);
    ctx.quadraticCurveTo(hx + 5.8, hy - 0.6, hx + 4.8, hy + 2.0);
    ctx.lineTo(hx + 2.0, hy + 0.8);
  } else {
    ctx.moveTo(hx + 2.2, hy - 1.0);
    ctx.lineTo(hx + (spec.id === 'kingfisher' || spec.id === 'sunbird' ? 7.8 : 5.2), hy + 0.2);
    ctx.lineTo(hx + 2.2, hy + 1.1);
  }
  ctx.closePath();
  ctx.fill();

  // Bright eye
  ctx.fillStyle = spec.id === 'owl' ? '#EAB308' : '#14100D';
  ctx.beginPath();
  ctx.arc(hx + 1.0, hy - 0.6, spec.id === 'owl' ? 1.1 : 0.75, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawRealisticReptileOrAmphibian(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  spec: WildlifeSpeciesSpec,
  timeSec: number,
  light: MicroWildlifeLight,
  motion?: MicroWildlifeMotion
) {
  const s = Math.max(0.2, targetHeightPx / spec.normHeightPx);
  const speedBlend = motion?.speedBlend ?? 0;
  const walkPhase = motion?.strideCycle ?? timeSec * 0.9;
  const isSubmerged = Boolean(motion?.isSubmerged);
  const isAlert = Boolean(motion?.isAlert);
  const hopArc = motion?.hopArc ?? 0;

  const main = atmoColor(spec.coatMain, light);
  const dark = atmoColor(spec.coatDark, light);
  const lit = atmoColor(lerpHex(spec.coatLight, light.sunHighlight, 0.2), light);
  const belly = atmoColor(spec.bellyColor, light);
  const accent = atmoColor(spec.accentColor, light);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  if (spec.archetype === 'crocodilian') {
    if (isSubmerged) {
      // Emerging snout, brow ridges & dorsal scutes along water ripple line
      ctx.strokeStyle = 'rgba(226, 244, 248, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-26, 1.5);
      ctx.quadraticCurveTo(0, 3.2, 26, 1.2);
      ctx.stroke();

      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(-22, 0.5);
      ctx.lineTo(-14, -2.5);
      ctx.lineTo(-5, -1.5);
      ctx.lineTo(4, -3.5);
      ctx.lineTo(10, -4.5);
      ctx.lineTo(14, -2.0);
      ctx.lineTo(24, -1.8);
      ctx.lineTo(25, 0.8);
      ctx.closePath();
      ctx.fill();

      // Glowing/alert eye
      ctx.fillStyle = '#E5B238';
      ctx.beginPath();
      ctx.arc(10.5, -3.3, 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    drawMicroShadow(ctx, 26, 3.0, facing, light);
    const step = Math.sin(walkPhase * Math.PI * 2) * 3.5 * speedBlend;

    // Armored tail with scutes
    const tailWag = Math.sin(timeSec * 1.4 + x * 0.02) * 2.2;
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-14, -6);
    ctx.quadraticCurveTo(-28, -4 + tailWag * 0.5, -38, -2 + tailWag);
    ctx.lineTo(-14, -1);
    ctx.closePath();
    ctx.fill();

    // Body + pale belly edge
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(-1, -5.5, 16, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(-1, -2.4, 13, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dorsal armor ridges
    ctx.fillStyle = dark;
    for (let r = -12; r <= 8; r += 4) {
      ctx.beginPath();
      ctx.moveTo(r - 1.5, -9);
      ctx.lineTo(r, -11.5);
      ctx.lineTo(r + 1.5, -9);
      ctx.fill();
    }

    // Long toothed snout & raised eye ridge
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.moveTo(11, -7.5);
    ctx.lineTo(16, -9.5);
    ctx.lineTo(20, -6.8);
    ctx.lineTo(31, -5.6);
    ctx.lineTo(31, -2.8);
    ctx.lineTo(13, -2.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#D9B44A';
    ctx.beginPath();
    ctx.arc(16.5, -7.8, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Sprawling short clawed legs
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(-13 - step, -1);
    ctx.lineTo(-10 - step, 0);
    ctx.moveTo(9, -4);
    ctx.lineTo(11 + step, -1);
    ctx.lineTo(14 + step, 0);
    ctx.stroke();

    ctx.restore();
    return;
  }

  if (spec.archetype === 'snake') {
    const slitherPhase = walkPhase * Math.PI * 2 + timeSec * (speedBlend > 0.1 ? 3.2 : 1.1);
    const hoodLift = spec.id === 'cobra' && (isAlert || Math.sin(timeSec * 0.7 + x) > 0.55) ? 9 : 0;

    drawMicroShadow(ctx, 18, 2.0, facing, light);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const segs = 12;
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i <= segs; i++) {
      const frac = i / segs;
      const sx = -20 + frac * 34;
      const wave = Math.sin(slitherPhase - frac * 5.2) * (2.6 + (1 - frac) * 1.4);
      const lift = frac > 0.72 && hoodLift > 0 ? ((frac - 0.72) / 0.28) * hoodLift : 0;
      pts.push({ x: sx, y: -1.6 + Math.sin(wave * 0.5) * 1.2 - lift });
    }

    ctx.strokeStyle = dark;
    ctx.lineWidth = spec.id === 'python' || spec.id === 'puff_adder' ? 4.4 : 3.0;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();

    ctx.strokeStyle = main;
    ctx.lineWidth = spec.id === 'python' || spec.id === 'puff_adder' ? 3.4 : 2.2;
    ctx.stroke();

    // Pattern markings (python blotches / puff adder chevrons)
    if (spec.pattern === 'spots_rosette' || spec.pattern === 'banded') {
      ctx.fillStyle = lit;
      for (let i = 2; i < pts.length - 1; i += 2) {
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const head = pts[pts.length - 1];
    if (hoodLift > 0) {
      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.ellipse(head.x - 1.5, head.y + 3.2, 3.8, 5.2, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lit;
      ctx.beginPath();
      ctx.ellipse(head.x - 1.2, head.y + 3.2, 2.0, 3.2, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(head.x + 2, head.y, 2.8, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flicking forked tongue
    if (Math.sin(timeSec * 4.5 + x) > 0.3) {
      ctx.strokeStyle = '#C83B32';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(head.x + 4.5, head.y);
      ctx.lineTo(head.x + 7.5, head.y);
      ctx.lineTo(head.x + 9, head.y - 1);
      ctx.moveTo(head.x + 7.5, head.y);
      ctx.lineTo(head.x + 9, head.y + 1);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (spec.archetype === 'chelonian') {
    drawMicroShadow(ctx, 13, 2.6, facing, light);
    const step = Math.sin(walkPhase * Math.PI * 2) * 2.2 * speedBlend;
    const headExt = 2.0 + Math.sin(timeSec * 1.3 + x) * 0.8;

    // Plodding sturdy tortoise legs
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.roundRect(-9 - step * 0.5, -5, 3.8, 5.2, 1.5);
    ctx.roundRect(5 + step * 0.5, -5, 3.8, 5.2, 1.5);
    ctx.fill();

    // Extended neck & blunt tortoise head
    ctx.strokeStyle = belly;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(8, -6);
    ctx.lineTo(13 + headExt, -8);
    ctx.stroke();
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(14 + headExt, -8.2, 2.6, 1.9, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#15100D';
    ctx.beginPath();
    ctx.arc(15.2 + headExt, -8.6, 0.65, 0, Math.PI * 2);
    ctx.fill();

    // Domed leopard tortoise / flatter terrapin carapace
    const domeH = spec.id === 'tortoise' ? 11 : 6.5;
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.quadraticCurveTo(-11, -4 - domeH * 1.4, 0, -4 - domeH * 1.4);
    ctx.quadraticCurveTo(11, -4 - domeH * 1.3, 11, -4);
    ctx.closePath();
    ctx.fill();

    // Shell scute rosettes
    ctx.fillStyle = dark;
    for (const [sx, sy] of [[-5, -7], [0, -10], [5, -7]]) {
      ctx.beginPath();
      ctx.ellipse(sx, spec.id === 'tortoise' ? sy : sy * 0.65, 2.3, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (spec.archetype === 'amphibian') {
    const hopY = hopArc > 0 ? -Math.sin(hopArc * Math.PI) * 14 : 0;
    const croakPulse = spec.id !== 'salamander' && hopArc <= 0.01 ? Math.max(0, Math.sin(timeSec * 4.5 + x)) * 1.6 : 0;
    drawMicroShadow(ctx, 7, 1.8, facing, light);

    if (spec.id === 'salamander') {
      const wag = Math.sin(walkPhase * Math.PI * 2) * 2.4;
      ctx.strokeStyle = main;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, -2.5 + wag);
      ctx.quadraticCurveTo(-6, -2.8, 6, -3.2);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(-2, -3.5, 0.9, 0, Math.PI * 2);
      ctx.arc(2, -3.7, 0.9, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Frog / toad crouching or leaping in parabolic arc
      ctx.translate(0, hopY);
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.ellipse(-4, -2.2, 3.6, 2.2, -0.35, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.ellipse(0, -4.5, 5.8, 3.5, -0.32, 0, Math.PI * 2);
      ctx.fill();

      // Inflating throat vocal sac
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(3.6, -2.5 + croakPulse * 0.4, 2.4 + croakPulse * 0.5, 1.5 + croakPulse * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Prominent eyes
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(3.8, -7.2, 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#120E0B';
      ctx.beginPath();
      ctx.arc(4.1, -7.3, 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Lizards (monitor, agama, chameleon, gecko, skink)
  drawMicroShadow(ctx, 14, 2.2, facing, light);
  const step = Math.sin(walkPhase * Math.PI * 2) * 3.0 * speedBlend;
  const tailSway = Math.sin(timeSec * 2.2 + x) * 1.8;
  const headBob = spec.id === 'agama' ? Math.abs(Math.sin(timeSec * 5.2 + x)) * 1.5 : 0;

  // Tail (curled spiral for chameleon, long whip for monitor/agama/skink)
  ctx.strokeStyle = dark;
  ctx.lineWidth = spec.id === 'chameleon' ? 2.0 : 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (spec.id === 'chameleon') {
    ctx.moveTo(-7, -5);
    ctx.bezierCurveTo(-15, -6, -15, 0, -10, -1);
  } else {
    ctx.moveTo(-8, -3.5);
    ctx.quadraticCurveTo(-19, -2.5 + tailSway, -27, -1 + tailSway);
  }
  ctx.stroke();

  // Legs
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-6, -4);
  ctx.lineTo(-8 - step, 0);
  ctx.moveTo(5, -4);
  ctx.lineTo(7 + step, 0);
  ctx.stroke();

  // Body & crest
  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.ellipse(0, -5, 9.5, spec.id === 'chameleon' ? 4.4 : 2.9, -0.06, 0, Math.PI * 2);
  ctx.fill();

  if (spec.id === 'agama') {
    // Vivid terracotta/orange head & tail tip contrast on rainbow agama
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.ellipse(10.5, -6.2 - headBob, 3.6, 2.2, 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = spec.id === 'chameleon' ? lit : main;
    ctx.beginPath();
    ctx.ellipse(10.5, -6.2 - headBob, 4.0, 2.3, 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#15110D';
  ctx.beginPath();
  ctx.arc(11.4, -6.6 - headBob, 0.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawRealisticInsectOrSmallCreature(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  targetHeightPx: number,
  facing: number,
  spec: WildlifeSpeciesSpec,
  timeSec: number,
  light: MicroWildlifeLight,
  motion?: MicroWildlifeMotion
) {
  const s = Math.max(0.45, targetHeightPx / spec.normHeightPx);
  const walkPhase = motion?.strideCycle ?? timeSec * 2.2;
  const wingPhase = motion?.wingPhase ?? timeSec * 16;
  const hopArc = motion?.hopArc ?? 0;

  const main = atmoColor(spec.coatMain, light);
  const dark = atmoColor(spec.coatDark, light);
  const lit = atmoColor(spec.coatLight, light);
  const accent = atmoColor(spec.accentColor, light);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * facing, s);

  if (spec.archetype === 'winged_insect') {
    if (spec.id === 'firefly') {
      const pulse = 0.45 + 0.55 * Math.max(0, Math.sin(timeSec * 3.1 + x * 0.05));
      const glow = ctx.createRadialGradient(-2, 0, 0.5, -2, 0, 11 * pulse);
      glow.addColorStop(0, `rgba(255, 238, 125, ${(0.85 * pulse).toFixed(2)})`);
      glow.addColorStop(0.5, `rgba(245, 190, 62, ${(0.35 * pulse).toFixed(2)})`);
      glow.addColorStop(1, 'rgba(245, 190, 62, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(-2, 0, 11 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.8, 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(-2.2, 0, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (spec.id === 'butterfly') {
      const wingAngle = Math.sin(wingPhase * 0.9);
      const wingH = Math.max(0.22, Math.abs(wingAngle));

      // Slender dark abdomen + antennae
      ctx.strokeStyle = dark;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-3.5, 0);
      ctx.lineTo(3.5, 0);
      ctx.moveTo(3.5, -0.5);
      ctx.quadraticCurveTo(5.5, -2.5, 6.2, -3.2);
      ctx.stroke();

      // Forewing & hindwing with black monarch border & pale spots
      ctx.fillStyle = main;
      ctx.strokeStyle = dark;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(0, -0.4);
      ctx.bezierCurveTo(-1, -7.5 * wingH, 4.5, -9 * wingH, 5.5, -2.5 * wingH);
      ctx.bezierCurveTo(3.5, 0.5, -4, 3.2 * wingH, -4.8, -1.5 * wingH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = lit;
      ctx.beginPath();
      ctx.arc(2.5, -4.2 * wingH, 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (spec.id === 'dragonfly') {
      const shimmer = 0.5 + 0.5 * Math.sin(wingPhase * 1.4);
      // Needle iridescent body
      ctx.strokeStyle = main;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-7.5, 0);
      ctx.lineTo(4.5, 0);
      ctx.stroke();
      ctx.fillStyle = lit;
      ctx.beginPath();
      ctx.arc(4.8, -0.2, 1.3, 0, Math.PI * 2);
      ctx.fill();

      // Double translucent veined wings
      ctx.fillStyle = `rgba(215, 240, 248, ${(0.48 + shimmer * 0.25).toFixed(2)})`;
      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.ellipse(0.5, -3.6, 5.2, 1.5, -0.32, 0, Math.PI * 2);
      ctx.ellipse(-1.4, -2.8, 4.4, 1.3, -0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Bee, mosquito, fly
    const buzzY = Math.sin(wingPhase * 1.3) * 0.6;
    ctx.fillStyle = 'rgba(232, 242, 250, 0.65)';
    ctx.beginPath();
    ctx.ellipse(-0.5, -2.6 + buzzY, 2.8, 1.3, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(0, 0, 2.6, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (spec.id === 'bee') {
      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-0.8, -1.2);
      ctx.lineTo(-0.8, 1.2);
      ctx.moveTo(0.8, -1.2);
      ctx.lineTo(0.8, 1.2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Crawler insects & arachnids / myriapods
  const count = Math.max(1, motion?.groupCount ?? 1);
  for (let i = 0; i < count; i++) {
    ctx.save();
    const trailOffset = i * -11;
    const hopY = hopArc > 0 && i === 0 ? -Math.sin(hopArc * Math.PI) * 9 : 0;
    ctx.translate(trailOffset, hopY);

    if (spec.id === 'ant' || spec.id === 'termite') {
      const scuttle = Math.sin(walkPhase * Math.PI * 2 + i * 1.1) * 1.1;
      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.ellipse(-2.6, -1.5, 1.6, 1.1, 0.1, 0, Math.PI * 2); // gaster
      ctx.ellipse(0, -1.6, 1.0, 0.7, 0, 0, Math.PI * 2); // thorax
      ctx.arc(2.1, -1.8, 1.0, 0, Math.PI * 2); // head
      ctx.fill();

      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(-0.8, -1.3);
      ctx.lineTo(-1.4 + scuttle, 0);
      ctx.moveTo(0.3, -1.3);
      ctx.lineTo(0.4 - scuttle, 0);
      ctx.moveTo(2.4, -2.3);
      ctx.lineTo(4.0, -3.6);
      ctx.stroke();
    } else if (spec.id === 'scorpion') {
      // Armored body + raised pincers + overhead curved stinger tail
      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.ellipse(0, -2.5, 4.4, 1.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = dark;
      ctx.lineWidth = 1.45;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, -2.8);
      ctx.bezierCurveTo(-8.5, -5.5, -7, -10.5, -2.5, -9.5);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(-2.0, -9.2, 0.85, 0, Math.PI * 2);
      ctx.fill();
      // Front chelae pincers
      ctx.strokeStyle = dark;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(4, -2.5);
      ctx.lineTo(7.5, -4.2);
      ctx.lineTo(9.0, -3.2);
      ctx.stroke();
    } else if (spec.id === 'centipede' || spec.id === 'millipede') {
      const wave = walkPhase * Math.PI * 2 + i;
      ctx.strokeStyle = main;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let seg = 0; seg <= 6; seg++) {
        const sx = -8 + seg * 2.5;
        const sy = -1.6 + Math.sin(wave + seg * 0.9) * 0.8;
        if (seg === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 0.7;
      for (let seg = 0; seg <= 5; seg++) {
        const sx = -7 + seg * 2.5;
        const legX = Math.sin(wave + seg * 1.1) * 0.8;
        ctx.beginPath();
        ctx.moveTo(sx, -1.2);
        ctx.lineTo(sx + legX, 0);
        ctx.stroke();
      }
    } else if (spec.id === 'spider') {
      // Subtle silk thread when in vegetation/above ground
      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.ellipse(-1.5, -2.6, 2.2, 1.7, 0, 0, Math.PI * 2);
      ctx.arc(1.2, -2.2, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.8;
      for (let l = -1; l <= 2; l++) {
        ctx.beginPath();
        ctx.moveTo(l * 1.1, -2.2);
        ctx.lineTo(l * 2.2 - 1.5, -4.2);
        ctx.lineTo(l * 2.8 - 1.5, 0);
        ctx.stroke();
      }
    } else if (spec.id === 'grasshopper' || spec.id === 'cricket') {
      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.ellipse(0, -3.0, 4.6, 1.6, -0.08, 0, Math.PI * 2);
      ctx.fill();
      // Powerful folded jumping hind femur
      ctx.strokeStyle = lit;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-1, -3);
      ctx.lineTo(-3.5, -6.2);
      ctx.lineTo(-5.5, 0);
      ctx.stroke();
      // Antennae
      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(4.5, -3.6);
      ctx.lineTo(8.5, -5.5);
      ctx.stroke();
    } else {
      // Domed glossy beetle
      const scuttle = Math.sin(walkPhase * Math.PI * 2) * 0.8;
      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.ellipse(0, -2.4, 3.8, 2.2, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = lit;
      ctx.beginPath();
      ctx.ellipse(0.5, -3.4, 1.8, 0.8, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-2, -1);
      ctx.lineTo(-2.5 + scuttle, 0);
      ctx.moveTo(0, -1);
      ctx.lineTo(0 - scuttle, 0);
      ctx.moveTo(2, -1);
      ctx.lineTo(2.5 + scuttle, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}
