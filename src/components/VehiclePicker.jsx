import { Car } from 'lucide-react';

/** Row of buttons for choosing a vehicle. Pass `allLabel` to include an "all" choice. */
export function VehiclePicker({ vehicles, value, onChange, allLabel }) {
  const options = vehicles.map((v) => ({ id: v.id, name: v.name, model: v.model }));
  if (allLabel) options.unshift({ id: 'all', name: allLabel });

  return (
    <div className="vehicle-picker" role="group" aria-label="Vehicle">
      {options.map(({ id, name, model }) => (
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
