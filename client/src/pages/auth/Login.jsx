// src/pages/auth/Login.jsx
import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Eye, EyeOff, Lock, UserRound, Building2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import toast from 'react-hot-toast';

const ROLE_META = {
  student: {
    label: 'Student',
    icon: '🎓',
    idLabel: 'Roll Number',
    idPlaceholder: 'e.g. CSE2021001',
    helper: 'Use your student roll number and password.',
  },
  admin: {
    label: 'Admin',
    icon: '🏛️',
    idLabel: 'Admin ID',
    idPlaceholder: 'e.g. ADM001',
    helper: 'Use your admin ID and password.',
  },
  warden: {
    label: 'Warden',
    icon: '🔑',
    idLabel: 'Warden ID',
    idPlaceholder: 'e.g. WRD001',
    helper: 'Use your warden ID, block, and password.',
  },
};

export function Login() {
  const { role: roleParam } = useParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const selectedRole = ['student', 'admin', 'warden'].includes(roleParam) ? roleParam : '';
  const [formData, setFormData] = useState({
    identifier: '',
    role: selectedRole || 'student',
    block: '',
    password: '',
    remember: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const effectiveRole = selectedRole || formData.role;
  const roleMeta = ROLE_META[effectiveRole];

  const resetForm = (nextRole = effectiveRole) => {
    setFormData({
      identifier: '',
      role: nextRole,
      block: '',
      password: '',
      remember: false,
    });
    setShowPassword(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        identifier: formData.identifier.trim(),
        password: formData.password,
        role: effectiveRole,
      };
      if (effectiveRole === 'warden') payload.block = formData.block.trim().toUpperCase();

      const user = await login(payload);
      if (selectedRole && user.role !== selectedRole) {
        toast.error(`This login is for ${selectedRole} accounts only`);
        return;
      }
      toast.success(`Welcome back, ${user.name}!`);
      resetForm(user.role);
      navigate(`/${user.role}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <h1 className="auth-logo">HOSTILERZ</h1>
            <p className="auth-subtitle">
              {selectedRole ? `Sign in as ${roleMeta.label}` : 'Choose your role and sign in'}
            </p>
          </div>

          {!selectedRole && (
            <div className="role-login-switch" role="radiogroup" aria-label="Select role">
              {Object.entries(ROLE_META).map(([role, meta]) => (
                <button
                  key={role}
                  type="button"
                  className={`role-login-chip ${formData.role === role ? 'is-active' : ''}`}
                  onClick={() => resetForm(role)}
                >
                  <span>{meta.icon}</span>
                  {meta.label}
                </button>
              ))}
            </div>
          )}

          <div className="auth-role-badge">
            <span>{roleMeta.icon}</span>
            <div>
              <strong>{roleMeta.label} Login</strong>
              <p>{roleMeta.helper}</p>
            </div>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">{roleMeta.idLabel}</label>
              <div className="input-wrapper">
                {effectiveRole === 'student' && <UserRound size={18} className="input-icon" />}
                {effectiveRole === 'admin' && <Building2 size={18} className="input-icon" />}
                {effectiveRole === 'warden' && <ShieldCheck size={18} className="input-icon" />}
                <input
                  type="text"
                  name="identifier"
                  placeholder={roleMeta.idPlaceholder}
                  value={formData.identifier}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            {effectiveRole === 'warden' && (
              <div className="form-group">
                <label className="form-label">Block *</label>
                <select
                  name="block"
                  value={formData.block}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select block</option>
                  <option value="A">Block A</option>
                  <option value="B">Block B</option>
                  <option value="C">Block C</option>
                  <option value="D">Block D</option>
                </select>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="input-wrapper">
                <Lock size={18} className="input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
                <button
                  type="button"
                  className="input-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="form-row">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="remember"
                  checked={formData.remember}
                  onChange={handleChange}
                />
                <span>Remember me</span>
              </label>
              <span className="forgot-link">Contact admin for password reset</span>
            </div>

            <button
              type="submit"
              className="btn-primary btn-full"
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="auth-footer">
            Need a different role?{' '}
            <Link to="/" className="auth-link">Back to landing</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
