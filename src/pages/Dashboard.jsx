import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { collection, getDocs, addDoc, deleteDoc, doc, updateDoc, query, where } from 'firebase/firestore';
import {
  AlertTriangle, BarChart3, Calendar as CalendarIcon, Car, CheckCircle2, ChevronLeft, ChevronRight, Circle, Droplets,
  Edit3, FileText, Fuel, Gauge, History, Leaf, Plus, QrCode, ShieldCheck, Trash2, Wallet, Wrench, X
} from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { AddToCalendarButton } from '../components/AddToCalendarButton';
import { RenewalCalendar } from '../components/RenewalCalendar';
import { VehicleForm } from '../components/VehicleForm';
import { VehiclePicker } from '../components/VehiclePicker';
import { createEventFromDeadline, createEventFromRepair, getAllReminderEvents } from '../utils/calendarUtils';
import { formatMoney } from '../utils/currency';
import { DEADLINES, getActiveReminders, getDeadlineStatus, getRepairStatus, isDeadlineRequired, tint } from '../utils/deadlines';
import { getFuelTotals, getMileage, getMonthlyFuelData } from '../utils/fuelEconomy';
import { pickVehicleId, setSelectedVehicleId } from '../utils/vehiclePrefs';

const FuelCharts = lazy(() => import('../components/FuelCharts'));

const REMINDER_PREVIEW_COUNT = 3;
const EMPTY_REPAIR = { title: '', dueDate: '', dueMileage: '', priority: 'medium', estimatedCost: '', notes: '' };
const PRIORITY_COLORS = { high: 'var(--danger)', medium: 'var(--amber)', low: 'var(--blue)' };

function Badge({ color, children }) {
  return <span className="badge" style={{ color, background: tint(color, 16) }}>{children}</span>;
}

function InfoTile({ icon, label, value, color }) {
  return (
    <div className="info-tile">
      {icon}
      <span className="muted-sm">{label}</span>
      <strong style={{ color }}>{value}</strong>
    </div>
  );
}

function getGreeting() {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
}

/** Short status for a tile, e.g. Active / 5 days left / Expired */
function getTileStatus(vehicle, prefix, type) {
  const st = getDeadlineStatus(vehicle[`${prefix}Expiry`], isDeadlineRequired(vehicle, type));
  const label = { valid: 'Active', expired: 'Expired' }[st.status] || st.label;
  return { value: label, color: ['valid', 'exempt', 'not_set'].includes(st.status) ? undefined : st.color };
}

function RepairForm({ onSubmit, onCancel, currency }) {
  const [fields, setFields] = useState(EMPTY_REPAIR);
  const [saving, setSaving] = useState(false);
  const bind = (name) => ({
    id: `repair-${name}`,
    className: 'form-input',
    value: fields[name],
    onChange: (e) => setFields((prev) => ({ ...prev, [name]: e.target.value }))
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fields.title.trim()) return;
    setSaving(true);
    const saved = await onSubmit({
      title: fields.title.trim(),
      dueDate: fields.dueDate,
      dueMileage: fields.dueMileage ? parseFloat(fields.dueMileage) : null,
      priority: fields.priority,
      estimatedCost: fields.estimatedCost ? parseFloat(fields.estimatedCost) : null,
      notes: fields.notes
    });
    if (!saved) setSaving(false);
  };

  return (
    <form onSubmit={handleSubmit} className="form-section">
      <div className="form-grid">
        <div className="span-all">
          <label className="form-label" htmlFor="repair-title">Task</label>
          <input type="text" placeholder="e.g. Replace front brake pads" required {...bind('title')} />
        </div>
        <div>
          <label className="form-label" htmlFor="repair-dueDate">Due date (optional)</label>
          <input type="date" {...bind('dueDate')} />
        </div>
        <div>
          <label className="form-label" htmlFor="repair-dueMileage">Due mileage (km)</label>
          <input type="number" min="0" step="any" placeholder="e.g. 65000" {...bind('dueMileage')} />
        </div>
        <div>
          <label className="form-label" htmlFor="repair-priority">Priority</label>
          <select {...bind('priority')}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
        <div>
          <label className="form-label" htmlFor="repair-estimatedCost">Estimated cost ({currency})</label>
          <input type="number" min="0" step="0.01" {...bind('estimatedCost')} />
        </div>
        <div className="span-all">
          <label className="form-label" htmlFor="repair-notes">Notes</label>
          <textarea rows={2} placeholder="Parts, workshop, anything to remember" {...bind('notes')} />
        </div>
      </div>
      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Add reminder'}</button>
      </div>
    </form>
  );
}

