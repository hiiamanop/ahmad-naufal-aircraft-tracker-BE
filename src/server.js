require('dotenv').config();
const http = require('http');
const app = require('./app');
const logger = require('./utils/logger');
const websocketService = require('./services/websocket.service');
const ozrunwaysService = require('./services/ozrunways.service');
const aircraftService = require('./services/aircraft.service');

const PORT = parseInt(process.env.PORT, 10) || 3001;
const server = http.createServer(app);

websocketService.initialize(server);

async function processAircraftData(aircraftList) {
  if (!Array.isArray(aircraftList) || aircraftList.length === 0) {
    return;
  }

  try {
    // Store in memory and broadcast to WebSocket clients
    aircraftService.upsertBatch(aircraftList);
    websocketService.broadcast('aircraft_update', aircraftList);
    logger.info(`Processed ${aircraftList.length} aircraft`);
  } catch (err) {
    logger.error('Failed to process aircraft data', err);
  }
}

function startDataFetcher() {
  const sourceUrl = process.env.OZRUNWAYS_URL;

  if (!sourceUrl) {
    logger.error('OZRUNWAYS_URL not configured');
    process.exit(1);
  }

  if (sourceUrl.startsWith('ws://') || sourceUrl.startsWith('wss://')) {
    ozrunwaysService.connectWebSocket(sourceUrl, processAircraftData);
  } else {
    const interval = parseInt(process.env.OZRUNWAYS_FETCH_INTERVAL, 10) || 10000;
    
    // Fetch immediately on startup
    (async () => {
      try {
        const aircraft = await ozrunwaysService.fetchAircraftHTTP(sourceUrl);
        await processAircraftData(aircraft);
      } catch (err) {
        logger.error('Initial OzRunways fetch error', err);
      }
    })();

    // Then poll at interval
    setInterval(async () => {
      try {
        const aircraft = await ozrunwaysService.fetchAircraftHTTP(sourceUrl);
        await processAircraftData(aircraft);
      } catch (err) {
        logger.error('OzRunways polling error', err);
      }
    }, interval);
  }
}

// Cleanup old data every hour
const cleanupIntervalMs = parseInt(process.env.CLEANUP_INTERVAL_MS, 10) || 60 * 60 * 1000;
setInterval(() => {
  aircraftService.cleanupOldData();
}, cleanupIntervalMs);

function shutdown() {
  logger.info('Shutting down gracefully');
  server.close(() => {
    logger.info('HTTP server closed');
    websocketService.close();
    ozrunwaysService.disconnect();
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('Forced shutdown');
    process.exit(1);
  }, 10000);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

server.listen(PORT, () => {
  logger.info(`🚀 Server listening on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  startDataFetcher();
});
