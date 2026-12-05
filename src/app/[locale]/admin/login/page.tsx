'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Mountain } from 'lucide-react';
import {
  ADMIN_BTN_PRIMARY,
  ADMIN_INPUT_CLASS,
  ADMIN_LABEL_CLASS,
} from '@/components/admin/AdminUI';

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await signIn('credentials', {
        username,
        password,
        redirect: false,
      });
      if (!result?.ok) {
        setError('Invalid credentials');
        return;
      }
      const locale = window.location.pathname.split('/')[1];
      router.push(`/${locale}/admin/dashboard`);
    } catch {
      setError('Connection error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#EDF7FC] bg-[radial-gradient(ellipse_at_top_left,_#dceeff_0%,_#EDF7FC_48%,_#e8ecff_100%)] flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-6">
          <div className="flex items-center gap-2.5 bg-white/90 backdrop-blur-md border border-white rounded-full pl-2 pr-4 py-1.5 shadow-sm">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0f51ec] to-[#006b7f] flex items-center justify-center text-white">
              <Mountain className="w-4 h-4" strokeWidth={2.5} />
            </div>
            <span className="text-base font-bold text-[#191e3b]">
              Chalet<span className="text-[#0f51ec]">x</span>
            </span>
          </div>
        </div>

        <div className="bg-white/85 backdrop-blur-xl border border-white rounded-[32px] p-7 shadow-[0_20px_60px_rgba(15,81,236,0.10)]">
          <h1 className="text-[22px] font-semibold tracking-tight text-[#191e3b] mb-1 text-center">Admin Login</h1>
          <p className="text-xs text-slate-400 mb-6 text-center">Sign in to manage your content</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={ADMIN_LABEL_CLASS}>Username</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                className={ADMIN_INPUT_CLASS}
                placeholder="admin"
                required
              />
            </div>
            <div>
              <label className={ADMIN_LABEL_CLASS}>Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className={ADMIN_INPUT_CLASS}
                placeholder="••••••••"
                required
              />
            </div>
            {error && <p className="text-xs font-medium text-[#a33] bg-[#FDECEA] rounded-full px-4 py-2 text-center">{error}</p>}
            <button type="submit" disabled={loading} className={`${ADMIN_BTN_PRIMARY} w-full py-2.5`}>
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
