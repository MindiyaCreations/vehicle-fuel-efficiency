import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { History as HistoryIcon, Image as ImageIcon } from 'lucide-react';

export default function History() {
  const { currentUser } = useAuth();
  const [bills, setBills] = useState([]);
  const [vehicles, setVehicles] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      if (!currentUser) return;
      try {
        // Fetch vehicles for mapping names
        const vQuery = query(collection(db, 'vehicles'), where('userId', '==', currentUser.uid));
        const vSnapshot = await getDocs(vQuery);
        const vMap = {};
        vSnapshot.docs.forEach(doc => {
          vMap[doc.id] = doc.data().name;
        });
        setVehicles(vMap);

        // Fetch bills
        const bQuery = query(collection(db, 'bills'), where('userId', '==', currentUser.uid));
        const bSnapshot = await getDocs(bQuery);
        const bData = bSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        bData.sort((a, b) => new Date(b.datetime) - new Date(a.datetime));
        setBills(bData);
      } catch (err) {
        console.error("Error fetching history:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [currentUser]);

  return (
    <div className="container animate-fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
        <HistoryIcon size={32} color="var(--primary)" />
        <h2 style={{ margin: 0 }}>Bill History</h2>
      </div>

      <div className="glass-panel">
        {loading ? (
          <p>Loading history...</p>
        ) : bills.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
            No bills found. Go to "Add Bill" to record your fuel fillings!
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--surface-border)' }}>
                  <th style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Date</th>
                  <th style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Vehicle</th>
                  <th style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Liters</th>
                  <th style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Cost</th>
                  <th style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Odometer</th>
                  <th style={{ padding: '1rem', color: 'var(--text-secondary)' }}>Receipt</th>
                </tr>
              </thead>
              <tbody>
                {bills.map(bill => (
                  <tr key={bill.id} style={{ borderBottom: '1px solid var(--surface-border)' }}>
                    <td style={{ padding: '1rem' }}>{new Date(bill.datetime).toLocaleString()}</td>
                    <td style={{ padding: '1rem' }}>{vehicles[bill.vehicleId] || 'Unknown'}</td>
                    <td style={{ padding: '1rem' }}>{bill.liters} L</td>
                    <td style={{ padding: '1rem' }}>${bill.cost}</td>
                    <td style={{ padding: '1rem' }}>{bill.totalDistance}</td>
                    <td style={{ padding: '1rem' }}>
                      {bill.receiptUrl ? (
                        <a href={bill.receiptUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
                          <ImageIcon size={16} /> View
                        </a>
                      ) : (
                        <span style={{ color: 'var(--text-secondary)' }}>None</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
