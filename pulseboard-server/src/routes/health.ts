import { Router } from 'express';
import { aiReady, config, liveReady } from '../config';

export const healthRouter = Router();

/** GET /api/health — safe to expose: says whether keys exist, never what they are. */
healthRouter.get('/health', (_req, res) => {
  res.json({
    ok: true,
    ai: aiReady(),
    live: liveReady(),
    model: config.groqModel,
    uptime: Math.round(process.uptime()),
  });
});
