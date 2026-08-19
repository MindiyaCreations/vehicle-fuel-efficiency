import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { collection, getDocs, query, where, doc, updateDoc } from 'firebase/firestore';
import { QrCode, Car } from 'lucide-react';

export default function FuelPass() {
  const { currentUser } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [loading, setLoading] = useState(true);
  const [newQrUrl, setNewQrUrl] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    async function fetchVehicles() {
      if (!currentUser) return;
      try {
        const vQuery = query(collection(db, 'vehicles'), where('userId', '==', currentUser.uid));
        const vSnapshot = await getDocs(vQuery);
        const vData = vSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        setVehicles(vData);
        if (vData.length > 0) {
          setSelectedVehicleId(vData[0].id);
        }
        setLoading(false);
      } catch (err) {
        console.error("Error fetching vehicles:", err);
        setLoading(false);
      }
    }
    fetchVehicles();
  }, [currentUser]);

  const handleUpdateUrl = async (e) => {
    e.preventDefault();
    if (!newQrUrl || !selectedVehicleId) return;

    setUpdating(true);
    try {
      const vRef = doc(db, 'vehicles', selectedVehicleId);
      await updateDoc(vRef, { qrUrl: newQrUrl });
      
      setVehicles(vehicles.map(v => 
        v.id === selectedVehicleId ? { ...v, qrUrl: newQrUrl } : v
      ));
      setNewQrUrl('');
    } catch (err) {
      console.error("Error updating QR URL:", err);
      alert('Failed to update QR URL.');
    } finally {
      setUpdating(false);
    }
  };

  const selectedVehicle = vehicles.find(v => v.id === selectedVehicleId);
  const qrUrl = selectedVehicle?.qrUrl;

  return (
    <div className="container animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: '2rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
        <QrCode size={32} color="var(--primary)" />
        <h2 style={{ margin: 0 }}>Digital Fuel Pass</h2>
      </div>

      <div className="glass-panel" style={{ 
        maxWidth: '400px', 
        width: '100%', 
        textAlign: 'center', 
        padding: '2rem',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '2rem'
      }}>
        {vehicles.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>Please add a vehicle in the Dashboard first.</p>
        ) : (
          <>
            <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Car size={20} color="var(--text-secondary)" />
              <select 
                className="form-input" 
                value={selectedVehicleId}
                onChange={(e) => setSelectedVehicleId(e.target.value)}
                style={{ flex: 1 }}
              >
                {vehicles.map(v => (
                  <option key={v.id} value={v.id}>{v.name} ({v.model})</option>
                ))}
              </select>
            </div>
            
            <p style={{ color: 'var(--text-secondary)' }}>Show this pass at the fuel station.</p>

        {loading ? (
          <div>Loading your pass...</div>
        ) : qrUrl ? (
          <div style={{ background: 'white', padding: '1rem', borderRadius: '16px', display: 'inline-block' }}>
            <img 
              src={qrUrl} 
              alt="Fuel Pass QR Code" 
              style={{ width: '250px', height: '250px', objectFit: 'contain' }} 
            />
          </div>
        ) : (
          <div style={{ padding: '2rem', border: '2px dashed var(--surface-border)', borderRadius: '16px', width: '100%' }}>
            <p style={{ marginBottom: '1rem' }}>No Fuel Pass URL set for this vehicle.</p>
            <form onSubmit={handleUpdateUrl} style={{ display: 'flex', gap: '0.5rem' }}>
              <input 
                type="url" 
                className="form-input" 
                placeholder="Image URL" 
                value={newQrUrl}
                onChange={e => setNewQrUrl(e.target.value)}
                required 
              />
              <button type="submit" className="btn btn-primary" disabled={updating}>
                {updating ? 'Saving...' : 'Save'}
              </button>
            </form>
          </div>
        )}
          </>
        )}
      </div>
    </div>
  );
}
