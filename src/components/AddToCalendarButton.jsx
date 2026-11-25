import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CalendarPlus, ChevronDown, ExternalLink, Download } from 'lucide-react';
import { 
  getGoogleCalendarUrl, 
  generateIcsForEvents, 
  createEventFromDeadline, 
  createEventFromRepair, 
  getAllEventsForVehicles,
  downloadIcs 
} from '../utils/calendarUtils';

const MENU_WIDTH = 230;
const MENU_HEIGHT = 150;

export function AddToCalendarButton({ 
  event, 
  events, 
  vehicle, 
  deadlineType = 'revenue', 
  repair,
  vehicles, 
  label = 'Add to Calendar', 
  size = 'normal', 
  style = {} 
}) {
  const [position, setPosition] = useState(null); // null = closed
  const containerRef = useRef(null);
  const menuRef = useRef(null);
  const open = position !== null;
  const close = () => setPosition(null);

  const toggle = () => {
    if (open) return close();
    const rect = containerRef.current.getBoundingClientRect();
    const left = Math.max(8, Math.min(rect.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - 8));
    const fitsBelow = rect.bottom + MENU_HEIGHT < window.innerHeight;
    setPosition(fitsBelow ? { left, top: rect.bottom + 4 } : { left, bottom: window.innerHeight - rect.top + 4 });
  };

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (!containerRef.current?.contains(e.target) && !menuRef.current?.contains(e.target)) close();
    };
    const handleKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  // Determine single event or list of events
  let targetEvent = event;
  if (!targetEvent && repair) {
    targetEvent = createEventFromRepair(repair, vehicle);
  } else if (!targetEvent && vehicle) {
    targetEvent = createEventFromDeadline(vehicle, deadlineType);
  }

  let targetEventsList = events;
  if (!targetEventsList && vehicles) {
    targetEventsList = getAllEventsForVehicles(vehicles);
  } else if (!targetEventsList && targetEvent) {
    targetEventsList = [targetEvent];
  }

  // If no valid event exists, don't render button
  if (!targetEvent && (!targetEventsList || targetEventsList.length === 0)) {
    return null;
  }

  const handleGoogleCalendar = () => {
    const single = targetEvent || targetEventsList[0];
    if (!single) return;
    const url = getGoogleCalendarUrl(single);
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    close();
  };

  const handleDownloadIcs = () => {
    const icsContent = generateIcsForEvents(targetEventsList);
    if (icsContent) {
      const filename = targetEventsList.length === 1 && targetEventsList[0].title
        ? `${targetEventsList[0].title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.ics`
        : 'vehicle-reminders.ics';
      downloadIcs(icsContent, filename);
    }
    close();
  };

  const isSmall = size === 'small';

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'inline-block', ...style }}>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="btn"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          padding: isSmall ? '0.35rem 0.65rem' : '0.5rem 0.9rem',
          fontSize: isSmall ? '0.8rem' : '0.875rem',
          background: 'color-mix(in srgb, var(--primary) 15%, transparent)',
          color: 'var(--primary)',
          border: '1px solid color-mix(in srgb, var(--primary) 30%, transparent)',
          borderRadius: '8px'
        }}
        title="Add renewal reminder to your calendar"
      >
        <CalendarPlus size={isSmall ? 14 : 16} />
        <span>{label}</span>
        <ChevronDown size={14} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
      </button>

      {open && createPortal(
        <div ref={menuRef} className="calendar-menu" style={position}>
          {targetEvent && (
            <button type="button" onClick={handleGoogleCalendar}>
              <ExternalLink size={15} color="var(--blue)" />
              <span>Google Calendar<br /><span className="muted-sm">Open and save on the web</span></span>
            </button>
          )}
          <button type="button" onClick={handleDownloadIcs}>
            <Download size={15} color="var(--accent)" />
            <span>
              Apple / Outlook (.ics)<br />
              <span className="muted-sm">{targetEventsList.length > 1 ? `${targetEventsList.length} reminders` : 'Alerts 14, 7 and 3 days before'}</span>
            </span>
          </button>
        </div>,
        document.body
      )}
    </div>
  );
}
