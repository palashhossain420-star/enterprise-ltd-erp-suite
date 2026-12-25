import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });
dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || process.env.API_PORT || 4000),
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'enterprise-ltd-erp-dev-jwt-secret-2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  defaultFxUsdBdt: Number(process.env.DEFAULT_FX_USD_BDT || 120.0),
  uploadDir: process.env.UPLOAD_DIR || path.resolve(process.cwd(), 'uploads'),
};
