import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { collection, getDocs, query, where, doc, updateDoc } from 'firebase/firestore';
import { QrCode, Car, Shield, Leaf, Calendar as CalendarIcon } from 'lucide-react';
import { AddToCalendarButton } from '../components/AddToCalendarButton';

export default function FuelPass() {
  const { currentUser, familyMembers } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [loading, setLoading] = useState(true);
  const [newQrUrl, setNewQrUrl] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    async function fetchVehicles() {
      if (!currentUser || !familyMembers || familyMembers.length === 0) return;
      try {
        const vQuery = query(collection(db, 'vehicles'), where('userId', 'in', familyMembers));
        const vSnapshot = await getDocs(vQuery);
        const vData = vSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        setVehicles(vData);
        if (vData.length > 0) {
          setSelectedVehicleId(prev => (vData.some(v => v.id === prev) ? prev : vData[0].id));
        }
        setLoading(false);
      } catch (err) {
        console.error("Error fetching vehicles:", err);
        setLoading(false);
      }
    }
    fetchVehicles();
  }, [currentUser, familyMembers]);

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
        maxWidth: '440px', 
        width: '100%', 
        textAlign: 'center', 
        padding: '2rem',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '1.5rem'
      }}>
        {loading ? (
          <p>Loading your pass...</p>
        ) : vehicles.length === 0 ? (
          <p><Link to="/settings/vehicles" style={{ color: 'var(--primary)' }}>Add a vehicle in Settings</Link> first.</p>
        ) : (
          <>
            <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Car size={20} color="var(--text-secondary)" />
              <select 
                className="form-input" 
                value={selectedVehicleId}
                onChange={(e) => { setSelectedVehicleId(e.target.value); setNewQrUrl(''); }}
                style={{ flex: 1 }}
              >
                {vehicles.map(v => (
                  <option key={v.id} value={v.id}>{v.name} ({v.model})</option>
                ))}
              </select>
            </div>
            
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Show this pass at the fuel station.</p>

            {qrUrl ? (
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

            {/* Compliance Deadlines and Calendar Add */}
            {selectedVehicle && (selectedVehicle.revenueLicenseExpiry || selectedVehicle.insuranceExpiry || (selectedVehicle.requiresEmissionTest !== false && selectedVehicle.emissionTestExpiry)) && (
              <div style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--surface-border)',
                borderRadius: '12px',
                padding: '0.75rem 1rem',
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
                textAlign: 'left'
              }}>
                <span style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-secondary)' }}>
                  Vehicle Deadlines
                </span>

                {selectedVehicle.revenueLicenseExpiry && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <div style={{ fontSize: '0.85rem' }}>
                      <span style={{ color: '#f59e0b', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <CalendarIcon size={14} /> Revenue Licence
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        Expires: {selectedVehicle.revenueLicenseExpiry}
                      </span>
                    </div>
                    <AddToCalendarButton vehicle={selectedVehicle} deadlineType="revenue" size="small" />
                  </div>
                )}

                {selectedVehicle.insuranceExpiry && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <div style={{ fontSize: '0.85rem' }}>
                      <span style={{ color: '#3b82f6', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Shield size={14} /> Insurance
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        Expires: {selectedVehicle.insuranceExpiry}
                      </span>
                    </div>
                    <AddToCalendarButton vehicle={selectedVehicle} deadlineType="insurance" size="small" />
                  </div>
                )}

                {selectedVehicle.requiresEmissionTest !== false && selectedVehicle.emissionTestExpiry && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <div style={{ fontSize: '0.85rem' }}>
                      <span style={{ color: '#10b981', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Leaf size={14} /> Emission Test
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        Expires: {selectedVehicle.emissionTestExpiry}
                      </span>
                    </div>
                    <AddToCalendarButton vehicle={selectedVehicle} deadlineType="emission" size="small" />
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
