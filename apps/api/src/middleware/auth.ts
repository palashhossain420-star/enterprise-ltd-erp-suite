import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { db } from '../services/datastore';
import { AuthPrincipal, PermissionAction } from '../types/erp';

declare global {
  namespace Express {
    interface Request {
      user?: AuthPrincipal;
      clientIp?: string;
    }
  }
}

export function signAuthToken(principal: AuthPrincipal): string {
  return jwt.sign(principal, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Missing or invalid Bearer authorization token.',
    });
    return;
  }

  const token = header.slice(7).trim();
  try {
    const decoded = jwt.verify(token, env.jwtSecret) as AuthPrincipal;
    req.user = decoded;
    req.clientIp =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      '127.0.0.1';
    next();
  } catch {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Session token is invalid or expired. Please sign in again.',
    });
  }
}

export function requirePermission(moduleKey: string, action: PermissionAction) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication is required before RBAC verification.',
      });
      return;
    }

    const targetModule = moduleKey === ':moduleKey' ? String(req.params.moduleKey || '') : moduleKey;
    const allowed = db.hasPermission(req.user.roleCode, targetModule, action);

    if (!allowed) {
      res.status(403).json({
        error: 'Forbidden',
        message: `Role ${req.user.roleCode} lacks '${action}' permission on module '${targetModule}'.`,
      });
      return;
    }

    next();
  };
}
