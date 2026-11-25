import { Suspense } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Car, Fuel, History, QrCode, Receipt, Settings } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const LINKS = [
  { to: '/', label: 'Dashboard', Icon: Car },
  { to: '/pass', label: 'Fuel Pass', Icon: QrCode },
  { to: '/bill', label: 'Add Bill', Icon: Receipt },
  { to: '/history', label: 'History', Icon: History },
  { to: '/settings', label: 'Settings', Icon: Settings }
];

export function Layout() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Failed to log out', error);
    }
  }

  return (
    <div className="main-layout">
      <header className="navbar">
        <div className="brand"><Fuel size={24} /> FuelTrack</div>

        <nav className="nav-links" aria-label="Main">
          {LINKS.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-user">
          <span>{currentUser?.email}</span>
          <button type="button" onClick={handleLogout} className="btn btn-secondary btn-sm">Sign Out</button>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        <Suspense fallback={<div className="container"><p>Loading...</p></div>}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
