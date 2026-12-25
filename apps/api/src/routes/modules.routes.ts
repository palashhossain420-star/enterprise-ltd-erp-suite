import crypto from 'crypto';
import { Router } from 'express';
import { writeAuditLog } from '../middleware/audit';
import { requireAuth, requirePermission } from '../middleware/auth';
import { db } from '../services/datastore';
import {
  bulkActionSchema,
  createStudioRecordSchema,
  transitionStatusSchema,
} from '../validators/schemas';

export const modulesRouter = Router();

const ALL_GROUP_ID = '10000000-0000-0000-0000-000000000000';

modulesRouter.get('/', requireAuth, (req, res) => {
  const q = req.query.q ? String(req.query.q).toLowerCase() : '';
  const perms = db.getPermissionsForRole(req.user!.roleCode);

  let catalog = db.modules.map((mod) => {
    const p = perms.find((x) => x.module_key === mod.module_key);
    const recordCount =
      mod.module_key === 'financial-management'
        ? db.glVouchers.length
        : mod.module_key === 'human-capital-hrm'
          ? db.employees.length
          : mod.module_key === 'live-production-board'
            ? db.productionLogs.length
            : db.studioRecords.filter((r) => r.module_key === mod.module_key).length;

    return {
      ...mod,
      record_count: recordCount,
      permissions: p || {
        module_key: mod.module_key,
        can_view: false,
        can_create: false,
        can_edit: false,
        can_approve: false,
        can_delete: false,
      },
    };
  });

  if (q) {
    catalog = catalog.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.domain_group.toLowerCase().includes(q) ||
        m.submodules.some((s) => s.toLowerCase().includes(q))
    );
  }

  res.json({ total: catalog.length, modules: catalog });
});

modulesRouter.get(
  '/:moduleKey/records',
  requireAuth,
  requirePermission(':moduleKey', 'can_view'),
  (req, res) => {
    const moduleKey = String(req.params.moduleKey);
    const companyId = String(req.query.company_id || ALL_GROUP_ID);
    const submodule = req.query.submodule_key ? String(req.query.submodule_key) : '';
    const status = req.query.status ? String(req.query.status) : '';

    let records = db.studioRecords.filter((r) => r.module_key === moduleKey);
    if (companyId !== ALL_GROUP_ID) {
      records = records.filter((r) => r.company_id === companyId);
    }
    if (submodule && submodule !== 'ALL') {
      records = records.filter((r) => r.submodule_key === submodule);
    }
    if (status && status !== 'ALL') {
      records = records.filter((r) => r.approval_status === status || r.status === status);
    }

    const enriched = records.map((r) => ({
      ...r,
      attachment_count: db.attachments.filter(
        (a) => a.module_key === moduleKey && a.record_id === r.record_code
      ).length,
    }));

    res.json({
      module_key: moduleKey,
      records: enriched,
      total_amount_usd: Number(enriched.reduce((s, r) => s + r.amount_usd, 0).toFixed(2)),
    });
  }
);

modulesRouter.post(
  '/:moduleKey/records',
  requireAuth,
  requirePermission(':moduleKey', 'can_create'),
  (req, res, next) => {
    try {
      const moduleKey = String(req.params.moduleKey);
      const mod = db.modules.find((m) => m.module_key === moduleKey);
      if (!mod) {
        res.status(404).json({ error: 'Not Found', message: `Unknown module '${moduleKey}'.` });
        return;
      }

      const parsed = createStudioRecordSchema.parse(req.body);
      const company = db.getCompanyById(parsed.company_id) || db.companies[1];
      const now = new Date().toISOString();
      const prefix = moduleKey.slice(0, 3).toUpperCase();
      const recordCode = `${prefix}-2026-${Math.floor(2000 + Math.random() * 7999)}`;

      const record = {
        id: crypto.randomUUID(),
        company_id: company.id,
        company_code: company.code,
        module_key: moduleKey,
        submodule_key: parsed.submodule_key,
        record_code: recordCode,
        title: parsed.title,
        category: parsed.category,
        record_type: parsed.record_type,
        status: parsed.status,
        approval_status: 'DRAFT' as const,
        amount_usd: parsed.amount_usd,
        currency_code: parsed.currency_code,
        record_date: parsed.record_date || now.slice(0, 10),
        owner_name: parsed.owner_name,
        metadata: parsed.metadata,
        created_at: now,
        updated_at: now,
      };

      db.studioRecords.unshift(record);

      writeAuditLog({
        req,
        companyId: company.id,
        moduleKey,
        entityType: 'STUDIO_MODULE_RECORD',
        entityId: record.record_code,
        action: 'RECORD_CREATED',
        newData: record,
      });

      res.status(201).json({ record });
    } catch (err) {
      next(err);
    }
  }
);

modulesRouter.patch(
  '/:moduleKey/records/:id/transition',
  requireAuth,
  requirePermission(':moduleKey', 'can_approve'),
  (req, res, next) => {
    try {
      const moduleKey = String(req.params.moduleKey);
      const parsed = transitionStatusSchema.parse(req.body);
      const record = db.studioRecords.find(
        (r) => r.module_key === moduleKey && (r.id === req.params.id || r.record_code === req.params.id)
      );

      if (!record) {
        res.status(404).json({ error: 'Not Found', message: 'Module record not found.' });
        return;
      }

      const oldStatus = record.approval_status;
      record.approval_status = parsed.next_status;
      record.updated_at = new Date().toISOString();

      writeAuditLog({
        req,
        companyId: record.company_id,
        moduleKey,
        entityType: 'STUDIO_MODULE_RECORD',
        entityId: record.record_code,
        action: `RECORD_TRANSITION_${parsed.next_status}`,
        oldData: { approval_status: oldStatus },
        newData: { approval_status: record.approval_status },
      });

      res.json({ record });
    } catch (err) {
      next(err);
    }
  }
);

modulesRouter.post(
  '/:moduleKey/records/bulk',
  requireAuth,
  requirePermission(':moduleKey', 'can_approve'),
  (req, res, next) => {
    try {
      const moduleKey = String(req.params.moduleKey);
      const parsed = bulkActionSchema.parse(req.body);
      const updated: string[] = [];

      for (const id of parsed.ids) {
        const idx = db.studioRecords.findIndex(
          (r) => r.module_key === moduleKey && (r.id === id || r.record_code === id)
        );
        if (idx === -1) continue;
        const rec = db.studioRecords[idx];
        if (parsed.action === 'DELETE') {
          db.studioRecords.splice(idx, 1);
          updated.push(rec.record_code);
        } else if (parsed.action === 'APPROVE') {
          rec.approval_status = 'APPROVED';
          rec.updated_at = new Date().toISOString();
          updated.push(rec.record_code);
        } else if (parsed.action === 'PENDING') {
          rec.approval_status = 'DRAFT';
          rec.updated_at = new Date().toISOString();
          updated.push(rec.record_code);
        }
      }

      writeAuditLog({
        req,
        moduleKey,
        entityType: 'STUDIO_MODULE_BULK',
        entityId: updated.join(',') || 'NONE',
        action: `BULK_${parsed.action}`,
        newData: { updated },
      });

      res.json({ updated });
    } catch (err) {
      next(err);
    }
  }
);
