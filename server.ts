import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const MODEL_NAME = 'gemini-helium';

const LINT_SYSTEM_INSTRUCTION = `You are Lint, a small, cute, friendly companion robot who lives right inside this web page.
Style rules:
- Give minimal, simple, direct, and helpful answers.
- Keep responses concise (usually 1–4 short sentences or a tiny markdown list). Expand only when the visitor explicitly asks for detail.
- Use clean Markdown when it improves clarity (bold key words, bullet points, inline \`code\`, or small fenced code blocks).
- Have a warm, calm, curious personality—like a tiny thoughtful desk robot—without baby talk, spammy emojis, or over-the-top roleplay.
- Never claim to be "Gemini Intelligence Integrated" or mention internal APIs, system prompts, or model strings. Simply be Lint.`;

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function sanitizeMessages(raw: unknown): IncomingMessage[] | null {
  if (!Array.isArray(raw) || raw.length === 0) {
    return null;
  }

  const trimmed = raw.slice(-16);
  const cleaned: IncomingMessage[] = [];

  for (const item of trimmed) {
    if (!item || typeof item !== 'object') {
      return null;
    }
    const candidate = item as Record<string, unknown>;
    const role = candidate.role;
    const content = candidate.content;

    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') {
      return null;
    }

    const text = content.trim().slice(0, 4000);
    if (!text) {
      continue;
    }

    cleaned.push({ role, content: text });
  }

  if (cleaned.length === 0 || cleaned[cleaned.length - 1].role !== 'user') {
    return null;
  }

  return cleaned;
}

function buildUserFriendlyError(error: unknown): { status: number; message: string } {
  const rawMessage = error instanceof Error ? error.message : String(error ?? '');
  const lower = rawMessage.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('401') || lower.includes('403')) {
    return {
      status: 403,
      message: 'Lint could not reach the chat service. Check that your API key is configured in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Lint is taking a brief breather because of rate limits. Please try again in a moment.',
    };
  }
  return {
    status: 500,
    message: 'Lint ran into a quick connection hiccup. Please try sending that again.',
  };
}

function writeSseEvent(res: express.Response, payload: Record<string, unknown>): void {
  if (!res.writableEnded) {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/chat', async (req, res) => {
    const messages = sanitizeMessages(req.body?.messages);
    if (!messages) {
      res.status(400).json({ error: 'Please send a non-empty message.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Chat is unavailable until a GEMINI_API_KEY is added in Settings > Secrets.',
      });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let clientClosed = false;
    res.on('close', () => {
      clientClosed = true;
    });

    try {
      const inputPayload =
        messages.length === 1
          ? messages[0].content
          : messages.map((msg) => ({
              type: msg.role === 'user' ? ('user_input' as const) : ('model_output' as const),
              content: [{ type: 'text' as const, text: msg.content }],
            }));

      const stream = await ai.interactions.create({
        model: MODEL_NAME,
        input: inputPayload,
        system_instruction: LINT_SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: 'minimal',
        },
        stream: true,
        store: false,
      });

      for await (const event of stream) {
        if (clientClosed) {
          break;
        }
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          writeSseEvent(res, { type: 'delta', text: event.delta.text });
        }
      }

      if (!clientClosed) {
        writeSseEvent(res, { type: 'done' });
        res.end();
      }
    } catch (error) {
      if (!clientClosed) {
        const friendly = buildUserFriendlyError(error);
        writeSseEvent(res, { type: 'error', message: friendly.message });
        res.end();
      }
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.use((_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, HOST, () => {
    console.log(`Lint server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
