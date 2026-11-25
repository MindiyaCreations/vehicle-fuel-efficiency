import { Car } from 'lucide-react';

/** Row of buttons for choosing a vehicle. */
export function VehiclePicker({ vehicles, value, onChange }) {
  return (
    <div className="vehicle-picker" role="group" aria-label="Vehicle">
      {vehicles.map(({ id, name, model }) => (
        <button
          key={id}
          type="button"
          className={`vehicle-option ${value === id ? 'active' : ''}`}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
        >
          <Car size={16} /> <span>{name}{model && <small> {model}</small>}</span>
        </button>
      ))}
    </div>
  );
}
