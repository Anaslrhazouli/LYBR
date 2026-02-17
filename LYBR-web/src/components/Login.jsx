import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input, Alert, Card } from './ui';
import { apiClient } from '../lib/apiClient';
import { useAuth } from '../context/AuthContext';
import Logo from '../assets/Logo.png';

function Login({ onSwitchToRegister }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data } = await apiClient.post('/auth/login', { email, password });
      if (!data?.accessToken) {
        throw new Error('Missing access token in response');
      }
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem('postAuthRedirect', '/bookings');
      }
      login(data.accessToken);
    } catch (err) {
      const message = err.response?.data?.message || err.message || t('auth.loginFailed');
      setError(Array.isArray(message) ? message.join(', ') : message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="w-full max-w-md px-5 animate-fade-up">
      <Card className="overflow-hidden">
        <Card.Body className="space-y-7 py-10">
          {/* Brand mark */}
          <header className="text-center space-y-4">
            <img
              src={Logo}
              alt="LYBR"
              className="h-16 w-auto mx-auto object-contain"
            />
            <p className="text-xs uppercase tracking-widest text-muted">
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

            {error && <Alert variant="error">{error}</Alert>}

            <Button type="submit" className="w-full" disabled={loading}>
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
        </Card.Body>
      </Card>
    </section>
  );
}

export default Login;
