import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, getDocs, addDoc, deleteDoc, doc, query, where, orderBy } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { Car, TrendingUp, DollarSign, Trash2, Activity } from 'lucide-react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';

export default function Dashboard() {
  const { currentUser } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedVehicleId, setSelectedVehicleId] = useState('all');
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [newVehicleName, setNewVehicleName] = useState('');
  const [newVehicleModel, setNewVehicleModel] = useState('');
  const [newVehicleQrUrl, setNewVehicleQrUrl] = useState('');

  useEffect(() => {
    async function fetchData() {
      if (!currentUser) return;
      try {
        // Fetch vehicles
        const vQuery = query(collection(db, 'vehicles'), where('userId', '==', currentUser.uid));
        const vSnapshot = await getDocs(vQuery);
        let vData = vSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setVehicles(vData);

        // Fetch bills for current user
        const bQuery = query(collection(db, 'bills'), where('userId', '==', currentUser.uid));
        const bSnapshot = await getDocs(bQuery);
        const bData = bSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        bData.sort((a, b) => new Date(b.datetime) - new Date(a.datetime));
        setBills(bData);
      } catch (err) {
        console.error("Error fetching data:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [currentUser]);

  const handleAddVehicle = async (e) => {
    e.preventDefault();
    if (!newVehicleName || !newVehicleModel) return;
    
    try {
      const newV = { name: newVehicleName, model: newVehicleModel, qrUrl: newVehicleQrUrl, userId: currentUser.uid };
      const docRef = await addDoc(collection(db, 'vehicles'), newV);
      setVehicles([...vehicles, { id: docRef.id, ...newV }]);
      setShowAddVehicle(false);
      setNewVehicleName('');
      setNewVehicleModel('');
      setNewVehicleQrUrl('');
      setSelectedVehicleId(docRef.id);
    } catch (err) {
      console.error("Error adding vehicle:", err);
      alert("Failed to add vehicle. Make sure your Firestore Database is created!");
    }
  };

  const handleDeleteVehicle = async () => {
    if (selectedVehicleId === 'all') return;
    if (!window.confirm("Are you sure you want to delete this vehicle?")) return;

    try {
      await deleteDoc(doc(db, 'vehicles', selectedVehicleId));
      setVehicles(vehicles.filter(v => v.id !== selectedVehicleId));
      setSelectedVehicleId('all');
    } catch (err) {
      console.error("Error deleting vehicle:", err);
      alert("Failed to delete vehicle.");
    }
  };

  if (loading) {
    return <div className="container animate-fade-in"><p>Loading dashboard...</p></div>;
  }

  // Filter bills based on selected vehicle
  const filteredBills = selectedVehicleId === 'all' 
    ? bills 
    : bills.filter(b => b.vehicleId === selectedVehicleId);

  // Group by month and calculate Fuel Economy
  const monthlyDataMap = {};
  
  // To calculate distance accurately, group by vehicle first and sort by date ascending
  const billsByVehicle = {};
  filteredBills.forEach(b => {
    if (!billsByVehicle[b.vehicleId]) billsByVehicle[b.vehicleId] = [];
    billsByVehicle[b.vehicleId].push(b);
  });

  Object.values(billsByVehicle).forEach(vehicleBills => {
    // Ensure sorted ascending by datetime
    vehicleBills.sort((a, b) => new Date(a.datetime) - new Date(b.datetime));
    
    let lastFullTankOdometer = null;
    let accumulatedLiters = 0;

    vehicleBills.forEach(bill => {
      const month = new Date(bill.datetime).toLocaleString('default', { month: 'short', year: 'numeric' });
      if (!monthlyDataMap[month]) {
        monthlyDataMap[month] = { month, cost: 0, liters: 0, distanceDriven: 0, validLitersForKml: 0 };
      }
      
      monthlyDataMap[month].cost += bill.cost || 0;
      monthlyDataMap[month].liters += bill.liters || 0;
      
      const currentOdometer = bill.totalDistance;
      const isFullTank = bill.isFullTank === undefined ? true : bill.isFullTank;

      if (isFullTank) {
        if (lastFullTankOdometer !== null && currentOdometer > lastFullTankOdometer) {
          accumulatedLiters += bill.liters || 0;
          const distance = currentOdometer - lastFullTankOdometer;
          monthlyDataMap[month].distanceDriven += distance;
          monthlyDataMap[month].validLitersForKml += accumulatedLiters;
        }
        lastFullTankOdometer = currentOdometer;
        accumulatedLiters = 0;
      } else {
        if (lastFullTankOdometer !== null && currentOdometer > lastFullTankOdometer) {
          accumulatedLiters += bill.liters || 0;
        }
      }
    });
  });

  // Convert to array and calculate final Km/l per month
  const chartData = Object.values(monthlyDataMap).map(data => {
    let kml = 0;
    if (data.validLitersForKml > 0) {
      kml = data.distanceDriven / data.validLitersForKml;
    }
    return { ...data, kml: parseFloat(kml.toFixed(2)) };
  });

  // Sort chart data chronologically
  chartData.sort((a, b) => new Date(`1 ${a.month}`) - new Date(`1 ${b.month}`));

  // Summary stats
  const totalCost = chartData.reduce((sum, data) => sum + data.cost, 0);
  const totalLiters = chartData.reduce((sum, data) => sum + data.liters, 0);

  return (
    <div className="container animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', margin: 0 }}>
          <Car size={32} color="var(--primary)" />
          Dashboard
        </h2>
        
        <select 
          className="form-input" 
          style={{ width: 'auto' }}
          value={selectedVehicleId}
          onChange={(e) => setSelectedVehicleId(e.target.value)}
        >
          <option value="all">All Vehicles</option>
          {vehicles.map(v => (
            <option key={v.id} value={v.id}>{v.name}</option>
          ))}
        </select>
        
        {selectedVehicleId !== 'all' && (
          <button 
            className="btn" 
            onClick={handleDeleteVehicle}
            style={{ padding: '0.5rem 1rem', background: 'var(--danger)', color: 'white' }}
            title="Delete Selected Vehicle"
          >
            <Trash2 size={16} />
          </button>
        )}

        <button 
          className="btn btn-primary" 
          onClick={() => setShowAddVehicle(!showAddVehicle)}
          style={{ padding: '0.5rem 1rem' }}
        >
          {showAddVehicle ? 'Cancel' : '+ Add Vehicle'}
        </button>
      </div>

      {showAddVehicle && (
        <div className="glass-panel animate-fade-in" style={{ marginBottom: '2rem' }}>
          <h3 style={{ marginTop: 0 }}>Add New Vehicle</h3>
          <form onSubmit={handleAddVehicle} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <label className="form-label">Vehicle Name</label>
              <input 
                type="text" 
                className="form-input" 
                value={newVehicleName} 
                onChange={e => setNewVehicleName(e.target.value)} 
                placeholder="e.g. Toyota Prius" 
                required 
              />
            </div>
            <div style={{ flex: 1, minWidth: '150px' }}>
              <label className="form-label">Model/Year</label>
              <input 
                type="text" 
                className="form-input" 
                value={newVehicleModel} 
                onChange={e => setNewVehicleModel(e.target.value)} 
                placeholder="e.g. 2021" 
                required 
              />
            </div>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <label className="form-label">QR Image URL (Optional)</label>
              <input 
                type="url" 
                className="form-input" 
                value={newVehicleQrUrl} 
                onChange={e => setNewVehicleQrUrl(e.target.value)} 
                placeholder="e.g. https://..." 
              />
            </div>
            <button type="submit" className="btn btn-primary">Save Vehicle</button>
          </form>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '1rem', background: 'rgba(59, 130, 246, 0.2)', borderRadius: '12px' }}>
            <DollarSign size={24} color="var(--primary)" />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: '0.875rem' }}>Total Fuel Cost</p>
            <h3 style={{ margin: 0 }}>${totalCost.toFixed(2)}</h3>
          </div>
        </div>
        
        <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '1rem', background: 'rgba(16, 185, 129, 0.2)', borderRadius: '12px' }}>
            <TrendingUp size={24} color="var(--accent)" />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: '0.875rem' }}>Total Fuel (Liters)</p>
            <h3 style={{ margin: 0 }}>{totalLiters.toFixed(2)} L</h3>
          </div>
        </div>
        
        <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '1rem', background: 'rgba(168, 85, 247, 0.2)', borderRadius: '12px' }}>
            <Activity size={24} color="#a855f7" />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: '0.875rem' }}>Avg Economy</p>
            <h3 style={{ margin: 0 }}>
              {chartData.reduce((sum, d) => sum + d.distanceDriven, 0) > 0 && chartData.reduce((sum, d) => sum + d.validLitersForKml, 0) > 0
                ? (chartData.reduce((sum, d) => sum + d.distanceDriven, 0) / chartData.reduce((sum, d) => sum + d.validLitersForKml, 0)).toFixed(2)
                : '0.00'} Km/L
            </h3>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1.5rem' }}>Monthly Cost Overview</h3>
          {chartData.length > 0 ? (
            <div style={{ height: '300px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-border)" vertical={false} />
                  <XAxis dataKey="month" stroke="var(--text-secondary)" />
                  <YAxis stroke="var(--text-secondary)" />
                  <Tooltip 
                    contentStyle={{ background: 'var(--surface-color)', border: '1px solid var(--surface-border)', borderRadius: '8px' }}
                    itemStyle={{ color: 'var(--text-primary)' }}
                  />
                  <Bar dataKey="cost" fill="var(--primary)" radius={[4, 4, 0, 0]} name="Cost ($)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
              No bill data available yet. Add a bill to see charts!
            </div>
          )}
        </div>

        <div className="glass-panel">
          <h3 style={{ marginBottom: '1.5rem' }}>Fuel Economy (Km/L)</h3>
          {chartData.length > 0 ? (
            <div style={{ height: '300px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-border)" vertical={false} />
                  <XAxis dataKey="month" stroke="var(--text-secondary)" />
                  <YAxis stroke="var(--text-secondary)" />
                  <Tooltip 
                    contentStyle={{ background: 'var(--surface-color)', border: '1px solid var(--surface-border)', borderRadius: '8px' }}
                    itemStyle={{ color: 'var(--text-primary)' }}
                  />
                  <Legend />
                  <Line type="monotone" dataKey="kml" stroke="#a855f7" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} name="Km/L" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
              No bill data available yet. Add multiple bills to calculate economy!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
