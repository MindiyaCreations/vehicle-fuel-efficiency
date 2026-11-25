import { Suspense } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { CalendarDays, Car, Settings as SettingsIcon, SlidersHorizontal, Users } from 'lucide-react';

const tabClass = ({ isActive }) => `tab ${isActive ? 'active' : ''}`;

export default function Settings() {
  return (
    <div className="container animate-fade-in">
      <div className="page-head">
        <h2><SettingsIcon size={28} color="var(--primary)" /> Settings</h2>
      </div>

      <nav className="tabs" aria-label="Settings sections">
        <NavLink to="/settings/vehicles" className={tabClass}><Car size={17} /> Vehicles</NavLink>
        <NavLink to="/settings/family" className={tabClass}><Users size={17} /> Family</NavLink>
        <NavLink to="/settings/calendar" className={tabClass}><CalendarDays size={17} /> Calendar</NavLink>
        <NavLink to="/settings/general" className={tabClass}><SlidersHorizontal size={17} /> General</NavLink>
      </nav>

      <Suspense fallback={<p>Loading...</p>}>
        <Outlet />
      </Suspense>
    </div>
  );
}
