import { CommunityPresetKind, EducationalCardKind, TimeOfDay } from '../types/animation';

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export interface HygieneLightContext {
  timeOfDay: TimeOfDay;
  tintColor: string;
  shadowOpacity: number;
  windTimeSec: number;
}

/**
 * Prop: Carved bottle-gourd / calabash water vessel with visible internal water level.
 */
export function drawWaterContainerProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  fillLevel: number,
  tiltRad = 0,
  swayRad = 0,
  options?: {
    submergedDepth?: number;
    waterSurfaceScreenY?: number;
    wetDripLevel?: number;
    pouring?: number;
    timeSec?: number;
  }
): void {
  const f = clamp(fillLevel, 0, 1);
  const sub = clamp(options?.submergedDepth ?? 0, 0, 1);
  const wetDrip = clamp(options?.wetDripLevel ?? 0, 0, 1);
  const pour = clamp(options?.pouring ?? 0, 0, 1);
  const finiteAllowance = clamp((f - 0.03) / 0.14, 0, 1);
  const effectivePour = pour * finiteAllowance;
  const timeSec = options?.timeSec ?? 0;
  const totalRot = tiltRad + swayRad;

  const traceCalabash = () => {
    ctx.beginPath();
    ctx.moveTo(-4.5, -14);
    ctx.quadraticCurveTo(-5.5, -9, -3.5, -6);
    ctx.bezierCurveTo(-11.5, -2, -12, 11, -6.5, 16.5);
    ctx.quadraticCurveTo(0, 19.5, 6.5, 16.5);
    ctx.bezierCurveTo(12, 11, 11.5, -2, 3.5, -6);
    ctx.quadraticCurveTo(5.5, -9, 4.5, -14);
    ctx.closePath();
  };

  // World-space river surface height relative to gourd center (in scaled gourd space)
  const hasWorldSurface = typeof options?.waterSurfaceScreenY === 'number';
  const worldWaterLineY = hasWorldSurface
    ? ((options!.waterSurfaceScreenY! - y) / Math.max(0.05, scale))
    : lerp(22, -27, sub);
  const isPartiallyOrFullyUnder = hasWorldSurface
    ? worldWaterLineY < 20 && sub > 0.01
    : sub > 0.04;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(totalRot);
  ctx.scale(scale, scale);

  // Braided fiber carrying loop
  ctx.beginPath();
  ctx.arc(0, -17, 5.5, Math.PI, Math.PI * 2);
  ctx.strokeStyle = isPartiallyOrFullyUnder && sub > 0.45 ? '#3C4E4F' : '#6B4223';
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // Calabash body
  traceCalabash();
  const bodyGrad = ctx.createLinearGradient(-10, -10, 10, 16);
  bodyGrad.addColorStop(0, '#D49A52');
  bodyGrad.addColorStop(0.55, '#B67633');
  bodyGrad.addColorStop(1, '#844E1C');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Translucent finite internal water silhouette inside gourd belly (tilts horizontally with gravity)
  if (f > 0.03) {
    ctx.save();
    traceCalabash();
    ctx.clip();
    ctx.rotate(-totalRot);
    // Gravity-oriented liquid level (-14 top rim to +18 bottom base)
    const liquidTopY = lerp(17.5, -11.5, f);
    const slosh = Math.sin(timeSec * 4.2 + totalRot * 2.5) * 0.85 * Math.min(1, f * 3);
    ctx.beginPath();
    ctx.moveTo(-24, liquidTopY + slosh);
    ctx.quadraticCurveTo(0, liquidTopY - slosh, 24, liquidTopY + slosh * 0.6);
    ctx.lineTo(24, 28);
    ctx.lineTo(-24, 28);
    ctx.closePath();
    const liqGrad = ctx.createLinearGradient(0, liquidTopY, 0, 22);
    liqGrad.addColorStop(0, 'rgba(125, 211, 252, 0.72)');
    liqGrad.addColorStop(0.35, 'rgba(56, 189, 248, 0.56)');
    liqGrad.addColorStop(1, 'rgba(14, 116, 144, 0.62)');
    ctx.fillStyle = liqGrad;
    ctx.fill();

    // Crisp bright meniscus line showing exact remaining water level
    ctx.beginPath();
    ctx.moveTo(-22, liquidTopY + slosh);
    ctx.quadraticCurveTo(0, liquidTopY - slosh, 22, liquidTopY + slosh * 0.6);
    ctx.strokeStyle = f < 0.22 ? 'rgba(224, 242, 254, 0.82)' : 'rgba(240, 249, 255, 0.92)';
    ctx.lineWidth = 1.35;
    ctx.stroke();
    ctx.restore();
  }

  traceCalabash();
  ctx.lineWidth = 2.1;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Rim opening showing water when near neck or dark hollow interior when low/empty
  ctx.beginPath();
  ctx.ellipse(0, -14, 5.2, 2.3, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#3B2210';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  if (f > 0.68) {
    const throatFrac = (f - 0.68) / 0.32;
    const waterRimY = lerp(-10.5, -13.6, throatFrac);
    ctx.beginPath();
    ctx.ellipse(0, waterRimY, lerp(3.4, 4.6, throatFrac), lerp(1.2, 1.9, throatFrac), 0, 0, Math.PI * 2);
    ctx.fillStyle = f > 0.82 ? '#7DD3FC' : '#38BDF8';
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(-1.1, waterRimY - 0.3, 1.6, 0.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fill();
  }

  // Carved geometric band around belly
  ctx.beginPath();
  ctx.moveTo(-9.2, 5.5);
  ctx.quadraticCurveTo(0, 7.6, 9.2, 5.5);
  ctx.strokeStyle = '#5C3114';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Wet exterior sheen while freshly lifted out of the river
  if (wetDrip > 0.04) {
    ctx.save();
    traceCalabash();
    ctx.clip();
    const sheenGrad = ctx.createLinearGradient(-10, -8, 10, 18);
    sheenGrad.addColorStop(0, `rgba(186, 230, 253, ${0.14 * wetDrip})`);
    sheenGrad.addColorStop(0.55, `rgba(38, 92, 120, ${0.28 * wetDrip})`);
    sheenGrad.addColorStop(1, `rgba(14, 64, 88, ${0.42 * wetDrip})`);
    ctx.fillStyle = sheenGrad;
    ctx.fillRect(-15, -18, 30, 40);

    // Glistening water highlight beads running down curved belly
    ctx.fillStyle = `rgba(224, 247, 255, ${0.62 * wetDrip})`;
    ctx.beginPath();
    ctx.ellipse(-4.5, 2.5, 1.3, 3.8, 0.15, 0, Math.PI * 2);
    ctx.ellipse(3.8, 7.2, 1.1, 3.0, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Physically aligned underwater refraction & outline softening strictly below the river surface Y
  if (isPartiallyOrFullyUnder) {
    const waveOffset = Math.sin(timeSec * 5.8 + x * 0.05) * 0.9;
    const cutY = worldWaterLineY + waveOffset;

    ctx.save();
    traceCalabash();
    ctx.clip();
    ctx.rotate(-totalRot);
    const subDepthAlpha = clamp(sub, 0.18, 1);
    const subGrad = ctx.createLinearGradient(0, cutY, 0, cutY + 34);
    subGrad.addColorStop(0, `rgba(82, 162, 198, ${lerp(0.46, 0.72, subDepthAlpha)})`);
    subGrad.addColorStop(0.45, `rgba(44, 118, 156, ${lerp(0.58, 0.84, subDepthAlpha)})`);
    subGrad.addColorStop(1, `rgba(24, 72, 100, ${lerp(0.68, 0.90, subDepthAlpha)})`);
    ctx.fillStyle = subGrad;
    ctx.fillRect(-34, cutY, 68, 80);

    // Subtle surface meniscus shimmer only when gourd is actively breaking the surface
    if (cutY > -20 && cutY < 18) {
      ctx.beginPath();
      ctx.moveTo(-26, cutY);
      ctx.quadraticCurveTo(0, cutY + Math.sin(timeSec * 6.5) * 1.1, 26, cutY);
      ctx.strokeStyle = `rgba(224, 248, 255, ${0.88 * Math.min(1, sub * 1.4)})`;
      ctx.lineWidth = 1.9;
      ctx.stroke();
    }
    ctx.restore();

    // Soften black ink outline below water surface so container sits inside the water rather than pasted on top
    ctx.save();
    ctx.rotate(-totalRot);
    ctx.beginPath();
    ctx.rect(-34, cutY, 68, 84);
    ctx.clip();
    ctx.rotate(totalRot);
    traceCalabash();
    ctx.strokeStyle = `rgba(56, 134, 170, ${lerp(0.45, 0.72, sub)})`;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  // World-space rising air bubbles escaping mouth while submerged & dripping droplets on emergence
  if (isPartiallyOrFullyUnder && sub > 0.12) {
    const mouthOffX = -Math.sin(totalRot) * (-14 * scale);
    const mouthOffY = Math.cos(totalRot) * (-14 * scale);
    const mx = x + mouthOffX;
    const my = y + mouthOffY;
    const surfScreenY = hasWorldSurface
      ? options!.waterSurfaceScreenY!
      : y + lerp(16, -26, sub) * scale;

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

  // Trailing water droplets falling off wet gourd back into the river as she lifts it out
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


  // Flowing water pour stream from tilted gourd mouth — tapers & stops cleanly once finite water runs low/empty
  if (effectivePour > 0.06) {
    const mouthOffX = -Math.sin(totalRot) * (-14 * scale);
    const mouthOffY = Math.cos(totalRot) * (-14 * scale);
    const lipX = x + mouthOffX;
    const lipY = y + mouthOffY;
    const mouthDirX = Math.sin(totalRot);
    const dirSign = Math.abs(mouthDirX) > 0.04 ? (mouthDirX >= 0 ? 1 : -1) : (totalRot >= 0 ? 1 : -1);
    const streamThickness = lerp(0.35, 1.0, clamp((f - 0.06) / 0.55, 0, 1));
    const reachX = lerp(9, 15, streamThickness) * scale;
    const reachY = lerp(24, 39, streamThickness) * scale;

    ctx.save();
    if (f > 0.14) {
      const pourGrad = ctx.createLinearGradient(lipX, lipY, lipX + dirSign * reachX, lipY + reachY);
      pourGrad.addColorStop(0, `rgba(186, 230, 253, ${0.9 * effectivePour})`);
      pourGrad.addColorStop(1, `rgba(56, 189, 248, ${0.42 * effectivePour})`);
      ctx.strokeStyle = pourGrad;
      ctx.lineCap = 'round';
      ctx.lineWidth = (1.3 + 1.8 * streamThickness + Math.sin(timeSec * 10) * 0.32) * scale;
      ctx.beginPath();
      ctx.moveTo(lipX, lipY);
      ctx.quadraticCurveTo(
        lipX + dirSign * (reachX * 0.68),
        lipY + reachY * 0.28,
        lipX + dirSign * reachX,
        lipY + reachY
      );
      ctx.stroke();

      // Inner bright shimmer thread
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.72 * effectivePour * streamThickness})`;
      ctx.lineWidth = Math.max(0.7, 1.05 * streamThickness) * scale;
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

    // Last sputtering / cascading droplets falling toward forearms & skin
    const dropCount = f <= 0.14 ? 2 : 3;
    for (let d = 0; d < dropCount; d++) {
      const cyc = (timeSec * 2.8 + d * (1 / dropCount)) % 1;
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

/**
 * Prop: Broad woodland leaf or soft grass tuft inspected in Act 3.
 */
export function drawBroadLeafProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  kind: 'broad_leaf' | 'soft_grass',
  angle = -0.35
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  if (kind === 'soft_grass') {
    const blades = [-0.35, -0.14, 0.05, 0.24, 0.42];
    for (let i = 0; i < blades.length; i++) {
      ctx.save();
      ctx.rotate(blades[i]);
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.quadraticCurveTo(2.5, -9, 1.2, -20 + (i % 2) * 3);
      ctx.quadraticCurveTo(-1.2, -9, -1.5, 4);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? '#7CA344' : '#96BA5A';
      ctx.fill();
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = '#1C2910';
      ctx.stroke();
      ctx.restore();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(0, 2);
    ctx.strokeStyle = '#4B6B27';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.bezierCurveTo(-12, -2, -13, -15, 0, -23);
    ctx.bezierCurveTo(13, -15, 12, -2, 0, 3);
    ctx.closePath();
    const g = ctx.createLinearGradient(-10, -20, 10, 2);
    g.addColorStop(0, '#6B9E3E');
    g.addColorStop(1, '#4C7929');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();

    // Central vein + lateral ribs
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(0, -19);
    ctx.moveTo(0, -5);
    ctx.lineTo(-6, -9);
    ctx.moveTo(0, -6);
    ctx.lineTo(6, -10);
    ctx.moveTo(0, -12);
    ctx.lineTo(-5, -15);
    ctx.moveTo(0, -12);
    ctx.lineTo(5, -15);
    ctx.strokeStyle = '#89BA57';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Prop: Fibrous prehistoric chewing stick (Salvadora-style frayed brush twig) for Act 7.
 */
export function drawToothTwigProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angle = -0.75
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Bark handle
  ctx.beginPath();
  ctx.roundRect(-1.8, -11, 3.6, 20, 1.5);
  ctx.fillStyle = '#7C512B';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Frayed pale wood fibers at tip
  ctx.strokeStyle = '#EFE3C8';
  ctx.lineWidth = 1.1;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 0.6, -11);
    ctx.lineTo(i * 1.1, -17.5 + Math.abs(i) * 0.5);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Prop: Prehistoric carved bone/hardwood grooming comb for Act 6.
 */
export function drawGroomingCombProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angle = 0.25
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Tapered grip handle extending neatly into palm/fingers
  ctx.beginPath();
  ctx.moveTo(-4, -5);
  ctx.quadraticCurveTo(0, -14, 4, -5);
  ctx.closePath();
  ctx.fillStyle = '#DFD0B4';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Carved bone spine
  ctx.beginPath();
  ctx.roundRect(-9.5, -6.5, 19, 6, 2.8);
  ctx.fillStyle = '#EDE2CE';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Tapered bone comb teeth pointing down from spine
  for (let i = -6.5; i <= 6.5; i += 2.6) {
    ctx.beginPath();
    ctx.moveTo(i - 0.75, -0.5);
    ctx.lineTo(i, 8.2);
    ctx.lineTo(i + 0.75, -0.5);
    ctx.closePath();
    ctx.fillStyle = '#E6D8BF';
    ctx.fill();
    ctx.strokeStyle = '#3B2B1C';
    ctx.lineWidth = 0.75;
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Ambient Campsite Community Member (preserving iconic Ancient Women stick-figure/tunic identity).
 */
type CampMemberRole =
  | 'grinder'
  | 'firewood'
  | 'child'
  | 'tool_maker'
  | 'woman_adornment'
  | 'grooming_helper'
  | 'learning_child'
  | 'supportive_companion'
  | 'pregnant_mother'
  | 'newborn_care';

export function drawCampMemberFigure(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  facing: 1 | -1,
  role: CampMemberRole,
  timeSec: number
): void {
  const isChild = role === 'child' || role === 'learning_child';
  const s = isChild ? scale * 0.79 : scale;
  const isSeatedRole =
    role === 'grinder' ||
    role === 'tool_maker' ||
    role === 'grooming_helper' ||
    role === 'supportive_companion' ||
    role === 'pregnant_mother' ||
    role === 'newborn_care';
  const phaseSeed = x * 0.037 + (isChild ? 1.3 : 0.7);
  const tSeed = timeSec + phaseSeed * 3.1;
  // Asymmetric organic human timing: children watch/step/stoop naturally instead of bouncing non-stop
  const childPlayBurst = isChild
    ? Math.max(0, Math.sin(tSeed * 0.65) + 0.35 * Math.sin(tSeed * 1.15))
    : 0;
  const playStep = isChild ? Math.tanh(childPlayBurst * 1.8) : 0;
  const bob =
    role === 'child'
      ? (Math.sin(tSeed * 2.3) * 0.5 + 0.5) * 2.2 * playStep + Math.sin(tSeed * 1.1) * 0.4
      : isSeatedRole
        ? Math.sin(tSeed * 1.35) * 0.55 + Math.sin(tSeed * 0.7) * 0.25
        : Math.sin(tSeed * 1.45) * 0.9 + Math.sin(tSeed * 0.65) * 0.45;

  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(facing * s, s);

  // Ground contact shadow
  ctx.beginPath();
  ctx.ellipse(0, bob + 2, isSeatedRole ? 19 : 16, 4.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15, 10, 7, 0.24)';
  ctx.fill();

  const postureSway =
    role === 'grinder' || role === 'tool_maker'
      ? Math.tanh(Math.sin(tSeed * 1.9) * 1.35) * 0.08 + Math.sin(tSeed * 0.75) * 0.025
      : role === 'pregnant_mother'
        ? -0.08 + Math.sin(tSeed * 1.1) * 0.015
        : Math.sin(tSeed * 1.3) * 0.03 + Math.sin(tSeed * 0.55) * 0.015;

  // Stylized stick legs
  ctx.strokeStyle = '#17120E';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (isSeatedRole) {
    ctx.moveTo(-4, -18);
    ctx.lineTo(10, -14);
    ctx.lineTo(12, 0);
    ctx.moveTo(4, -18);
    ctx.lineTo(16, -12);
    ctx.lineTo(18, 0);
  } else {
    const stride =
      role === 'child'
        ? (Math.sin(tSeed * 2.4) * 3.8 + Math.sin(tSeed * 1.1) * 1.4) * (0.25 + 0.75 * playStep)
        : role === 'learning_child'
          ? 1.8 + Math.sin(tSeed * 0.9) * 0.6
          : Math.sin(tSeed * 1.55) * 1.8;
    ctx.moveTo(-3, -34);
    ctx.lineTo(-4 - stride, -16);
    ctx.lineTo(-5 - stride, 0);
    ctx.moveTo(3, -34);
    ctx.lineTo(4 + stride, -16);
    ctx.lineTo(5 + stride, 0);
  }
  ctx.stroke();

  // Fur tunic (wider gentle curve when expecting)
  ctx.save();
  ctx.rotate(postureSway);
  ctx.beginPath();
  const waistY = isSeatedRole ? -18 : -34;
  const shoulderY = isSeatedRole ? -44 : -60;
  ctx.moveTo(-7, shoulderY);
  ctx.lineTo(8, shoulderY);
  if (role === 'pregnant_mother') {
    ctx.quadraticCurveTo(19.5, (shoulderY + waistY) * 0.55, 14, waistY + 6);
  } else {
    ctx.lineTo(12, waistY + 6);
  }
  ctx.lineTo(4, waistY + 2);
  ctx.lineTo(-4, waistY + 7);
  ctx.lineTo(-11, waistY + 2);
  ctx.closePath();
  ctx.fillStyle =
    isChild
      ? '#C79256'
      : role === 'firewood'
        ? '#9C622F'
        : role === 'woman_adornment' || role === 'pregnant_mother'
          ? '#B87A40'
          : '#B37237';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Shell/bead necklace ornament on adornment/companion women
  if (
    role === 'woman_adornment' ||
    role === 'supportive_companion' ||
    role === 'grooming_helper'
  ) {
    ctx.beginPath();
    ctx.arc(1, shoulderY + 5, 6.5, 0.2, Math.PI - 0.2);
    ctx.strokeStyle = '#EDE2CE';
    ctx.lineWidth = 2.0;
    ctx.stroke();
    for (let b = -2; b <= 2; b++) {
      ctx.beginPath();
      ctx.arc(1 + b * 2.5, shoulderY + 10.5 - Math.abs(b) * 0.7, 1.4, 0, Math.PI * 2);
      ctx.fillStyle = b === 0 ? '#E5A93B' : '#FFFDF8';
      ctx.fill();
    }
  }

  // Arms with natural varied pace & brief human rest pauses (never mechanical metronomes)
  ctx.strokeStyle = '#17120E';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  if (role === 'grinder') {
    const gWork = Math.tanh(Math.sin(tSeed * 1.95) * 1.4) * 3.4 + Math.sin(tSeed * 0.85) * 0.8;
    ctx.moveTo(6, shoulderY + 4);
    ctx.lineTo(16 + gWork, waistY + 2);
    ctx.lineTo(22 + gWork, waistY + 9);
  } else if (role === 'tool_maker') {
    const tapGate = Math.max(0, Math.sin(tSeed * 0.85));
    const tap = (0.5 - 0.5 * Math.cos(tSeed * 3.1)) * 3.6 * tapGate;
    ctx.moveTo(6, shoulderY + 4);
    ctx.lineTo(14, waistY - 1);
    ctx.lineTo(20, waistY + 4 - tap);
  } else if (role === 'firewood') {
    ctx.moveTo(6, shoulderY + 4);
    ctx.lineTo(13, shoulderY + 18 + Math.sin(tSeed * 1.2) * 0.7);
    ctx.lineTo(18, shoulderY + 14 + Math.sin(tSeed * 1.2) * 0.7);
  } else if (role === 'grooming_helper') {
    const cEase = 0.5 - 0.5 * Math.cos(tSeed * 1.8);
    ctx.moveTo(6, shoulderY + 4);
    ctx.lineTo(16, shoulderY - 2);
    ctx.lineTo(20 + cEase * 5.5, shoulderY - 7 + Math.sin(cEase * Math.PI) * -2.2);
  } else if (role === 'supportive_companion') {
    ctx.moveTo(6, shoulderY + 4);
    ctx.lineTo(16, shoulderY + 11 + Math.sin(tSeed * 1.1) * 0.8);
    ctx.lineTo(22, shoulderY + 8 + Math.sin(tSeed * 1.1) * 0.8);
  } else if (role === 'pregnant_mother') {
    ctx.moveTo(5, shoulderY + 5);
    ctx.lineTo(13.5, waistY - 2);
    ctx.lineTo(12.5, waistY + 3 + Math.sin(tSeed * 1.2) * 0.6);
  } else if (role === 'newborn_care') {
    const cradle = Math.sin(tSeed * 1.35) * 1.3;
    // Inner supporting arm behind baby's head/shoulders
    ctx.moveTo(4, shoulderY + 4);
    ctx.lineTo(11, shoulderY + 13 + cradle * 0.6);
    ctx.lineTo(15, shoulderY + 11 + cradle * 0.4);
  } else if (role === 'learning_child') {
    ctx.moveTo(5, shoulderY + 5);
    ctx.lineTo(12, shoulderY + 14 + Math.sin(tSeed * 1.3) * 1.1);
  } else {
    const cGesture = Math.sin(tSeed * 2.1) * 2.6 * (0.3 + 0.7 * playStep);
    ctx.moveTo(5, shoulderY + 4);
    ctx.lineTo(13, shoulderY + 12 + cGesture);
  }
  ctx.stroke();

  if (role === 'firewood') {
    ctx.fillStyle = '#5E381D';
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(8, shoulderY + 6, 18, 5, 2);
    ctx.roundRect(10, shoulderY + 11, 17, 5, 2);
    ctx.fill();
    ctx.stroke();
  } else if (role === 'newborn_care') {
    const cradle = Math.sin(tSeed * 1.35) * 1.3;
    // Swaddled hide newborn bundle with head resting higher/inward toward mother's chest
    ctx.save();
    ctx.translate(14.5, shoulderY + 13.5 + cradle);
    ctx.rotate(0.26);
    ctx.beginPath();
    ctx.ellipse(0.5, 0.5, 9.6, 5.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#D7A46F';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();

    // Fur rim & round pale baby head tucked on chest side
    ctx.beginPath();
    ctx.arc(-5.2, -1.2, 5.1, 0, Math.PI * 2);
    ctx.fillStyle = '#EBD2AE';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-5.8, -1.3, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFDF8';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Tiny peaceful eyes & hair wisp
    ctx.beginPath();
    ctx.moveTo(-7.0, -5.2);
    ctx.quadraticCurveTo(-5.5, -6.9, -4.0, -5.3);
    ctx.stroke();
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.arc(-7.0, -1.2, 0.85, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-4.7, -1.2, 0.85, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();

    // Front cradling forearm & hand wrapping visibly across lower swaddle
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(5.5, shoulderY + 5);
    ctx.lineTo(7.5, shoulderY + 16 + cradle * 0.7);
    ctx.lineTo(18.5, shoulderY + 16.5 + cradle);
    ctx.stroke();
  }

  // Stick-figure neck connecting shoulders cleanly to head (no floating head)
  const headY = shoulderY - 14;
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, shoulderY + 3);
  ctx.lineTo(0, headY);
  ctx.stroke();

  // Round white iconic stick-figure head
  ctx.beginPath();
  ctx.arc(1, headY - 9, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#2B1910';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Bone hair ornament on adornment figure
  if (role === 'woman_adornment') {
    ctx.beginPath();
    ctx.moveTo(-4, headY - 11);
    ctx.lineTo(8, headY - 8);
    ctx.strokeStyle = '#F3EAD7';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(0, headY, 13.5, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Bangs & simple eye + calm smile
  ctx.beginPath();
  ctx.moveTo(-12, headY - 2);
  ctx.quadraticCurveTo(-8, headY - 14, 2, headY - 13);
  ctx.quadraticCurveTo(10, headY - 12, 12, headY - 4);
  ctx.quadraticCurveTo(4, headY - 8, -12, headY - 2);
  ctx.fillStyle = '#2B1910';
  ctx.fill();

  ctx.fillStyle = '#15110E';
  ctx.beginPath();
  ctx.arc(5, headY - 1, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(4, headY + 4.5, 3, 0.2, Math.PI - 0.3);
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

function drawCaveBirthCompanionWomen(
  ctx: CanvasRenderingContext2D,
  ribAnchorX: number,
  groundY: number,
  scaleNorm: number,
  dir: number,
  timeSec: number,
  contractionPulse = 0
): void {
  // Helper matching protagonist's adult stick-figure geometry & white oval head so all 3 women look peer-sized
  // Companion Woman A: behind/beside protagonist's back & shoulders (x = ribAnchorX - dir * 56 * scaleNorm, facing +dir)
  {
    const cx = ribAnchorX - dir * 56 * scaleNorm;
    const leanComfort = 0.14 + Math.sin(timeSec * 1.45) * 0.03 + contractionPulse * 0.05;
    const breath = Math.sin(timeSec * 1.8) * 0.9;

    ctx.save();
    ctx.translate(cx, groundY);
    ctx.scale(dir * scaleNorm, scaleNorm);

    // Contact shadow on cave floor/mat
    ctx.beginPath();
    ctx.ellipse(2, 4, 26, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(12, 8, 6, 0.34)';
    ctx.fill();

    // Kneeling legs (back knee folded behind, front knee braced on bedding)
    ctx.strokeStyle = '#17120E';
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -24);
    ctx.lineTo(14, -12);
    ctx.lineTo(-4, 0);
    ctx.moveTo(2, -24);
    ctx.lineTo(22, -13);
    ctx.lineTo(6, 1);
    ctx.stroke();

    // Soft moccasin foot cuff
    ctx.beginPath();
    ctx.ellipse(-5, 0, 6.5, 3.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#6A3D1E';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();

    ctx.save();
    ctx.translate(0, -24);
    ctx.rotate(leanComfort);

    // Torso Waist = 0, Shoulders = -56, Head = -90 (world groundY - 80 / groundY - 114 -> matches protagonist!)
    // STYLE 1: Asymmetric single-shoulder spotted leopard/wildcat hide wrap-tunic + ochre shoulder shawl & fringe skirt
    ctx.beginPath();
    ctx.moveTo(-12, -55 + breath * 0.4);
    ctx.quadraticCurveTo(0, -58 + breath * 0.4, 13, -51 + breath * 0.4);
    ctx.quadraticCurveTo(18, -28, 22, 12);
    // Fringed pelt hem
    ctx.lineTo(14, 7);
    ctx.lineTo(9, 15);
    ctx.lineTo(2, 8);
    ctx.lineTo(-5, 16);
    ctx.lineTo(-12, 8);
    ctx.lineTo(-20, 14);
    ctx.quadraticCurveTo(-18, -16, -12, -55 + breath * 0.4);
    ctx.closePath();

    const spotGrad = ctx.createLinearGradient(-16, -56, 18, 15);
    spotGrad.addColorStop(0, '#DFB072');
    spotGrad.addColorStop(0.55, '#C99352');
    spotGrad.addColorStop(1, '#9E6B33');
    ctx.fillStyle = spotGrad;
    ctx.fill();
    ctx.lineWidth = 2.1;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();

    // Distinct wildcat dappled spots across tunic
    const spots: [number, number, number][] = [
      [-5, -42, 3.2],
      [6, -37, 2.8],
      [-8, -24, 3.5],
      [4, -22, 3.1],
      [11, -11, 2.7],
      [-4, -6, 3.3],
      [5, 2, 2.9],
      [-11, 2, 2.5],
    ];
    for (const [sx, sy, sr] of spots) {
      ctx.beginPath();
      ctx.ellipse(sx, sy, sr, sr * 0.72, 0.25, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(72, 42, 20, 0.76)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sx - 0.6, sy - 0.4, sr * 0.38, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(184, 126, 68, 0.7)';
      ctx.fill();
    }

    // Stitched leather waist cord + bone toggle pendant
    ctx.strokeStyle = '#593014';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-14, -15);
    ctx.quadraticCurveTo(2, -11, 16, -15);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(5, -7, 2.2, 5.2, 0.15, 0, Math.PI * 2);
    ctx.fillStyle = '#EFE6D5';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();

    // Ochre woven-bark asymmetric shoulder shawl capelet over upper back & left shoulder
    ctx.beginPath();
    ctx.moveTo(-14, -56 + breath * 0.4);
    ctx.quadraticCurveTo(-2, -62 + breath * 0.4, 14, -53 + breath * 0.4);
    ctx.quadraticCurveTo(10, -40, 2, -37);
    ctx.quadraticCurveTo(-11, -35, -18, -42);
    ctx.closePath();
    ctx.fillStyle = '#E8CEA1';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();

    // Supporting back arm gently touching/bracing the labouring woman's shoulder/back
    const swayH = Math.sin(timeSec * 1.9) * 1.6;
    ctx.strokeStyle = '#1B1512';
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(4, -50 + breath * 0.4);
    ctx.lineTo(22, -41 + breath * 0.3);
    ctx.lineTo(38 + swayH * 0.4, -44 + swayH * 0.3);
    ctx.stroke();

    // Forearm steadying lower rib/hip side with soft damp leather cloth in hand
    ctx.strokeStyle = '#14100E';
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(7, -46 + breath * 0.4);
    ctx.lineTo(20, -28);
    ctx.lineTo(32 + swayH * 0.5, -26 - swayH * 0.2);
    ctx.stroke();
    // Small pale damp cloth
    ctx.beginPath();
    ctx.ellipse(34 + swayH * 0.5, -25 - swayH * 0.2, 5.5, 4, 0.2, 0, Math.PI * 2);
    ctx.fillStyle = '#DEC8A6';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();

    // Stick-figure neck bridging shoulder/shawl cleanly to head (matches protagonist neck geometry)
    const headY = -82 + breath * 0.6;
    ctx.strokeStyle = '#14100D';
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -52 + breath * 0.4);
    ctx.quadraticCurveTo(0.8, (-52 + headY) * 0.5, 1, headY);
    ctx.stroke();

    // Head (braided crown + high bun with carved bone hair-pin)
    // High bun
    ctx.beginPath();
    ctx.arc(-8, headY - 11, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = '#28170F';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();
    // Bone hair-pin
    ctx.strokeStyle = '#F5EDE0';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-16, headY - 15);
    ctx.lineTo(2, headY - 8);
    ctx.stroke();

    // White oval face
    ctx.beginPath();
    ctx.arc(1, headY, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2.3;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();

    // Braided front hairline
    ctx.beginPath();
    ctx.moveTo(-13, headY - 2);
    ctx.quadraticCurveTo(-8, headY - 16, 4, headY - 15);
    ctx.quadraticCurveTo(13, headY - 13, 14, headY - 4);
    ctx.quadraticCurveTo(3, headY - 9, -13, headY - 2);
    ctx.fillStyle = '#28170F';
    ctx.fill();

    // Reassuring attentive expression looking toward mother
    ctx.fillStyle = '#15110E';
    ctx.beginPath();
    ctx.arc(7, headY - 1.5, 2.0, 0, Math.PI * 2);
    ctx.fill();
    // Calm arched brow
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(4, headY - 5.5);
    ctx.quadraticCurveTo(7.5, headY - 7.5, 11, headY - 5.2);
    ctx.stroke();
    // Gentle reassuring mouth
    ctx.beginPath();
    ctx.arc(6.5, headY + 5, 3.2, 0.15, Math.PI - 0.35);
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  }

  // Companion Woman B: kneeling/crouching in front beside mother's knees/belly assisting delivery
  // Positioned at charX + dir * 70 * scaleNorm, facing -dir toward the mother
  {
    const cx = ribAnchorX + dir * 70 * scaleNorm;
    const leanReady = 0.24 + contractionPulse * 0.07 + Math.sin(timeSec * 1.55 + 0.8) * 0.025;
    const breath = Math.sin(timeSec * 1.7 + 1.1) * 0.85;

    ctx.save();
    ctx.translate(cx, groundY);
    ctx.scale(-dir * scaleNorm, scaleNorm);

    // Contact shadow
    ctx.beginPath();
    ctx.ellipse(2, 4, 28, 6.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(12, 8, 6, 0.35)';
    ctx.fill();

    // Kneeling braced legs on cave hide mat
    ctx.strokeStyle = '#17120E';
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-5, -24);
    ctx.lineTo(15, -13);
    ctx.lineTo(-3, 0);
    ctx.moveTo(3, -24);
    ctx.lineTo(24, -12);
    ctx.lineTo(7, 1);
    ctx.stroke();

    // Warm folded clean hide swaddle/delivery cloth held/resting right beside her knees ready for newborn
    ctx.beginPath();
    ctx.ellipse(30, -3, 14, 5.5, -0.08, 0, Math.PI * 2);
    ctx.fillStyle = '#E5BE86';
    ctx.fill();
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();

    ctx.save();
    ctx.translate(0, -24);
    ctx.rotate(leanReady);

    // STYLE 2: Two-piece outfit — Long tiered terracotta-rust wrapped leather skirt + dark smoky-umber fur vest with cream fleece collar
    // 2a. Tiered terracotta/sienna leather skirt
    ctx.beginPath();
    ctx.moveTo(-11, -18);
    ctx.lineTo(13, -18);
    ctx.quadraticCurveTo(21, -2, 24, 15);
    ctx.lineTo(10, 16);
    ctx.lineTo(-4, 15);
    ctx.lineTo(-19, 14);
    ctx.quadraticCurveTo(-16, -2, -11, -18);
    ctx.closePath();
    const skirtGrad = ctx.createLinearGradient(-14, -18, 22, 16);
    skirtGrad.addColorStop(0, '#9B4B31');
    skirtGrad.addColorStop(0.55, '#7E3721');
    skirtGrad.addColorStop(1, '#582213');
    ctx.fillStyle = skirtGrad;
    ctx.fill();
    ctx.lineWidth = 2.1;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();

    // Diagonal wrapped overlap & rawhide side stitching on skirt
    ctx.beginPath();
    ctx.moveTo(2, -16);
    ctx.quadraticCurveTo(10, -2, 13, 15);
    ctx.strokeStyle = '#38150C';
    ctx.lineWidth = 2.0;
    ctx.stroke();
    for (let st = 0; st < 4; st++) {
      const sy = -11 + st * 6.5;
      ctx.beginPath();
      ctx.moveTo(2 + st * 2.2, sy);
      ctx.lineTo(7 + st * 2.2, sy + 2.2);
      ctx.strokeStyle = '#DEC198';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Shell-beaded hip sash
    ctx.strokeStyle = '#EBDDC4';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-12, -15);
    ctx.quadraticCurveTo(2, -12, 14, -15);
    ctx.stroke();

    // 2b. Dark espresso/charcoal sleeveless fur vest over upper torso
    ctx.beginPath();
    ctx.moveTo(-11, -55 + breath * 0.4);
    ctx.quadraticCurveTo(1, -58 + breath * 0.4, 12, -52 + breath * 0.4);
    ctx.lineTo(14, -15);
    ctx.quadraticCurveTo(2, -12, -13, -15);
    ctx.closePath();
    const vestGrad = ctx.createLinearGradient(-12, -56, 14, -15);
    vestGrad.addColorStop(0, '#4E3C33');
    vestGrad.addColorStop(0.6, '#3B2C25');
    vestGrad.addColorStop(1, '#291E19');
    ctx.fillStyle = vestGrad;
    ctx.fill();
    ctx.lineWidth = 2.1;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();

    // Fluffy cream sheep/goat fleece collar trim around neck & vest front
    ctx.beginPath();
    ctx.moveTo(-11, -55 + breath * 0.4);
    ctx.quadraticCurveTo(0, -47 + breath * 0.4, 13, -53 + breath * 0.4);
    ctx.quadraticCurveTo(8, -42, 0, -41);
    ctx.quadraticCurveTo(-8, -43, -11, -55 + breath * 0.4);
    ctx.closePath();
    ctx.fillStyle = '#EADCC3';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();

    // Attentive helping arms reaching steadily toward protagonist/cloth ready to deliver
    const reachPulse = Math.sin(timeSec * 2.1 + 0.5) * 1.4 + contractionPulse * 2.2;
    ctx.strokeStyle = '#1B1512';
    ctx.lineWidth = 5.1;
    ctx.beginPath();
    ctx.moveTo(6, -49 + breath * 0.4);
    ctx.lineTo(22, -32);
    ctx.lineTo(35 + reachPulse, -23);
    ctx.stroke();

    ctx.strokeStyle = '#130F0D';
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(8, -45 + breath * 0.4);
    ctx.lineTo(23, -24);
    ctx.lineTo(38 + reachPulse, -16);
    ctx.stroke();

    // Pale cowrie/bone wrist bracelet cuff on foreground forearm
    ctx.strokeStyle = '#E8D9BF';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(31 + reachPulse * 0.7, -20.5);
    ctx.lineTo(33.5 + reachPulse * 0.85, -18.5);
    ctx.stroke();

    // Stick-figure neck bridging fur vest & fleece collar cleanly up to head (zero floating head)
    const headY = -82 + breath * 0.6;
    ctx.strokeStyle = '#14100D';
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -50 + breath * 0.4);
    ctx.quadraticCurveTo(0.8, (-50 + headY) * 0.5, 1, headY);
    ctx.stroke();

    // Flowing loose hair behind neck/shoulders
    ctx.beginPath();
    ctx.moveTo(-12, headY - 6);
    ctx.bezierCurveTo(-20, headY + 4, -22, headY + 26, -15, headY + 40);
    ctx.lineTo(-7, headY + 34);
    ctx.quadraticCurveTo(-9, headY + 14, -4, headY + 2);
    ctx.closePath();
    ctx.fillStyle = '#24140D';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();

    // White oval stick head
    ctx.beginPath();
    ctx.arc(1, headY, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2.3;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();

    // Bangs & top hair
    ctx.beginPath();
    ctx.moveTo(-14, headY - 2);
    ctx.quadraticCurveTo(-9, headY - 16, 4, headY - 15);
    ctx.quadraticCurveTo(13, headY - 12, 14, headY - 4);
    ctx.quadraticCurveTo(2, headY - 8, -14, headY - 2);
    ctx.fillStyle = '#24140D';
    ctx.fill();

    // Ochre terracotta headband across brow
    ctx.beginPath();
    ctx.moveTo(-12.5, headY - 5);
    ctx.quadraticCurveTo(2, headY - 11, 13, headY - 5.5);
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = '#C45F38';
    ctx.stroke();

    // Focused compassionate eyes & concentrated expression
    ctx.fillStyle = '#15110E';
    ctx.beginPath();
    ctx.arc(7.5, headY - 1, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(4.5, headY - 5.0);
    ctx.lineTo(11, headY - 4.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4.5, headY + 5);
    ctx.quadraticCurveTo(7.5, headY + 4.2, 10, headY + 5.5);
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  }
}

/**
 * Full-frame Natural Stone Cave Interior for Video 3 Act 1 Opening & Wake-Up,
 * and Video 5 Act 9 Childbirth Inside Cave:
 * Natural rocky cave walls, arched stone mouth, atmospheric shaft or warm cave firelight,
 * soft bedding of dry grass, leaves & animal hides, prehistoric belongings,
 * and optional two companion Stone Age women by her side assisting delivery.
 */
export function drawPrehistoricCaveInterior(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  groundY: number,
  charX: number,
  scaleNorm: number,
  timeSec: number,
  interiorReveal: number,
  options: {
    gourdFullness?: number;
    timeOfDay?: TimeOfDay;
    skyTopColor?: string;
    skyHorizonColor?: string;
    dirMul?: number;
    childbirthSupport?: boolean;
    contractionIntensity?: number;
  } = {}
): void {
  const reveal = clamp(interiorReveal, 0, 1);
  if (reveal <= 0.01) return;

  const dir = (options.dirMul ?? 1) >= 0 ? 1 : -1;
  const exitRaw = 1 - reveal;
  const exitP = exitRaw * exitRaw * (3 - 2 * exitRaw);
  const caveDriftX = -dir * exitP * 225 * scaleNorm;
  const isChildbirthCave = Boolean(options.childbirthSupport);
  const isFirelit =
    options.timeOfDay === TimeOfDay.FIRELIGHT ||
    options.timeOfDay === TimeOfDay.DUSK ||
    options.timeOfDay === TimeOfDay.GOLDEN_HOUR ||
    isChildbirthCave;
  const fireFlicker = 0.88 + Math.sin(timeSec * 10.5) * 0.09 + Math.cos(timeSec * 16.2) * 0.06;

  ctx.save();
  ctx.globalAlpha = Math.pow(reveal, 1.22);

  // Cave mouth opening widens & sweeps past her as she walks out
  const mouthDistFromChar = (isChildbirthCave ? 295 : 260 - exitP * 180) * scaleNorm;
  const mouthX =
    dir >= 0
      ? Math.min(width * 0.94, charX + mouthDistFromChar)
      : Math.max(width * 0.06, charX - mouthDistFromChar);
  const mouthY = groundY - (78 + exitP * 32) * scaleNorm;
  const mouthRx = (152 + exitP * 255) * scaleNorm;
  const mouthRy = (136 + exitP * 230) * scaleNorm;

  // 1. Stone cavern dark surrounding walls (covering interior frame except natural rocky mouth)
  const wallGrad = ctx.createRadialGradient(
    mouthX - dir * 45 * scaleNorm,
    mouthY + 10 * scaleNorm,
    mouthRx * 0.35,
    charX + caveDriftX - dir * 60 * scaleNorm,
    groundY - 95 * scaleNorm,
    Math.max(width, height) * 0.86
  );
  if (isFirelit) {
    wallGrad.addColorStop(0, '#624835');
    wallGrad.addColorStop(0.42, '#433023');
    wallGrad.addColorStop(0.78, '#281C15');
    wallGrad.addColorStop(1, '#140E0B');
  } else {
    wallGrad.addColorStop(0, '#5A4A3C');
    wallGrad.addColorStop(0.42, '#3D3128');
    wallGrad.addColorStop(0.78, '#251D17');
    wallGrad.addColorStop(1, '#15100D');
  }

  ctx.fillStyle = wallGrad;
  ctx.beginPath();
  ctx.rect(-width * 0.85, -height * 0.85, width * 2.7, height * 2.7);
  // Cut irregular organic rock cave opening
  ctx.moveTo(mouthX - mouthRx, groundY + 12 * scaleNorm);
  ctx.bezierCurveTo(
    mouthX - mouthRx * 1.04,
    mouthY - mouthRy * 0.55,
    mouthX - mouthRx * 0.42,
    mouthY - mouthRy * 1.05,
    mouthX + mouthRx * 0.14,
    mouthY - mouthRy * 0.96
  );
  ctx.bezierCurveTo(
    mouthX + mouthRx * 0.88,
    mouthY - mouthRy * 0.82,
    mouthX + mouthRx * 1.05,
    mouthY - mouthRy * 0.15,
    mouthX + mouthRx * 0.96,
    groundY + 12 * scaleNorm
  );
  ctx.closePath();
  ctx.fill('evenodd');

  // 2. Layered rock facets & natural cave ceiling crevices (soft depth & shadows)
  ctx.save();
  ctx.strokeStyle = 'rgba(14, 10, 8, 0.48)';
  ctx.lineWidth = 2.6 * scaleNorm;
  const ribAnchorX = charX + caveDriftX;
  const rockRibs = [
    [-280 * dir, -210, -140 * dir, -145, -20 * dir, -175],
    [-210 * dir, -135, -90 * dir, -82, 35 * dir, -110],
    [-310 * dir, -65, -180 * dir, -35, -95 * dir, -52],
    [
      mouthX - ribAnchorX - 155 * dir,
      -200,
      mouthX - ribAnchorX - 60 * dir,
      -215,
      mouthX - ribAnchorX + 40 * dir,
      -185,
    ],
  ];
  for (const [x1, y1, cx, cy, x2, y2] of rockRibs) {
    ctx.beginPath();
    ctx.moveTo(ribAnchorX + x1 * scaleNorm, groundY + y1 * scaleNorm);
    ctx.quadraticCurveTo(
      ribAnchorX + cx * scaleNorm,
      groundY + cy * scaleNorm,
      ribAnchorX + x2 * scaleNorm,
      groundY + y2 * scaleNorm
    );
    ctx.stroke();
  }
  ctx.restore();

  // 3. Uneven rocky stone cave floor below interior space (fades gently at threshold)
  const floorAlpha = Math.pow(reveal, 1.38);
  if (floorAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = reveal * floorAlpha;
    const floorGrad = ctx.createLinearGradient(0, groundY - 8 * scaleNorm, 0, height * 1.2);
    floorGrad.addColorStop(0, isFirelit ? '#604936' : '#5A493A');
    floorGrad.addColorStop(0.28, '#42352A');
    floorGrad.addColorStop(1, '#201813');
    ctx.fillStyle = floorGrad;
    ctx.beginPath();
    ctx.moveTo(-width * 0.85, groundY + 4 * scaleNorm);
    ctx.quadraticCurveTo(
      ribAnchorX - dir * 120 * scaleNorm,
      groundY - 4 * scaleNorm,
      ribAnchorX + dir * 20 * scaleNorm,
      groundY + 3 * scaleNorm
    );
    ctx.quadraticCurveTo(
      mouthX - dir * 70 * scaleNorm,
      groundY - 3 * scaleNorm,
      width * 1.85,
      groundY + 6 * scaleNorm
    );
    ctx.lineTo(width * 1.85, height * 1.85);
    ctx.lineTo(-width * 0.85, height * 1.85);
    ctx.closePath();
    ctx.fill();

    // Subtle floor stone slabs & gravel contour lines
    ctx.strokeStyle = 'rgba(20, 14, 10, 0.36)';
    ctx.lineWidth = 1.6 * scaleNorm;
    for (let i = -2; i <= 3; i++) {
      const sx = ribAnchorX + i * 95 * scaleNorm;
      const sy = groundY + (14 + Math.abs(i % 2) * 8) * scaleNorm;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 34 * scaleNorm, 6 * scaleNorm, 0.04 * i, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4. Warm flickering stone firepit glow when inside cave during firelight / labour OR morning dawn shaft
  if (isFirelit) {
    const caveFireX = ribAnchorX + dir * 145 * scaleNorm;
    const caveFireY = groundY + 5 * scaleNorm;
    const caveGlowR = 230 * scaleNorm * fireFlicker;
    const caveWarmGrad = ctx.createRadialGradient(
      caveFireX,
      caveFireY - 18 * scaleNorm,
      8 * scaleNorm,
      caveFireX - dir * 40 * scaleNorm,
      caveFireY - 36 * scaleNorm,
      caveGlowR
    );
    caveWarmGrad.addColorStop(0, 'rgba(255, 198, 92, 0.34)');
    caveWarmGrad.addColorStop(0.4, 'rgba(234, 102, 24, 0.16)');
    caveWarmGrad.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = caveWarmGrad;
    ctx.beginPath();
    ctx.arc(caveFireX, caveFireY - 18 * scaleNorm, caveGlowR, 0, Math.PI * 2);
    ctx.fill();

    // Small interior cave hearth stone pit + crackling embers & gentle flame
    ctx.save();
    ctx.translate(caveFireX, caveFireY);
    ctx.scale(scaleNorm * 0.92, scaleNorm * 0.92);
    ctx.beginPath();
    ctx.ellipse(0, 1, 20, 5.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#251C17';
    ctx.fill();
    const swayF = Math.sin(timeSec * 8.2) * 3.0;
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.quadraticCurveTo(-7, -15 * fireFlicker, swayF, -25 * fireFlicker);
    ctx.quadraticCurveTo(9, -14 * fireFlicker, 9, 0);
    ctx.closePath();
    ctx.fillStyle = '#F97316';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4.5, 0);
    ctx.quadraticCurveTo(-3, -10 * fireFlicker, swayF * 0.5, -16 * fireFlicker);
    ctx.quadraticCurveTo(4.5, -9 * fireFlicker, 4.5, 0);
    ctx.closePath();
    ctx.fillStyle = '#FEF08A';
    ctx.fill();
    for (let st = -3; st <= 3; st++) {
      ctx.beginPath();
      ctx.ellipse(st * 6.2, 2 + Math.abs(st % 2) * 1.4, 4.6, 3.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = st % 2 === 0 ? '#746B62' : '#585048';
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = '#181310';
      ctx.stroke();
    }
    ctx.restore();
  }

  if (!isChildbirthCave || options.timeOfDay === TimeOfDay.DAWN) {
    // Soft morning sunrise/dawn light beam entering through cave mouth onto bedding
    ctx.save();
    const beamAlpha = isChildbirthCave ? 0.09 : 0.17;
    const beamGrad = ctx.createLinearGradient(
      mouthX,
      mouthY - 40 * scaleNorm,
      ribAnchorX - dir * 75 * scaleNorm,
      groundY + 10 * scaleNorm
    );
    beamGrad.addColorStop(0, `rgba(255, 224, 152, ${beamAlpha})`);
    beamGrad.addColorStop(0.55, `rgba(252, 198, 112, ${beamAlpha * 0.42})`);
    beamGrad.addColorStop(1, 'rgba(252, 198, 112, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(mouthX - dir * 42 * scaleNorm, mouthY - 78 * scaleNorm);
    ctx.lineTo(mouthX + dir * 55 * scaleNorm, mouthY + 55 * scaleNorm);
    ctx.lineTo(ribAnchorX + dir * 48 * scaleNorm, groundY + 14 * scaleNorm);
    ctx.lineTo(ribAnchorX - dir * 115 * scaleNorm, groundY + 8 * scaleNorm);
    ctx.closePath();
    ctx.fill();

    // Gentle floating dust motes catching light beam
    for (let i = 0; i < 8; i++) {
      const drift = (timeSec * 0.16 + i * 0.19) % 1;
      const mx = lerp(mouthX - dir * 25 * scaleNorm, ribAnchorX - dir * 60 * scaleNorm, (i * 0.13 + drift * 0.25) % 1);
      const my = lerp(mouthY - 25 * scaleNorm, groundY - 8 * scaleNorm, drift);
      ctx.fillStyle = `rgba(255, 238, 192, ${(Math.sin(drift * Math.PI) * (isChildbirthCave ? 0.26 : 0.42)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(mx, my, (1.4 + (i % 2) * 0.7) * scaleNorm, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. Simple prehistoric bedding (wider birthing hide spread when childbirthSupport is active)
  const bedX = isChildbirthCave ? ribAnchorX : ribAnchorX - dir * 24 * scaleNorm;
  const bedY = groundY + 4 * scaleNorm;
  const bedScaleX = isChildbirthCave ? 1.38 : 1.0;
  ctx.save();
  ctx.translate(bedX, bedY);
  ctx.scale(dir * scaleNorm, scaleNorm);

  // Contact shadow on stone cave floor
  ctx.save();
  ctx.scale(bedScaleX, 1);
  ctx.beginPath();
  ctx.ellipse(0, 5, 86, 12, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(12, 8, 6, 0.42)';
  ctx.fill();

  // Base layer of dry golden grasses & reeds
  ctx.strokeStyle = '#9C7B42';
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  for (let i = -7; i <= 7; i++) {
    const gx = i * 9.5;
    ctx.beginPath();
    ctx.moveTo(gx - 12, 3 + (i % 2));
    ctx.quadraticCurveTo(gx, -4, gx + 14, 2 - (i % 3));
    ctx.stroke();
  }

  // Scattered broad dried leaves tucked under hide
  const leafOffsets = [-64, -44, 52, 68];
  for (let i = 0; i < leafOffsets.length; i++) {
    ctx.beginPath();
    ctx.ellipse(leafOffsets[i], 1 + (i % 2) * 2, 10, 4.5, (i - 1.5) * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? '#7E6533' : '#657537';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#1E1711';
    ctx.stroke();
  }

  // Soft tanned animal-hide sleeping / birthing mat
  ctx.beginPath();
  ctx.moveTo(-70, 2);
  ctx.bezierCurveTo(-56, -8, -14, -10, 40, -7);
  ctx.quadraticCurveTo(70, -4, 72, 4);
  ctx.quadraticCurveTo(22, 11, -34, 9);
  ctx.quadraticCurveTo(-62, 7, -70, 2);
  ctx.closePath();
  const matGrad = ctx.createLinearGradient(-65, -8, 65, 8);
  matGrad.addColorStop(0, '#B07B46');
  matGrad.addColorStop(0.55, '#966335');
  matGrad.addColorStop(1, '#714722');
  ctx.fillStyle = matGrad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#16110D';
  ctx.stroke();

  // Folded fur head/back bolster on left end of bedding
  ctx.beginPath();
  ctx.ellipse(-44, -4, 18, 7.5, -0.08, 0, Math.PI * 2);
  ctx.fillStyle = '#C28D56';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#16110D';
  ctx.stroke();
  ctx.restore();

  // 6. Simple prehistoric personal belongings beside cave wall (leather pouch, flint scraper, resting gourd vessel)
  ctx.beginPath();
  ctx.ellipse(isChildbirthCave ? -128 : -98, 2, 11, 7.5, 0.15, 0, Math.PI * 2);
  ctx.fillStyle = '#7C4B26';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#15100C';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(isChildbirthCave ? -144 : -116, 4);
  ctx.lineTo(isChildbirthCave ? -137 : -109, -4);
  ctx.lineTo(isChildbirthCave ? -129 : -101, 3);
  ctx.closePath();
  ctx.fillStyle = '#9C968D';
  ctx.fill();
  ctx.stroke();

  // Resting water gourd container (ready near birth / cave wall)
  drawWaterContainerProp(
    ctx,
    isChildbirthCave ? 102 : 92,
    -8,
    0.84,
    options.gourdFullness ?? (isChildbirthCave ? 0.72 : 0.12),
    0.04,
    0
  );

  // Only draw sitting rock ledge during Act 1 wake-up (not under childbirth companions)
  if (!isChildbirthCave) {
    ctx.save();
    ctx.translate(22, -4);
    ctx.beginPath();
    ctx.ellipse(0, 3, 28, 5.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(12, 8, 6, 0.32)';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-25, 2);
    ctx.quadraticCurveTo(-24, -22, -4, -22);
    ctx.lineTo(14, -21);
    ctx.quadraticCurveTo(27, -18, 25, 2);
    ctx.closePath();
    const ledgeGrad = ctx.createLinearGradient(-20, -22, 18, 2);
    ledgeGrad.addColorStop(0, '#857768');
    ledgeGrad.addColorStop(0.6, '#65584B');
    ledgeGrad.addColorStop(1, '#443A31');
    ctx.fillStyle = ledgeGrad;
    ctx.fill();
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = '#18120D';
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  // 7. Two Stone Age companion women by her side inside the cave during labour, wearing clearly distinct clothing styles
  if (isChildbirthCave) {
    drawCaveBirthCompanionWomen(
      ctx,
      ribAnchorX,
      groundY + 2 * scaleNorm,
      scaleNorm,
      dir,
      timeSec,
      options.contractionIntensity ?? 0
    );
  }

  // Soft dark vignette framing cave rock arch depth
  const caveEdge =
    dir >= 0
      ? ctx.createLinearGradient(0, 0, mouthX, 0)
      : ctx.createLinearGradient(width, 0, mouthX, 0);
  caveEdge.addColorStop(0, 'rgba(14, 10, 8, 0.35)');
  caveEdge.addColorStop(0.6, 'rgba(14, 10, 8, 0.08)');
  caveEdge.addColorStop(1, 'rgba(14, 10, 8, 0)');
  ctx.fillStyle = caveEdge;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}

/**
 * Connected East African Cave & Woodland Campsite (Act 1 Exterior, Act 6 Grooming Area, Act 8 Evening Community):
 * Natural stone cave cliff & dark cave mouth anchored consistently at left-center of camp,
 * stone campfire ring, sitting log, resting water gourd, and Act 8 community members.
 */
export function drawPrehistoricWoodlandCamp(
  ctx: CanvasRenderingContext2D,
  sx: number,
  groundY: number,
  scale: number,
  timeSec: number,
  options: {
    showCommunity?: boolean;
    communityPreset?: CommunityPresetKind;
    showNearbyStream?: boolean;
    birthCarePhase?: 'none' | 'pregnant' | 'newborn' | 'settlement';
    gourdFullness?: number;
    showHearthOnly?: boolean;
    timeOfDay?: TimeOfDay;
    fireGlowAlpha?: number;
  } = {}
): void {
  ctx.save();
  ctx.translate(sx, groundY);
  ctx.scale(scale, scale);

  const isEvening =
    options.timeOfDay === TimeOfDay.DUSK ||
    options.timeOfDay === TimeOfDay.GOLDEN_HOUR ||
    options.timeOfDay === TimeOfDay.FIRELIGHT;
  const fireAlpha = options.fireGlowAlpha ?? (isEvening ? 0.95 : 0.45);

  // Packed-earth cave apron / campsite clearing patch
  ctx.beginPath();
  ctx.ellipse(20, 4, 210, 17, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(128, 96, 62, 0.28)';
  ctx.fill();

  if (!options.showHearthOnly) {
    // 1. Consistent Natural Stone Cave Cliff & Entrance (replaces outdoor tent; matches Act 1 cave interior!)
    const cvX = -108;
    ctx.save();
    // Base cliff shadow
    ctx.beginPath();
    ctx.ellipse(cvX, 5, 118, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(14, 10, 7, 0.36)';
    ctx.fill();

    // Rugged rocky hillock / cave overhang silhouette
    ctx.beginPath();
    ctx.moveTo(cvX - 114, 3);
    ctx.bezierCurveTo(cvX - 110, -76, cvX - 68, -138, cvX - 12, -144);
    ctx.bezierCurveTo(cvX + 46, -148, cvX + 94, -92, cvX + 106, 3);
    ctx.closePath();
    const rockGrad = ctx.createLinearGradient(cvX - 80, -142, cvX + 75, 4);
    rockGrad.addColorStop(0, '#85776A');
    rockGrad.addColorStop(0.45, '#685B4F');
    rockGrad.addColorStop(1, '#473D34');
    ctx.fillStyle = rockGrad;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();

    // Moss & grass tufts atop cave ridge
    ctx.fillStyle = '#4B6B30';
    ctx.beginPath();
    ctx.ellipse(cvX - 36, -126, 26, 6, -0.25, 0, Math.PI * 2);
    ctx.ellipse(cvX + 18, -134, 22, 5.5, 0.18, 0, Math.PI * 2);
    ctx.fill();

    // Rock strata & fracture lines
    ctx.strokeStyle = 'rgba(24, 18, 14, 0.42)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cvX - 88, -56);
    ctx.quadraticCurveTo(cvX - 36, -86, cvX + 26, -78);
    ctx.moveTo(cvX - 66, -104);
    ctx.quadraticCurveTo(cvX - 4, -120, cvX + 54, -92);
    ctx.stroke();

    // Recessed dark stone cave mouth
    ctx.beginPath();
    ctx.moveTo(cvX - 44, 3);
    ctx.bezierCurveTo(cvX - 46, -54, cvX - 24, -84, cvX + 8, -82);
    ctx.bezierCurveTo(cvX + 38, -80, cvX + 52, -46, cvX + 50, 3);
    ctx.closePath();
    const mouthGrad = ctx.createLinearGradient(cvX, -80, cvX, 4);
    mouthGrad.addColorStop(0, '#140F0C');
    mouthGrad.addColorStop(0.65, '#241B15');
    mouthGrad.addColorStop(1, isEvening ? '#472B19' : '#352920');
    ctx.fillStyle = mouthGrad;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#140F0C';
    ctx.stroke();

    // Subtle glimpse of warm evening firelight / dry bedding edge inside cave entrance
    if (isEvening) {
      const innerGlow = ctx.createRadialGradient(cvX + 2, -16, 4, cvX + 2, -16, 38);
      innerGlow.addColorStop(0, 'rgba(255, 168, 68, 0.34)');
      innerGlow.addColorStop(1, 'rgba(255, 168, 68, 0)');
      ctx.fillStyle = innerGlow;
      ctx.beginPath();
      ctx.arc(cvX + 2, -16, 38, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(cvX + 2, 1, 28, 4.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(176, 134, 78, 0.45)';
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Camp sitting log centered right under sx (grounded cleanly with top at y = -18 — shared in Act 6 & Act 8)
  const logX = -2;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(logX, 3, 36, 5.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15, 10, 7, 0.25)';
  ctx.fill();

  ctx.beginPath();
  ctx.roundRect(logX - 32, -18, 64, 19, 8);
  const logGrad = ctx.createLinearGradient(logX, -18, logX, 2);
  logGrad.addColorStop(0, '#82542F');
  logGrad.addColorStop(0.6, '#5D391E');
  logGrad.addColorStop(1, '#3E2411');
  ctx.fillStyle = logGrad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(logX + 30, -8.5, 5.2, 8.8, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#C99864';
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 3. Stone-ringed Hearth / Campfire
  const fireX = 112;
  ctx.save();
  const flicker = 0.85 + Math.sin(timeSec * 11) * 0.12 + Math.cos(timeSec * 17) * 0.08;
  const glow = ctx.createRadialGradient(fireX, -14, 4, fireX, -14, 72 * flicker);
  glow.addColorStop(0, `rgba(255, 196, 86, ${0.42 * fireAlpha})`);
  glow.addColorStop(0.5, `rgba(234, 88, 12, ${0.18 * fireAlpha})`);
  glow.addColorStop(1, 'rgba(234, 88, 12, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(fireX, -14, 72 * flicker, 0, Math.PI * 2);
  ctx.fill();

  // Ash pit & charred sticks
  ctx.beginPath();
  ctx.ellipse(fireX, 1, 22, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#2B211C';
  ctx.fill();

  ctx.strokeStyle = '#4B2B17';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(fireX - 16, 1);
  ctx.lineTo(fireX + 12, -8);
  ctx.moveTo(fireX + 16, 1);
  ctx.lineTo(fireX - 10, -7);
  ctx.stroke();

  // Flames
  const sway = Math.sin(timeSec * 8.5) * 3.5;
  ctx.beginPath();
  ctx.moveTo(fireX - 10, 0);
  ctx.quadraticCurveTo(fireX - 8, -18 * flicker, fireX + sway, -30 * flicker * (0.65 + fireAlpha * 0.35));
  ctx.quadraticCurveTo(fireX + 10, -16 * flicker, fireX + 10, 0);
  ctx.closePath();
  ctx.fillStyle = '#F97316';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(fireX - 5, 0);
  ctx.quadraticCurveTo(fireX - 3, -12 * flicker, fireX + sway * 0.5, -19 * flicker * (0.65 + fireAlpha * 0.35));
  ctx.quadraticCurveTo(fireX + 5, -10 * flicker, fireX + 5, 0);
  ctx.closePath();
  ctx.fillStyle = '#FEF08A';
  ctx.fill();

  // Perimeter stones
  const stones = [-19, -12, -4, 5, 14, 20];
  for (let i = 0; i < stones.length; i++) {
    ctx.beginPath();
    ctx.ellipse(fireX + stones[i], 3 + (i % 2) * 1.5, 5.2, 3.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? '#7E766E' : '#655D55';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#1B1714';
    ctx.stroke();
  }

  // Soft rising smoke wisps
  for (let i = 0; i < 3; i++) {
    const cycle = (timeSec * 0.38 + i * 0.33) % 1;
    const sy = -32 - cycle * 58;
    const sxWisp = fireX + Math.sin(timeSec * 1.8 + i * 2.1) * (5 + cycle * 9);
    ctx.beginPath();
    ctx.arc(sxWisp, sy, 4 + cycle * 8, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(218, 212, 204, ${(1 - cycle) * 0.22})`;
    ctx.fill();
  }
  ctx.restore();

  // 4. Campsite gourd storage beside cave entrance
  if (options.gourdFullness !== undefined) {
    drawWaterContainerProp(ctx, 48, -14, 0.85, options.gourdFullness, 0.08, 0);
  }

  // No water stream rendered beside home/campsite (freshwater stays far away down valley trails)
  void options.showNearbyStream;

  // 5. Persistent community cast per campsite chapter (consistent positions prevent children popping or teleporting)
  const preset = options.communityPreset ?? (options.showCommunity ? 'evening_gathering' : 'none');
  if (preset === 'morning_waking') {
    drawCampMemberFigure(ctx, -46, 2, 0.84, 1, 'firewood', timeSec);
    drawCampMemberFigure(ctx, 164, 2, 0.9, -1, 'grinder', timeSec);
    drawCampMemberFigure(ctx, 212, 2, 0.82, -1, 'child', timeSec + 0.8);
  } else if (preset === 'busy_camp') {
    drawCampMemberFigure(ctx, -56, 2, 0.82, 1, 'child', timeSec);
    drawCampMemberFigure(ctx, 38, 3, 0.84, -1, 'child', timeSec + 1.1);
    drawCampMemberFigure(ctx, 156, 2, 0.92, -1, 'grinder', timeSec);
    drawCampMemberFigure(ctx, 206, 2, 0.92, -1, 'tool_maker', timeSec + 0.5);
    drawCampMemberFigure(ctx, 252, 2, 0.9, -1, 'firewood', timeSec + 1.4);
  } else if (preset === 'women_adornment') {
    drawCampMemberFigure(ctx, -42, 2, 0.92, 1, 'woman_adornment', timeSec);
    drawCampMemberFigure(ctx, 160, 2, 0.9, -1, 'woman_adornment', timeSec + 1.2);
    drawCampMemberFigure(ctx, 56, 2, 0.84, -1, 'learning_child', timeSec + 0.5);
    drawCampMemberFigure(ctx, 212, 2, 0.83, -1, 'child', timeSec + 1.4);
  } else if (preset === 'shared_grooming') {
    drawCampMemberFigure(ctx, -42, 2, 0.92, 1, 'grooming_helper', timeSec);
    drawCampMemberFigure(ctx, 56, 2, 0.84, -1, 'learning_child', timeSec + 0.5);
    drawCampMemberFigure(ctx, 160, 2, 0.9, -1, 'grinder', timeSec + 1.0);
    drawCampMemberFigure(ctx, 212, 2, 0.83, -1, 'child', timeSec + 1.4);
  } else if (preset === 'companionship_support') {
    drawCampMemberFigure(ctx, -42, 2, 0.92, 1, 'supportive_companion', timeSec);
    drawCampMemberFigure(ctx, 56, 2, 0.84, -1, 'learning_child', timeSec + 0.5);
    drawCampMemberFigure(ctx, 160, 2, 0.9, -1, 'grinder', timeSec + 0.6);
    drawCampMemberFigure(ctx, 212, 2, 0.83, -1, 'child', timeSec + 1.4);
  } else if (preset === 'birth_newborn_care') {
    if (options.birthCarePhase === 'newborn') {
      drawCampMemberFigure(ctx, -18, 2, 0.94, 1, 'newborn_care', timeSec);
      drawCampMemberFigure(ctx, 54, 2, 0.92, -1, 'supportive_companion', timeSec + 0.7);
      drawCampMemberFigure(ctx, -74, 2, 0.9, 1, 'woman_adornment', timeSec + 1.3);
    } else {
      drawCampMemberFigure(ctx, -16, 2, 0.94, 1, 'pregnant_mother', timeSec);
      drawCampMemberFigure(ctx, 54, 2, 0.92, -1, 'supportive_companion', timeSec + 0.7);
      drawCampMemberFigure(ctx, 174, 2, 0.9, -1, 'firewood', timeSec + 1.1);
    }
  } else if (preset === 'children_playing') {
    drawCampMemberFigure(ctx, -56, 2, 0.82, 1, 'child', timeSec);
    drawCampMemberFigure(ctx, 42, 3, 0.84, -1, 'child', timeSec + 1.1);
    drawCampMemberFigure(ctx, 166, 2, 0.91, -1, 'grinder', timeSec + 0.4);
  } else if (preset === 'women_helping') {
    drawCampMemberFigure(ctx, -44, 2, 0.92, 1, 'supportive_companion', timeSec);
    drawCampMemberFigure(ctx, 56, 2, 0.91, -1, 'woman_adornment', timeSec + 0.6);
    drawCampMemberFigure(ctx, 166, 2, 0.91, -1, 'grinder', timeSec + 1.1);
    drawCampMemberFigure(ctx, 214, 2, 0.84, -1, 'learning_child', timeSec + 0.8);
  } else if (preset === 'pregnant_camp_life') {
    drawCampMemberFigure(ctx, -54, 2, 0.82, 1, 'child', timeSec);
    drawCampMemberFigure(ctx, 46, 3, 0.84, -1, 'learning_child', timeSec + 0.9);
    drawCampMemberFigure(ctx, 158, 2, 0.92, -1, 'supportive_companion', timeSec + 0.3);
    drawCampMemberFigure(ctx, 210, 2, 0.9, -1, 'firewood', timeSec + 1.2);
  } else if (preset === 'motherhood_camp') {
    drawCampMemberFigure(ctx, -42, 2, 0.92, 1, 'supportive_companion', timeSec);
    drawCampMemberFigure(ctx, 52, 2, 0.84, -1, 'child', timeSec + 0.7);
    drawCampMemberFigure(ctx, 156, 2, 0.92, -1, 'grinder', timeSec + 0.4);
    drawCampMemberFigure(ctx, 208, 2, 0.91, -1, 'woman_adornment', timeSec + 1.1);
    drawCampMemberFigure(ctx, 248, 2, 0.82, -1, 'child', timeSec + 1.7);
  } else if (preset === 'evening_gathering' || options.showCommunity) {
    drawCampMemberFigure(ctx, -42, 2, 0.92, 1, 'woman_adornment', timeSec);
    drawCampMemberFigure(ctx, 56, 2, 0.84, -1, 'learning_child', timeSec + 0.5);
    drawCampMemberFigure(ctx, 160, 2, 0.91, -1, 'grinder', timeSec);
    drawCampMemberFigure(ctx, 212, 2, 0.83, -1, 'child', timeSec + 1.4);
  }

  ctx.restore();
}

/**
 * Connected East African Stream & Bank Anchor:
 * Flowing stream water, surface ripples, dip displacement rings, riverside wash rock, and reeds.
 */
export function drawNaturalStreamAndBank(
  ctx: CanvasRenderingContext2D,
  sx: number,
  groundY: number,
  scale: number,
  timeSec: number,
  options: {
    dipPulse?: number;
    splashIntensity?: number;
    showWashRock?: boolean;
    spotQuality?: 'muddy_shallows' | 'clear_cove';
    dirMul?: number;
  } = {}
): void {
  const dir = options.dirMul ?? 1;
  ctx.save();
  ctx.translate(sx, groundY);
  ctx.scale(dir * scale, scale);

  const dip = clamp(options.dipPulse ?? 0, 0, 1);
  const splash = clamp(options.splashIntensity ?? 0, 0, 1);
  const isMuddy = options.spotQuality === 'muddy_shallows';

  // Stream channel cut smoothly into riverbank
  ctx.beginPath();
  ctx.moveTo(-220, 4);
  ctx.quadraticCurveTo(-80, -4, 15, 2);
  ctx.quadraticCurveTo(135, 9, 250, -2);
  ctx.lineTo(250, 74);
  ctx.lineTo(-220, 74);
  ctx.closePath();

  const waterGrad = ctx.createLinearGradient(0, 0, 0, 72);
  if (isMuddy) {
    waterGrad.addColorStop(0, '#787158');
    waterGrad.addColorStop(0.4, '#5B543D');
    waterGrad.addColorStop(1, '#3D3728');
  } else {
    waterGrad.addColorStop(0, '#59A5C7');
    waterGrad.addColorStop(0.38, '#3B82A6');
    waterGrad.addColorStop(1, '#20526E');
  }
  ctx.fillStyle = waterGrad;
  ctx.fill();

  // Flowing animated streamlines (murky silt swirls when muddy vs crisp clear sparkles in cove)
  ctx.strokeStyle = isMuddy ? 'rgba(176, 162, 126, 0.36)' : 'rgba(215, 244, 255, 0.45)';
  ctx.lineWidth = isMuddy ? 2.2 : 1.8;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const flow = ((timeSec * (isMuddy ? 32 : 52) + i * 74) % 440) - 210;
    const wy = 14 + (i % 3) * 14 + Math.sin(timeSec * 2 + i) * 1.5;
    ctx.beginPath();
    ctx.moveTo(flow, wy);
    ctx.quadraticCurveTo(flow + 24, wy - 2.2, flow + 48, wy);
    ctx.stroke();
  }

  // Shoreline mud bank & wet stones
  ctx.beginPath();
  ctx.moveTo(-220, 4);
  ctx.quadraticCurveTo(-80, -4, 15, 2);
  ctx.quadraticCurveTo(135, 9, 250, -2);
  ctx.strokeStyle = isMuddy ? '#4A3621' : '#5B432C';
  ctx.lineWidth = isMuddy ? 7 : 5;
  ctx.stroke();

  if (isMuddy) {
    // Muddy silt patches & tangled marsh clumps marking an unsuitable bathing bank
    const siltX = [-64, -12, 32, 82];
    for (let i = 0; i < siltX.length; i++) {
      ctx.beginPath();
      ctx.ellipse(siltX[i], 7 + (i % 2) * 5, 22, 5.5, 0.05, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(84, 66, 42, 0.72)';
      ctx.fill();
    }
  } else {
    const cobbles = [-115, -72, -32, 34, 78, 128, 165];
    for (let i = 0; i < cobbles.length; i++) {
      ctx.beginPath();
      ctx.ellipse(cobbles[i], 2 + (i % 2) * 3, 7 + (i % 3) * 2.5, 4, 0.08, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? '#8B8278' : '#70685F';
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = '#25201B';
      ctx.stroke();
    }
  }

  // Riverside sitting/washing boulder (grounded flat with 22px ledge matching sitRock IK)
  if (options.showWashRock !== false) {
    const rx = -52;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(rx, 2, 34, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 10, 7, 0.26)';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(rx - 30, 1);
    ctx.quadraticCurveTo(rx - 28, -22, rx - 4, -22);
    ctx.quadraticCurveTo(rx + 25, -22, rx + 29, 1);
    ctx.closePath();
    const rockGrad = ctx.createLinearGradient(rx - 24, -22, rx + 22, 2);
    rockGrad.addColorStop(0, '#9B9287');
    rockGrad.addColorStop(0.6, '#7C746B');
    rockGrad.addColorStop(1, '#58524B');
    ctx.fillStyle = rockGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();
    ctx.restore();
  }

  // Subtle background water disturbance ripples when washing/dipping
  if (dip > 0.02 || splash > 0.02) {
    const strength = Math.max(dip, splash);
    ctx.save();
    for (let ring = 0; ring < 3; ring++) {
      const phase = (timeSec * 1.9 + ring * 0.33) % 1;
      const driftX = 24 + phase * 12;
      const rr = (9 + phase * 30) * (0.85 + strength * 0.35);
      ctx.strokeStyle = `rgba(224, 248, 255, ${(1 - phase) * strength * 0.55})`;
      ctx.lineWidth = 1.8 - phase * 0.7;
      ctx.beginPath();
      ctx.ellipse(driftX, 16, rr, rr * 0.30, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Swaying lakeside reeds
  const reedClusters = [-155, -142, 152, 168];
  for (let i = 0; i < reedClusters.length; i++) {
    const sway = Math.sin(timeSec * 2.1 + i * 1.1) * 4.5;
    ctx.strokeStyle = '#4B6E2A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(reedClusters[i], 3);
    ctx.quadraticCurveTo(reedClusters[i] + sway * 0.5, -24, reedClusters[i] + sway, -46 - (i % 2) * 8);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Foreground River Water Surface Overlay:
 * Drawn AFTER the character so the translucent river surface, flowing current lines,
 * water-entry meniscus, ripples, and splashes genuinely submerge the container & dipped hand.
 */
export function drawNaturalStreamSurfaceOverlay(
  ctx: CanvasRenderingContext2D,
  sx: number,
  groundY: number,
  scale: number,
  timeSec: number,
  options: {
    dipPulse?: number;
    dripLevel?: number;
    splashIntensity?: number;
    spotQuality?: 'muddy_shallows' | 'clear_cove';
    dirMul?: number;
  } = {}
): void {
  const dip = clamp(options.dipPulse ?? 0, 0, 1);
  const drip = clamp(options.dripLevel ?? 0, 0, 1);
  const splash = clamp(options.splashIntensity ?? 0, 0, 1);
  const activity = Math.max(dip, drip * 0.85, splash * 0.9);
  if (activity <= 0.015) return;

  const dir = options.dirMul ?? 1;
  const isMuddy = options.spotQuality === 'muddy_shallows';

  ctx.save();
  ctx.translate(sx, groundY);
  ctx.scale(dir * scale, scale);

  // Clip strictly to the water channel below the bank entry line (y >= 5) so knees/cobbles stay untouched
  const waveY = (wx: number) => 5.0 + Math.sin(timeSec * 5.2 + wx * 0.08) * (0.7 + dip * 0.7);
  ctx.beginPath();
  ctx.moveTo(-60, waveY(-60));
  ctx.quadraticCurveTo(0, waveY(0), 28, waveY(28));
  ctx.quadraticCurveTo(64, waveY(64), 115, waveY(115));
  ctx.lineTo(115, 62);
  ctx.lineTo(-60, 62);
  ctx.closePath();
  ctx.clip();

  // 1. Translucent river surface veil passing OVER submerged container & dipped hand
  if (dip > 0.02) {
    const veilGrad = ctx.createLinearGradient(0, 5, 0, 52);
    if (isMuddy) {
      veilGrad.addColorStop(0, `rgba(120, 113, 88, ${0.36 * dip})`);
      veilGrad.addColorStop(0.45, `rgba(91, 84, 61, ${0.52 * dip})`);
      veilGrad.addColorStop(1, `rgba(61, 55, 40, ${0.58 * dip})`);
    } else {
      veilGrad.addColorStop(0, `rgba(98, 178, 212, ${0.38 * dip})`);
      veilGrad.addColorStop(0.42, `rgba(56, 134, 172, ${0.52 * dip})`);
      veilGrad.addColorStop(1, `rgba(30, 86, 118, ${0.58 * dip})`);
    }
    ctx.fillStyle = veilGrad;
    ctx.fillRect(-55, 4, 170, 58);

    // 2. Flowing animated current streaks passing right across the submerged container
    ctx.strokeStyle = isMuddy
      ? `rgba(196, 182, 146, ${0.36 * dip})`
      : `rgba(220, 248, 255, ${0.54 * dip})`;
    ctx.lineWidth = 1.65;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const cyc = ((timeSec * 48 + i * 38) % 160) - 42;
      const ly = 11 + i * 7.5 + Math.sin(timeSec * 3.1 + i * 1.4) * 1.1;
      ctx.beginPath();
      ctx.moveTo(cyc, ly);
      ctx.quadraticCurveTo(cyc + 15, ly - 1.5, cyc + 30, ly + 0.5);
      ctx.stroke();
    }
  }

  // 3. Organic current-drifted ripples & meniscus crest right where vessel enters/exits water
  const rippleAlpha = Math.max(dip, drip * 0.9, splash * 0.75);
  if (rippleAlpha > 0.03) {
    const centerX = 28;
    const centerY = 9.5;
    for (let ring = 0; ring < 3; ring++) {
      const phase = (timeSec * 1.95 + ring * 0.33) % 1;
      const rx = (8 + phase * 28) * (0.8 + rippleAlpha * 0.3);
      const ry = (2.4 + phase * 6.4) * (0.8 + rippleAlpha * 0.3);
      const driftX = centerX + phase * 9;
      ctx.beginPath();
      ctx.ellipse(driftX, centerY + phase * 2.5, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(232, 250, 255, ${(1 - phase) * rippleAlpha * 0.85})`;
      ctx.lineWidth = 1.9 - phase * 0.85;
      ctx.stroke();
    }

    // Crisp lapping surface meniscus arc around the entry pocket
    ctx.beginPath();
    ctx.moveTo(centerX - 24, waveY(centerX - 24) + 1.5);
    ctx.quadraticCurveTo(
      centerX + 2,
      waveY(centerX) + 3.2 + Math.sin(timeSec * 7.2) * 1.1,
      centerX + 28,
      waveY(centerX + 28) + 1.5
    );
    ctx.strokeStyle = `rgba(235, 251, 255, ${0.78 * rippleAlpha})`;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Small emerging water splash droplets on entry & lift-out
    if (drip > 0.08 || (dip > 0.12 && dip < 0.85)) {
      const beadStrength = Math.max(drip, dip * 0.55);
      ctx.fillStyle = `rgba(224, 247, 255, ${0.78 * beadStrength})`;
      for (let s = 0; s < 4; s++) {
        const sc = (timeSec * 3.1 + s * 0.25) % 1;
        const bx = centerX + (s - 1.5) * 9 + Math.sin(s * 2.4) * 3 + sc * 4;
        const by = centerY - Math.sin(sc * Math.PI) * 5.5 + sc * 2.5;
        ctx.beginPath();
        ctx.arc(bx, by, 1.35 * (1 - sc * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.restore();
}

/**
 * Dense Secluded Bush & Foliage Thicket with Tasteful Occlusion Veil for Act 2 Privacy.
 * Ensures zero explicit anatomy or bodily depiction while visually communicating woodland privacy.
 */
export function drawPrivacyThicketAndCutaway(
  ctx: CanvasRenderingContext2D,
  sx: number,
  groundY: number,
  scale: number,
  timeSec: number,
  layer: 'back' | 'front_veil',
  occlusionStrength = 0
): void {
  ctx.save();
  ctx.translate(sx, groundY);
  ctx.scale(scale, scale);

  const wind = Math.sin(timeSec * 2.0) * 3.0;

  if (layer === 'back') {
    // Background thicket wall
    const shrubs = [
      { ox: -54, oy: -28, rx: 42, ry: 34, col: '#2E5120' },
      { ox: 4, oy: -38, rx: 48, ry: 42, col: '#3A6229' },
      { ox: 56, oy: -26, rx: 40, ry: 32, col: '#2A4A1E' },
    ];
    for (const s of shrubs) {
      ctx.beginPath();
      ctx.ellipse(s.ox + wind * 0.4, s.oy, s.rx, s.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = s.col;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#15240E';
      ctx.stroke();
    }
  } else {
    // Tasteful foreground bush occlusion layer (covers lower/mid figure discretely during Act 2)
    const alpha = clamp(0.42 + occlusionStrength * 0.56, 0.35, 0.98);
    ctx.globalAlpha = alpha;
    const fgClumps = [
      { ox: -32, oy: -26, rx: 32, ry: 28, col: '#44702E' },
      { ox: 12, oy: -32, rx: 36, ry: 34, col: '#4F7E36' },
      { ox: 44, oy: -22, rx: 28, ry: 25, col: '#3B6528' },
    ];
    for (const c of fgClumps) {
      ctx.beginPath();
      ctx.ellipse(c.ox + wind * 0.6, c.oy, c.rx, c.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = c.col;
      ctx.fill();
      ctx.lineWidth = 1.9;
      ctx.strokeStyle = '#16270F';
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Woodland mosquitoes and flies hovering cleanly in Minute 16 scenes.
 */
export function drawWoodlandInsects(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  groundY: number,
  scaleNorm: number,
  timeSec: number,
  intensity = 0
): void {
  const alpha = clamp(intensity, 0, 1);
  if (alpha <= 0.03) return;
  ctx.save();
  ctx.globalAlpha = alpha * 0.85;
  for (let i = 0; i < 9; i++) {
    const orbit = timeSec * (2.6 + (i % 3) * 0.95) + i * 1.47;
    const ix =
      centerX +
      Math.sin(orbit * 1.3 + i) * (28 + (i % 4) * 26) * scaleNorm;
    const iy =
      groundY -
      (42 + (i % 5) * 18) * scaleNorm +
      Math.cos(orbit * 2.1 + i * 0.7) * 10 * scaleNorm;
    const wing = Math.sin(timeSec * 42 + i * 3.1) * 2.2 * scaleNorm;

    // Tiny translucent wing flutter
    ctx.strokeStyle = 'rgba(244, 239, 230, 0.65)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(ix, iy);
    ctx.lineTo(ix - 3.2 * scaleNorm, iy - 2.4 * scaleNorm + wing);
    ctx.moveTo(ix, iy);
    ctx.lineTo(ix + 3.2 * scaleNorm, iy - 2.4 * scaleNorm - wing);
    ctx.stroke();

    // Insect body dot
    ctx.beginPath();
    ctx.ellipse(ix, iy, 1.9 * scaleNorm, 1.2 * scaleNorm, 0.2, 0, Math.PI * 2);
    ctx.fillStyle = '#1E1A16';
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Broad-leafed botanical ground patch with moss & optional irritant plant for Minute 6 & Minute 7.
 */
export function drawLeafAndGrassPatch(
  ctx: CanvasRenderingContext2D,
  sx: number,
  groundY: number,
  scale: number,
  timeSec: number,
  options: {
    showMoss?: boolean;
    showIrritantPlant?: boolean;
  } = {}
): void {
  ctx.save();
  ctx.translate(sx, groundY);
  ctx.scale(scale, scale);

  const sway = Math.sin(timeSec * 2.2) * 0.05;

  if (options.showMoss !== false) {
    // Velvet woodland moss cushions
    ctx.fillStyle = '#3F6A2B';
    ctx.strokeStyle = '#192B11';
    ctx.lineWidth = 1.4;
    for (const [mx, mr] of [
      [-18, 13],
      [-4, 16],
      [14, 12],
    ]) {
      ctx.beginPath();
      ctx.ellipse(mx, 2, mr, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  drawBroadLeafProp(ctx, -28, 2, 1.35, 'broad_leaf', -0.4 + sway);
  drawBroadLeafProp(ctx, -6, 3, 1.45, 'broad_leaf', 0.15 + sway);
  drawBroadLeafProp(ctx, 22, 3, 1.3, 'soft_grass', sway * 1.4);
  drawBroadLeafProp(ctx, 42, 4, 1.25, 'broad_leaf', 0.45 + sway);

  if (options.showIrritantPlant) {
    // Thorny / bristled stem on far edge contrasting safe smooth leaves
    ctx.save();
    ctx.translate(64, 3);
    ctx.rotate(0.12 + sway);
    ctx.strokeStyle = '#5F4327';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(3, -24);
    ctx.stroke();
    // Sharp spine thorns
    ctx.strokeStyle = '#9F3C28';
    ctx.lineWidth = 1.4;
    for (let t = -20; t <= -5; t += 5) {
      ctx.beginPath();
      ctx.moveTo(1, t);
      ctx.lineTo(-5, t - 3);
      ctx.moveTo(2, t - 2);
      ctx.lineTo(8, t - 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Clean documentary inset card supporting all 12-minute educational illustrations
 * with historically accurate, non-universal prehistoric explanations.
 */
export function drawEducationalInsetCard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  kind: EducationalCardKind,
  blend: number,
  timeSec: number
): void {
  if (kind === 'none' || blend <= 0.02) return;

  ctx.save();
  ctx.globalAlpha = clamp(blend, 0, 1);

  const cardW = Math.min(368, width * 0.36);
  const cardH = 152;
  const x = width - cardW - 28;
  const y = 78;

  // Parchment card backing
  ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.beginPath();
  ctx.roundRect(x, y, cardW, cardH, 10);
  ctx.fillStyle = '#F6EEDF';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#3F2D1D';
  ctx.stroke();

  // Header strip
  ctx.beginPath();
  ctx.roundRect(x, y, cardW, 28, [10, 10, 0, 0]);
  ctx.fillStyle = '#2B2016';
  ctx.fill();

  const HEADER_TITLES: Record<Exclude<EducationalCardKind, 'none'>, string> = {
    natural_materials: 'PLAUSIBLE LOCAL MATERIALS',
    irritant_plants: 'AVOIDING SKIN-IRRITATING PLANTS',
    water_sources: 'WATER AVAILABILITY & SEPARATION',
    saponin_plants: 'NATURAL PLANT SAPONINS',
    mesopotamia_soap: 'LATER MESOPOTAMIAN RECORDS (~2500 BCE)',
    adornment_beads: 'GROOMING & PERSONAL ADORNMENT',
    dental_evidence: 'ARCHAEOLOGICAL TOOTH EVIDENCE',
    menstrual_absorbents: 'CAUTIOUS ABSORBENT MATERIALS',
    settlement_sanitation: 'LATER DENSE SETTLEMENT DRAINAGE',
  };

  ctx.fillStyle = '#E5A93B';
  ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(HEADER_TITLES[kind], x + 12, y + 18);

  const bob = Math.sin(timeSec * 2.2) * 1.8;

  if (kind === 'natural_materials') {
    drawBroadLeafProp(ctx, x + 42, y + 90 + bob, 1.35, 'broad_leaf', -0.2);
    drawBroadLeafProp(ctx, x + 96, y + 94 - bob, 1.3, 'soft_grass', 0.12);
    ctx.beginPath();
    ctx.ellipse(x + 148, y + 86, 18, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#4B7A35';
    ctx.fill();
    ctx.strokeStyle = '#1E3115';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#2B2016';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Varied by habitat & season', x + 182, y + 58);
    ctx.font = '400 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#524030';
    ctx.fillText('• Broad pliable leaves', x + 182, y + 78);
    ctx.fillText('• Soft tufted grasses & moss', x + 182, y + 94);
    ctx.fillText('• Flowing water (or snow)', x + 182, y + 110);
    ctx.fillStyle = '#7A634C';
    ctx.font = '500 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Possible materials varied across environments', x + 12, y + 138);
  } else if (kind === 'irritant_plants') {
    drawBroadLeafProp(ctx, x + 46, y + 88 + bob, 1.3, 'broad_leaf', -0.15);
    // Thorny stem diagram
    ctx.save();
    ctx.translate(x + 108, y + 98);
    ctx.strokeStyle = '#6C492B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(4, -36);
    ctx.stroke();
    ctx.strokeStyle = '#B91C1C';
    ctx.lineWidth = 1.8;
    for (let ty = -30; ty <= -6; ty += 8) {
      ctx.beginPath();
      ctx.moveTo(2, ty);
      ctx.lineTo(-8, ty - 4);
      ctx.moveTo(3, ty - 3);
      ctx.lineTo(13, ty - 7);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = '#2B2016';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Careful Plant Selection', x + 148, y + 58);
    ctx.font = '400 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#524030';
    ctx.fillText('• Smooth flexible leaf: safe', x + 148, y + 78);
    ctx.fillText('• Bristles, spines, caustic sap:', x + 148, y + 94);
    ctx.fillText('  irritated skin & caused rashes', x + 148, y + 110);
    ctx.fillStyle = '#7A634C';
    ctx.font = '500 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Botanical knowledge learned through experience', x + 12, y + 138);
  } else if (kind === 'water_sources') {
    // 3 miniature water badges: river, spring, seasonal pool
    const icons: [number, string, string][] = [
      [x + 42, '#38BDF8', 'River'],
      [x + 92, '#7DD3FC', 'Spring'],
      [x + 142, '#93C5FD', 'Pool'],
    ];
    for (const [cx, col, lbl] of icons) {
      ctx.beginPath();
      ctx.arc(cx, y + 72, 16, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#1E3A5F';
      ctx.stroke();
      ctx.fillStyle = '#2B2016';
      ctx.font = '600 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(lbl, cx - 14, y + 104);
    }
    ctx.fillStyle = '#2B2016';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Protecting Clean Water', x + 176, y + 58);
    ctx.font = '400 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#524030';
    ctx.fillText('• Drinking supply kept pure', x + 176, y + 78);
    ctx.fillText('• Washing done in vessels/bank', x + 176, y + 94);
    ctx.fillText('• Seasonal scarcity shaped care', x + 176, y + 110);
    ctx.fillStyle = '#7A634C';
    ctx.font = '500 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Rivers, springs & seasonal pools dictated routine', x + 12, y + 138);
  } else if (kind === 'saponin_plants') {
    // Natural crushed root / berries & delicate water foam
    ctx.beginPath();
    ctx.ellipse(x + 58, y + 84, 24, 11, -0.25, 0, Math.PI * 2);
    ctx.fillStyle = '#7C542F';
    ctx.fill();
    ctx.strokeStyle = '#2B2016';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    for (let b = 0; b < 5; b++) {
      ctx.beginPath();
      ctx.arc(x + 86 + (b % 3) * 9, y + 66 + Math.floor(b / 3) * 10 + bob * 0.5, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(224, 246, 255, 0.9)';
      ctx.fill();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    ctx.fillStyle = '#2B2016';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Saponin-Bearing Plants', x + 130, y + 58);
    ctx.font = '400 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#524030';
    ctx.fillText('• Certain local roots, bark &', x + 130, y + 78);
    ctx.fillText('  berries lather lightly in water', x + 130, y + 94);
    ctx.fillText('• No manufactured soap bars', x + 130, y + 110);
    ctx.fillStyle = '#7A634C';
    ctx.font = '500 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Use varied regionally — not universal everywhere', x + 12, y + 138);
  } else if (kind === 'mesopotamia_soap') {
    // Clay tablet + earthen jar diagram (ca. 2500 BCE)
    ctx.beginPath();
    ctx.roundRect(x + 30, y + 52, 42, 52, 6);
    ctx.fillStyle = '#C99B6B';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#3F2D1D';
    ctx.stroke();
    // Stylized cuneiform marks
    ctx.strokeStyle = '#4A311B';
    ctx.lineWidth = 1.5;
    for (let row = 0; row < 3; row++) {
      ctx.beginPath();
      ctx.moveTo(x + 38, y + 66 + row * 12);
      ctx.lineTo(x + 62, y + 66 + row * 12);
      ctx.stroke();
    }
    // Clay mixing vessel
    ctx.beginPath();
    ctx.arc(x + 98, y + 86, 17, 0, Math.PI * 2);
    ctx.fillStyle = '#A66E43';
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2B2016';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Earliest Soap-Like Records', x + 130, y + 58);
    ctx.font = '400 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#524030';
    ctx.fillText('• Ca. 2500 BCE Mesopotamia:', x + 130, y + 78);
    ctx.fillText('  wood ash + fat clay mixtures', x + 130, y + 94);
    ctx.fillText('• Millennia after Ice Age life', x + 130, y + 110);
    ctx.fillStyle = '#7A634C';
    ctx.font = '500 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('For comparison with much later urban civilizations', x + 12, y + 138);
  } else if (kind === 'adornment_beads') {
    // Perforated shells & strand of ostrich eggshell beads
    ctx.beginPath();
    ctx.arc(x + 74, y + 76, 24, 0.25, Math.PI - 0.25);
    ctx.strokeStyle = '#5C381C';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    for (let b = -3; b <= 3; b++) {
      const ang = Math.PI * 0.5 + b * 0.34;
      const bx = x + 74 + Math.cos(ang) * 24;
      const by = y + 76 + Math.sin(ang) * 24;
      ctx.beginPath();
      ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = b % 2 === 0 ? '#FFFDF8' : '#E5A93B';
      ctx.fill();
      ctx.strokeStyle = '#2B2016';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    drawGroomingCombProp(ctx, x + 124, y + 82, 1.35, -0.2);

    ctx.fillStyle = '#2B2016';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Practical & Cultural Care', x + 154, y + 58);
    ctx.font = '400 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#524030';
    ctx.fillText('• Ostrich eggshell & shell beads', x + 154, y + 78);
    ctx.fillText('• Carved bone pins kept hair clear', x + 154, y + 94);
    ctx.fillText('• Shared social expression', x + 154, y + 110);
    ctx.fillStyle = '#7A634C';
    ctx.font = '500 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Beads & bone ornaments attested in African LSA sites', x + 12, y + 138);
  } else if (kind === 'menstrual_absorbents') {
    // Cautious visual of moss cushion, plant fibers, soft tanned hide
    ctx.beginPath();
    ctx.ellipse(x + 48, y + 82, 20, 10, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = '#4E7A38';
    ctx.fill();
    ctx.strokeStyle = '#1E3115';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(x + 76, y + 66, 36, 26, 6);
    ctx.fillStyle = '#B8834B';
    ctx.fill();
    ctx.strokeStyle = '#2B2016';
    ctx.stroke();

    ctx.fillStyle = '#2B2016';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Cautious Reconstruction', x + 128, y + 58);
    ctx.font = '400 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#524030';
    ctx.fillText('• Soft moss, plant fibers, hides', x + 128, y + 78);
    ctx.fillText('• Extra water & brief rest', x + 128, y + 94);
    ctx.fillText('• Companions shared camp work', x + 128, y + 110);
    ctx.fillStyle = '#7A634C';
    ctx.font = '500 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Organic materials degrade — no universal practice', x + 12, y + 138);
  } else if (kind === 'settlement_sanitation') {
    // Clustered settlement huts & underground stone/clay drainage channel cutaway
    for (let h = 0; h < 3; h++) {
      const hx = x + 28 + h * 34;
      ctx.fillStyle = '#C29666';
      ctx.strokeStyle = '#2B2016';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.rect(hx, y + 58, 26, 24);
      ctx.fill();
      ctx.stroke();
    }
    // Stone-lined drain beneath ground
    ctx.fillStyle = '#57534E';
    ctx.beginPath();
    ctx.rect(x + 24, y + 92, 102, 16);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(x + 26, y + 98, 98, 5);

    ctx.fillStyle = '#2B2016';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Crowded Later Settlements', x + 142, y + 58);
    ctx.font = '400 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#524030';
    ctx.fillText('• Permanent villages concentrated', x + 142, y + 78);
    ctx.fillText('  human waste near water', x + 142, y + 94);
    ctx.fillText('• Led to drains, pits & conduits', x + 142, y + 110);
    ctx.fillStyle = '#7A634C';
    ctx.font = '500 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Archaeological drainage contrasts mobile Stone Age bands', x + 12, y + 138);
  } else {
    // dental_evidence: Schematic tooth enamel cross-section with interproximal toothpick wear groove
    const tx = x + 68;
    const ty = y + 82;
    ctx.beginPath();
    ctx.moveTo(tx - 24, ty - 28);
    ctx.quadraticCurveTo(tx, ty - 34, tx + 24, ty - 28);
    ctx.quadraticCurveTo(tx + 28, ty + 4, tx + 16, ty + 26);
    ctx.quadraticCurveTo(tx + 6, ty + 8, tx, ty + 8);
    ctx.quadraticCurveTo(tx - 6, ty + 8, tx - 16, ty + 26);
    ctx.quadraticCurveTo(tx - 28, ty + 4, tx - 24, ty - 28);
    ctx.closePath();
    ctx.fillStyle = '#FFFDF8';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#2B2016';
    ctx.stroke();

    // Subtle highlighted interproximal groove near gumline
    ctx.beginPath();
    ctx.ellipse(tx + 22, ty + 4, 4.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#D97706';
    ctx.fill();

    drawToothTwigProp(ctx, tx + 42, ty + 3, 1.35, -1.28);

    ctx.fillStyle = '#2B2016';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Interproximal Wear Grooves', x + 126, y + 58);
    ctx.font = '400 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#524030';
    ctx.fillText('Microscopic channels on fossil teeth', x + 126, y + 77);
    ctx.fillText('indicate repeated twig/fiber picking', x + 126, y + 93);
    ctx.fillText('to clear trapped plant & meat fibers.', x + 126, y + 109);
    ctx.fillStyle = '#7A634C';
    ctx.font = '500 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Documented in multiple Pleistocene hominins', x + 12, y + 138);
  }

  ctx.restore();
}
