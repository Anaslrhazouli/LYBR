import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Card, Button, Input, Textarea, Alert } from '../components/ui';
import Modal from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../lib/apiClient';
import { ChevronLeft, Lock, Spinner, Check, Camera } from '../components/icons';
import { useAvatarUpload } from '../hooks/useAvatarUpload';
import PasswordStrengthChecklist, { isPasswordValid } from '../components/PasswordStrengthChecklist';
import Logo from '../assets/Logo.png';

const fetchProfile = async () => {
  const { data } = await apiClient.get('/users/profile');
  return data;
};

function EditProfilePage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  
  const [feedback, setFeedback] = useState(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const fileInputRef = useRef(null);
  const avatarUploadMutation = useAvatarUpload();

  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: fetchProfile,
  });

  const [formData, setFormData] = useState(null);

  useEffect(() => {
    if (!profile) {
      return;
    }

    const location = profile.location;
    setFormData((prev) =>
      prev ?? {
        name: profile.name || '',
        email: profile.email || '',
        bio: profile.bio || '',
        avatarUrl: profile.avatarUrl || '',
        city: location?.city || '',
        country: location?.country || '',
      },
    );
  }, [profile]);

  const updateMutation = useMutation({
    mutationFn: (data) => apiClient.patch('/users/profile', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      refreshUser?.();
      setFeedback({ type: 'success', message: t('profile.edit.success') });
      setTimeout(() => navigate('/profile'), 1500);
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        message: error.response?.data?.message || t('profile.edit.failedUpdate'),
      });
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const updateData = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      bio: formData.bio.trim() || null,
      avatarUrl: formData.avatarUrl.trim() || null,
      location: (formData.city || formData.country) ? {
        city: formData.city.trim() || null,
        country: formData.country.trim() || null,
      } : null,
    };

    updateMutation.mutate(updateData);
  };

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleAvatarPick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file || !user?.id) {
      return;
    }

    try {
      setFeedback(null);
      const avatarUrl = await avatarUploadMutation.mutateAsync({ file, userId: user.id });
      setFormData((prev) => ({ ...prev, avatarUrl }));
      await refreshUser?.();
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      setFeedback({ type: 'success', message: t('profile.edit.avatarUploaded') });
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error.message || t('profile.edit.failedUploadAvatar'),
      });
    }
  };

  if (isLoading || !formData) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4 text-muted">
        <img src={Logo} alt="LYBR" className="h-12 w-auto animate-pulse" />
        <span className="text-xs uppercase tracking-widest">{t('common.loading')}</span>
      </div>
    );
  }

  return (
    <section className="animate-fade-up space-y-6 max-w-xl mx-auto">
      {/* Header */}
      <div>
        <button
          onClick={() => navigate('/profile')}
          className="flex items-center gap-2 text-muted hover:text-dark transition-colors mb-4"
        >
          <ChevronLeft className="w-4 h-4" />
          {t('profile.backToProfile')}
        </button>
        <p className="text-xs uppercase tracking-widest text-primary mb-1">{t('profile.settings')}</p>
        <h1 className="font-display text-3xl text-dark">{t('profile.edit.title')}</h1>
      </div>

      {feedback && (
        <Alert variant={feedback.type === 'success' ? 'success' : 'error'}>
          {feedback.message}
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Avatar */}
        <div className="flex flex-col items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarUpload}
            className="hidden"
          />
          <div className="relative group">
            {formData.avatarUrl ? (
              <img
                src={formData.avatarUrl}
                alt={t('profile.edit.avatarPreview')}
                className="w-24 h-24 rounded-full object-cover ring-4 ring-primary/10"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'flex';
                }}
              />
            ) : null}
            <div 
              className={`w-24 h-24 rounded-full bg-linear-to-br from-accent to-primary flex items-center justify-center ring-4 ring-primary/10 ${formData.avatarUrl ? 'hidden' : ''}`}
            >
              <span className="text-3xl font-bold text-white uppercase">
                {formData.name?.charAt(0) || '?'}
              </span>
            </div>
            {/* Overlay upload button */}
            <button
              type="button"
              onClick={handleAvatarPick}
              disabled={avatarUploadMutation.isPending}
              className="absolute inset-0 flex items-center justify-center rounded-full bg-dark/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer disabled:cursor-wait"
            >
              {avatarUploadMutation.isPending ? (
                <Spinner className="w-6 h-6 text-white" />
              ) : (
                <Camera className="w-6 h-6 text-white" />
              )}
            </button>
          </div>
          <p className="text-xs text-muted">{t('profile.edit.clickToUpload')}</p>
        </div>

        {/* Name & Email */}
        <div className="space-y-4">
          <Input
            label={t('profile.edit.name')}
            placeholder={t('profile.edit.namePlaceholder')}
            value={formData.name}
            onChange={handleChange('name')}
            required
          />
          
          <Input
            label={t('profile.edit.email')}
            type="email"
            placeholder={t('profile.edit.emailPlaceholder')}
            value={formData.email}
            onChange={handleChange('email')}
            required
          />
        </div>

        {/* Bio */}
        <Textarea
          label={t('profile.edit.bio')}
          placeholder={t('profile.edit.bioPlaceholder')}
          value={formData.bio}
          onChange={handleChange('bio')}
          rows={3}
        />

        {/* Location */}
        <div className="grid grid-cols-2 gap-4">
          <Input
            label={t('profile.edit.city')}
            placeholder={t('profile.edit.cityPlaceholder')}
            value={formData.city}
            onChange={handleChange('city')}
          />
          <Input
            label={t('profile.edit.country')}
            placeholder={t('profile.edit.countryPlaceholder')}
            value={formData.country}
            onChange={handleChange('country')}
          />
        </div>

        {/* Password Section */}
        <div className="pt-4 border-t border-dark/10">
          <button
            type="button"
            onClick={() => setShowPasswordModal(true)}
            className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 transition-colors"
          >
            <Lock className="w-4 h-4" />
            {t('profile.edit.changePassword')}
          </button>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-4 pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/profile')}
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            disabled={updateMutation.isPending || !formData.name.trim() || !formData.email.trim()}
          >
            {updateMutation.isPending ? (
              <>
                <Spinner className="w-4 h-4 mr-2" />
                {t('profile.edit.saving')}
              </>
            ) : (
              t('profile.edit.save')
            )}
          </Button>
        </div>
      </form>

      {/* Password Change Modal */}
      {showPasswordModal && (
        <PasswordChangeModal onClose={() => setShowPasswordModal(false)} />
      )}
    </section>
  );
}

