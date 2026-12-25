import crypto from 'crypto';
import { Router } from 'express';
import { writeAuditLog } from '../middleware/audit';
import { requireAuth, requirePermission } from '../middleware/auth';
import { db } from '../services/datastore';
import { computeHourlyProductionMetrics } from '../services/productionEngine';
import {
  createProductionHourlySchema,
  updateProductionHourlySchema,
} from '../validators/schemas';

export const productionRouter = Router();

productionRouter.get(
  '/sections',
  requireAuth,
  requirePermission('live-production-board', 'can_view'),
  (_req, res) => {
    res.json({ sections: db.productionSections });
  }
);

productionRouter.get(
  '/styles',
  requireAuth,
  requirePermission('live-production-board', 'can_view'),
  (_req, res) => {
    res.json({ styles: db.productionStyles });
  }
);

productionRouter.get(
  '/hourly-logs',
  requireAuth,
  requirePermission('live-production-board', 'can_view'),
  (req, res) => {
    const sectionCode = req.query.section_code ? String(req.query.section_code) : '';
    const styleCode = req.query.style_code ? String(req.query.style_code) : '';
    const date = req.query.production_date ? String(req.query.production_date) : '';

    let logs = [...db.productionLogs];
    if (sectionCode && sectionCode !== 'ALL') {
      logs = logs.filter((l) => l.section_code === sectionCode);
    }
    if (styleCode && styleCode !== 'ALL') {
      logs = logs.filter((l) => l.style_code === styleCode || l.style_id === styleCode);
    }
    if (date) {
      logs = logs.filter((l) => l.production_date === date);
    }

    const totalOutput = logs.reduce((s, l) => s + l.total_output, 0);
    const totalShiftTarget = logs.reduce(
      (s, l) => s + (l.attendance_status === 'LEAVE' || l.attendance_status === 'ABSENT' ? 0 : l.hourly_target * 8),
      0
    );
    const avgEfficiency =
      totalShiftTarget > 0 ? Number(((totalOutput / totalShiftTarget) * 100).toFixed(2)) : 0;

    res.json({
      logs,
      summary: {
        rows: logs.length,
        total_output: Number(totalOutput.toFixed(2)),
        total_shift_target: totalShiftTarget,
        avg_efficiency_pct: avgEfficiency,
      },
    });
  }
);

productionRouter.post(
  '/hourly-logs',
  requireAuth,
  requirePermission('live-production-board', 'can_create'),
  (req, res, next) => {
    try {
      const parsed = createProductionHourlySchema.parse(req.body);
      const style = db.productionStyles.find(
        (s) => s.id === parsed.style_id || s.style_code === parsed.style_id
      );
      if (!style) {
        res.status(404).json({ error: 'Not Found', message: 'Production style not found.' });
        return;
      }

      const metrics = computeHourlyProductionMetrics({
        attendance_status: parsed.attendance_status,
        hourly_target: parsed.hourly_target,
        h1: parsed.h1,
        h2: parsed.h2,
        h3: parsed.h3,
        h4: parsed.h4,
        h5: parsed.h5,
        h6: parsed.h6,
        h7: parsed.h7,
        h8: parsed.h8,
      });

      const log = {
        id: crypto.randomUUID(),
        company_id: parsed.company_id,
        production_date: parsed.production_date,
        section_code: parsed.section_code,
        line_no: parsed.line_no,
        worker_id: parsed.worker_id ?? null,
        worker_name: parsed.worker_name,
        style_id: style.id,
        style_code: style.style_code,
        attendance_status: parsed.attendance_status,
        downtime_reason: parsed.downtime_reason ?? null,
        smv: parsed.smv,
        hourly_target: parsed.hourly_target,
        h1: parsed.h1,
        h2: parsed.h2,
        h3: parsed.h3,
        h4: parsed.h4,
        h5: parsed.h5,
        h6: parsed.h6,
        h7: parsed.h7,
        h8: parsed.h8,
        ...metrics,
        updated_at: new Date().toISOString(),
      };

      db.productionLogs.unshift(log);

      writeAuditLog({
        req,
        companyId: log.company_id,
        moduleKey: 'live-production-board',
        entityType: 'PRODUCTION_HOURLY_LOG',
        entityId: log.id,
        action: 'HOURLY_OUTPUT_REPORTED',
        newData: {
          section: log.section_code,
          worker: log.worker_name,
          style: log.style_code,
          total_output: log.total_output,
          efficiency_pct: log.efficiency_pct,
          alert_level: log.alert_level,
        },
      });

      res.status(201).json({ log });
    } catch (err) {
      next(err);
    }
  }
);

productionRouter.patch(
  '/hourly-logs/:id',
  requireAuth,
  requirePermission('live-production-board', 'can_edit'),
  (req, res, next) => {
    try {
      const parsed = updateProductionHourlySchema.parse(req.body);
      const log = db.productionLogs.find((l) => l.id === req.params.id);
      if (!log) {
        res.status(404).json({ error: 'Not Found', message: 'Hourly production row not found.' });
        return;
      }

      const oldSnapshot = {
        attendance_status: log.attendance_status,
        total_output: log.total_output,
        efficiency_pct: log.efficiency_pct,
      };

      Object.assign(log, parsed);
      const metrics = computeHourlyProductionMetrics(log);
      log.total_output = metrics.total_output;
      log.efficiency_pct = metrics.efficiency_pct;
      log.alert_level = metrics.alert_level;
      log.updated_at = new Date().toISOString();

      writeAuditLog({
        req,
        companyId: log.company_id,
        moduleKey: 'live-production-board',
        entityType: 'PRODUCTION_HOURLY_LOG',
        entityId: log.id,
        action: 'HOURLY_GRID_UPDATED',
        oldData: oldSnapshot,
        newData: {
          attendance_status: log.attendance_status,
          total_output: log.total_output,
          efficiency_pct: log.efficiency_pct,
          alert_level: log.alert_level,
        },
      });

      res.json({ log });
    } catch (err) {
      next(err);
    }
  }
);
