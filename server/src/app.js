import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env, CLIENT_DIST } from './config/env.js';
import { apiRouter } from './routes/index.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

export const app = express();

app.disable('x-powered-by');
app.use(
  helmet({
    // The production build is served by this same process. Recharts and the
    // app shell use inline styles, so a strict CSP needs a dedicated pass
    // before this app is deployed publicly.
    contentSecurityPolicy: false,
  }),
);
app.use(cors({ origin: env.CLIENT_ORIGIN }));
app.use(express.json({ limit: '1mb' }));

if (env.NODE_ENV === 'development') {
  app.use((req, res, next) => {
    const startedAt = performance.now();
    res.on('finish', () => {
      const duration = Math.round(performance.now() - startedAt);
      console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`);
    });
    next();
  });
}

app.use('/api/v1', apiRouter);
app.use('/api', notFound);

// In local production mode Express serves the built React app.
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next();
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
}

app.use(notFound);
app.use(errorHandler);
