import { lazy, Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './components/Login';
import Register from './components/Register';
import Navbar from './components/Navbar';
import DiscoverStudios from './pages/DiscoverStudios';
import MyStudios from './pages/MyStudios';
import CreateStudioPage from './pages/CreateStudioPage';
import EditStudioPage from './pages/EditStudioPage';
import StudioDetailPage from './pages/StudioDetailPage';
import BookingsBoard from './pages/BookingsBoard';
import BookingDetailPage from './pages/BookingDetailPage';
import ProfilePage from './pages/ProfilePage';
import EditProfilePage from './pages/EditProfilePage';
import HostPayouts from './pages/HostPayouts';
import PayoutSetup from './pages/PayoutSetup';
import MapPage from './pages/MapPage';
import MyListsPage from './pages/MyListsPage';
import ListDetailPage from './pages/ListDetailPage';
import HomePage from './pages/HomePage';
import Logo from './assets/Logo.png';
import { Skeleton } from './components/ui';

const HostAnalytics = lazy(() => import('./pages/HostAnalytics'));

function App() {
  const { user, status, logout } = useAuth();
  const { t } = useTranslation();

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-surface">
        {/* Navbar skeleton */}
        <div className="h-16 border-b border-dark/5 px-6 flex items-center justify-between">
          <Skeleton className="h-8 w-24" />
          <div className="flex gap-6">
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-4 w-14" />
          </div>
          <Skeleton className="h-9 w-9" rounded="rounded-full" />
        </div>
        {/* Content skeleton */}
        <div className="max-w-6xl mx-auto px-6 py-8">
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-72 mb-8" />
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="h-48 w-full rounded-2xl" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Landing page — logged-in users go to dashboard, guests go to discover */}
        <Route
          path="/"
          element={
            user
              ? <Navigate to={user.role === 'host' ? '/my-studios' : '/discover'} replace />
              : <Navigate to="/discover" replace />
          }
        />

        {/* Auth pages (login / register) */}
        <Route
          path="/auth"
          element={
            user ? <Navigate to="/" replace /> : <AuthPages />
          }
        />

        {/* All other routes: authenticated users get AppShell, guests get GuestShell */}
        <Route
          path="*"
          element={
            user ? (
              <AppShell user={user} logout={logout} />
            ) : (
              <GuestShell />
            )
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

function AppShell({ user, logout }) {
  return (
    <div className="min-h-screen bg-pattern px-4 md:px-8 pb-16">
      <div className="max-w-6xl mx-auto">
        <Navbar user={user} onLogout={logout} />
        <main>
          <Routes>
            <Route
              path="/discover"
              element={
                <RequireRole allowed={['artist']}>
                  <DiscoverStudios />
                </RequireRole>
              }
            />
            <Route
              path="/map"
              element={
                <RequireRole allowed={['artist']}>
                  <MapPage />
                </RequireRole>
              }
            />

            <Route path="/studios/:studioId" element={<StudioDetailPage />} />

            <Route
              path="/lists"
              element={
                <RequireRole allowed={['artist']}>
                  <MyListsPage />
                </RequireRole>
              }
            />
            <Route
              path="/lists/:listId"
              element={
                <RequireRole allowed={['artist']}>
                  <ListDetailPage />
                </RequireRole>
              }
            />

            <Route
              path="/studios/:studioId/edit"
              element={
                <RequireRole allowed={['host']}>
                  <EditStudioPage />
                </RequireRole>
              }
            />

            <Route
              path="/my-studios"
              element={
                <RequireRole allowed={['host']}>
                  <MyStudios />
                </RequireRole>
              }
            />

            <Route
              path="/create-studio"
              element={
                <RequireRole allowed={['host']}>
                  <CreateStudioPage />
                </RequireRole>
              }
            />

            <Route
              path="/bookings"
              element={
                <RequireRole allowed={['host', 'artist']}>
                  <BookingsBoard />
                </RequireRole>
              }
            />

            <Route
              path="/bookings/:bookingId"
              element={
                <RequireRole allowed={['host', 'artist']}>
                  <BookingDetailPage />
                </RequireRole>
              }
            />

            <Route
              path="/profile"
              element={
                <RequireRole allowed={['host', 'artist']}>
                  <ProfilePage />
                </RequireRole>
              }
            />

            <Route
              path="/profile/edit"
              element={
                <RequireRole allowed={['host', 'artist']}>
                  <EditProfilePage />
                </RequireRole>
              }
            />

            <Route
              path="/host/payouts"
              element={
                <RequireRole allowed={['host']}>
                  <HostPayouts />
                </RequireRole>
              }
            />
            <Route
              path="/host/payouts/setup"
              element={
                <RequireRole allowed={['host']}>
                  <PayoutSetup />
                </RequireRole>
              }
            />
            <Route
              path="/host/analytics"
              element={
                <RequireRole allowed={['host']}>
                  <Suspense fallback={<div className="py-24 text-center text-muted animate-pulse">Loading...</div>}>
                    <HostAnalytics />
                  </Suspense>
                </RequireRole>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function GuestShell() {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen bg-pattern px-4 md:px-8 pb-16">
      <div className="max-w-6xl mx-auto">
        <Navbar user={null} onLogout={() => {}} />
        <main>
          <Routes>
            <Route path="/discover" element={<DiscoverStudios />} />
            <Route path="/studios/:studioId" element={<StudioDetailPage />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="*" element={<Navigate to="/discover" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function RequireRole({ allowed, children }) {
  const { user } = useAuth();
  if (!user || (allowed && !allowed.includes(user.role))) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function AuthPages() {
  const [view, setView] = useState('login');

  return (
    <>
      {view === 'login' ? (
        <Login onSwitchToRegister={() => setView('register')} />
      ) : (
        <Register
          onSwitchToLogin={() => setView('login')}
          onRegistered={() => setView('login')}
        />
      )}
    </>
  );
}

export default App;
