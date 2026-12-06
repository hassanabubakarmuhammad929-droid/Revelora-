import { CommunityPresetKind, TimeOfDay, Video4OverlayKind } from '../types/animation';
import { drawCampMemberFigure } from './hygieneRenderer';

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

// ============================================================================
// HAND-HELD VIDEO 4 PROPS
// ============================================================================

export function drawSkinWaterContainerProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  tiltRad = 0,
  swayRad = 0,
  options?: {
    fillLevel?: number;
    submergedDepth?: number;
    waterSurfaceScreenY?: number;
    wetDripLevel?: number;
    pouring?: number;
    timeSec?: number;
  }
): void {
  const f = clamp(options?.fillLevel ?? 0.45, 0, 1);
  const sub = clamp(options?.submergedDepth ?? 0, 0, 1);
  const wetDrip = clamp(options?.wetDripLevel ?? 0, 0, 1);
  const pour = clamp(options?.pouring ?? 0, 0, 1);
  const pourFillAllow = clamp((f - 0.015) / 0.065, 0, 1);
  const effectivePour = pour * (pourFillAllow * pourFillAllow * (3 - 2 * pourFillAllow));
  const timeSec = options?.timeSec ?? 0;
  const totalRot = tiltRad + swayRad;
  const bulge = lerp(0.78, 1.22, f);
  const bellyDrop = lerp(0, 2.4, f);

  const traceSkinPouch = () => {
    ctx.beginPath();
    ctx.moveTo(-3.6, -13);
    ctx.quadraticCurveTo(-4.8, -8, -10.5 * bulge, -0.5 + bellyDrop * 0.2);
    ctx.bezierCurveTo(
      -13.5 * bulge,
      6.8 + bellyDrop * 0.4,
      -10.2 * bulge,
      16 + bellyDrop,
      -2.2,
      17.5 + bellyDrop
    );
    ctx.quadraticCurveTo(4.2, 18.5 + bellyDrop, 9.5 * bulge, 13.5 + bellyDrop * 0.8);
    ctx.bezierCurveTo(13 * bulge, 7 + bellyDrop * 0.3, 11.5 * bulge, -1.5, 4.5, -8.5);
    ctx.quadraticCurveTo(4, -11, 3.4, -13);
    ctx.closePath();
  };

  const hasWorldSurface = typeof options?.waterSurfaceScreenY === 'number';
  const worldWaterLineY = hasWorldSurface
    ? ((options!.waterSurfaceScreenY! - y) / Math.max(0.05, scale))
    : lerp(22, -26, sub);
  const isPartiallyOrFullyUnder = hasWorldSurface
    ? worldWaterLineY < 21 && sub > 0.01
    : sub > 0.04;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(totalRot);
  ctx.scale(scale, scale);

  // Leather carrying cord
  ctx.beginPath();
  ctx.arc(0, -14.5, 5.2, Math.PI, Math.PI * 2);
  ctx.strokeStyle = isPartiallyOrFullyUnder && sub > 0.45 ? '#35494A' : '#52321C';
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // Animal-skin pouch silhouette: slack & light when empty -> plump, taut & darker bottom when full of river water
  traceSkinPouch();

  const skinGrad = ctx.createLinearGradient(-11, -10, 10, 19);
  skinGrad.addColorStop(0, wetDrip > 0.1 ? '#875B35' : '#9E6F45');
  skinGrad.addColorStop(0.55, wetDrip > 0.1 || f > 0.65 ? '#5E3B1E' : '#7A502C');
  skinGrad.addColorStop(1, wetDrip > 0.1 || f > 0.65 ? '#38210E' : '#52341A');
  ctx.fillStyle = skinGrad;
  ctx.fill();

  // Weighted cool-water darkening & taut fluid curve inside the lower belly when filled
  if (f > 0.25) {
    ctx.save();
    traceSkinPouch();
    ctx.clip();
    ctx.rotate(-totalRot);
    const fillTopY = lerp(17, -9.5, f);
    const waterTint = ctx.createLinearGradient(0, fillTopY, 0, 22);
    waterTint.addColorStop(0, `rgba(56, 134, 172, ${0.12 * f})`);
    waterTint.addColorStop(0.45, `rgba(22, 62, 82, ${0.30 * f})`);
    waterTint.addColorStop(1, `rgba(12, 34, 48, ${0.40 * f})`);
    ctx.fillStyle = waterTint;
    ctx.fillRect(-20, fillTopY, 40, 36);
    ctx.restore();
  }

  traceSkinPouch();
  ctx.lineWidth = 2.0;
  ctx.strokeStyle = '#18120E';
  ctx.stroke();

  // Slack hide fold creases when nearly empty; smooth out taut as water fills pouch
  if (f < 0.45) {
    const foldAlpha = clamp((0.45 - f) / 0.35, 0, 1) * 0.45;
    ctx.strokeStyle = `rgba(38, 22, 10, ${foldAlpha})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-4.8, -5);
    ctx.quadraticCurveTo(-5.8, 4, -3.6, 13);
    ctx.moveTo(4.6, -4);
    ctx.quadraticCurveTo(5.6, 5, 3.8, 12.5);
    ctx.stroke();
  }

  // Open skin-pouch rim showing hollow dark throat when empty vs brimming stream water when full
  ctx.beginPath();
  ctx.ellipse(0, -13, 4.1, 1.75, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#2F1B0D';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#18120E';
  ctx.stroke();

  if (f > 0.55) {
    const rimFill = clamp((f - 0.55) / 0.45, 0, 1);
    const rimWaterY = lerp(-11.2, -12.8, rimFill);
    ctx.beginPath();
    ctx.ellipse(0, rimWaterY, lerp(2.8, 3.7, rimFill), lerp(0.95, 1.45, rimFill), 0, 0, Math.PI * 2);
    ctx.fillStyle = rimFill > 0.6 ? '#7DD3FC' : '#38BDF8';
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(-0.9, rimWaterY - 0.25, 1.35, 0.42, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(240, 249, 255, 0.86)';
    ctx.fill();
  }

  // Neck cord wrap
  ctx.beginPath();
  ctx.moveTo(-4.4, -10.2);
  ctx.lineTo(4.4, -10.2);
  ctx.strokeStyle = '#D6B88C';
  ctx.lineWidth = 2.1;
  ctx.stroke();

  // Sinew stitches down belly seam
  ctx.strokeStyle = '#D7BC91';
  ctx.lineWidth = 1.25;
  for (let i = -3; i <= 11 + bellyDrop * 0.5; i += 3.5) {
    ctx.beginPath();
    ctx.moveTo(-1.2, i);
    ctx.lineTo(1.8, i + 1.2);
    ctx.stroke();
  }

  // Wet darkened leather moisture sheen on emergence
  if (wetDrip > 0.04) {
    ctx.save();
    traceSkinPouch();
    ctx.clip();
    const wetSheen = ctx.createLinearGradient(-10, -8, 10, 20);
    wetSheen.addColorStop(0, `rgba(186, 230, 253, ${0.14 * wetDrip})`);
    wetSheen.addColorStop(0.6, `rgba(24, 52, 72, ${0.30 * wetDrip})`);
    wetSheen.addColorStop(1, `rgba(16, 40, 56, ${0.42 * wetDrip})`);
    ctx.fillStyle = wetSheen;
    ctx.fillRect(-16, -16, 32, 42);

    ctx.fillStyle = `rgba(224, 247, 255, ${0.64 * wetDrip})`;
    ctx.beginPath();
    ctx.ellipse(-4.2, 3.5, 1.2, 3.6, 0.12, 0, Math.PI * 2);
    ctx.ellipse(4.6, 8.4, 1.05, 2.9, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Physically aligned underwater refraction & outline softening strictly below the river surface Y
  if (isPartiallyOrFullyUnder) {
    const waveOffset = Math.sin(timeSec * 5.8 + x * 0.05) * 0.9;
    const cutY = worldWaterLineY + waveOffset;

    ctx.save();
    traceSkinPouch();
    ctx.clip();
    ctx.rotate(-totalRot);
    const subDepthAlpha = clamp(sub, 0.18, 1);
    const subGrad = ctx.createLinearGradient(0, cutY, 0, cutY + 34);
    subGrad.addColorStop(0, `rgba(82, 162, 198, ${lerp(0.46, 0.72, subDepthAlpha)})`);
    subGrad.addColorStop(0.45, `rgba(44, 118, 156, ${lerp(0.58, 0.84, subDepthAlpha)})`);
    subGrad.addColorStop(1, `rgba(24, 72, 100, ${lerp(0.68, 0.90, subDepthAlpha)})`);
    ctx.fillStyle = subGrad;
    ctx.fillRect(-34, cutY, 68, 80);

    if (cutY > -20 && cutY < 18) {
      ctx.beginPath();
      ctx.moveTo(-26, cutY);
      ctx.quadraticCurveTo(0, cutY + Math.sin(timeSec * 6.5) * 1.1, 26, cutY);
      ctx.strokeStyle = `rgba(224, 248, 255, ${0.88 * Math.min(1, sub * 1.4)})`;
      ctx.lineWidth = 1.9;
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.rotate(-totalRot);
    ctx.beginPath();
    ctx.rect(-34, cutY, 68, 84);
    ctx.clip();
    ctx.rotate(totalRot);
    traceSkinPouch();
    ctx.strokeStyle = `rgba(56, 134, 170, ${lerp(0.45, 0.72, sub)})`;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  // Rising air bubbles escaping pouch mouth while submerged
  if (isPartiallyOrFullyUnder && sub > 0.12) {
    const mouthOffX = -Math.sin(totalRot) * (-13 * scale);
    const mouthOffY = Math.cos(totalRot) * (-13 * scale);
    const mx = x + mouthOffX;
    const my = y + mouthOffY;
    const surfScreenY = hasWorldSurface
      ? options!.waterSurfaceScreenY!
      : y + lerp(16, -24, sub) * scale;

    if (my > surfScreenY - 4 * scale) {
      ctx.save();
      for (let b = 0; b < 5; b++) {
        const bCyc = (timeSec * 2.5 + b * 0.2) % 1;
        const bx = mx + Math.sin(bCyc * 5.2 + b * 1.7) * 3.6 * scale + bCyc * 4.5 * scale;
        const by = lerp(my, surfScreenY - 2 * scale, bCyc);
        ctx.beginPath();
        ctx.arc(bx, by, (1.5 + (b % 2) * 0.8) * scale * (1 - bCyc * 0.2), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(224, 247, 255, ${(1 - bCyc * 0.85) * 0.86 * sub})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(14, 116, 144, ${(1 - bCyc * 0.85) * 0.62 * sub})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Water droplets falling off freshly immersed pouch back into the river
  if (wetDrip > 0.05) {
    const surfY = hasWorldSurface ? options!.waterSurfaceScreenY! : y + 26 * scale;
    const bottomOffX = -Math.sin(totalRot) * (16 * scale);
    const bottomOffY = Math.cos(totalRot) * (16 * scale);
    const bx0 = x + bottomOffX;
    const by0 = y + bottomOffY;
    if (surfY > by0 - 2 * scale) {
      ctx.save();
      for (let d = 0; d < 4; d++) {
        const cyc = (timeSec * 2.6 + d * 0.25) % 1;
        const dx = bx0 + ((d - 1.5) * 3.4 + Math.sin(d * 2.1) * 1.5) * scale;
        const dy = lerp(by0 - 3 * scale, Math.min(surfY + 3 * scale, by0 + 28 * scale), cyc * cyc);
        const alpha = (1 - cyc * 0.75) * wetDrip * 0.85;
        ctx.fillStyle = `rgba(186, 230, 253, ${alpha})`;
        ctx.beginPath();
        ctx.ellipse(dx, dy, 1.2 * scale, (2.2 + cyc * 1.4) * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Slow steady water pour cascade from tilted skin pouch mouth until finite water runs out
  if (effectivePour > 0.06) {
    const mouthOffX = -Math.sin(totalRot) * (-13 * scale);
    const mouthOffY = Math.cos(totalRot) * (-13 * scale);
    const lipX = x + mouthOffX;
    const lipY = y + mouthOffY;
    const mouthDirX = Math.sin(totalRot);
    const dirSign = Math.abs(mouthDirX) > 0.04 ? (mouthDirX >= 0 ? 1 : -1) : (totalRot >= 0 ? 1 : -1);
    const streamThickness = lerp(0.32, 1.0, clamp((f - 0.04) / 0.62, 0, 1));
    const reachX = lerp(9, 16, streamThickness) * scale;
    const reachY = lerp(24, 42, streamThickness) * scale;

    ctx.save();
    if (f > 0.09) {
      const pourGrad = ctx.createLinearGradient(lipX, lipY, lipX + dirSign * reachX, lipY + reachY);
      pourGrad.addColorStop(0, `rgba(186, 230, 253, ${0.9 * effectivePour})`);
      pourGrad.addColorStop(1, `rgba(56, 189, 248, ${0.42 * effectivePour})`);
      ctx.strokeStyle = pourGrad;
      ctx.lineCap = 'round';
      ctx.lineWidth = (1.25 + 1.75 * streamThickness + Math.sin(timeSec * 9.5) * 0.28) * scale;
      ctx.beginPath();
      ctx.moveTo(lipX, lipY);
      ctx.quadraticCurveTo(
        lipX + dirSign * (reachX * 0.68),
        lipY + reachY * 0.28,
        lipX + dirSign * reachX,
        lipY + reachY
      );
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 255, 255, ${0.72 * effectivePour * streamThickness})`;
      ctx.lineWidth = Math.max(0.7, 1.0 * streamThickness) * scale;
      ctx.beginPath();
      ctx.moveTo(lipX, lipY + 2 * scale);
      ctx.quadraticCurveTo(
        lipX + dirSign * (reachX * 0.64),
        lipY + reachY * 0.31,
        lipX + dirSign * (reachX * 0.92),
        lipY + reachY * 0.9
      );
      ctx.stroke();
    }

    const dropCount = f <= 0.12 ? 2 : 3;
    for (let d = 0; d < dropCount; d++) {
      const cyc = (timeSec * 2.6 + d * (1 / dropCount)) % 1;
      const dx = lipX + dirSign * lerp(3, reachX * 0.96, cyc);
      const dy = lipY + lerp(5, reachY + 6 * scale, cyc * cyc * 0.55 + cyc * 0.45);
      ctx.fillStyle = `rgba(186, 230, 253, ${(1 - cyc * 0.65) * 0.85 * effectivePour})`;
      ctx.beginPath();
      ctx.ellipse(dx, dy, 1.2 * scale, 2.0 * scale, dirSign * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawPlantFibresProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angleRad = 0,
  twistingPhase = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  ctx.scale(scale, scale);

  const wobble = Math.sin(twistingPhase * 6) * 2.2;
  const tones = ['#B8A464', '#9E874A', '#CEBA78', '#7F6B36'];
  for (let i = 0; i < 6; i++) {
    const off = (i - 2.5) * 1.65;
    ctx.beginPath();
    ctx.moveTo(-16, off * 0.9);
    ctx.bezierCurveTo(-5, off - wobble * 0.7, 5, off + wobble, 17, off * 0.75);
    ctx.strokeStyle = tones[i % tones.length];
    ctx.lineWidth = 1.85;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Twisted central ply knot
  ctx.beginPath();
  ctx.ellipse(0, 0, 3.6, 5.2, 0.25, 0, Math.PI * 2);
  ctx.fillStyle = '#C9B370';
  ctx.fill();
  ctx.strokeStyle = '#382B14';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.restore();
}

export function drawMossBundleProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angleRad = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  ctx.scale(scale, scale);

  // Broad leaf backing
  ctx.beginPath();
  ctx.ellipse(-2, 2, 12, 7.5, -0.25, 0, Math.PI * 2);
  ctx.fillStyle = '#567538';
  ctx.fill();
  ctx.strokeStyle = '#1B2813';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Cushion of soft forest moss tufts
  const tufts = [
    [-4, -2, 6.2, '#6A9342'],
    [3, -1, 5.6, '#7DA84F'],
    [0, 3, 5.2, '#577E34'],
  ] as const;
  for (const [tx, ty, tr, col] of tufts) {
    ctx.beginPath();
    ctx.arc(tx, ty, tr, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = '#243616';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  ctx.restore();
}

export function drawFirewoodBundleProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angleRad = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  ctx.scale(scale, scale);

  const sticks = [
    [-16, -4, 17, -2, 3.4, '#6A462B'],
    [-15, 0, 18, 2, 3.8, '#54351F'],
    [-14, 4, 15, 5, 3.1, '#7A5334'],
  ] as const;

  for (const [x1, y1, x2, y2, lw, col] of sticks) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = '#18110C';
    ctx.lineWidth = lw + 2.2;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.stroke();
  }

  // Vine tie
  ctx.beginPath();
  ctx.ellipse(0, 1, 2.5, 6.5, 0.1, 0, Math.PI * 2);
  ctx.strokeStyle = '#9D7B47';
  ctx.lineWidth = 2.0;
  ctx.stroke();

  ctx.restore();
}

// ============================================================================
// WORLD-SPACE VIDEO 4 SETTINGS & PROPS
// ============================================================================

export function drawPrimitiveShelterWorld(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  groundY: number,
  scale: number,
  timeSec: number,
  timeOfDay: TimeOfDay,
  coldWindLevel = 0.45,
  communityPreset: CommunityPresetKind = 'none'
): void {
  ctx.save();
  ctx.translate(anchorX, groundY);
  const s = scale;

  // Cold rocky shelter floor apron
  ctx.beginPath();
  ctx.ellipse(0, 2 * s, 145 * s, 24 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(26, 22, 18, 0.48)';
  ctx.fill();

  // Lean-to driftwood & mammoth-rib/timber frame
  ctx.strokeStyle = '#3B281A';
  ctx.lineWidth = 7 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-108 * s, 0);
  ctx.lineTo(-4 * s, -124 * s);
  ctx.lineTo(98 * s, 0);
  ctx.moveTo(-64 * s, -62 * s);
  ctx.lineTo(62 * s, -62 * s);
  ctx.stroke();

  // Rough weathered hides draped over poles (swaying slightly in cold wind)
  const flap = Math.sin(timeSec * 3.1) * (1.2 + coldWindLevel * 3.2) * s;
  ctx.beginPath();
  ctx.moveTo(-102 * s, -4 * s);
  ctx.lineTo(-10 * s, -118 * s);
  ctx.quadraticCurveTo(36 * s, -94 * s, 88 * s + flap, -10 * s);
  ctx.quadraticCurveTo(32 * s, -28 * s, -40 * s, -14 * s);
  ctx.closePath();
  const hideGrad = ctx.createLinearGradient(-90 * s, -115 * s, 80 * s, 0);
  hideGrad.addColorStop(0, '#6B482C');
  hideGrad.addColorStop(0.55, '#54361F');
  hideGrad.addColorStop(1, '#3C2515');
  ctx.fillStyle = hideGrad;
  ctx.fill();
  ctx.lineWidth = 2.4 * s;
  ctx.strokeStyle = '#19120D';
  ctx.stroke();

  // Dark interior cavity + dry grass/hide sleeping mat
  ctx.beginPath();
  ctx.moveTo(-68 * s, 0);
  ctx.quadraticCurveTo(-8 * s, -84 * s, 56 * s, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgba(18, 13, 10, 0.72)';
  ctx.fill();

  // Grass & hide mat on ground
  ctx.beginPath();
  ctx.ellipse(-8 * s, -2 * s, 44 * s, 8 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#7B643A';
  ctx.fill();
  ctx.strokeStyle = '#291E11';
  ctx.lineWidth = 1.6 * s;
  ctx.stroke();

  // Small hearth fire in front of shelter (x = 96*s)
  const fx = 96 * s;
  const emberGlow = timeOfDay === TimeOfDay.FIRELIGHT || timeOfDay === TimeOfDay.DUSK ? 1.0 : 0.65;
  const glowR = (38 + Math.sin(timeSec * 6.5) * 4) * s * emberGlow;
  const rad = ctx.createRadialGradient(fx, -12 * s, 2, fx, -12 * s, glowR);
  rad.addColorStop(0, `rgba(255, 168, 64, ${0.46 * emberGlow})`);
  rad.addColorStop(0.6, `rgba(234, 88, 12, ${0.18 * emberGlow})`);
  rad.addColorStop(1, 'rgba(234, 88, 12, 0)');
  ctx.fillStyle = rad;
  ctx.beginPath();
  ctx.arc(fx, -12 * s, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Hearth stones
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.ellipse(fx + i * 6.5 * s, 1 * s, 5.2 * s, 3.2 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? '#57534E' : '#44403C';
    ctx.fill();
    ctx.strokeStyle = '#181411';
    ctx.lineWidth = 1.2 * s;
    ctx.stroke();
  }

  // Flickering flames
  const fH = (16 + Math.sin(timeSec * 9.5) * 3.5) * s;
  ctx.beginPath();
  ctx.moveTo(fx - 9 * s, 0);
  ctx.quadraticCurveTo(fx - 6 * s, -fH * 0.7, fx + Math.sin(timeSec * 8) * 3 * s, -fH);
  ctx.quadraticCurveTo(fx + 7 * s, -fH * 0.65, fx + 9 * s, 0);
  ctx.closePath();
  ctx.fillStyle = '#F97316';
  ctx.fill();

  // Wind-bent woodsmoke
  const windPush = (10 + coldWindLevel * 32) * s;
  for (let p = 0; p < 5; p++) {
    const phase = ((timeSec * 0.42 + p * 0.2) % 1);
    const px = fx + phase * windPush + Math.sin(timeSec * 2.5 + p) * 4 * s;
    const py = -18 * s - phase * 68 * s;
    ctx.beginPath();
    ctx.arc(px, py, (4 + phase * 10) * s, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(186, 182, 176, ${(1 - phase) * 0.24})`;
    ctx.fill();
  }

  // Supportive community companions beside shelter fire (women helping / motherhood camp)
  if (communityPreset === 'women_helping') {
    drawCampMemberFigure(ctx, 148 * s, 2 * s, 0.92 * s, -1, 'supportive_companion', timeSec);
    drawCampMemberFigure(ctx, 198 * s, 2 * s, 0.90 * s, -1, 'woman_adornment', timeSec + 0.6);
    drawCampMemberFigure(ctx, -138 * s, 2 * s, 0.88 * s, 1, 'firewood', timeSec + 1.1);
  } else if (communityPreset === 'motherhood_camp') {
    drawCampMemberFigure(ctx, 146 * s, 2 * s, 0.92 * s, -1, 'supportive_companion', timeSec);
    drawCampMemberFigure(ctx, 196 * s, 2 * s, 0.84 * s, -1, 'child', timeSec + 0.7);
    drawCampMemberFigure(ctx, -136 * s, 2 * s, 0.90 * s, 1, 'grinder', timeSec + 0.4);
  } else if (communityPreset === 'children_playing') {
    drawCampMemberFigure(ctx, 152 * s, 2 * s, 0.82 * s, -1, 'child', timeSec);
    drawCampMemberFigure(ctx, 202 * s, 3 * s, 0.84 * s, -1, 'child', timeSec + 1.1);
  } else if (communityPreset === 'pregnant_camp_life') {
    drawCampMemberFigure(ctx, 150 * s, 2 * s, 0.91 * s, -1, 'supportive_companion', timeSec + 0.3);
    drawCampMemberFigure(ctx, 204 * s, 2 * s, 0.83 * s, -1, 'learning_child', timeSec + 0.9);
  }

  ctx.restore();
}

export function drawDryingRackWorld(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  groundY: number,
  scale: number,
  timeSec: number,
  clothesWet = 0.65,
  coldWindLevel = 0.8
): void {
  ctx.save();
  ctx.translate(anchorX, groundY);
  const s = scale;

  // Two forked wooden posts + crossbar
  ctx.strokeStyle = '#4B321F';
  ctx.lineWidth = 5 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-42 * s, 0);
  ctx.lineTo(-38 * s, -86 * s);
  ctx.moveTo(42 * s, 0);
  ctx.lineTo(38 * s, -86 * s);
  ctx.moveTo(-48 * s, -82 * s);
  ctx.lineTo(48 * s, -82 * s);
  ctx.stroke();

  // Swaying damp fur tunic hanging on crossbar
  const sway = Math.sin(timeSec * 3.8) * (3 + coldWindLevel * 7) * s;
  ctx.beginPath();
  ctx.moveTo(-22 * s, -82 * s);
  ctx.lineTo(22 * s, -82 * s);
  ctx.quadraticCurveTo(26 * s + sway, -50 * s, 21 * s + sway * 1.4, -22 * s);
  ctx.lineTo(-20 * s + sway * 1.1, -24 * s);
  ctx.quadraticCurveTo(-24 * s + sway * 0.5, -52 * s, -22 * s, -82 * s);
  ctx.closePath();

  const furCol = clothesWet > 0.4 ? '#5D3D24' : '#855936';
  ctx.fillStyle = furCol;
  ctx.fill();
  ctx.strokeStyle = '#18110C';
  ctx.lineWidth = 2.0 * s;
  ctx.stroke();

  // Damp drips while wet
  if (clothesWet > 0.35) {
    for (let d = 0; d < 3; d++) {
      const dropPhase = (timeSec * 1.2 + d * 0.33) % 1;
      const dx = (-10 + d * 10) * s + sway * 1.2;
      const dy = lerp(-22 * s, -2 * s, dropPhase);
      ctx.beginPath();
      ctx.ellipse(dx, dy, 1.5 * s, 2.8 * s, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(147, 197, 253, ${(1 - dropPhase) * 0.72 * clothesWet})`;
      ctx.fill();
    }
  }

  ctx.restore();
}

export function drawDzudzuanaCaveWorld(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  groundY: number,
  scale: number
): void {
  ctx.save();
  ctx.translate(anchorX, groundY);
  const s = scale;

  // Limestone cave shelf rock
  ctx.beginPath();
  ctx.moveTo(-88 * s, 0);
  ctx.quadraticCurveTo(-76 * s, -48 * s, -24 * s, -52 * s);
  ctx.quadraticCurveTo(36 * s, -50 * s, 82 * s, 0);
  ctx.closePath();
  ctx.fillStyle = '#57534E';
  ctx.fill();
  ctx.strokeStyle = '#292524';
  ctx.lineWidth = 2.2 * s;
  ctx.stroke();

  // Chipped flint blades resting on rock shelf
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate((-32 + i * 20) * s, -32 * s);
    ctx.rotate(-0.3 + i * 0.25);
    ctx.beginPath();
    ctx.moveTo(-9 * s, 0);
    ctx.lineTo(0, -4 * s);
    ctx.lineTo(10 * s, 0);
    ctx.lineTo(1 * s, 4.5 * s);
    ctx.closePath();
    ctx.fillStyle = '#94A3B8';
    ctx.fill();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.4 * s;
    ctx.stroke();
    ctx.restore();
  }

  // Harvested wild flax bundle beside tools
  drawPlantFibresProp(ctx, 36 * s, -28 * s, s * 1.35, -0.18, 0.2);

  ctx.restore();
}

export function drawHadzaCampWorld(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  groundY: number,
  scale: number,
  timeSec: number
): void {
  ctx.save();
  ctx.translate(anchorX, groundY);
  const s = scale;

  // Respectful contemporary Hadza seasonal grass hut
  ctx.beginPath();
  ctx.arc(-88 * s, -4 * s, 46 * s, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = '#8B7344';
  ctx.fill();
  ctx.strokeStyle = '#3F321B';
  ctx.lineWidth = 2 * s;
  ctx.stroke();

  // Modern yellow plastic water jerrycan & red enamel basin (clearly signaling living contemporary people, NOT Stone Age)
  ctx.fillStyle = '#EAB308';
  ctx.strokeStyle = '#1C1917';
  ctx.lineWidth = 1.8 * s;
  ctx.fillRect(-34 * s, -28 * s, 18 * s, 26 * s);
  ctx.strokeRect(-34 * s, -28 * s, 18 * s, 26 * s);

  ctx.beginPath();
  ctx.ellipse(-6 * s, -5 * s, 16 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#DC2626';
  ctx.fill();
  ctx.stroke();

  // Companion Hadza woman walking/sorting in bright patterned kanga cloth + one resting calmly in shade
  const drawContemporaryWoman = (wx: number, sitting: boolean, kangaColor: string, shirtColor: string) => {
    ctx.save();
    ctx.translate(wx, 0);
    const torsoTopY = sitting ? -52 * s : -76 * s;
    // Lower kanga wrap skirt (modern cotton print)
    ctx.fillStyle = kangaColor;
    ctx.strokeStyle = '#18120E';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(-10 * s, torsoTopY + 26 * s);
    ctx.lineTo(10 * s, torsoTopY + 26 * s);
    ctx.lineTo(13 * s, sitting ? -4 * s : -4 * s);
    ctx.lineTo(-13 * s, sitting ? -4 * s : -4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // T-shirt torso
    ctx.fillStyle = shirtColor;
    ctx.beginPath();
    ctx.roundRect(-9 * s, torsoTopY + 4 * s, 18 * s, 24 * s, 4 * s);
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.beginPath();
    ctx.arc(0, torsoTopY - 8 * s, 10.5 * s, 0, Math.PI * 2);
    ctx.fillStyle = '#5C3A21';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  const swayWalk = Math.sin(timeSec * 2.1) * 4 * s;
  drawContemporaryWoman(46 * s + swayWalk, false, '#0EA5E9', '#F97316');
  drawContemporaryWoman(98 * s, false, '#D946EF', '#FACC15');
  // Woman resting peacefully in camp shade
  drawContemporaryWoman(-118 * s, true, '#10B981', '#E2E8F0');

  ctx.restore();
}

export function drawDogonVillageWorld(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  groundY: number,
  scale: number,
  timeSec: number
): void {
  ctx.save();
  ctx.translate(anchorX, groundY);
  const s = scale;

  // Traditional Dogon earthen granary & adjacent circular menstrual house exterior
  const drawMudHouse = (hx: number, w: number, h: number, roofH: number) => {
    ctx.fillStyle = '#B88154';
    ctx.strokeStyle = '#291B12';
    ctx.lineWidth = 2.2 * s;
    ctx.fillRect(hx - w * 0.5, -h, w, h);
    ctx.strokeRect(hx - w * 0.5, -h, w, h);

    // Conical thatch roof
    ctx.beginPath();
    ctx.moveTo(hx - w * 0.62, -h);
    ctx.lineTo(hx, -h - roofH);
    ctx.lineTo(hx + w * 0.62, -h);
    ctx.closePath();
    ctx.fillStyle = '#9C7E46';
    ctx.fill();
    ctx.stroke();

    // Doorway
    ctx.fillStyle = '#23160E';
    ctx.beginPath();
    ctx.roundRect(hx - 11 * s, -44 * s, 22 * s, 44 * s, [10 * s, 10 * s, 0, 0]);
    ctx.fill();
  };

  drawMudHouse(-96 * s, 68 * s, 74 * s, 40 * s);
  drawMudHouse(78 * s, 82 * s, 82 * s, 46 * s);

  // Dignified Dogon woman in indigo woven wrapper walking calmly toward menstrual house doorway
  const stepOffset = Math.sin(timeSec * 1.4) * 5 * s;
  ctx.save();
  ctx.translate(32 * s + stepOffset, 0);
  ctx.fillStyle = '#1E3A8A';
  ctx.strokeStyle = '#141210';
  ctx.lineWidth = 2 * s;
  ctx.fillRect(-10 * s, -54 * s, 20 * s, 48 * s);
  ctx.strokeRect(-10 * s, -54 * s, 20 * s, 48 * s);
  ctx.fillStyle = '#C2410C';
  ctx.fillRect(-9 * s, -74 * s, 18 * s, 22 * s);
  ctx.strokeRect(-9 * s, -74 * s, 18 * s, 22 * s);
  ctx.beginPath();
  ctx.arc(0, -86 * s, 10 * s, 0, Math.PI * 2);
  ctx.fillStyle = '#4B2E1A';
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export function drawExcavationSiteWorld(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  groundY: number,
  scale: number,
  timeSec: number
): void {
  ctx.save();
  ctx.translate(anchorX, groundY);
  const s = scale;

  // Excavation square pegs & taut string
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 1.6 * s;
  ctx.strokeRect(-92 * s, -22 * s, 184 * s, 22 * s);

  // Soil pit fill
  ctx.fillStyle = '#443527';
  ctx.fillRect(-88 * s, -18 * s, 176 * s, 18 * s);

  // Unearthed flint blades & ceramic potsherds
  ctx.fillStyle = '#94A3B8';
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.5 * s;
  ctx.beginPath();
  ctx.moveTo(-48 * s, -6 * s);
  ctx.lineTo(-30 * s, -12 * s);
  ctx.lineTo(-18 * s, -5 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.roundRect(14 * s, -11 * s, 18 * s, 9 * s, 2 * s);
  ctx.fill();
  ctx.stroke();

  // Archaeologist crouching with soft hand brush
  const brushOsc = Math.sin(timeSec * 4.0) * 6 * s;
  ctx.save();
  ctx.translate(64 * s, -12 * s);
  // Khaki shirt silhouette
  ctx.fillStyle = '#D6C79C';
  ctx.strokeStyle = '#1E1B18';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.ellipse(-6 * s, -24 * s, 14 * s, 18 * s, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-10 * s, -46 * s, 10 * s, 0, Math.PI * 2);
  ctx.fillStyle = '#F1C2A0';
  ctx.fill();
  ctx.stroke();
  // Field hat
  ctx.beginPath();
  ctx.ellipse(-10 * s, -54 * s, 15 * s, 4 * s, -0.1, 0, Math.PI * 2);
  ctx.fillStyle = '#A8895C';
  ctx.fill();
  ctx.stroke();
  // Brushing arm + wooden brush
  ctx.beginPath();
  ctx.moveTo(-8 * s, -24 * s);
  ctx.lineTo(-26 * s + brushOsc, -6 * s);
  ctx.strokeStyle = '#D6C79C';
  ctx.lineWidth = 5 * s;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export function drawEgyptTempleWorld(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  groundY: number,
  scale: number
): void {
  ctx.save();
  ctx.translate(anchorX, groundY);
  const s = scale;

  // Warm sandstone colonnade & papyrus capitals
  for (const cx of [-96 * s, 88 * s]) {
    ctx.fillStyle = '#D4B07A';
    ctx.strokeStyle = '#3E2E19';
    ctx.lineWidth = 2.2 * s;
    ctx.fillRect(cx - 14 * s, -148 * s, 28 * s, 148 * s);
    ctx.strokeRect(cx - 14 * s, -148 * s, 28 * s, 148 * s);

    // Papyrus bell capital
    ctx.beginPath();
    ctx.moveTo(cx - 22 * s, -162 * s);
    ctx.lineTo(cx + 22 * s, -162 * s);
    ctx.lineTo(cx + 14 * s, -144 * s);
    ctx.lineTo(cx - 14 * s, -144 * s);
    ctx.closePath();
    ctx.fillStyle = '#E0BE86';
    ctx.fill();
    ctx.stroke();
  }

  // Stone lintel
  ctx.fillStyle = '#C9A167';
  ctx.strokeStyle = '#3E2E19';
  ctx.fillRect(-130 * s, -180 * s, 260 * s, 18 * s);
  ctx.strokeRect(-130 * s, -180 * s, 260 * s, 18 * s);

  // Reed basket/scroll table at feet
  ctx.fillStyle = '#8E5B32';
  ctx.fillRect(36 * s, -34 * s, 48 * s, 8 * s);
  ctx.fillRect(42 * s, -26 * s, 6 * s, 26 * s);
  ctx.fillRect(72 * s, -26 * s, 6 * s, 26 * s);
  // Rolled papyrus scrolls
  ctx.fillStyle = '#EAD8AC';
  ctx.strokeStyle = '#523B1F';
  ctx.lineWidth = 1.4 * s;
  ctx.fillRect(44 * s, -41 * s, 32 * s, 7 * s);
  ctx.strokeRect(44 * s, -41 * s, 32 * s, 7 * s);

  ctx.restore();
}

// ============================================================================
// SCREEN-SPACE DOCUMENTARY CUTAWAYS, RECONSTRUCTIONS & CLOSING IDENTITY
// ============================================================================

export function drawVideo4DocumentaryOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  overlay: Video4OverlayKind,
  blend: number,
  progress: number,
  _timeSec: number
): void {
  if (overlay !== 'closing_identity' || blend <= 0.01) return;
  const alpha = clamp(blend, 0, 1);
  drawClosingIdentityOverlay(ctx, width, height, alpha, progress);
}

function drawClosingIdentityOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  alpha: number,
  progress: number
): void {
  ctx.save();
  // Gradual fade to deep navy night from 0.18 -> 0.52, hold & show REVELORA 0.38 -> 0.88, fade out -> 1.0
  const navyCover = clamp((progress - 0.18) / 0.34, 0, 1);
  ctx.fillStyle = `rgba(10, 17, 32, ${navyCover * alpha})`;
  ctx.fillRect(0, 0, width, height);

  const textIn = clamp((progress - 0.38) / 0.16, 0, 1);
  const textOut = clamp((progress - 0.84) / 0.14, 0, 1);
  const textAlpha = textIn * (1 - textOut) * alpha;

  if (textAlpha > 0.01) {
    ctx.globalAlpha = textAlpha;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F5EFE2';
    const titleSize = Math.round(clamp(width * 0.044, 34, 68));
    ctx.font = `700 ${titleSize}px "Fraunces", serif`;
    ctx.fillText('REVELORA', width * 0.5, height * 0.47);

    ctx.fillStyle = '#D4AF37';
    const subSize = Math.round(clamp(width * 0.017, 15, 25));
    ctx.font = `italic 500 ${subSize}px "Fraunces", serif`;
    ctx.fillText('Discover the Stories Behind Scripture.', width * 0.5, height * 0.55);
  }
  ctx.restore();
}

