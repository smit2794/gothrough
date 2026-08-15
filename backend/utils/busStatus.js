/**
 * Helper utility to dynamically calculate and update bus status
 * based on current server time, bus journeyDate, and stop departure times.
 */

async function calculateAndUpdateBusStatus(bus) {
  // Guard against missing/legacy bus documents, driver-confirmed arrivals, or buses cancelled by operator
  if (!bus || !bus.journeyDate || !bus.stops || bus.stops.length < 2 || bus.cancelledByOperator || bus.driverConfirmedArrival) {
    return bus;
  }

  try {
    const firstStop = bus.stops[0];
    const lastStop = bus.stops[bus.stops.length - 1];

    if (!firstStop?.time || !lastStop?.time) {
      return bus;
    }

    const [startH, startM] = firstStop.time.split(':').map(Number);
    const [endH, endM] = lastStop.time.split(':').map(Number);

    const startTime = new Date(bus.journeyDate);
    startTime.setHours(startH, startM, 0, 0);

    const endTime = new Date(bus.journeyDate);
    endTime.setHours(endH, endM, 0, 0);

    const now = new Date();
    let calculatedStatus = 'scheduled';

    if (now >= startTime && now <= endTime) {
      calculatedStatus = 'in_progress';
    } else if (now > endTime) {
      calculatedStatus = 'completed';
    }

    if (bus.status !== calculatedStatus) {
      bus.status = calculatedStatus;
      await bus.save();
    }
  } catch (err) {
    console.error(`Error updating status for bus ${bus._id}:`, err.message);
  }

  return bus;
}

async function updateBusesStatus(buses) {
  if (!Array.isArray(buses) || buses.length === 0) {
    return buses;
  }

  await Promise.all(buses.map((bus) => calculateAndUpdateBusStatus(bus)));
  return buses;
}

module.exports = {
  calculateAndUpdateBusStatus,
  updateBusesStatus,
};
