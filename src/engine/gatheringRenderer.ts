import { FoodKind } from '../types/animation';
import { FOOD_CATALOG } from './actionLibrary';
import { BotanicalLight } from './botanicalRenderer';

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Modular food item renderer shared consistently between:
 * - trees, bushes, fallen nuts, and dug soil hollows
 * - the woman's hand during transport
 * - the interior contents of the woven basket
 */
export function drawFoodItem(
  ctx: CanvasRenderingContext2D,
  kind: FoodKind,
  x: number,
  y: number,
  radiusPx: number,
  rotation = 0
): void {
  const meta = FOOD_CATALOG[kind] ?? FOOD_CATALOG.marula_fruit;
  const r = Math.max(2, radiusPx);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);

  if (kind === 'bush_berry') {
    // Cluster of 3 glossy berries + tiny sage leaf
    const offsets = [
      [-r * 0.42, r * 0.12, r * 0.56],
      [r * 0.42, r * 0.16, r * 0.54],
      [0, -r * 0.32, r * 0.6],
    ];
    for (const [ox, oy, sr] of offsets) {
      ctx.beginPath();
      ctx.arc(ox, oy, sr, 0, Math.PI * 2);
      ctx.fillStyle = meta.primaryColor;
      ctx.fill();
      ctx.lineWidth = Math.max(1.1, r * 0.22);
      ctx.strokeStyle = '#15110E';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ox - sr * 0.28, oy - sr * 0.28, sr * 0.26, 0, Math.PI * 2);
      ctx.fillStyle = meta.highlightColor;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(-r * 0.2, -r * 0.85, r * 0.44, r * 0.22, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = '#4A7C38';
    ctx.fill();
    ctx.restore();
    return;
  }

  if (kind === 'wild_fig') {
    // Teardrop / pear-shaped crimson wild fig
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.05);
    ctx.bezierCurveTo(r * 0.45, -r * 0.7, r * 0.96, 0, r * 0.82, r * 0.58);
    ctx.quadraticCurveTo(0, r * 1.15, -r * 0.82, r * 0.58);
    ctx.bezierCurveTo(-r * 0.96, 0, -r * 0.45, -r * 0.7, 0, -r * 1.05);
    ctx.closePath();
    ctx.fillStyle = meta.primaryColor;
    ctx.fill();
    ctx.lineWidth = Math.max(1.2, r * 0.24);
    ctx.strokeStyle = '#15110E';
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-r * 0.24, r * 0.18, r * 0.26, r * 0.42, -0.25, 0, Math.PI * 2);
    ctx.fillStyle = meta.highlightColor;
    ctx.fill();
    ctx.restore();
    return;
  }

  if (kind === 'baobab_pod') {
    // Glossy amber-brown Levantine Medjool date with golden calyx cap
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.68, r * 1.18, 0, 0, Math.PI * 2);
    ctx.fillStyle = meta.primaryColor;
    ctx.fill();
    ctx.lineWidth = Math.max(1.2, r * 0.22);
    ctx.strokeStyle = '#15110E';
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-r * 0.2, -r * 0.16, r * 0.2, r * 0.52, -0.15, 0, Math.PI * 2);
    ctx.fillStyle = meta.highlightColor;
    ctx.fill();
    ctx.fillStyle = '#B89B54';
    ctx.beginPath();
    ctx.ellipse(0, -r * 1.05, r * 0.36, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (kind === 'wild_tuber') {
    // Organic curved wild savanna yam/tuber root with earthy rings, fine rootlets, and green shoot nub
    ctx.beginPath();
    ctx.moveTo(-r * 0.25, -r * 1.12);
    ctx.bezierCurveTo(r * 0.65, -r * 0.85, r * 0.92, -r * 0.05, r * 0.56, r * 0.72);
    ctx.quadraticCurveTo(r * 0.14, r * 1.24, -r * 0.34, r * 1.08);
    ctx.bezierCurveTo(-r * 0.85, r * 0.75, -r * 0.78, -r * 0.32, -r * 0.25, -r * 1.12);
    ctx.closePath();
    ctx.fillStyle = meta.primaryColor;
    ctx.fill();
    ctx.lineWidth = Math.max(1.2, r * 0.24);
    ctx.strokeStyle = '#15110E';
    ctx.stroke();

    // Warm starchy highlight along curved ridge
    ctx.beginPath();
    ctx.ellipse(r * 0.08, -r * 0.12, r * 0.26, r * 0.54, 0.22, 0, Math.PI * 2);
    ctx.fillStyle = meta.highlightColor;
    ctx.fill();

    // Transverse root bark rings & trailing rootlet hairs
    ctx.strokeStyle = meta.secondaryColor;
    ctx.lineWidth = Math.max(0.85, r * 0.14);
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.22);
    ctx.quadraticCurveTo(0, -r * 0.08, r * 0.44, -r * 0.2);
    ctx.moveTo(-r * 0.44, r * 0.32);
    ctx.quadraticCurveTo(0, r * 0.44, r * 0.38, r * 0.3);
    ctx.moveTo(-r * 0.12, r * 1.06);
    ctx.lineTo(-r * 0.22, r * 1.38);
    ctx.moveTo(r * 0.16, r * 1.02);
    ctx.lineTo(r * 0.28, r * 1.32);
    ctx.stroke();

    // Small snapped green tuber crown shoot
    ctx.beginPath();
    ctx.moveTo(-r * 0.22, -r * 1.06);
    ctx.quadraticCurveTo(-r * 0.35, -r * 1.34, -r * 0.04, -r * 1.4);
    ctx.strokeStyle = '#4F7C34';
    ctx.lineWidth = Math.max(1.1, r * 0.22);
    ctx.stroke();

    ctx.restore();
    return;
  }

  if (kind === 'fallen_nut' || kind === 'buried_nut') {
    // Textured oval mongongo / subterranean nut
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.95, r * 0.74, 0, 0, Math.PI * 2);
    ctx.fillStyle = meta.primaryColor;
    ctx.fill();
    ctx.lineWidth = Math.max(1.2, r * 0.24);
    ctx.strokeStyle = '#15110E';
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-r * 0.26, -r * 0.22, r * 0.34, r * 0.2, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = meta.highlightColor;
    ctx.fill();

    ctx.strokeStyle = meta.secondaryColor;
    ctx.lineWidth = Math.max(0.8, r * 0.14);
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, r * 0.08);
    ctx.quadraticCurveTo(0, r * 0.25, r * 0.48, -r * 0.06);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Round/oval stone fruit (marula_fruit, wild_plum)
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.94, r * 0.88, 0, 0, Math.PI * 2);
  ctx.fillStyle = meta.primaryColor;
  ctx.fill();
  ctx.lineWidth = Math.max(1.2, r * 0.24);
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(-r * 0.28, -r * 0.26, r * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = meta.highlightColor;
  ctx.fill();

  ctx.strokeStyle = meta.secondaryColor;
  ctx.lineWidth = Math.max(0.9, r * 0.15);
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.78);
  ctx.lineTo(r * 0.12, -r * 1.12);
  ctx.stroke();

  ctx.restore();
}

