import { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { Download, ExternalLink, FileText, Leaf, Receipt, Search, ShieldCheck } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { DEADLINES, isDeadlineRequired } from '../utils/deadlines';

const ICONS = { revenue: FileText, insurance: ShieldCheck, emission: Leaf, receipt: Receipt };
const FILTERS = [['all', 'All'], ...DEADLINES.map((d) => [d.type, d.label]), ['receipt', 'Receipts']];

function collectDocuments(vehicles, bills) {
  const docs = [];
  vehicles.forEach((v) => {
    DEADLINES.forEach(({ type, prefix, label }) => {
      const url = v[`${prefix}ImageUrl`];
      if (!url || !isDeadlineRequired(v, type)) return;
      const expiry = v[`${prefix}Expiry`];
      docs.push({ id: `${v.id}-${type}`, type, title: label, vehicle: v.name, url, note: expiry ? `Expires ${expiry}` : 'No expiry set', search: v[`${prefix}Notes`] || '' });
    });
  });
  bills
    .filter((b) => b.receiptUrl)
    .sort((a, b) => new Date(b.datetime) - new Date(a.datetime))
    .forEach((b) => {
      const vehicle = vehicles.find((v) => v.id === b.vehicleId)?.name || 'Deleted vehicle';
      docs.push({ id: b.id, type: 'receipt', title: 'Fuel receipt', vehicle, url: b.receiptUrl, note: (b.datetime || '').slice(0, 10), search: '' });
    });
  return docs;
}

export default function Documents() {
  const { currentUser, familyMembers } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      if (!currentUser || familyMembers.length === 0) return;
      try {
        const [vehicles, bills] = await Promise.all(['vehicles', 'bills'].map(async (name) => {
          const snapshot = await getDocs(query(collection(db, name), where('userId', 'in', familyMembers)));
          return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        }));
        if (cancelled) return;
        setDocuments(collectDocuments(vehicles, bills));
        setError('');
      } catch (err) {
        console.error('Error fetching documents:', err);
        if (!cancelled) setError('Your documents could not be loaded. Check your connection and reload the page.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchData();
    return () => { cancelled = true; };
  }, [currentUser, familyMembers]);

  const term = search.trim().toLowerCase();
  const visible = documents.filter((d) => (
    (filter === 'all' || d.type === filter)
    && `${d.title} ${d.vehicle} ${d.note} ${d.search}`.toLowerCase().includes(term)
  ));

  return (
    <div className="container animate-fade-in">
      <div className="intro">
        <h2>Documents</h2>
        <p>All your important vehicle records in one place.</p>
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}

      <div className="search-box">
        <Search size={20} />
        <input type="search" className="form-input" placeholder="Search documents" aria-label="Search documents" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="chip-row" role="group" aria-label="Document type">
        {FILTERS.map(([type, label]) => (
          <button key={type} type="button" className={`chip ${filter === type ? 'active' : ''}`} aria-pressed={filter === type} onClick={() => setFilter(type)}>{label}</button>
        ))}
      </div>

      {loading ? <p>Loading documents...</p> : visible.length === 0 && !error ? (
        <div className="glass-panel empty-state">
          <FileText size={40} />
          <p>{documents.length === 0 ? 'No documents yet. Add photos or PDFs to a vehicle in Settings, or a receipt link to a bill.' : 'No documents match.'}</p>
        </div>
      ) : (
        <div className="garage-grid">
          {visible.map((d) => {
            const Icon = ICONS[d.type];
            const isStored = d.url.startsWith('data:');
            return (
              <article key={d.id} className="glass-panel">
                <div className="row-between"><Icon size={26} strokeWidth={1.6} /><span className="muted-sm">{d.note}</span></div>
                <h3 className="doc-title">{d.title}</h3>
                <p className="muted-sm">{d.vehicle}</p>
                <a
                  className="doc-action"
                  href={d.url}
                  {...(isStored ? { download: `${d.vehicle} ${d.title}.jpg` } : { target: '_blank', rel: 'noreferrer' })}
                >
                  {isStored ? <><Download size={20} /> Download photo</> : <><ExternalLink size={20} /> Open</>}
                </a>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
