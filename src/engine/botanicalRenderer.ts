function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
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

export interface BotanicalLight {
  sunHighlight: string;
  sunDirX: number; // -1 (sun left) .. +1 (sun right)
  atmosphereFade: number; // 0 (foreground crisp) .. 0.65 (haze blended)
  skyHorizon: string;
  ink25D?: boolean;
}

function applyAtmosphere(hex: string, light: BotanicalLight): string {
  return lerpHex(hex, light.skyHorizon, light.atmosphereFade);
}

function drawExposedRoots(
  ctx: CanvasRenderingContext2D,
  barkDark: string,
  barkMid: string,
  trunkW: number,
  seed: number
) {
  ctx.save();
  ctx.fillStyle = barkDark;
  ctx.strokeStyle = barkDark;
  ctx.lineCap = 'round';
  const rootCount = 4;
  for (let i = 0; i < rootCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const spread = trunkW * (1.2 + (i > 1 ? 1.1 : 0.45) + hash(seed + i * 3.1) * 0.6);
    const h = 4 + hash(seed + i * 7.7) * 5;
    ctx.lineWidth = Math.max(1.8, trunkW * (0.36 - (i > 1 ? 0.12 : 0)));
    ctx.beginPath();
    ctx.moveTo(side * trunkW * 0.25, -h * 1.4);
    ctx.quadraticCurveTo(side * spread * 0.55, -h * 0.35, side * spread, 2.2);
    ctx.stroke();
  }
  // Soil mound grip around base
  ctx.fillStyle = barkMid;
  ctx.globalAlpha = 0.28;
  ctx.beginPath();
  ctx.ellipse(0, 1.5, trunkW * 1.7, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBranch(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  w1: number,
  w2: number,
  barkDark: string,
  barkLight: string,
  sunDirX: number,
  bendSeed: number,
  ink25D = false
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const bend = (hash(bendSeed) - 0.5) * len * 0.16;
  const cx = (x1 + x2) * 0.5 + nx * bend;
  const cy = (y1 + y2) * 0.5 + ny * bend;

  ctx.beginPath();
  ctx.moveTo(x1 - nx * w1 * 0.5, y1 - ny * w1 * 0.5);
  ctx.quadraticCurveTo(cx - nx * (w1 + w2) * 0.25, cy - ny * (w1 + w2) * 0.25, x2 - nx * w2 * 0.5, y2 - ny * w2 * 0.5);
  ctx.lineTo(x2 + nx * w2 * 0.5, y2 + ny * w2 * 0.5);
  ctx.quadraticCurveTo(cx + nx * (w1 + w2) * 0.25, cy + ny * (w1 + w2) * 0.25, x1 + nx * w1 * 0.5, y1 + ny * w1 * 0.5);
  ctx.closePath();

  const grad = ctx.createLinearGradient(
    x1 - sunDirX * w1 * 0.6,
    y1,
    x1 + sunDirX * w1 * 0.6,
    y1
  );
  grad.addColorStop(0, barkDark);
  grad.addColorStop(1, barkLight);
  ctx.fillStyle = grad;
  ctx.fill();

  if (ink25D) {
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 1.65;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function drawLeafSprayCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  foliageShadow: string,
  foliageMid: string,
  foliageLit: string,
  sunDirX: number,
  seed: number,
  swayX: number,
  ink25D = false
) {
  ctx.save();
  ctx.translate(cx + swayX, cy);

  // Sub-clusters of organic foliage puffs (never a single geometric blob)
  const puffs = 5;
  for (let i = 0; i < puffs; i++) {
    const a = (i / puffs) * Math.PI * 2 + hash(seed + i * 2.1) * 0.8;
    const dist = (0.35 + hash(seed + i * 5.7) * 0.45);
    const px = Math.cos(a) * rx * dist;
    const py = Math.sin(a) * ry * dist;
    const prx = rx * (0.42 + hash(seed + i * 9.3) * 0.22);
    const pry = ry * (0.45 + hash(seed + i * 3.7) * 0.22);

    // Underside shade
    ctx.fillStyle = foliageShadow;
    ctx.beginPath();
    ctx.ellipse(px - sunDirX * 2, py + pry * 0.22, prx, pry, 0, 0, Math.PI * 2);
    ctx.fill();
    if (ink25D) {
      ctx.strokeStyle = 'rgba(21, 17, 14, 0.72)';
      ctx.lineWidth = 1.45;
      ctx.stroke();
    }

    // Mid canopy tone
    ctx.fillStyle = foliageMid;
    ctx.beginPath();
    ctx.ellipse(px, py, prx * 0.92, pry * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sunlit upper-canopy crown highlights
    if (py < ry * 0.22) {
      ctx.fillStyle = foliageLit;
      ctx.beginPath();
      ctx.ellipse(px + sunDirX * prx * 0.22, py - pry * 0.24, prx * 0.62, pry * 0.54, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Fine perimeter twig/leaf texture strokes so edges look airy and botanical
  ctx.fillStyle = foliageMid;
  for (let d = 0; d < 7; d++) {
    const ang = (d / 7) * Math.PI * 2 + hash(seed + d * 4.3);
    const lx = Math.cos(ang) * rx * 0.92;
    const ly = Math.sin(ang) * ry * 0.88;
    ctx.beginPath();
    ctx.ellipse(lx, ly, ink25D ? 4.2 : 3.2, ink25D ? 2.2 : 1.8, ang, 0, Math.PI * 2);
    ctx.fill();
    if (ink25D && d % 2 === 0) {
      ctx.strokeStyle = 'rgba(21, 17, 14, 0.55)';
      ctx.lineWidth = 1.0;
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawRealisticAcacia(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  seed: number,
  timeSec: number,
  light: BotanicalLight
) {
  const h1 = hash(seed * 3.1);
  const h2 = hash(seed * 7.9);
  const lean = (h1 - 0.5) * 32;
  const trunkH = 148 + h2 * 40;
  const sway = Math.sin(timeSec * 0.55 + seed) * 1.9 + Math.sin(timeSec * 1.3 + seed * 2.1) * 0.6;

  const barkDark = applyAtmosphere('#3A291E', light);
  const barkLight = applyAtmosphere(lerpHex('#5B4330', light.sunHighlight, 0.16), light);
  const leafDark = applyAtmosphere('#374624', light);
  const leafMid = applyAtmosphere('#546834', light);
  const leafLit = applyAtmosphere(lerpHex('#7C8D42', light.sunHighlight, 0.35), light);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  drawExposedRoots(ctx, barkDark, barkLight, 13.5, seed);

  // Main gnarled acacia trunk splitting at mid-height into spreading structural limbs
  const forkX = lean * 0.45;
  const forkY = -trunkH * 0.48;
  drawBranch(ctx, 0, 2, forkX, forkY, 13.5, 8.4, barkDark, barkLight, light.sunDirX, seed + 1.1);

  const limbs = [
    { tx: forkX - 58 - h2 * 16 + sway * 0.28, ty: -trunkH * 0.87, rx: 58, ry: 13.5 },
    { tx: forkX + 5 + sway * 0.34, ty: -trunkH * 1.03, rx: 66, ry: 16 },
    { tx: forkX + 60 + h1 * 16 + sway * 0.28, ty: -trunkH * 0.85, rx: 56, ry: 13.5 },
    { tx: forkX - 24 + sway * 0.25, ty: -trunkH * 0.96, rx: 48, ry: 12 },
  ];

  // Secondary structural branches first
  for (let i = 0; i < limbs.length; i++) {
    const l = limbs[i];
    drawBranch(ctx, forkX, forkY, l.tx, l.ty, 6.2, 2.5, barkDark, barkLight, light.sunDirX, seed + 10 + i * 3.7);
    // Tertiary twig forks
    drawBranch(
      ctx,
      (forkX + l.tx) * 0.55,
      (forkY + l.ty) * 0.55,
      l.tx + (i - 1.5) * 14,
      l.ty + 8,
      3.1,
      1.3,
      barkDark,
      barkLight,
      light.sunDirX,
      seed + 30 + i * 5.3
    );
  }

  // Flat layered airy umbrella foliage tiers (characteristic of Acacia tortilis)
  for (let i = 0; i < limbs.length; i++) {
    const l = limbs[i];
    drawLeafSprayCluster(
      ctx,
      l.tx,
      l.ty - 5,
      l.rx,
      l.ry,
      leafDark,
      leafMid,
      leafLit,
      light.sunDirX,
      seed + i * 13.7,
      sway * 0.58
    );
  }

  ctx.restore();
}

export function drawRealisticAncientOak(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  seed: number,
  timeSec: number,
  light: BotanicalLight
) {
  const h1 = hash(seed * 4.3);
  const h2 = hash(seed * 9.1);
  const lean = (h1 - 0.5) * 22;
  const trunkH = 154 + h2 * 36;
  const sway = Math.sin(timeSec * 0.48 + seed * 0.7) * 1.8 + Math.sin(timeSec * 1.15 + seed) * 0.55;

  const barkDark = applyAtmosphere('#33251C', light);
  const barkLight = applyAtmosphere(lerpHex('#594435', light.sunHighlight, 0.14), light);
  const leafDark = applyAtmosphere('#273E23', light);
  const leafMid = applyAtmosphere('#3D5D31', light);
  const leafLit = applyAtmosphere(lerpHex('#658946', light.sunHighlight, 0.32), light);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  drawExposedRoots(ctx, barkDark, barkLight, 16.5, seed);

  const crownBaseX = lean * 0.4;
  const crownBaseY = -trunkH * 0.52;
  drawBranch(ctx, 0, 2, crownBaseX, crownBaseY, 17, 10.8, barkDark, barkLight, light.sunDirX, seed + 2.3);

  const boughs = [
    { bx: crownBaseX - 50, by: -trunkH * 0.77, r: 40 },
    { bx: crownBaseX + 48, by: -trunkH * 0.75, r: 41 },
    { bx: crownBaseX - 24, by: -trunkH * 0.97, r: 38 },
    { bx: crownBaseX + 25, by: -trunkH * 0.94, r: 37 },
    { bx: crownBaseX, by: -trunkH * 1.1, r: 35 },
  ];

  for (let i = 0; i < boughs.length; i++) {
    const b = boughs[i];
    drawBranch(
      ctx,
      crownBaseX,
      crownBaseY,
      b.bx + sway * 0.2,
      b.by + 10,
      6.8,
      2.4,
      barkDark,
      barkLight,
      light.sunDirX,
      seed + 20 + i * 4.9
    );
  }

  for (let i = 0; i < boughs.length; i++) {
    const b = boughs[i];
    drawLeafSprayCluster(
      ctx,
      b.bx,
      b.by,
      b.r * (0.98 + hash(seed + i) * 0.25),
      b.r * 0.78,
      leafDark,
      leafMid,
      leafLit,
      light.sunDirX,
      seed + i * 17.3,
      sway * (0.45 + i * 0.08)
    );
  }

  ctx.restore();
}

export function drawRealisticConifer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  seed: number,
  timeSec: number,
  light: BotanicalLight,
  snowDusted = false
) {
  const h1 = hash(seed * 5.7);
  const h2 = hash(seed * 11.3);
  const lean = (h1 - 0.5) * 12;
  const height = 182 + h2 * 46;
  const sway = Math.sin(timeSec * 0.52 + seed * 1.1) * 1.9 + Math.sin(timeSec * 1.2 + seed) * 0.5;

  const barkDark = applyAtmosphere('#38241B', light);
  const barkLight = applyAtmosphere(lerpHex('#5B3B2B', light.sunHighlight, 0.14), light);
  const needleDark = applyAtmosphere('#1D3024', light);
  const needleMid = applyAtmosphere('#2D4935', light);
  const needleLit = applyAtmosphere(lerpHex('#496E4B', light.sunHighlight, 0.26), light);
  const snowColor = applyAtmosphere('#E7EFF6', light);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  drawExposedRoots(ctx, barkDark, barkLight, 12, seed);

  // Tall tapering conifer trunk with slight natural bend
  drawBranch(
    ctx,
    0,
    2,
    lean + sway * 0.28,
    -height * 0.93,
    11.5,
    2.5,
    barkDark,
    barkLight,
    light.sunDirX,
    seed + 3.1
  );

  // Lower deadwood stubs for natural botanical authenticity
  drawBranch(ctx, lean * 0.16, -height * 0.19, lean * 0.16 - 18, -height * 0.16, 2.5, 1.0, barkDark, barkLight, light.sunDirX, seed + 6.1);
  drawBranch(ctx, lean * 0.24, -height * 0.26, lean * 0.24 + 17, -height * 0.22, 2.3, 0.9, barkDark, barkLight, light.sunDirX, seed + 8.7);

  // Asymmetric whorled drooping conifer boughs with organic needle clusters
  const tiers = 8;
  for (let t = 0; t < tiers; t++) {
    const frac = t / (tiers - 1);
    const ty = -height * (0.26 + frac * 0.68);
    const tx = lean * (0.26 + frac * 0.68) + sway * frac * 0.42;
    const span = (50 - frac * 35) * (0.88 + hash(seed + t * 3.9) * 0.28);
    const droop = (1 - frac) * 11 + 3.5;

    // Left & right irregular boughs
    for (const side of [-1, 1]) {
      const asym = 0.82 + hash(seed + t * 7.1 + side) * 0.35;
      const bx = tx + side * span * asym + sway * (0.35 + frac * 0.3);
      const by = ty + droop;
      drawBranch(ctx, tx, ty, bx, by, 3.0 - frac * 1.6, 1.0, barkDark, barkLight, light.sunDirX, seed + 40 + t * 7.3 + side);

      // Needle foliage sprays along bough
      const clusters = 3;
      for (let c = 0; c < clusters; c++) {
        const cf = (c + 0.5) / clusters;
        const cx = tx + (bx - tx) * cf;
        const cy = ty + (by - ty) * cf - 2.5;
        const cw = (13.5 - frac * 5.2) * (1 - cf * 0.22);
        const ch = 7.4 - frac * 2.0;

        ctx.fillStyle = needleDark;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 2.2, cw, ch, side * 0.18, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = needleMid;
        ctx.beginPath();
        ctx.ellipse(cx + light.sunDirX * 1.6, cy, cw * 0.86, ch * 0.82, side * 0.18, 0, Math.PI * 2);
        ctx.fill();

        if (c === 1 || light.sunDirX * side > 0) {
          ctx.fillStyle = needleLit;
          ctx.beginPath();
          ctx.ellipse(cx + light.sunDirX * 2.5, cy - 1.8, cw * 0.55, ch * 0.52, side * 0.15, 0, Math.PI * 2);
          ctx.fill();
        }

        if (snowDusted && c > 0) {
          ctx.fillStyle = snowColor;
          ctx.globalAlpha = 0.78;
          ctx.beginPath();
          ctx.ellipse(cx, cy - ch * 0.45, cw * 0.65, ch * 0.32, side * 0.18, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    }
  }

  // Crown spire needle cluster
  ctx.fillStyle = needleLit;
  ctx.beginPath();
  ctx.ellipse(lean + sway * 0.35, -height * 0.96, 5.5, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawRealisticDeadSnag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  seed: number,
  light: BotanicalLight
) {
  const flip = hash(seed * 6.3) > 0.5 ? 1 : -1;
  const barkDark = applyAtmosphere('#3D3129', light);
  const barkLight = applyAtmosphere(lerpHex('#6B5A4D', light.sunHighlight, 0.22), light);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * flip, scale);
  drawExposedRoots(ctx, barkDark, barkLight, 8, seed);

  drawBranch(ctx, 0, 2, 5, -48, 8.5, 5.2, barkDark, barkLight, light.sunDirX, seed + 1.5);
  drawBranch(ctx, 5, -48, 12, -88, 5.2, 2.2, barkDark, barkLight, light.sunDirX, seed + 2.5);
  drawBranch(ctx, 2, -40, -24, -68, 4.0, 1.3, barkDark, barkLight, light.sunDirX, seed + 3.5);
  drawBranch(ctx, -12, -55, -18, -76, 2.2, 0.8, barkDark, barkLight, light.sunDirX, seed + 4.5);
  drawBranch(ctx, 8, -62, 32, -84, 3.6, 1.1, barkDark, barkLight, light.sunDirX, seed + 5.5);
  ctx.restore();
}

export function drawRealisticTreeFern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  seed: number,
  timeSec: number,
  light: BotanicalLight
) {
  const sway = Math.sin(timeSec * 0.85 + seed) * 2.2;
  const trunkDark = applyAtmosphere('#3E2D20', light);
  const trunkLight = applyAtmosphere('#5E4632', light);
  const frondDark = applyAtmosphere('#2C4E27', light);
  const frondLit = applyAtmosphere(lerpHex('#4E7F3E', light.sunHighlight, 0.28), light);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  drawBranch(ctx, 0, 2, sway * 0.15, -40, 7.5, 5.2, trunkDark, trunkLight, light.sunDirX, seed + 4.1);

  const fronds = [-1.18, -0.78, -0.35, 0.08, 0.5, 0.92, 1.25];
  for (let i = 0; i < fronds.length; i++) {
    const a = fronds[i];
    const tipX = Math.sin(a) * 36 + sway * (0.55 + (i % 2) * 0.2);
    const tipY = -36 - Math.cos(a) * 14 + Math.abs(Math.sin(a)) * 12;
    const ctrlX = Math.sin(a) * 20 + sway * 0.3;
    const ctrlY = -58;

    ctx.strokeStyle = i % 2 === 0 ? frondDark : frondLit;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sway * 0.15, -39);
    ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
    ctx.stroke();

    // Pinnate leaflet blades along stem
    for (let p = 1; p <= 5; p++) {
      const t = p / 6;
      const px = (1 - t) * (1 - t) * (sway * 0.15) + 2 * (1 - t) * t * ctrlX + t * t * tipX;
      const py = (1 - t) * (1 - t) * -39 + 2 * (1 - t) * t * ctrlY + t * t * tipY;
      const bladeLen = (1 - t * 0.45) * 6.5;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - bladeLen * 0.6, py + bladeLen * 0.6);
      ctx.moveTo(px, py);
      ctx.lineTo(px + bladeLen * 0.6, py + bladeLen * 0.6);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawNaturalGrassCluster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  seed: number,
  timeSec: number,
  baseColor: string,
  tipColor: string,
  hasSeedPlumes = false,
  ink25D = false
) {
  const wind = Math.sin(timeSec * 1.15 + seed * 1.3 + x * 0.012) * 2.8 + 1.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';

  const blades = ink25D ? 7 : 6;
  for (let i = 0; i < blades; i++) {
    const r = hash(seed + i * 4.7);
    const bx = (i - blades * 0.5) * 3.4 + (r - 0.5) * 2;
    const h = (ink25D ? 16 : 14) + r * 15;
    const lean = (i - blades * 0.5) * 3.2 + wind * (0.7 + r * 0.5);

    if (ink25D && i % 2 === 0) {
      ctx.strokeStyle = 'rgba(21, 17, 14, 0.78)';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(bx, 2);
      ctx.quadraticCurveTo(bx + lean * 0.35, -h * 0.55, bx + lean, -h);
      ctx.stroke();
    }

    const grad = ctx.createLinearGradient(bx, 2, bx + lean, -h);
    grad.addColorStop(0, baseColor);
    grad.addColorStop(1, tipColor);
    ctx.strokeStyle = grad;
    ctx.lineWidth = ink25D ? 2.1 : 1.6;
    ctx.beginPath();
    ctx.moveTo(bx, 2);
    ctx.quadraticCurveTo(bx + lean * 0.35, -h * 0.55, bx + lean, -h);
    ctx.stroke();

    if (hasSeedPlumes && i % 2 === 0) {
      ctx.fillStyle = tipColor;
      ctx.beginPath();
      ctx.ellipse(bx + lean, -h - 2, 1.8, 4.2, lean * 0.03, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawFallenBranchAndRoots(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  seed: number,
  light: BotanicalLight
) {
  const barkDark = applyAtmosphere('#3D2A1C', light);
  const barkLight = applyAtmosphere(lerpHex('#6B4F37', light.sunHighlight, 0.2), light);
  const moss = applyAtmosphere('#496331', light);
  const flip = hash(seed * 2.9) > 0.5 ? 1 : -1;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * flip, scale);
  drawBranch(ctx, -26, 1, 24, -4, 5.2, 2.4, barkDark, barkLight, light.sunDirX, seed + 1.2);
  drawBranch(ctx, 4, -2, 18, -14, 2.4, 1.0, barkDark, barkLight, light.sunDirX, seed + 2.2);
  drawBranch(ctx, -10, 0, -2, -10, 2.2, 0.9, barkDark, barkLight, light.sunDirX, seed + 3.2);

  ctx.fillStyle = moss;
  ctx.beginPath();
  ctx.ellipse(-6, -2.5, 8, 2.2, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawDesertScrubBush(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  seed: number,
  timeSec: number,
  light: BotanicalLight
) {
  const sway = Math.sin(timeSec * 0.8 + seed) * 1.4;
  const stemDark = applyAtmosphere('#574433', light);
  const stemLight = applyAtmosphere(lerpHex('#7C634C', light.sunHighlight, 0.18), light);
  const sageDark = applyAtmosphere('#5E6340', light);
  const sageLit = applyAtmosphere(lerpHex('#878B5B', light.sunHighlight, 0.25), light);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const twigs = [-16, -8, 0, 9, 17];
  for (let i = 0; i < twigs.length; i++) {
    const tx = twigs[i] + sway * 0.25;
    const h = 15 + hash(seed + i * 5.1) * 14;
    drawBranch(ctx, 0, 2, tx, -h, 2.8, 1.0, stemDark, stemLight, light.sunDirX, seed + 10 + i * 2.9);

    ctx.fillStyle = i % 2 === 0 ? sageDark : sageLit;
    ctx.beginPath();
    ctx.ellipse(tx + sway * 0.3, -h, 6.5, 4.2, (i - 2) * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawSandstoneOutcrop(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  seed: number,
  baseHex: string,
  light: BotanicalLight
) {
  const h1 = hash(seed * 3.7);
  const h2 = hash(seed * 6.3 + 2.1);
  const ink25D = Boolean(light.ink25D && light.atmosphereFade < 0.35);
  const warmBase = ink25D ? '#D8AE72' : baseHex;
  const rockMid = applyAtmosphere(warmBase, light);
  const rockDark = applyAtmosphere(lerpHex(warmBase, '#4A311D', 0.4), light);
  const rockLit = applyAtmosphere(lerpHex(warmBase, light.sunHighlight, 0.36), light);

  const w = 74 + h1 * 38;
  const h = 38 + h2 * 22;

  ctx.save();
  ctx.translate(x, y + 4);
  ctx.scale(scale, scale);

  // Main rounded organic limestone boulder cluster (never geometric trapezoid pyramids)
  const grad = ctx.createLinearGradient(-w * 0.45, -h, w * 0.45, 4);
  grad.addColorStop(0, light.sunDirX < 0 ? rockLit : rockMid);
  grad.addColorStop(0.58, rockMid);
  grad.addColorStop(1, light.sunDirX < 0 ? rockDark : rockLit);

  const traceMainRock = () => {
    ctx.beginPath();
    ctx.moveTo(-w * 0.56, 2);
    ctx.quadraticCurveTo(-w * 0.58, -h * 0.52, -w * 0.32, -h * 0.84);
    ctx.quadraticCurveTo(-w * 0.04, -h * 1.06, w * 0.24, -h * 0.82);
    ctx.quadraticCurveTo(w * 0.54, -h * 0.56, w * 0.58, 2);
    ctx.closePath();
  };

  traceMainRock();
  ctx.fillStyle = grad;
  ctx.fill();

  if (ink25D) {
    ctx.save();
    traceMainRock();
    ctx.clip();
    // Sunlit top-left rim highlight
    ctx.fillStyle = rockLit;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.ellipse(-w * 0.14, -h * 0.72, w * 0.34, h * 0.28, -0.18, 0, Math.PI * 2);
    ctx.fill();
    // Shaded right/bottom 2.5D facet
    ctx.fillStyle = rockDark;
    ctx.globalAlpha = 0.36;
    ctx.beginPath();
    ctx.moveTo(w * 0.12, -h * 0.9);
    ctx.quadraticCurveTo(w * 0.52, -h * 0.55, w * 0.58, 4);
    ctx.lineTo(w * 0.02, 4);
    ctx.quadraticCurveTo(w * 0.16, -h * 0.38, w * 0.12, -h * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    traceMainRock();
    ctx.strokeStyle = 'rgba(21, 17, 14, 0.78)';
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Secondary smaller companion pebble tucked beside main boulder
    const sw = w * 0.34;
    const sh = h * 0.48;
    const sx = h2 > 0.5 ? w * 0.5 : -w * 0.52;
    ctx.beginPath();
    ctx.moveTo(sx - sw, 2);
    ctx.quadraticCurveTo(sx - sw * 0.65, -sh, sx, -sh);
    ctx.quadraticCurveTo(sx + sw * 0.75, -sh * 0.88, sx + sw, 2);
    ctx.closePath();
    ctx.fillStyle = rockMid;
    ctx.fill();
    ctx.lineWidth = 1.65;
    ctx.stroke();
  }

  // Subtle weathered surface crack / contour lines
  ctx.strokeStyle = rockDark;
  ctx.globalAlpha = ink25D ? 0.38 : 0.25;
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.moveTo(-w * 0.26, -h * 0.42);
  ctx.quadraticCurveTo(-w * 0.04, -h * 0.48, w * 0.16, -h * 0.34);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawRestingBoulder(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  baseHex: string,
  light: BotanicalLight
) {
  const ink25D = Boolean(light.ink25D);
  const warmHex = ink25D ? '#D4AC73' : baseHex;
  const rockMid = applyAtmosphere(warmHex, light);
  const rockDark = applyAtmosphere(lerpHex(warmHex, '#3D2715', 0.48), light);
  const rockLit = applyAtmosphere(lerpHex(warmHex, light.sunHighlight, 0.34), light);

  ctx.save();
  ctx.translate(x, groundY + 4);
  ctx.scale(scale, scale);

  // Broad flat-topped boulder shelf with sitting ledge precisely at y = -22
  const grad = ctx.createLinearGradient(-30, -24, 30, 4);
  grad.addColorStop(0, rockLit);
  grad.addColorStop(0.55, rockMid);
  grad.addColorStop(1, rockDark);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-34, 4);
  ctx.quadraticCurveTo(-36, -15, -20, -21);
  ctx.quadraticCurveTo(0, -23, 21, -20);
  ctx.quadraticCurveTo(35, -14, 32, 4);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = ink25D ? '#15110E' : '#1B1612';
  ctx.lineWidth = ink25D ? 2.2 : 2;
  ctx.stroke();

  // Sunlit top shelf highlight & crevice shading
  ctx.fillStyle = rockLit;
  ctx.globalAlpha = ink25D ? 0.56 : 0.42;
  ctx.beginPath();
  ctx.ellipse(-2, -18.5, 19, 3.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.fillStyle = rockDark;
  ctx.globalAlpha = ink25D ? 0.46 : 0.35;
  ctx.beginPath();
  ctx.moveTo(6, -21);
  ctx.quadraticCurveTo(19, -12, 32, 4);
  ctx.lineTo(11, 4);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  if (ink25D) {
    // Crisp stone fracture facet line
    ctx.strokeStyle = 'rgba(21, 17, 14, 0.48)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-14, -14);
    ctx.lineTo(-4, -9);
    ctx.lineTo(4, -2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawRestingLog(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  light: BotanicalLight
) {
  const barkDark = applyAtmosphere('#3B2618', light);
  const barkMid = applyAtmosphere('#593A25', light);
  const barkLit = applyAtmosphere(lerpHex('#7B5336', light.sunHighlight, 0.26), light);
  const heartwood = applyAtmosphere('#A67D53', light);

  ctx.save();
  ctx.translate(x, groundY + 4);
  ctx.scale(scale, scale);

  // Main fallen timber resting firmly on groundY with sitting crown precisely at y = -18
  const grad = ctx.createLinearGradient(0, -18, 0, 4);
  grad.addColorStop(0, barkLit);
  grad.addColorStop(0.45, barkMid);
  grad.addColorStop(1, barkDark);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-42, 4);
  ctx.lineTo(-42, -14);
  ctx.quadraticCurveTo(-20, -19, 0, -18);
  ctx.quadraticCurveTo(22, -18.5, 38, -15);
  ctx.lineTo(42, 4);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#1B120C';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Cut/broken timber end showing tree rings
  ctx.fillStyle = heartwood;
  ctx.beginPath();
  ctx.ellipse(-41, -5, 5.5, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = barkDark;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(-41, -5, 2.8, 4.8, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Longitudinal bark grain ridges
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-31, -13);
  ctx.quadraticCurveTo(-4, -14.5, 26, -12.5);
  ctx.moveTo(-26, -7);
  ctx.quadraticCurveTo(3, -8.5, 32, -6);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Stub branch knot on far side
  ctx.fillStyle = barkMid;
  ctx.beginPath();
  ctx.moveTo(22, -16);
  ctx.lineTo(29, -24);
  ctx.lineTo(34, -22);
  ctx.lineTo(29, -15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function drawAndeanPunaTussock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  seed: number,
  timeSec: number,
  light: BotanicalLight
) {
  const wind = Math.sin(timeSec * 1.45 + seed * 1.1 + x * 0.014) * 3.4 + 2.2;
  const baseCol = applyAtmosphere('#595232', light);
  const midCol = applyAtmosphere('#8F8248', light);
  const tipCol = applyAtmosphere(lerpHex('#C7B673', light.sunHighlight, 0.24), light);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';

  // Cushion base of high-altitude Stipa ichu grass
  ctx.fillStyle = baseCol;
  ctx.beginPath();
  ctx.ellipse(0, 1, 16, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const stems = 11;
  for (let i = 0; i < stems; i++) {
    const frac = (i / (stems - 1)) * 2 - 1; // -1 .. +1
    const r = hash(seed + i * 3.7);
    const bx = frac * 11;
    const h = 16 + (1 - Math.abs(frac) * 0.4) * 14 + r * 6;
    const lean = frac * 12 + wind * (0.65 + r * 0.4);

    const grad = ctx.createLinearGradient(bx, 1, bx + lean, -h);
    grad.addColorStop(0, baseCol);
    grad.addColorStop(0.55, midCol);
    grad.addColorStop(1, tipCol);
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx, 1);
    ctx.quadraticCurveTo(bx + lean * 0.42, -h * 0.55, bx + lean, -h);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawNilePapyrusAndPalm(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  seed: number,
  timeSec: number,
  light: BotanicalLight,
  includePalm = true
) {
  const sway = Math.sin(timeSec * 0.72 + seed) * 2.2;
  const trunkDark = applyAtmosphere('#4A3624', light);
  const trunkLit = applyAtmosphere(lerpHex('#75583C', light.sunHighlight, 0.18), light);
  const frondDark = applyAtmosphere('#2F522B', light);
  const frondLit = applyAtmosphere(lerpHex('#598643', light.sunHighlight, 0.28), light);
  const reedCol = applyAtmosphere('#496A39', light);
  const plumeCol = applyAtmosphere('#7DA057', light);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (includePalm) {
    const h = 118 + hash(seed * 4.7) * 26;
    const bend = (hash(seed * 2.3) - 0.5) * 28;
    const topX = bend + sway * 0.45;
    const topY = -h;
    drawBranch(ctx, 0, 2, topX, topY, 9.5, 5.2, trunkDark, trunkLit, light.sunDirX, seed + 1.9);

    const fronds = [-1.45, -1.05, -0.58, -0.1, 0.38, 0.88, 1.32];
    for (let i = 0; i < fronds.length; i++) {
      const a = fronds[i];
      const len = 42 + (i % 2) * 8;
      const fx = topX + Math.sin(a) * len + sway * 0.55;
      const fy = topY - Math.cos(a) * len * 0.42 + Math.abs(Math.sin(a)) * 18;
      const cx = topX + Math.sin(a) * len * 0.55;
      const cy = topY - 18;

      ctx.strokeStyle = i % 2 === 0 ? frondDark : frondLit;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(cx, cy, fx, fy);
      ctx.stroke();

      for (let p = 1; p <= 5; p++) {
        const t = p / 6;
        const px = (1 - t) * (1 - t) * topX + 2 * (1 - t) * t * cx + t * t * fx;
        const py = (1 - t) * (1 - t) * topY + 2 * (1 - t) * t * cy + t * t * fy;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.sin(a) * 4, py + 7.5);
        ctx.stroke();
      }
    }
  }

  // Tall papyrus culms with feathery umbels at base / bank
  for (let r = -2; r <= 2; r++) {
    const rx = r * 8 + (includePalm ? 22 : 0);
    const rh = 34 + hash(seed + r * 5.3) * 16;
    const tipX = rx + sway * 0.85 + r * 1.5;
    const tipY = -rh;

    ctx.strokeStyle = reedCol;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(rx, 2);
    ctx.quadraticCurveTo(rx + sway * 0.3, -rh * 0.5, tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = plumeCol;
    ctx.lineWidth = 1.1;
    for (let u = -3; u <= 3; u++) {
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX + u * 2.5, tipY - 6 + Math.abs(u) * 0.9);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawMediterraneanOliveCypress(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  seed: number,
  timeSec: number,
  light: BotanicalLight
) {
  const sway = Math.sin(timeSec * 0.58 + seed) * 1.3;
  const ink = Boolean(light.ink25D && light.atmosphereFade < 0.28);
  const barkDark = applyAtmosphere(ink ? '#4C331D' : '#3D3127', light);
  const barkLit = applyAtmosphere(lerpHex(ink ? '#7D5836' : '#695747', light.sunHighlight, 0.2), light);
  const leafDark = applyAtmosphere(ink ? '#3F6321' : '#394731', light);
  const leafMid = applyAtmosphere(ink ? '#688F30' : '#5F7050', light);
  const leafLit = applyAtmosphere(lerpHex(ink ? '#A7C841' : '#8B9B76', light.sunHighlight, 0.3), light);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  drawExposedRoots(ctx, barkDark, barkLit, 10, seed);
  drawBranch(ctx, 0, 2, -6, -42, 11, 6.2, barkDark, barkLit, light.sunDirX, seed + 1.4, ink);
  drawBranch(ctx, -6, -42, -26, -68, 5.5, 2.2, barkDark, barkLit, light.sunDirX, seed + 2.8, ink);
  drawBranch(ctx, -6, -42, 22, -66, 5.2, 2.2, barkDark, barkLit, light.sunDirX, seed + 4.1, ink);
  drawBranch(ctx, -6, -42, 2, -78, 4.8, 2.0, barkDark, barkLit, light.sunDirX, seed + 5.7, ink);

  drawLeafSprayCluster(ctx, -26, -70, 26, 15, leafDark, leafMid, leafLit, light.sunDirX, seed + 11, sway * 0.45, ink);
  drawLeafSprayCluster(ctx, 2, -82, 28, 16, leafDark, leafMid, leafLit, light.sunDirX, seed + 17, sway * 0.55, ink);
  drawLeafSprayCluster(ctx, 24, -68, 25, 14, leafDark, leafMid, leafLit, light.sunDirX, seed + 23, sway * 0.45, ink);
  ctx.restore();
}

export function drawExcavationSurveyMarkers(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  seed: number,
  light: BotanicalLight
) {
  const stakeDark = applyAtmosphere('#5C452C', light);
  const cordCol = applyAtmosphere('#DED8C6', light);
  const trenchSoil = applyAtmosphere('#4A4034', light);
  const h = hash(seed * 7.3);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Shallow rectilinear archaeological test pit depression
  ctx.fillStyle = trenchSoil;
  ctx.globalAlpha = 0.52;
  ctx.beginPath();
  ctx.roundRect(-52, -2, 104, 12, 3);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Wooden grid stakes + taut cotton survey grid cord
  const stakeXs = [-48, -14 + h * 6, 48];
  ctx.fillStyle = stakeDark;
  for (const sx of stakeXs) {
    ctx.fillRect(sx - 1.8, -24, 3.6, 26);
  }
  ctx.strokeStyle = cordCol;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(stakeXs[0], -18);
  ctx.lineTo(stakeXs[2], -18);
  ctx.moveTo(stakeXs[0], -10);
  ctx.lineTo(stakeXs[1], -10);
  ctx.stroke();

  ctx.restore();
}

