import { OverlayConfig } from '../types/animation';

const thumbnailImageCache = new Map<string, HTMLImageElement>();
const thumbnailLoadPromises = new Map<string, Promise<void>>();

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

export function preloadBrandingAssets(overlay: OverlayConfig): Promise<void> {
  const src = overlay.endScreenThumbnailSrc?.trim();
  if (!src || typeof Image === 'undefined') {
    return Promise.resolve();
  }
  const existing = thumbnailImageCache.get(src);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve();
  }
  const pending = thumbnailLoadPromises.get(src);
  if (pending) {
    return pending;
  }

  const promise = new Promise<void>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const done = () => {
      thumbnailLoadPromises.delete(src);
      resolve();
    };
    img.onload = () => {
      if (img.naturalWidth > 0) {
        thumbnailImageCache.set(src, img);
      }
      done();
    };
    img.onerror = () => {
      done();
    };
    img.src = src;
    if (img.complete && img.naturalWidth > 0) {
      thumbnailImageCache.set(src, img);
      done();
    }
  });

  thumbnailLoadPromises.set(src, promise);
  return promise;
}

function getCachedThumbnailImage(src?: string): HTMLImageElement | null {
  const cleanSrc = src?.trim();
  if (!cleanSrc) return null;
  const cached = thumbnailImageCache.get(cleanSrc);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }
  if (!thumbnailLoadPromises.has(cleanSrc) && typeof Image !== 'undefined') {
    void preloadBrandingAssets({ vignetteStrength: 0, endScreenThumbnailSrc: cleanSrc });
  }
  return null;
}

function measureTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  letterSpacingPx: number
): number {
  if (text.length === 0) return 0;
  let total = 0;
  for (let i = 0; i < text.length; i++) {
    total += ctx.measureText(text[i]).width;
    if (i < text.length - 1) {
      total += letterSpacingPx;
    }
  }
  return total;
}

function fillTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  letterSpacingPx: number
): void {
  const totalWidth = measureTrackedText(ctx, text, letterSpacingPx);
  let cursorX = centerX - totalWidth * 0.5;
  ctx.textAlign = 'left';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    ctx.fillText(ch, cursorX, y);
    cursorX += ctx.measureText(ch).width + letterSpacingPx;
  }
}

