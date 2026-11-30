import React, { useEffect, useState } from 'react';
import { KeyRound, Lock, ShieldCheck, UserPlus, X } from 'lucide-react';
import type { AuthUser } from '../types/ezzic';

interface AuthModalProps {
  open: boolean;
  adminNeedsSetup: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, user: AuthUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  adminNeedsSetup,
  onClose,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'claim-admin'>(
    adminNeedsSetup ? 'claim-admin' : 'login'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(adminNeedsSetup ? 'claim-admin' : 'login');
    }
  }, [open, adminNeedsSetup]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const endpoint =
      mode === 'claim-admin'
        ? '/api/auth/claim-admin'
        : mode === 'register'
          ? '/api/auth/register'
          : '/api/auth/login';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Autentikasi gagal.');
        return;
      }
      onAuthenticated(data.token as string, data.user as AuthUser);
      onClose();
    } catch {
      setError('Gagal terhubung ke layanan autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Autentikasi Akun EZZIC"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-[#141414] border border-white/15 w-full max-w-md p-6 sm:p-7 shadow-2xl">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-[11px] font-semibold text-[#f7f1e1] mb-1">
              Sistem Keamanan EZZIC
            </p>
            <h2 className="text-xl font-bold text-white">
              {mode === 'claim-admin'
                ? 'Aktivasi Akun Admin Toko'
                : mode === 'register'
                  ? 'Daftar Akun Pelanggan'
                  : 'Masuk ke EZZIC'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela login"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-neutral-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="flex gap-1 p-1 bg-[#1d1d1d] border border-white/10 rounded-lg mb-5">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode('login');
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
              mode === 'login' ? 'bg-white text-[#111111]' : 'text-neutral-300 hover:text-white'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode('register');
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
              mode === 'register' ? 'bg-white text-[#111111]' : 'text-neutral-300 hover:text-white'
            }`}
          >
            Daftar
          </button>
          {adminNeedsSetup && (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMode('claim-admin');
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
                mode === 'claim-admin'
                  ? 'bg-[#f7f1e1] text-[#111111]'
                  : 'text-[#f7f1e1] hover:bg-white/5'
              }`}
            >
              Setup Admin
            </button>
          )}
        </div>

        {mode === 'claim-admin' && (
          <div className="mb-4 p-3 bg-[#1d1d1d] border border-[#f7f1e1]/25 text-xs text-neutral-300 leading-relaxed">
            Belum ada administrator terdaftar. Klaim akun pemilik toko pertama Anda untuk mengakses
            Dashboard Analitik &amp; Manajemen EZZIC.
          </div>
        )}

        {error && (
          <p className="mb-4 p-3 bg-red-500/10 border border-red-500/30 text-xs text-red-400">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {(mode === 'register' || mode === 'claim-admin') && (
            <div>
              <label className="block text-xs text-neutral-300 mb-1.5">Nama Lengkap</label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={mode === 'claim-admin' ? 'Pemilik Toko EZZIC' : 'Nama Anda'}
                className="w-full h-10 px-3 bg-[#191919] border border-white/15 text-sm text-white focus:outline-none focus:border-[#f7f1e1]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs text-neutral-300 mb-1.5">Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={mode === 'claim-admin' ? 'admin@ezzic.id' : 'email@contoh.com'}
              className="w-full h-10 px-3 bg-[#191919] border border-white/15 text-sm text-white focus:outline-none focus:border-[#f7f1e1]"
            />
          </div>

          <div>
            <label className="block text-xs text-neutral-300 mb-1.5">
              Password {mode === 'claim-admin' ? '(minimal 8 karakter)' : ''}
            </label>
            <input
              required
              type="password"
              minLength={mode === 'claim-admin' ? 8 : 6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full h-10 px-3 bg-[#191919] border border-white/15 text-sm text-white focus:outline-none focus:border-[#f7f1e1]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-white hover:bg-[#f7f1e1] disabled:opacity-60 text-[#111111] text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {mode === 'claim-admin' ? (
              <ShieldCheck className="w-4 h-4" />
            ) : mode === 'register' ? (
              <UserPlus className="w-4 h-4" />
            ) : (
              <KeyRound className="w-4 h-4" />
            )}
            <span>
              {loading
                ? 'Memproses...'
                : mode === 'claim-admin'
                  ? 'Aktifkan Akun Admin & Masuk'
                  : mode === 'register'
                    ? 'Buat Akun Pelanggan'
                    : 'Masuk Aman'}
            </span>
          </button>

          <p className="text-[11px] text-neutral-500 flex items-center justify-center gap-1.5 pt-1">
            <Lock className="w-3 h-3" />
            <span>Sesi terlindungi enkripsi HMAC &amp; hashing scrypt</span>
          </p>
        </form>
      </div>
    </div>
  );
};
