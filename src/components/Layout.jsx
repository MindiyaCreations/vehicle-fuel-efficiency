import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Car, Fuel, Receipt, History, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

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
      <nav className="navbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 'bold', fontSize: '1.25rem', color: 'var(--primary)' }}>
          <Fuel size={24} />
          <span>FuelTrack</span>
        </div>
        
        <div className="nav-links">
          <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Car size={18} /> Dashboard</span>
          </NavLink>
          <NavLink to="/pass" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Fuel size={18} /> Fuel Pass</span>
          </NavLink>
          <NavLink to="/bill" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Receipt size={18} /> Add Bill</span>
          </NavLink>
          <NavLink to="/history" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><History size={18} /> History</span>
          </NavLink>
          <NavLink to="/family" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Users size={18} /> Family</span>
          </NavLink>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            {currentUser?.email}
          </span>
          <button onClick={handleLogout} className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}>Sign Out</button>
        </div>
      </nav>
      
      <main style={{ flex: 1 }}>
        <Outlet />
      </main>
    </div>
  );
}
