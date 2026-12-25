import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { writeAuditLog } from '../middleware/audit';
import { requireAuth, signAuthToken } from '../middleware/auth';
import { db } from '../services/datastore';
import { loginSchema } from '../validators/schemas';

export const authRouter = Router();

authRouter.post('/login', (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);
    const user = db.users.find(
      (u) => u.email.toLowerCase() === parsed.email.toLowerCase() && u.is_active
    );

    if (!user || !bcrypt.compareSync(parsed.password, user.password_hash)) {
      res.status(401).json({
        error: 'Authentication Failed',
        message: 'Invalid email address or password.',
      });
      return;
    }

    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      fullName: user.full_name,
      roleCode: user.role_code,
      companyId: user.company_id,
      department: user.department,
    });

    writeAuditLog({
      req,
      companyId: user.company_id,
      moduleKey: 'it-system-admin',
      entityType: 'USER_SESSION',
      entityId: user.id,
      action: 'LOGIN_SUCCESS',
      newData: { email: user.email, role: user.role_code },
    });

    res.json({
      token,
      user: {
        id: user.id,
        company_id: user.company_id,
        employee_code: user.employee_code,
        full_name: user.full_name,
        email: user.email,
        role_code: user.role_code,
        role_name: user.role_name,
        department: user.department,
      },
      permissions: db.getPermissionsForRole(user.role_code),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, (req, res) => {
  const user = db.users.find((u) => u.id === req.user!.userId);
  if (!user) {
    res.status(404).json({ error: 'Not Found', message: 'User profile not found.' });
    return;
  }

  res.json({
    user: {
      id: user.id,
      company_id: user.company_id,
      employee_code: user.employee_code,
      full_name: user.full_name,
      email: user.email,
      role_code: user.role_code,
      role_name: user.role_name,
      department: user.department,
    },
    permissions: db.getPermissionsForRole(user.role_code),
  });
});

authRouter.get('/roles', requireAuth, (_req, res) => {
  const roles = Object.keys(db.rolePermissions).map((code) => ({
    code,
    permissionsCount: db.rolePermissions[code as keyof typeof db.rolePermissions].filter(
      (p) => p.can_view
    ).length,
  }));
  res.json({ roles, matrix: db.rolePermissions });
});

authRouter.get('/users', requireAuth, (_req, res) => {
  res.json({
    users: db.users.map(({ password_hash: _ph, ...safe }) => safe),
  });
});
