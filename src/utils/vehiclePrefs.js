// Per-device conveniences; storage may be unavailable (private windows), so every access is guarded
function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function write(key, value) {
  try { localStorage.setItem(key, value); } catch { /* not essential */ }
}

export const getSelectedVehicleId = () => read('fueltrack.vehicle');
export const setSelectedVehicleId = (id) => write('fueltrack.vehicle', id);
export const getFavouriteId = () => read('fueltrack.favourite');
export const setFavouriteId = (id) => write('fueltrack.favourite', id);

/** The vehicle last chosen on this device, else the favourite, else the first. */
export function pickVehicleId(vehicles) {
  const known = (id) => vehicles.some((v) => v.id === id);
  return [getSelectedVehicleId(), getFavouriteId()].find(known) || vehicles[0]?.id || '';
}
