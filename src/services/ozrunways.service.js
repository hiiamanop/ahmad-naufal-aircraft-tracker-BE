const axios = require('axios');
const WebSocket = require('ws');
const logger = require('../utils/logger');

class OzRunwaysService {
  constructor() {
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = parseInt(process.env.OZRUNWAYS_MAX_RECONNECTS, 10) || 10;
    this.reconnectDelay = parseInt(process.env.OZRUNWAYS_RECONNECT_DELAY, 10) || 1000;
  }

  connectWebSocket(url, onDataCallback) {
    try {
      this.ws = new WebSocket(url);

      this.ws.on('open', () => {
        logger.info('Connected to OzRunways WebSocket');
        this.reconnectAttempts = 0;
      });

      this.ws.on('message', (data) => {
        try {
          const parsed = JSON.parse(data);
          const aircraft = this.parseAircraftData(parsed);
          if (aircraft.length > 0) {
            onDataCallback(aircraft);
          }
        } catch (err) {
          logger.error('Failed to parse OzRunways WebSocket message', err);
        }
      });

      this.ws.on('error', (err) => {
        logger.error('OzRunways WebSocket error', err);
      });

      this.ws.on('close', () => {
        logger.warn('OzRunways WebSocket closed');
        this.reconnect(url, onDataCallback);
      });
    } catch (err) {
      logger.error('Failed to connect to OzRunways WebSocket', err);
      this.reconnect(url, onDataCallback);
    }
  }

  async fetchAircraftHTTP(url) {
    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.4 Safari/605.1.15',
          'Accept': '*/*',
          'Accept-Language': 'en-US,en;q=0.9',
          'Referer': 'https://tx.ozrunways.com/'
        },
        timeout: 10000,
        // Note: Cookies (JSESSIONID) may be required for some endpoints
        // If you encounter 403/401 errors, you may need to set cookies via axios cookie jar
      });
      return this.parseAircraftData(response.data);
    } catch (err) {
      logger.error('OzRunways HTTP fetch failed', err);
      throw err;
    }
  }

  parseAircraftData(rawData) {
    if (!rawData) {
      logger.warn('Empty payload from OzRunways');
      return [];
    }

    // Handle GeoJSON FeatureCollection format from tx.ozrunways.com/tx/geo
    if (rawData.type === 'FeatureCollection' && Array.isArray(rawData.features)) {
      return rawData.features
        .map((feature) => {
          if (!feature.geometry || feature.geometry.type !== 'Point' || !Array.isArray(feature.geometry.coordinates)) {
            return null;
          }

          const [longitude, latitude] = feature.geometry.coordinates;
          const props = feature.properties || {};

          if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
            return null;
          }

          // Parse altitude and speed from popupContent HTML
          const { altitude, speed } = this.parsePopupContent(props.popupContent || '');

          return {
            callsign: props.name || 'UNKNOWN',
            latitude,
            longitude,
            altitude: altitude || 0,
            heading: this.parseIntSafe(props.trk),
            speed: speed || 0,
            verticalRate: 0, // Not available in this format
            timestamp: new Date().toISOString()
          };
        })
        .filter(Boolean);
    }

    // Fallback: Handle legacy formats
    const aircraftList = Array.isArray(rawData.aircraft)
      ? rawData.aircraft
      : Array.isArray(rawData)
        ? rawData
        : rawData.items || [];

    return aircraftList
      .map((plane) => {
        const latitude = parseFloat(plane.lat ?? plane.latitude);
        const longitude = parseFloat(plane.lon ?? plane.lng ?? plane.longitude);

        if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
          return null;
        }

        return {
          callsign: plane.callsign || plane.flight || plane.id || 'UNKNOWN',
          latitude,
          longitude,
          altitude: this.parseIntSafe(plane.altitude ?? plane.alt),
          heading: this.parseIntSafe(plane.heading ?? plane.track),
          speed: this.parseIntSafe(plane.speed ?? plane.velocity),
          verticalRate: this.parseIntSafe(plane.verticalRate ?? plane.vspeed),
          timestamp: new Date().toISOString()
        };
      })
      .filter(Boolean);
  }

  parsePopupContent(html) {
    let altitude = 0;
    let speed = 0;

    if (!html) {
      return { altitude, speed };
    }

    // Extract altitude: <dt>Altitude</dt><dd>2,200 ft</dd>
    const altitudeMatch = html.match(/<dt>Altitude<\/dt><dd>([^<]+)<\/dd>/);
    if (altitudeMatch) {
      // Remove commas and "ft" suffix, then parse
      const altStr = altitudeMatch[1].replace(/,/g, '').replace(/\s*ft\s*/i, '').trim();
      altitude = this.parseIntSafe(altStr);
    }

    // Extract speed: <dt>Speed</dt><dd>0 kt </dd>
    const speedMatch = html.match(/<dt>Speed<\/dt><dd>([^<]+)<\/dd>/);
    if (speedMatch) {
      // Remove "kt" suffix and parse
      const speedStr = speedMatch[1].replace(/\s*kt\s*/i, '').trim();
      speed = this.parseIntSafe(speedStr);
    }

    return { altitude, speed };
  }

  parseIntSafe(value) {
    const parsed = parseInt(value, 10);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  reconnect(url, onDataCallback) {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      logger.error('Max reconnection attempts reached for OzRunways');
      return;
    }

    const delay = Math.min(this.reconnectDelay * 2 ** this.reconnectAttempts, 30000);
    this.reconnectAttempts += 1;

    logger.info(`Reconnecting to OzRunways in ${delay}ms (attempt ${this.reconnectAttempts})`);

    setTimeout(() => {
      this.connectWebSocket(url, onDataCallback);
    }, delay);
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
    }
  }
}

module.exports = new OzRunwaysService();
