import {
  ActionMode,
  BiblicalCharacterId,
  GaitStyle,
  PropType,
  SupportingCharacterBehaviorConfig,
} from '../types/animation';
import { drawBiblicalCastFigure } from './characterRenderer';

export type SupportingCastBehaviorMap = Partial<
  Record<BiblicalCharacterId, SupportingCharacterBehaviorConfig>
>;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / Math.max(0.0001, e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function defaultPropForCharacter(
  charId: BiblicalCharacterId,
  fallbackProp: PropType = PropType.NONE
): PropType {
  if (charId === 'roman_soldier') return PropType.SPEAR;
  if (fallbackProp !== PropType.NONE) return fallbackProp;
  if (charId === 'pharisee') return PropType.SCROLL;
  if (charId === 'peter') return PropType.FISHING_NET;
  if (charId === 'martha' || charId === 'villager') return PropType.CLAY_JAR;
  return PropType.NONE;
}

function drawLivingCastMember(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  groundY: number,
  scale: number,
  charId: BiblicalCharacterId,
  timeSec: number,
  cfg: {
    startOffset: number;
    endOffset: number;
    restFacing: 1 | -1;
    restPose?: 'stand' | 'sit' | 'listen' | 'kneel';
    defaultAction?: ActionMode;
    defaultProp?: PropType;
    seed: number;
    cycleSec?: number;
  },
  override?: SupportingCharacterBehaviorConfig
) {
  const s = scale;
  const actionMode = override?.actionMode ?? cfg.defaultAction;
  const prop = override?.prop ?? defaultPropForCharacter(charId, cfg.defaultProp);
  const expression = override?.expression;

  const stayStationary =
    (cfg.restPose === 'sit' && !override?.actionMode) ||
    Math.abs(cfg.endOffset - cfg.startOffset) < 6;

  if (stayStationary) {
    drawBiblicalCastFigure(ctx, anchorX + cfg.startOffset * s, groundY, s, charId, {
      facing: cfg.restFacing,
      pose: cfg.restPose ?? 'listen',
      actionMode,
      prop,
      expression,
      timeSec,
      seed: cfg.seed,
    });
    return;
  }

  const cycleSec = cfg.cycleSec ?? (actionMode === ActionMode.RUN_JOURNEY ? 9.5 : 14.0);
  const loopIndex = Math.floor(Math.max(0, timeSec + cfg.seed * 2.3) / cycleSec);
  const u = (((timeSec + cfg.seed * 2.3) % cycleSec) + cycleSec) % cycleSec / cycleSec;

  const goFwd = smoothstep(0.28, 0.52, u);
  const goBack = smoothstep(0.76, 0.96, u);
  const posFrac = goFwd - goBack;
  const xOffset = cfg.startOffset + (cfg.endOffset - cfg.startOffset) * posFrac;
  const worldSpanPx = Math.abs(cfg.endOffset - cfg.startOffset) * s;

  const eps = 0.008;
  const uPrev = (u - eps + 1) % 1;
  const posFracPrev =
    smoothstep(0.28, 0.52, uPrev) - smoothstep(0.76, 0.96, uPrev);
  const speedNorm = Math.abs(posFrac - posFracPrev) / (eps * cycleSec);
  const movingWeight = clamp(speedNorm * 1.9, 0, 1);
  const isWalkingNow = movingWeight > 0.25;
  const totalLoopsDist = loopIndex * 2 * worldSpanPx;
  const currentLoopDist = (goFwd + goBack) * worldSpanPx;
  const totalTravelPx = totalLoopsDist + currentLoopDist;
  const stridePhase = totalTravelPx * 0.092 + cfg.seed * 1.4;

  const travelDir: 1 | -1 =
    posFrac >= posFracPrev
      ? cfg.endOffset >= cfg.startOffset
        ? 1
        : -1
      : cfg.endOffset >= cfg.startOffset
        ? -1
        : 1;
  const facing: 1 | -1 = isWalkingNow ? travelDir : cfg.restFacing;

  const inRestDwell = !isWalkingNow;
  const effectiveActionMode =
    actionMode ??
    (inRestDwell && cfg.restPose === 'kneel'
      ? ActionMode.COLLECT_WATER
      : inRestDwell && cfg.restPose === 'sit'
        ? ActionMode.SIT_ROCK
        : ActionMode.WALK_LOOK_AROUND);

  const stopBlend = clamp(1 - movingWeight, 0, 1);

  drawBiblicalCastFigure(ctx, anchorX + xOffset * s, groundY, s, charId, {
    facing,
    pose: isWalkingNow ? 'walk' : (cfg.restPose ?? 'listen'),
    actionMode: override?.actionMode ? override.actionMode : effectiveActionMode,
    prop,
    expression,
    gait: GaitStyle.NATURAL,
    walkSpeed: override?.actionMode === ActionMode.RUN_JOURNEY ? 1.25 : 0.9,
    timeSec,
    seed: cfg.seed,
    stopBlend: override?.actionMode ? undefined : stopBlend,
    stridePhase: override?.actionMode ? undefined : stridePhase,
    faceViewerBlend: isWalkingNow ? 0.05 : undefined,
  });
}

function drawStoneBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline = '#15110E',
  lineW = 2.0,
  depthSideW = 0,
  sideShade = '#C9B189'
) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = outline;
  ctx.lineWidth = lineW;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 3);
  ctx.fill();

  // 2.5D sunlit top rim highlight
  ctx.fillStyle = 'rgba(255, 249, 232, 0.34)';
  ctx.fillRect(x + 2, y + 2, Math.max(0, w - 4), Math.min(6, h * 0.22));

  // Optional 2.5D shaded side facade for genuine perspective volume
  if (depthSideW > 2) {
    ctx.fillStyle = sideShade;
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w + depthSideW, y + Math.min(10, h * 0.14));
    ctx.lineTo(x + w + depthSideW, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 3);
  ctx.stroke();

  // Subtle ashlar stone masonry lines
  ctx.strokeStyle = 'rgba(21, 17, 14, 0.16)';
  ctx.lineWidth = 1.1;
  const rows = Math.max(2, Math.floor(h / 22));
  for (let r = 1; r < rows; r++) {
    const ry = y + (r * h) / rows;
    ctx.beginPath();
    ctx.moveTo(x + 3, ry);
    ctx.lineTo(x + w - 3, ry);
    ctx.stroke();
  }
}

function drawMenorahEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  s: number,
  color = '#D4AF37',
  outline = '#15110E'
) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(s, s);
  ctx.strokeStyle = outline;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(6, 0);
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -18);
  ctx.stroke();
  for (const r of [5, 9, 13]) {
    ctx.beginPath();
    ctx.arc(0, -18 + r * 0.52, r, 0, Math.PI, false);
    ctx.stroke();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -18);
  ctx.stroke();
  for (const r of [5, 9, 13]) {
    ctx.beginPath();
    ctx.arc(0, -18 + r * 0.52, r, 0, Math.PI, false);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMediterraneanCypressTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  s: number,
  tint: 'green' | 'dark' = 'green'
) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(s, s);
  ctx.fillStyle = '#5B3D24';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 1.8;
  ctx.fillRect(-4, -34, 8, 34);
  ctx.strokeRect(-4, -34, 8, 34);

  ctx.fillStyle = tint === 'dark' ? '#365627' : '#436B2A';
  ctx.beginPath();
  ctx.moveTo(0, -158);
  ctx.bezierCurveTo(18, -124, 22, -62, 13, -24);
  ctx.quadraticCurveTo(0, -18, -13, -24);
  ctx.bezierCurveTo(-22, -62, -18, -124, 0, -158);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = tint === 'dark' ? '#4C7434' : '#5E8E39';
  ctx.beginPath();
  ctx.moveTo(0, -150);
  ctx.bezierCurveTo(11, -118, 12, -65, 5, -26);
  ctx.quadraticCurveTo(-4, -65, 0, -150);
  ctx.fill();
  ctx.restore();
}

