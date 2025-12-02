import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { getDateLocale } from '../i18n';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../lib/apiClient';

const fetchStudios = async () => {
  const { data } = await apiClient.get('/studios');
  return data;
};

const fetchBookings = async () => {
  const { data } = await apiClient.get('/bookings');
  return data;
};

function MyStudios() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const [expandedStudio, setExpandedStudio] = useState(null);

  const { data = [], isLoading } = useQuery({
    queryKey: ['studios'],
    queryFn: fetchStudios,
  });

  const { data: bookingsData } = useQuery({
    queryKey: ['bookings'],
    queryFn: fetchBookings,
  });

  const myStudios = data.filter((studio) => studio.hostId === user.id);
  const allBookings = bookingsData?.data ?? [];

  const deleteMutation = useMutation({
    mutationFn: (studioId) => apiClient.delete(`/studios/${studioId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studios'] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ bookingId, status }) =>
      apiClient.patch(`/bookings/${bookingId}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['studios'] });
    },
  });

  // Get pending bookings count for a studio
  const getPendingCount = (studioId) => {
    return allBookings.filter(b => b.studioId === studioId && b.status === 'pending').length;
  };

  // Get bookings for a studio
  const getStudioBookings = (studioId) => {
    return allBookings.filter(b => b.studioId === studioId).sort((a, b) => 
      new Date(b.slotStart) - new Date(a.slotStart)
    );
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4 text-muted">
        <span className="font-display text-2xl text-dark">LYBR</span>
        <span className="text-xs uppercase tracking-widest animate-pulse">
          {t('myStudios.loading')}
        </span>
      </div>
    );
  }

  if (!myStudios.length) {
    return (
      <section className="animate-fade-up text-center py-24 space-y-6">
        <h2 className="font-display text-4xl text-dark">{t('myStudios.noStudios')}</h2>
        <p className="text-muted max-w-md mx-auto">
          {t('myStudios.createFirstDesc')}
        </p>
        <Button variant="accent" onClick={() => navigate('/create-studio')}>
          {t('myStudios.createStudio')}
        </Button>
      </section>
    );
  }

  return (
    <section className="animate-fade-up space-y-10">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-primary">{t('myStudios.hostDashboard')}</p>
          <h1 className="font-display text-4xl text-dark">{t('myStudios.title')}</h1>
        </div>
        <Button variant="accent" onClick={() => navigate('/create-studio')}>
          {t('myStudios.newStudio')}
        </Button>
      </header>

      <div className="space-y-8">
        {myStudios.map((studio, index) => {
          const pendingCount = getPendingCount(studio.id);
          const studioBookings = getStudioBookings(studio.id);
          const isExpanded = expandedStudio === studio.id;

          return (
            <Card
              key={studio.id}
              className={`overflow-hidden animate-fade-up`}
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {/* Studio Header Row */}
              <div className="flex flex-col md:flex-row">
                {/* Image */}
                {studio.images?.length ? (
                  <div className="relative w-full md:w-48 h-40 md:h-auto shrink-0 overflow-hidden">
                    <img
                      src={studio.images[0]}
                      alt={studio.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="w-full md:w-48 h-40 md:h-auto shrink-0 bg-light flex items-center justify-center">
                    <span className="text-5xl">🎙️</span>
                  </div>
                )}

                {/* Studio Info */}
                <div className="flex-1 p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-xl font-semibold text-dark">{studio.name}</h3>
                        <p className="text-sm text-muted line-clamp-2 mt-1">{studio.description}</p>
                      </div>
                      {studio.priceHour && (
                        <span className="text-sm font-bold text-primary whitespace-nowrap">
                          ${studio.priceHour}/hr
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div className="flex flex-wrap items-center gap-3 mt-4">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(`/studios/${studio.id}`)}
                    >
                      {t('myStudios.viewStudio')}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-coral hover:bg-coral/10"
                      onClick={() => deleteMutation.mutate(studio.id)}
                      disabled={deleteMutation.isPending}
                    >
                      {t('myStudios.delete')}
                    </Button>
                    
                    {/* Bookings toggle */}
                    <button
                      onClick={() => setExpandedStudio(isExpanded ? null : studio.id)}
                      className={`ml-auto flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold uppercase tracking-widest transition-colors ${
                        pendingCount > 0 
                          ? 'bg-coral/15 text-coral' 
                          : 'bg-ink/5 text-muted'
                      }`}
                    >
                      {pendingCount > 0 && (
                        <span className="w-5 h-5 rounded-full bg-coral text-white flex items-center justify-center text-[10px]">
                          {pendingCount}
                        </span>
                      )}
                      {studioBookings.length} {t('myStudios.bookings')}
                      <svg 
                        className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} 
                        fill="none" 
                        viewBox="0 0 24 24" 
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>

              {/* Expanded Bookings Section */}
              {isExpanded && (
                <div className="border-t border-ink/5 bg-surface/50">
                  {studioBookings.length > 0 ? (
                    <ul className="divide-y divide-ink/5">
                      {studioBookings.map((booking) => (
                        <li key={booking.id} className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-ink">
                                {booking.artist?.name ?? 'Artist'}
                              </span>
                              <span
                                className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${
                                  booking.status === 'pending'
                                    ? 'bg-warning/15 text-warning'
                                    : booking.status === 'confirmed'
                                    ? 'bg-success/15 text-success'
                                    : 'bg-coral/15 text-coral'
                                }`}
                              >
                                {t(`bookings.${booking.status}`)}
                              </span>
                            </div>
                            <p className="text-sm text-muted">
                              {format(new Date(booking.slotStart), 'EEE, MMM d · h:mm a', { locale: getDateLocale() })} → {format(new Date(booking.slotEnd), 'h:mm a')}
                            </p>
                          </div>

                          {booking.status === 'pending' && (
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="accent"
                                onClick={() => statusMutation.mutate({ bookingId: booking.id, status: 'confirmed' })}
                                disabled={statusMutation.isPending}
                              >
                                {t('bookings.approve')}
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                className="border-coral text-coral hover:bg-coral/10"
                                onClick={() => statusMutation.mutate({ bookingId: booking.id, status: 'cancelled' })}
                                disabled={statusMutation.isPending}
                              >
                                {t('bookings.decline')}
                              </Button>
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="px-5 py-8 text-center text-muted text-sm">
                      {t('myStudios.noBookingsYet')}
                    </p>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </section>
  );
}

export default MyStudios;
