import { Router } from 'express';
import { chatRequestSchema } from '../types';
import { askPulseBot } from '../services/orchestrator';
import { AppError } from '../errors';

export const chatRouter = Router();

/**
 * POST /api/chat
 *
 * Body: { message, history?, match }
 * Returns: { reply, cards, sources, engine, note? }
 *
 * Guardrail blocks are 200s: they are a legitimate answer from a rail, not an
 * error. Configuration and model failures are 5xx, and the app answers those
 * from its own offline reader.
 */
chatRouter.post('/chat', async (req, res, next) => {
  const parsed = chatRequestSchema.safeParse(req.body);

  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return next(
      new AppError(
        400,
        'invalid-request',
        `${issue?.path.join('.') || 'body'}: ${issue?.message ?? 'invalid'}`,
      ),
    );
  }

  const { message, history, match } = parsed.data;

  // Stop the model call if the client hangs up. This must listen on the
  // *response*: in modern Node the request emits 'close' as soon as its body
  // has been read, which would abort every call before it started.
  const controller = new AbortController();
  const onClose = () => {
    if (!res.writableEnded) controller.abort();
  };
  res.on('close', onClose);

  try {
    const answer = await askPulseBot({
      message,
      history,
      match,
      signal: controller.signal,
    });
    res.json(answer);
  } catch (err) {
    next(err);
  } finally {
    res.off('close', onClose);
  }
});
