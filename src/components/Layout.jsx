import { Suspense } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Car, CirclePlus, Files, House, Settings } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const LINKS = [
  { to: '/', label: 'Home', Icon: House },
  { to: '/vehicles', label: 'Vehicles', Icon: Car },
  { to: '/bill', label: 'Add Bill', Icon: CirclePlus },
  { to: '/documents', label: 'Documents', Icon: Files },
  { to: '/settings', label: 'Settings', Icon: Settings }
];

export function Layout() {
  const { currentUser } = useAuth();
  const initial = (currentUser?.displayName || currentUser?.email || '?').charAt(0).toUpperCase();

  return (
    <div className="main-layout">
      <header className="navbar">
        <Link to="/" className="brand">FuelTrack</Link>

        <nav className="nav-links" aria-label="Main">
          {LINKS.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={22} strokeWidth={1.8} /> {label}
            </NavLink>
          ))}
        </nav>

        <Link to="/settings/general" className="avatar" aria-label="Account settings">
          {currentUser?.photoURL ? <img src={currentUser.photoURL} alt="" referrerPolicy="no-referrer" /> : initial}
        </Link>
      </header>

      <main style={{ flex: 1 }}>
        <Suspense fallback={<div className="container"><p>Loading...</p></div>}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
