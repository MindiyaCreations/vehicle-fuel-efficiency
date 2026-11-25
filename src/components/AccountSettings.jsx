import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function AccountSettings() {
  const { currentUser, logout } = useAuth();
  const [error, setError] = useState('');

  const handleLogout = async () => {
    try {
      setError('');
      await logout();
    } catch (err) {
      console.error('Failed to log out', err);
      setError('Could not sign out. Please try again.');
    }
  };

  return (
    <div className="glass-panel">
      <h3>Account</h3>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <div className="row-between">
        <div>
          <strong>{currentUser?.displayName || 'Signed in'}</strong>
          <div className="muted-sm">{currentUser?.email}</div>
        </div>
        <button type="button" className="btn btn-secondary" onClick={handleLogout}>
          <LogOut size={16} /> Sign out
        </button>
      </div>
    </div>
  );
}
