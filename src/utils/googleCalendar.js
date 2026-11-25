import { GoogleAuthProvider, reauthenticateWithPopup } from 'firebase/auth';
import { browserPopupRedirectResolver } from '../firebase';

const EVENTS_URL = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
const SCOPE = 'https://www.googleapis.com/auth/calendar.events';
const TAG = 'fueltrack=1';

/** Ask Google for calendar access. The token lasts about an hour and is never stored. */
export async function requestCalendarAccess(user) {
  const provider = new GoogleAuthProvider();
  provider.addScope(SCOPE);
  if (user.email) provider.setCustomParameters({ login_hint: user.email });
  // Reauthenticating (not signing in) means picking another account fails instead of switching user
  const result = await reauthenticateWithPopup(user, provider, browserPopupRedirectResolver);
  const token = GoogleAuthProvider.credentialFromResult(result)?.accessToken;
  if (!token) throw new Error('Google did not grant calendar access.');
  return token;
}

async function request(token, url, method = 'GET', body) {
  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body)
  });
  if (res.ok) return res.status === 204 ? null : res.json();
  const detail = await res.json().catch(() => null);
  const err = new Error(detail?.error?.message || `Google Calendar returned ${res.status}.`);
  err.status = res.status;
  throw err;
}

// Calendar event ids allow only 0-9 and a-v; hex of our own id is stable, so syncing again updates in place
const toEventId = (id) =>
  `ft${[...new TextEncoder().encode(id)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;

function nextDay(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

function toGoogleEvent(event) {
  return {
    id: toEventId(event.id),
    status: 'confirmed',
    summary: event.title,
    description: `${event.notes || ''}\n\nAdded by FuelTrack`.trim(),
    start: { date: event.date },
    end: { date: nextDay(event.date) },
    transparency: 'transparent',
    reminders: {
      useDefault: false,
      overrides: [14, 7, 3].map((days) => ({ method: 'popup', minutes: days * 24 * 60 }))
    },
    extendedProperties: { private: { fueltrack: '1' } }
  };
}

/** Make the primary calendar's FuelTrack events match `events`. Other events are never touched. */
export async function syncGoogleCalendar(token, events) {
  const wanted = events.map(toGoogleEvent);

  for (const event of wanted) {
    try {
      await request(token, `${EVENTS_URL}/${event.id}`, 'PUT', event);
    } catch (err) {
      if (err.status !== 404) throw err;
      await request(token, EVENTS_URL, 'POST', event);
    }
  }

  const wantedIds = new Set(wanted.map((e) => e.id));
  const stale = [];
  let pageToken = '';
  do {
    const params = new URLSearchParams({ privateExtendedProperty: TAG, maxResults: '250' });
    if (pageToken) params.set('pageToken', pageToken);
    const page = await request(token, `${EVENTS_URL}?${params}`);
    stale.push(...(page.items || []).filter((e) => !wantedIds.has(e.id)));
    pageToken = page.nextPageToken || '';
  } while (pageToken);

  for (const event of stale) {
    await request(token, `${EVENTS_URL}/${event.id}`, 'DELETE');
  }

  return { synced: wanted.length, removed: stale.length };
}
