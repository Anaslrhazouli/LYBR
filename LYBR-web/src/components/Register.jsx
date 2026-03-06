import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input, Alert } from './ui';
import { Microphone, MixerSliders, Check } from './icons';
import { apiClient } from '../lib/apiClient';
import { setToken } from '../lib/tokenStorage';
import { useToast } from '../context/ToastContext';
import PasswordStrengthChecklist, { isPasswordValid } from './PasswordStrengthChecklist';
import Logo from '../assets/Logo.png';

const REGISTER_IMAGE =
  'https://images.ctfassets.net/anpxw7hl9rcg/3688COoeKGxDez1H6uKoQr/7bb177202ad1c3bea7f7a9dc5851c779/beatmaking_studiovide_2.webp';

function Register({ onRegistered, onSwitchToLogin }) {
  const { t } = useTranslation();
  const { addToast } = useToast();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.role) {
      setError(t('auth.selectRole'));
      return;
    }

    if (!isPasswordValid(formData.password)) {
      setError(t('auth.passwordTooWeak'));
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError(t('auth.passwordMismatch'));
      return;
    }

    setLoading(true);

    try {
      const { confirmPassword, ...payload } = formData;
      const { data } = await apiClient.post('/auth/register', payload);
      setToken(data.accessToken);
      addToast({ message: t('auth.registerSuccess') });
      onRegistered?.();
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        t('auth.registrationFailed');
      setError(Array.isArray(message) ? message.join(', ') : message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const roleOptions = [
    {
      value: 'artist',
      icon: <Microphone className="w-5 h-5" />,
      title: t('auth.lookingForStudios'),
      description: t('auth.lookingForStudiosDesc'),
    },
    {
      value: 'host',
      icon: <MixerSliders className="w-5 h-5" />,
      title: t('auth.haveStudio'),
      description: t('auth.haveStudioDesc'),
    },
  ];

  return (
    <div className="flex w-full min-h-screen">
      {/* ── Left: Form ── */}
      <div className="w-full lg:w-1/2 flex items-center justify-center px-6 py-10 bg-white overflow-y-auto">
        <div className="w-full max-w-md space-y-7 animate-fade-up">
          {/* Logo */}
          <header className="space-y-3">
            <img src={Logo} alt="LYBR" className="h-14 w-auto object-contain" />
            <p className="text-xs uppercase tracking-[0.25em] text-muted font-semibold">
              {t('auth.joinNetwork')}
            </p>
          </header>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label={t('auth.name')}
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                placeholder="Ada Lovelace"
              />
              <Input
                label={t('auth.phone')}
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
                required
                placeholder={t('auth.phonePlaceholder')}
              />
            </div>

            <Input
              label={t('auth.email')}
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="you@example.com"
            />

            <div>
              <Input
                label={t('auth.password')}
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                required
                placeholder="••••••••"
              />
              <PasswordStrengthChecklist password={formData.password} />
            </div>

            <Input
              label={t('auth.confirmPassword')}
              name="confirmPassword"
              type="password"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
              placeholder="••••••••"
              error={
                formData.confirmPassword && formData.password !== formData.confirmPassword
                  ? t('auth.passwordMismatch')
                  : undefined
              }
            />

            {/* Role Selection */}
            <fieldset className="space-y-3">
              <legend className="text-xs font-semibold uppercase tracking-[0.2em] text-muted mb-2">
                {t('auth.whatBringsYou')}
              </legend>
              <div className="grid grid-cols-2 gap-3">
                {roleOptions.map((option) => {
                  const isSelected = formData.role === option.value;
                  return (
                    <label
                      key={option.value}
                      className={`
                        group relative flex items-center gap-3 p-3.5 rounded-2xl border cursor-pointer
                        transition-all duration-200 ease-out
                        ${
                          isSelected
                            ? 'border-primary bg-primary/5 shadow-[0_0_0_1px_var(--color-primary)]'
                            : 'border-dark/10 hover:border-dark/25 hover:shadow-sm'
                        }
                      `}
                    >
                      <input
                        type="radio"
                        name="role"
                        value={option.value}
                        checked={isSelected}
                        onChange={handleChange}
                        className="sr-only"
                      />
                      {/* Icon pill */}
                      <span
                        className={`shrink-0 w-10 h-10 flex items-center justify-center rounded-xl transition-colors
                          ${isSelected ? 'bg-primary text-white' : 'bg-surface text-dark group-hover:bg-dark/5'}
                        `}
                      >
                        {option.icon}
                      </span>
                      {/* Text */}
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-semibold leading-tight ${isSelected ? 'text-dark' : 'text-dark/80'}`}>
                          {option.title}
                        </p>
                        <p className="text-[10px] text-muted leading-snug mt-0.5 truncate">
                          {option.description}
                        </p>
                      </div>
                      {/* Check */}
                      {isSelected && (
                        <span className="shrink-0 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                          <Check className="w-3 h-3 text-white" />
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {error && <Alert variant="error">{error}</Alert>}

            <Button
              type="submit"
              variant="primary"
              className="w-full py-3.5! text-base! font-bold!"
              disabled={loading}
            >
              {loading ? t('auth.creating') : t('auth.createAccount')}
            </Button>
          </form>

          <p className="text-center text-sm text-muted">
            {t('auth.alreadyHaveAccount')}{' '}
            <button
              type="button"
              onClick={onSwitchToLogin}
              className="font-semibold text-dark underline decoration-primary decoration-2 underline-offset-4 hover:text-primary transition-colors"
            >
              {t('auth.signInLink')}
            </button>
          </p>
        </div>
      </div>

      {/* ── Right: Image ── */}
      <div className="hidden lg:block lg:w-1/2 p-[5px]">
        <div className="relative w-full h-full rounded-[10px] overflow-hidden">
          <img
            src={REGISTER_IMAGE}
            alt="Studio"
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
              {t('auth.registerHero')}
            </h2>
            <p className="text-white/60 text-sm max-w-sm">
              {t('auth.registerHeroSub')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;
