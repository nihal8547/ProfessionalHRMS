import { Request, Response, NextFunction } from 'express';
import { GeminiService } from '../services/ai/gemini.service';

export class AIController {
  // ─────────────────────────────────────────────────────────────────────────
  // POST /api/v1/ai/chat  — existing JSON response (UNCHANGED)
  // ─────────────────────────────────────────────────────────────────────────
  public static async chat(req: Request, res: Response, next: NextFunction) {
    try {
      console.log('[AI REQUEST INCOMING]:', req.body);
      const { query, message, history } = req.body;
      const user = req.user;

      const userMessage = message || query;

      if (!userMessage) {
        return res.status(400).json({ success: false, message: 'Message is required' });
      }
      if (!user) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const reply = await GeminiService.handleChatQuery(userMessage, user, history || []);

      return res.status(200).json({ success: true, reply });
    } catch (error: any) {
      console.error('[AI BACKEND ERROR]:', {
        message: error?.message,
        status: error?.status,
        code: error?.code,
        stack: error?.stack,
      });

      const isDev = process.env.NODE_ENV !== 'production';
      const reply =
        isDev && error?.message
          ? `⚠️ AI Error: ${error.message}`
          : '⚠️ AI service is temporarily unavailable. Please try again shortly.';

      // Always return 200 so the frontend chat widget does not crash
      return res.status(200).json({ success: true, reply, isFallback: true });
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // POST /api/v1/ai/chat/stream  — NEW Server-Sent Events (SSE) endpoint
  //
  // Streams the AI response token-by-token for ultra-low perceived latency.
  // Uses POST (not GET) so the request body (message, history) travels as JSON.
  //
  // Client consumption example:
  //   fetch('/api/v1/ai/chat/stream', { method:'POST', body: JSON.stringify({message, history}) })
  //     .then(res => {
  //       const reader = res.body.getReader();
  //       // read chunks → decode → display incrementally
  //     });
  //
  // SSE Event format:
  //   data: {"chunk":"token text here"}\n\n
  //   data: [DONE]\n\n
  // ─────────────────────────────────────────────────────────────────────────
  public static async streamChat(req: Request, res: Response, next: NextFunction) {
    const user = req.user;
    const { query, message, history } = req.body;
    const userMessage = message || query;

    if (!userMessage) {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }
    if (!user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    // ── Set SSE headers — flush immediately for < 50ms TTFB ────────────────
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // Disable Nginx buffering if proxied
    res.flushHeaders();

    console.log(`[AI STREAM] Starting | user=${user.id} | companyId=${user.companyId}`);

    try {
      const generator = GeminiService.handleChatStream(userMessage, user, history || []);

      for await (const chunk of generator) {
        if (res.writableEnded) break;
        // SSE spec: each event = "data: <payload>\n\n"
        res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
      }

      if (!res.writableEnded) {
        res.write('data: [DONE]\n\n');
        res.end();
      }

    } catch (error: any) {
      console.error('[AI STREAM ERROR]:', error?.message);

      if (!res.writableEnded) {
        const errPayload = JSON.stringify({
          chunk: '⚠️ AI stream encountered an error. Please try again.',
          error: true,
        });
        res.write(`data: ${errPayload}\n\n`);
        res.write('data: [DONE]\n\n');
        res.end();
      }
    }
  }
}
