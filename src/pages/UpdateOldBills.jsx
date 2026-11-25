import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { Settings, Save, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function UpdateOldBills() {
  const { currentUser, familyMembers } = useAuth();
  const navigate = useNavigate();
  const [bills, setBills] = useState([]);
  const [vehicles, setVehicles] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changedIds, setChangedIds] = useState(() => new Set());
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function fetchData() {
      if (!currentUser || !familyMembers || familyMembers.length === 0) return;
      try {
        // Fetch vehicles
        const vQuery = query(collection(db, 'vehicles'), where('userId', 'in', familyMembers));
        const vSnapshot = await getDocs(vQuery);
        const vMap = {};
        vSnapshot.docs.forEach(docSnap => {
          vMap[docSnap.id] = docSnap.data().name;
        });
        setVehicles(vMap);

        // Fetch bills
        const bQuery = query(collection(db, 'bills'), where('userId', 'in', familyMembers));
        const bSnapshot = await getDocs(bQuery);
        const bData = bSnapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
        bData.sort((a, b) => new Date(a.datetime) - new Date(b.datetime));
        
        // Ensure every bill has a defined isFullTank property (default to true for UI)
        const initializedBills = bData.map(b => ({
          ...b,
          isFullTank: b.isFullTank === undefined ? true : b.isFullTank
        }));
        setBills(initializedBills);
      } catch (err) {
        console.error("Error fetching bills:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [currentUser, familyMembers]);

  const handleToggle = (id) => {
    setChangedIds(prev => new Set(prev).add(id));
    setBills(bills.map(b => b.id === id ? { ...b, isFullTank: !b.isFullTank } : b));
  };

  useEffect(() => {
    if (!success) return undefined;
    const timer = setTimeout(() => navigate('/history'), 2000);
    return () => clearTimeout(timer);
  }, [success, navigate]);

  const handleSave = async () => {
    setSaving(true);
    try {
      for (const bill of bills.filter(b => changedIds.has(b.id))) {
        await updateDoc(doc(db, 'bills', bill.id), {
          isFullTank: bill.isFullTank
        });
      }
      setSuccess(true);
    } catch (err) {
      console.error("Error updating bills:", err);
      alert("Failed to update bills.");
    } finally {
      setSaving(false);
    }
  };

  if (success) {
    return (
      <div className="container animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '50vh' }}>
        <CheckCircle size={64} color="var(--accent)" style={{ marginBottom: '1rem' }} />
        <h2>Data Updated successfully!</h2>
        <p>Redirecting to history...</p>
      </div>
    );
  }

  return (
    <div className="container animate-fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
        <Settings size={32} color="var(--primary)" />
        <h2 style={{ margin: 0 }}>Update Existing Bills</h2>
      </div>

      <div className="glass-panel">
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
          Check the box if the fill-up was a <strong>Full Tank</strong>. This helps calculate your fuel efficiency correctly.
        </p>

        {loading ? (
          <p>Loading your data...</p>
        ) : bills.length === 0 ? (
          <p>No bills found.</p>
        ) : (
          <div>
            <div style={{ overflowX: 'auto', marginBottom: '2rem' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--surface-border)' }}>
                    <th style={{ padding: '1rem' }}>Full Tank?</th>
                    <th style={{ padding: '1rem' }}>Date</th>
                    <th style={{ padding: '1rem' }}>Vehicle</th>
                    <th style={{ padding: '1rem' }}>Liters</th>
                    <th style={{ padding: '1rem' }}>Odometer</th>
                  </tr>
                </thead>
                <tbody>
                  {bills.map(bill => (
                    <tr key={bill.id} style={{ borderBottom: '1px solid var(--surface-border)' }}>
                      <td style={{ padding: '1rem', textAlign: 'center' }}>
                        <input 
                          type="checkbox" 
                          checked={bill.isFullTank} 
                          onChange={() => handleToggle(bill.id)} 
                          style={{ width: '20px', height: '20px', cursor: 'pointer' }}
                        />
                      </td>
                      <td style={{ padding: '1rem' }}>{new Date(bill.datetime).toLocaleString()}</td>
                      <td style={{ padding: '1rem' }}>{vehicles[bill.vehicleId] || 'Deleted vehicle'}</td>
                      <td style={{ padding: '1rem' }}>{bill.liters} L</td>
                      <td style={{ padding: '1rem' }}>{bill.totalDistance}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            <button 
              className="btn btn-primary" 
              onClick={handleSave} 
              disabled={saving}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.5rem' }}
            >
              <Save size={20} />
              {saving ? 'Saving...' : 'Save Updates'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
