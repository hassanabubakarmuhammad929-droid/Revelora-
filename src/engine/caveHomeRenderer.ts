import { FoodKind } from '../types/animation';
import { type BotanicalLight, drawRestingBoulder } from './botanicalRenderer';
import { drawFoodItem } from './gatheringRenderer';

export type CaveChildPhase =
  | 'sitting_fire'
  | 'waiting'
  | 'unloading'
  | 'celebrating'
  | 'departing';

export interface CaveHomeRenderParams {
  x: number;
  groundY: number;
  scaleNorm: number;
  dirMul: number;
  rockColor: string;
  timeSec: number;
  unloadedItems: FoodKind[];
  celebrateBlend: number;
  phase: CaveChildPhase;
  spearPickedUp: boolean;
  motherScreenX?: number;
  propLight?: BotanicalLight;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function drawCaveBackdropShelter(
  ctx: CanvasRenderingContext2D,
  caveX: number,
  groundY: number,
  scale: number,
  dirMul: number,
  rockColor: string,
  timeSec: number
) {
  ctx.save();
  ctx.translate(caveX, groundY + 3 * scale);
  ctx.scale(dirMul * scale, scale);

  // Broad multi-tiered prehistoric rock cliff overhang
  ctx.beginPath();
  ctx.moveTo(-132, 2);
  ctx.lineTo(-116, -98);
  ctx.quadraticCurveTo(-78, -148, -10, -158);
  ctx.quadraticCurveTo(64, -162, 118, -118);
  ctx.lineTo(148, -42);
  ctx.lineTo(156, 2);
  ctx.closePath();
  const rockGrad = ctx.createLinearGradient(-120, -160, 130, 2);
  rockGrad.addColorStop(0, rockColor);
  rockGrad.addColorStop(0.65, '#4A3C31');
  rockGrad.addColorStop(1, '#2E241E');
  ctx.fillStyle = rockGrad;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Layered stone fissures & cliff rim brow
  ctx.strokeStyle = 'rgba(21, 17, 14, 0.48)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-98, -82);
  ctx.quadraticCurveTo(-30, -102, 58, -94);
  ctx.moveTo(-72, -118);
  ctx.quadraticCurveTo(-4, -132, 76, -120);
  ctx.stroke();

  // Deep arched cavern entrance
  ctx.beginPath();
  ctx.moveTo(-58, 2);
  ctx.quadraticCurveTo(-54, -84, 12, -88);
  ctx.quadraticCurveTo(78, -82, 84, 2);
  ctx.closePath();
  ctx.fillStyle = '#150F0D';
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#0F0A08';
  ctx.stroke();

  // Warm flickering firelight reflected inside the cave arch
  const flicker = 0.86 + Math.sin(timeSec * 8.4) * 0.08 + Math.cos(timeSec * 13.1) * 0.06;
  const innerGlow = ctx.createRadialGradient(-24, -18, 4, -8, -28, 86 * flicker);
  innerGlow.addColorStop(0, 'rgba(255, 172, 72, 0.42)');
  innerGlow.addColorStop(0.55, 'rgba(220, 96, 36, 0.16)');
  innerGlow.addColorStop(1, 'rgba(220, 96, 36, 0)');
  ctx.fillStyle = innerGlow;
  ctx.beginPath();
  ctx.moveTo(-56, 2);
  ctx.quadraticCurveTo(-52, -82, 12, -86);
  ctx.quadraticCurveTo(76, -80, 82, 2);
  ctx.closePath();
  ctx.fill();

  // Faint ancient ochre handprint & hunting motif on upper rock wall
  ctx.save();
  ctx.fillStyle = 'rgba(194, 78, 44, 0.48)';
  ctx.strokeStyle = 'rgba(194, 78, 44, 0.48)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(-78, -98, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-82, -103);
  ctx.lineTo(-84, -110);
  ctx.moveTo(-79, -104);
  ctx.lineTo(-79, -112);
  ctx.moveTo(-76, -104);
  ctx.lineTo(-75, -111);
  ctx.moveTo(-73, -102);
  ctx.lineTo(-70, -108);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawHearthFireAndSmoke(
  ctx: CanvasRenderingContext2D,
  fireX: number,
  groundY: number,
  scale: number,
  timeSec: number
) {
  const pulse =
    Math.sin(timeSec * 8.7 + fireX * 0.02) * 0.5 +
    Math.cos(timeSec * 14.3) * 0.5;
  const flicker = 0.9 + pulse * 0.14;
  const sway = Math.sin(timeSec * 7.8) * 3.2 + Math.cos(timeSec * 13.5) * 1.4;

  ctx.save();
  ctx.translate(fireX, groundY + 4 * scale);
  ctx.scale(scale, scale);

  // Warm ambient ground glow halo
  const glow = ctx.createRadialGradient(0, -20, 6, 0, -22, 148 * flicker);
  glow.addColorStop(0, 'rgba(255, 224, 132, 0.56)');
  glow.addColorStop(0.35, 'rgba(249, 118, 28, 0.28)');
  glow.addColorStop(1, 'rgba(249, 118, 28, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -22, 148 * flicker, 0, Math.PI * 2);
  ctx.fill();

  // Curling smoke wisp rising toward cave brow
  ctx.strokeStyle = 'rgba(225, 214, 200, 0.22)';
  ctx.lineWidth = 4.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -46);
  for (let i = 1; i <= 6; i++) {
    ctx.lineTo(Math.sin(timeSec * 1.8 + i * 0.85) * (4 + i * 2.4), -46 - i * 16);
  }
  ctx.stroke();

  // Ring of hearth stones
  for (let s = -3; s <= 3; s++) {
    ctx.beginPath();
    ctx.ellipse(s * 7.5, -1 + Math.abs(s) * 0.4, 5.2, 3.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = s % 2 === 0 ? '#5E5348' : '#4A4037';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();
  }

  // Charred crossed logs
  for (const angle of [0.24, -0.22]) {
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.roundRect(-22, -8, 44, 6.8, 3);
    ctx.fillStyle = '#3B2212';
    ctx.fill();
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();
    ctx.restore();
  }

  // Outer orange flame
  ctx.beginPath();
  ctx.moveTo(0, -56 * flicker);
  ctx.quadraticCurveTo(18 + sway, -32, 13, -6);
  ctx.quadraticCurveTo(0, -2, -13, -6);
  ctx.quadraticCurveTo(-18 + sway, -32, 0, -56 * flicker);
  ctx.fillStyle = '#EA580C';
  ctx.fill();

  // Inner golden-yellow flame
  ctx.beginPath();
  ctx.moveTo(sway * 0.35, -40 * flicker);
  ctx.quadraticCurveTo(10 + sway * 0.65, -22, 6.8, -6);
  ctx.quadraticCurveTo(0, -3, -6.8, -6);
  ctx.quadraticCurveTo(-10 + sway * 0.65, -22, sway * 0.35, -40 * flicker);
  ctx.fillStyle = '#FACC15';
  ctx.fill();

  // Floating glowing sparks
  for (let p = 0; p < 5; p++) {
    const cycle = ((timeSec * (0.75 + p * 0.14) + p * 0.23) % 1 + 1) % 1;
    const sx = Math.sin(cycle * 5.2 + p * 1.9) * (10 + p * 2.5);
    const sy = -18 - cycle * 64;
    ctx.globalAlpha = (1 - cycle) * 0.85;
    ctx.fillStyle = p % 2 === 0 ? '#FDE047' : '#FB923C';
    ctx.beginPath();
    ctx.arc(sx, sy, (1.6 - cycle * 0.8) * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawCaveRestingSpear(
  ctx: CanvasRenderingContext2D,
  spearX: number,
  groundY: number,
  scale: number,
  dirMul: number
) {
  ctx.save();
  ctx.translate(spearX, groundY + 2 * scale);
  ctx.scale(dirMul * scale, scale);
  ctx.rotate(0.18);

  ctx.beginPath();
  ctx.roundRect(-2.4, -108, 4.8, 112, 2);
  ctx.fillStyle = '#7C4B26';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -134);
  ctx.lineTo(7.5, -110);
  ctx.lineTo(-7.5, -110);
  ctx.closePath();
  ctx.fillStyle = '#A8A29A';
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawUnloadedGroundPile(
  ctx: CanvasRenderingContext2D,
  pileX: number,
  groundY: number,
  scale: number,
  dirMul: number,
  items: FoodKind[]
) {
  ctx.save();
  ctx.translate(pileX, groundY + 3 * scale);
  ctx.scale(scale, scale);

  // Flat woven palm-leaf / animal-hide food mat on cave hearth ground
  ctx.beginPath();
  ctx.ellipse(0, 1, 30, 6.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#C79B63';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, 1, 24, 4.2, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(92, 58, 28, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  if (items.length > 0) {
    // Mound rows layered cleanly from base outward & upward so every unloaded fruit/nut/tuber shines
    const moundSlots: [number, number, number][] = [
      [-15, -1.0, 4.2],
      [-7, -0.5, 4.4],
      [1, -0.4, 4.5],
      [9, -0.8, 4.3],
      [16, -1.2, 4.1],
      [-11, -4.6, 4.3],
      [-3, -4.8, 4.6],
      [5, -4.7, 4.5],
      [12, -4.5, 4.2],
      [-17, -3.5, 4.0],
      [18, -3.6, 4.0],
      [-7, -8.5, 4.4],
      [1, -9.0, 4.6],
      [8, -8.6, 4.3],
      [-13, -7.8, 4.0],
      [14, -7.9, 4.0],
      [-4, -12.4, 4.4],
      [4, -12.6, 4.4],
      [0, -15.8, 4.5],
      [-9, -11.5, 4.1],
      [10, -11.4, 4.1],
      [-2, -18.8, 4.3],
      [3, -18.4, 4.2],
      [-6, -15.4, 4.1],
      [6, -15.5, 4.1],
    ];
    for (let i = 0; i < items.length; i++) {
      const slot = moundSlots[i % moundSlots.length];
      const tierLift = Math.floor(i / moundSlots.length) * 3.4;
      drawFoodItem(
        ctx,
        items[i],
        slot[0] * dirMul,
        slot[1] - tierLift,
        slot[2],
        ((i % 5) - 2) * 0.14 * dirMul
      );
    }
  }

  ctx.restore();
}

interface ChildConfig {
  offsetX: number;
  heightRatio: number;
  tunicColor: string;
  tunicTrim: string;
  hairStyle: 'topknot' | 'tousled' | 'tuft';
  phaseSeed: number;
}

function drawStoneAgeChild(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  womanScale: number,
  facingSign: number,
  cfg: ChildConfig,
  phase: CaveChildPhase,
  celebrateBlend: number,
  timeSec: number
) {
  const s = womanScale * cfg.heightRatio;
  const tChild = timeSec + cfg.phaseSeed * 1.9;
  const p = tChild * 4.2;

  let jumpLift = 0;
  let sitDrop = 0;
  let torsoLean = 0;
  let armWaveL = 0;
  let armWaveR = 0;
  let legKick = 0;

  if (phase === 'sitting_fire') {
    sitDrop = 16;
    torsoLean = 0.09 + Math.sin(tChild * 1.4) * 0.025 + Math.sin(tChild * 0.6) * 0.015;
    armWaveL = -0.35 + Math.sin(tChild * 1.7) * 0.07;
    armWaveR = -0.22 + Math.cos(tChild * 1.9) * 0.08;
  } else if (phase === 'celebrating') {
    const hopGate = Math.max(0, Math.sin(tChild * 1.35 + 0.4));
    const hop = Math.pow(Math.abs(Math.sin(p * 0.85)), 1.35) * (0.3 + 0.7 * hopGate);
    jumpLift = hop * 18 * celebrateBlend;
    torsoLean = Math.sin(tChild * 2.1) * 0.06;
    armWaveL = -2.35 + Math.sin(p * 1.15) * 0.34;
    armWaveR = -2.40 - Math.cos(p * 1.2) * 0.34;
    legKick = Math.sin(p * 0.85) * 0.22 * (0.3 + 0.7 * hopGate);
  } else if (phase === 'unloading') {
    const leanWave = Math.sin(tChild * 1.9);
    jumpLift = Math.max(0, leanWave) * 2.5;
    torsoLean = 0.22 + leanWave * 0.04;
    armWaveL = -0.65 + Math.sin(tChild * 2.4) * 0.16;
    armWaveR = -0.95 + Math.cos(tChild * 2.2) * 0.18;
  } else if (phase === 'departing') {
    const byeGate = Math.max(0, Math.sin(tChild * 1.2));
    jumpLift = Math.pow(Math.abs(Math.sin(p * 0.65)), 1.4) * 3.8 * byeGate;
    torsoLean = 0.04 + Math.sin(tChild * 1.2) * 0.02;
    armWaveL = cfg.heightRatio < 0.56 ? -1.75 + Math.cos(tChild * 3.1) * 0.28 : -0.32;
    armWaveR = -1.42 + Math.sin(tChild * 3.2) * 0.36;
  } else {
    // waiting calmly with natural shifts and occasional eager glance/step
    const waitGate = Math.max(0, Math.sin(tChild * 0.95));
    jumpLift = Math.pow(Math.abs(Math.sin(p * 0.6)), 1.4) * 4.5 * waitGate;
    torsoLean = 0.08 + Math.sin(tChild * 1.1) * 0.02;
    armWaveL = -0.42 + Math.sin(tChild * 1.2) * 0.06;
    armWaveR = -1.48 + Math.sin(tChild * 2.6) * 0.28 * (0.3 + 0.7 * waitGate);
  }

  const baseY = groundY + 2 * womanScale;

  // Ground shadow (or natural low hearth sitting stone/log when seated by fire)
  ctx.save();
  const shadowScale = clamp(1 - jumpLift / 60, 0.55, 1.12);
  ctx.fillStyle = 'rgba(18, 12, 8, 0.24)';
  ctx.beginPath();
  ctx.ellipse(
    x,
    baseY + 2,
    (phase === 'sitting_fire' ? 20 : 16) * s * shadowScale,
    4.2 * s * shadowScale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  if (phase === 'sitting_fire') {
    // Low natural hearth stone or short log seat aligned directly under child's hips (top at -16 * s)
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(facingSign * s, s);
    if (cfg.hairStyle === 'tousled') {
      ctx.beginPath();
      ctx.roundRect(-16, -16, 30, 17, 6);
      const cLog = ctx.createLinearGradient(0, -16, 0, 1);
      cLog.addColorStop(0, '#7B4F2B');
      cLog.addColorStop(1, '#432713');
      ctx.fillStyle = cLog;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#15110E';
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-17, 1);
      ctx.quadraticCurveTo(-18, -16, -3, -16);
      ctx.lineTo(9, -15.5);
      ctx.quadraticCurveTo(18, -14, 17, 1);
      ctx.closePath();
      const cStone = ctx.createLinearGradient(-14, -16, 12, 1);
      cStone.addColorStop(0, '#8A7D70');
      cStone.addColorStop(1, '#4C433B');
      ctx.fillStyle = cStone;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#15110E';
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(x, baseY - jumpLift + sitDrop * s);
  ctx.scale(facingSign * s, s);

  const hipX = 0;
  const hipY = -44;
  const shoulderX = Math.sin(torsoLean) * 34;
  const shoulderY = hipY - Math.cos(torsoLean) * 34;
  const headX = shoulderX + Math.sin(torsoLean) * 20;
  const headY = shoulderY - 22;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Back & front stick legs
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 4.6;
  const drawLeg = (hipShift: number, swing: number) => {
    if (phase === 'sitting_fire') {
      // Bent seated legs tucked cleanly toward the hearth fire
      const kx = hipX + hipShift * 0.6 + 17;
      const ky = hipY + 3;
      const fx = kx + 8;
      const fy = hipY + 27;
      ctx.beginPath();
      ctx.moveTo(hipX + hipShift * 0.5, hipY + 2);
      ctx.lineTo(kx, ky);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      return;
    }
    const kx = hipX + hipShift + Math.sin(swing) * 14;
    const ky = hipY + 22;
    const fx = kx + Math.sin(swing * 0.8) * 9;
    const fy = ky + 21 - Math.abs(Math.sin(swing)) * 5;
    ctx.beginPath();
    ctx.moveTo(hipX + hipShift * 0.5, hipY);
    ctx.lineTo(kx, ky);
    ctx.lineTo(fx, fy);
    ctx.stroke();
  };
  drawLeg(-4, -legKick - 0.14);
  drawLeg(4, legKick + 0.14);

  // Back arm
  ctx.lineWidth = 4.2;
  const bElbX = shoulderX - 5 + Math.cos(armWaveL + 0.6) * 14;
  const bElbY = shoulderY + Math.sin(armWaveL + 0.6) * 14;
  const bHandX = bElbX + Math.cos(armWaveL) * 13;
  const bHandY = bElbY + Math.sin(armWaveL) * 13;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 2, shoulderY + 3);
  ctx.lineTo(bElbX, bElbY);
  ctx.lineTo(bHandX, bHandY);
  ctx.stroke();

  // Fur-wrap tunic body
  ctx.beginPath();
  ctx.moveTo(shoulderX - 10, shoulderY + 2);
  ctx.lineTo(shoulderX + 10, shoulderY + 2);
  ctx.quadraticCurveTo(hipX + 16, hipY + 4, hipX + 14, hipY + 12);
  ctx.lineTo(hipX - 14, hipY + 12);
  ctx.quadraticCurveTo(hipX - 16, hipY + 4, shoulderX - 10, shoulderY + 2);
  ctx.closePath();
  ctx.fillStyle = cfg.tunicColor;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Fur trim waist cord
  ctx.strokeStyle = cfg.tunicTrim;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(hipX - 11, hipY - 2);
  ctx.lineTo(hipX + 11, hipY - 2);
  ctx.stroke();

  // Front arm
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 4.2;
  const fElbX = shoulderX + 5 + Math.cos(armWaveR + 0.3) * 14;
  const fElbY = shoulderY + Math.sin(armWaveR + 0.3) * 14;
  const fHandX = fElbX + Math.cos(armWaveR) * 14;
  const fHandY = fElbY + Math.sin(armWaveR) * 14;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 3, shoulderY + 3);
  ctx.lineTo(fElbX, fElbY);
  ctx.lineTo(fHandX, fHandY);
  ctx.stroke();

  // Pure white stick-figure head with messy dark prehistoric hair
  ctx.save();
  ctx.translate(headX, headY);

  // Cute hairstyle silhouette behind head
  ctx.fillStyle = '#2B1910';
  ctx.strokeStyle = '#130D0A';
  ctx.lineWidth = 2.2;
  if (cfg.hairStyle === 'topknot') {
    ctx.beginPath();
    ctx.arc(-8, -24, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (cfg.hairStyle === 'tousled') {
    ctx.beginPath();
    ctx.arc(-10, -18, 8.5, 0, Math.PI * 2);
    ctx.arc(0, -24, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(-2, -24, 9, 6.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Round white face
  const rHead = 23;
  ctx.beginPath();
  ctx.arc(0, 0, rHead, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 3.0;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Bangs
  ctx.beginPath();
  ctx.moveTo(-21, -5);
  ctx.quadraticCurveTo(-20, -24, 2, -24);
  ctx.quadraticCurveTo(16, -24, 21, -11);
  ctx.quadraticCurveTo(10, -16, 0, -12);
  ctx.quadraticCurveTo(-11, -10, -21, -5);
  ctx.closePath();
  ctx.fillStyle = '#2B1910';
  ctx.fill();
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // Warm rosy cheek spot near firelight
  ctx.fillStyle = 'rgba(245, 130, 108, 0.34)';
  ctx.beginPath();
  ctx.ellipse(2, 6, 4.5, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive happy eyes & big beaming smile looking toward mother
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 2.4;
  if (phase === 'celebrating') {
    // Cheerful curved happy eyes
    ctx.beginPath();
    ctx.arc(3.5, -1, 3.2, Math.PI + 0.25, -0.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(13.5, -1, 3.0, Math.PI + 0.25, -0.25);
    ctx.stroke();

    // Wide open joyful smile
    ctx.beginPath();
    ctx.moveTo(2.5, 8);
    ctx.quadraticCurveTo(9, 17, 15.5, 8);
    ctx.closePath();
    ctx.fillStyle = '#4A2018';
    ctx.fill();
    ctx.stroke();
  } else {
    // Bright sparkling eyes
    ctx.fillStyle = '#15110E';
    ctx.beginPath();
    ctx.arc(4, -1.5, 2.8, 0, Math.PI * 2);
    ctx.arc(13.5, -1.5, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(5, -2.5, 1.0, 0, Math.PI * 2);
    ctx.arc(14.5, -2.5, 1.0, 0, Math.PI * 2);
    ctx.fill();

    // Big sweet smile
    ctx.beginPath();
    ctx.moveTo(3, 8);
    ctx.quadraticCurveTo(9, 14.5, 15, 8);
    ctx.stroke();
  }

  ctx.restore();

  // Joyful celebration sparkles bouncing above child during the 5s celebration
  if (phase === 'celebrating' && celebrateBlend > 0.15) {
    ctx.save();
    ctx.globalAlpha = celebrateBlend * 0.85;
    for (let j = 0; j < 2; j++) {
      const arcT = ((timeSec * 1.4 + cfg.phaseSeed + j * 0.5) % 1 + 1) % 1;
      const jx = (j === 0 ? -18 : 22) + Math.sin(arcT * 5) * 4;
      const jy = headY - 34 - arcT * 22;
      ctx.strokeStyle = j === 0 ? '#FACC15' : '#FB923C';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(jx - 4, jy);
      ctx.lineTo(jx + 4, jy);
      ctx.moveTo(jx, jy - 4);
      ctx.lineTo(jx, jy + 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

export function drawCaveHomeWithChildren(
  ctx: CanvasRenderingContext2D,
  params: CaveHomeRenderParams
): void {
  const {
    x,
    groundY,
    scaleNorm,
    dirMul,
    rockColor,
    timeSec,
    unloadedItems,
    celebrateBlend,
    phase,
    spearPickedUp,
    motherScreenX,
  } = params;

  const caveCenterX = x + dirMul * 124 * scaleNorm;
  const fireX = x + dirMul * 56 * scaleNorm;
  const fireGroundY = groundY - 5 * scaleNorm;
  const childGroundY = groundY - 3 * scaleNorm;
  const pileX = x + dirMul * 28 * scaleNorm;
  const spearX = x + dirMul * 24 * scaleNorm;

  // 1. Prehistoric rocky cave cliff overhang behind hearth & children
  drawCaveBackdropShelter(ctx, caveCenterX, groundY, scaleNorm * 1.44, dirMul, rockColor, timeSec);

  // 2. Hunting spear resting beside the cave entrance until mother picks it up with her other hand
  if (!spearPickedUp) {
    drawCaveRestingSpear(ctx, spearX, groundY - 2 * scaleNorm, scaleNorm, dirMul);
  }

  // 3. Burning crackling stone campfire beside the cave mouth + mother's hearth sitting boulder
  const boulderLight: BotanicalLight = params.propLight ?? {
    sunHighlight: '#FBBF6A',
    sunDirX: dirMul,
    atmosphereFade: 0.04,
    skyHorizon: '#4A3A2E',
  };
  drawRestingBoulder(
    ctx,
    x - dirMul * 3 * scaleNorm,
    groundY,
    scaleNorm * 0.94,
    rockColor,
    boulderLight
  );
  drawHearthFireAndSmoke(ctx, fireX, fireGroundY, scaleNorm * 0.92, timeSec);

  // 4. Unloaded harvest mound on ground mat right in front of the 3 children
  if (unloadedItems.length > 0) {
    drawUnloadedGroundPile(ctx, pileX, groundY, scaleNorm, dirMul, unloadedItems);
  }

  // 5. Three happy Stone Age stick-figure children gathered around the hearth (+16% larger proportions)
  const sittingCompact = phase === 'sitting_fire';
  const children: ChildConfig[] = [
    {
      offsetX: sittingCompact ? 90 : 98,
      heightRatio: 0.742,
      tunicColor: '#C68D47',
      tunicTrim: '#7D4D1E',
      hairStyle: 'topknot',
      phaseSeed: 0.4,
    },
    {
      offsetX: sittingCompact ? 120 : 132,
      heightRatio: 0.626,
      tunicColor: '#A95C3A',
      tunicTrim: '#5E2B18',
      hairStyle: 'tousled',
      phaseSeed: 1.7,
    },
    {
      offsetX: sittingCompact ? 150 : 164,
      heightRatio: 0.522,
      tunicColor: '#8B9255',
      tunicTrim: '#4E542B',
      hairStyle: 'tuft',
      phaseSeed: 2.9,
    },
  ];

  for (const child of children) {
    const childScreenX = x + dirMul * child.offsetX * scaleNorm;
    const childFacing =
      phase === 'departing'
        ? motherScreenX !== undefined
          ? motherScreenX >= childScreenX
            ? 1
            : -1
          : dirMul
        : -dirMul;
    drawStoneAgeChild(
      ctx,
      childScreenX,
      childGroundY,
      scaleNorm,
      childFacing,
      child,
      phase,
      celebrateBlend,
      timeSec
    );
  }
}
