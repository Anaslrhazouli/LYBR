import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input, Alert, Card } from './ui';
import { Microphone, MixerSliders } from './icons';
import { apiClient } from '../lib/apiClient';

function Register({ onRegistered, onSwitchToLogin }) {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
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
    
    setLoading(true);

    try {
      await apiClient.post('/auth/register', formData);
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem('postAuthRedirect', '/bookings');
      }
      onRegistered?.();
    } catch (err) {
      const message = err.response?.data?.message || err.message || t('auth.registrationFailed');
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
      icon: <Microphone className="text-primary" />,
      title: t('auth.lookingForStudios'),
      description: t('auth.lookingForStudiosDesc'),
    },
    {
      value: 'host',
      icon: <MixerSliders className="text-primary" />,
      title: t('auth.haveStudio'),
      description: t('auth.haveStudioDesc'),
    },
  ];

  return (
    <section className="w-full max-w-md px-5 animate-fade-up">
      <Card className="overflow-hidden">
        <Card.Body className="space-y-7 py-10">
          <header className="text-center space-y-2">
            <h1 className="font-display text-5xl text-dark tracking-tight">LYBR</h1>
            <p className="text-xs uppercase tracking-widest text-muted">
              {t('auth.joinNetwork')}
            </p>
          </header>

          <form onSubmit={handleSubmit} className="space-y-6">
            <Input
              label={t('auth.name')}
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              placeholder="Ada Lovelace"
            />

            <Input
              label={t('auth.email')}
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="you@example.com"
            />

            <Input
              label={t('auth.password')}
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              required
              placeholder="••••••••"
            />

            {/* Role Selection - Custom Radio Cards */}
            <fieldset className="space-y-3">
              <legend className="text-xs font-semibold uppercase tracking-widest text-muted mb-3">
                {t('auth.whatBringsYou')}
              </legend>
              
              <div className="grid gap-3">
                {roleOptions.map((option) => {
                  const isSelected = formData.role === option.value;
                  return (
                    <label
                      key={option.value}
                      className={`
                        relative flex items-center gap-4 p-4 rounded-2xl border-2 cursor-pointer
                        transition-all duration-200 ease-out
                        ${isSelected 
                          ? 'border-primary bg-primary/5 shadow-sm' 
                          : 'border-dark/10 hover:border-dark/20 hover:bg-surface-raised'
                        }
                      `}
                    >
                      {/* Hidden radio input */}
                      <input
                        type="radio"
                        name="role"
                        value={option.value}
                        checked={isSelected}
                        onChange={handleChange}
                        className="sr-only"
                      />
                      
                      {/* Icon */}
                      <span className={`
                        text-2xl w-12 h-12 flex items-center justify-center rounded-xl
                        transition-colors duration-200
                        ${isSelected ? 'bg-coral/15' : 'bg-ink/5'}
                      `}>
                        {option.icon}
                      </span>
                      
                      {/* Text */}
                      <div className="flex-1">
                        <p className={`font-semibold transition-colors ${isSelected ? 'text-ink' : 'text-ink/80'}`}>
                          {option.title}
                        </p>
                        <p className="text-xs text-muted mt-0.5">
                          {option.description}
                        </p>
                      </div>
                      
                      {/* Check indicator */}
                      <div className={`
                        w-5 h-5 rounded-full border-2 flex items-center justify-center
                        transition-all duration-200
                        ${isSelected 
                          ? 'border-coral bg-coral' 
                          : 'border-ink/20'
                        }
                      `}>
                        {isSelected && (
                          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {error && <Alert variant="error">{error}</Alert>}

            <Button type="submit" variant="accent" className="w-full" disabled={loading}>
              {loading ? t('auth.creating') : t('auth.createAccount')}
            </Button>
          </form>

          <p className="text-center text-sm text-muted">
            {t('auth.alreadyHaveAccount')}{' '}
            <button
              type="button"
              onClick={onSwitchToLogin}
              className="font-semibold text-ink underline decoration-coral decoration-2 underline-offset-4 hover:text-coral transition-colors"
            >
              {t('auth.signInLink')}
            </button>
          </p>
        </Card.Body>
      </Card>
    </section>
  );
}

export default Register;