/**
 * Woven gathering basket with persistent cumulative contents rendered inside & over the rim.
 */
export function drawWovenBasketDetailed(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scalePx: number,
  swayAngleRad: number,
  items: FoodKind[],
  grounded = false
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scalePx, scalePx);
  ctx.rotate(swayAngleRad);

  if (grounded) {
    ctx.beginPath();
    ctx.ellipse(0, 19, 14, 3.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(18, 12, 7, 0.28)';
    ctx.fill();
  }

  // Dark interior cavity behind food items
  ctx.beginPath();
  ctx.ellipse(0, 0.5, 13.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#3E2411';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Persistent gathered items filling gradually from deep interior (1..5) up to brimming dome (28..36+)
  if (items.length > 0) {
    const slotPositions: [number, number, number, number][] = [
      // Layer 1 (items 1-5): deep inside lower rim
      [-6.2, 2.3, 3.1, -0.2],
      [0.4, 2.5, 3.2, 0.12],
      [6.2, 2.2, 3.0, 0.24],
      [-3.1, 1.5, 3.2, -0.12],
      [3.3, 1.4, 3.2, 0.16],
      // Layer 2 (items 6-11): rising across basket mouth
      [-7.6, 0.5, 3.1, -0.28],
      [-2.0, 0.2, 3.3, -0.06],
      [2.6, 0.3, 3.3, 0.1],
      [7.4, 0.4, 3.1, 0.26],
      [-5.1, -0.7, 3.3, -0.18],
      [5.0, -0.8, 3.3, 0.18],
      // Layer 3 (items 12-18): mounding visibly above rim
      [0.0, -1.5, 3.4, 0.04],
      [-7.8, -1.9, 3.1, -0.24],
      [7.7, -2.0, 3.1, 0.22],
      [-4.4, -2.7, 3.4, -0.15],
      [4.3, -2.8, 3.4, 0.15],
      [-1.5, -3.5, 3.5, -0.06],
      [1.9, -3.4, 3.4, 0.08],
      // Layer 4 (items 19-26): heaped mid-afternoon harvest
      [-6.6, -4.1, 3.2, -0.22],
      [6.5, -4.2, 3.2, 0.22],
      [-3.4, -4.9, 3.4, -0.14],
      [3.5, -4.9, 3.4, 0.14],
      [0.1, -5.6, 3.5, 0.02],
      [-5.4, -5.8, 3.1, -0.2],
      [5.3, -5.8, 3.1, 0.2],
      [-2.2, -6.7, 3.4, -0.1],
      // Layer 5 (items 27-36): brimming overflowing crown beneath woven handle
      [2.3, -6.6, 3.4, 0.12],
      [-4.1, -7.4, 3.2, -0.18],
      [4.0, -7.3, 3.2, 0.18],
      [-0.4, -7.9, 3.5, 0.03],
      [-2.8, -8.7, 3.3, -0.12],
      [2.7, -8.6, 3.3, 0.12],
      [-5.0, -7.9, 3.0, -0.24],
      [5.0, -7.8, 3.0, 0.24],
      [-1.1, -9.6, 3.3, -0.06],
      [1.2, -9.7, 3.3, 0.08],
    ];
    for (let i = 0; i < items.length; i++) {
      const slot = slotPositions[i % slotPositions.length];
      const overflowLayer = Math.floor(i / slotPositions.length) * 1.8;
      drawFoodItem(
        ctx,
        items[i],
        slot[0],
        slot[1] - overflowLayer,
        slot[2],
        slot[3]
      );
    }
  }

  // Woven handle curving cleanly behind & over rim
  ctx.beginPath();
  ctx.arc(0, -1.5, 11.5, Math.PI, 0);
  ctx.lineWidth = 3.6;
  ctx.strokeStyle = '#6E4520';
  ctx.stroke();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Woven reed body
  ctx.beginPath();
  ctx.moveTo(-14.5, 0);
  ctx.lineTo(14.5, 0);
  ctx.lineTo(10.5, 18.5);
  ctx.quadraticCurveTo(0, 22, -10.5, 18.5);
  ctx.closePath();
  const bodyGrad = ctx.createLinearGradient(-14, 0, 14, 18);
  bodyGrad.addColorStop(0, '#D4A15E');
  bodyGrad.addColorStop(0.55, '#BE8644');
  bodyGrad.addColorStop(1, '#94612A');
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.lineWidth = 2.0;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Front woven rim lip
  ctx.beginPath();
  ctx.ellipse(0, 0.6, 14.3, 2.3, 0, 0, Math.PI);
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Horizontal & vertical weave texture
  ctx.strokeStyle = '#6E431B';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-13.5, 6);
  ctx.lineTo(13.5, 6);
  ctx.moveTo(-12, 12);
  ctx.lineTo(12, 12);
  ctx.moveTo(-6, 1);
  ctx.lineTo(-4.8, 18.5);
  ctx.moveTo(0, 1.5);
  ctx.lineTo(0, 19.5);
  ctx.moveTo(6, 1);
  ctx.lineTo(4.8, 18.5);
  ctx.stroke();

  ctx.restore();
}

