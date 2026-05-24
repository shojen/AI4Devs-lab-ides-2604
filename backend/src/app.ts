import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { candidatesRouter } from './routes/candidates.routes';
import { errorHandler } from './middlewares/error-handler';

export function buildApp() {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: ['http://localhost:3000'] }));
  app.use(express.json({ limit: '100kb' }));
  app.get('/', (_req, res) => res.send('Hola LTI!'));
  app.use('/api/v1/candidates', candidatesRouter);
  app.use(errorHandler);
  return app;
}

export const app = buildApp();
