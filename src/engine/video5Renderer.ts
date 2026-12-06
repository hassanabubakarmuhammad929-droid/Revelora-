import { SrtCue, TimeOfDay } from '../types/animation';

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

function parseSrtTimeToSec(stamp: string): number {
  const clean = stamp.trim().replace(',', '.');
  const parts = clean.split(':');
  if (parts.length !== 3) return 0;
  const h = Number(parts[0]) || 0;
  const m = Number(parts[1]) || 0;
  const s = Number(parts[2]) || 0;
  return h * 3600 + m * 60 + s;
}

export function formatSrtTimestamp(sec: number): string {
  const safe = Math.max(0, sec);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = Math.floor(safe % 60);
  const ms = Math.round((safe - Math.floor(safe)) * 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function parseSrtContent(raw: string): SrtCue[] {
  const normalized = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!normalized) return [];
  const blocks = normalized.split(/\n\s*\n/);
  const cues: SrtCue[] = [];

  for (let i = 0; i < blocks.length; i++) {
    const lines = blocks[i]
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) continue;

    let timeLineIdx = 0;
    let indexNum = i + 1;
    if (/^\d+$/.test(lines[0])) {
      indexNum = Number(lines[0]);
      timeLineIdx = 1;
    }
    const timeLine = lines[timeLineIdx];
    if (!timeLine || !timeLine.includes('-->')) continue;

    const [startRaw, endRaw] = timeLine.split('-->');
    const startSec = parseSrtTimeToSec(startRaw);
    const endSec = Math.max(startSec + 0.2, parseSrtTimeToSec(endRaw));
    const text = lines
      .slice(timeLineIdx + 1)
      .join(' ')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (text) {
      cues.push({
        index: indexNum,
        startSec,
        endSec,
        text,
      });
    }
  }

  return cues;
}

export function getActiveSrtCueAtTime(cues: SrtCue[], timeSec: number): SrtCue | null {
  if (!cues || cues.length === 0) return null;
  for (let i = 0; i < cues.length; i++) {
    const c = cues[i];
    if (timeSec >= c.startSec && timeSec <= c.endSec) {
      return c;
    }
  }
  return null;
}

/**
 * Clean 2D storybook newborn infant bundle in warm swaddled animal hide.
 * Matches Ancient Women protagonist style: pale round face, fur hood collar, tiny hand peeking from swaddle,
 * and expressive sleeping / awake / softly crying states.
 */
