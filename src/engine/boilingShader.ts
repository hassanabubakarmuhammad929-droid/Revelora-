class BoilingLine2DProcessor {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null = null;
  private outImg: ImageData | null = null;

  constructor() {
    this.canvas = document.createElement('canvas');
  }

  private ensureContext(w: number, h: number): CanvasRenderingContext2D | null {
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.outImg = null;
    }
    if (!this.ctx) {
      this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    }
    return this.ctx;
  }

  process(
    sourceCanvas: HTMLCanvasElement,
    timeSec: number,
    intensity: number,
    boilFps: number,
    clampEdges = false
  ): HTMLCanvasElement {
    if (intensity <= 0.01) {
      return sourceCanvas;
    }

    const w = sourceCanvas.width;
    const h = sourceCanvas.height;
    if (w <= 0 || h <= 0) return sourceCanvas;

    const srcCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
    const dstCtx = this.ensureContext(w, h);
    if (!srcCtx || !dstCtx) return sourceCanvas;

    const srcImg = srcCtx.getImageData(0, 0, w, h);
    const src = srcImg.data;

    if (!this.outImg || this.outImg.width !== w || this.outImg.height !== h) {
      this.outImg = dstCtx.createImageData(w, h);
    }
    const dst = this.outImg.data;
    // Clear output buffer once before copying displaced ink pixels
    dst.fill(0);

    // Find tight non-transparent bounding box via 32-bit scan (skips ~85% empty pixels)
    const src32 = new Uint32Array(src.buffer, src.byteOffset, src.byteLength >> 2);
    let minY = h;
    let maxY = -1;
    let minX = w;
    let maxX = -1;
    for (let y = 0; y < h; y++) {
      const rowOff = y * w;
      for (let x = 0; x < w; x++) {
        if (src32[rowOff + x] !== 0) {
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
        }
      }
    }

    if (maxY < minY || maxX < minX) {
      dstCtx.putImageData(this.outImg, 0, 0);
      return this.canvas;
    }

    const stepTime =
      boilFps >= 60 ? timeSec : Math.floor(timeSec * boilFps) / Math.max(1, boilFps);
    const resScale = Math.max(0.75, h / 720);
    // Gentle low-frequency spatial contour wave + bilinear sub-pixel sampling prevents any scanline cracks or jagged tears
    const amp = intensity * 0.72 * resScale;
    const phaseA = stepTime * 7.4;
    const phaseB = stepTime * 13.8;

    const pad = Math.ceil(amp) + 3;
    const yStart = Math.max(0, minY - pad);
    const yEnd = Math.min(h - 1, maxY + pad);
    const xStart = Math.max(0, minX - pad);
    const xEnd = Math.min(w - 1, maxX + pad);
    const wMax = w - 1;
    const hMax = h - 1;

    for (let y = yStart; y <= yEnd; y++) {
      const rowWaveX =
        Math.sin(y * 0.022 + phaseA) * 0.65 +
        Math.cos(y * 0.041 + phaseB) * 0.35;
      const dx = rowWaveX * amp;
      const rowWaveY = Math.sin(y * 0.019 + phaseB * 0.7) * 0.45 * amp;
      const dstRow = y * w;

      for (let x = xStart; x <= xEnd; x++) {
        const dy = rowWaveY + Math.cos(x * 0.024 + phaseA * 1.1) * 0.55 * amp;
        const fx = x - dx;
        const fy = y - dy;

        if (!clampEdges && (fx < -1 || fx > w || fy < -1 || fy > h)) {
          continue;
        }

        const x0Raw = Math.floor(fx);
        const y0Raw = Math.floor(fy);
        const tx = fx - x0Raw;
        const ty = fy - y0Raw;

        const x0 = clampEdges ? Math.max(0, Math.min(wMax, x0Raw)) : x0Raw;
        const y0 = clampEdges ? Math.max(0, Math.min(hMax, y0Raw)) : y0Raw;
        const x1 = clampEdges ? Math.max(0, Math.min(wMax, x0Raw + 1)) : x0Raw + 1;
        const y1 = clampEdges ? Math.max(0, Math.min(hMax, y0Raw + 1)) : y0Raw + 1;

        const i00 = x0 >= 0 && x0 <= wMax && y0 >= 0 && y0 <= hMax ? (y0 * w + x0) << 2 : -1;
        const i10 = x1 >= 0 && x1 <= wMax && y0 >= 0 && y0 <= hMax ? (y0 * w + x1) << 2 : -1;
        const i01 = x0 >= 0 && x0 <= wMax && y1 >= 0 && y1 <= hMax ? (y1 * w + x0) << 2 : -1;
        const i11 = x1 >= 0 && x1 <= wMax && y1 >= 0 && y1 <= hMax ? (y1 * w + x1) << 2 : -1;

        const a00 = i00 >= 0 ? src[i00 + 3] : 0;
        const a10 = i10 >= 0 ? src[i10 + 3] : 0;
        const a01 = i01 >= 0 ? src[i01 + 3] : 0;
        const a11 = i11 >= 0 ? src[i11 + 3] : 0;
        if ((a00 | a10 | a01 | a11) === 0) continue;

        const w00 = (1 - tx) * (1 - ty);
        const w10 = tx * (1 - ty);
        const w01 = (1 - tx) * ty;
        const w11 = tx * ty;

        const aSum = a00 * w00 + a10 * w10 + a01 * w01 + a11 * w11;
        if (aSum < 0.5) continue;

        const rSum =
          (i00 >= 0 ? src[i00] * a00 : 0) * w00 +
          (i10 >= 0 ? src[i10] * a10 : 0) * w10 +
          (i01 >= 0 ? src[i01] * a01 : 0) * w01 +
          (i11 >= 0 ? src[i11] * a11 : 0) * w11;
        const gSum =
          (i00 >= 0 ? src[i00 + 1] * a00 : 0) * w00 +
          (i10 >= 0 ? src[i10 + 1] * a10 : 0) * w10 +
          (i01 >= 0 ? src[i01 + 1] * a01 : 0) * w01 +
          (i11 >= 0 ? src[i11 + 1] * a11 : 0) * w11;
        const bSum =
          (i00 >= 0 ? src[i00 + 2] * a00 : 0) * w00 +
          (i10 >= 0 ? src[i10 + 2] * a10 : 0) * w10 +
          (i01 >= 0 ? src[i01 + 2] * a01 : 0) * w01 +
          (i11 >= 0 ? src[i11 + 2] * a11 : 0) * w11;

        const invA = 1 / aSum;
        const d4 = (dstRow + x) << 2;
        dst[d4] = Math.round(rSum * invA);
        dst[d4 + 1] = Math.round(gSum * invA);
        dst[d4 + 2] = Math.round(bSum * invA);
        dst[d4 + 3] = Math.min(255, Math.round(aSum));
      }
    }

    dstCtx.putImageData(this.outImg, 0, 0);
    return this.canvas;
  }
}

let sharedProcessor: BoilingLine2DProcessor | null = null;

export function applyBoilingLineShader(
  sourceCanvas: HTMLCanvasElement,
  timeSec: number,
  intensity: number,
  boilFps: 12 | 24 | 60,
  clampEdges = false
): HTMLCanvasElement {
  if (!sharedProcessor) {
    sharedProcessor = new BoilingLine2DProcessor();
  }
  return sharedProcessor.process(sourceCanvas, timeSec, intensity, boilFps, clampEdges);
}
