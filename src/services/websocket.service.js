const WebSocket = require('ws');
const logger = require('../utils/logger');

class WebSocketService {
  constructor() {
    this.wss = null;
    this.clients = new Set();
    this.heartbeatInterval = null;
  }

  initialize(server) {
    this.wss = new WebSocket.Server({ server });

    this.wss.on('connection', (ws, req) => {
      ws.isAlive = true;
      this.clients.add(ws);
      logger.info(`WebSocket client connected from ${req.socket.remoteAddress}`);

      ws.send(JSON.stringify({
        event: 'connected',
        message: 'Connected to Aircraft Tracker',
        timestamp: new Date().toISOString()
      }));

      ws.on('pong', () => {
        ws.isAlive = true;
      });

      ws.on('close', () => {
        this.clients.delete(ws);
        logger.info('WebSocket client disconnected');
      });

      ws.on('error', (err) => {
        this.clients.delete(ws);
        logger.error('WebSocket client error', err);
      });
    });

    this.heartbeatInterval = setInterval(() => {
      this.wss.clients.forEach((ws) => {
        if (ws.isAlive === false) {
          return ws.terminate();
        }
        ws.isAlive = false;
        ws.ping();
      });
    }, 30000);

    logger.info('WebSocket server initialized');
  }

  broadcast(event, data) {
    const payload = JSON.stringify({
      event,
      data,
      timestamp: new Date().toISOString()
    });

    let delivered = 0;

    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(payload);
          delivered += 1;
        } catch (err) {
          logger.error('Failed to send WebSocket message', err);
        }
      }
    });

    if (delivered > 0) {
      logger.debug(`Broadcasted ${event} to ${delivered} clients`);
    }
  }

  close() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }
    if (this.wss) {
      this.wss.close();
    }
  }
}

module.exports = new WebSocketService();