export function drawNewbornBabyBundle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  rotRad: number,
  options?: {
    eyesOpen?: boolean;
    timeSec?: number;
    dirSign?: number;
    cryingIntensity?: number;
    mode?: 'cradled' | 'nursing' | 'sling' | 'sleeping';
  }
) {
  const eyesOpen = Boolean(options?.eyesOpen);
  const timeSec = options?.timeSec ?? 0;
  const dirSign = options?.dirSign ?? 1;
  const crying = Math.max(0, Math.min(1, options?.cryingIntensity ?? 0));
  const mode = options?.mode ?? (eyesOpen ? 'cradled' : 'sleeping');
  const breath = Math.sin(timeSec * 2.1) * 0.55;
  const squirm = crying * Math.sin(timeSec * 7.5) * 0.65;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotRad);
  ctx.scale(dirSign * scale, scale);

  // Soft warm contoured hide wrap body (slightly tapered lower leg fold)
  ctx.beginPath();
  ctx.moveTo(-11.5, -5.8 - breath * 0.2);
  ctx.quadraticCurveTo(2.5, -8.8 - breath * 0.4, 15.8, -3.4 + squirm * 0.25);
  ctx.quadraticCurveTo(19.6, 0.8 + squirm * 0.35, 16.2, 6.2 + squirm * 0.25);
  ctx.quadraticCurveTo(2.5, 11.4 + breath * 0.35, -11.5, 6.4);
  ctx.quadraticCurveTo(-15.5, 0.4, -11.5, -5.8 - breath * 0.2);
  ctx.closePath();
  const wrapGrad = ctx.createLinearGradient(-13, -8, 16, 11);
  wrapGrad.addColorStop(0, '#DFB07D');
  wrapGrad.addColorStop(0.55, '#C4884E');
  wrapGrad.addColorStop(1, '#98612E');
  ctx.fillStyle = wrapGrad;
  ctx.fill();
  ctx.lineWidth = 2.05;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Overlapping soft hide swaddle folds & leather tie
  ctx.strokeStyle = '#6A3E1F';
  ctx.lineWidth = 1.35;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-5.5, -6.2);
  ctx.quadraticCurveTo(3.5, 1.5, 12.2, 7.6);
  ctx.moveTo(0.5, 9.2);
  ctx.quadraticCurveTo(6.8, 1.4, 15.2, -3.2);
  ctx.stroke();

  // Subtle hide highlight ridge
  ctx.strokeStyle = 'rgba(255, 240, 214, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-2.5, -5.2);
  ctx.quadraticCurveTo(6.5, -5.4, 13.5, -2.5);
  ctx.stroke();

  // Fluffy cream fur hood collar framing newborn's face
  ctx.beginPath();
  ctx.ellipse(-9.4, -1.2, 8.9, 9.2, 0.14, 0, Math.PI * 2);
  ctx.fillStyle = '#EBD2AE';
  ctx.fill();
  ctx.lineWidth = 1.85;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Newborn's round pale storybook head (larger baby head-to-body ratio)
  const headX = -10.3;
  const headY = -1.4 + squirm * 0.2;
  ctx.beginPath();
  ctx.arc(headX, headY, 7.35, 0, Math.PI * 2);
  ctx.fillStyle = '#FCF9F4';
  ctx.fill();
  ctx.lineWidth = 1.85;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Tiny soft newborn ear curve on back side of head
  ctx.beginPath();
  ctx.arc(headX - 6.7, headY + 0.6, 1.55, 0.5 * Math.PI, 1.5 * Math.PI);
  ctx.fillStyle = '#F7EFE4';
  ctx.fill();
  ctx.lineWidth = 1.35;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Cute newborn dark hair curl wisps on crown
  ctx.strokeStyle = '#2A1810';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(headX - 2.6, headY - 6.8);
  ctx.quadraticCurveTo(headX + 0.4, headY - 9.8, headX + 3.2, headY - 7.1);
  ctx.moveTo(headX + 0.2, headY - 7.2);
  ctx.quadraticCurveTo(headX + 2.2, headY - 9.1, headX + 4.1, headY - 6.5);
  ctx.stroke();

  // Warm rosy newborn cheeks (richer flush when crying)
  ctx.fillStyle = `rgba(229, 128, 108, ${0.40 + crying * 0.25})`;
  ctx.beginPath();
  ctx.ellipse(headX + 2.8, headY + 2.1, 1.65, 1.05, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX - 2.7, headY + 2.1, 1.3, 0.9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes: squeezed crying / blinking / alert curious / peaceful closed
  const eyeLeftX = headX - 2.0;
  const eyeRightX = headX + 2.1;
  const eyeY = headY - 0.5;
  const blinkCycle = ((timeSec * 0.31 + 0.4) % 1 + 1) % 1;
  const isBlinking = eyesOpen && crying < 0.2 && blinkCycle > 0.93;

  if (crying > 0.28) {
    // Squeezed newborn cry eyes (> <) + little raised brows
    ctx.strokeStyle = '#14100E';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(eyeLeftX - 1.2, eyeY - 0.8);
    ctx.lineTo(eyeLeftX + 0.5, eyeY);
    ctx.lineTo(eyeLeftX - 1.2, eyeY + 0.8);
    ctx.moveTo(eyeRightX + 1.2, eyeY - 0.8);
    ctx.lineTo(eyeRightX - 0.5, eyeY);
    ctx.lineTo(eyeRightX + 1.2, eyeY + 0.8);
    ctx.stroke();
  } else if (eyesOpen && !isBlinking) {
    // Bright curious newborn eyes with tiny highlight dot
    ctx.fillStyle = '#14100E';
    ctx.beginPath();
    ctx.arc(eyeLeftX, eyeY, 1.15, 0, Math.PI * 2);
    ctx.arc(eyeRightX, eyeY, 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(eyeLeftX + 0.35, eyeY - 0.35, 0.36, 0, Math.PI * 2);
    ctx.arc(eyeRightX + 0.35, eyeY - 0.35, 0.36, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Peaceful resting closed eyelids
    ctx.strokeStyle = '#14100E';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(eyeLeftX, eyeY, 1.45, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(eyeRightX, eyeY, 1.45, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  // Mouth: crying open oval, peaceful suckle in nursing, or gentle tiny smile
  const mouthX = headX + 0.15;
  const mouthY = headY + 2.55;
  if (crying > 0.28) {
    ctx.beginPath();
    ctx.ellipse(mouthX, mouthY + 0.4, 1.65, 1.35 + Math.sin(timeSec * 9.5) * 0.25, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#8F342D';
    ctx.fill();
    ctx.lineWidth = 1.15;
    ctx.strokeStyle = '#14100E';
    ctx.stroke();
  } else if (mode === 'nursing') {
    ctx.strokeStyle = '#14100E';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(mouthX, mouthY, 0.85, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#14100E';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.arc(mouthX, mouthY - 0.2, 1.25, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();
  }

  // Tiny curved stick baby arm & small white round hand peeking out from the swaddle fold
  const handWave = eyesOpen ? Math.sin(timeSec * 3.8 + crying * 2.2) * (0.65 + crying * 0.9) : 0;
  ctx.strokeStyle = '#15110E';
  ctx.lineWidth = 2.05;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2.8, -4.4 - breath * 0.25);
  ctx.quadraticCurveTo(0.2, -5.8 + handWave * 0.3, 2.2, -3.4 + handWave * 0.65);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(2.5, -3.2 + handWave * 0.65, 2.25, 0, Math.PI * 2);
  ctx.fillStyle = '#FCF9F4';
  ctx.fill();
  ctx.lineWidth = 1.45;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  ctx.restore();
}

/**
 * Cozy chest-to-chest Stone Age hide baby carrying sling worn softly over shoulder & upper torso.
 */
export function drawBabyCarryingSling(
  ctx: CanvasRenderingContext2D,
  midX: number,
  midY: number,
  avgPersp: number,
  dirSign: number,
  torsoAngle2D: number,
  yawCos: number,
  stridePhase: number,
  motionFactor: number,
  timeSec: number
) {
  ctx.save();
  const widthScale = lerpLocal(1.0, 1.22, Math.abs(yawCos));
  ctx.translate(midX, midY);
  ctx.rotate(torsoAngle2D);
  ctx.scale(dirSign * avgPersp * widthScale, avgPersp);

  const bob = Math.sin(stridePhase) * 0.85 * motionFactor;

  // Soft wide hide shoulder sash wrapping cleanly from neck/shoulder down into pouch
  ctx.beginPath();
  ctx.moveTo(-10.5, -28.5);
  ctx.quadraticCurveTo(1.5, -22.5, 11.5, -11.5 + bob * 0.4);
  ctx.lineTo(4.5, -9.5 + bob * 0.4);
  ctx.quadraticCurveTo(-5.0, -19.5, -13.5, -26.5);
  ctx.closePath();
  ctx.fillStyle = '#794620';
  ctx.fill();
  ctx.lineWidth = 1.9;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Back inner cradle pocket wall behind baby's shoulders
  ctx.beginPath();
  ctx.moveTo(-3.5, -14.5 + bob * 0.4);
  ctx.quadraticCurveTo(14.5, -14.0 + bob * 0.7, 21.5, -1.5 + bob);
  ctx.quadraticCurveTo(14.5, 11.0 + bob, -4.5, 6.0 + bob * 0.55);
  ctx.closePath();
  ctx.fillStyle = '#71411D';
  ctx.fill();
  ctx.lineWidth = 1.9;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Newborn baby tucked upright chest-to-chest, head peeking comfortably above wrap collar
  drawNewbornBabyBundle(ctx, 11.2, -5.2 + bob * 0.75, 0.82, 1.08, {
    eyesOpen: false,
    timeSec,
    dirSign: 1,
    mode: 'sling',
  });

  // Soft draped front hide sling pocket curving cleanly around baby's lower wrap & back (leaving head & face completely clear)
  ctx.beginPath();
  ctx.moveTo(2.2, -8.2 + bob * 0.5);
  ctx.quadraticCurveTo(13.5, -7.2 + bob * 0.75, 22.0, -0.5 + bob);
  ctx.quadraticCurveTo(17.5, 11.2 + bob, 1.0, 8.4 + bob * 0.7);
  ctx.quadraticCurveTo(-5.5, 4.5 + bob * 0.55, -2.5, -4.5 + bob * 0.45);
  ctx.closePath();
  const frontSlingGrad = ctx.createLinearGradient(0, -8, 19, 11);
  frontSlingGrad.addColorStop(0, '#A86B37');
  frontSlingGrad.addColorStop(0.55, '#8E5629');
  frontSlingGrad.addColorStop(1, '#6C3D1A');
  ctx.fillStyle = frontSlingGrad;
  ctx.fill();
  ctx.lineWidth = 2.05;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  // Subtle stitched hide fold accent on front pocket
  ctx.strokeStyle = 'rgba(245, 214, 175, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(3.5, -6.2 + bob * 0.55);
  ctx.quadraticCurveTo(12.5, -5.4 + bob * 0.75, 19.2, 0.2 + bob);
  ctx.stroke();

  // Shoulder leather tie knot
  ctx.beginPath();
  ctx.ellipse(-9.8, -25.2, 2.8, 2.1, -0.45, 0, Math.PI * 2);
  ctx.fillStyle = '#532D13';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#15110E';
  ctx.stroke();

  ctx.restore();
}

function lerpLocal(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Respectful contemporary Tsimane rural subsistence community scene (modern everyday cotton clothing, NOT Stone Age fur).
 * Shows shared pregnancy/motherhood workload: carrying woven baskets together near wooden thatch home.
 */
export function drawTsimaneCooperationWorld(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  groundY: number,
  scale: number,
  timeSec: number
) {
  ctx.save();
  ctx.translate(anchorX, groundY);
  ctx.scale(scale, scale);

  // Wooden pole & palm-thatch house
  ctx.beginPath();
  ctx.ellipse(24, 3, 98, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(18, 13, 9, 0.24)';
  ctx.fill();

  ctx.fillStyle = '#7C5A3C';
  ctx.strokeStyle = '#1A1410';
  ctx.lineWidth = 2;
  for (const px of [-46, 0, 52, 92]) {
    ctx.fillRect(px - 3, -72, 6, 74);
    ctx.strokeRect(px - 3, -72, 6, 74);
  }

  // Woven cane back wall
  ctx.fillStyle = '#B8976B';
  ctx.fillRect(-44, -68, 94, 68);
  ctx.strokeRect(-44, -68, 94, 68);
  ctx.strokeStyle = 'rgba(84, 60, 36, 0.45)';
  ctx.lineWidth = 1.2;
  for (let vx = -36; vx <= 42; vx += 8) {
    ctx.beginPath();
    ctx.moveTo(vx, -68);
    ctx.lineTo(vx, 0);
    ctx.stroke();
  }

  // Steep thatched roof
  ctx.beginPath();
  ctx.moveTo(-64, -62);
  ctx.lineTo(24, -114);
  ctx.lineTo(114, -62);
  ctx.closePath();
  const thatchGrad = ctx.createLinearGradient(0, -114, 0, -62);
  thatchGrad.addColorStop(0, '#C7A96D');
  thatchGrad.addColorStop(1, '#927541');
  ctx.fillStyle = thatchGrad;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#18130E';
  ctx.stroke();

  // Helper figures in modern cotton shirts & skirts carrying baskets together
  const helpers = [
    { x: -16, shirt: '#3B82F6', skirt: '#9A3412', phase: 0, pregnant: false },
    { x: 34, shirt: '#E11D48', skirt: '#3F6212', phase: 1.4, pregnant: true },
    { x: 78, shirt: '#F59E0B', skirt: '#1E3A8A', phase: 2.3, pregnant: false },
  ];

  for (const h of helpers) {
    const bob = Math.sin(timeSec * 1.9 + h.phase) * 1.4;
    ctx.save();
    ctx.translate(h.x, bob);

    // Legs
    ctx.strokeStyle = '#171310';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -22);
    ctx.lineTo(-5, 0);
    ctx.moveTo(4, -22);
    ctx.lineTo(5, 0);
    ctx.stroke();

    // Cotton skirt
    ctx.beginPath();
    ctx.moveTo(-9, -42);
    ctx.quadraticCurveTo(h.pregnant ? 14 : 9, -32, 12, -16);
    ctx.lineTo(-12, -16);
    ctx.closePath();
    ctx.fillStyle = h.skirt;
    ctx.fill();
    ctx.lineWidth = 1.9;
    ctx.stroke();

    // Cotton blouse
    ctx.beginPath();
    ctx.roundRect(-8, -62, 16, 22, 4);
    ctx.fillStyle = h.shirt;
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.beginPath();
    ctx.arc(0, -73, 10.5, 0, Math.PI * 2);
    ctx.fillStyle = '#F7EFE6';
    ctx.fill();
    ctx.stroke();

    // Hair
    ctx.beginPath();
    ctx.arc(-1, -77, 10, Math.PI * 0.9, Math.PI * 2.15);
    ctx.fillStyle = '#1E1510';
    ctx.fill();

    // Woven basket passed / held cooperatively
    ctx.beginPath();
    ctx.moveTo(6, -34);
    ctx.lineTo(22, -34);
    ctx.lineTo(19, -22);
    ctx.lineTo(9, -22);
    ctx.closePath();
    ctx.fillStyle = '#C9985A';
    ctx.fill();
    ctx.lineWidth = 1.7;
    ctx.stroke();

    // Arm holding basket
    ctx.strokeStyle = '#171310';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(6, -54);
    ctx.quadraticCurveTo(14, -44, 13, -34);
    ctx.stroke();

    ctx.restore();
  }

  // Ground harvest basket beside steps
  ctx.beginPath();
  ctx.moveTo(-42, -14);
  ctx.lineTo(-22, -14);
  ctx.lineTo(-25, 0);
  ctx.lineTo(-39, 0);
  ctx.closePath();
  ctx.fillStyle = '#C28F51';
  ctx.fill();
  ctx.lineWidth = 1.9;
  ctx.strokeStyle = '#18130E';
  ctx.stroke();

  ctx.restore();
}

/**
 * Quiet, respectful Lake Baikal riverside red-ochre burial reconstruction (~7,000-8,000 yrs ago).
 * Non-graphic, dignified archaeological stone ring with red-ochre earth, smooth stones, & bone beads.
 */
export function drawLakeBaikalBurialWorld(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  groundY: number,
  scale: number,
  timeSec: number
) {
  ctx.save();
  ctx.translate(anchorX, groundY);
  ctx.scale(scale, scale);

  // Subtle calm riverbank pebble terrace
  ctx.beginPath();
  ctx.ellipse(0, 4, 126, 16, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#74685A';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#241F1A';
  ctx.stroke();

  // Red ochre earth resting oval
  ctx.beginPath();
  ctx.ellipse(-6, 1, 76, 11, 0, 0, Math.PI * 2);
  const ochreGrad = ctx.createRadialGradient(-6, 1, 4, -6, 1, 76);
  ochreGrad.addColorStop(0, '#9E3E2E');
  ochreGrad.addColorStop(0.7, '#7C3226');
  ochreGrad.addColorStop(1, '#5F3A2E');
  ctx.fillStyle = ochreGrad;
  ctx.fill();

  // Stone ring markers honoring mother & twins resting peacefully
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const rx = -6 + Math.cos(a) * 78;
    const ry = 1 + Math.sin(a) * 11;
    ctx.beginPath();
    ctx.ellipse(rx, ry, 7 + (i % 3) * 1.5, 4.2, a * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? '#8E887E' : '#736D64';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#1B1714';
    ctx.stroke();
  }

  // Symbolic smooth carved ochre-dusted memorial stones (one larger, two small paired beside it)
  ctx.beginPath();
  ctx.ellipse(-18, -3, 28, 7.5, -0.05, 0, Math.PI * 2);
  ctx.fillStyle = '#A85742';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#1D1512';
  ctx.stroke();

  for (const [bx, by] of [
    [16, -2],
    [32, 0],
  ] as [number, number][]) {
    ctx.beginPath();
    ctx.ellipse(bx, by, 10, 4.8, 0.1, 0, Math.PI * 2);
    ctx.fillStyle = '#C97B63';
    ctx.fill();
    ctx.stroke();
  }

  // Carved bone & shell ornament necklace laid beside them
  ctx.strokeStyle = '#E7DEC9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-10, 4, 16, 0.2, Math.PI - 0.2);
  ctx.stroke();
  for (let b = 0; b < 7; b++) {
    const ba = 0.25 + (b / 6) * (Math.PI - 0.5);
    ctx.beginPath();
    ctx.arc(-10 + Math.cos(ba) * 16, 4 + Math.sin(ba) * 6, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = '#F5EFE2';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#29221C';
    ctx.stroke();
  }

  // Quiet researcher brush & wooden stakes marking respectful excavation
  ctx.strokeStyle = '#C7A97C';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-98, -14);
  ctx.lineTo(86, -14);
  ctx.stroke();
  for (const sx of [-98, 86]) {
    ctx.fillStyle = '#6E4728';
    ctx.fillRect(sx - 2, -20, 4, 24);
    ctx.strokeStyle = '#1B1612';
    ctx.strokeRect(sx - 2, -20, 4, 24);
  }

  // Soft rising dust glint in calm air
  const drift = Math.sin(timeSec * 1.4) * 4;
  ctx.fillStyle = 'rgba(234, 214, 184, 0.25)';
  ctx.beginPath();
  ctx.arc(drift, -28, 2.4, 0, Math.PI * 2);
  ctx.arc(28 - drift, -36, 1.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Arma Veirana Cave (Italy) — sheltered limestone rock alcove with infant resting nook adorned with white shell beads.
 */
export function drawArmaVeiranaNeveWorld(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  groundY: number,
  scale: number,
  timeSec: number
) {
  ctx.save();
  ctx.translate(anchorX, groundY);
  ctx.scale(scale, scale);

  // Sheltered limestone cliff alcove
  ctx.beginPath();
  ctx.moveTo(-116, 4);
  ctx.quadraticCurveTo(-112, -112, -16, -126);
  ctx.quadraticCurveTo(86, -124, 114, 4);
  ctx.closePath();
  const caveGrad = ctx.createLinearGradient(-40, -124, 40, 4);
  caveGrad.addColorStop(0, '#7F786E');
  caveGrad.addColorStop(0.6, '#645D53');
  caveGrad.addColorStop(1, '#4C463E');
  ctx.fillStyle = caveGrad;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#1B1815';
  ctx.stroke();

  // Warm recessed interior alcove
  ctx.beginPath();
  ctx.moveTo(-78, 4);
  ctx.quadraticCurveTo(-72, -88, 0, -96);
  ctx.quadraticCurveTo(72, -92, 76, 4);
  ctx.closePath();
  ctx.fillStyle = '#2B241E';
  ctx.fill();
  ctx.stroke();

  // Soft sunlit earth mound inside alcove
  ctx.beginPath();
  ctx.ellipse(0, 0, 56, 11, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#7B5B44';
  ctx.fill();
  ctx.strokeStyle = '#1C1612';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Delicate ochre-lined resting cradle for infant "Neve" adorned with perforated white shell beads
  ctx.beginPath();
  ctx.ellipse(0, -3, 28, 7.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#A0523D';
  ctx.fill();
  ctx.stroke();

  // Rows of delicate white pierced marine shell beads & pendants
  const pulse = 0.85 + Math.sin(timeSec * 2.2) * 0.15;
  for (let i = 0; i < 11; i++) {
    const a = -0.35 + (i / 10) * (Math.PI + 0.7);
    const sx = Math.cos(a) * 18;
    const sy = -3 + Math.sin(a) * 5.2;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 2.7, 2.0, a, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(250, 245, 236, ${pulse.toFixed(2)})`;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#2B241F';
    ctx.stroke();
  }

  // Carved stone pendant
  ctx.beginPath();
  ctx.ellipse(0, 3, 4.4, 5.6, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#E8DFCF';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0.6, 1.1, 0, Math.PI * 2);
  ctx.fillStyle = '#4B3A2C';
  ctx.fill();

  ctx.restore();
}

/**
 * Upward Sun River (Alaska) — ancient northern hearth pit with red-ochre strata & delicate excavation grid.
 */
export function drawUpwardSunRiverWorld(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  groundY: number,
  scale: number,
  timeSec: number
) {
  ctx.save();
  ctx.translate(anchorX, groundY);
  ctx.scale(scale, scale);

  // Subtle boreal earth mound & shallow hearth pit
  ctx.beginPath();
  ctx.ellipse(0, 4, 118, 16, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#6E5D4B';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#1D1814';
  ctx.stroke();

  // Stratified hearth depression + vivid red-ochre earth band
  ctx.beginPath();
  ctx.ellipse(0, 1, 74, 12, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#3C2F27';
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, 2, 52, 8.5, 0, 0, Math.PI * 2);
  const ochrePit = ctx.createRadialGradient(0, 2, 3, 0, 2, 52);
  ochrePit.addColorStop(0, '#B9422B');
  ochrePit.addColorStop(0.75, '#8A3222');
  ochrePit.addColorStop(1, '#582B21');
  ctx.fillStyle = ochrePit;
  ctx.fill();

  // Subtle weathered wooden dwelling poles in earth
  ctx.strokeStyle = '#5E412A';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-66, 0);
  ctx.lineTo(-42, -52);
  ctx.moveTo(66, 0);
  ctx.lineTo(42, -52);
  ctx.stroke();

  // Excavation twine grid & wooden corner pegs
  ctx.strokeStyle = '#E5D3B3';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([4, 4]);
  ctx.strokeRect(-86, -18, 172, 26);
  ctx.setLineDash([]);

  for (const px of [-86, 86]) {
    ctx.fillStyle = '#C99B62';
    ctx.fillRect(px - 2.5, -24, 5, 30);
    ctx.strokeStyle = '#1B1612';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(px - 2.5, -24, 5, 30);
  }

  // Gentle breeze over northern grass tufts
  const sway = Math.sin(timeSec * 2.2) * 3;
  ctx.strokeStyle = '#8F8453';
  ctx.lineWidth = 2;
  for (const gx of [-104, -96, 98, 108]) {
    ctx.beginPath();
    ctx.moveTo(gx, 4);
    ctx.quadraticCurveTo(gx + sway * 0.6, -10, gx + sway, -20);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Stone tools, bone needle, shell ornaments & tiny deciduous infant teeth laid cleanly on a flat trail stone.
 */
export function drawStoneToolsAndTeethWorld(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  groundY: number,
  scale: number,
  timeSec: number
) {
  ctx.save();
  ctx.translate(anchorX, groundY);
  ctx.scale(scale, scale);

  // Flat natural display boulder
  ctx.beginPath();
  ctx.ellipse(0, 4, 84, 14, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(18, 13, 9, 0.25)';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-76, 4);
  ctx.quadraticCurveTo(-72, -24, -14, -26);
  ctx.quadraticCurveTo(54, -26, 74, 4);
  ctx.closePath();
  const stoneGrad = ctx.createLinearGradient(-40, -26, 40, 4);
  stoneGrad.addColorStop(0, '#9B9184');
  stoneGrad.addColorStop(1, '#6D645A');
  ctx.fillStyle = stoneGrad;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#1A1612';
  ctx.stroke();

  // Knapped flint hand-axe / scraper
  ctx.save();
  ctx.translate(-34, -14);
  ctx.rotate(-0.22);
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.quadraticCurveTo(10, -2, 8, 9);
  ctx.quadraticCurveTo(0, 12, -8, 9);
  ctx.quadraticCurveTo(-10, -2, 0, -10);
  ctx.closePath();
  ctx.fillStyle = '#57534E';
  ctx.fill();
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = '#181411';
  ctx.stroke();
  ctx.restore();

  // Slender bone needle
  ctx.save();
  ctx.translate(-4, -13);
  ctx.rotate(0.18);
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(14, -1.2);
  ctx.lineTo(16, 0);
  ctx.lineTo(14, 1.2);
  ctx.closePath();
  ctx.fillStyle = '#EFE7D6';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#1D1813';
  ctx.stroke();
  ctx.restore();

  // Tiny deciduous infant teeth & white shell bead
  const shimmer = 0.85 + Math.sin(timeSec * 2.5) * 0.15;
  for (const [tx, ty] of [
    [22, -14],
    [32, -12],
    [28, -6],
  ] as [number, number][]) {
    ctx.beginPath();
    ctx.ellipse(tx, ty, 3.2, 4.1, 0.1, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(250, 246, 238, ${shimmer.toFixed(2)})`;
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = '#241E18';
    ctx.stroke();
  }

  // Small perforated shell ornament
  ctx.beginPath();
  ctx.arc(48, -11, 5.2, 0, Math.PI * 2);
  ctx.fillStyle = '#EADFCF';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#1F1914';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(48, -11, 1.4, 0, Math.PI * 2);
  ctx.fillStyle = '#6D645A';
  ctx.fill();

  ctx.restore();
}

export function getTimeOfDaySunTint(timeOfDay: TimeOfDay): number {
  switch (timeOfDay) {
    case TimeOfDay.GOLDEN_HOUR:
      return 0.72;
    case TimeOfDay.DUSK:
    case TimeOfDay.FIRELIGHT:
      return 0.45;
    default:
      return 0.9;
  }
}
