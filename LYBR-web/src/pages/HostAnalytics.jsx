import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { format, parseISO } from 'date-fns';
import { getDateLocale } from '../i18n';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts';
import { apiClient } from '../lib/apiClient';
import { Card, Skeleton } from '../components/ui';
import { TrendUp, CalendarDays, Euro, Search } from '../components/icons';

const COLORS = {
  primary: '#FB350E',
  dark: '#29235C',
  success: '#22c55e',
  blue: '#3b82f6',
};

const PIE_COLORS = [COLORS.success, COLORS.primary, COLORS.blue];

function HostAnalytics() {
  const { t } = useTranslation();

  const { data, isLoading } = useQuery({
    queryKey: ['host-analytics'],
    queryFn: async () => {
      const res = await apiClient.get('/analytics/host');
      return res.data;
    },
  });

  const summary = useMemo(() => {
    if (!data) return null;
    const totalRevenue = data.monthlyRevenue.reduce((sum, m) => sum + m.revenue, 0);
    const { total, cancelled } = data.bookingStats;
    const cancellationRate = total > 0 ? ((cancelled / total) * 100).toFixed(1) : 0;
    const avgValue = total > 0 ? (totalRevenue / (total - cancelled)).toFixed(0) : 0;
    return { totalRevenue, total, cancellationRate, avgValue };
  }, [data]);

  const pieData = useMemo(() => {
    if (!data) return [];
    const { confirmed, cancelled, refunded } = data.bookingStats;
    return [
      { name: t('analytics.confirmed'), value: confirmed },
      { name: t('analytics.cancelled'), value: cancelled },
      { name: t('analytics.refunded'), value: refunded },
    ].filter((d) => d.value > 0);
  }, [data, t]);

  const revenueData = useMemo(() => {
    if (!data?.monthlyRevenue) return [];
    return data.monthlyRevenue.map((m) => ({
      ...m,
      label: format(parseISO(m.month), 'MMM yy', { locale: getDateLocale() }),
    }));
  }, [data]);

  const peakHoursData = useMemo(() => {
    if (!data?.peakHours) return [];
    return data.peakHours.map((h) => ({
      ...h,
      label: `${h.hour}h`,
    }));
  }, [data]);

  const peakDaysData = useMemo(() => {
    if (!data?.peakDays) return [];
    return data.peakDays.map((d) => ({
      ...d,
      label: t(`analytics.days.${d.day}`),
    }));
  }, [data, t]);

  if (isLoading) {
    return (
      <section className="animate-fade-up space-y-6 py-4">
        <Skeleton className="h-7 w-40" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-52 rounded-xl" />
      </section>
    );
  }

  if (!data || data.bookingStats.total === 0) {
    return (
      <section className="animate-fade-up text-center py-24 space-y-4">
        <div className="w-14 h-14 mx-auto rounded-full bg-dark/5 flex items-center justify-center">
          <Search className="w-7 h-7 text-muted" />
        </div>
        <h2 className="font-display text-xl text-dark">{t('analytics.noData')}</h2>
        <p className="text-sm text-muted max-w-md mx-auto">{t('analytics.noDataHint')}</p>
      </section>
    );
  }

  const maxRevenue = data.topStudios.length > 0
    ? Math.max(...data.topStudios.map((s) => s.revenue))
    : 1;

  return (
    <section className="animate-fade-up space-y-6">
      <h1 className="font-display text-2xl text-dark">{t('analytics.title')}</h1>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label={t('analytics.totalRevenue')}
          value={`${summary.totalRevenue.toFixed(0)}€`}
          icon={<Euro className="w-4 h-4" />}
          iconBg="bg-success/10 text-success"
        />
        <StatCard
          label={t('analytics.totalBookings')}
          value={summary.total}
          icon={<CalendarDays className="w-4 h-4" />}
          iconBg="bg-primary/10 text-primary"
        />
        <StatCard
          label={t('analytics.cancellationRate')}
          value={`${summary.cancellationRate}%`}
          icon={<TrendUp className="w-4 h-4" />}
          iconBg="bg-primary/10 text-primary"
        />
        <StatCard
          label={t('analytics.avgBookingValue')}
          value={`${summary.avgValue}€`}
          icon={<Euro className="w-4 h-4" />}
          iconBg="bg-dark/8 text-dark"
        />
      </div>

      {/* Monthly Revenue Chart */}
      {revenueData.length > 0 && (
        <Card>
          <Card.Body className="p-5">
            <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-3">{t('analytics.monthlyRevenue')}</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={revenueData}>
                <XAxis dataKey="label" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}€`} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value) => [`${Number(value).toFixed(0)}€`, t('analytics.revenue')]}
                  labelStyle={{ fontWeight: 600 }}
                  contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="revenue" fill={COLORS.dark} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card.Body>
        </Card>
      )}

      {/* Booking Stats + Top Studios */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {pieData.length > 0 && (
          <Card>
            <Card.Body className="p-5">
              <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-3">{t('analytics.bookingStats')}</p>
              <div className="flex flex-col items-center">
                <ResponsiveContainer width={160} height={160}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={70}
                      dataKey="value"
                      strokeWidth={2}
                    >
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value, name) => [value, name]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex items-center gap-4 mt-2">
                  {pieData.map((entry, i) => (
                    <div key={entry.name} className="flex items-center gap-1.5">
                      <div
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                      />
                      <span className="text-[11px] text-muted">{entry.name}</span>
                      <span className="text-[11px] font-semibold text-dark">{entry.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card.Body>
          </Card>
        )}

        {data.topStudios.length > 0 && (
          <Card>
            <Card.Body className="p-5">
              <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-3">{t('analytics.topStudios')}</p>
              <div className="space-y-2.5">
                {data.topStudios.map((studio, i) => (
                  <div key={studio.studioId} className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-dark/8 flex items-center justify-center text-[10px] font-bold text-dark shrink-0">
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs font-medium text-dark truncate">{studio.studioName}</p>
                        <span className="text-xs font-semibold text-success shrink-0 ml-2">{studio.revenue.toFixed(0)}€</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-dark/5 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-success/60 transition-all"
                          style={{ width: `${(studio.revenue / maxRevenue) * 100}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-muted mt-0.5">
                        {studio.bookingCount} {t('analytics.bookings').toLowerCase()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </Card.Body>
          </Card>
        )}
      </div>

      {/* Peak Hours + Peak Days */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {peakHoursData.length > 0 && (
          <Card>
            <Card.Body className="p-5">
              <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-3">{t('analytics.peakHours')}</p>
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={peakHoursData}>
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10 }} allowDecimals={false} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value) => [value, t('analytics.bookings')]} contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                  <Bar dataKey="count" fill={COLORS.primary} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card.Body>
          </Card>
        )}

        {peakDaysData.length > 0 && (
          <Card>
            <Card.Body className="p-5">
              <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-3">{t('analytics.peakDays')}</p>
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={peakDaysData}>
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10 }} allowDecimals={false} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value) => [value, t('analytics.bookings')]} contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                  <Bar dataKey="count" fill={COLORS.dark} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card.Body>
          </Card>
        )}
      </div>
    </section>
  );
}

function StatCard({ label, value, icon, iconBg }) {
  return (
    <Card>
      <Card.Body className="p-3">
        <div className="flex items-center gap-2 mb-2">
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${iconBg}`}>
            {icon}
          </div>
        </div>
        <p className="text-xl font-bold text-dark">{value}</p>
        <p className="text-[10px] text-muted font-medium uppercase tracking-wide mt-0.5">{label}</p>
      </Card.Body>
    </Card>
  );
}

export default HostAnalytics;
