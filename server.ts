import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { EXHIBIT_SECTIONS } from './src/data/batshieldContent.ts';
import { rankBySimilarity } from './src/utils/similarity.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === 'MY_GEMINI_API_KEY') {
    throw Object.assign(
      new Error('GEMINI_API_KEY is not configured. Please check Settings > Secrets.'),
      { status: 500 },
    );
  }
  return key;
}

function createSharedAi() {
  return new GoogleGenAI({
    apiKey: getApiKey(),
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function createImageBetaAi() {
  return new GoogleGenAI({
    apiKey: getApiKey(),
    apiVersion: 'v1beta',
    httpOptions: {
      timeout: 300_000,
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function extractGeminiError(err: unknown): { status: number; message: string; requiresPaidKey: boolean } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const anyErr = err as { status?: number; code?: number };
  const status = typeof anyErr?.status === 'number' ? anyErr.status : 500;
  const requiresPaidKey =
    status === 429 ||
    status === 403 ||
    /RESOURCE_EXHAUSTED|PERMISSION_DENIED|quota|billing|paid/i.test(rawMessage);
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage,
    requiresPaidKey,
  };
}

let cachedSectionEmbeddings: Array<{ id: string; embedding: number[] }> | null = null;

async function ensureSectionEmbeddings(ai: GoogleGenAI) {
  if (cachedSectionEmbeddings) {
    return cachedSectionEmbeddings;
  }
  const results = await Promise.all(
    EXHIBIT_SECTIONS.map(async (s) => {
      const text = `${s.partLabel} — ${s.title}. ${s.subtitle} ${s.paragraphs.join(' ')}`;
      const result = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: text,
      });
      const vector = result.embeddings?.[0]?.values ?? [];
      if (vector.length === 0) {
        throw new Error(`Empty embedding returned for section ${s.id}`);
      }
      return { id: s.id, embedding: vector };
    }),
  );
  cachedSectionEmbeddings = results;
  return cachedSectionEmbeddings;
}

const BATSHIELD_SYSTEM_INSTRUCTION = `You are the B.A.T.S.H.I.E.L.D. Science Fair Exhibit Technical Explainer.
Answer science fair judge, student, and visitor questions clearly, accurately, and concisely in plain, accessible engineering language.

Core verified facts from the exhibit:
1. Context: Everyday overnight charging of Indian e-rickshaws (Totos) and home backup inverters inside narrow garages, shared courtyards, ground-floor rooms, or below sleeping spaces.
2. Continuous Multi-Signal Sensing: Combines temperature sensing, current monitoring, gas detection, and physical stress sensing—supported by signal-conditioning components like pull-up and voltage-divider resistors for clean, stable readings—to catch warning signs before visible smoke or extreme damage.
3. Dual-Tier Cutoff & Redundancy: Pairs active relay-based power cutoff with an independent physical 60°C normally closed bi-metallic thermal switch fail-safe layer, eliminating single points of failure even in warm Indian summers, dusty workshops, and tight indoor spaces.
4. Clear Telemetry & Privacy Boundary: Connects to a dedicated desktop telemetry view for clear battery status. CRITICAL PRIVACY RULE: Share high-level hardware concepts and protective outcomes ONLY. Never fabricate or reveal internal decision logic, exact software thresholds (other than the stated physical 60°C bi-metallic thermal switch rating), or proprietary implementation code. If a user asks for exact internal software thresholds or source code, politely explain that B.A.T.S.H.I.E.L.D. keeps internal decision logic, exact software thresholds, and implementation code private while sharing its hardware architecture and safety outcomes.`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // High-Thinking Judge Q&A using gemini-4-carbon (with optional free-tier fallback switch)
  app.post('/api/ask', async (req, res) => {
    try {
      const question = String(req.body?.question ?? '').trim();
      const useStandardModel = Boolean(req.body?.useStandardModel);
      if (!question || question.length > 1000) {
        res.status(400).json({ error: 'Please provide a question between 1 and 1000 characters.' });
        return;
      }

      const ai = createSharedAi();
      const model = useStandardModel ? 'gemini-4-hydrogen' : 'gemini-4-carbon';

      const interaction = await ai.interactions.create({
        model,
        input: question,
        system_instruction: BATSHIELD_SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: 'high',
        },
        store: false,
      });

      const thoughts: string[] = [];
      for (const step of interaction.steps ?? []) {
        if (step.type === 'thought' && Array.isArray(step.summary)) {
          const textPart = step.summary
            .filter((c): c is { type: 'text'; text: string } => c.type === 'text' && typeof c.text === 'string')
            .map((c) => c.text)
            .join('');
          if (textPart) thoughts.push(textPart);
        }
      }

      res.json({
        answer: interaction.output_text ?? 'No response generated.',
        thoughtsSummary: thoughts.join('\n\n'),
        modelUsed: model,
      });
    } catch (err) {
      const parsed = extractGeminiError(err);
      res.status(parsed.status).json({
        error: parsed.message,
        requiresPaidKey: parsed.requiresPaidKey,
      });
    }
  });

  // Semantic & Multimodal Search using gemini-embedding-2
  app.post('/api/search', async (req, res) => {
    try {
      const query = String(req.body?.query ?? '').trim();
      const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
      const imageMimeType = typeof req.body?.imageMimeType === 'string' ? req.body.imageMimeType.trim() : 'image/png';

      if (!query && !imageBase64) {
        res.status(400).json({ error: 'Provide a search query or an image to match.' });
        return;
      }

      const ai = createSharedAi();
      const sectionVectors = await ensureSectionEmbeddings(ai);

      const queryContents: Array<string | { inlineData: { data: string; mimeType: string } }> = [];
      if (query) {
        queryContents.push(query);
      }
      if (imageBase64) {
        queryContents.push({
          inlineData: {
            data: imageBase64,
            mimeType: imageMimeType,
          },
        });
      }

      const queryResult = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: queryContents.length === 1 ? queryContents[0] : queryContents,
      });

      const queryEmbedding = queryResult.embeddings?.[0]?.values ?? [];
      if (queryEmbedding.length === 0) {
        throw new Error('Failed to embed search query.');
      }

      const candidates = sectionVectors.map((sv) => ({
        item: EXHIBIT_SECTIONS.find((s) => s.id === sv.id)!,
        embedding: sv.embedding,
      }));

      const ranked = rankBySimilarity(queryEmbedding, candidates, 4).map((r) => ({
        sectionId: r.item.id,
        number: r.item.number,
        title: r.item.title,
        subtitle: r.item.subtitle,
        score: Number(r.score.toFixed(4)),
      }));

      res.json({ matches: ranked });
    } catch (err) {
      const parsed = extractGeminiError(err);
      res.status(parsed.status).json({
        error: parsed.message,
        requiresPaidKey: parsed.requiresPaidKey,
      });
    }
  });

  // Editable Layered SVG generation using Nano Banana 3 (v1beta)
  app.post('/api/diagrams/generate', async (req, res) => {
    try {
      const prompt = String(req.body?.prompt ?? '').trim();
      if (!prompt || prompt.length > 400) {
        res.status(400).json({ error: 'Provide a diagram prompt between 1 and 400 characters.' });
        return;
      }

      const imageBetaAi = createImageBetaAi();
      const fullPrompt = `Clean, labeled engineering vector schematic for a science fair display board about B.A.T.S.H.I.E.L.D. battery safety: ${prompt}. Organize into distinct, clearly named <g> layers (background grid, charger/battery bus, sensors with pull-up/divider resistors, active relay cutoff, 60C bi-metallic thermal switch fail-safe, telemetry boundary). High-contrast dark engineering blueprint aesthetic, crisp readable labels, do not reveal internal software code or exact software thresholds.`;

      const interaction = await imageBetaAi.interactions.create({
        model: 'gemini-nano-banana-3',
        input: fullPrompt,
        generation_config: {
          image_config: { task: 'svg_layering' },
          thinking_level: 'medium',
        },
        store: false,
      });

      let svgContent = '';
      let previewDataUrl = '';

      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'image' && block.data) {
              if (block.mime_type === 'image/svg+xml') {
                svgContent = Buffer.from(block.data, 'base64').toString('utf-8');
              } else if (!previewDataUrl) {
                previewDataUrl = `data:${block.mime_type || 'image/png'};base64,${block.data}`;
              }
            }
          }
        }
      }

      if (!svgContent) {
        throw new Error('Nano Banana 3 did not return an image/svg+xml layer block.');
      }

      res.json({
        svg: svgContent,
        previewDataUrl,
      });
    } catch (err) {
      const parsed = extractGeminiError(err);
      res.status(parsed.status).json({
        error: parsed.message,
        requiresPaidKey: parsed.requiresPaidKey,
      });
    }
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
