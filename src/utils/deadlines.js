/**
 * The three compliance deadlines a vehicle can have.
 * `prefix` is the Firestore field prefix: `${prefix}Expiry`, `${prefix}Notes`, `${prefix}ImageUrl`.
 */
export const DEADLINES = [
  {
    type: 'revenue',
    prefix: 'revenueLicense',
    label: 'Revenue Licence',
    icon: '🚗',
    color: '#f59e0b',
    imageLabel: 'Licence photo',
    notesPlaceholder: 'e.g. Divisional Secretariat, renewal slip'
  },
  {
    type: 'insurance',
    prefix: 'insurance',
    label: 'Insurance',
    icon: '🛡️',
    color: '#3b82f6',
    imageLabel: 'Insurance card photo',
    notesPlaceholder: 'e.g. policy number, agent contact, comprehensive / third party'
  },
  {
    type: 'emission',
    prefix: 'emissionTest',
    label: 'Emission Test',
    icon: '🌿',
    color: '#10b981',
    imageLabel: 'Certificate photo',
    notesPlaceholder: 'e.g. test centre, report number'
  }
];

export function isDeadlineRequired(vehicle, type) {
  return type !== 'emission' || vehicle?.requiresEmissionTest !== false;
}

/** Whole days from today to a YYYY-MM-DD date (negative = past), or null if unparseable. */
export function daysUntil(dateStr) {
  const parts = String(dateStr || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  const [y, m, d] = parts;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  // Math.round rather than ceil: a DST change makes a day 23 or 25 hours long
  return Math.round((new Date(y, m - 1, d) - today) / 86400000);
}

export function tint(color, percent) {
  return `color-mix(in srgb, ${color} ${percent}%, transparent)`;
}

const MUTED = 'var(--text-secondary)';

export function getDeadlineStatus(expiryDateStr, required = true) {
  if (!required) return { status: 'exempt', label: 'Not required', color: MUTED, days: null };

  const days = daysUntil(expiryDateStr);
  if (days === null) {
    return { status: 'not_set', label: expiryDateStr ? 'Invalid date' : 'Not set', color: MUTED, days: null };
  }
  if (days < 0) {
    return { status: 'expired', label: `Expired ${-days} day${days === -1 ? '' : 's'} ago`, color: '#ef4444', days };
  }
  if (days === 0) return { status: 'expiring_today', label: 'Expires today', color: '#f97316', days };
  if (days <= 7) return { status: 'urgent', label: `${days} day${days === 1 ? '' : 's'} left`, color: '#f97316', days };
  if (days <= 30) return { status: 'expiring_soon', label: `${days} days left`, color: '#f59e0b', days };
  return { status: 'valid', label: `Valid · ${days} days left`, color: '#10b981', days };
}

export function getRepairStatus(dueDateStr) {
  const days = daysUntil(dueDateStr);
  if (days === null) return null;
  if (days < 0) return { label: `Overdue by ${-days}d`, color: '#ef4444', days };
  if (days === 0) return { label: 'Due today', color: '#f97316', days };
  if (days <= 7) return { label: `Due in ${days}d`, color: '#f97316', days };
  return { label: `Due in ${days}d`, color: MUTED, days };
}

/** Everything that needs attention, most urgent first. */
export function getActiveReminders(vehicles, repairs) {
  const reminders = [];

  vehicles.forEach((vehicle) => {
    DEADLINES.forEach(({ type, prefix, label, icon }) => {
      if (!isDeadlineRequired(vehicle, type)) return;
      const status = getDeadlineStatus(vehicle[`${prefix}Expiry`]);
      if (status.days === null || status.days > 30) return;
      reminders.push({
        id: `${vehicle.id}-${type}`,
        type,
        title: label,
        icon,
        dueDate: vehicle[`${prefix}Expiry`],
        notes: vehicle[`${prefix}Notes`],
        status,
        vehicle
      });
    });
  });

  repairs.forEach((repair) => {
    if (repair.isCompleted) return;
    const vehicle = vehicles.find((v) => v.id === repair.vehicleId);
    if (!vehicle) return; // the vehicle was deleted
    const status = getRepairStatus(repair.dueDate);
    const isDueSoon = status !== null && status.days <= 7;
    if (!isDueSoon && repair.priority !== 'high') return;
    reminders.push({
      id: `${repair.id}-repair`,
      type: 'repair',
      title: repair.title,
      icon: '🔧',
      dueDate: repair.dueDate,
      notes: repair.notes || (repair.dueMileage ? `Target mileage: ${repair.dueMileage} km` : ''),
      status: isDueSoon ? status : { label: 'High priority', color: '#f97316', days: status?.days ?? 7 },
      repair,
      vehicle
    });
  });

  return reminders.sort((a, b) => a.status.days - b.status.days);
}