export default function Dashboard() {
  const { currentUser, familyMembers, currency } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [bills, setBills] = useState([]);
  const [allRepairs, setRepairs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState(''); // '' until loaded, then a vehicle id or 'all'
  const [tab, setTab] = useState('analytics'); // 'analytics' | 'calendar'
  const [isEditing, setIsEditing] = useState(false);
  const [showAddRepair, setShowAddRepair] = useState(false);
  const [showAllReminders, setShowAllReminders] = useState(false);
  const [preview, setPreview] = useState(null); // { url, title }

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      if (!currentUser || familyMembers.length === 0) return;
      try {
        const [vData, bData, rData] = await Promise.all(['vehicles', 'bills', 'repairs'].map(async (name) => {
          const snapshot = await getDocs(query(collection(db, name), where('userId', 'in', familyMembers)));
          return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        }));
        if (cancelled) return;
        rData.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        setVehicles(vData);
        setSelectedId((prev) => prev || pickVehicleId(vData));
        setBills(bData);
        setRepairs(rData);
        setError('');
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
        if (!cancelled) setError('Your data could not be loaded. Check your connection and reload the page.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchData();
    return () => { cancelled = true; };
  }, [currentUser, familyMembers]);

  useEffect(() => {
    if (!preview) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setPreview(null); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [preview]);

  // Repairs of deleted vehicles have nowhere to be shown
  const repairs = useMemo(
    () => allRepairs.filter((r) => vehicles.some((v) => v.id === r.vehicleId)),
    [allRepairs, vehicles]
  );
  const selectedVehicle = vehicles.find((v) => v.id === selectedId);
  const reminders = useMemo(() => getActiveReminders(vehicles, repairs), [vehicles, repairs]);
  const monthlyData = useMemo(
    () => getMonthlyFuelData(selectedVehicle ? bills.filter((b) => b.vehicleId === selectedVehicle.id) : bills),
    [bills, selectedVehicle]
  );
  const totals = useMemo(() => getFuelTotals(monthlyData), [monthlyData]);

  const selectVehicle = (id) => {
    setSelectedId(id);
    if (id !== 'all') setSelectedVehicleId(id);
    setIsEditing(false);
    setShowAddRepair(false);
    window.scrollTo({ top: 0 });
  };

  const handleUpdateVehicle = async (fields) => {
    await updateDoc(doc(db, 'vehicles', selectedVehicle.id), fields);
    setVehicles((prev) => prev.map((v) => (v.id === selectedVehicle.id ? { ...v, ...fields } : v)));
    setIsEditing(false);
  };

  const handleAddRepair = async (fields) => {
    try {
      setError('');
      const repair = {
        ...fields,
        userId: currentUser.uid,
        vehicleId: selectedVehicle.id,
        isCompleted: false,
        createdAt: new Date().toISOString()
      };
      const ref = await addDoc(collection(db, 'repairs'), repair);
      setRepairs((prev) => [{ id: ref.id, ...repair }, ...prev]);
      setShowAddRepair(false);
      return true;
    } catch (err) {
      console.error('Error adding repair reminder:', err);
      setError('The repair reminder could not be added. Please try again.');
      return false;
    }
  };

  const handleToggleRepair = async (repair) => {
    const changes = {
      isCompleted: !repair.isCompleted,
      completedAt: repair.isCompleted ? null : new Date().toISOString()
    };
    try {
      setError('');
      await updateDoc(doc(db, 'repairs', repair.id), changes);
      setRepairs((prev) => prev.map((r) => (r.id === repair.id ? { ...r, ...changes } : r)));
    } catch (err) {
      console.error('Error updating repair status:', err);
      setError('The repair could not be updated. Please try again.');
    }
  };

  const handleDeleteRepair = async (repair) => {
    if (!window.confirm(`Delete the repair reminder "${repair.title}"?`)) return;
    try {
      setError('');
      await deleteDoc(doc(db, 'repairs', repair.id));
      setRepairs((prev) => prev.filter((r) => r.id !== repair.id));
    } catch (err) {
      console.error('Error deleting repair reminder:', err);
      setError('The repair reminder could not be deleted. Please try again.');
    }
  };

  if (loading) {
    return <div className="container"><p>Loading dashboard...</p></div>;
  }

  const vehicleRepairs = selectedVehicle ? repairs.filter((r) => r.vehicleId === selectedVehicle.id) : [];
  const pendingRepairs = vehicleRepairs.filter((r) => !r.isCompleted);
  const completedRepairs = vehicleRepairs.filter((r) => r.isCompleted);
  const firstName = (currentUser?.displayName || '').split(' ')[0];
  const vehicleBills = selectedVehicle ? bills.filter((b) => b.vehicleId === selectedVehicle.id) : [];
  const mileage = getMileage(vehicleBills);
  const documentCount = selectedVehicle
    ? DEADLINES.filter((d) => selectedVehicle[`${d.prefix}ImageUrl`] && isDeadlineRequired(selectedVehicle, d.type)).length
      + vehicleBills.filter((b) => b.receiptUrl).length
    : 0;
  const stepVehicle = (step) => {
    const index = vehicles.findIndex((v) => v.id === selectedId);
    selectVehicle(vehicles[(index + step + vehicles.length) % vehicles.length].id);
  };
  const visibleReminders = showAllReminders ? reminders : reminders.slice(0, REMINDER_PREVIEW_COUNT);

  return (
    <div className="container animate-fade-in">
      <div className="page-head intro">
        <div>
          <h2>{getGreeting()}{firstName ? `, ${firstName}` : ''}.</h2>
          {vehicles.length > 0 && <p>Here&rsquo;s what&rsquo;s happening {selectedVehicle ? `with your ${selectedVehicle.name}` : 'across your vehicles'}.</p>}
        </div>
        {vehicles.length > 0 && (
          <div className="btn-row">
            <Link to="/bill" className="btn btn-primary btn-sm"><Plus size={16} /> Add bill</Link>
            <Link to="/pass" className="btn btn-secondary btn-sm"><QrCode size={16} /> Fuel pass</Link>
            <Link to="/history" className="btn btn-secondary btn-sm"><History size={16} /> History</Link>
          </div>
        )}
      </div>

      {vehicles.length > 0 && (
        <VehiclePicker vehicles={vehicles} value={selectedVehicle ? selectedId : 'all'} onChange={selectVehicle} allLabel={`All vehicles (${vehicles.length})`} />
      )}

      {selectedVehicle && (
        <div className="hero">
          {selectedVehicle.photoUrl ? <img src={selectedVehicle.photoUrl} alt={selectedVehicle.name} /> : <Car size={150} strokeWidth={0.9} />}
          {vehicles.length > 1 && (
            <div className="hero-switch">
              <button type="button" onClick={() => stepVehicle(-1)} aria-label="Previous vehicle"><ChevronLeft size={22} /></button>
              <button type="button" onClick={() => stepVehicle(1)} aria-label="Next vehicle"><ChevronRight size={22} /></button>
            </div>
          )}
        </div>
      )}

      {error && <div className="alert alert-danger" role="alert">{error}</div>}

      {vehicles.length === 0 && !error && (
        <div className="glass-panel empty-state panel-gap">
          <Car size={40} />
          <p>No vehicles yet. Add your first one in Settings.</p>
          <Link to="/settings/vehicles" className="btn btn-primary">Go to vehicle settings</Link>
        </div>
      )}

      {vehicles.length > 0 && <h3>{selectedVehicle ? 'Car information' : 'Overview'}</h3>}
      <div className="info-grid">
        {selectedVehicle && (
          <>
            <InfoTile icon={<Gauge size={26} strokeWidth={1.6} />} label="Mileage" value={mileage === null ? 'Not recorded' : `${mileage.toLocaleString()} km`} />
            <InfoTile icon={<Wrench size={26} strokeWidth={1.6} />} label="Services done" value={completedRepairs.length} />
          </>
        )}
        <InfoTile icon={<Fuel size={26} strokeWidth={1.6} />} label="Average fuel" value={totals.kml === null ? 'Not enough data' : `${totals.kml.toFixed(2)} km/L`} />
        <InfoTile icon={<Wallet size={26} strokeWidth={1.6} />} label="Total fuel cost" value={formatMoney(totals.cost, currency)} />
        <InfoTile icon={<Droplets size={26} strokeWidth={1.6} />} label="Total fuel" value={`${totals.liters.toFixed(2)} L`} />
        {selectedVehicle && (
          <>
            <InfoTile icon={<ShieldCheck size={26} strokeWidth={1.6} />} label="Insurance" {...getTileStatus(selectedVehicle, 'insurance', 'insurance')} />
            <InfoTile icon={<Leaf size={26} strokeWidth={1.6} />} label="Emission test" {...getTileStatus(selectedVehicle, 'emissionTest', 'emission')} />
          </>
        )}
        {selectedVehicle && <InfoTile icon={<FileText size={26} strokeWidth={1.6} />} label="Documents" value={`${documentCount} saved`} />}
      </div>

      {reminders.length > 0 && (
        <section className="glass-panel panel-gap reminder-panel">
          <div className="row-between section-head">
            <h3><AlertTriangle size={20} /> Needs attention ({reminders.length})</h3>
            {reminders.length > REMINDER_PREVIEW_COUNT && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAllReminders(!showAllReminders)} aria-expanded={showAllReminders}>
                {showAllReminders ? 'Show fewer' : 'Show all'}
              </button>
            )}
          </div>
          <div className="card-grid">
            {visibleReminders.map((rem) => (
              <article key={rem.id} className="card" style={{ borderColor: tint(rem.status.color, 45) }}>
                <div>
                  <div className="row-between">
                    <strong>{rem.icon} {rem.title}</strong>
                    <Badge color={rem.status.color}>{rem.status.label}</Badge>
                  </div>
                  <div className="muted-sm">
                    {rem.vehicle.name} ({rem.vehicle.model}){rem.dueDate ? ` · Due ${rem.dueDate}` : ''}
                  </div>
                  {rem.notes && <p className="card-note">{rem.notes}</p>}
                </div>
                <div className="btn-row">
                  <AddToCalendarButton
                    event={rem.repair ? createEventFromRepair(rem.repair, rem.vehicle, currency) : createEventFromDeadline(rem.vehicle, rem.type)}
                    size="small"
                  />
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => selectVehicle(rem.vehicle.id)}>View vehicle</button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {selectedVehicle && (
        <>
          <section className="glass-panel panel-gap">
            <div className="row-between section-head">
              <h3><FileText size={20} color="var(--primary)" /> {selectedVehicle.name}: deadlines and documents</h3>
              {!isEditing && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setIsEditing(true)}>
                  <Edit3 size={15} /> Edit
                </button>
              )}
            </div>

            {isEditing ? (
              <VehicleForm key={selectedVehicle.id} vehicle={selectedVehicle} submitLabel="Save changes" onSubmit={handleUpdateVehicle} onCancel={() => setIsEditing(false)} />
            ) : (
              <div className="card-grid">
                {DEADLINES.map(({ type, prefix, label, icon, color }) => {
                  const required = isDeadlineRequired(selectedVehicle, type);
                  const expiry = selectedVehicle[`${prefix}Expiry`];
                  const notes = selectedVehicle[`${prefix}Notes`];
                  const imageUrl = selectedVehicle[`${prefix}ImageUrl`];
                  const st = getDeadlineStatus(expiry, required);
                  return (
                    <article key={type} className="card">
                      <div>
                        <div className="row-between">
                          <strong style={{ color }}>{icon} {label}</strong>
                          <Badge color={st.color}>{st.label}</Badge>
                        </div>
                        {required && (
                          <>
                            {expiry && <div className="muted-sm">Expires {expiry}</div>}
                            {notes && <p className="card-note">{notes}</p>}
                            {imageUrl && (
                              <button type="button" className="doc-thumb" onClick={() => setPreview({ url: imageUrl, title: label })} aria-label={`View ${label} photo`}>
                                <img src={imageUrl} alt="" loading="lazy" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                      {required && expiry && <div className="btn-row"><AddToCalendarButton vehicle={selectedVehicle} deadlineType={type} size="small" /></div>}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="glass-panel panel-gap">
            <div className="row-between section-head">
              <h3><Wrench size={20} color="var(--pink)" /> Repairs and maintenance</h3>
              {!showAddRepair && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAddRepair(true)}><Plus size={15} /> Add reminder</button>
              )}
            </div>

            {showAddRepair && <RepairForm onSubmit={handleAddRepair} onCancel={() => setShowAddRepair(false)} currency={currency} />}

            {pendingRepairs.length === 0 ? (
              <p className="muted-sm">No pending repairs for this vehicle.</p>
            ) : (
              <ul className="plain-list">
                {pendingRepairs.map((rep) => {
                  const st = getRepairStatus(rep.dueDate);
                  return (
                    <li key={rep.id} className="card repair-row">
                      <button type="button" className="btn btn-icon" onClick={() => handleToggleRepair(rep)} aria-label={`Mark ${rep.title} as done`}><Circle size={20} /></button>
                      <div className="repair-body">
                        <div><strong>{rep.title}</strong> <Badge color={PRIORITY_COLORS[rep.priority] || PRIORITY_COLORS.medium}>{rep.priority}</Badge></div>
                        <div className="meta-row">
                          {st && <span style={{ color: st.color }}>{rep.dueDate} ({st.label})</span>}
                          {rep.dueMileage > 0 && <span>At {rep.dueMileage.toLocaleString()} km</span>}
                          {rep.estimatedCost > 0 && <span>{formatMoney(rep.estimatedCost, currency)}</span>}
                        </div>
                        {rep.notes && <p className="card-note">{rep.notes}</p>}
                      </div>
                      <div className="btn-row">
                        {rep.dueDate && <AddToCalendarButton event={createEventFromRepair(rep, selectedVehicle, currency)} size="small" />}
                        <button type="button" className="btn btn-icon btn-danger-ghost" onClick={() => handleDeleteRepair(rep)} aria-label={`Delete ${rep.title}`}><Trash2 size={16} /></button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {completedRepairs.length > 0 && (
              <details className="completed">
                <summary>Completed ({completedRepairs.length})</summary>
                <ul className="plain-list">
                  {completedRepairs.map((rep) => (
                    <li key={rep.id} className="row-between">
                      <span className="completed-title">
                        <button type="button" className="btn btn-icon" onClick={() => handleToggleRepair(rep)} aria-label={`Mark ${rep.title} as not done`}><CheckCircle2 size={18} color="var(--accent)" /></button>
                        <s>{rep.title}</s>
                      </span>
                      <button type="button" className="btn btn-icon btn-danger-ghost" onClick={() => handleDeleteRepair(rep)} aria-label={`Delete ${rep.title}`}><Trash2 size={16} /></button>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
        </>
      )}

      {!selectedVehicle && vehicles.length > 0 && (
        <section className="glass-panel panel-gap">
          <div className="row-between section-head">
            <h3><FileText size={20} color="var(--primary)" /> Vehicles</h3>
            <AddToCalendarButton events={getAllReminderEvents(vehicles, repairs, currency)} label="Export reminders" size="small" />
          </div>
          <div className="card-grid">
            {vehicles.map((v) => {
              const pending = repairs.filter((r) => r.vehicleId === v.id && !r.isCompleted).length;
              return (
                <button key={v.id} type="button" className="card card-button" onClick={() => selectVehicle(v.id)}>
                  <span className="row-between">
                    <strong>{v.name} ({v.model})</strong>
                    {pending > 0 && <Badge color="var(--pink)">{pending} repair{pending === 1 ? '' : 's'}</Badge>}
                  </span>
                  <span className="vehicle-deadlines">
                    {DEADLINES.map(({ type, prefix, label, icon }) => {
                      const st = getDeadlineStatus(v[`${prefix}Expiry`], isDeadlineRequired(v, type));
                      return <span key={type}>{icon} {label}: <strong style={{ color: st.color }}>{st.label}</strong></span>;
                    })}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <div className="tabs">
        <button type="button" className={`tab ${tab === 'analytics' ? 'active' : ''}`} aria-pressed={tab === 'analytics'} onClick={() => setTab('analytics')}><BarChart3 size={17} /> Fuel trends</button>
        <button type="button" className={`tab ${tab === 'calendar' ? 'active' : ''}`} aria-pressed={tab === 'calendar'} onClick={() => setTab('calendar')}><CalendarIcon size={17} /> Calendar</button>
      </div>

      {tab === 'calendar' ? (
        <RenewalCalendar vehicles={vehicles} bills={bills} repairs={repairs} currency={currency} onSelectVehicle={selectVehicle} onToggleRepair={handleToggleRepair} />
      ) : (
        <Suspense fallback={<p>Loading charts...</p>}>
          <FuelCharts data={monthlyData} currency={currency} />
        </Suspense>
      )}

      {preview && createPortal(
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={preview.title} onClick={() => setPreview(null)}>
          <div className="lightbox-head">
            <strong>{preview.title}</strong>
            <button type="button" className="btn btn-icon" onClick={() => setPreview(null)} aria-label="Close" autoFocus><X size={20} /></button>
          </div>
          <img src={preview.url} alt={preview.title} onClick={(e) => e.stopPropagation()} />
        </div>,
        document.body
      )}
    </div>
  );
}