function drawBiblicalDatePalm(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  s: number,
  lean = 12,
  timeSec = 0
) {
  const sway = Math.sin(timeSec * 0.9 + x * 0.01) * 3;
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(s, s);
  const topX = lean + sway * 0.4;
  const topY = -142;

  ctx.fillStyle = '#7A5230';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-7, 0);
  ctx.quadraticCurveTo(lean * 0.4 - 4, -70, topX - 3.5, topY);
  ctx.lineTo(topX + 3.5, topY);
  ctx.quadraticCurveTo(lean * 0.4 + 5, -70, 7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const angles = [-2.4, -1.75, -1.0, -0.25, 0.45, 1.15, 1.9];
  for (let i = 0; i < angles.length; i++) {
    const a = angles[i];
    const len = 46 + (i % 2) * 8;
    const fx = topX + Math.sin(a) * len + sway * 0.5;
    const fy = topY - Math.cos(a) * len * 0.36 + Math.abs(Math.sin(a)) * 22;
    ctx.fillStyle = i % 2 === 0 ? '#5E8A2E' : '#7CA83B';
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(topX + Math.sin(a) * len * 0.55, topY - 22, fx, fy);
    ctx.quadraticCurveTo(topX + Math.sin(a) * len * 0.45, topY - 6, topX, topY);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawClayAmphora(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number
) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#B96B42';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-6, -24);
  ctx.lineTo(6, -24);
  ctx.lineTo(4.5, -17);
  ctx.bezierCurveTo(13, -12, 13, 0, 6, 0);
  ctx.lineTo(-6, 0);
  ctx.bezierCurveTo(-13, 0, -13, -12, -4.5, -17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#9E532E';
  ctx.beginPath();
  ctx.ellipse(0, -24, 6.5, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawStoneWell(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number
) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);

  ctx.strokeStyle = '#5B3A1E';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-26, -26);
  ctx.lineTo(-26, -78);
  ctx.lineTo(26, -78);
  ctx.lineTo(26, -26);
  ctx.stroke();

  ctx.fillStyle = '#8C6239';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(-36, -76);
  ctx.lineTo(0, -96);
  ctx.lineTo(36, -76);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawStoneBlock(ctx, -30, -30, 60, 30, '#CFC0A3');
  ctx.fillStyle = '#25394D';
  ctx.beginPath();
  ctx.ellipse(0, -30, 27, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 2.0;
  ctx.stroke();

  ctx.restore();
}

function drawNeighborhoodSynagogueBuilding(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  s: number,
  stoneMain: string,
  stoneTrim: string,
  sideShade: string
) {
  // Monumental 1st-century Galilean Synagogue elevation (dressed limestone facade + pediment + Menorah lintel)
  drawStoneBlock(ctx, x - 86 * s, groundY - 156 * s, 172 * s, 156 * s, stoneMain, '#15110E', 2.1, 24 * s, sideShade);

  // Classical stone entablature cornice & carved triangular pediment gable
  drawStoneBlock(ctx, x - 94 * s, groundY - 170 * s, 188 * s, 16 * s, stoneTrim, '#15110E', 2.0, 18 * s, sideShade);
  ctx.fillStyle = stoneMain;
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(x - 94 * s, groundY - 170 * s);
  ctx.lineTo(x, groundY - 210 * s);
  ctx.lineTo(x + 94 * s, groundY - 170 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Carved Menorah stone emblem centered in pediment
  drawMenorahEmblem(ctx, x, groundY - 176 * s, s * 0.95, '#B4882E', '#15110E');

  // Four Corinthian limestone pilasters framing the triple portals
  for (const px of [-72, -38, 38, 72]) {
    drawStoneBlock(ctx, x + (px - 7) * s, groundY - 156 * s, 14 * s, 146 * s, '#FBF4E4', '#15110E', 1.8);
    drawStoneBlock(ctx, x + (px - 10) * s, groundY - 158 * s, 20 * s, 10 * s, '#DEC79D', '#15110E', 1.6);
  }

  // Stepped synagogue threshold
  drawStoneBlock(ctx, x - 44 * s, groundY - 12 * s, 88 * s, 12 * s, stoneTrim);

  // Grand arched cedar sanctuary portal with warm golden Torah-lamp glow inside
  ctx.fillStyle = '#3B2313';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x - 24 * s, groundY - 12 * s);
  ctx.lineTo(x - 24 * s, groundY - 82 * s);
  ctx.arc(x, groundY - 82 * s, 24 * s, Math.PI, 0, false);
  ctx.lineTo(x + 24 * s, groundY - 12 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm sanctuary oil lamp glow peeking above portal
  const lampGlow = ctx.createRadialGradient(x, groundY - 76 * s, 2, x, groundY - 76 * s, 26 * s);
  lampGlow.addColorStop(0, 'rgba(253, 224, 71, 0.72)');
  lampGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath();
  ctx.arc(x, groundY - 76 * s, 26 * s, 0, Math.PI * 2);
  ctx.fill();

  // Carved stone lintel wreath over portal
  ctx.fillStyle = '#D4AF37';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x, groundY - 118 * s, 9 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

/**
 * First-Century Judean & Galilean Villages & Neighborhood Synagogues:
 * Nazareth (Limestone homes + Carpenter Workshop + Synagogue),
 * Capernaum (Volcanic Basalt Masonry + Lakeside Synagogue + Fish-Net Courtyard),
 * Bethany (Hillside Domed Guest Compound + Clay Tabun Oven + Pergola)
 */
export function drawBiblicalVillageWorld(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  variant: 'nazareth' | 'capernaum' | 'bethany',
  timeSec: number,
  supportingCast: BiblicalCharacterId[] = ['peter', 'john', 'villager'],
  castConfigs?: SupportingCastBehaviorMap,
  seed = 0
) {
  ctx.save();
  const s = scale;
  const layoutFlip = Math.floor(Math.abs(seed)) % 2 === 1;

  // Authentic stone palettes: Capernaum features black volcanic basalt masonry paired with white limestone Synagogue
  const houseMain = variant === 'capernaum' ? '#706B63' : variant === 'bethany' ? '#E9D5B3' : '#F2E1C4';
  const houseShadow = variant === 'capernaum' ? '#524F49' : '#C9B189';
  const houseTrim = variant === 'capernaum' ? '#8B857B' : '#DEC7A2';

  // Iconic Mediterranean Cypress & Date Palm framing the first-century town skyline
  drawMediterraneanCypressTree(ctx, x + (layoutFlip ? -235 : 255) * s, groundY, s * 0.92);
  drawBiblicalDatePalm(ctx, x + (layoutFlip ? 245 : -220) * s, groundY, s * 0.88, layoutFlip ? 14 : -14, timeSec);

  // Lush olive courtyard canopy clusters behind stone homes
  const shrubClusters: Array<[number, number, number, number, string]> = [
    [x + 195 * s, groundY - 122 * s, 38 * s, 24 * s, '#5B8328'],
    [x + 225 * s, groundY - 108 * s, 32 * s, 21 * s, '#7BA337'],
    [x - 165 * s, groundY - 62 * s, 26 * s, 18 * s, '#5B8328'],
  ];
  for (const [ox, oy, rx, ry, col] of shrubClusters) {
    ctx.fillStyle = col;
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(ox, oy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Neighborhood Galilean Synagogue anchors the town skyline (never just plain boxes!)
  const synX = layoutFlip ? x + 158 * s : x - 154 * s;
  drawNeighborhoodSynagogueBuilding(
    ctx,
    synX,
    groundY,
    s * 0.76,
    '#F5EAD6',
    '#E0CEAE',
    '#CBB794'
  );

  // Main courtyard house / workshop shifted cleanly beside Synagogue
  const houseX = layoutFlip ? x - 134 * s : x + 64 * s;
  drawStoneBlock(ctx, houseX - 58 * s, groundY - 118 * s, 146 * s, 118 * s, houseMain, '#15110E', 2.0, 22 * s, houseShadow);
  drawStoneBlock(ctx, houseX - 64 * s, groundY - 130 * s, 158 * s, 14 * s, houseTrim, '#15110E', 2.0, 16 * s, houseShadow);

  if (variant === 'bethany') {
    // Authentic Judean whitewashed limestone roof dome cupola
    ctx.fillStyle = '#E8D9BE';
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(houseX + 14 * s, groundY - 130 * s, 38 * s, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Timber roof pergola beam shade
    ctx.fillStyle = '#6D4525';
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 1.8;
    ctx.fillRect(houseX - 52 * s, groundY - 148 * s, 128 * s, 6 * s);
    ctx.strokeRect(houseX - 52 * s, groundY - 148 * s, 128 * s, 6 * s);
    for (const px of [-44, 66]) {
      ctx.fillRect(houseX + px * s, groundY - 144 * s, 7 * s, 16 * s);
      ctx.strokeRect(houseX + px * s, groundY - 144 * s, 7 * s, 16 * s);
    }
  }

  // Arched wooden doorway with 2.5D recessed shadow jamb
  ctx.fillStyle = '#4B2D17';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(houseX - 30 * s, groundY);
  ctx.lineTo(houseX - 30 * s, groundY - 54 * s);
  ctx.arc(houseX - 10 * s, groundY - 54 * s, 20 * s, Math.PI, 0, false);
  ctx.lineTo(houseX + 10 * s, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm interior lantern glow through window slit
  ctx.fillStyle = '#4E341F';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(houseX + 26 * s, groundY - 86 * s, 24 * s, 28 * s, 5 * s);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(253, 211, 77, 0.56)';
  ctx.fillRect(houseX + 30 * s, groundY - 80 * s, 16 * s, 18 * s);

  // External stone stairway up to flat terrace roof
  for (let step = 0; step < 5; step++) {
    const sw = (20 + step * 9) * s;
    const sy = groundY - (step + 1) * 17 * s;
    drawStoneBlock(ctx, houseX + 86 * s, sy, sw, 17 * s, houseTrim);
  }

  // Variant-specific biblical artisan detail (Carpenter bench / Fish drying rack / Marketplace awning)
  if (variant === 'nazareth') {
    // Carpenter timber workbench & cedar planks beside courtyard
    const benchX = layoutFlip ? houseX - 118 * s : houseX + 124 * s;
    ctx.fillStyle = '#85552E';
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 1.9;
    ctx.fillRect(benchX, groundY - 30 * s, 56 * s, 7 * s);
    ctx.strokeRect(benchX, groundY - 30 * s, 56 * s, 7 * s);
    ctx.fillRect(benchX + 6 * s, groundY - 23 * s, 6 * s, 23 * s);
    ctx.strokeRect(benchX + 6 * s, groundY - 23 * s, 6 * s, 23 * s);
    ctx.fillRect(benchX + 44 * s, groundY - 23 * s, 6 * s, 23 * s);
    ctx.strokeRect(benchX + 44 * s, groundY - 23 * s, 6 * s, 23 * s);
    // Leaning cedar plank
    ctx.beginPath();
    ctx.moveTo(benchX + 62 * s, groundY);
    ctx.lineTo(benchX + 82 * s, groundY - 46 * s);
    ctx.lineTo(benchX + 90 * s, groundY - 43 * s);
    ctx.lineTo(benchX + 70 * s, groundY);
    ctx.closePath();
    ctx.fillStyle = '#A87444';
    ctx.fill();
    ctx.stroke();
  } else {
    // Woven Galilean market awning & terrace wall
    ctx.fillStyle = variant === 'capernaum' ? '#3B5C7A' : '#A94B34';
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(houseX + 94 * s, groundY - 60 * s);
    ctx.lineTo(houseX + 150 * s, groundY - 72 * s);
    ctx.lineTo(houseX + 150 * s, groundY - 52 * s);
    ctx.lineTo(houseX + 94 * s, groundY - 46 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Foreground dry-stone Galilean courtyard well & clay amphorae
  const wellX = layoutFlip ? x + 28 * s : x - 36 * s;
  drawStoneWell(ctx, wellX, groundY, s * 0.84);
  drawClayAmphora(ctx, synX - 72 * s, groundY, s);
  drawClayAmphora(ctx, synX - 86 * s, groundY, s * 0.82);

  // Living supporting cast around courtyard
  const c0 = supportingCast[0] ?? 'peter';
  const c1 = supportingCast[1] ?? 'villager';
  drawLivingCastMember(
    ctx,
    x,
    groundY,
    s * 0.88,
    c0,
    timeSec,
    {
      startOffset: -64,
      endOffset: 10,
      restFacing: 1,
      restPose: 'listen',
      seed: 1.2 + seed,
    },
    castConfigs?.[c0]
  );
  drawLivingCastMember(
    ctx,
    x,
    groundY,
    s * 0.86,
    c1,
    timeSec,
    {
      startOffset: 162,
      endOffset: 88,
      restFacing: -1,
      restPose: 'stand',
      defaultProp: c1 === 'villager' || c1 === 'martha' ? PropType.CLAY_JAR : PropType.NONE,
      seed: 2.8 + seed,
    },
    castConfigs?.[c1]
  );

  ctx.restore();
}

/**
 * Jerusalem & Second Temple Courts (Herodian Retaining Wall, Antonia Fortress, Royal Stoa & Sanctuary)
 */
export function drawSecondTempleJerusalemWorld(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  timeSec: number,
  supportingCast: BiblicalCharacterId[] = ['pharisee', 'roman_soldier', 'peter'],
  castConfigs?: SupportingCastBehaviorMap
) {
  ctx.save();
  const s = scale;

  // Flanking Antonia Fortress battlemented stone tower on left flank
  drawStoneBlock(ctx, x - 258 * s, groundY - 230 * s, 72 * s, 230 * s, '#D8C7A8', '#15110E', 2.0, 14 * s);
  for (let b = 0; b < 3; b++) {
    drawStoneBlock(ctx, x + (-258 + b * 24) * s, groundY - 246 * s, 18 * s, 16 * s, '#E2D4BA');
  }
  // Roman crimson eagle standard & vexillum banner on Antonia Fortress
  ctx.fillStyle = '#991B1B';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.roundRect(x - 236 * s, groundY - 196 * s, 26 * s, 52 * s, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#D4AF37';
  ctx.beginPath();
  ctx.arc(x - 223 * s, groundY - 178 * s, 6 * s, 0, Math.PI * 2);
  ctx.fill();

  // Tall Jerusalem cypresses flanking Temple precinct
  drawMediterraneanCypressTree(ctx, x + 236 * s, groundY, s * 0.96, 'dark');
  drawBiblicalDatePalm(ctx, x + 206 * s, groundY, s * 0.85, 10, timeSec);

  // Monumental Herodian Ashlar Temple Mount retaining wall & marble 15-step podium
  drawStoneBlock(ctx, x - 200 * s, groundY - 28 * s, 400 * s, 28 * s, '#DED1B8', '#15110E', 2.1, 18 * s);
  drawStoneBlock(ctx, x - 182 * s, groundY - 48 * s, 364 * s, 20 * s, '#EAE0CB', '#15110E', 2.0);
  // Central staircase treads
  for (let st = 0; st < 4; st++) {
    drawStoneBlock(
      ctx,
      x - (68 - st * 8) * s,
      groundY - (12 + st * 9) * s,
      (136 - st * 16) * s,
      10 * s,
      '#F2E9D8',
      '#15110E',
      1.6
    );
  }

  // Royal Stoa double colonnade wings + towering Inner Sanctuary core
  drawStoneBlock(ctx, x - 172 * s, groundY - 172 * s, 344 * s, 124 * s, '#EDE2CE', '#15110E', 2.0, 16 * s);
  drawStoneBlock(ctx, x - 92 * s, groundY - 246 * s, 184 * s, 198 * s, '#FBF4E6', '#15110E', 2.2, 14 * s);

  // Gold-trimmed Second Temple cornice & classical triangular pediment
  ctx.fillStyle = '#D4AF37';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.roundRect(x - 102 * s, groundY - 260 * s, 204 * s, 16 * s, 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F7EEDB';
  ctx.beginPath();
  ctx.moveTo(x - 104 * s, groundY - 260 * s);
  ctx.lineTo(x, groundY - 294 * s);
  ctx.lineTo(x + 104 * s, groundY - 260 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tall fluted white-gold Corinthian pillars across sanctuary & Royal Stoa
  const pillarXs = [-148, -112, -74, -48, 48, 74, 112, 148];
  for (const px of pillarXs) {
    const isInner = Math.abs(px) < 90;
    const h = isInner ? 196 : 122;
    drawStoneBlock(ctx, x + (px - 9) * s, groundY - (48 + h) * s, 18 * s, h * s, '#FAF4E7', '#15110E', 1.7);
    drawStoneBlock(ctx, x + (px - 12) * s, groundY - (50 + h) * s, 24 * s, 11 * s, '#D4AF37', '#15110E', 1.5);
  }

  // Grand gilded Nicanor Sanctuary Gate
  ctx.fillStyle = '#4B2E18';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x - 36 * s, groundY - 48 * s);
  ctx.lineTo(x - 36 * s, groundY - 156 * s);
  ctx.arc(x, groundY - 156 * s, 36 * s, Math.PI, 0, false);
  ctx.lineTo(x + 36 * s, groundY - 48 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing Seven-Branched Golden Menorah inside Temple sanctuary
  const sanctuaryGlow = ctx.createRadialGradient(x, groundY - 110 * s, 4, x, groundY - 110 * s, 46 * s);
  sanctuaryGlow.addColorStop(0, 'rgba(253, 224, 71, 0.56)');
  sanctuaryGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = sanctuaryGlow;
  ctx.beginPath();
  ctx.arc(x, groundY - 110 * s, 46 * s, 0, Math.PI * 2);
  ctx.fill();
  drawMenorahEmblem(ctx, x, groundY - 82 * s, s * 1.45, '#FACC15', '#15110E');

  const t0 = supportingCast[0] ?? 'pharisee';
  const t1 = supportingCast[1] ?? 'roman_soldier';
  drawLivingCastMember(
    ctx,
    x,
    groundY,
    s * 0.9,
    t0,
    timeSec,
    {
      startOffset: -125,
      endOffset: -58,
      restFacing: 1,
      restPose: 'listen',
      defaultProp: t0 === 'pharisee' ? PropType.SCROLL : PropType.NONE,
      seed: 0.9,
    },
    castConfigs?.[t0]
  );
  drawLivingCastMember(
    ctx,
    x,
    groundY,
    s * 0.92,
    t1,
    timeSec,
    {
      startOffset: 132,
      endOffset: 54,
      restFacing: -1,
      restPose: 'stand',
      defaultProp: t1 === 'roman_soldier' ? PropType.SPEAR : PropType.NONE,
      seed: 2.1,
    },
    castConfigs?.[t1]
  );

  ctx.restore();
}

/**
 * Sea of Galilee Fishing Harbor, Twin Boats, Drying Nets & Capernaum Shore
 */
export function drawGalileeShoresWorld(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  timeSec: number,
  supportingCast: BiblicalCharacterId[] = ['peter', 'john'],
  castConfigs?: SupportingCastBehaviorMap
) {
  ctx.save();
  const s = scale;
  const rock = Math.sin(timeSec * 1.45) * 0.025;

  // Distant Capernaum basalt quay wall & moored second boat on horizon water
  drawStoneBlock(ctx, x - 210 * s, groundY - 46 * s, 95 * s, 46 * s, '#6E685F', '#15110E', 1.8, 12 * s, '#524D46');
  ctx.save();
  ctx.translate(x + 215 * s, groundY - 38 * s);
  ctx.rotate(-rock * 0.7);
  ctx.fillStyle = '#6A4121';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-36 * s, -6 * s);
  ctx.quadraticCurveTo(0, -1 * s, 36 * s, -8 * s);
  ctx.quadraticCurveTo(26 * s, 8 * s, -26 * s, 8 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Wooden lakeside pier pilings
  ctx.fillStyle = '#6D4525';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 2.0;
  for (const px of [-125, -75, -25]) {
    ctx.fillRect(x + px * s, groundY - 32 * s, 10 * s, 42 * s);
    ctx.strokeRect(x + px * s, groundY - 32 * s, 10 * s, 42 * s);
  }
  ctx.fillStyle = '#855630';
  ctx.fillRect(x - 140 * s, groundY - 34 * s, 130 * s, 10 * s);
  ctx.strokeRect(x - 140 * s, groundY - 34 * s, 130 * s, 10 * s);

  // Foreground woven fish baskets & amphora on stone quay
  drawClayAmphora(ctx, x - 180 * s, groundY, s * 0.9);
  ctx.fillStyle = '#B78E54';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(x - 165 * s, groundY - 22 * s, 24 * s, 22 * s, 5 * s);
  ctx.fill();
  ctx.stroke();

  // First-century wooden Galilee fishing boat floating gently on cerulean shoreline water
  ctx.save();
  ctx.translate(x + 92 * s, groundY - 22 * s);
  ctx.fillStyle = 'rgba(18, 66, 120, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 15 * s, 88 * s, 9 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(235, 248, 255, 0.45)';
  ctx.fillRect(-52 * s, 18 * s, 104 * s, 2.2 * s);

  ctx.rotate(rock);
  ctx.fillStyle = '#4B2C16';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-98 * s, -22 * s);
  ctx.quadraticCurveTo(0, -30 * s, 96 * s, -28 * s);
  ctx.quadraticCurveTo(0, -14 * s, -98 * s, -22 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const hullGrad = ctx.createLinearGradient(0, -24 * s, 0, 14 * s);
  hullGrad.addColorStop(0, '#9E683B');
  hullGrad.addColorStop(0.55, '#7C4D29');
  hullGrad.addColorStop(1, '#58341A');
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(-98 * s, -22 * s);
  ctx.quadraticCurveTo(0, -14 * s, 96 * s, -28 * s);
  ctx.quadraticCurveTo(80 * s, 10 * s, 46 * s, 13 * s);
  ctx.lineTo(-56 * s, 13 * s);
  ctx.quadraticCurveTo(-88 * s, 8 * s, -98 * s, -22 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(21, 17, 14, 0.42)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-88 * s, -9 * s);
  ctx.quadraticCurveTo(0, -3 * s, 85 * s, -12 * s);
  ctx.moveTo(-74 * s, 2 * s);
  ctx.quadraticCurveTo(0, 6 * s, 68 * s, 1 * s);
  ctx.stroke();

  ctx.fillStyle = '#6A3F1F';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 2.0;
  ctx.fillRect(-5 * s, -132 * s, 7 * s, 114 * s);
  ctx.strokeRect(-5 * s, -132 * s, 7 * s, 114 * s);

  ctx.lineWidth = 4.5 * clamp(s, 0.75, 1.3);
  ctx.strokeStyle = '#5C371B';
  ctx.beginPath();
  ctx.moveTo(-58 * s, -122 * s);
  ctx.lineTo(64 * s, -88 * s);
  ctx.stroke();

  ctx.fillStyle = '#F5EAD2';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(-52 * s, -118 * s);
  ctx.lineTo(58 * s, -88 * s);
  ctx.quadraticCurveTo(64 * s, -48 * s, 46 * s, -34 * s);
  ctx.quadraticCurveTo(0, -40 * s, -24 * s, -42 * s);
  ctx.quadraticCurveTo(-46 * s, -80 * s, -52 * s, -118 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(182, 149, 102, 0.28)';
  ctx.beginPath();
  ctx.moveTo(-24 * s, -42 * s);
  ctx.quadraticCurveTo(0, -40 * s, 46 * s, -34 * s);
  ctx.quadraticCurveTo(22 * s, -55 * s, -18 * s, -72 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(62, 38, 20, 0.72)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-2 * s, -128 * s);
  ctx.lineTo(-92 * s, -22 * s);
  ctx.moveTo(-2 * s, -128 * s);
  ctx.lineTo(90 * s, -28 * s);
  ctx.stroke();
  ctx.restore();

  // Hanging woven fishing net on drying stakes
  ctx.strokeStyle = '#5B391E';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(x - 135 * s, groundY);
  ctx.lineTo(x - 135 * s, groundY - 76 * s);
  ctx.moveTo(x - 65 * s, groundY);
  ctx.lineTo(x - 65 * s, groundY - 72 * s);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(182, 160, 122, 0.85)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i <= 5; i++) {
    const nx = x + (-135 + i * 14) * s;
    ctx.moveTo(nx, groundY - 72 * s);
    ctx.quadraticCurveTo(nx + 4 * s, groundY - 40 * s, nx - 2 * s, groundY - 22 * s);
  }
  ctx.stroke();

  const g0 = supportingCast[0] ?? 'peter';
  const g1 = supportingCast[1] ?? 'john';
  drawLivingCastMember(
    ctx,
    x,
    groundY,
    s * 0.9,
    g0,
    timeSec,
    {
      startOffset: -116,
      endOffset: -42,
      restFacing: 1,
      restPose: 'listen',
      defaultProp: g0 === 'peter' ? PropType.FISHING_NET : PropType.NONE,
      seed: 1.5,
    },
    castConfigs?.[g0]
  );
  drawLivingCastMember(
    ctx,
    x,
    groundY,
    s * 0.87,
    g1,
    timeSec,
    {
      startOffset: -26,
      endOffset: -86,
      restFacing: -1,
      restPose: 'stand',
      seed: 3.1,
    },
    castConfigs?.[g1]
  );

  ctx.restore();
}

/**
 * Dedicated Jordan River Baptismal Ford, Papyrus Reeds, Date Palms & Distant Jericho Watchtower
 */
export function drawJordanRiverWorld(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  timeSec: number,
  supportingCast: BiblicalCharacterId[] = ['john', 'disciple'],
  castConfigs?: SupportingCastBehaviorMap
) {
  ctx.save();
  const s = scale;
  const sway = Math.sin(timeSec * 1.8) * 3.5 * s;

  // Distant Jericho mudbrick oasis watchtower & palms across Jordan Valley
  drawStoneBlock(ctx, x - 210 * s, groundY - 120 * s, 46 * s, 82 * s, '#D2B48C', '#15110E', 1.6, 8 * s, '#B3936B');
  drawBiblicalDatePalm(ctx, x - 165 * s, groundY - 38 * s, s * 0.72, 11, timeSec);
  drawBiblicalDatePalm(ctx, x + 178 * s, groundY - 12 * s, s * 0.92, -10, timeSec);

  // Limestone riverbank ford & stepping stones into shimmering Jordan shallows
  ctx.fillStyle = '#3898C8';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(x + 70 * s, groundY - 14 * s, 138 * s, 26 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Animated flowing Jordan ripples
  ctx.strokeStyle = 'rgba(230, 248, 255, 0.55)';
  ctx.lineWidth = 1.6;
  for (let r = -1; r <= 1; r++) {
    const rx = x + 68 * s + Math.sin(timeSec * 2.1 + r * 1.4) * 10 * s;
    const ry = groundY - 14 * s + r * 8 * s;
    ctx.beginPath();
    ctx.moveTo(rx - 32 * s, ry);
    ctx.lineTo(rx + 32 * s, ry);
    ctx.stroke();
  }

  // Smooth river ford stepping boulders
  for (const [bx, by, rw] of [
    [-25, -4, 24],
    [12, -10, 22],
    [48, -14, 20],
  ]) {
    ctx.fillStyle = '#C7B89E';
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(x + bx * s, groundY + by * s, rw * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Swaying tall Jordan papyrus reeds & river rushes framing both banks
  const reedSpots = [-138, -118, 160, 182];
  for (const rx of reedSpots) {
    for (let k = -2; k <= 2; k++) {
      const bx = x + (rx + k * 7) * s;
      const tipX = bx + sway + k * 3 * s;
      const tipY = groundY - (56 + Math.abs(k) * 8) * s;
      ctx.strokeStyle = '#4B7428';
      ctx.lineWidth = 2.2 * clamp(s, 0.7, 1.3);
      ctx.beginPath();
      ctx.moveTo(bx, groundY);
      ctx.quadraticCurveTo(bx + sway * 0.4, groundY - 30 * s, tipX, tipY);
      ctx.stroke();

      // Papyrus umbel tuft
      ctx.fillStyle = '#7AA63C';
      ctx.strokeStyle = '#15110E';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(tipX, tipY, 4.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  drawClayAmphora(ctx, x - 92 * s, groundY, s * 0.9);

  const j0 = supportingCast[0] ?? 'john';
  const j1 = supportingCast[1] ?? 'disciple';
  drawLivingCastMember(
    ctx,
    x,
    groundY,
    s * 0.9,
    j0,
    timeSec,
    {
      startOffset: -94,
      endOffset: -36,
      restFacing: 1,
      restPose: 'listen',
      defaultProp: PropType.SHEPHERD_STAFF,
      seed: 1.7,
    },
    castConfigs?.[j0]
  );
  drawLivingCastMember(
    ctx,
    x,
    groundY,
    s * 0.88,
    j1,
    timeSec,
    {
      startOffset: 122,
      endOffset: 58,
      restFacing: -1,
      restPose: 'kneel',
      seed: 3.4,
    },
    castConfigs?.[j1]
  );

  ctx.restore();
}

/**
 * First-Century Synagogue Sanctuary (Capernaum/Gamla architecture) OR Jerusalem Upper Room
 */
export function drawUpperRoomAndSynagogueWorld(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  mode: 'upper_room' | 'synagogue',
  timeSec: number,
  supportingCast: BiblicalCharacterId[] = ['peter', 'john', 'judas'],
  castConfigs?: SupportingCastBehaviorMap
) {
  ctx.save();
  const s = scale;
  const flicker = 0.85 + Math.sin(timeSec * 9.2) * 0.15;

  if (mode === 'synagogue') {
    // Stepped stone foundation podium & mosaic floor terrace
    drawStoneBlock(ctx, x - 245 * s, groundY - 14 * s, 490 * s, 14 * s, '#D8C7A8');

    // Grand dressed Galilee limestone sanctuary walls
    drawStoneBlock(ctx, x - 226 * s, groundY - 226 * s, 452 * s, 212 * s, '#EFE3CC', '#15110E', 2.2, 22 * s, '#CBB794');

    // Classical Synagogue Entablature Cornice & Triangular Pediment Gable with Menorah Stone Relief
    drawStoneBlock(ctx, x - 236 * s, groundY - 244 * s, 472 * s, 18 * s, '#DFCCA8');
    ctx.fillStyle = '#F5EAD6';
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x - 236 * s, groundY - 244 * s);
    ctx.lineTo(x, groundY - 294 * s);
    ctx.lineTo(x + 236 * s, groundY - 244 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Carved Menorah & rosette stone frieze inside pediment
    drawMenorahEmblem(ctx, x, groundY - 252 * s, s * 1.25, '#C49432', '#15110E');

    // Four fluted Corinthian limestone columns framing the cutaway nave
    for (const px of [-196, -118, 118, 196]) {
      drawStoneBlock(ctx, x + (px - 10) * s, groundY - 224 * s, 20 * s, 210 * s, '#FBF5E8', '#15110E', 1.8);
      drawStoneBlock(ctx, x + (px - 14) * s, groundY - 226 * s, 28 * s, 12 * s, '#D4AF37', '#15110E', 1.6);
    }

    // Tiered stone congregational benches along left & right walls (Gamla/Magdala style)
    for (const side of [-1, 1]) {
      const bx = side < 0 ? x - 184 * s : x + 124 * s;
      drawStoneBlock(ctx, bx, groundY - 34 * s, 60 * s, 20 * s, '#D6C4A3');
      drawStoneBlock(ctx, bx + (side < 0 ? 0 : 12 * s), groundY - 52 * s, 48 * s, 18 * s, '#E2D2B4');
    }

    // Ornate Aron Kodesh (Torah Ark) centered on Jerusalem wall with columns, parochet curtain & Torah scrolls
    drawStoneBlock(ctx, x - 54 * s, groundY - 156 * s, 108 * s, 142 * s, '#B38E58', '#15110E', 2.1);
    drawStoneBlock(ctx, x - 60 * s, groundY - 170 * s, 120 * s, 14 * s, '#D4AF37', '#15110E', 1.8);
    // Crimson/royal-blue embroidered parochet Torah Ark niche
    ctx.fillStyle = '#1E3A8A';
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 2.0;
    ctx.fillRect(x - 32 * s, groundY - 142 * s, 64 * s, 88 * s);
    ctx.strokeRect(x - 32 * s, groundY - 142 * s, 64 * s, 88 * s);

    // Twin Torah Scrolls with golden Rimonim finials inside Ark
    for (const sx of [-13, 13]) {
      ctx.fillStyle = '#F7EEDB';
      ctx.fillRect(x + (sx - 7) * s, groundY - 130 * s, 14 * s, 56 * s);
      ctx.strokeRect(x + (sx - 7) * s, groundY - 130 * s, 14 * s, 56 * s);
      ctx.fillStyle = '#8B2635';
      ctx.fillRect(x + (sx - 7) * s, groundY - 114 * s, 14 * s, 24 * s);
      ctx.fillStyle = '#D4AF37';
      ctx.beginPath();
      ctx.arc(x + sx * s, groundY - 135 * s, 4.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Raised wooden/stone Bimah reading lectern in front of Ark with unrolled Isaiah scroll
    drawStoneBlock(ctx, x - 26 * s, groundY - 54 * s, 52 * s, 40 * s, '#8C6239');
    ctx.fillStyle = '#F5EAD0';
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x - 20 * s, groundY - 66 * s, 40 * s, 14 * s, 3 * s);
    ctx.fill();
    ctx.stroke();

    // Hanging bronze sanctuary oil lamps casting warm golden light pools
    for (const lx of [-82, 0, 82]) {
      ctx.strokeStyle = '#4B2E19';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + lx * s, groundY - 224 * s);
      ctx.lineTo(x + lx * s, groundY - 178 * s);
      ctx.stroke();
      const lg = ctx.createRadialGradient(x + lx * s, groundY - 174 * s, 2, x + lx * s, groundY - 174 * s, 44 * s * flicker);
      lg.addColorStop(0, 'rgba(253, 224, 71, 0.52)');
      lg.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(x + lx * s, groundY - 174 * s, 44 * s * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#B87B3B';
      ctx.beginPath();
      ctx.ellipse(x + lx * s, groundY - 176 * s, 8 * s, 4 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Upper Room: coffered cedar beams, mosaic border wall & twin arched twilight windows overlooking Jerusalem rooftops
    drawStoneBlock(ctx, x - 220 * s, groundY - 222 * s, 440 * s, 222 * s, '#CEBC9D', '#15110E', 2.1, 18 * s, '#B29F7E');

    ctx.fillStyle = '#4B2E19';
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 2.0;
    ctx.fillRect(x - 226 * s, groundY - 228 * s, 452 * s, 20 * s);
    ctx.strokeRect(x - 226 * s, groundY - 228 * s, 452 * s, 20 * s);

    // Twin arched stone windows revealing deep indigo twilight sky & Jerusalem silhouette
    for (const wx of [-128, 128]) {
      ctx.fillStyle = '#152440';
      ctx.strokeStyle = '#15110E';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x + (wx - 28) * s, groundY - 96 * s);
      ctx.lineTo(x + (wx - 28) * s, groundY - 156 * s);
      ctx.arc(x + wx * s, groundY - 156 * s, 28 * s, Math.PI, 0, false);
      ctx.lineTo(x + (wx + 28) * s, groundY - 96 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle Jerusalem skyline silhouette inside window
      ctx.fillStyle = '#243554';
      ctx.fillRect(x + (wx - 24) * s, groundY - 116 * s, 18 * s, 20 * s);
      ctx.fillRect(x + (wx + 2) * s, groundY - 124 * s, 22 * s, 28 * s);
    }

    // Center colonnette arch & hanging warm Passover oil lamp
    ctx.strokeStyle = '#4B2E19';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(x, groundY - 208 * s);
    ctx.lineTo(x, groundY - 154 * s);
    ctx.stroke();

    // Triclinium reclining cushions flanking low U-shaped Passover table
    for (const cx of [-102, -52, 52, 102]) {
      ctx.fillStyle = cx % 100 === 0 ? '#8B2635' : '#A6692B';
      ctx.strokeStyle = '#15110E';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(x + (cx - 18) * s, groundY - 14 * s, 36 * s, 14 * s, 5 * s);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#734725';
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(x - 112 * s, groundY - 40 * s, 224 * s, 14 * s, 3 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(x - 96 * s, groundY - 26 * s, 12 * s, 26 * s);
    ctx.fillRect(x + 84 * s, groundY - 26 * s, 12 * s, 26 * s);

    // Unleavened matzah bread, Passover chalice & wine pitcher
    ctx.fillStyle = '#D6A15C';
    ctx.beginPath();
    ctx.ellipse(x - 28 * s, groundY - 43 * s, 16 * s, 5.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#D4AF37';
    ctx.beginPath();
    ctx.roundRect(x + 14 * s, groundY - 54 * s, 12 * s, 15 * s, 2);
    ctx.fill();
    ctx.stroke();

    drawClayAmphora(ctx, x + 64 * s, groundY - 40 * s, s * 0.65);

    const g = ctx.createRadialGradient(x, groundY - 52 * s, 2, x, groundY - 52 * s, 82 * s * flicker);
    g.addColorStop(0, 'rgba(253, 224, 71, 0.58)');
    g.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, groundY - 52 * s, 82 * s * flicker, 0, Math.PI * 2);
    ctx.fill();
  }

  const u0 = supportingCast[0] ?? 'peter';
  const u1 = supportingCast[1] ?? 'john';
  drawLivingCastMember(
    ctx,
    x,
    groundY,
    s * 0.88,
    u0,
    timeSec,
    {
      startOffset: -146,
      endOffset: mode === 'upper_room' ? -146 : -84,
      restFacing: 1,
      restPose: mode === 'upper_room' ? 'sit' : 'listen',
      defaultProp: mode === 'upper_room' ? PropType.BREAD_LOAF : u0 === 'pharisee' ? PropType.SCROLL : PropType.NONE,
      seed: 1.1,
    },
    castConfigs?.[u0]
  );
  drawLivingCastMember(
    ctx,
    x,
    groundY,
    s * 0.88,
    u1,
    timeSec,
    {
      startOffset: 146,
      endOffset: mode === 'upper_room' ? 146 : 84,
      restFacing: -1,
      restPose: mode === 'upper_room' ? 'sit' : 'listen',
      seed: 2.3,
    },
    castConfigs?.[u1]
  );

  ctx.restore();
}

/**
 * Empty Limestone Garden Tomb with Carved Rolling Track, Rolled Millstone & Folded Linen Gravecloths
 */
export function drawEmptyTombWorld(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  timeSec: number,
  supportingCast: BiblicalCharacterId[] = ['mary_magdalene'],
  castConfigs?: SupportingCastBehaviorMap
) {
  ctx.save();
  const s = scale;
  const dawnPulse = 0.86 + Math.sin(timeSec * 1.8) * 0.14;

  // Flanking garden cypresses & low terraced garden wall
  drawMediterraneanCypressTree(ctx, x - 188 * s, groundY, s * 0.94);
  drawStoneBlock(ctx, x - 205 * s, groundY - 24 * s, 60 * s, 24 * s, '#9F8E77');

  // Hewn Judean limestone cliff face
  ctx.fillStyle = '#B8A58B';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x - 165 * s, groundY);
  ctx.lineTo(x - 148 * s, groundY - 142 * s);
  ctx.quadraticCurveTo(x - 45 * s, groundY - 178 * s, x + 65 * s, groundY - 165 * s);
  ctx.lineTo(x + 155 * s, groundY - 120 * s);
  ctx.lineTo(x + 172 * s, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Carved stone portal trim around tomb entrance
  drawStoneBlock(ctx, x - 62 * s, groundY - 114 * s, 92 * s, 114 * s, '#CEBDA3');

  // Hewn tomb doorway with radiant golden sunrise glow & folded linen gravecloths inside
  ctx.fillStyle = '#181412';
  ctx.beginPath();
  ctx.roundRect(x - 52 * s, groundY - 104 * s, 72 * s, 104 * s, [26 * s, 26 * s, 0, 0]);
  ctx.fill();
  ctx.stroke();

  // Neatly folded white burial linens resting on interior stone bench
  ctx.fillStyle = '#F7F1E3';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - 36 * s, groundY - 26 * s, 38 * s, 10 * s, 3 * s);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(x - 24 * s, groundY - 35 * s, 18 * s, 9 * s, 3 * s);
  ctx.fill();
  ctx.stroke();

  const tombGlow = ctx.createRadialGradient(
    x - 16 * s,
    groundY - 52 * s,
    4 * s,
    x - 16 * s,
    groundY - 52 * s,
    92 * s * dawnPulse
  );
  tombGlow.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
  tombGlow.addColorStop(0.5, 'rgba(245, 196, 82, 0.28)');
  tombGlow.addColorStop(1, 'rgba(245, 196, 82, 0)');
  ctx.fillStyle = tombGlow;
  ctx.beginPath();
  ctx.arc(x - 16 * s, groundY - 52 * s, 92 * s * dawnPulse, 0, Math.PI * 2);
  ctx.fill();

  // Carved limestone rolling stone channel track at base
  drawStoneBlock(ctx, x - 56 * s, groundY - 11 * s, 190 * s, 11 * s, '#8E7D67');

  // Rolled circular millstone resting beside the open doorway
  ctx.fillStyle = '#A69378';
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(x + 76 * s, groundY - 48 * s, 48 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#6E5E4B';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x + 76 * s, groundY - 48 * s, 32 * s, 0.4, 2.2);
  ctx.stroke();

  if (supportingCast.length > 0) {
    const e0 = supportingCast[0] ?? 'mary_magdalene';
    drawLivingCastMember(
      ctx,
      x,
      groundY,
      s * 0.88,
      e0,
      timeSec,
      {
        startOffset: -124,
        endOffset: -72,
        restFacing: 1,
        restPose: 'listen',
        defaultProp: e0 === 'roman_soldier' ? PropType.SPEAR : PropType.CLAY_JAR,
        seed: 0.7,
      },
      castConfigs?.[e0]
    );
    if (supportingCast.length > 1) {
      const e1 = supportingCast[1];
      drawLivingCastMember(
        ctx,
        x,
        groundY,
        s * 0.86,
        e1,
        timeSec,
        {
          startOffset: 132,
          endOffset: 76,
          restFacing: -1,
          restPose: 'stand',
          seed: 2.4,
        },
        castConfigs?.[e1]
      );
    }
  }

  ctx.restore();
}

/**
 * Garden of Gethsemane (Olive Press + Jerusalem Temple Mount Wall Silhouette) / Golgotha Ridge
 */
export function drawGethsemaneOrGolgothaWorld(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  mode: 'gethsemane' | 'golgotha',
  timeSec: number,
  supportingCast: BiblicalCharacterId[] = ['peter', 'john'],
  castConfigs?: SupportingCastBehaviorMap
) {
  ctx.save();
  const s = scale;

  // Distant walled Jerusalem battlement & Sanctuary silhouette across Kidron Valley
  ctx.fillStyle = 'rgba(42, 36, 46, 0.46)';
  ctx.fillRect(x - 210 * s, groundY - 118 * s, 130 * s, 96 * s);
  for (let b = 0; b < 5; b++) {
    ctx.fillRect(x + (-210 + b * 28) * s, groundY - 128 * s, 16 * s, 10 * s);
  }

  if (mode === 'gethsemane') {
    // Low dry-stone garden wall & authentic stone Olive Press (Gat Shemanim)
    drawStoneBlock(ctx, x - 170 * s, groundY - 26 * s, 340 * s, 26 * s, '#63685A');

    // Stone Olive Press crushing basin & heavy millstone wheel
    drawStoneBlock(ctx, x - 142 * s, groundY - 46 * s, 56 * s, 20 * s, '#858074');
    ctx.fillStyle = '#999284';
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(x - 114 * s, groundY - 56 * s, 18 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Gnarled ancient olive trunk & silvery-green canopy
    ctx.fillStyle = '#523C28';
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x - 18 * s, groundY);
    ctx.quadraticCurveTo(x - 24 * s, groundY - 75 * s, x - 52 * s, groundY - 122 * s);
    ctx.lineTo(x + 38 * s, groundY - 122 * s);
    ctx.quadraticCurveTo(x + 14 * s, groundY - 75 * s, x + 22 * s, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const oliveClusters: Array<[number, number, number, number, string]> = [
      [-45, -135, 58, 34, '#4B6E2A'],
      [25, -142, 62, 36, '#5D8432'],
      [-5, -162, 56, 32, '#7FA63C'],
    ];
    for (const [ox, oy, rx, ry, col] of oliveClusters) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(x + ox * s, groundY + oy * s, rx * s, ry * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Prayer rock outcrop
    drawStoneBlock(ctx, x + 48 * s, groundY - 34 * s, 68 * s, 34 * s, '#858074');

    const g0 = supportingCast[0] ?? 'peter';
    drawLivingCastMember(
      ctx,
      x,
      groundY,
      s * 0.85,
      g0,
      timeSec,
      {
        startOffset: -122,
        endOffset: -84,
        restFacing: 1,
        restPose: 'sit',
        seed: 1.4,
      },
      castConfigs?.[g0]
    );
  } else {
    // Golgotha rocky limestone hill ridge + Roman road stone milestone
    ctx.fillStyle = '#5A4A3E';
    ctx.strokeStyle = '#15110E';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x - 190 * s, groundY);
    ctx.quadraticCurveTo(x - 50 * s, groundY - 96 * s, x + 45 * s, groundY - 82 * s);
    ctx.lineTo(x + 190 * s, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Stone Roman road milestone
    drawStoneBlock(ctx, x + 110 * s, groundY - 48 * s, 18 * s, 48 * s, '#9C8F7C');

    // Respectful distant wooden beams silhouette
    ctx.strokeStyle = '#332115';
    ctx.lineWidth = clamp(6 * s, 3, 9);
    ctx.beginPath();
    ctx.moveTo(x - 10 * s, groundY - 62 * s);
    ctx.lineTo(x - 10 * s, groundY - 178 * s);
    ctx.moveTo(x - 42 * s, groundY - 148 * s);
    ctx.lineTo(x + 22 * s, groundY - 148 * s);
    ctx.stroke();
  }

  ctx.restore();
}
