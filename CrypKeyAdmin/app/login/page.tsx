'use client';

import { AlertCircle, Lock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function LoginPage() {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();

      if (data.success) {
        router.push('/dashboard');
      } else {
        setError(data.error || 'Invalid credentials');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-black to-zinc-950 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">

        {/* Card */}
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 text-white rounded-2xl shadow-2xl p-8">

          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className="bg-white/20 p-3 rounded-full shadow-lg">
              <Lock size={32} className="text-white" />
            </div>
          </div>

          {/* Headings */}
          <h1 className="text-3xl font-semibold text-center mb-2 tracking-tight">
            Admin Access
          </h1>
          <p className="text-center text-zinc-300 mb-6 text-sm">
            Enter your password to continue
          </p>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Error */}
            {error && (
              <div className="flex items-center gap-3 p-3 bg-red-900/20 border border-red-700/40 rounded-lg">
                <AlertCircle size={20} className="text-red-400" />
                <span className="text-red-300 text-sm">{error}</span>
              </div>
            )}

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-zinc-300 mb-2"
              >
                Password
              </label>

              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                disabled={loading}
                className="w-full px-4 py-2 rounded-lg text-white bg-zinc-800/50 border border-zinc-700
                placeholder-zinc-500 outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                transition"
              />
            </div>

            {/* Button */}
            <button
              type="submit"
              disabled={loading || !password}
              className="w-full py-2 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 font-medium
              transition-all disabled:bg-zinc-600 disabled:cursor-not-allowed shadow-lg shadow-blue-600/20"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>

          </form>

          {/* Footer */}
          <p className="text-center text-zinc-500 text-xs mt-6">
            Only authorized administrators can access this area
          </p>
        </div>
      </div>
    </div>
  );
}
