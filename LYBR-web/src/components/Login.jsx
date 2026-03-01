import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input, Alert } from './ui';
import { apiClient } from '../lib/apiClient';
import { useAuth } from '../context/AuthContext';
import Logo from '../assets/Logo.png';

const LOGIN_IMAGE =
  'https://images.ctfassets.net/anpxw7hl9rcg/3Y8dcXy6IgbGobXSJJmGDH/cac35581e3c74974d13ea497b6872531/STUDIOMATIC_LEOFAVREAU-27.webp';

function Login({ onSwitchToRegister }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await apiClient.post('/auth/login', { email, password, rememberMe });
      await login();
    } catch (err) {
      const raw = err.response?.data?.message || err.message || '';
      const message = raw === 'INVALID_CREDENTIALS'
        ? t('auth.invalidCredentials')
        : Array.isArray(raw) ? raw.join(', ') : (raw || t('auth.loginFailed'));
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex w-full min-h-screen">
      {/* ── Left: Form ── */}
      <div className="w-full lg:w-1/2 flex items-center justify-center px-6 py-10 bg-white overflow-y-auto">
        <div className="w-full max-w-md space-y-8 animate-fade-up">
          {/* Logo */}
          <header className="space-y-3">
            <img src={Logo} alt="LYBR" className="h-14 w-auto object-contain" />
            <p className="text-xs uppercase tracking-[0.25em] text-muted font-semibold">
              {t('auth.tagline')}
            </p>
          </header>

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label={t('auth.email')}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
            />

            <Input
              label={t('auth.password')}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
            />

            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary accent-primary"
              />
              <span className="text-sm text-muted">{t('auth.stayConnected')}</span>
            </label>

            {error && <Alert variant="error">{error}</Alert>}

            <Button
              type="submit"
              variant="primary"
              className="w-full py-3.5! text-base! font-bold!"
              disabled={loading}
            >
              {loading ? t('auth.signingIn') : t('auth.signIn')}
            </Button>
          </form>

          <p className="text-center text-sm text-muted">
            {t('auth.newHere')}{' '}
            <button
              type="button"
              onClick={onSwitchToRegister}
              className="font-semibold text-dark underline decoration-primary decoration-2 underline-offset-4 hover:text-primary transition-colors"
            >
              {t('auth.createAccountLink')}
            </button>
          </p>
        </div>
      </div>

      {/* ── Right: Image ── */}
      <div className="hidden lg:block lg:w-1/2 p-[5px]">
        <div className="relative w-full h-full rounded-[10px] overflow-hidden">
          <img
            src={LOGIN_IMAGE}
            alt="Studio session"
            className="absolute inset-0 w-full h-full object-cover"
          />
          {/* 70 % dark-blue → 30 % primary red-orange */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(135deg, rgba(41,35,92,0.85) 0%, rgba(41,35,92,0.75) 70%, rgba(251,53,14,0.55) 100%)',
            }}
          />
          {/* Floating text */}
          <div className="absolute bottom-12 left-10 right-10 space-y-3">
            <h2 className="font-display text-4xl text-white leading-tight">
              Ton studio t'attend.
            </h2>
            <p className="text-white/60 text-sm max-w-sm">
              Connecte-toi et réserve ta prochaine session en quelques clics.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
