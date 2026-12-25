import { Request } from 'express';
import { db } from '../services/datastore';
import { AuditLogEntry } from '../types/erp';

export interface AuditInput {
  req: Request;
  companyId?: string | null;
  moduleKey: string;
  entityType: string;
  entityId: string;
  action: string;
  oldData?: unknown;
  newData?: unknown;
}

export function writeAuditLog(input: AuditInput): AuditLogEntry {
  const ip =
    input.req.clientIp ||
    (input.req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    input.req.socket.remoteAddress ||
    '127.0.0.1';

  return db.appendAuditLog({
    company_id: input.companyId ?? input.req.user?.companyId ?? null,
    user_id: input.req.user?.userId ?? null,
    user_email: input.req.user?.email ?? null,
    ip_address: ip,
    module_key: input.moduleKey,
    entity_type: input.entityType,
    entity_id: input.entityId,
    action: input.action,
    old_data: input.oldData ?? null,
    new_data: input.newData ?? null,
  });
}