export function drawWoodenDiggingStick(
  ctx: CanvasRenderingContext2D,
  xTop: number,
  yTop: number,
  xTip: number,
  yTip: number,
  scalePx: number
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Dark outline
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 6.2 * scalePx;
  ctx.beginPath();
  ctx.moveTo(xTop, yTop);
  ctx.lineTo(xTip, yTip);
  ctx.stroke();

  // Fire-hardened hardwood shaft
  ctx.strokeStyle = '#7C4B24';
  ctx.lineWidth = 3.4 * scalePx;
  ctx.beginPath();
  ctx.moveTo(xTop, yTop);
  ctx.lineTo(xTip, yTip);
  ctx.stroke();

  // Tapered charred digging point at tip
  const dx = xTip - xTop;
  const dy = yTip - yTop;
  const pX = xTop + dx * 0.82;
  const pY = yTop + dy * 0.82;
  ctx.strokeStyle = '#3B2412';
  ctx.lineWidth = 2.8 * scalePx;
  ctx.beginPath();
  ctx.moveTo(pX, pY);
  ctx.lineTo(xTip, yTip);
  ctx.stroke();

  ctx.restore();
}

function drawOrganicCanopyPuff(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  leafDark: string,
  leafMid: string,
  leafLit: string,
  sunDirX: number,
  seed: number,
  sway: number
): void {
  ctx.save();
  ctx.translate(cx + sway, cy);
  const puffs = 6;
  for (let i = 0; i < puffs; i++) {
    const ang = (i / puffs) * Math.PI * 2 + hash(seed + i * 2.3) * 0.75;
    const dist = 0.28 + hash(seed + i * 5.9) * 0.48;
    const px = Math.cos(ang) * rx * dist;
    const py = Math.sin(ang) * ry * dist;
    const prx = rx * (0.44 + hash(seed + i * 8.1) * 0.22);
    const pry = ry * (0.48 + hash(seed + i * 3.7) * 0.24);

    ctx.fillStyle = leafDark;
    ctx.beginPath();
    ctx.ellipse(px - sunDirX * 2.2, py + pry * 0.22, prx, pry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = leafMid;
    ctx.beginPath();
    ctx.ellipse(px, py, prx * 0.9, pry * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();

    if (py < ry * 0.28) {
      ctx.fillStyle = leafLit;
      ctx.beginPath();
      ctx.ellipse(px + sunDirX * prx * 0.22, py - pry * 0.24, prx * 0.62, pry * 0.54, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Airy leaf sprigs around perimeter
  ctx.fillStyle = leafMid;
  for (let d = 0; d < 7; d++) {
    const ang = (d / 7) * Math.PI * 2 + hash(seed + d * 4.7);
    ctx.beginPath();
    ctx.ellipse(
      Math.cos(ang) * rx * 0.9,
      Math.sin(ang) * ry * 0.86,
      rx * 0.14,
      ry * 0.12,
      ang,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.restore();
}

export function drawFruitTreeNode(
  ctx: CanvasRenderingContext2D,
  charStopScreenX: number,
  groundY: number,
  scaleNorm: number,
  dirMul: number,
  foodKind: FoodKind,
  itemCount: number,
  pickedCount: number,
  timeSec: number,
  light: BotanicalLight,
  seed: number
): void {
  const isFig = foodKind === 'wild_fig';
  const isPlum = foodKind === 'wild_plum';
  const isDatePalm = foodKind === 'baobab_pod';
  const treeCenterX = charStopScreenX + dirMul * (isDatePalm ? 88 : isPlum ? 80 : 84) * scaleNorm;
  const sway = (Math.sin(timeSec * 0.85 + seed * 0.3) * (isDatePalm ? 2.1 : 2.3) + Math.sin(timeSec * 1.9 + seed) * 0.65) * scaleNorm;

  ctx.save();

  // Wide dappled canopy ground shadow
  ctx.beginPath();
  ctx.ellipse(
    treeCenterX - dirMul * 10 * scaleNorm,
    groundY + 4,
    (isDatePalm ? 86 : isPlum ? 84 : 98) * scaleNorm,
    11 * scaleNorm,
    0,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = 'rgba(18, 12, 8, 0.24)';
  ctx.fill();

  const trunkBaseY = groundY + 4;
  const trunkCrownY =
    groundY - (isDatePalm ? 248 : isFig ? 236 : isPlum ? 204 : 228) * scaleNorm;
  const trunkCol = isDatePalm
    ? '#78593C'
    : isFig
      ? '#5C4432'
      : isPlum
        ? '#584130'
        : '#684B34';
  const barkDark = isDatePalm ? '#4A3421' : '#372417';
  const barkMid = isDatePalm ? '#63472E' : '#4A3323';

  if (isDatePalm) {
    // Graceful curved Levantine Date Palm trunk with ringed diamond leaf-scar bark
    const palmTopX = treeCenterX + dirMul * 6 * scaleNorm + sway * 0.4;
    ctx.fillStyle = trunkCol;
    ctx.strokeStyle = 'rgba(21, 17, 14, 0.56)';
    ctx.lineWidth = 1.6 * scaleNorm;
    ctx.beginPath();
    ctx.moveTo(treeCenterX - 18 * scaleNorm, trunkBaseY);
    ctx.quadraticCurveTo(
      treeCenterX + dirMul * 12 * scaleNorm,
      trunkBaseY - 115 * scaleNorm,
      palmTopX - 9 * scaleNorm,
      trunkCrownY + 18 * scaleNorm
    );
    ctx.lineTo(palmTopX + 9 * scaleNorm, trunkCrownY + 18 * scaleNorm);
    ctx.quadraticCurveTo(
      treeCenterX + (dirMul * 12 + 17) * scaleNorm,
      trunkBaseY - 115 * scaleNorm,
      treeCenterX + 19 * scaleNorm,
      trunkBaseY
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Characteristic horizontal date-palm leaf-base scar rings
    ctx.strokeStyle = barkDark;
    ctx.lineWidth = 1.35 * scaleNorm;
    for (let ring = 14; ring < 216; ring += 16) {
      const t = ring / 225;
      const rx = treeCenterX + Math.sin(t * Math.PI) * dirMul * 8 * scaleNorm + t * (palmTopX - treeCenterX);
      const ry = trunkBaseY - ring * scaleNorm;
      const rw = (16 - t * 7.5) * scaleNorm;
      ctx.beginPath();
      ctx.moveTo(rx - rw, ry);
      ctx.quadraticCurveTo(rx, ry + 3.2 * scaleNorm, rx + rw, ry);
      ctx.stroke();
    }
  } else {
    // Root buttress flares gripping earth
    ctx.fillStyle = barkMid;
    ctx.beginPath();
    ctx.moveTo(treeCenterX - (isFig ? 34 : 28) * scaleNorm, trunkBaseY + 1);
    ctx.quadraticCurveTo(
      treeCenterX - 16 * scaleNorm,
      trunkBaseY - 12 * scaleNorm,
      treeCenterX - (isPlum ? 10 : 12) * scaleNorm,
      trunkBaseY - 34 * scaleNorm
    );
    ctx.lineTo(treeCenterX + (isPlum ? 11 : 14) * scaleNorm, trunkBaseY - 34 * scaleNorm);
    ctx.quadraticCurveTo(
      treeCenterX + 18 * scaleNorm,
      trunkBaseY - 12 * scaleNorm,
      treeCenterX + (isFig ? 36 : 30) * scaleNorm,
      trunkBaseY + 1
    );
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = trunkCol;
    ctx.strokeStyle = 'rgba(21, 17, 14, 0.55)';
    ctx.lineWidth = 1.6 * scaleNorm;

    // Tapered Mediterranean woodland trunk (carob gently crooked, fig sturdy, olive tall)
    const leanPx = isPlum ? -dirMul * 12 * scaleNorm : 0;
    const hwBottom = isPlum ? 14 : isFig ? 20 : 18;
    const hwTop = isPlum ? 6 : 7.5;
    ctx.beginPath();
    ctx.moveTo(treeCenterX - hwBottom * scaleNorm, trunkBaseY);
    ctx.quadraticCurveTo(
      treeCenterX - 10 * scaleNorm + leanPx * 0.7,
      trunkBaseY - 96 * scaleNorm,
      treeCenterX - hwTop * scaleNorm + leanPx * 0.3,
      trunkCrownY + 34 * scaleNorm
    );
    ctx.lineTo(treeCenterX + hwTop * scaleNorm + leanPx * 0.3, trunkCrownY + 34 * scaleNorm);
    ctx.quadraticCurveTo(
      treeCenterX + 11 * scaleNorm + leanPx * 0.7,
      trunkBaseY - 96 * scaleNorm,
      treeCenterX + (hwBottom + 2) * scaleNorm,
      trunkBaseY
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Organic bark texture ridges
    ctx.strokeStyle = barkDark;
    ctx.lineWidth = 1.5 * scaleNorm;
    ctx.beginPath();
    ctx.moveTo(treeCenterX - 4 * scaleNorm, trunkBaseY - 10 * scaleNorm);
    ctx.quadraticCurveTo(
      treeCenterX - 7 * scaleNorm + leanPx * 0.6,
      trunkBaseY - 88 * scaleNorm,
      treeCenterX - 2 * scaleNorm + leanPx * 0.3,
      trunkCrownY + 46 * scaleNorm
    );
    ctx.moveTo(treeCenterX + 6 * scaleNorm, trunkBaseY - 14 * scaleNorm);
    ctx.quadraticCurveTo(
      treeCenterX + 3 * scaleNorm + leanPx * 0.6,
      trunkBaseY - 76 * scaleNorm,
      treeCenterX + 4 * scaleNorm + leanPx * 0.3,
      trunkCrownY + 54 * scaleNorm
    );
    ctx.stroke();
  }

  // Natural low fruit-bearing bough / drooping date-palm stalk curving over reachable fruit positions
  const lowSway = sway * 0.12;
  const reachTipX = charStopScreenX + dirMul * 22 * scaleNorm + lowSway;
  const reachTipY = groundY - 157 * scaleNorm;
  ctx.strokeStyle = isDatePalm ? '#C48A34' : trunkCol;
  ctx.lineWidth = (isDatePalm ? 3.8 : isPlum ? 5.2 : 6.2) * scaleNorm;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(treeCenterX - dirMul * 4 * scaleNorm, groundY - (isDatePalm ? 186 : isPlum ? 168 : 176) * scaleNorm);
  ctx.quadraticCurveTo(
    charStopScreenX + dirMul * 54 * scaleNorm,
    groundY - 170 * scaleNorm,
    reachTipX,
    reachTipY
  );
  ctx.stroke();

  // Secondary twig fork cradling outer fruits cleanly on the bough
  ctx.lineWidth = 2.8 * scaleNorm;
  ctx.beginPath();
  ctx.moveTo(charStopScreenX + dirMul * 48 * scaleNorm + lowSway * 0.5, groundY - 166 * scaleNorm);
  ctx.quadraticCurveTo(
    charStopScreenX + dirMul * 40 * scaleNorm + lowSway,
    groundY - 159 * scaleNorm,
    charStopScreenX + dirMul * 41 * scaleNorm + lowSway,
    groundY - 150 * scaleNorm
  );
  ctx.stroke();

  if (isDatePalm) {
    // Radiating pinnate palm fronds crowning the Levantine date palm
    const palmTopX = treeCenterX + dirMul * 6 * scaleNorm + sway * 0.45;
    const palmTopY = trunkCrownY + 18 * scaleNorm;
    const frondAngles = [-1.52, -1.12, -0.68, -0.18, 0.28, 0.78, 1.24, 1.56];
    for (let i = 0; i < frondAngles.length; i++) {
      const a = frondAngles[i];
      const len = (68 + (i % 2) * 14) * scaleNorm;
      const fx = palmTopX + Math.sin(a) * len + sway * 0.85;
      const fy = palmTopY - Math.cos(a) * len * 0.45 + Math.abs(Math.sin(a)) * 26 * scaleNorm;
      const cx = palmTopX + Math.sin(a) * len * 0.52;
      const cy = palmTopY - 28 * scaleNorm;
      ctx.strokeStyle = i % 2 === 0 ? '#355E2B' : '#53823B';
      ctx.lineWidth = 3.2 * scaleNorm;
      ctx.beginPath();
      ctx.moveTo(palmTopX, palmTopY);
      ctx.quadraticCurveTo(cx, cy, fx, fy);
      ctx.stroke();

      ctx.strokeStyle = i % 2 === 0 ? '#467436' : '#6A9A4B';
      ctx.lineWidth = 1.6 * scaleNorm;
      for (let p = 1; p <= 7; p++) {
        const t = p / 8;
        const px = (1 - t) * (1 - t) * palmTopX + 2 * (1 - t) * t * cx + t * t * fx;
        const py = (1 - t) * (1 - t) * palmTopY + 2 * (1 - t) * t * cy + t * t * fy;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.sin(a) * 6 * scaleNorm, py + 11 * scaleNorm);
        ctx.stroke();
      }
    }

    // Hanging golden date stalks beneath palm crown
    const palmUpperDates: [number, number][] = [
      [-18, -214],
      [-10, -206],
      [14, -210],
      [22, -202],
      [-2, -200],
      [6, -216],
    ];
    for (let u = 0; u < palmUpperDates.length; u++) {
      const fx = palmTopX + palmUpperDates[u][0] * scaleNorm + sway * 0.35;
      const fy = groundY + palmUpperDates[u][1] * scaleNorm;
      ctx.strokeStyle = '#C48A34';
      ctx.lineWidth = 1.5 * scaleNorm;
      ctx.beginPath();
      ctx.moveTo(palmTopX, palmTopY + 4 * scaleNorm);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      drawFoodItem(ctx, foodKind, fx, fy, 4.9 * scaleNorm, 0.08 * u);
    }
  } else {
    // Upper crown limbs reaching high above protagonist
    const highLimbs: [number, number, number, number][] = isPlum
      ? [
          [-dirMul * 32, -206, -dirMul * 58, -232],
          [dirMul * 12, -214, dirMul * 48, -236],
          [0, -212, -dirMul * 10, -246],
        ]
      : [
          [-dirMul * 36, -242, -dirMul * 68, -262],
          [dirMul * 10, -250, dirMul * 58, -274],
          [0, -248, -dirMul * 14, -288],
        ];
    ctx.lineWidth = 5.0 * scaleNorm;
    for (const [cx1, cy1, tx, ty] of highLimbs) {
      ctx.beginPath();
      ctx.moveTo(treeCenterX, trunkCrownY + 42 * scaleNorm);
      ctx.quadraticCurveTo(
        treeCenterX + cx1 * scaleNorm,
        groundY + cy1 * scaleNorm,
        treeCenterX + tx * scaleNorm + sway * 0.55,
        groundY + ty * scaleNorm
      );
      ctx.stroke();
    }

    // Distinct botanical foliage & crown geometry by species
    const leafDark = isFig ? '#264720' : isPlum ? '#455F27' : '#365824';
    const leafMid = isFig ? '#3B6930' : isPlum ? '#638236' : '#4E7631';
    const leafLight = isFig ? '#5C8D43' : isPlum ? '#88A64A' : '#739D42';

    const canopyClusters: [number, number, number, number][] = isFig
      ? [
          [-58, -244, 54, 36],
          [54, -242, 54, 35],
          [0, -264, 74, 44],
          [-28, -286, 56, 36],
          [28, -280, 52, 34],
          [-dirMul * 48, -172, 44, 25],
        ]
      : isPlum
        ? [
            [-50, -220, 46, 28],
            [44, -224, 46, 26],
            [-4, -242, 60, 32],
            [-24, -256, 42, 24],
            [26, -252, 40, 23],
            [-dirMul * 44, -168, 38, 21],
          ]
        : [
            [-64, -244, 62, 26],
            [62, -242, 60, 25],
            [0, -262, 82, 32],
            [-24, -286, 62, 26],
            [34, -280, 56, 24],
            [-dirMul * 48, -168, 44, 22],
          ];

    for (let idx = 0; idx < canopyClusters.length; idx++) {
      const [ox, oy, rx, ry] = canopyClusters[idx];
      drawOrganicCanopyPuff(
        ctx,
        treeCenterX + ox * scaleNorm,
        groundY + oy * scaleNorm,
        rx * scaleNorm,
        ry * scaleNorm,
        leafDark,
        leafMid,
        leafLight,
        light.sunDirX,
        seed + idx * 11.3,
        sway * (idx === canopyClusters.length - 1 ? 0.5 : 0.9)
      );
    }

    // Ambient unpicked decorative upper canopy fruits high overhead
    const upperSlots: [number, number][] = isPlum
      ? [
          [-22, -218],
          [24, -222],
          [-6, -242],
          [38, -230],
          [-36, -226],
          [10, -214],
          [-14, -252],
        ]
      : isFig
        ? [
            [-34, -236],
            [-16, -254],
            [8, -268],
            [32, -244],
            [-46, -250],
            [44, -260],
            [-2, -236],
            [22, -280],
            [-26, -276],
          ]
        : [
            [-26, -242],
            [32, -238],
            [-8, -268],
            [48, -254],
            [-46, -256],
            [16, -282],
            [2, -246],
          ];
    for (let u = 0; u < upperSlots.length; u++) {
      const fx = treeCenterX + upperSlots[u][0] * scaleNorm + sway * 0.85;
      const fy = groundY + upperSlots[u][1] * scaleNorm;
      drawFoodItem(
        ctx,
        foodKind,
        fx,
        fy,
        (isFig ? 5.1 : 4.5) * scaleNorm,
        0.1 * u
      );
    }
  }

  // Reachable lower branch fruits anchored directly onto twigs of the low leafy bough
  const reachBranchSlots: [number, number][] = [
    [28, -148],
    [35, -153],
    [24, -154],
    [40, -147],
    [32, -158],
  ];
  const totalSlots = Math.max(1, Math.min(reachBranchSlots.length, itemCount));
  for (let k = 0; k < totalSlots; k++) {
    if (k < pickedCount) continue; // Fruit has detached from branch!
    const [ox, oy] = reachBranchSlots[k];
    const fx = charStopScreenX + dirMul * ox * scaleNorm + lowSway;
    const fy = groundY + oy * scaleNorm;
    const stemAttachY = oy < -152 ? groundY - 162 * scaleNorm : groundY - 158 * scaleNorm;
    // Tiny woody twig stem attaching fruit physically to the low bough
    ctx.strokeStyle = '#3B281B';
    ctx.lineWidth = 1.4 * scaleNorm;
    ctx.beginPath();
    ctx.moveTo(fx, stemAttachY);
    ctx.lineTo(fx, fy - 2 * scaleNorm);
    ctx.stroke();

    drawFoodItem(
      ctx,
      foodKind,
      fx,
      fy,
      (isDatePalm ? 5.4 : isFig ? 5.8 : 5.2) * scaleNorm,
      Math.sin(timeSec * 1.4 + k) * 0.06
    );
  }

  ctx.restore();
}

export function drawBerryBushNode(
  ctx: CanvasRenderingContext2D,
  charStopScreenX: number,
  groundY: number,
  scaleNorm: number,
  dirMul: number,
  foodKind: FoodKind,
  itemCount: number,
  pickedCount: number,
  timeSec: number,
  seed: number
): void {
  const bushVar = hash(seed * 3.17);
  const bushW = 0.92 + bushVar * 0.24;
  const bushH = 0.94 + hash(seed * 7.11) * 0.2;
  const bushX = charStopScreenX + dirMul * 50 * scaleNorm;
  const sway = (Math.sin(timeSec * 1.35 + seed * 0.2) * 1.5 + Math.sin(timeSec * 2.6 + seed) * 0.4) * scaleNorm;

  ctx.save();

  ctx.beginPath();
  ctx.ellipse(bushX, groundY + 4, 38 * bushW * scaleNorm, 6.8 * scaleNorm, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(18, 12, 8, 0.24)';
  ctx.fill();

  // Woody stems
  ctx.strokeStyle = '#4A311D';
  ctx.lineWidth = 2.4 * scaleNorm;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(bushX + i * 4 * scaleNorm, groundY + 2);
    ctx.quadraticCurveTo(
      bushX + i * 9 * bushW * scaleNorm,
      groundY - 22 * bushH * scaleNorm,
      bushX + i * 11 * bushW * scaleNorm + sway,
      groundY - 40 * bushH * scaleNorm
    );
    ctx.stroke();
  }

  // Subtle botanical tint variation across separate bushes along the 15-min trail
  const tintPick = Math.floor(bushVar * 3) % 3;
  const leafDark = tintPick === 0 ? '#274521' : tintPick === 1 ? '#2F4821' : '#244A2B';
  const leafMid = tintPick === 0 ? '#3D6831' : tintPick === 1 ? '#496D2E' : '#386C3D';
  const leafLit = tintPick === 0 ? '#5F9249' : tintPick === 1 ? '#6E9442' : '#569454';

  // Organic multi-puff woodland berry foliage
  const foliage: [number, number, number, number][] = [
    [-14 * bushW, -28 * bushH, 22 * bushW, 18 * bushH],
    [15 * bushW, -30 * bushH, 23 * bushW, 18 * bushH],
    [0, -39 * bushH, 26 * bushW, 22 * bushH],
  ];
  for (let i = 0; i < foliage.length; i++) {
    const [ox, oy, rx, ry] = foliage[i];
    drawOrganicCanopyPuff(
      ctx,
      bushX + ox * scaleNorm,
      groundY + oy * scaleNorm,
      rx * scaleNorm,
      ry * scaleNorm,
      leafDark,
      leafMid,
      leafLit,
      dirMul,
      seed + 41 + i * 7.3,
      sway * 0.55
    );
  }

  // Ambient tiny interior berry clusters so bush looks wild & abundant
  for (const [bx, by] of [[-12, -33], [11, -36], [2, -47]] as [number, number][]) {
    drawFoodItem(
      ctx,
      foodKind,
      bushX + bx * bushW * scaleNorm + sway * 0.4,
      groundY + by * bushH * scaleNorm,
      3.5 * scaleNorm,
      bx * 0.05
    );
  }

  // Pickable berry clusters anchored directly onto the bush edge within crouch reach
  const slots: [number, number][] = [
    [33, -46],
    [41, -38],
    [35, -36],
    [44, -48],
    [38, -41],
  ];
  const count = Math.max(1, Math.min(slots.length, itemCount));
  for (let k = 0; k < count; k++) {
    if (k < pickedCount) continue;
    const [ox, oy] = slots[k];
    drawFoodItem(
      ctx,
      foodKind,
      charStopScreenX + dirMul * ox * scaleNorm + sway * 0.2,
      groundY + oy * scaleNorm,
      4.4 * scaleNorm,
      k * 0.2
    );
  }

  ctx.restore();
}

export function drawNutTreeAndFallenNutsNode(
  ctx: CanvasRenderingContext2D,
  charStopScreenX: number,
  groundY: number,
  scaleNorm: number,
  dirMul: number,
  foodKind: FoodKind,
  itemCount: number,
  pickedCount: number,
  timeSec: number,
  seed: number
): void {
  const treeCenterX = charStopScreenX + dirMul * 94 * scaleNorm;
  const sway = (Math.sin(timeSec * 0.9 + seed * 0.4) * 2.1 + Math.sin(timeSec * 1.85 + seed) * 0.55) * scaleNorm;

  ctx.save();

  // Wide dappled shade shadow beneath nut tree canopy
  ctx.beginPath();
  ctx.ellipse(treeCenterX - dirMul * 16 * scaleNorm, groundY + 4, 96 * scaleNorm, 11 * scaleNorm, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(18, 12, 8, 0.25)';
  ctx.fill();

  // Tall ancient nut-bearing woodland tree
  const trunkTopY = groundY - 220 * scaleNorm;
  ctx.fillStyle = '#4B3321';
  ctx.beginPath();
  ctx.moveTo(treeCenterX - 28 * scaleNorm, groundY + 4);
  ctx.quadraticCurveTo(treeCenterX - 14 * scaleNorm, groundY - 12 * scaleNorm, treeCenterX - 11 * scaleNorm, groundY - 32 * scaleNorm);
  ctx.lineTo(treeCenterX + 12 * scaleNorm, groundY - 32 * scaleNorm);
  ctx.quadraticCurveTo(treeCenterX + 16 * scaleNorm, groundY - 12 * scaleNorm, treeCenterX + 30 * scaleNorm, groundY + 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#5B402C';
  ctx.strokeStyle = 'rgba(21, 17, 14, 0.55)';
  ctx.lineWidth = 1.6 * scaleNorm;
  ctx.beginPath();
  ctx.moveTo(treeCenterX - 17 * scaleNorm, groundY + 3);
  ctx.quadraticCurveTo(treeCenterX - 9 * scaleNorm, groundY - 110 * scaleNorm, treeCenterX - 7 * scaleNorm, trunkTopY);
  ctx.lineTo(treeCenterX + 8 * scaleNorm, trunkTopY);
  ctx.quadraticCurveTo(treeCenterX + 10 * scaleNorm, groundY - 110 * scaleNorm, treeCenterX + 19 * scaleNorm, groundY + 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // High spreading nut-tree boughs
  ctx.strokeStyle = '#5B402C';
  ctx.lineWidth = 5.4 * scaleNorm;
  ctx.lineCap = 'round';
  for (const [cx, cy, tx, ty] of [
    [-26, -214, -62, -242],
    [24, -218, 64, -244],
    [-4, -230, 8, -268],
  ] as [number, number, number, number][]) {
    ctx.beginPath();
    ctx.moveTo(treeCenterX, trunkTopY + 14 * scaleNorm);
    ctx.quadraticCurveTo(
      treeCenterX + cx * scaleNorm,
      groundY + cy * scaleNorm,
      treeCenterX + tx * scaleNorm + sway * 0.55,
      groundY + ty * scaleNorm
    );
    ctx.stroke();
  }

  // Broad organic canopy overhead
  const canopy: [number, number, number, number][] = [
    [-54, -238, 56, 30],
    [52, -240, 56, 30],
    [0, -258, 72, 34],
    [-22, -278, 52, 26],
    [26, -274, 48, 25],
  ];
  for (let i = 0; i < canopy.length; i++) {
    const [ox, oy, rx, ry] = canopy[i];
    drawOrganicCanopyPuff(
      ctx,
      treeCenterX + ox * scaleNorm,
      groundY + oy * scaleNorm,
      rx * scaleNorm,
      ry * scaleNorm,
      '#314E23',
      '#466D31',
      '#618D41',
      dirMul,
      seed + 71 + i * 9.7,
      sway * 0.85
    );
  }

  // Ambient unpicked nuts still in upper boughs
  for (const [ox, oy] of [[-28, -236], [24, -242], [4, -262]] as [number, number][]) {
    drawFoodItem(ctx, foodKind, treeCenterX + ox * scaleNorm + sway * 0.85, groundY + oy * scaleNorm, 3.8 * scaleNorm, 0.15);
  }

  // Scattered fallen nuts resting naturally on ground surface beneath leaning reach zone (disappear one-by-one as collected!)
  const fallenOffsets: [number, number][] = [
    [46, 0],
    [53, 2],
    [49, -2],
    [57, 1],
    [44, 2],
  ];
  const count = Math.max(1, Math.min(fallenOffsets.length, itemCount));
  for (let k = 0; k < count; k++) {
    if (k < pickedCount) continue;
    const [ox, oy] = fallenOffsets[k];
    const nx = charStopScreenX + dirMul * ox * scaleNorm;
    const ny = groundY + oy * scaleNorm;
    ctx.beginPath();
    ctx.ellipse(nx, ny + 2.5 * scaleNorm, 4.5 * scaleNorm, 1.8 * scaleNorm, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(18, 12, 8, 0.25)';
    ctx.fill();
    drawFoodItem(ctx, foodKind, nx, ny, 4.4 * scaleNorm, (k - 1) * 0.35);
  }

  ctx.restore();
}

export function drawSoilPatchDigNode(
  ctx: CanvasRenderingContext2D,
  charStopScreenX: number,
  groundY: number,
  scaleNorm: number,
  dirMul: number,
  foodKind: FoodKind,
  itemCount: number,
  pickedCount: number,
  digProgress: number,
  strikePhase: number,
  showStickOnGround: boolean,
  timeSec: number,
  seed: number
): void {
  const patchX = charStopScreenX + dirMul * 50 * scaleNorm;
  const patchY = groundY + 1.5;

  ctx.save();

  // Natural sandy-earth patch clearing
  ctx.beginPath();
  ctx.ellipse(patchX, patchY + 1, 34 * scaleNorm, 7.5 * scaleNorm, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#7C5432';
  ctx.fill();
  ctx.lineWidth = 1.4 * scaleNorm;
  ctx.strokeStyle = 'rgba(30, 18, 10, 0.35)';
  ctx.stroke();

  // Small wild surface tuft or leafy tuber vine shoots indicating underground food before digging
  if (digProgress < 0.42) {
    ctx.save();
    ctx.globalAlpha = 1 - digProgress / 0.42;
    if (foodKind === 'wild_tuber') {
      const sway = Math.sin(timeSec * 2.1 + seed) * 1.4 * scaleNorm;
      ctx.strokeStyle = '#3F6A29';
      ctx.lineWidth = 1.9 * scaleNorm;
      ctx.lineCap = 'round';
      for (const [bx, tx, ty] of [
        [-6, -12, -16],
        [0, 2, -20],
        [6, 13, -14],
      ] as [number, number, number][]) {
        const sx = patchX + bx * scaleNorm;
        const ex = patchX + tx * scaleNorm + sway;
        const ey = patchY + ty * scaleNorm;
        ctx.beginPath();
        ctx.moveTo(sx, patchY);
        ctx.quadraticCurveTo(sx, patchY + ty * 0.55 * scaleNorm, ex, ey);
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(ex, ey, 4.2 * scaleNorm, 2.3 * scaleNorm, (tx < 0 ? -0.45 : 0.45), 0, Math.PI * 2);
        ctx.fillStyle = '#5D8E3E';
        ctx.fill();
        ctx.lineWidth = 1.1 * scaleNorm;
        ctx.strokeStyle = '#15110E';
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = '#5E7C3A';
      ctx.lineWidth = 1.6 * scaleNorm;
      ctx.beginPath();
      ctx.moveTo(patchX - 4 * scaleNorm, patchY);
      ctx.lineTo(patchX - 8 * scaleNorm, patchY - 9 * scaleNorm);
      ctx.moveTo(patchX + 2 * scaleNorm, patchY);
      ctx.lineTo(patchX + 6 * scaleNorm, patchY - 8 * scaleNorm);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Progressive dug hollow + left/right displaced soil mounds
  if (digProgress > 0.02) {
    const holeW = (8 + 14 * digProgress) * scaleNorm;
    const holeH = (2.8 + 4.2 * digProgress) * scaleNorm;

    // Displaced dark soil mounds flanking the hollow
    const moundGrow = clamp(digProgress * 1.15, 0, 1);
    for (const side of [-1, 1]) {
      const mx = patchX + side * (holeW * 0.92);
      const mrX = 11 * moundGrow * scaleNorm;
      const mrY = 5.8 * moundGrow * scaleNorm;
      ctx.beginPath();
      ctx.ellipse(mx, patchY - mrY * 0.25, mrX, mrY, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = '#5A3A1E';
      ctx.fill();
      ctx.lineWidth = 1.4 * scaleNorm;
      ctx.strokeStyle = '#15110E';
      ctx.stroke();
    }

    // Excavated soil pit center
    ctx.beginPath();
    ctx.ellipse(patchX, patchY + 1.5, holeW, holeH, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#362110';
    ctx.fill();
    ctx.lineWidth = 1.5 * scaleNorm;
    ctx.strokeStyle = '#15110E';
    ctx.stroke();

    // Active soil crumbs separating & flying during digging stick plunge and earth pry
    if (digProgress < 0.98 && strikePhase >= 0.40 && strikePhase <= 0.82) {
      const burst = clamp((strikePhase - 0.40) / 0.42, 0, 1);
      ctx.fillStyle = '#5E3D20';
      for (let c = 0; c < 6; c++) {
        const angle = -Math.PI * (0.2 + hash(c * 9.3 + seed + Math.floor(timeSec * 3)) * 0.6);
        const dist = (6 + burst * 18) * scaleNorm;
        const cx = patchX + Math.cos(angle) * dist * (c % 2 === 0 ? 1 : -1);
        const cy = patchY + Math.sin(angle) * dist + burst * burst * 9 * scaleNorm;
        ctx.beginPath();
        ctx.arc(cx, cy, (1.8 + (c % 2) * 0.9) * scaleNorm, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Revealed buried nuts exposed inside opened hollow once soil loosens!
    if (digProgress > 0.42) {
      const revealAlpha = clamp((digProgress - 0.42) / 0.28, 0, 1);
      ctx.save();
      ctx.globalAlpha = revealAlpha;
      const buriedOffsets: [number, number][] = [
        [-5, 0.5],
        [3, 1.0],
        [8, 0.0],
        [-2, -1.0],
      ];
      const count = Math.max(1, Math.min(buriedOffsets.length, itemCount));
      for (let k = 0; k < count; k++) {
        if (k < pickedCount) continue;
        const [ox, oy] = buriedOffsets[k];
        drawFoodItem(
          ctx,
          foodKind,
          patchX + dirMul * ox * scaleNorm,
          patchY + oy * scaleNorm,
          (foodKind === 'wild_tuber' ? 5.1 : 4.5) * scaleNorm,
          (k - 1) * 0.28
        );
      }
      ctx.restore();
    }
  }

  // Digging stick resting beside soil patch before pickup / while gathering uncovered nuts
  if (showStickOnGround) {
    const sx1 = patchX + dirMul * 18 * scaleNorm;
    const sy1 = patchY + 1;
    const sx2 = patchX + dirMul * 46 * scaleNorm;
    const sy2 = patchY - 6 * scaleNorm;
    drawWoodenDiggingStick(ctx, sx2, sy2, sx1, sy1, scaleNorm * 0.85);
  }

  ctx.restore();
}
