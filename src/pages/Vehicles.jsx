import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { Car, Heart } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { getMileage } from '../utils/fuelEconomy';
import { getFavouriteId, setFavouriteId, setSelectedVehicleId } from '../utils/vehiclePrefs';

export default function Vehicles() {
  const { currentUser, familyMembers } = useAuth();
  const navigate = useNavigate();
  const [vehicles, setVehicles] = useState([]);
  const [bills, setBills] = useState([]);
  const [favourite, setFavourite] = useState(getFavouriteId);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      if (!currentUser || familyMembers.length === 0) return;
      try {
        const [vData, bData] = await Promise.all(['vehicles', 'bills'].map(async (name) => {
          const snapshot = await getDocs(query(collection(db, name), where('userId', 'in', familyMembers)));
          return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        }));
        if (cancelled) return;
        setVehicles(vData);
        setBills(bData);
        setError('');
      } catch (err) {
        console.error('Error fetching vehicles:', err);
        if (!cancelled) setError('Your vehicles could not be loaded. Check your connection and reload the page.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchData();
    return () => { cancelled = true; };
  }, [currentUser, familyMembers]);

  const choose = (id) => {
    setSelectedVehicleId(id);
    navigate('/');
  };

  const toggleFavourite = (id) => {
    const next = favourite === id ? '' : id;
    setFavouriteId(next);
    setFavourite(next);
  };

  const sorted = [...vehicles].sort((a, b) => (b.id === favourite) - (a.id === favourite));

  return (
    <div className="container animate-fade-in">
      <div className="intro">
        <h2>Which vehicle are you driving?</h2>
        <p>Choose a vehicle to view its fuel, deadlines, repairs and more.</p>
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {loading && <p>Loading vehicles...</p>}
      {!loading && !error && vehicles.length === 0 && (
        <div className="glass-panel empty-state panel-gap"><Car size={40} /><p>No vehicles yet.</p></div>
      )}

      <div className="garage-grid">
        {sorted.map((v) => {
          const mileage = getMileage(bills.filter((b) => b.vehicleId === v.id));
          return (
            <article key={v.id} className="glass-panel garage-card">
              <button type="button" className="garage-select" onClick={() => choose(v.id)} aria-label={`Select ${v.name}`}>
                <span className="muted-sm">{mileage === null ? 'No odometer yet' : `${mileage.toLocaleString()} km`}</span>
                <span className="garage-photo">
                  {v.photoUrl ? <img src={v.photoUrl} alt="" loading="lazy" /> : <Car size={96} strokeWidth={1} />}
                </span>
                <span className="muted-sm">{v.model}</span>
                <span className="garage-name"><strong>{v.name}</strong><span className="muted-sm">{v.plate}</span></span>
              </button>
              <button type="button" className="btn btn-icon heart" onClick={() => toggleFavourite(v.id)} aria-pressed={favourite === v.id} aria-label={`Favourite ${v.name}`}>
                <Heart size={24} fill={favourite === v.id ? 'currentColor' : 'none'} />
              </button>
            </article>
          );
        })}
      </div>

      <Link to="/settings/vehicles" className="btn btn-primary btn-block">Add or manage vehicles</Link>
    </div>
  );
}
