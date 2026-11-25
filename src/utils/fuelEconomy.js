const readOdometer = (bill) => {
  const value = bill.totalDistance;
  if (value === null || value === undefined || value === '') return null;
  return Number.isFinite(Number(value)) ? Number(value) : null;
};

/**
 * Group bills by month and work out fuel economy using the full-tank method:
 * distance between two full tanks / all fuel added after the first one.
 * Returns months in chronological order. `kml` is null for months with no full-tank interval.
 */
export function getMonthlyFuelData(bills) {
  const months = {};
  const billsByVehicle = {};

  bills.forEach((bill) => {
    if (Number.isNaN(new Date(bill.datetime).getTime())) return;
    (billsByVehicle[bill.vehicleId] ||= []).push(bill);
  });

  Object.values(billsByVehicle).forEach((vehicleBills) => {
    vehicleBills.sort((a, b) => new Date(a.datetime) - new Date(b.datetime));

    let lastFullOdometer = null;
    let litersSinceFull = 0;
    let litersKnown = true;
    const odometers = vehicleBills.map(readOdometer);

    vehicleBills.forEach((bill, index) => {
      const date = new Date(bill.datetime);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const entry = (months[key] ||= {
        key,
        month: date.toLocaleString('default', { month: 'short', year: 'numeric' }),
        cost: 0,
        liters: 0,
        distanceDriven: 0,
        economyLiters: 0
      });

      const liters = Number(bill.liters) || 0;
      const odometer = odometers[index];
      entry.cost += Number(bill.cost) || 0;
      entry.liters += liters;

      if (lastFullOdometer !== null) litersSinceFull += liters;
      if (liters <= 0) litersKnown = false;

      // Bills saved before this field existed count as full tanks
      const isFullTank = bill.isFullTank !== false;
      if (!isFullTank || odometer === null) return;

      if (lastFullOdometer !== null) {
        // A reading that jumps away from its neighbours is a typo: skip it and let the interval
        // run to the next full tank. If later readings stay lower, the odometer really restarted.
        const next = odometers.slice(index + 1).find((value) => value !== null);
        const nextContinues = next !== undefined && next >= lastFullOdometer;
        if (nextContinues && (odometer < lastFullOdometer || odometer > next)) return;
        // Topped up again without driving: the fuel counts towards the next interval
        if (odometer === lastFullOdometer) return;
      }

      if (lastFullOdometer !== null && odometer > lastFullOdometer && litersKnown) {
        entry.distanceDriven += odometer - lastFullOdometer;
        entry.economyLiters += litersSinceFull;
      }
      lastFullOdometer = odometer;
      litersSinceFull = 0;
      litersKnown = true;
    });
  });

  return Object.values(months)
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((m) => ({
      ...m,
      kml: m.economyLiters > 0 ? Number((m.distanceDriven / m.economyLiters).toFixed(2)) : null
    }));
}

export function getFuelTotals(monthlyData) {
  const sum = (field) => monthlyData.reduce((total, m) => total + m[field], 0);
  const liters = sum('economyLiters');
  return {
    cost: sum('cost'),
    liters: sum('liters'),
    kml: liters > 0 ? sum('distanceDriven') / liters : null
  };
}

/** Odometer on the most recent bill that has one, or null. */
export function getMileage(bills) {
  const latest = bills
    .filter((bill) => readOdometer(bill) !== null)
    .sort((a, b) => new Date(b.datetime) - new Date(a.datetime))[0];
  return latest ? readOdometer(latest) : null;
}
