const express = require('express');
const router = express.Router();
const aircraftController = require('../controllers/aircraft.controller');

router.get('/aircraft', aircraftController.getAllAircraft);
router.get('/aircraft/:callsign', aircraftController.getAircraftByCallsign);
router.get('/health', aircraftController.getHealth);

module.exports = router;