function drawReveloraChannelTitle(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  s: number
): void {
  const entrance = smoothstep(0.0, 1.1, timeSec);
  if (entrance <= 0.005) return;

  const title = 'REVELORA';
  const cx = width * 0.5;
  const floatY = (Math.sin(timeSec * 1.15) * 2.8 + Math.cos(timeSec * 0.52) * 1.1) * s;
  const breathScale = 1 + Math.sin(timeSec * 1.45) * 0.018;
  const cy = height * 0.078 + floatY + (1 - entrance) * -8 * s;
  const fontSize = Math.max(20, Math.round(62 * s));
  const tracking = (8.5 + (1 - entrance) * 3.5 + Math.sin(timeSec * 0.95) * 0.55) * s;

  // Continuous living luminescence (~3.9s breath) + traveling golden light sweep (~3.6s cycle)
  const glowPulse = 0.5 + 0.5 * Math.sin(timeSec * 1.6);
  const shimmerCycle = (timeSec % 3.6) / 3.6;
  const shimmerActive = shimmerCycle < 0.42 ? shimmerCycle / 0.42 : -1;

  ctx.save();
  ctx.globalAlpha = entrance;
  ctx.translate(cx, cy);
  ctx.scale(breathScale, breathScale);
  ctx.translate(-cx, -cy);
  ctx.font = `600 ${fontSize}px "Fraunces", Georgia, "Times New Roman", serif`;
  ctx.textBaseline = 'middle';

  const textWidth = measureTrackedText(ctx, title, tracking);

  // Soft deep-navy atmospheric scrim behind title so it stays crisp across bright Galilee skies & twilight scenes
  const scrimW = textWidth * 0.96 + 200 * s;
  const scrimH = 98 * s;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, scrimH / scrimW);
  const scrimGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, scrimW);
  scrimGrad.addColorStop(0, `rgba(10, 17, 32, ${(0.42 * entrance).toFixed(3)})`);
  scrimGrad.addColorStop(0.55, `rgba(11, 18, 33, ${(0.20 * entrance).toFixed(3)})`);
  scrimGrad.addColorStop(1, 'rgba(10, 17, 32, 0)');
  ctx.fillStyle = scrimGrad;
  ctx.beginPath();
  ctx.arc(0, 0, scrimW, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Living warm golden aura behind the letters
  const auraW = textWidth * 0.72 + 72 * s;
  const auraH = 48 * s;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, auraH / auraW);
  const auraGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, auraW);
  auraGrad.addColorStop(0, `rgba(248, 196, 86, ${((0.24 + glowPulse * 0.18) * entrance).toFixed(3)})`);
  auraGrad.addColorStop(0.6, `rgba(235, 174, 66, ${((0.09 + glowPulse * 0.08) * entrance).toFixed(3)})`);
  auraGrad.addColorStop(1, 'rgba(235, 174, 66, 0)');
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.arc(0, 0, auraW, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Flanking breathing golden hairline rules with glowing anchor pearls
  const ruleGap = textWidth * 0.5 + 28 * s;
  const ruleLen = (68 + glowPulse * 24) * s;
  const ruleAlpha = (0.48 + glowPulse * 0.34) * entrance;

  ctx.save();
  ctx.shadowColor = `rgba(245, 194, 88, ${(0.65 * entrance).toFixed(3)})`;
  ctx.shadowBlur = (10 + glowPulse * 8) * s;

  const leftRule = ctx.createLinearGradient(cx - ruleGap - ruleLen, cy, cx - ruleGap, cy);
  leftRule.addColorStop(0, 'rgba(229, 169, 59, 0)');
  leftRule.addColorStop(1, `rgba(246, 206, 122, ${ruleAlpha.toFixed(3)})`);
  ctx.strokeStyle = leftRule;
  ctx.lineWidth = Math.max(1.2, 2.1 * s);
  ctx.beginPath();
  ctx.moveTo(cx - ruleGap - ruleLen, cy);
  ctx.lineTo(cx - ruleGap, cy);
  ctx.stroke();

  const rightRule = ctx.createLinearGradient(cx + ruleGap, cy, cx + ruleGap + ruleLen, cy);
  rightRule.addColorStop(0, `rgba(246, 206, 122, ${ruleAlpha.toFixed(3)})`);
  rightRule.addColorStop(1, 'rgba(229, 169, 59, 0)');
  ctx.strokeStyle = rightRule;
  ctx.beginPath();
  ctx.moveTo(cx + ruleGap, cy);
  ctx.lineTo(cx + ruleGap + ruleLen, cy);
  ctx.stroke();

  const dotRadius = (2.1 + glowPulse * 0.85) * s;
  ctx.fillStyle = `rgba(255, 228, 164, ${(ruleAlpha * 0.98).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(cx - ruleGap, cy, dotRadius, 0, Math.PI * 2);
  ctx.arc(cx + ruleGap, cy, dotRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Warm amber outer glow pass + gilded gradient text fill
  ctx.save();
  ctx.shadowColor = `rgba(244, 188, 76, ${(0.60 + glowPulse * 0.32).toFixed(3)})`;
  ctx.shadowBlur = (24 + glowPulse * 16) * s;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  const textGrad = ctx.createLinearGradient(0, cy - fontSize * 0.5, 0, cy + fontSize * 0.5);
  textGrad.addColorStop(0, '#FFFDF7');
  textGrad.addColorStop(0.52, '#FAECD0');
  textGrad.addColorStop(1, '#EAC889');
  ctx.fillStyle = textGrad;
  fillTrackedText(ctx, title, cx, cy, tracking);
  ctx.restore();

  // Continuous living firelight reflection gliding gently back and forth
  const livingGlintX = cx + Math.sin(timeSec * 0.85) * (textWidth * 0.46);
  const livingGlintHalf = Math.max(36 * s, textWidth * 0.28);
  const livingGrad = ctx.createLinearGradient(
    livingGlintX - livingGlintHalf,
    cy,
    livingGlintX + livingGlintHalf,
    cy
  );
  livingGrad.addColorStop(0, 'rgba(255, 250, 226, 0)');
  livingGrad.addColorStop(0.5, `rgba(255, 248, 220, ${(0.22 + glowPulse * 0.12).toFixed(3)})`);
  livingGrad.addColorStop(1, 'rgba(255, 250, 226, 0)');
  ctx.fillStyle = livingGrad;
  fillTrackedText(ctx, title, cx, cy, tracking);

  // Brighter rhythmic shimmer sweep across the lettering
  if (shimmerActive >= 0) {
    const sweepCenter = cx - textWidth * 0.65 + shimmerActive * textWidth * 1.3;
    const sweepHalf = Math.max(28 * s, textWidth * 0.24);
    const sweepGrad = ctx.createLinearGradient(
      sweepCenter - sweepHalf,
      cy,
      sweepCenter + sweepHalf,
      cy
    );
    sweepGrad.addColorStop(0, 'rgba(255, 252, 236, 0)');
    sweepGrad.addColorStop(0.5, 'rgba(255, 253, 245, 0.56)');
    sweepGrad.addColorStop(1, 'rgba(255, 252, 236, 0)');
    ctx.fillStyle = sweepGrad;
    fillTrackedText(ctx, title, cx, cy, tracking);
  }

  // Subtle deterministic drifting golden ember motes around the title banner
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const normX = ((i + 0.5) / 6 - 0.5) * 2;
    const mx =
      cx +
      normX * (textWidth * 0.56 + 34 * s) +
      Math.sin(timeSec * (0.7 + i * 0.14) + i * 2.1) * 14 * s;
    const my =
      cy +
      Math.cos(timeSec * (0.95 + i * 0.17) + i * 1.7) * 18 * s -
      (i % 2 === 0 ? 4 : -4) * s;
    const twinkle = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(timeSec * (2.3 + i * 0.45) + i * 1.9));
    const moteR = (1.5 + (i % 3) * 0.55) * s;

    ctx.shadowColor = 'rgba(255, 214, 122, 0.9)';
    ctx.shadowBlur = 7 * s;
    ctx.fillStyle = `rgba(255, 234, 176, ${(twinkle * 0.78 * entrance).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(mx, my, moteR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

export function drawAnimatedChannelTitleOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  globalTimeSec: number,
  overlay: OverlayConfig
): void {
  if (overlay.showChannelTitle === false) return;
  const s = height / 1080;
  drawReveloraChannelTitle(ctx, width, height, globalTimeSec, s);
}

function drawYouTubeSubscribeButton(
  ctx: CanvasRenderingContext2D,
  _width: number,
  height: number,
  timeSec: number,
  s: number,
  visibilityAlpha = 1
): void {
  const entrance = smoothstep(0.35, 1.2, timeSec) * clamp(visibilityAlpha, 0, 1);
  if (entrance <= 0.005) return;

  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 2.1);
  const floatY = Math.sin(timeSec * 1.25) * 2.0 * s;
  const breathScale = 1 + Math.sin(timeSec * 2.1) * 0.022;
  const sheenPhase = (timeSec % 4.4) / 4.4;
  const sheenActive = sheenPhase < 0.28 ? sheenPhase / 0.28 : -1;

  // Periodic gentle bell ring every 6.0s for 1.35s
  const bellCycle = timeSec % 6.0;
  const bellSwing =
    bellCycle > 1.0 && bellCycle < 2.35
      ? Math.sin((bellCycle - 1.0) * 14.5) *
        0.24 *
        Math.sin(((bellCycle - 1.0) / 1.35) * Math.PI)
      : 0;
  const bellGlow =
    bellCycle > 1.0 && bellCycle < 2.35
      ? Math.sin(((bellCycle - 1.0) / 1.35) * Math.PI)
      : 0;

  const b = s * 1.44;
  const btnW = 224 * b;
  const btnH = 48 * b;
  // Lower-left frame placement
  const btnX = Math.round(48 * s);
  const btnY = height * 0.935 - btnH + floatY + (1 - entrance) * 16 * s;
  const radius = btnH * 0.5;
  const haloCx = btnX + btnW * 0.5;
  const haloCy = btnY + btnH * 0.5;

  ctx.save();
  ctx.globalAlpha = entrance;
  ctx.translate(haloCx, haloCy);
  ctx.scale(breathScale, breathScale);
  ctx.translate(-haloCx, -haloCy);

  // Vivid glowing crimson outer aura behind the lower-left Subscribe button
  ctx.save();
  ctx.translate(haloCx, haloCy);
  ctx.scale(1, 0.58);
  const haloRadius = btnW * (0.76 + pulse * 0.08);
  const haloGrad = ctx.createRadialGradient(0, 0, btnH * 0.22, 0, 0, haloRadius);
  haloGrad.addColorStop(0, `rgba(255, 34, 34, ${(0.54 + pulse * 0.20).toFixed(3)})`);
  haloGrad.addColorStop(0.42, `rgba(255, 58, 38, ${(0.30 + pulse * 0.14).toFixed(3)})`);
  haloGrad.addColorStop(0.75, `rgba(225, 18, 18, ${(0.12 + pulse * 0.06).toFixed(3)})`);
  haloGrad.addColorStop(1, 'rgba(220, 12, 12, 0)');
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Soft expanding pulse halo ring around Subscribe button
  const ringCycle = (timeSec % 3.2) / 3.2;
  if (ringCycle < 0.78) {
    const ringT = ringCycle / 0.78;
    const expand = ringT * 14 * b;
    const ringAlpha = (1 - ringT) * 0.52 * entrance;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 92, 82, ${ringAlpha.toFixed(3)})`;
    ctx.lineWidth = Math.max(1.2, 2.2 * b * (1 - ringT * 0.5));
    ctx.beginPath();
    ctx.roundRect(
      btnX - expand,
      btnY - expand * 0.65,
      btnW + expand * 2,
      btnH + expand * 1.3,
      radius + expand
    );
    ctx.stroke();
    ctx.restore();
  }

  // Button body with luminous YouTube red glow bloom
  ctx.save();
  ctx.shadowColor = `rgba(255, 42, 42, ${(0.68 + pulse * 0.22).toFixed(3)})`;
  ctx.shadowBlur = (22 + pulse * 14) * b;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2 * b;

  const bgGrad = ctx.createLinearGradient(btnX, btnY, btnX, btnY + btnH);
  bgGrad.addColorStop(0, '#FF4444');
  bgGrad.addColorStop(0.5, '#E61212');
  bgGrad.addColorStop(1, '#B10606');
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.roundRect(btnX, btnY, btnW, btnH, radius);
  ctx.fill();
  ctx.restore();

  // Luminous glowing rim
  ctx.save();
  ctx.shadowColor = `rgba(255, 112, 98, ${(0.66 + pulse * 0.24).toFixed(3)})`;
  ctx.shadowBlur = (9 + pulse * 6) * b;
  ctx.strokeStyle = `rgba(255, 224, 214, ${(0.62 + pulse * 0.24).toFixed(3)})`;
  ctx.lineWidth = Math.max(1.2, 1.8 * b);
  ctx.beginPath();
  ctx.roundRect(btnX + 0.5 * b, btnY + 0.5 * b, btnW - 1 * b, btnH - 1 * b, radius);
  ctx.stroke();
  ctx.restore();

  // Periodic smooth sheen sweep clipped inside button
  if (sheenActive >= 0) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnW, btnH, radius);
    ctx.clip();
    const sweepX = btnX - btnW * 0.35 + sheenActive * btnW * 1.7;
    const sheenGrad = ctx.createLinearGradient(
      sweepX - 42 * b,
      btnY,
      sweepX + 42 * b,
      btnY + btnH
    );
    sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    sheenGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.38)');
    sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheenGrad;
    ctx.fillRect(btnX, btnY, btnW, btnH);
    ctx.restore();
  }

  // White YouTube Play Icon badge (left) with soft glow
  const iconW = 29 * b;
  const iconH = 20.5 * b;
  const iconX = btnX + 16 * b;
  const iconY = haloCy - iconH * 0.5;
  ctx.save();
  ctx.shadowColor = `rgba(255, 255, 255, ${(0.35 + pulse * 0.25).toFixed(3)})`;
  ctx.shadowBlur = (6 + pulse * 4) * b;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(iconX, iconY, iconW, iconH, 5.5 * b);
  ctx.fill();

  // Red play triangle inside white YouTube badge
  const triCx = iconX + iconW * 0.52;
  const triCy = haloCy;
  const triR = 4.9 * b;
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#D90E0E';
  ctx.beginPath();
  ctx.moveTo(triCx - triR * 0.65, triCy - triR * 0.92);
  ctx.lineTo(triCx + triR * 1.05, triCy);
  ctx.lineTo(triCx - triR * 0.65, triCy + triR * 0.92);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Crisp "SUBSCRIBE" label (center)
  const labelSize = Math.max(12, Math.round(16.5 * b));
  ctx.save();
  ctx.font = `700 ${labelSize}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = `rgba(255, 235, 225, ${(0.34 + pulse * 0.24).toFixed(3)})`;
  ctx.shadowBlur = (6 + pulse * 4) * b;
  ctx.shadowOffsetY = 0.5 * b;
  const labelText = 'SUBSCRIBE';
  const labelCenterX = btnX + 119 * b;
  fillTrackedText(ctx, labelText, labelCenterX, haloCy + 0.5 * b, 1.2 * b);
  ctx.restore();

  // Animated notification bell (right)
  const bellX = btnX + btnW - 25 * b;
  const bellY = haloCy;
  ctx.save();
  ctx.translate(bellX, bellY - 6 * b);
  ctx.rotate(bellSwing);
  ctx.translate(0, 6 * b);

  ctx.shadowColor = `rgba(255, 245, 225, ${(0.35 + bellGlow * 0.45).toFixed(3)})`;
  ctx.shadowBlur = (4 + bellGlow * 8) * b;
  ctx.fillStyle = '#FFFFFF';
  // Bell dome
  ctx.beginPath();
  ctx.moveTo(-6.2 * b, 3.8 * b);
  ctx.lineTo(-4.8 * b, 1.4 * b);
  ctx.quadraticCurveTo(-4.6 * b, -5.2 * b, 0, -5.6 * b);
  ctx.quadraticCurveTo(4.6 * b, -5.2 * b, 4.8 * b, 1.4 * b);
  ctx.lineTo(6.2 * b, 3.8 * b);
  ctx.closePath();
  ctx.fill();

  // Bell top knob
  ctx.beginPath();
  ctx.arc(0, -6.5 * b, 1.4 * b, 0, Math.PI * 2);
  ctx.fill();

  // Bell clapper
  ctx.beginPath();
  ctx.arc(0, 5.2 * b, 1.9 * b, 0, Math.PI);
  ctx.fill();

  // Gentle soundwave arcs while bell rings
  if (bellGlow > 0.04) {
    ctx.strokeStyle = `rgba(255, 245, 220, ${(bellGlow * 0.88).toFixed(3)})`;
    ctx.lineWidth = Math.max(1, 1.4 * b);
    ctx.beginPath();
    ctx.arc(-6.5 * b, -1 * b, 4 * b, Math.PI * 0.72, Math.PI * 1.28);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(6.5 * b, -1 * b, 4 * b, -Math.PI * 0.28, Math.PI * 0.28);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}

function drawNextVideoTeaserCard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  globalTimeSec: number,
  teaserStart: number,
  teaserEnd: number,
  overlay: OverlayConfig,
  s: number
): void {
  if (globalTimeSec < teaserStart || globalTimeSec > teaserEnd) return;
  const img = getCachedThumbnailImage(overlay.endScreenThumbnailSrc);
  const windowDur = Math.max(1.5, teaserEnd - teaserStart);
  const localT = globalTimeSec - teaserStart;
  const remaining = teaserEnd - globalTimeSec;

  // Distinct animated appearance & disappearance
  const appearDur = Math.min(1.15, windowDur * 0.24);
  const disappearDur = Math.min(1.05, windowDur * 0.22);

  const appearRaw = clamp(localT / Math.max(0.05, appearDur), 0, 1);
  const appearEase = easeOutCubic(appearRaw);

  const disappearRem = clamp(remaining / Math.max(0.05, disappearDur), 0, 1);
  const exitEase = 1 - smoothstep(0, 1, disappearRem);

  const alpha = clamp(appearEase * (1 - exitEase), 0, 1);
  if (alpha <= 0.005) return;

  const cs = s * 1.25;
  const cardW = 432 * cs;
  const pad = 11 * cs;
  const headerH = 30 * cs;
  const footerH = 38 * cs;
  const thumbW = cardW - pad * 2;
  const thumbH = Math.round(thumbW * (9 / 16));
  const cardH = pad + headerH + thumbH + footerH + pad * 0.7;

  const bobY = Math.sin(localT * 1.45) * 3.0 * cs;
  const enterShiftX = (1 - appearEase) * 86 * cs;
  const enterShiftY = (1 - appearEase) * 24 * cs;
  const exitShiftX = exitEase * 68 * cs;
  const exitShiftY = exitEase * 30 * cs;

  const cardX = width - cardW - 48 * s + enterShiftX + exitShiftX;
  const cardY = height * 0.935 - cardH + bobY + enterShiftY + exitShiftY;

  const scale = lerp(0.8, 1.0, appearEase) * (1 - exitEase * 0.16);
  const centerX = cardX + cardW * 0.5;
  const centerY = cardY + cardH * 0.5;
  const pulse = 0.5 + 0.5 * Math.sin(localT * 2.4);
  const progressFrac = clamp(localT / windowDur, 0, 1);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(centerX, centerY);
  ctx.scale(scale, scale);
  ctx.translate(-centerX, -centerY);

  // Warm antique-gold ambient glow aura behind deep navy card
  ctx.save();
  ctx.shadowColor = `rgba(212, 175, 55, ${(0.42 + pulse * 0.22).toFixed(3)})`;
  ctx.shadowBlur = (28 + pulse * 12) * cs;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 8 * cs;
  ctx.fillStyle = 'rgba(11, 18, 33, 0.94)';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 16 * cs);
  ctx.fill();
  ctx.restore();

  // Crisp antique gold highlight border
  ctx.save();
  ctx.strokeStyle = `rgba(212, 175, 55, ${(0.58 + pulse * 0.28).toFixed(3)})`;
  ctx.lineWidth = Math.max(1.2, 2.0 * cs);
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 16 * cs);
  ctx.stroke();
  ctx.restore();

  // Header bar: glowing antique-gold dot + "NEXT STORY" + countdown
  const headerMidY = cardY + pad + headerH * 0.44;
  ctx.save();
  ctx.fillStyle = '#D4AF37';
  ctx.shadowColor = 'rgba(212, 175, 55, 0.85)';
  ctx.shadowBlur = 8 * cs;
  ctx.beginPath();
  ctx.arc(cardX + pad + 7 * cs, headerMidY, 4.2 * cs, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.font = `700 ${Math.max(12, Math.round(13.5 * cs))}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#E5B94C';
  ctx.fillText('NEXT STORY', cardX + pad + 18 * cs, headerMidY + 0.5 * cs);

  const secsLeft = Math.max(1, Math.ceil(remaining));
  ctx.font = `500 ${Math.max(11, Math.round(12 * cs))}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(245, 239, 226, 0.72)';
  ctx.fillText(`IN ${secsLeft}s`, cardX + cardW - pad - 4 * cs, headerMidY + 0.5 * cs);
  ctx.restore();

  // 16:9 Thumbnail Viewport with subtle Ken Burns zoom & sheen sweep
  const thumbX = cardX + pad;
  const thumbY = cardY + pad + headerH;
  const thumbR = 10 * cs;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(thumbX, thumbY, thumbW, thumbH, thumbR);
  ctx.clip();

  if (img) {
    const kbZoom = 1 + progressFrac * 0.045;
    const drawW = thumbW * kbZoom;
    const drawH = thumbH * kbZoom;
    const drawX = thumbX - (drawW - thumbW) * 0.5;
    const drawY = thumbY - (drawH - thumbH) * 0.5;
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  } else {
    const fallbackGrad = ctx.createLinearGradient(thumbX, thumbY, thumbX + thumbW, thumbY + thumbH);
    fallbackGrad.addColorStop(0, '#1B2A4A');
    fallbackGrad.addColorStop(1, '#0A1120');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(thumbX, thumbY, thumbW, thumbH);
  }

  // Subtle top/bottom edge vignette on thumbnail
  const thumbShade = ctx.createLinearGradient(thumbX, thumbY, thumbX, thumbY + thumbH);
  thumbShade.addColorStop(0, 'rgba(0, 0, 0, 0.05)');
  thumbShade.addColorStop(0.7, 'rgba(0, 0, 0, 0.05)');
  thumbShade.addColorStop(1, 'rgba(10, 17, 32, 0.4)');
  ctx.fillStyle = thumbShade;
  ctx.fillRect(thumbX, thumbY, thumbW, thumbH);

  // Light sheen sweep on appearance and every ~4.0s
  const sheenPhase = (localT % 4.0) / 4.0;
  if (sheenPhase < 0.28) {
    const sheenT = sheenPhase / 0.28;
    const sweepX = thumbX - thumbW * 0.3 + sheenT * thumbW * 1.6;
    const sheenGrad = ctx.createLinearGradient(
      sweepX - 55 * cs,
      thumbY,
      sweepX + 55 * cs,
      thumbY + thumbH
    );
    sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    sheenGrad.addColorStop(0.5, 'rgba(255, 250, 232, 0.32)');
    sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheenGrad;
    ctx.fillRect(thumbX, thumbY, thumbW, thumbH);
  }

  // Centered subtle translucent play indicator badge
  const playCx = thumbX + thumbW * 0.5;
  const playCy = thumbY + thumbH * 0.5;
  const playR = (22 + pulse * 1.8) * cs;
  ctx.save();
  ctx.fillStyle = 'rgba(18, 14, 10, 0.62)';
  ctx.strokeStyle = `rgba(255, 214, 130, ${(0.72 + pulse * 0.24).toFixed(3)})`;
  ctx.lineWidth = Math.max(1.5, 2.2 * cs);
  ctx.beginPath();
  ctx.arc(playCx, playCy, playR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const tri = playR * 0.44;
  ctx.fillStyle = '#FFF9EE';
  ctx.beginPath();
  ctx.moveTo(playCx - tri * 0.62, playCy - tri * 0.92);
  ctx.lineTo(playCx + tri * 1.05, playCy);
  ctx.lineTo(playCx - tri * 0.62, playCy + tri * 0.92);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.restore();

  // Inner border on thumbnail frame
  ctx.strokeStyle = 'rgba(255, 228, 178, 0.35)';
  ctx.lineWidth = Math.max(1, 1.2 * cs);
  ctx.beginPath();
  ctx.roundRect(thumbX, thumbY, thumbW, thumbH, thumbR);
  ctx.stroke();

  // Teaser title & animated countdown progress bar
  const titleText =
    overlay.endScreenTeaserTitle?.trim() ||
    'Jesus of Nazareth: From Galilee to the Empty Tomb';
  const titleY = thumbY + thumbH + 17 * cs;
  ctx.save();
  ctx.font = `600 ${Math.max(12, Math.round(14.5 * cs))}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#F5EFE2';
  let displayTitle = titleText;
  const maxTextW = thumbW - 4 * cs;
  while (displayTitle.length > 8 && ctx.measureText(displayTitle).width > maxTextW) {
    displayTitle = displayTitle.slice(0, -2).trimEnd() + '…';
  }
  ctx.fillText(displayTitle, thumbX + 2 * cs, titleY);
  ctx.restore();

  // Progress bar at bottom of card
  const barY = cardY + cardH - pad * 0.85;
  const barH = Math.max(2.5, 4 * cs);
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.roundRect(thumbX, barY, thumbW, barH, barH * 0.5);
  ctx.fill();

  const fillW = Math.max(barH, thumbW * progressFrac);
  const barGrad = ctx.createLinearGradient(thumbX, barY, thumbX + fillW, barY);
  barGrad.addColorStop(0, '#D4AF37');
  barGrad.addColorStop(1, '#B91C1C');
  ctx.fillStyle = barGrad;
  ctx.beginPath();
  ctx.roundRect(thumbX, barY, fillW, barH, barH * 0.5);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

export function drawDocumentaryBrandingOverlays(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  globalTimeSec: number,
  overlay: OverlayConfig,
  totalDurationSec = 60
): void {
  const s = height / 1080;
  const safeDur = Math.max(4, totalDurationSec);

  if (overlay.showChannelTitle !== false) {
    drawReveloraChannelTitle(ctx, width, height, globalTimeSec, s);
  }

  if (overlay.showSubscribeButton !== false) {
    const fadeOut =
      safeDur - globalTimeSec < 0.45
        ? smoothstep(0, 0.45, Math.max(0, safeDur - globalTimeSec))
        : 1;
    drawYouTubeSubscribeButton(ctx, width, height, globalTimeSec, s, fadeOut);
  }

  if (overlay.endScreenThumbnailSrc) {
    const teaserStart =
      safeDur > 11.5 ? safeDur - 10.0 : Math.max(0.5, safeDur * 0.35);
    const teaserEnd = safeDur;

    drawNextVideoTeaserCard(
      ctx,
      width,
      height,
      globalTimeSec,
      teaserStart,
      teaserEnd,
      overlay,
      s
    );
  }
}
