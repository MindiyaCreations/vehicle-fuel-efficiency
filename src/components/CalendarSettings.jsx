import { useState, useEffect } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { CalendarCheck, Download, RefreshCw } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { downloadIcs, generateIcsForEvents, getAllReminderEvents } from '../utils/calendarUtils';
import { requestCalendarAccess, syncGoogleCalendar } from '../utils/googleCalendar';

function getErrorMessage(err) {
  switch (err.code) {
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google pop-up. Allow pop-ups for this site and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'The Google window was closed before access was granted.';
    case 'auth/user-mismatch':
      return 'Choose the same Google account you use for FuelTrack.';
    default:
  }
  if (err.status === 401) return 'Calendar access has expired. Connect again.';
  if (err.status === 403) return `Google Calendar refused access: ${err.message}`;
  return err.message || 'The calendar could not be updated. Please try again.';
}

export function CalendarSettings() {
  const { currentUser, familyMembers, currency } = useAuth();
  const [events, setEvents] = useState(null);
  const [token, setToken] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function fetchEvents() {
      if (!currentUser || familyMembers.length === 0) return;
      try {
        const [vehicles, repairs] = await Promise.all(['vehicles', 'repairs'].map(async (name) => {
          const snapshot = await getDocs(query(collection(db, name), where('userId', 'in', familyMembers)));
          // An offline cache may be incomplete, and syncing from it would remove real reminders
          if (snapshot.metadata.fromCache) throw new Error('You appear to be offline.');
          return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        }));
        if (!cancelled) {
          setEvents(getAllReminderEvents(vehicles, repairs, currency));
          setError('');
        }
      } catch (err) {
        console.error('Error loading reminders:', err);
        if (!cancelled) setError('Your reminders could not be loaded. Check your connection and reload the page.');
      }
    }
    fetchEvents();
    return () => { cancelled = true; };
  }, [currentUser, familyMembers, currency]);

  const handleSync = async () => {
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const accessToken = token || await requestCalendarAccess(currentUser);
      setToken(accessToken);
      const { synced, removed } = await syncGoogleCalendar(accessToken, events);
      setStatus(`${synced} reminder${synced === 1 ? '' : 's'} synced${removed ? `, ${removed} outdated removed` : ''}.`);
    } catch (err) {
      console.error('Calendar sync failed:', err);
      if (err.status === 401 || err.status === 403) setToken(null);
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const count = events?.length ?? 0;

  return (
    <section>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {status && <div className="alert alert-success" role="status">{status}</div>}

      <p className="muted-sm panel-gap">
        {events === null
          ? (error ? '' : 'Loading reminders...')
          : count === 0
            ? 'No reminders yet. Set an expiry date on a vehicle, or a due date on a repair, to have something to sync.'
            : `${count} reminder${count === 1 ? '' : 's'} ready: vehicle deadlines and pending repairs with a due date.`}
      </p>

      <div className="glass-panel panel-gap">
        <div className="row-between">
          <div className="setting-text">
            <h3>Google Calendar</h3>
            <p className="muted-sm">
              Adds each reminder to your main calendar with alerts 14, 7 and 3 days before. Syncing again updates them and removes FuelTrack reminders that no longer apply.
              {token ? ' Connected until you leave this page.' : ''}
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={handleSync} disabled={busy || events === null || (count === 0 && !token)}>
            {token ? <RefreshCw size={16} className={busy ? 'spin' : ''} /> : <CalendarCheck size={16} />}
            {busy ? 'Syncing...' : token ? 'Sync again' : 'Connect and sync'}
          </button>
        </div>
      </div>

      <div className="glass-panel">
        <div className="row-between">
          <div className="setting-text">
            <h3>Apple, Outlook and others</h3>
            <p className="muted-sm">Download a calendar file and open it in your calendar app. Download it again after dates change.</p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => downloadIcs(generateIcsForEvents(events))} disabled={count === 0}>
            <Download size={16} /> Download .ics
          </button>
        </div>
      </div>
    </section>
  );
}
