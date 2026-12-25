import { KeyRound, LogIn, LogOut } from 'lucide-react';
import React, { useState } from 'react';
import { useErp } from '../store/ErpContext';
import { getStoredToken, loginWithJwt, setStoredToken } from '../utils/apiClient';
import { Modal } from './Modal';

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
}

const DEMO_ACCOUNTS = [
  { email: 'admin@enterprise-ltd.com', role: 'SUPER_ADMIN', label: 'Super Admin' },
  { email: 'cfo@enterprise-ltd.com', role: 'GROUP_CFO', label: 'Group CFO' },
  { email: 'plant.head@enterprise-ltd.com', role: 'PLANT_HEAD', label: 'Plant Head' },
  { email: 'hr.manager@enterprise-ltd.com', role: 'HR_MANAGER', label: 'HR Manager' },
  { email: 'auditor@enterprise-ltd.com', role: 'AUDITOR', label: 'Auditor (Read-Only)' },
];

export const LoginModal: React.FC<LoginModalProps> = ({ open, onClose }) => {
  const { setActiveRoleCode, showToast } = useErp();
  const [email, setEmail] = useState('admin@enterprise-ltd.com');
  const [password, setPassword] = useState('Enterprise@2026');
  const [loading, setLoading] = useState(false);
  const [hasToken, setHasToken] = useState(() => Boolean(getStoredToken()));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await loginWithJwt(email, password);
    setLoading(false);

    if (res.ok && res.data) {
      setHasToken(true);
      setActiveRoleCode(res.data.user.role_code);
      showToast(`Signed in via JWT API as ${res.data.user.full_name} (${res.data.user.role_code})`, 'success');
      onClose();
      return;
    }

    // Graceful offline RBAC fallback when API server is not running
    const demo = DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === email.toLowerCase());
    if (demo && password === 'Enterprise@2026') {
      setActiveRoleCode(demo.role);
      showToast(`API offline — activated local RBAC session for ${demo.label}`, 'info');
      onClose();
      return;
    }

    showToast(res.error || 'Invalid credentials.', 'error');
  };

  const handleSignOut = () => {
    setStoredToken(null);
    setHasToken(false);
    showToast('JWT session cleared.', 'info');
  };

  return (
    <Modal
      open={open}
      title="ENTERPRISE LTD. — JWT Sign-In & RBAC Session"
      subtitle="Authenticate against /api/v1/auth/login or switch demo RBAC credentials"
      onClose={onClose}
      maxWidthClass="sm:max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              type="button"
              onClick={() => {
                setEmail(acc.email);
                setPassword('Enterprise@2026');
              }}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                email === acc.email
                  ? 'bg-[#0071e3] text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-white'
              }`}
            >
              {acc.label}
            </button>
          ))}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Corporate Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="erp-input"
            required
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="erp-input"
            required
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          {hasToken ? (
            <button type="button" onClick={handleSignOut} className="erp-btn-secondary text-xs">
              <LogOut className="h-3.5 w-3.5" />
              Sign Out JWT
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <KeyRound className="h-3.5 w-3.5" />
              bcrypt + JWT HS256
            </span>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="erp-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="erp-btn-primary">
              <LogIn className="h-4 w-4" />
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
