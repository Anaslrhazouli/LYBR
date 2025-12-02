import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { Button } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../lib/apiClient';
import { Star } from '../components/icons';

const fetchProfile = async () => {
  const { data } = await apiClient.get('/users/profile');
  return data;
};

function ProfilePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const { data: profile, isLoading, isError } = useQuery({
    queryKey: ['profile'],
    queryFn: fetchProfile,
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4 text-muted">
        <span className="font-display text-2xl text-dark">LYBR</span>
        <span className="text-xs uppercase tracking-widest animate-pulse">{t('profile.loadingProfile')}</span>
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <section className="animate-fade-up py-24 text-center space-y-4">
        <h2 className="font-display text-3xl text-dark">{t('profile.notFound')}</h2>
        <p className="text-muted">{t('profile.errorLoading')}</p>
      </section>
    );
  }

  const location = profile.location;
  const locationString = location 
    ? [location.city, location.country].filter(Boolean).join(', ')
    : null;

  return (
    <section className="animate-fade-up space-y-8 max-w-2xl mx-auto">
      {/* Header */}
      <div className="text-center">
        <p className="text-xs uppercase tracking-widest text-primary mb-2">{t('profile.myAccount')}</p>
        <h1 className="font-display text-4xl text-dark">{t('profile.title')}</h1>
      </div>

      {/* Profile Card - Minimalist */}
      <div className="flex flex-col items-center text-center space-y-4">
        {/* Avatar */}
        <div className="relative">
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={profile.name}
              className="w-28 h-28 rounded-full object-cover ring-4 ring-primary/20"
            />
          ) : (
            <div className="w-28 h-28 rounded-full bg-linear-to-br from-primary to-dark flex items-center justify-center ring-4 ring-primary/20">
              <span className="text-4xl font-bold text-white uppercase">
                {profile.name?.charAt(0) || '?'}
              </span>
            </div>
          )}
          {/* Role badge */}
          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 text-xs font-semibold uppercase tracking-wider bg-dark text-white rounded-full shadow-lg">
            {profile.role}
          </span>
        </div>

        {/* Name */}
        <div className="pt-4">
          <h2 className="text-2xl font-bold text-dark">{profile.name}</h2>
          <p className="text-muted text-sm mt-1">{profile.email}</p>
        </div>

        {/* Quick Info Chips */}
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          {locationString && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 text-sm text-dark">
              <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              {locationString}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-dark/5 text-sm text-muted">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            {t('profile.joined')} {format(new Date(profile.createdAt), 'MMM yyyy')}
          </span>
        </div>

        {/* Bio */}
        {profile.bio && (
          <p className="text-muted leading-relaxed max-w-md pt-2">{profile.bio}</p>
        )}

        {/* Edit Button */}
        <Button onClick={() => navigate('/profile/edit')} className="mt-4">
          <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" />
          </svg>
          {t('profile.editProfile')}
        </Button>
      </div>

      {/* Stats Grid */}
      <div className={`grid gap-4 pt-4 ${profile.role === 'host' ? 'grid-cols-2' : 'grid-cols-2'}`}>
        <StatCard
          icon={
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          }
          value={profile.stats?.bookingsCount ?? 0}
          label={profile.role === 'host' ? t('profile.sessionsReceived') : t('profile.sessionsBooked')}
        />
        {profile.role === 'host' ? (
          <StatCard
            icon={
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            }
            value={profile.stats?.studiosCount ?? 0}
            label={t('profile.studiosListed')}
          />
        ) : (
          <StatCard
            icon={<Star className="w-5 h-5" />}
            value={profile.stats?.reviewsCount ?? 0}
            label={t('profile.reviewsWritten')}
          />
        )}
      </div>
    </section>
  );
}

function StatCard({ icon, value, label, fullWidth }) {
  return (
    <div className={`flex items-center gap-4 p-4 rounded-2xl bg-light border border-dark/5 ${fullWidth ? 'col-span-2' : ''}`}>
      <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-primary/10 text-primary">
        {icon}
      </div>
      <div>
        <div className="text-2xl font-bold text-dark">{value}</div>
        <div className="text-xs text-muted">{label}</div>
      </div>
    </div>
  );
}

export default ProfilePage;
