import { useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { getDateLocale } from '../i18n';
import { Button } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../lib/apiClient';
import { Star, LocationDot, CalendarDays, Pen, MusicNote, Heart, ArrowRight } from '../components/icons';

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
            <div className="w-28 h-28 rounded-full bg-linear-to-br from-accent to-primary flex items-center justify-center ring-4 ring-primary/20">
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
              <LocationDot className="w-4 h-4 text-primary" />
              {locationString}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-dark/5 text-sm text-muted">
            <CalendarDays className="w-4 h-4" />
            {t('profile.joined')} {format(new Date(profile.createdAt), 'MMM yyyy', { locale: getDateLocale() })}
          </span>
        </div>

        {/* Bio */}
        {profile.bio && (
          <p className="text-muted leading-relaxed max-w-md pt-2">{profile.bio}</p>
        )}

        {/* Edit Button */}
        <Button onClick={() => navigate('/profile/edit')} className="mt-4">
          <Pen className="w-4 h-4 mr-2" />
          {t('profile.editProfile')}
        </Button>
      </div>

      {/* Stats Grid */}
      <div className={`grid gap-4 pt-4 ${profile.role === 'host' ? 'grid-cols-2' : 'grid-cols-2'}`}>
        <StatCard
          icon={<CalendarDays className="w-5 h-5" />}
          value={profile.stats?.bookingsCount ?? 0}
          label={profile.role === 'host' ? t('profile.sessionsReceived') : t('profile.sessionsBooked')}
        />
        {profile.role === 'host' ? (
          <StatCard
            icon={<MusicNote className="w-5 h-5" />}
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

      {/* My Lists quick link (artists only) */}
      {profile.role === 'artist' && (
        <Link
          to="/lists"
          className="group flex items-center justify-between p-4 rounded-2xl bg-light border border-dark/5 hover:border-primary/20 hover:shadow-sm transition-all"
        >
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-accent/10 text-accent">
              <Heart className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-dark">{t('lists.title')}</div>
              <div className="text-xs text-muted">{t('lists.viewAll')}</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-muted group-hover:text-primary transition-colors" />
        </Link>
      )}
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
