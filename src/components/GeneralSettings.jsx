import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { AccountSettings } from './AccountSettings';
import { CURRENCIES, formatMoney } from '../utils/currency';

export function GeneralSettings() {
  const { currency, setCurrency } = useAuth();
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);

  const handleCurrency = async (e) => {
    const next = e.target.value;
    setSaving(true);
    setError('');
    setStatus('');
    try {
      await setCurrency(next);
      setStatus('Currency saved.');
    } catch (err) {
      console.error('Error saving currency:', err);
      setError('The currency could not be saved. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}

      <div className="glass-panel panel-gap">
        <h3>Currency</h3>
        <p className="muted-sm">Used for every cost your family sees. Saved amounts are relabelled, not converted.</p>
        <label className="form-label" htmlFor="currency">Display currency</label>
        <select id="currency" className="form-input currency-select" value={currency} onChange={handleCurrency} disabled={saving}>
          {CURRENCIES.map(([code, name]) => (
            <option key={code} value={code}>{code} - {name}</option>
          ))}
        </select>
        <p className="muted-sm" role="status">{saving ? 'Saving...' : status || `Example: ${formatMoney(12500, currency)}`}</p>
      </div>

      <AccountSettings />
    </section>
  );
}
