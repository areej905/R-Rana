import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import BackButton from '../components/BackButton';
import API from '../utils/api';

export default function FinanceLogin() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [shaking, setShaking]   = useState(false);
  const [inputError, setInputError] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) return toast.warn('Please fill all fields');
    setLoading(true);
    try {
      const res = await API.post('/auth/admin/login', { email, password });
      if (res.data.role !== 'finance' && res.data.role !== 'admin') {
        throw new Error('Not a finance account');
      }
      localStorage.setItem('financeToken', res.data.token);
      localStorage.setItem('financeName', res.data.name);
      localStorage.setItem('financeRole', res.data.role);
      localStorage.setItem('financeId', res.data._id || '');
      toast.success('Welcome, Finance Manager!');
      navigate('/finance/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid credentials');
      setShaking(true); setInputError(true);
      setTimeout(() => setShaking(false), 500);
      setTimeout(() => setInputError(false), 2000);
    } finally { setLoading(false); }
  };

  const particles = Array.from({ length: 20 }, (_, i) => ({
    left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`,
    delay: `${Math.random() * 6}s`, size: `${2 + Math.random() * 3}px`,
  }));

  return (
    <div className="login-page">
      <BackButton />
      {particles.map((p, i) => (
        <div key={i} className="particle" style={{ left: p.left, top: p.top, animationDelay: p.delay, width: p.size, height: p.size }} />
      ))}
      <div className={`login-card ${shaking ? 'shake' : ''}`} data-aos="zoom-in">
        <div className="text-center mb-4">
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(212,168,83,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: '1.5rem', border: '1px solid rgba(212,168,83,0.25)' }}>💰</div>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.8rem', background: 'linear-gradient(135deg, #D4A853, #F0C875)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Finance Panel
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Sign in to manage finance & orders</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label-gold">Email</label>
            <input type="email" className={`form-control form-control-dark ${inputError ? 'input-error' : ''}`}
              placeholder="finance@beautifyhub.com" value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div className="mb-4">
            <label className="form-label-gold">Password</label>
            <input type="password" className={`form-control form-control-dark ${inputError ? 'input-error' : ''}`}
              placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          <button type="submit" className="btn-gold w-100" style={{ padding: '14px' }} disabled={loading}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