function PasswordChangeModal({ onClose }) {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const mutation = useMutation({
    mutationFn: (data) => apiClient.post('/users/change-password', data),
    onSuccess: () => {
      setSuccess(true);
      setTimeout(() => onClose(), 2000);
    },
    onError: (error) => {
      const raw = error.response?.data?.message;
      const msg = Array.isArray(raw) ? raw[0] : raw;
      if (typeof msg === 'string' && msg.includes('incorrect')) {
        setError(t('profile.edit.incorrectPassword'));
      } else if (typeof msg === 'string' && msg.includes('uppercase')) {
        setError(t('auth.passwordTooWeak'));
      } else {
        setError(msg || t('profile.edit.failedPassword'));
      }
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);

    if (formData.newPassword !== formData.confirmPassword) {
      setError(t('profile.edit.passwordMismatch'));
      return;
    }

    if (!isPasswordValid(formData.newPassword)) {
      setError(t('auth.passwordTooWeak'));
      return;
    }

    mutation.mutate({
      oldPassword: formData.oldPassword,
      newPassword: formData.newPassword,
    });
  };

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    setError(null);
  };

  return (
    <Modal isOpen onClose={onClose}>
      <div className="p-6 max-w-sm mx-auto">
        {success ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 mx-auto rounded-full bg-green-100 flex items-center justify-center mb-4">
              <Check className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold text-dark">{t('profile.edit.passwordSuccess')}</h3>
            <p className="text-muted text-sm mt-1">{t('common.passwordUpdated')}</p>
          </div>
        ) : (
          <>
            <h2 className="font-display text-2xl text-dark mb-6">{t('profile.edit.changePassword')}</h2>
            
            {error && (
              <Alert variant="error" className="mb-4">{error}</Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label={t('profile.edit.currentPassword')}
                type="password"
                placeholder="••••••••"
                value={formData.oldPassword}
                onChange={handleChange('oldPassword')}
                required
              />
              
              <div>
                <Input
                  label={t('profile.edit.newPassword')}
                  type="password"
                  placeholder="••••••••"
                  value={formData.newPassword}
                  onChange={handleChange('newPassword')}
                  required
                />
                <PasswordStrengthChecklist password={formData.newPassword} />
              </div>

              <Input
                label={t('profile.edit.confirmPassword')}
                type="password"
                placeholder="••••••••"
                value={formData.confirmPassword}
                onChange={handleChange('confirmPassword')}
                required
              />

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={onClose}
                  className="flex-1"
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  type="submit"
                  disabled={mutation.isPending}
                  className="flex-1 whitespace-nowrap"
                >
                  {mutation.isPending ? t('profile.edit.updating') : t('profile.edit.updatePassword')}
                </Button>
              </div>
            </form>
          </>
        )}
      </div>
    </Modal>
  );
}

export default EditProfilePage;
