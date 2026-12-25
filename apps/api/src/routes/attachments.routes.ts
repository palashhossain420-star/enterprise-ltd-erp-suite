import crypto from 'crypto';
import { Router } from 'express';
import { writeAuditLog } from '../middleware/audit';
import { requireAuth } from '../middleware/auth';
import { db } from '../services/datastore';
import { createAttachmentSchema } from '../validators/schemas';

export const attachmentsRouter = Router();

attachmentsRouter.get('/', requireAuth, (req, res) => {
  const moduleKey = req.query.module_key ? String(req.query.module_key) : '';
  const recordId = req.query.record_id ? String(req.query.record_id) : '';

  let list = [...db.attachments];
  if (moduleKey) list = list.filter((a) => a.module_key === moduleKey);
  if (recordId) list = list.filter((a) => a.record_id === recordId);

  res.json({ attachments: list });
});

attachmentsRouter.post('/', requireAuth, (req, res, next) => {
  try {
    const parsed = createAttachmentSchema.parse(req.body);
    const attachment = {
      id: crypto.randomUUID(),
      company_id: parsed.company_id,
      module_key: parsed.module_key,
      record_id: parsed.record_id,
      file_name: parsed.file_name,
      file_url: parsed.file_url,
      mime_type: parsed.mime_type,
      file_size_bytes: parsed.file_size_bytes,
      uploaded_by: req.user!.userId,
      created_at: new Date().toISOString(),
    };

    db.attachments.unshift(attachment);

    writeAuditLog({
      req,
      companyId: attachment.company_id,
      moduleKey: attachment.module_key,
      entityType: 'ATTACHMENT',
      entityId: attachment.id,
      action: 'ATTACHMENT_UPLOADED',
      newData: { file_name: attachment.file_name, record_id: attachment.record_id },
    });

    res.status(201).json({ attachment });
  } catch (err) {
    next(err);
  }
});

attachmentsRouter.delete('/:id', requireAuth, (req, res) => {
  const idx = db.attachments.findIndex((a) => a.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Not Found', message: 'Attachment not found.' });
    return;
  }

  const [removed] = db.attachments.splice(idx, 1);
  writeAuditLog({
    req,
    companyId: removed.company_id,
    moduleKey: removed.module_key,
    entityType: 'ATTACHMENT',
    entityId: removed.id,
    action: 'ATTACHMENT_DELETED',
    oldData: removed,
  });

  res.json({ deleted: true, id: removed.id });
});

attachmentsRouter.get('/print-profiles', requireAuth, (_req, res) => {
  res.json({ profiles: db.printerProfiles });
});
