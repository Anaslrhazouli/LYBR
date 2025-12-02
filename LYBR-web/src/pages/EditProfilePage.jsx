import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Card, Button, Input, Textarea, Alert } from '../components/ui';
import Modal from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../lib/apiClient';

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

  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: fetchProfile,
  });

  const [formData, setFormData] = useState(null);

  // Initialize form when profile loads
  if (profile && !formData) {
    const location = profile.location;
    setFormData({
      name: profile.name || '',
      email: profile.email || '',
      bio: profile.bio || '',
      avatarUrl: profile.avatarUrl || '',
      city: location?.city || '',
      country: location?.country || '',
    });
  }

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
        message: error.response?.data?.message || 'Failed to update profile',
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

  if (isLoading || !formData) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4 text-muted">
        <span className="font-display text-2xl text-dark">LYBR</span>
        <span className="text-xs uppercase tracking-widest animate-pulse">{t('common.loading')}</span>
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
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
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
        <div className="flex items-center gap-5">
          <div className="relative shrink-0">
            {formData.avatarUrl ? (
              <img
                src={formData.avatarUrl}
                alt="Preview"
                className="w-20 h-20 rounded-full object-cover ring-2 ring-primary/20"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'flex';
                }}
              />
            ) : null}
            <div 
              className={`w-20 h-20 rounded-full bg-linear-to-br from-primary to-dark flex items-center justify-center ring-2 ring-primary/20 ${formData.avatarUrl ? 'hidden' : ''}`}
            >
              <span className="text-2xl font-bold text-white uppercase">
                {formData.name?.charAt(0) || '?'}
              </span>
            </div>
          </div>
          
          <div className="flex-1">
            <Input
              label={t('profile.edit.avatarUrl')}
              placeholder={t('profile.edit.avatarPlaceholder')}
              value={formData.avatarUrl}
              onChange={handleChange('avatarUrl')}
            />
            <p className="text-xs text-muted mt-1">
              Image upload coming soon!
            </p>
          </div>
        </div>

        {/* Name & Email */}
        <div className="space-y-4">
          <Input
            label={t('profile.edit.name')}
            placeholder="Your name"
            value={formData.name}
            onChange={handleChange('name')}
            required
          />
          
          <Input
            label={t('profile.edit.email')}
            type="email"
            placeholder="your@email.com"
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
            placeholder="New York"
            value={formData.city}
            onChange={handleChange('city')}
          />
          <Input
            label={t('profile.edit.country')}
            placeholder="USA"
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
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
            </svg>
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
                <svg className="animate-spin w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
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
      setError(error.response?.data?.message || 'Failed to change password');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);

    if (formData.newPassword !== formData.confirmPassword) {
      setError(t('profile.edit.passwordMismatch'));
      return;
    }

    if (formData.newPassword.length < 6) {
      setError('Password must be at least 6 characters');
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
              <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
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
              
              <Input
                label={t('profile.edit.newPassword')}
                type="password"
                placeholder="••••••••"
                value={formData.newPassword}
                onChange={handleChange('newPassword')}
                required
              />
              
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
