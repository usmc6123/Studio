import type {
  AiDesignLayoutResult,
  AiMagicWriteResult,
  StockPhotoItem,
} from '../types/design';

export interface BackgroundAnalysisResult {
  strategy: 'flood' | 'subject-mask';
  backgroundColors: string[];
  tolerance: number;
  subjectBox: { x: number; y: number; w: number; h: number };
  subjectLabel: string;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function generateMagicWrite(
  prompt: string,
  tone: string
): Promise<AiMagicWriteResult> {
  return postJson<AiMagicWriteResult>('/api/ai/magic-write', { prompt, tone });
}

export async function generateDesignFromDescription(
  prompt: string,
  width: number,
  height: number
): Promise<AiDesignLayoutResult> {
  return postJson<AiDesignLayoutResult>('/api/ai/describe-design', {
    prompt,
    width,
    height,
  });
}

export async function generateAiArtwork(
  prompt: string,
  style: string,
  aspectRatio: '1:1' | '16:9' | '4:3' | '3:4'
): Promise<{ dataUrl: string; width: number; height: number }> {
  return postJson<{ dataUrl: string; width: number; height: number }>(
    '/api/ai/generate-image',
    { prompt, style, aspectRatio }
  );
}

export async function analyzeImageBackground(
  imageDataUrl: string
): Promise<BackgroundAnalysisResult> {
  return postJson<BackgroundAnalysisResult>('/api/ai/remove-background', {
    imageDataUrl,
  });
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [255, 255, 255];
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Executes pixel-level background removal guided by Gemini's vision analysis.
 * Supports border flood-fill with soft alpha feathering for clean backgrounds,
 * and smooth subject-preserving oval/box matte feathering for busy scenes.
 */
export async function applyAiBackgroundRemoval(
  sourceDataUrl: string,
  analysis: BackgroundAnalysisResult
): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode selected image.'));
    el.src = sourceDataUrl;
  });

  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Sample border corners in addition to Gemini's identified background colors
  const bgSamples: Array<[number, number, number]> = (analysis.backgroundColors || [])
    .slice(0, 4)
    .map(hexToRgb);

  const cornerCoords = [
    [2, 2],
    [w - 3, 2],
    [2, h - 3],
    [w - 3, h - 3],
  ];
  for (const [cx, cy] of cornerCoords) {
    const idx = (Math.max(0, Math.min(h - 1, cy)) * w + Math.max(0, Math.min(w - 1, cx))) * 4;
    bgSamples.push([data[idx], data[idx + 1], data[idx + 2]]);
  }

  const tol = Math.max(22, Math.min(82, Number(analysis.tolerance) || 44));
  const softTol = tol + 24;

  const box = analysis.subjectBox || { x: 0.12, y: 0.1, w: 0.76, h: 0.8 };
  const sbX1 = Math.max(0, Math.min(1, box.x)) * w;
  const sbY1 = Math.max(0, Math.min(1, box.y)) * h;
  const sbX2 = Math.max(sbX1 + w * 0.15, Math.min(1, box.x + box.w) * w);
  const sbY2 = Math.max(sbY1 + h * 0.15, Math.min(1, box.y + box.h) * h);
  const cx = (sbX1 + sbX2) / 2;
  const cy = (sbY1 + sbY2) / 2;
  const rx = Math.max(10, (sbX2 - sbX1) / 2);
  const ry = Math.max(10, (sbY2 - sbY1) / 2);

  const minColorDist = (r: number, g: number, b: number) => {
    let best = 999;
    for (let i = 0; i < bgSamples.length; i++) {
      const [sr, sg, sb] = bgSamples[i];
      const dr = r - sr;
      const dg = g - sg;
      const db = b - sb;
      const dist = Math.sqrt(dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11) * 1.45;
      if (dist < best) best = dist;
    }
    return best;
  };

  // Border-seeded BFS flood fill to strip connected background pixels cleanly
  const visited = new Uint8Array(w * h);
  const bgMask = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const tryEnqueue = (px: number, py: number) => {
    const pos = py * w + px;
    if (visited[pos]) return;
    visited[pos] = 1;
    const i = pos * 4;
    const dist = minColorDist(data[i], data[i + 1], data[i + 2]);
    if (dist <= softTol) {
      bgMask[pos] = dist <= tol ? 2 : 1; // 2 = full remove, 1 = feather
      queue[tail++] = pos;
    }
  };

  for (let x = 0; x < w; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    tryEnqueue(0, y);
    tryEnqueue(w - 1, y);
  }

  let removedCount = 0;
  while (head < tail) {
    const pos = queue[head++];
    removedCount++;
    const x = pos % w;
    const y = (pos - x) / w;
    if (x > 0) tryEnqueue(x - 1, y);
    if (x < w - 1) tryEnqueue(x + 1, y);
    if (y > 0) tryEnqueue(x, y - 1);
    if (y < h - 1) tryEnqueue(x, y + 1);
  }

  const useSubjectFallback =
    analysis.strategy === 'subject-mask' || removedCount < w * h * 0.04;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const pos = y * w + x;
      const i = pos * 4;

      if (bgMask[pos] === 2) {
        data[i + 3] = 0;
      } else if (bgMask[pos] === 1) {
        const dist = minColorDist(data[i], data[i + 1], data[i + 2]);
        const alphaFactor = Math.max(0, Math.min(1, (dist - tol) / (softTol - tol)));
        data[i + 3] = Math.round(data[i + 3] * alphaFactor);
      } else if (useSubjectFallback) {
        // Softly feather pixels strictly outside Gemini's subject bounding ellipse
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        const radial = Math.sqrt(nx * nx + ny * ny);
        if (radial > 1.18) {
          data[i + 3] = 0;
        } else if (radial > 0.94) {
          const factor = 1 - (radial - 0.94) / 0.24;
          data[i + 3] = Math.round(data[i + 3] * Math.max(0, factor));
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return off.toDataURL('image/png');
}

export async function searchStockPhotos(
  query: string,
  page = 1
): Promise<{ provider: 'pexels' | 'unsplash' | 'curated'; items: StockPhotoItem[]; error?: string }> {
  const res = await fetch(
    `/api/stock/search?q=${encodeURIComponent(query)}&page=${page}`
  );
  const data = (await res.json().catch(() => ({
    provider: 'curated',
    items: [],
  }))) as {
    provider: 'pexels' | 'unsplash' | 'curated';
    items: StockPhotoItem[];
    error?: string;
  };
  return data;
}
