/**
 * Calendar Utilities for Vehicle Compliance Deadlines & Repair Reminders
 * Supports Google Calendar Web Intent & iCalendar (.ics) export with multi-stage alarms:
 * - 14 days before
 * - 7 days before
 * - 3 days before
 * - Day of expiration / due date
 */

import { formatMoney } from './currency.js';

/**
 * Format a Date object to YYYYMMDD
 */
const toIcsDate = (dt) => dt.toISOString().replace(/[-:]/g, '').slice(0, 8);

/**
 * Convert a deadline (revenue, insurance, emission) or repair into a standardized calendar event object
 */
export function createEventFromDeadline(vehicle, deadlineType) {
  if (!vehicle) return null;

  if (deadlineType === 'revenue' && vehicle.revenueLicenseExpiry) {
    return {
      id: `${vehicle.id}-revenue`,
      title: `🚗 Revenue Licence: ${vehicle.name} (${vehicle.model || ''})`.trim(),
      date: vehicle.revenueLicenseExpiry,
      notes: vehicle.revenueLicenseNotes || 'No notes specified.',
      vehicleName: vehicle.name,
      vehicleModel: vehicle.model,
      type: 'revenue'
    };
  }

  if (deadlineType === 'insurance' && vehicle.insuranceExpiry) {
    return {
      id: `${vehicle.id}-insurance`,
      title: `🛡️ Insurance Renewal: ${vehicle.name} (${vehicle.model || ''})`.trim(),
      date: vehicle.insuranceExpiry,
      notes: vehicle.insuranceNotes || 'No notes specified.',
      vehicleName: vehicle.name,
      vehicleModel: vehicle.model,
      type: 'insurance'
    };
  }

  if (deadlineType === 'emission' && vehicle.requiresEmissionTest !== false && vehicle.emissionTestExpiry) {
    return {
      id: `${vehicle.id}-emission`,
      title: `🌿 Emission Test: ${vehicle.name} (${vehicle.model || ''})`.trim(),
      date: vehicle.emissionTestExpiry,
      notes: vehicle.emissionTestNotes || 'No notes specified.',
      vehicleName: vehicle.name,
      vehicleModel: vehicle.model,
      type: 'emission'
    };
  }

  return null;
}

export function createEventFromRepair(repair, vehicle, currency) {
  if (!repair?.dueDate) return null;
  const vName = vehicle?.name || 'Vehicle';
  return {
    id: `${repair.id}-repair`,
    title: `🔧 Repair: ${repair.title} (${vName})`.trim(),
    date: repair.dueDate,
    notes: [
      `Vehicle: ${vName} (${vehicle?.model || ''})`,
      repair.priority ? `Priority: ${repair.priority.toUpperCase()}` : null,
      repair.dueMileage ? `Target Mileage: ${repair.dueMileage} km` : null,
      repair.estimatedCost ? `Estimated Cost: ${formatMoney(repair.estimatedCost, currency)}` : null,
      repair.notes ? `Notes: ${repair.notes}` : null
    ].filter(Boolean).join('\n'),
    vehicleName: vName,
    type: 'repair'
  };
}

/**
 * Extract all active deadline events (revenue, insurance, emission) for a list of vehicles
 */
export function getAllEventsForVehicles(vehicles) {
  const list = Array.isArray(vehicles) ? vehicles : [vehicles];
  const events = [];

  list.forEach((v) => {
    if (!v) return;
    const rev = createEventFromDeadline(v, 'revenue');
    if (rev) events.push(rev);

    const ins = createEventFromDeadline(v, 'insurance');
    if (ins) events.push(ins);

    const em = createEventFromDeadline(v, 'emission');
    if (em) events.push(em);
  });

  return events;
}

/**
 * Deadlines for every vehicle plus pending repairs that have a due date.
 * Repairs whose vehicle was deleted are left out.
 */
