import { useState, useEffect } from 'react';
import Layout from './components/layout/Layout.jsx';
import BookingPage from './pages/BookingPage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ServiceDetailsPage from './pages/ServiceDetailsPage.jsx';
import ServicesPage from './pages/ServicesPage.jsx';
import { clearSession, getSession } from './services/api.js';
import { subscribeToSessionExpiration } from './services/session.js';
import './styles/App.css';

function App() {
  const [route, setRoute] = useState(() => window.location.hash || '#top');
  const [session, setSession] = useState(() => getSession());

  useEffect(() => {
    const handleHashChange = () => setRoute(window.location.hash || '#top');
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => subscribeToSessionExpiration(() => {
    setSession(null);
    setRoute('#login');
    if (window.location.hash !== '#login') window.location.hash = '#login';
  }), []);

  const handleAuthenticated = (nextSession) => setSession(nextSession);
  const handleLogout = () => {
    clearSession();
    setSession(null);
    window.location.hash = '#login';
  };

  const renderPage = () => {
    if (route === '#register') return <RegisterPage onAuthenticated={handleAuthenticated} />;
    if (route === '#login') return <LoginPage onAuthenticated={handleAuthenticated} />;
    if (route === '#admin') {
      if (!session) return <LoginPage onAuthenticated={handleAuthenticated} />;
      if (session.user?.role !== 'admin') return <DashboardPage onLogout={handleLogout} />;
      return <AdminDashboardPage onLogout={handleLogout} />;
    }
    if (route === '#dashboard') {
      return session ? <DashboardPage onLogout={handleLogout} /> : <LoginPage onAuthenticated={handleAuthenticated} />;
    }
    if (route === '#services') return <ServicesPage />;
    if (route.startsWith('#service/')) {
      const serviceId = route.replace('#service/', '');
      return <ServiceDetailsPage serviceId={serviceId} />;
    }
    if (route === '#book' || route.startsWith('#book/')) {
      if (!session) return <LoginPage onAuthenticated={handleAuthenticated} />;
      const serviceId = route.startsWith('#book/') ? route.replace('#book/', '') : '';
      return <BookingPage initialServiceId={serviceId} user={session.user} />;
    }
    return <HomePage />;
  };

  return <Layout>{renderPage()}</Layout>;
}

export default App;
