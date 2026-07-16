import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Boxes, Lock } from 'lucide-react';
import api from '../api/client';
import { Button, Input } from '../components/UI';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const r = await api.post('/auth/login', { username, password });
      localStorage.setItem('token', r.data.token);
      localStorage.setItem('username', r.data.username);
      const dest = location.state?.from || '/';
      navigate(dest, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-navy-800 px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-teal-500 flex items-center justify-center mb-3">
            <Boxes size={24} className="text-white" />
          </div>
          <div className="font-display font-800 text-white text-xl">StockLedger</div>
          <div className="text-navy-100/60 text-sm mt-1">Sign in to manage your shop</div>
        </div>
        <form onSubmit={submit} className="bg-white rounded-2xl shadow-xl p-6 space-y-4">
          <Input label="Username" value={username} onChange={e => setUsername(e.target.value)} autoFocus required />
          <Input label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          {error && (
            <div className="flex items-center gap-2 text-sm text-danger-500 bg-danger-400/10 px-3 py-2 rounded-lg">
              <Lock size={14} /> {error}
            </div>
          )}
          <Button type="submit" className="w-full justify-center" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </div>
    </div>
  );
}
