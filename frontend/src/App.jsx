import { useState, useEffect } from 'react';
import Layout from './components/layout/Layout.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ServicesPage from './pages/ServicesPage.jsx';
import './styles/App.css';

function App() {
  const [route, setRoute] = useState(() => window.location.hash || '#top');

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(window.location.hash || '#top');
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const renderPage = () => {
    if (route === '#register') {
      return <RegisterPage />;
    }
    if (route === '#login') {
      return <LoginPage />;
    }
    if (route === '#dashboard') {
      return <DashboardPage />;
    }
    if (route === '#services') {
      return <ServicesPage />;
    }
    return <HomePage />;
  };

  return <Layout>{renderPage()}</Layout>;
}

export default App;
