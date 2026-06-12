import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Login() {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const [form, setForm]     = useState({ email: 'admin@nexuserp.com', password: 'Admin1234!' });
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await login(form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err?.response?.data?.error || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-logo">NexusERP</div>
        <div className="login-sub">Sign in to your workspace</div>

        {error && <div className="alert alert-err login-error">{error}</div>}

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <input type="email" value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              placeholder="you@company.com" required autoFocus />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••" required />
          </div>
          <button className="btn btn-primary" type="submit"
                  style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
                  disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div style={{ marginTop: 20, padding: 12, background: 'var(--bg)', borderRadius: 8, fontSize: 12 }}>
          <strong style={{ color: 'var(--text-2)' }}>Demo credentials</strong>
          <div style={{ marginTop: 6, color: 'var(--text-3)', lineHeight: 1.7 }}>
            admin@nexuserp.com / Admin1234! (admin)<br />
            manager@nexuserp.com / Admin1234! (manager)<br />
            staff@nexuserp.com / Staff1234! (staff)
          </div>
        </div>
      </div>
    </div>
  );
}