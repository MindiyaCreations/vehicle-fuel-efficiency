import { useState, useRef, useEffect } from 'react';
import { CalendarPlus, ChevronDown, ExternalLink, Download } from 'lucide-react';
import { 
  getGoogleCalendarUrl, 
  generateIcsForEvents, 
  createEventFromDeadline, 
  createEventFromRepair, 
  getAllEventsForVehicles,
  downloadIcs 
} from '../utils/calendarUtils';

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
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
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
    setOpen(false);
  };

  const handleDownloadIcs = () => {
    const icsContent = generateIcsForEvents(targetEventsList);
    if (icsContent) {
      const filename = targetEventsList.length === 1 && targetEventsList[0].title
        ? `${targetEventsList[0].title.toLowerCase().replace(/[^a-z0-9]/g, '-')}.ics`
        : 'vehicle-reminders.ics';
      downloadIcs(icsContent, filename);
    }
    setOpen(false);
  };

  const isSmall = size === 'small';

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'inline-block', ...style }}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="btn"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          padding: isSmall ? '0.35rem 0.65rem' : '0.5rem 0.9rem',
          fontSize: isSmall ? '0.8rem' : '0.875rem',
          background: 'rgba(59, 130, 246, 0.15)',
          color: 'var(--primary)',
          border: '1px solid rgba(59, 130, 246, 0.3)',
          borderRadius: '8px'
        }}
        title="Add renewal reminder to your calendar"
      >
        <CalendarPlus size={isSmall ? 14 : 16} />
        <span>{label}</span>
        <ChevronDown size={14} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            right: 0,
            zIndex: 1000,
            background: '#1e293b',
            border: '1px solid var(--surface-border)',
            borderRadius: '10px',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)',
            minWidth: '220px',
            padding: '0.4rem',
            backdropFilter: 'blur(16px)'
          }}
        >
          {targetEvent && (
            <button
              type="button"
              onClick={handleGoogleCalendar}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                padding: '0.6rem 0.75rem',
                border: 'none',
                background: 'transparent',
                color: 'var(--text-primary)',
                cursor: 'pointer',
                borderRadius: '6px',
                textAlign: 'left',
                fontSize: '0.85rem'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(59, 130, 246, 0.15)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <ExternalLink size={15} color="#3b82f6" />
              <div>
                <div style={{ fontWeight: '500' }}>Google Calendar</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Open & save in web</div>
              </div>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadIcs}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              padding: '0.6rem 0.75rem',
              border: 'none',
              background: 'transparent',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              borderRadius: '6px',
              textAlign: 'left',
              fontSize: '0.85rem'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(16, 185, 129, 0.15)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            <Download size={15} color="#10b981" />
            <div>
              <div style={{ fontWeight: '500' }}>Apple / Outlook (.ics)</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                {targetEventsList && targetEventsList.length > 1
                  ? `Export ${targetEventsList.length} reminders with alarms`
                  : 'With 14d, 7d & 3d push alarms'}
              </div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
