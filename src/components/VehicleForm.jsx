import { useState } from 'react';
import { Check, Upload, X } from 'lucide-react';
import { DEADLINES } from '../utils/deadlines';
import { compressImage } from '../utils/imageUtils';

function getInitialFields(vehicle) {
  const fields = {
    name: vehicle?.name || '',
    model: vehicle?.model || '',
    qrUrl: vehicle?.qrUrl || '',
    plate: vehicle?.plate || '',
    photoUrl: vehicle?.photoUrl || '',
    requiresEmissionTest: vehicle?.requiresEmissionTest !== false
  };
  DEADLINES.forEach(({ prefix }) => {
    ['Expiry', 'Notes', 'ImageUrl'].forEach((suffix) => {
      fields[prefix + suffix] = vehicle?.[prefix + suffix] || '';
    });
  });
  return fields;
}

function ImageInput({ id, label, value, onChange, onFile }) {
  if (value.startsWith('data:')) {
    return (
      <div className="upload-preview">
        <img src={value} alt="" />
        <span>Photo attached</span>
        <button type="button" className="btn btn-icon" onClick={() => onChange('')} aria-label={`Remove ${label.toLowerCase()}`}><X size={16} /></button>
      </div>
    );
  }
  return (
    <div className="input-group">
      <input id={id} type="text" className="form-input" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Image URL" />
      <label className="btn btn-secondary upload-btn">
        <Upload size={16} /> Upload
        <input type="file" accept="image/*" className="visually-hidden" onChange={onFile} />
      </label>
    </div>
  );
}

/** Form for adding or editing a vehicle. `onSubmit` receives the Firestore fields and may throw. */
export function VehicleForm({ vehicle, submitLabel, onSubmit, onCancel }) {
  const [fields, setFields] = useState(() => getInitialFields(vehicle));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const idPrefix = `vehicle-${vehicle?.id || 'new'}`;

  const setField = (name, value) => setFields((prev) => ({ ...prev, [name]: value }));

  const handleImage = async (e, name) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      setError('');
      setField(name, await compressImage(file));
    } catch (err) {
      setError(err.message);
    } finally {
      input.value = ''; // allow choosing the same file again
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = { ...fields, name: fields.name.trim(), model: fields.model.trim() };
    if (!result.name || !result.model) {
      setError('Enter a vehicle name and model.');
      return;
    }
    if (!result.requiresEmissionTest) {
      result.emissionTestExpiry = '';
      result.emissionTestNotes = '';
      result.emissionTestImageUrl = '';
    }

    setSaving(true);
    setError('');
    try {
      await onSubmit(result);
    } catch (err) {
      console.error('Error saving vehicle:', err);
      setError('The vehicle could not be saved. Please try again.');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}

      <div className="form-grid">
        <div>
          <label className="form-label" htmlFor={`${idPrefix}-name`}>Vehicle name</label>
          <input id={`${idPrefix}-name`} type="text" className="form-input" value={fields.name} onChange={(e) => setField('name', e.target.value)} placeholder="e.g. Toyota Aqua" required />
        </div>
        <div>
          <label className="form-label" htmlFor={`${idPrefix}-model`}>Model / year</label>
          <input id={`${idPrefix}-model`} type="text" className="form-input" value={fields.model} onChange={(e) => setField('model', e.target.value)} placeholder="e.g. 2018" required />
        </div>
        <div>
          <label className="form-label" htmlFor={`${idPrefix}-qr`}>Fuel pass QR image URL (optional)</label>
          <input id={`${idPrefix}-qr`} type="url" className="form-input" value={fields.qrUrl} onChange={(e) => setField('qrUrl', e.target.value)} placeholder="https://..." />
        </div>
        <div>
          <label className="form-label" htmlFor={`${idPrefix}-plate`}>Number plate (optional)</label>
          <input id={`${idPrefix}-plate`} type="text" className="form-input" value={fields.plate} onChange={(e) => setField('plate', e.target.value)} placeholder="e.g. CAB-1234" />
        </div>
        <div>
          <label className="form-label" htmlFor={`${idPrefix}-photo`}>Vehicle photo (optional)</label>
          <ImageInput id={`${idPrefix}-photo`} label="Vehicle photo" value={fields.photoUrl} onChange={(value) => setField('photoUrl', value)} onFile={(e) => handleImage(e, 'photoUrl')} />
        </div>
      </div>

      {DEADLINES.map(({ type, prefix, label, icon, color, imageLabel, notesPlaceholder }) => {
        const enabled = type !== 'emission' || fields.requiresEmissionTest;
        const imageUrl = fields[`${prefix}ImageUrl`];
        const id = `${idPrefix}-${type}`;

        return (
          <fieldset key={type} className="form-section" style={{ '--section-color': color }}>
            <div className="row-between">
              <h4 className="form-section-title">{icon} {label}</h4>
              {type === 'emission' && (
                <label className="check-label">
                  <input type="checkbox" checked={fields.requiresEmissionTest} onChange={(e) => setField('requiresEmissionTest', e.target.checked)} />
                  Required for this vehicle
                </label>
              )}
            </div>

            {enabled && (
              <div className="form-grid">
                <div>
                  <label className="form-label" htmlFor={`${id}-expiry`}>Expiry date</label>
                  <input id={`${id}-expiry`} type="date" className="form-input" value={fields[`${prefix}Expiry`]} onChange={(e) => setField(`${prefix}Expiry`, e.target.value)} />
                </div>
                <div>
                  <label className="form-label" htmlFor={`${id}-image`}>{imageLabel}</label>
                  <ImageInput id={`${id}-image`} label={imageLabel} value={imageUrl} onChange={(value) => setField(`${prefix}ImageUrl`, value)} onFile={(e) => handleImage(e, `${prefix}ImageUrl`)} />
                </div>
                <div className="span-all">
                  <label className="form-label" htmlFor={`${id}-notes`}>Notes</label>
                  <input id={`${id}-notes`} type="text" className="form-input" value={fields[`${prefix}Notes`]} onChange={(e) => setField(`${prefix}Notes`, e.target.value)} placeholder={notesPlaceholder} />
                </div>
              </div>
            )}
          </fieldset>
        );
      })}

      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={saving}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          <Check size={16} /> {saving ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
