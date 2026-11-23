import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { logger } from './middleware/logger';
import { errorHandler } from './middleware/errorHandler';
import { rateLimiter } from './middleware/rateLimiter';
import repositoryRouter from './routes/repository';
import developerRouter from './routes/developer';
import healthRouter from './routes/health';

function findClientDist(): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'client/dist'),
    path.resolve(process.cwd(), '../client/dist'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  app.use(logger);

  app.use('/api', rateLimiter({ windowMs: 60_000, max: 120 }), healthRouter, repositoryRouter, developerRouter);

  // Serve the built frontend when present (production single-image deploy).
  const clientDist = findClientDist();
  if (clientDist) {
    app.use(express.static(clientDist));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Unknown API endpoint.' } });
  });

  app.use(errorHandler);
  return app;
}
