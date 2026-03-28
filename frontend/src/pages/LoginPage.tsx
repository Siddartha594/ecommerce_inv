import React, { useState } from 'react';
import { useHistory } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Role } from '../types';

function getDefaultRoute(role: Role): string {
  if (role === 'customer') return '/shop';
  if (role === 'support') return '/issues';
  return '/dashboard';
}

interface RoleMeta { role: Role; label: string; icon: string; }

const ROLE_CREDS: RoleMeta[] = [
  { role: 'admin',             label: 'Admin',             icon: 'fa-shield-alt' },
  { role: 'inventory_manager', label: 'Inventory Manager', icon: 'fa-warehouse'  },
  { role: 'sales_manager',     label: 'Sales Manager',     icon: 'fa-chart-line' },
  { role: 'support',           label: 'Support',           icon: 'fa-headset'    },
  { role: 'customer',          label: 'Customer',          icon: 'fa-user'       },
];

export default function LoginPage() {
  const { login } = useAuth();
  const history   = useHistory();

  const [selectedRole, setSelectedRole] = useState('');
  const [email, setEmail]               = useState('');
  const [password, setPassword]         = useState('');
  const [roleErr, setRoleErr]           = useState('');
  const [emailErr, setEmailErr]         = useState('');
  const [passErr, setPassErr]           = useState('');
  const [apiError, setApiError]         = useState('');
  const [loading, setLoading]           = useState(false);
  const [showPw, setShowPw]             = useState(false);

  const roleMeta = ROLE_CREDS.find(r => r.role === selectedRole);

  function handleRoleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    setSelectedRole(e.target.value);
    setRoleErr(''); setApiError('');
  }

  function validate(): boolean {
    let valid = true;
    if (!selectedRole)              { setRoleErr('Please select a role');    valid = false; } else setRoleErr('');
    if (!email.trim())              { setEmailErr('Email is required');      valid = false; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setEmailErr('Enter a valid email'); valid = false; }
    else setEmailErr('');
    if (!password.trim())           { setPassErr('Password is required');    valid = false; }
    else if (password.length < 3)   { setPassErr('Password too short');      valid = false; }
    else setPassErr('');
    return valid;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true); setApiError('');
    try {
      const user = await login(email, password);
      history.push(getDefaultRoute(user.role));
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Login failed');
    }
    setLoading(false);
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo"><i className="fas fa-store" /><span>ShopFlow</span></div>
        <h2 className="login-title">Welcome Back</h2>
        <p className="login-sub">Select your role and sign in to continue</p>

        {apiError && <div className="login-error"><i className="fas fa-exclamation-circle" /> {apiError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label">Role</label>
            <div className="role-select-wrap">
              <span className="role-select-icon">
                <i className={'fas ' + (roleMeta ? roleMeta.icon : 'fa-user-circle')} style={roleMeta ? undefined : { color: 'var(--text-muted)' }} />
              </span>
              <select className={'form-control role-select' + (roleErr ? ' error' : '')} value={selectedRole} onChange={handleRoleChange} style={{ paddingLeft: 36 }}>
                <option value="">-- Select a role --</option>
                {ROLE_CREDS.map(r => <option key={r.role} value={r.role}>{r.label}</option>)}
              </select>
            </div>
            {roleErr && <span className="form-error">{roleErr}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div className="input-with-icon">
              <i className="fas fa-envelope" />
              <input type="email" className={'form-control' + (emailErr ? ' error' : '')} placeholder="you@shopflow.com" value={email} onChange={e => { setEmail(e.target.value); setEmailErr(''); }} />
            </div>
            {emailErr && <span className="form-error">{emailErr}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="input-with-icon">
              <i className="fas fa-lock" />
              <input type={showPw ? 'text' : 'password'} className={'form-control' + (passErr ? ' error' : '')} placeholder="Enter your password" value={password} onChange={e => { setPassword(e.target.value); setPassErr(''); }} />
              <button type="button" className="pw-toggle" onClick={() => setShowPw(s => !s)}>
                <i className={'fas ' + (showPw ? 'fa-eye-slash' : 'fa-eye')} />
              </button>
            </div>
            {passErr && <span className="form-error">{passErr}</span>}
          </div>

          <button type="submit" className="btn btn-primary login-btn" disabled={loading}>
            {loading ? <span><i className="fas fa-spinner fa-spin" /> Signing in...</span> : <span>Sign In <i className="fas fa-arrow-right" /></span>}
          </button>
        </form>
      </div>
    </div>
  );
}
