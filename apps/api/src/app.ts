import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { attachmentsRouter } from './routes/attachments.routes';
import { authRouter } from './routes/auth.routes';
import { companiesRouter } from './routes/companies.routes';
import { glRouter } from './routes/gl.routes';
import { hrmRouter } from './routes/hrm.routes';
import { modulesRouter } from './routes/modules.routes';
import { posRouter } from './routes/pos.routes';
import { productionRouter } from './routes/production.routes';
import { systemRouter } from './routes/system.routes';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '10mb' }));

  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/companies', companiesRouter);
  app.use('/api/v1/gl', glRouter);
  app.use('/api/v1/hrm', hrmRouter);
  app.use('/api/v1/pos', posRouter);
  app.use('/api/v1/production', productionRouter);
  app.use('/api/v1/modules', modulesRouter);
  app.use('/api/v1/attachments', attachmentsRouter);
  app.use('/api/v1/system', systemRouter);

  app.get('/api/v1/health', (_req, res) => {
    res.redirect(307, '/api/v1/system/health');
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
