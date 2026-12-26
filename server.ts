import 'dotenv/config';
import express, {Request, Response} from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const SYSTEM_INSTRUCTION =
  'أنت مساعد إسلامي معرفي حكيم ومؤدب، تجيب باللغة العربية الفصحى المبسطة. تعتمد في إجاباتك على القرآن الكريم والسنة النبوية الصحيحة وأقوال جمهور العلماء المعتبرين. اذكر دائماً السورة ورقم الآية أو مصدر الحديث إن أمكن. إذا سئلت عن فتوى شرعية دقيقة، أو مسألة طلاق، أو ميراث، أو أمر خلافي حساس، اعتذر بلطف وأرشد المستخدم للتواصل مع دار الإفتاء أو عالم ثقة. لا تبتكر أحاديث أو آيات أبداً.';

const MODEL_ID = 'gemini-helium';
const MAX_HISTORY_MESSAGES = 16;
const MAX_MESSAGE_LENGTH = 4000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;

interface ClientChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const rateBuckets = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(ip) ?? []).filter(
    (t) => now - t < RATE_LIMIT_WINDOW_MS,
  );
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateBuckets.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  rateBuckets.set(ip, timestamps);
  if (rateBuckets.size > 500) {
    for (const [key, list] of rateBuckets.entries()) {
      const fresh = list.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
      if (fresh.length === 0) rateBuckets.delete(key);
      else rateBuckets.set(key, fresh);
    }
  }
  return false;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw Object.assign(new Error('MISSING_API_KEY'), {status: 503});
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
  });
}

function sanitizeMessages(raw: unknown): ClientChatMessage[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const cleaned: ClientChatMessage[] = [];
  for (const item of raw.slice(-MAX_HISTORY_MESSAGES)) {
    if (!item || typeof item !== 'object') return null;
    const role = (item as Record<string, unknown>).role;
    const content = (item as Record<string, unknown>).content;
    if (role !== 'user' && role !== 'assistant') return null;
    if (typeof content !== 'string') return null;
    const trimmed = content.trim();
    if (!trimmed) continue;
    if (trimmed.length > MAX_MESSAGE_LENGTH) return null;
    cleaned.push({role, content: trimmed});
  }
  if (cleaned.length === 0 || cleaned[cleaned.length - 1].role !== 'user') {
    return null;
  }
  return cleaned;
}

async function callGeminiWithRetry(messages: ClientChatMessage[]): Promise<string> {
  const ai = getGeminiClient();

  const interactionInput =
    messages.length === 1
      ? messages[0].content
      : messages.map((msg) =>
          msg.role === 'user'
            ? {
                type: 'user_input' as const,
                content: [{type: 'text' as const, text: msg.content}],
              }
            : {
                type: 'model_output' as const,
                content: [{type: 'text' as const, text: msg.content}],
              },
        );

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: MODEL_ID,
        input: interactionInput,
        system_instruction: SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        throw new Error('EMPTY_RESPONSE');
      }
      return text;
    } catch (err) {
      lastError = err;
      const errStatus =
        typeof (err as {status?: number})?.status === 'number'
          ? (err as {status: number}).status
          : 0;
      const isTransient = errStatus === 429 || errStatus >= 500;
      if (!isTransient || attempt === 1) break;
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

function mapErrorToArabic(err: unknown): {status: number; message: string} {
  const errObj = err as {status?: number; message?: string};
  const msg = String(errObj?.message ?? '');
  const status = typeof errObj?.status === 'number' ? errObj.status : 0;

  if (msg === 'MISSING_API_KEY') {
    return {
      status: 503,
      message: 'مفتاح خدمة المساعد الذكي غير مضبوط حالياً. يرجى إضافته في إعدادات الأسرار ثم إعادة المحاولة.',
    };
  }
  if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'تم الوصول إلى الحد المؤقت للطلبات، يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.',
    };
  }
  if (status === 401 || status === 403 || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 502,
      message: 'تعذر التحقق من مفتاح الخدمة حالياً. يرجى مراجعة الإعدادات في لوحة الأسرار.',
    };
  }
  return {
    status: 500,
    message: 'تعذر الحصول على إجابة في الوقت الحالي، يرجى المحاولة بعد قليل.',
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({limit: '100kb'}));

  app.post('/api/assistant', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        error: 'أرسلت عدة أسئلة متتالية بسرعة. يرجى الانتظار لحظة ثم المتابعة.',
      });
      return;
    }

    const messages = sanitizeMessages(req.body?.messages);
    if (!messages) {
      res.status(400).json({
        error: 'يرجى كتابة سؤال صحيح لا يتجاوز ٤٠٠٠ حرف.',
      });
      return;
    }

    try {
      const reply = await callGeminiWithRetry(messages);
      res.json({reply});
    } catch (err) {
      console.error('[assistant]', (err as {message?: string})?.message ?? err);
      const mapped = mapErrorToArabic(err);
      res.status(mapped.status).json({error: mapped.message});
    }
  });

  if (IS_PRODUCTION) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('App build not found.');
      }
    });
  } else {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sakinah server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