export function getAllReminderEvents(vehicles, repairs, currency) {
  const events = getAllEventsForVehicles(vehicles);
  repairs.forEach((repair) => {
    const vehicle = vehicles.find((v) => v.id === repair.vehicleId);
    if (!vehicle || repair.isCompleted) return;
    const event = createEventFromRepair(repair, vehicle, currency);
    if (event) events.push(event);
  });
  return events;
}

/**
 * Generate Google Calendar URL for an event
 */
export function getGoogleCalendarUrl(event) {
  if (!event?.date) return null;

  try {
    const parts = event.date.split('-').map(Number);
    if (parts.length !== 3) return null;
    const [y, m, d] = parts;

    // All-day event: start day to next day (YYYYMMDD/YYYYMMDD)
    const start = new Date(Date.UTC(y, m - 1, d));
    const end = new Date(Date.UTC(y, m - 1, d + 1));

    const dates = `${toIcsDate(start)}/${toIcsDate(end)}`;
    const title = event.title || 'Vehicle Reminder';
    const details = [
      event.vehicleName ? `Vehicle: ${event.vehicleName}` : null,
      `Due Date: ${event.date}`,
      '',
      event.notes ? `Reminder Notes:\n${event.notes}` : null,
      '',
      `Tracked via FuelTrack App`
    ].filter((line) => line !== null).join('\n');

    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: title,
      dates,
      details
    });

    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  } catch (err) {
    console.error('Error generating Google Calendar URL:', err);
    return null;
  }
}

// RFC 5545: escape text values, and fold lines longer than 75 octets
const escapeIcsText = (text) =>
  String(text).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

function foldIcsLine(line) {
  const encoder = new TextEncoder();
  let out = '';
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 74) {
      out += '\r\n ';
      bytes = 1;
    }
    out += char;
    bytes += size;
  }
  return out;
}

/**
 * Generate iCalendar (.ics) string for a list of event objects with 14d, 7d, 3d, day-of alarms
 */
export function generateIcsForEvents(events) {
  const validEvents = (Array.isArray(events) ? events : [events]).filter((e) => e && e.date);
  if (validEvents.length === 0) return null;

  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

  const eventBlocks = validEvents.map((evt) => {
    const parts = evt.date.split('-').map(Number);
    const [y, m, d] = parts;
    const start = new Date(Date.UTC(y, m - 1, d));
    const end = new Date(Date.UTC(y, m - 1, d + 1));
    const uid = `evt-${evt.id || Date.now()}-${toIcsDate(start)}@fueltrack`;
    const summary = escapeIcsText((evt.title || 'Vehicle Reminder').trim());
    const cleanNotes = escapeIcsText(evt.notes || 'No details provided.');
    const description = `${summary}\\nDue Date: ${evt.date}\\n\\nDetails:\\n${cleanNotes}\\n\\nFuelTrack App`;

    return [
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;VALUE=DATE:${toIcsDate(start)}`,
      `DTEND;VALUE=DATE:${toIcsDate(end)}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${description}`,
      // 14 days before
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:Advance Notice (14 Days): ${summary}`,
      'TRIGGER:-P14D',
      'END:VALARM',
      // 7 days before
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:Upcoming Reminder (7 Days): ${summary}`,
      'TRIGGER:-P7D',
      'END:VALARM',
      // 3 days before
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:Urgent Notice (3 Days): ${summary}`,
      'TRIGGER:-P3D',
      'END:VALARM',
      // Day of at 9:00 AM
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:Due Today: ${summary}`,
      'TRIGGER:PT9H',
      'END:VALARM',
      'END:VEVENT'
    ].join('\r\n');
  });

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//FuelTrack//Vehicle Reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...eventBlocks,
    'END:VCALENDAR'
  ].join('\r\n').split('\r\n').map(foldIcsLine).join('\r\n') + '\r\n';
}

/**
 * Backward-compatible helper for vehicles
 */
export function generateIcsForVehicles(vehicles) {
  const events = getAllEventsForVehicles(vehicles);
  return generateIcsForEvents(events);
}

export function downloadIcs(content, filename = 'vehicle-reminders.ics') {
  if (!content) return;
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
