import { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, deleteDoc, updateDoc, doc, query, where } from 'firebase/firestore';
import { Car, Edit3, Plus, Trash2 } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { VehicleForm } from './VehicleForm';
import { deleteDocument } from '../utils/documentStorage';
import { DEADLINES, getDeadlineStatus, isDeadlineRequired } from '../utils/deadlines';

export function VehicleSettings() {
  const { currentUser, familyMembers } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function fetchVehicles() {
      if (!currentUser || familyMembers.length === 0) return;
      try {
        const snapshot = await getDocs(query(collection(db, 'vehicles'), where('userId', 'in', familyMembers)));
        if (cancelled) return;
        setVehicles(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
        setError('');
      } catch (err) {
        console.error('Error fetching vehicles:', err);
        if (!cancelled) setError('Your vehicles could not be loaded. Check your connection and reload the page.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchVehicles();
    return () => { cancelled = true; };
  }, [currentUser, familyMembers]);

  const closeForms = () => {
    setIsAdding(false);
    setEditingId(null);
    setConfirmDeleteId(null);
  };

  const handleAdd = async (fields) => {
    const vehicle = { ...fields, userId: currentUser.uid };
    const ref = await addDoc(collection(db, 'vehicles'), vehicle);
    setVehicles((prev) => [...prev, { id: ref.id, ...vehicle }]);
    closeForms();
  };

  const handleUpdate = async (id, fields) => {
    await updateDoc(doc(db, 'vehicles', id), fields);
    setVehicles((prev) => prev.map((v) => (v.id === id ? { ...v, ...fields } : v)));
    closeForms();
  };

  const handleDelete = async (id) => {
    setDeleting(true);
    setError('');
    try {
      const vehicle = vehicles.find((v) => v.id === id);
      await deleteDoc(doc(db, 'vehicles', id));
      DEADLINES.forEach(({ prefix }) => deleteDocument(vehicle?.[`${prefix}ImageUrl`]));
      setVehicles((prev) => prev.filter((v) => v.id !== id));
      closeForms();
    } catch (err) {
      console.error('Error deleting vehicle:', err);
      setError('The vehicle could not be deleted. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section>
      <div className="row-between section-head">
        <div>
          <h3>Vehicles</h3>
          <p className="muted-sm">Add, edit or remove the vehicles your family shares.</p>
        </div>
        {!isAdding && (
          <button type="button" className="btn btn-primary" onClick={() => { closeForms(); setIsAdding(true); }}>
            <Plus size={18} /> Add vehicle
          </button>
        )}
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}

      {isAdding && (
        <div className="glass-panel panel-gap">
          <h3>Add vehicle</h3>
          <VehicleForm submitLabel="Save vehicle" onSubmit={handleAdd} onCancel={closeForms} />
        </div>
      )}

      {loading ? (
        <p>Loading vehicles...</p>
      ) : vehicles.length === 0 ? (
        !isAdding && !error && (
          <div className="glass-panel empty-state">
            <Car size={40} />
            <p>No vehicles yet. Add one to start tracking fuel and deadlines.</p>
          </div>
        )
      ) : (
        <ul className="vehicle-list">
          {vehicles.map((v) => (
            <li key={v.id} className="glass-panel">
              <div className="row-between">
                <div className="vehicle-title">
                  <span className="icon-tile"><Car size={20} /></span>
                  <div>
                    <strong>{v.name}</strong>
                    <div className="muted-sm">{v.model}</div>
                  </div>
                </div>
                {editingId !== v.id && confirmDeleteId !== v.id && (
                  <div className="btn-row">
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => { closeForms(); setEditingId(v.id); }} aria-label={`Edit ${v.name}`}>
                      <Edit3 size={15} /> Edit
                    </button>
                    <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => { closeForms(); setConfirmDeleteId(v.id); }} aria-label={`Delete ${v.name}`}>
                      <Trash2 size={15} /> Delete
                    </button>
                  </div>
                )}
              </div>

              {editingId === v.id ? (
                <div className="vehicle-edit">
                  <VehicleForm vehicle={v} submitLabel="Save changes" onSubmit={(fields) => handleUpdate(v.id, fields)} onCancel={closeForms} />
                </div>
              ) : confirmDeleteId === v.id ? (
                <div className="alert alert-danger confirm-box" role="alert">
                  <span>Delete <strong>{v.name}</strong>? Its deadlines, photos and repair reminders disappear for the whole family. Fuel bills stay in History. This cannot be undone.</span>
                  <div className="btn-row">
                    <button type="button" className="btn btn-secondary btn-sm" onClick={closeForms} disabled={deleting}>Keep vehicle</button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(v.id)} disabled={deleting}>
                      {deleting ? 'Deleting...' : 'Delete vehicle'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="vehicle-deadlines">
                  {DEADLINES.map(({ type, prefix, label, icon }) => {
                    const st = getDeadlineStatus(v[`${prefix}Expiry`], isDeadlineRequired(v, type));
                    return (
                      <span key={type}>{icon} {label}: <strong style={{ color: st.color }}>{st.label}</strong></span>
                    );
                  })}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
