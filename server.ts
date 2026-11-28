import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_TEXT = 'gemini-4-hydrogen';

const ALLOWED_PROXY_HOSTS = new Set([
  'images.pexels.com',
  'images.unsplash.com',
  'plus.unsplash.com',
]);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getHttpErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : 'Unexpected server error.';
  const lower = raw.toLowerCase();
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('not configured')) {
    return {
      status: 400,
      message:
        'Please verify your GEMINI_API_KEY in Settings > Secrets to use AI features.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429')) {
    return {
      status: 429,
      message:
        'Gemini rate limit reached. Please wait a moment or check your quota in Settings > Secrets.',
    };
  }
  return { status: 500, message: 'AI request could not be completed. Please try again.' };
}

/**
 * Strips any unsafe SVG tags/attributes before returning AI-generated vector art.
 */
function sanitizeSvg(rawSvg: string): string {
  const match = rawSvg.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) {
    throw new Error('Could not generate valid vector artwork for that prompt.');
  }
  let svg = match[0];
  svg = svg.replace(/<(script|foreignObject|iframe|object|embed|style)[\s\S]*?<\/\1>/gi, '');
  svg = svg.replace(/<(script|foreignObject|iframe|object|embed)[^>]*\/?>/gi, '');
  svg = svg.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  svg = svg.replace(/(?:xlink:)?href\s*=\s*("[^"]*"|'[^']*')/gi, (m, val: string) => {
    const clean = val.slice(1, -1).trim();
    return clean.startsWith('#') ? m : '';
  });
  svg = svg.replace(/javascript\s*:/gi, '');
  if (!/xmlns=/i.test(svg)) {
    svg = svg.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  return svg;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  // 1. Magic Write — Generate headlines & copy via Gemini
  app.post('/api/ai/magic-write', async (req: Request, res: Response) => {
    try {
      const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      const tone = typeof req.body?.tone === 'string' ? req.body.tone.trim() : 'modern';
      if (!prompt || prompt.length > 600) {
        res.status(400).json({ error: 'Please provide a short prompt (under 600 characters).' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: `Create graphic design copy for: "${prompt}". Tone: ${tone}. Keep headlines punchy (3-7 words), subheading crisp (6-14 words), body concise (15-28 words), and 3 alternative short headlines.`,
        config: {
          systemInstruction:
            'You are a senior brand copywriter crafting crisp copy for posters, social graphics, and marketing cards.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              subheading: { type: Type.STRING },
              body: { type: Type.STRING },
              cta: { type: Type.STRING },
              alternatives: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['headline', 'subheading', 'body', 'cta', 'alternatives'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const { status, message } = getHttpErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 2. Describe a Design — Generate a complete editable starting layout
  app.post('/api/ai/describe-design', async (req: Request, res: Response) => {
    try {
      const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      const width = Math.min(2400, Math.max(300, Number(req.body?.width) || 900));
      const height = Math.min(2400, Math.max(300, Number(req.body?.height) || 600));

      if (!prompt || prompt.length > 800) {
        res.status(400).json({ error: 'Please describe the design you want (under 800 characters).' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: `Design a visually striking, well-balanced graphic layout on a ${width}x${height} px canvas for: "${prompt}".
Return 6 to 10 layered elements in back-to-front order (decorative shapes first, then headline, subheading, body/footer text, and optional CTA button).
Use coordinates strictly inside [0..${width}] x [0..${height}] with generous margins and strong typography hierarchy.
Available fonts: "Bricolage Grotesque", "Plus Jakarta Sans", "Playfair Display", "DM Sans", "Oswald", "Lora", "Montserrat", "Outfit", "JetBrains Mono".`,
        config: {
          systemInstruction:
            'You are an award-winning graphic designer creating structured vector layouts. Ensure strong contrast between text and background colors, clean spacing, and zero overlapping text blocks.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              backgroundColor: { type: Type.STRING },
              elements: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    kind: {
                      type: Type.STRING,
                      description: 'One of: rect, circle, triangle, star, line, text',
                    },
                    left: { type: Type.NUMBER },
                    top: { type: Type.NUMBER },
                    width: { type: Type.NUMBER },
                    height: { type: Type.NUMBER },
                    radius: { type: Type.NUMBER },
                    fill: { type: Type.STRING },
                    stroke: { type: Type.STRING },
                    strokeWidth: { type: Type.NUMBER },
                    rx: { type: Type.NUMBER },
                    opacity: { type: Type.NUMBER },
                    angle: { type: Type.NUMBER },
                    text: { type: Type.STRING },
                    fontFamily: { type: Type.STRING },
                    fontSize: { type: Type.NUMBER },
                    fontWeight: { type: Type.STRING },
                    textAlign: { type: Type.STRING },
                  },
                  required: ['kind', 'left', 'top', 'fill'],
                },
              },
            },
            required: ['name', 'backgroundColor', 'elements'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const { status, message } = getHttpErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. AI Image Generation — Bespoke layered vector artwork generated by Gemini
  app.post('/api/ai/generate-image', async (req: Request, res: Response) => {
    try {
      const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      const style = typeof req.body?.style === 'string' ? req.body.style.trim() : 'editorial illustration';
      const aspectRatio = typeof req.body?.aspectRatio === 'string' ? req.body.aspectRatio : '1:1';

      if (!prompt || prompt.length > 600) {
        res.status(400).json({ error: 'Please enter an image prompt (under 600 characters).' });
        return;
      }

      const dimensions: Record<string, [number, number]> = {
        '1:1': [800, 800],
        '16:9': [960, 540],
        '4:3': [800, 600],
        '3:4': [600, 800],
      };
      const [vbW, vbH] = dimensions[aspectRatio] ?? [800, 800];

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: `Generate a rich, polished, gallery-grade standalone SVG illustration for: "${prompt}".
Visual style: ${style}.
Canvas viewBox: "0 0 ${vbW} ${vbH}" with width="${vbW}" height="${vbH}".
Use layered <defs> linearGradient/radialGradient definitions, smooth <path> shapes, subtle shadows/highlights, and refined color harmony. Avoid plain stick figures or text unless explicitly requested. Output ONLY the raw <svg>...</svg> markup with no markdown fences.`,
        config: {
          systemInstruction:
            'You are a master vector illustrator creating clean, detailed, self-contained SVG artwork using paths, gradients, and geometric layering. Never include scripts, external links, or foreignObject.',
        },
      });

      const sanitized = sanitizeSvg(response.text ?? '');
      const base64 = Buffer.from(sanitized, 'utf-8').toString('base64');
      res.json({
        dataUrl: `data:image/svg+xml;base64,${base64}`,
        width: vbW,
        height: vbH,
      });
    } catch (err) {
      const { status, message } = getHttpErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 4. AI Background Remover — Gemini vision foreground/background analysis
  app.post('/api/ai/remove-background', async (req: Request, res: Response) => {
    try {
      const dataUrl = typeof req.body?.imageDataUrl === 'string' ? req.body.imageDataUrl : '';
      const match = dataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        res.status(400).json({ error: 'Please select a PNG, JPG, or WebP image on the canvas.' });
        return;
      }
      const [, mimeType, base64Data] = match;

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: base64Data,
              },
            },
            {
              text: 'Analyze this image to separate the main foreground subject from its background. Identify up to 4 dominant background hex colors visible around the edges/corners, estimate the tight normalized bounding box (0 to 1) of the primary foreground subject, suggest a color-distance tolerance (18-75) for edge flood-fill background removal, and indicate whether the background is uniform ("flood") or complex/textured ("subject-mask").',
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              strategy: {
                type: Type.STRING,
                description: 'Either "flood" for clean/studio/gradient backgrounds or "subject-mask" for busy backgrounds',
              },
              backgroundColors: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              tolerance: { type: Type.NUMBER },
              subjectBox: {
                type: Type.OBJECT,
                properties: {
                  x: { type: Type.NUMBER },
                  y: { type: Type.NUMBER },
                  w: { type: Type.NUMBER },
                  h: { type: Type.NUMBER },
                },
                required: ['x', 'y', 'w', 'h'],
              },
              subjectLabel: { type: Type.STRING },
            },
            required: ['strategy', 'backgroundColors', 'tolerance', 'subjectBox', 'subjectLabel'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const { status, message } = getHttpErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 5. Stock Photo Search (Pexels or Unsplash API when key is configured)
  app.get('/api/stock/search', async (req: Request, res: Response) => {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : 'minimal architecture';
    const page = Math.max(1, Math.min(20, Number(req.query.page) || 1));

    const pexelsKey = process.env.PEXELS_API_KEY?.trim();
    const unsplashKey = process.env.UNSPLASH_ACCESS_KEY?.trim();

    try {
      if (pexelsKey) {
        const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(query || 'design')}&per_page=18&page=${page}`;
        const apiRes = await fetch(url, {
          headers: { Authorization: pexelsKey },
        });
        if (!apiRes.ok) {
          throw new Error(`Pexels API returned ${apiRes.status}`);
        }
        const json = (await apiRes.json()) as {
          photos?: Array<{
            id: number;
            alt: string;
            photographer: string;
            width: number;
            height: number;
            src: { medium: string; large: string };
          }>;
        };
        const items = (json.photos ?? []).map((p) => ({
          id: `pexels-${p.id}`,
          title: p.alt || 'Stock photo',
          author: p.photographer,
          thumbUrl: p.src.medium,
          fullUrl: `/api/stock/proxy?url=${encodeURIComponent(p.src.large)}`,
          width: p.width,
          height: p.height,
          source: 'pexels',
        }));
        res.json({ provider: 'pexels', items });
        return;
      }

      if (unsplashKey) {
        const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query || 'design')}&per_page=18&page=${page}`;
        const apiRes = await fetch(url, {
          headers: { Authorization: `Client-ID ${unsplashKey}` },
        });
        if (!apiRes.ok) {
          throw new Error(`Unsplash API returned ${apiRes.status}`);
        }
        const json = (await apiRes.json()) as {
          results?: Array<{
            id: string;
            alt_description?: string;
            user?: { name?: string };
            width: number;
            height: number;
            urls: { small: string; regular: string };
          }>;
        };
        const items = (json.results ?? []).map((p) => ({
          id: `unsplash-${p.id}`,
          title: p.alt_description || 'Stock photo',
          author: p.user?.name || 'Unsplash',
          thumbUrl: p.urls.small,
          fullUrl: `/api/stock/proxy?url=${encodeURIComponent(p.urls.regular)}`,
          width: p.width,
          height: p.height,
          source: 'unsplash',
        }));
        res.json({ provider: 'unsplash', items });
        return;
      }

      // No external key configured — inform client cleanly so it shows curated Studio pack + instructions
      res.json({ provider: 'curated', items: [] });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Stock search failed.',
        provider: 'curated',
        items: [],
      });
    }
  });

  // 6. CORS-safe Stock Image Proxy (strict host allowlist to prevent SSRF)
  app.get('/api/stock/proxy', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: 'Invalid image URL.' });
      return;
    }

    if (parsed.protocol !== 'https:' || !ALLOWED_PROXY_HOSTS.has(parsed.hostname)) {
      res.status(403).json({ error: 'Image host is not allowed.' });
      return;
    }

    const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);
    const MAX_PROXY_BYTES = 15 * 1024 * 1024;

    try {
      const upstream = await fetch(parsed.toString(), { redirect: 'error' });
      if (!upstream.ok) {
        res.status(upstream.status).end();
        return;
      }
      const rawContentType = (upstream.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (!ALLOWED_IMAGE_TYPES.has(rawContentType)) {
        res.status(400).json({ error: 'Upstream response is not a supported raster image.' });
        return;
      }
      const contentLength = Number(upstream.headers.get('content-length') || 0);
      if (contentLength > MAX_PROXY_BYTES) {
        res.status(413).json({ error: 'Image exceeds maximum size limit.' });
        return;
      }
      const buffer = Buffer.from(await upstream.arrayBuffer());
      if (buffer.byteLength > MAX_PROXY_BYTES) {
        res.status(413).json({ error: 'Image exceeds maximum size limit.' });
        return;
      }
      res.setHeader('Content-Type', rawContentType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(buffer);
    } catch {
      res.status(502).json({ error: 'Could not load remote image.' });
    }
  });

  // Mount Vite middleware in development, static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Studio server running at http://localhost:${PORT}`);
  });
}

void createServer();
