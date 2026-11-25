import { useState } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  Clock, 
  StickyNote,
  CheckCircle2
} from 'lucide-react';
import { AddToCalendarButton } from './AddToCalendarButton';
import { createEventFromDeadline, createEventFromRepair, getAllReminderEvents } from '../utils/calendarUtils';
import { tint } from '../utils/deadlines';
import { formatMoney } from '../utils/currency';

export function RenewalCalendar({ vehicles = [], bills = [], repairs = [], currency, onSelectVehicle, onToggleRepair }) {
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth()); // 0 - 11
  const [selectedDate, setSelectedDate] = useState(() => {
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  });

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const handleToday = () => {
    const now = new Date();
    setCurrentYear(now.getFullYear());
    setCurrentMonth(now.getMonth());
    setSelectedDate(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`);
  };

  const jumpToDate = (dateStr) => {
    if (!dateStr) return;
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) return;
    setCurrentYear(y);
    setCurrentMonth(m - 1);
    setSelectedDate(dateStr);
  };

  // Calendar calculations
  const totalDays = new Date(currentYear, currentMonth + 1, 0).getDate();
  const startDay = new Date(currentYear, currentMonth, 1).getDay(); // 0 = Sun

  // Map events by date (YYYY-MM-DD)
  const eventsByDate = {};

  const addEventToDate = (dateStr, evt) => {
    if (!dateStr) return;
    if (!eventsByDate[dateStr]) eventsByDate[dateStr] = [];
    eventsByDate[dateStr].push(evt);
  };

  // 1. Revenue Licence Deadlines
  vehicles.forEach((v) => {
    if (v.revenueLicenseExpiry) {
      addEventToDate(v.revenueLicenseExpiry, {
        id: `${v.id}-revenue`,
        vehicleId: v.id,
        vehicleName: v.name,
        type: 'revenue',
        title: `Revenue Licence: ${v.name}`,
        date: v.revenueLicenseExpiry,
        notes: v.revenueLicenseNotes,
        vehicle: v
      });
    }
    // 2. Insurance Deadlines
    if (v.insuranceExpiry) {
      addEventToDate(v.insuranceExpiry, {
        id: `${v.id}-insurance`,
        vehicleId: v.id,
        vehicleName: v.name,
        type: 'insurance',
        title: `Insurance: ${v.name}`,
        date: v.insuranceExpiry,
        notes: v.insuranceNotes,
        vehicle: v
      });
    }
    // 3. Emission Test Deadlines (if not exempt)
    if (v.requiresEmissionTest !== false && v.emissionTestExpiry) {
      addEventToDate(v.emissionTestExpiry, {
        id: `${v.id}-emission`,
        vehicleId: v.id,
        vehicleName: v.name,
        type: 'emission',
        title: `Emission Test: ${v.name}`,
        date: v.emissionTestExpiry,
        notes: v.emissionTestNotes,
        vehicle: v
      });
    }
  });

  // 4. Repairs Due Dates
  repairs.forEach((r) => {
    if (r.dueDate) {
      const v = vehicles.find((item) => item.id === r.vehicleId);
      addEventToDate(r.dueDate, {
        id: `${r.id}-repair`,
        vehicleId: r.vehicleId,
        vehicleName: v?.name || 'Vehicle',
        type: 'repair',
        title: `Repair: ${r.title}`,
        date: r.dueDate,
        notes: r.notes,
        isCompleted: r.isCompleted,
        repair: r,
        vehicle: v
      });
    }
  });

  // 5. Fuel Bills Map
  const billsMap = {};
  bills.forEach((b) => {
    if (b.datetime) {
      const dateKey = b.datetime.slice(0, 10);
      if (!billsMap[dateKey]) {
        billsMap[dateKey] = [];
      }
      billsMap[dateKey].push(b);
    }
  });

  const selectedDayEvents = eventsByDate[selectedDate] || [];
  const selectedBills = billsMap[selectedDate] || [];

  // All upcoming events sorted
  const allUpcomingEvents = [];
  Object.values(eventsByDate).forEach((list) => {
    list.forEach((e) => { if (!e.isCompleted) allUpcomingEvents.push(e); });
  });
  allUpcomingEvents.sort((a, b) => new Date(a.date) - new Date(b.date));

  const allCalendarExportEvents = getAllReminderEvents(vehicles, repairs, currency);

  const getBadgeIcon = (type) => {
    switch (type) {
      case 'revenue':
        return '🚗';
      case 'insurance':
        return '🛡️';
      case 'emission':
        return '🌿';
      case 'repair':
        return '🔧';
      default:
        return '📅';
    }
  };

  const getBadgeColor = (type) => {
    switch (type) {
      case 'revenue':
        return 'var(--amber)';
      case 'insurance':
        return 'var(--blue)';
      case 'emission':
        return 'var(--accent)';
      case 'repair':
        return 'var(--pink)';
      default:
        return 'var(--primary)';
    }
  };

  return (
    <div className="glass-panel" style={{ marginBottom: '2rem' }}>
      {/* Calendar Header Controls */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '1.5rem', 
        flexWrap: 'wrap', 
        gap: '1rem' 
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <CalendarIcon size={24} color="var(--primary)" />
          <h3 style={{ margin: 0, fontSize: '1.3rem' }}>
            {monthNames[currentMonth]} {currentYear}
          </h3>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button 
            type="button" 
            onClick={handleToday}
            className="btn" 
            style={{ 
              padding: '0.4rem 0.75rem', 
              fontSize: '0.8rem', 
              background: 'var(--subtle)', 
              border: '1px solid var(--surface-border)' 
            }}
          >
            Today
          </button>
          <button 
            type="button" 
            onClick={handlePrevMonth}
            className="btn" 
            style={{ 
              padding: '0.4rem 0.6rem', 
              background: 'var(--subtle)', 
              border: '1px solid var(--surface-border)' 
            }}
            title="Previous Month"
          >
            <ChevronLeft size={16} />
          </button>
          <button 
            type="button" 
            onClick={handleNextMonth}
            className="btn" 
            style={{ 
              padding: '0.4rem 0.6rem', 
              background: 'var(--subtle)', 
              border: '1px solid var(--surface-border)' 
            }}
            title="Next Month"
          >
            <ChevronRight size={16} />
          </button>

          {allCalendarExportEvents.length > 0 && (
            <AddToCalendarButton 
              events={allCalendarExportEvents} 
              label="Export All Reminders (.ics)" 
              size="small" 
            />
          )}
        </div>
      </div>

      {/* Legend */}
      <div style={{ 
        display: 'flex', 
        gap: '1rem', 
        flexWrap: 'wrap', 
        fontSize: '0.8rem', 
        color: 'var(--text-secondary)',
        marginBottom: '1rem',
        padding: '0.5rem 0.75rem',
        background: 'var(--subtle)',
        borderRadius: '8px'
      }}>
        <span><strong style={{ color: 'var(--amber)' }}>🚗 Revenue Licence</strong></span>
        <span><strong style={{ color: 'var(--blue)' }}>🛡️ Insurance</strong></span>
        <span><strong style={{ color: 'var(--accent)' }}>🌿 Emission Test</strong></span>
        <span><strong style={{ color: 'var(--pink)' }}>🔧 Repairs</strong></span>
        <span><strong style={{ color: 'var(--accent)' }}>⛽ Fuel Entry</strong></span>
      </div>

      <div className="calendar-grid">
        {/* Monthly Calendar Grid */}
        <div>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', 
            textAlign: 'center', 
            fontWeight: '600', 
            fontSize: '0.8rem', 
            color: 'var(--text-secondary)',
            marginBottom: '0.5rem'
          }}>
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', 
            gap: '4px',
            background: 'var(--subtle)',
            padding: '4px',
            borderRadius: '12px'
          }}>
            {/* Blank leading days */}
            {Array.from({ length: startDay }).map((_, idx) => (
              <div key={`blank-${idx}`} style={{ height: '75px', opacity: 0.1 }} />
            ))}

            {/* Days in Month */}
            {Array.from({ length: totalDays }).map((_, idx) => {
              const day = idx + 1;
              const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayEvents = eventsByDate[dateStr] || [];
              const dayBills = billsMap[dateStr] || [];

              const isCurrentDay = today.getFullYear() === currentYear && 
                                   today.getMonth() === currentMonth && 
                                   today.getDate() === day;
              const isSelected = selectedDate === dateStr;

              return (
                <div
                  key={dateStr}
                  onClick={() => setSelectedDate(dateStr)}
                  style={{
                    height: '80px',
                    padding: '4px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    background: isSelected 
                      ? 'color-mix(in srgb, var(--primary) 25%, transparent)' 
                      : isCurrentDay 
                        ? 'var(--subtle)' 
                        : 'var(--subtle)',
                    border: isSelected 
                      ? '1px solid var(--primary)' 
                      : isCurrentDay 
                        ? '1px solid var(--surface-border)' 
                        : '1px solid transparent',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center' 
                  }}>
                    <span style={{ 
                      fontSize: '0.8rem', 
                      fontWeight: isCurrentDay ? '700' : '500',
                      color: isCurrentDay ? 'var(--primary)' : 'var(--text-primary)'
                    }}>
                      {day}
                    </span>
                    {dayEvents.length > 0 && (
                      <span 
                        style={{ width: '6px', height: '6px', borderRadius: '50%', background: getBadgeColor(dayEvents[0].type) }} 
                        title={`${dayEvents.length} event(s)`} 
                      />
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', overflow: 'hidden' }}>
                    {dayEvents.slice(0, 2).map((e) => (
                      <div 
                        key={e.id} 
                        style={{
                          fontSize: '0.62rem',
                          padding: '1px 3px',
                          background: tint(getBadgeColor(e.type), 15),
                          color: getBadgeColor(e.type),
                          borderRadius: '3px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          fontWeight: '600'
                        }}
                        title={e.title}
                      >
                        {getBadgeIcon(e.type)} {e.vehicleName}
                      </div>
                    ))}

                    {dayEvents.length > 2 && (
                      <div style={{ fontSize: '0.6rem', color: 'var(--text-secondary)' }}>
                        +{dayEvents.length - 2} more
                      </div>
                    )}

                    {dayBills.length > 0 && dayEvents.length < 2 && (
                      <div 
                        style={{
                          fontSize: '0.62rem',
                          padding: '1px 3px',
                          background: 'color-mix(in srgb, var(--accent) 15%, transparent)',
                          color: 'var(--accent)',
                          borderRadius: '3px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        ⛽ {formatMoney(dayBills.reduce((s, b) => s + (b.cost || 0), 0), currency, { maximumFractionDigits: 0, minimumFractionDigits: 0 })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Date Details & Timeline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Selected Date Card */}
          <div style={{
            background: 'var(--subtle)',
            border: '1px solid var(--surface-border)',
            borderRadius: '12px',
            padding: '1.25rem'
          }}>
            <h4 style={{ 
              margin: '0 0 1rem 0', 
              fontSize: '1rem', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between' 
            }}>
              <span>Selected Date: {selectedDate}</span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {selectedDayEvents.length} Reminder(s)
              </span>
            </h4>

            {selectedDayEvents.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {selectedDayEvents.map((evt) => {
                  const color = getBadgeColor(evt.type);
                  const icon = getBadgeIcon(evt.type);

                  return (
                    <div 
                      key={evt.id} 
                      style={{
                        background: 'var(--surface-color)',
                        border: `1px solid ${tint(color, 25)}`,
                        borderRadius: '8px',
                        padding: '0.85rem'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.4rem' }}>
                        <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                          {icon} {evt.title}
                        </span>
                        <span style={{ 
                          fontSize: '0.75rem', 
                          padding: '0.2rem 0.5rem', 
                          borderRadius: '6px', 
                          background: tint(color, 15), 
                          color: color, 
                          fontWeight: '600',
                          textTransform: 'capitalize'
                        }}>
                          {evt.type}
                        </span>
                      </div>

                      {evt.notes && (
                        <div style={{ 
                          fontSize: '0.8rem', 
                          color: 'var(--text-secondary)', 
                          marginBottom: '0.75rem', 
                          display: 'flex', 
                          alignItems: 'flex-start', 
                          gap: '0.4rem' 
                        }}>
                          <StickyNote size={13} color={color} style={{ flexShrink: 0, marginTop: '2px' }} />
                          <span style={{ whiteSpace: 'pre-wrap' }}>{evt.notes}</span>
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                        {evt.repair ? (
                          <>
                            <AddToCalendarButton 
                              event={createEventFromRepair(evt.repair, evt.vehicle, currency)} 
                              size="small" 
                            />
                            {onToggleRepair && (
                              <button
                                type="button"
                                onClick={() => onToggleRepair(evt.repair)}
                                className="btn"
                                style={{
                                  padding: '0.35rem 0.65rem',
                                  fontSize: '0.8rem',
                                  background: evt.repair.isCompleted ? 'color-mix(in srgb, var(--accent) 20%, transparent)' : 'var(--subtle)',
                                  color: evt.repair.isCompleted ? 'var(--accent)' : 'var(--text-primary)',
                                  border: '1px solid var(--surface-border)'
                                }}
                              >
                                <CheckCircle2 size={14} /> {evt.repair.isCompleted ? 'Completed' : 'Mark Done'}
                              </button>
                            )}
                          </>
                        ) : (
                          <>
                            <AddToCalendarButton 
                              event={createEventFromDeadline(evt.vehicle, evt.type)} 
                              size="small" 
                            />
                            {onSelectVehicle && (
                              <button
                                type="button"
                                onClick={() => onSelectVehicle(evt.vehicleId)}
                                className="btn"
                                style={{
                                  padding: '0.35rem 0.65rem',
                                  fontSize: '0.8rem',
                                  background: 'transparent',
                                  color: 'var(--primary)',
                                  border: '1px solid var(--primary)'
                                }}
                              >
                                View Vehicle →
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}

            {selectedBills.length > 0 && (
              <div>
                <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Fuel entries on this day:
                </p>
                {selectedBills.map((b) => (
                  <div key={b.id} style={{ fontSize: '0.85rem', padding: '0.4rem 0', borderBottom: '1px solid var(--surface-border)' }}>
                    ⛽ {b.liters} L - {formatMoney(b.cost, currency)} ({b.paymentMethod || 'Cash'})
                  </div>
                ))}
              </div>
            )}

            {selectedDayEvents.length === 0 && selectedBills.length === 0 && (
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                No deadlines or fuel fill-ups on this day.
              </p>
            )}
          </div>

          {/* All Deadlines & Repairs Timeline List */}
          <div style={{
            background: 'var(--subtle)',
            border: '1px solid var(--surface-border)',
            borderRadius: '12px',
            padding: '1.25rem'
          }}>
            <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Clock size={16} color="var(--primary)" />
              Upcoming Deadlines & Repairs ({allUpcomingEvents.length})
            </h4>

            {allUpcomingEvents.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                No deadlines or repairs scheduled yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '220px', overflowY: 'auto' }}>
                {allUpcomingEvents.map((evt) => (
                  <div 
                    key={evt.id} 
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.5rem',
                      borderRadius: '6px',
                      background: 'var(--subtle)',
                      border: '1px solid var(--surface-border)',
                      gap: '0.5rem'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: '500', fontSize: '0.85rem' }}>
                        {getBadgeIcon(evt.type)} {evt.title}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        Due: {evt.date}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <button 
                        type="button" 
                        onClick={() => jumpToDate(evt.date)}
                        className="btn" 
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', background: 'var(--subtle)' }}
                        title="View date on calendar"
                      >
                        View Date
                      </button>
                      <AddToCalendarButton 
                        event={evt.repair ? createEventFromRepair(evt.repair, evt.vehicle, currency) : createEventFromDeadline(evt.vehicle, evt.type)} 
                        size="small" 
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
