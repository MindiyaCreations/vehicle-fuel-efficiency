import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Fuel } from 'lucide-react';

export default function Login() {
  const { signInWithGoogle, currentUser } = useAuth();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (currentUser) {
      navigate('/');
    }
  }, [currentUser, navigate]);

  async function handleGoogleSignIn() {
    try {
      setError('');
      setLoading(true);
      await signInWithGoogle();
      navigate('/');
    } catch (err) {
      setError('Failed to sign in. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '1rem' }}>
      <div className="glass-panel animate-fade-in" style={{ maxWidth: '400px', width: '100%', textAlign: 'center', padding: '3rem 2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem', color: 'var(--primary)' }}>
          <Fuel size={48} />
        </div>
        <h2 style={{ marginBottom: '0.5rem' }}>FuelTrack</h2>
        <p style={{ marginBottom: '2rem' }}>Sign in to manage your vehicle efficiency</p>
        
        {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}
        
        <button 
          className="btn btn-primary" 
          onClick={handleGoogleSignIn}
          disabled={loading}
          style={{ width: '100%' }}
        >
          {loading ? 'Signing In...' : 'Sign In with Google'}
        </button>
      </div>
    </div>
  );
}
