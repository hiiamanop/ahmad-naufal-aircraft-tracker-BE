const aircraftService = require('../services/aircraft.service');

exports.getAllAircraft = async (req, res, next) => {
  try {
    const aircraft = aircraftService.getAllAircraft();
    res.json({
      status: 'success',
      data: aircraft,
      count: aircraft.length,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    next(err);
  }
};

exports.getAircraftByCallsign = async (req, res, next) => {
  try {
    const { callsign } = req.params;
    const aircraft = aircraftService.getAircraftByCallsign(callsign);

    if (!aircraft) {
      return res.status(404).json({
        status: 'error',
        message: `Aircraft ${callsign} not found`
      });
    }

    res.json({
      status: 'success',
      data: aircraft
    });
  } catch (err) {
    next(err);
  }
};

exports.getHealth = async (req, res, next) => {
  try {
    const aircraftCount = aircraftService.getAllAircraft().length;
    
    res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      aircraft: {
        count: aircraftCount,
        message: 'In-memory store active'
      }
    });
  } catch (err) {
    next(err);
  }
};
