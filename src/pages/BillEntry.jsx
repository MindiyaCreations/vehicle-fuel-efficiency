import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, addDoc, getDocs, query, where } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { VehiclePicker } from '../components/VehiclePicker';
import { pickVehicleId, setSelectedVehicleId as rememberVehicle } from '../utils/vehiclePrefs';
import { Link, useNavigate } from 'react-router-dom';
import { Receipt, CheckCircle } from 'lucide-react';

export default function BillEntry() {
  const { currentUser, familyMembers, currency } = useAuth();
  const navigate = useNavigate();
  const [vehicles, setVehicles] = useState([]);
  
  // Default datetime to current local time, formatted for datetime-local input
  const defaultDate = new Date();
  const defaultDateString = new Date(defaultDate.getTime() - (defaultDate.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);

  const [formData, setFormData] = useState({
    vehicleId: '',
    datetime: defaultDateString,
    liters: '',
    cost: '',
    totalDistance: '',
    paymentMethod: 'Cash',
    isFullTank: true,
  });
  
  const [receiptUrl, setReceiptUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);

  useEffect(() => {
    async function fetchVehicles() {
      if (!currentUser || !familyMembers || familyMembers.length === 0) return;
      try {
        const vQuery = query(collection(db, 'vehicles'), where('userId', 'in', familyMembers));
        const querySnapshot = await getDocs(vQuery);
        const vehicleData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setVehicles(vehicleData);
        if (vehicleData.length > 0) {
          setFormData(prev => (
            vehicleData.some(v => v.id === prev.vehicleId) ? prev : { ...prev, vehicleId: pickVehicleId(vehicleData) }
          ));
        }
      } catch (err) {
        console.error("Error fetching vehicles:", err);
        setError('Your vehicles could not be loaded. Check your connection and reload the page.');
      } finally {
        setVehiclesLoading(false);
      }
    }
    fetchVehicles();
  }, [currentUser, familyMembers]);

  useEffect(() => {
    if (!success) return undefined;
    const timer = setTimeout(() => navigate('/history'), 2000);
    return () => clearTimeout(timer);
  }, [success, navigate]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ 
      ...prev, 
      [name]: type === 'checkbox' ? checked : value 
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      await addDoc(collection(db, 'bills'), {
        userId: currentUser.uid,
        vehicleId: formData.vehicleId,
        datetime: formData.datetime,
        liters: parseFloat(formData.liters),
        cost: parseFloat(formData.cost),
        totalDistance: parseFloat(formData.totalDistance),
        paymentMethod: formData.paymentMethod,
        isFullTank: formData.isFullTank,
        receiptUrl: receiptUrl || null,
        createdAt: new Date().toISOString()
      });

      setSuccess(true);
    } catch (err) {
      setError('Failed to save bill. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="container animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '50vh' }}>
        <CheckCircle size={64} color="var(--accent)" style={{ marginBottom: '1rem' }} />
        <h2>Bill saved successfully!</h2>
        <p>Redirecting to history...</p>
      </div>
    );
  }

  return (
    <div className="container animate-fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
        <Receipt size={32} color="var(--primary)" />
        <h2 style={{ margin: 0 }}>Add New Bill</h2>
      </div>

      <div className="glass-panel" style={{ maxWidth: '600px', margin: '0 auto' }}>
        {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <span className="form-label">Vehicle</span>
            {vehiclesLoading ? (
              <p className="muted-sm">Loading vehicles...</p>
            ) : (
              <VehiclePicker
                vehicles={vehicles}
                value={formData.vehicleId}
                onChange={(vehicleId) => { rememberVehicle(vehicleId); setFormData(prev => ({ ...prev, vehicleId })); }}
              />
            )}
            {!vehiclesLoading && vehicles.length === 0 && !error && (
              <p className="muted-sm"><Link to="/settings/vehicles" style={{ color: 'var(--primary)' }}>Add a vehicle in Settings</Link> first.</p>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Date and Time</label>
            <input 
              type="datetime-local" 
              name="datetime" 
              value={formData.datetime} 
              onChange={handleInputChange} 
              className="form-input"
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Fuel (Liters)</label>
              <input 
                type="number" 
                step="any"
                min="0.01"
                name="liters" 
                value={formData.liters} 
                onChange={handleInputChange} 
                className="form-input"
                placeholder="e.g. 25.5"
                required
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Cost ({currency})</label>
              <input 
                type="number" 
                step="0.01"
                min="0"
                name="cost" 
                value={formData.cost} 
                onChange={handleInputChange} 
                className="form-input"
                placeholder="Total amount"
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Odometer (km)</label>
              <input 
                type="number" 
                step="any"
                min="0"
                name="totalDistance" 
                value={formData.totalDistance} 
                onChange={handleInputChange} 
                className="form-input"
                placeholder="e.g. 50500"
                required
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Payment Method</label>
              <select 
                name="paymentMethod" 
                value={formData.paymentMethod} 
                onChange={handleInputChange} 
                className="form-input"
              >
                <option value="Cash">Cash</option>
                <option value="Credit Card">Credit Card</option>
                <option value="Debit Card">Debit Card</option>
                <option value="Mobile Pay">Mobile Pay</option>
              </select>
            </div>
            
            <div className="form-group" style={{ display: 'flex', alignItems: 'center', marginTop: '1.5rem' }}>
              <input
                type="checkbox"
                id="isFullTank"
                name="isFullTank"
                checked={formData.isFullTank}
                onChange={handleInputChange}
                style={{ marginRight: '0.5rem', width: '20px', height: '20px', cursor: 'pointer' }}
              />
              <label htmlFor="isFullTank" className="form-label" style={{ marginBottom: 0, cursor: 'pointer' }}>
                Full Tank Fill-up
              </label>
            </div>
          </div>

          <div className="form-group" style={{ marginTop: '1rem' }}>
            <label className="form-label">Receipt Image URL (Optional)</label>
            <input 
              type="url" 
              className="form-input" 
              placeholder="e.g. https://..."
              value={receiptUrl}
              onChange={(e) => setReceiptUrl(e.target.value)}
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', marginTop: '1rem' }}
            disabled={loading || vehicles.length === 0}
          >
            {loading ? 'Saving...' : 'Save Bill'}
          </button>
        </form>
      </div>
    </div>
  );
}
