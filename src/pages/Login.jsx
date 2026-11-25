import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Fuel, AlertTriangle, ArrowRight, RefreshCw } from 'lucide-react';
import { getRedirectResult } from 'firebase/auth';
import { auth, browserPopupRedirectResolver } from '../firebase';

export default function Login() {
  const { signInWithGoogle, signInWithGoogleRedirect, currentUser } = useAuth();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (currentUser) {
      navigate('/', { replace: true });
    }
  }, [currentUser, navigate]);

  // Handle return from redirect sign-in if used
  useEffect(() => {
    let isMounted = true;
    getRedirectResult(auth, browserPopupRedirectResolver)
      .then((result) => {
        if (result?.user && isMounted) {
          navigate('/', { replace: true });
        }
      })
      .catch((err) => {
        if (isMounted) {
          console.error("Redirect sign-in check:", err);
          // Only show user-facing error if it's not a benign/uninitiated redirect error
          // or a transient database closure when no redirect was actually pending
          const msg = err?.message || '';
          if (
            msg.includes('Database is closing') || 
            msg.includes('closing/hidden') || 
            err?.code === 'auth/null-user' ||
            err?.code === 'auth/argument-error'
          ) {
            // Silently ignore benign mount-time storage quirks when not returning from redirect
            return;
          }
          setError(getAuthErrorMessage(err));
        }
      });
    return () => { isMounted = false; };
  }, [navigate]);

  function getAuthErrorMessage(err) {
    if (!err) return 'Failed to sign in. Please try again.';
    const code = err.code || '';
    const message = err.message || '';

    if (message.includes('Database is closing') || message.includes('closing/hidden')) {
      return 'Browser storage was briefly suspended when switching windows. Please try signing in again, or use the redirect link below.';
    }

    switch (code) {
      case 'auth/popup-blocked':
        return 'The sign-in pop-up was blocked by your browser. Please allow popups for this site, or use the "Sign In with Redirect" option below.';
      case 'auth/popup-closed-by-user':
        return 'Sign-in cancelled: The pop-up window was closed before completing. Please click the button and complete the sign-in prompt.';
      case 'auth/unauthorized-domain':
        return `Domain not authorized (${window.location.hostname}). Please add "${window.location.hostname}" to Authorized Domains in Firebase Console > Authentication > Settings.`;
      case 'auth/operation-not-allowed':
        return 'Google Sign-In is not enabled in this Firebase project. Please enable Google in Firebase Console > Authentication > Sign-in method.';
      case 'auth/network-request-failed':
        return 'Network connection failed. Please check your internet connection and try again.';
      case 'auth/cancelled-popup-request':
        return 'Previous sign-in request was replaced. Please try again.';
      default:
        return message ? `${message} (${code || 'error'})` : 'Failed to sign in. Please check your connection and try again.';
    }
  }

  async function handleGoogleSignIn() {
    try {
      setError('');
      setLoading(true);
      await signInWithGoogle();
      navigate('/', { replace: true });
    } catch (err) {
      console.error("Sign-in error details:", err);
      // If popup was blocked, automatically try redirect fallback
      if (err.code === 'auth/popup-blocked') {
        setError('Pop-up was blocked. Attempting full-page redirect sign-in...');
        handleGoogleRedirectSignIn();
      } else {
        setError(getAuthErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleRedirectSignIn() {
    try {
      setError('');
      setRedirecting(true);
      await signInWithGoogleRedirect();
    } catch (err) {
      console.error("Redirect trigger error:", err);
      setError(getAuthErrorMessage(err));
      setRedirecting(false);
    }
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '1rem' }}>
      <div className="glass-panel animate-fade-in" style={{ maxWidth: '420px', width: '100%', textAlign: 'center', padding: '3rem 2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem', color: 'var(--primary)' }}>
          <Fuel size={48} />
        </div>
        <h2 style={{ marginBottom: '0.5rem' }}>FuelTrack</h2>
        <p style={{ marginBottom: '2rem', color: 'var(--text-secondary)' }}>
          Sign in to manage your vehicles, fuel bills, and reminders
        </p>
        
        {error && (
          <div style={{ 
            color: 'white', 
            background: 'var(--danger, #ef4444)', 
            padding: '1rem', 
            borderRadius: '10px', 
            marginBottom: '1.5rem', 
            fontSize: '0.875rem',
            textAlign: 'left',
            lineHeight: 1.5,
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.5rem'
          }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>{error}</div>
          </div>
        )}
        
        <button 
          className="btn btn-primary" 
          onClick={handleGoogleSignIn}
          disabled={loading || redirecting}
          style={{ width: '100%', marginBottom: '1rem', padding: '0.85rem 1rem', fontSize: '1rem' }}
        >
          {loading ? (
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}>
              <RefreshCw size={18} className="spin" /> Signing In...
            </span>
          ) : (
            'Sign In with Google'
          )}
        </button>

        <div style={{ marginTop: '0.5rem' }}>
          <button
            type="button"
            onClick={handleGoogleRedirectSignIn}
            disabled={loading || redirecting}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              fontSize: '0.825rem',
              textDecoration: 'underline',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem'
            }}
          >
            <span>{redirecting ? 'Redirecting to Google...' : 'Having trouble with pop-ups? Sign in with full-page redirect'}</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
