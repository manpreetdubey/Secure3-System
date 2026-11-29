import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

interface AssistantHistoryItem {
  role: 'user' | 'model';
  text: string;
}

const SYSTEM_INSTRUCTION = `You are the Secure3 System Cybersecurity Learning Assistant.
Your sole role is to provide clear, accurate, educational explanations of cryptography, cybersecurity concepts, and how the Secure3 System web application works.

Core facts about Secure3 System you can explain:
- Module 1 (Text Encryption): Uses the browser's Web Crypto API with AES-256-GCM authenticated encryption, PBKDF2 with SHA-256 (at least 600,000 iterations), a unique random 16-byte salt, and a unique random 12-byte initialization vector (IV). Outputs a versioned armored JSON container (SECURE3_TEXT v1) with Additional Authenticated Data (AAD) header binding.
- Module 2 (Image Encryption): Reads PNG, JPG/JPEG, or WEBP files as raw binary ArrayBuffers in the browser, encrypts with AES-256-GCM + PBKDF2-SHA256, and writes a custom versioned binary container (.sec3img) starting with magic bytes "SEC3IMG\\0", version byte 1, length-prefixed UTF-8 JSON metadata (filename, MIME type, salt, IV, iterations), and raw ciphertext bound to the header via AAD. Decryption reconstructs the exact original binary image without loss.
- Module 3 (Keyboard Tester): A safe, consent-based educational typing tester strictly scoped to a single dedicated input box inside the webpage. It never installs global keyboard hooks, never captures passwords or cross-app activity, and never transmits keystrokes.
- Privacy guarantee: All encryption, decryption, and typing metrics happen 100% locally in the user's browser. Passwords, keys, plaintexts, and images are never sent to this assistant or stored in localStorage.

Strict safety and privacy boundaries:
1. Never ask the user for passwords, encryption keys, private text, or personal files.
2. If a user accidentally pastes what looks like a password or sensitive secret, politely advise them to remove it and avoid sharing sensitive data with any AI service.
3. Never assist with creating malware, stealth keyloggers, credential stealers, or offensive exploits. Explain defensive privacy principles instead.
4. Keep answers clear, well-structured, concise (around 120–260 words unless the user asks for deep technical detail), and accessible to learners and practitioners alike. Use plain text and simple bullet points.`;

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

// Simple in-memory sliding window rate limiter per IP for /api/assistant
const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const timestamps = (rateLimitMap.get(clientKey) ?? []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS
  );
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitMap.set(clientKey, timestamps);
    return false;
  }
  timestamps.push(now);
  rateLimitMap.set(clientKey, timestamps);
  return true;
}

async function startServer() {
  const app = express();

  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const configured = Boolean(
      process.env.GEMINI_API_KEY?.trim() &&
        process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY'
    );
    res.json({
      ok: true,
      assistantAvailable: configured,
    });
  });

  app.post('/api/assistant', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'local';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        error: 'Too many questions sent in a short time. Please wait a moment before asking again.',
      });
      return;
    }

    const body = req.body as {
      message?: unknown;
      history?: unknown;
    };

    if (typeof body?.message !== 'string') {
      res.status(400).json({ error: 'Please provide a valid question as text.' });
      return;
    }

    const message = body.message.trim();
    if (!message) {
      res.status(400).json({ error: 'Question cannot be empty.' });
      return;
    }

    if (message.length > 2000) {
      res.status(400).json({
        error: 'Question exceeds the 2,000 character limit. Please shorten your question.',
      });
      return;
    }

    const sanitizedHistory: AssistantHistoryItem[] = [];
    if (Array.isArray(body.history)) {
      for (const item of body.history.slice(-12)) {
        if (
          item &&
          typeof item === 'object' &&
          (item.role === 'user' || item.role === 'model') &&
          typeof item.text === 'string' &&
          item.text.trim().length > 0
        ) {
          sanitizedHistory.push({
            role: item.role,
            text: item.text.trim().slice(0, 2000),
          });
        }
      }
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'The optional Gemini learning assistant is currently unavailable because no server-side API key is configured. All encryption, decryption, and keyboard testing tools continue to work locally in your browser.',
      });
      return;
    }

    const contents = [
      ...sanitizedHistory.map((turn) => ({
        role: turn.role,
        parts: [{ text: turn.text }],
      })),
      {
        role: 'user' as const,
        parts: [{ text: message }],
      },
    ];

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'The assistant returned an empty response. Please try rephrasing your question.',
        });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const errMessage = err instanceof Error ? err.message : String(err);
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: unknown }).status)
          : 500;

      console.error('[Secure3 Assistant Error]', status, errMessage);

      if (status === 429 || errMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error:
            'The Gemini API quota has been reached. Local encryption, decryption, and keyboard tools remain unaffected.',
        });
        return;
      }

      if (
        status === 401 ||
        status === 403 ||
        errMessage.includes('API_KEY_INVALID') ||
        errMessage.includes('PERMISSION_DENIED')
      ) {
        res.status(503).json({
          error:
            'The Gemini API key could not be verified on the server. Local encryption, decryption, and keyboard tools continue to work normally.',
        });
        return;
      }

      res.status(502).json({
        error:
          'Unable to reach the Gemini learning assistant right now. Please try again shortly; all local security tools continue to work offline.',
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Secure3 System server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start Secure3 System server:', error);
  process.exit(1);
});
