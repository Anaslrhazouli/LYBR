import { useEffect, useState } from 'react';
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
import ProfilePage from './pages/ProfilePage';
import EditProfilePage from './pages/EditProfilePage';
import HostPayouts from './pages/HostPayouts';
import PayoutSetup from './pages/PayoutSetup';
import MapPage from './pages/MapPage';
import Logo from './assets/Logo.png';

function App() {
  const { user, status, logout } = useAuth();

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-surface gap-8">
        <img
          src={Logo}
          alt="LYBR"
          className="h-24 w-auto object-contain animate-pulse"
        />
        <span className="text-xs uppercase tracking-widest text-muted">
          Loading your profile...
        </span>
      </div>
    );
  }

  if (!user) {
    return <AuthPages />;
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-pattern px-4 md:px-8 pb-16">
        <div className="max-w-6xl mx-auto">
          <Navbar user={user} onLogout={logout} />
          <main>
            <Routes>
              <Route
                path="/"
                element={
                  <LandingRedirect
                    fallbackPath={user.role === 'host' ? '/my-studios' : '/discover'}
                  />
                }
              />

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

              {/* Host Payout Routes */}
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

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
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
    <div className="min-h-screen flex items-center justify-center bg-pattern">
      {view === 'login' ? (
        <Login onSwitchToRegister={() => setView('register')} />
      ) : (
        <Register
          onSwitchToLogin={() => setView('login')}
          onRegistered={() => setView('login')}
        />
      )}
    </div>
  );
}

export default App;

function LandingRedirect({ fallbackPath }) {
  const navigate = useNavigate();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const preferred = window.sessionStorage.getItem('postAuthRedirect');
    const target = preferred || fallbackPath;
    if (preferred) {
      window.sessionStorage.removeItem('postAuthRedirect');
    }
    navigate(target, { replace: true });
  }, [fallbackPath, navigate]);

  return null;
}
