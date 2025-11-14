const logger = require('../utils/logger');

// In-memory aircraft store (no database needed for this lightweight task)
class AircraftService {
  constructor() {
    this.aircraft = new Map(); // Using Map for O(1) lookups
    this.lastUpdate = null;
  }

  upsertAircraft(aircraft) {
    this.aircraft.set(aircraft.callsign, {
      ...aircraft,
      last_updated: new Date().toISOString(),
    });
    return this.aircraft.get(aircraft.callsign);
  }

  upsertBatch(aircraftList) {
    const results = [];
    const now = new Date();

    for (const aircraft of aircraftList) {
      try {
        const updated = {
          ...aircraft,
          last_updated: now.toISOString(),
        };
        this.aircraft.set(aircraft.callsign, updated);
        results.push(updated);
      } catch (err) {
        logger.error(`Batch upsert error for ${aircraft.callsign}`, err);
      }
    }

    this.lastUpdate = now;
    return results;
  }

  getAllAircraft() {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const aircraftArray = Array.from(this.aircraft.values())
      .filter((plane) => {
        const lastUpdated = new Date(plane.last_updated);
        return lastUpdated > fiveMinutesAgo;
      })
      .sort((a, b) => a.callsign.localeCompare(b.callsign));

    return aircraftArray;
  }

  getAircraftByCallsign(callsign) {
    return this.aircraft.get(callsign) || null;
  }

  cleanupOldData() {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    let removedCount = 0;

    for (const [callsign, aircraft] of this.aircraft.entries()) {
      const lastUpdated = new Date(aircraft.last_updated);
      if (lastUpdated < oneHourAgo) {
        this.aircraft.delete(callsign);
        removedCount++;
      }
    }

    if (removedCount > 0) {
      logger.info(`Cleaned up ${removedCount} stale aircraft records`);
    }
  }
}

module.exports = new AircraftService();
