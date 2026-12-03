import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import { config, aiReady, liveReady } from './config';
import { AppError } from './errors';
import { rateLimit } from './middleware/rateLimit';
import { chatRouter } from './routes/chat';
import { healthRouter } from './routes/health';

const app = express();

app.disable('x-powered-by');
app.use(
  cors({
    origin: config.allowedOrigins.length ? config.allowedOrigins : true,
    methods: ['GET', 'POST'],
  }),
);
app.use(express.json({ limit: '32kb' }));

// Request log: method, path, status, duration. Never bodies or headers.
app.use((req, res, next) => {
  const started = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.path} ${res.statusCode} ${Date.now() - started}ms`);
  });
  next();
});

app.use('/api', healthRouter);
app.use('/api', rateLimit(30, 60_000), chatRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'not-found', message: 'No such endpoint.' });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.code, message: err.message });
  }
  const message = err instanceof Error ? err.message : 'Unknown error';
  console.error('unhandled:', message);
  return res.status(500).json({ error: 'internal', message: 'Internal server error.' });
});

const server = app.listen(config.port, config.host, () => {
  console.log(`PulseBot API on http://${config.host}:${config.port}`);
  console.log(`  groq   : ${aiReady() ? `ready (${config.groqModel})` : 'MISSING GROQ_API_KEY'}`);
  console.log(`  tavily : ${liveReady() ? 'ready' : 'MISSING TAVILY_API_KEY (web score off)'}`);
  if (!aiReady()) console.log('  the app will use its offline reader until a key is set');
});

const shutdown = (signal: string) => {
  console.log(`${signal} received, closing.`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5_000).unref();
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
