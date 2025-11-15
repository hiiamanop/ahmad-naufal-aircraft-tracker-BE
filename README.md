# Aircraft Tracker Backend

Backend service that extracts live aircraft data from tx.ozrunways.com, processes it, and broadcasts real-time updates via WebSocket to frontend clients. Uses lightweight in-memory storage for optimal performance.

## 🚀 Live Deployment

- **Production URL:** http://103.193.179.213:3003
- **API Health Check:** http://103.193.179.213:3003/api/health
- **API Aircraft Data:** http://103.193.179.213:3003/api/aircraft
- **WebSocket:** ws://103.193.179.213:3003
- **GitHub Repository:** https://github.com/hiiamanop/ahmad-naufal-aircraft-tracker-BE.git

## Features

- REST API endpoints for current aircraft data
- WebSocket broadcasting of live updates
- In-memory aircraft storage (no database required)
- Resilient OzRunways data fetcher with automatic reconnection
- Structured logging with Winston
- Rate limiting on API endpoints
- Graceful shutdown handling

## Tech Stack

- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **WebSocket (ws)** - Real-time communication
- **Axios** - HTTP client for data fetching
- **Winston** - Structured logging
- **In-memory storage** - Lightweight data storage (no database)

## Getting Started

### Prerequisites

- Node.js 20+
- npm

### Installation

1. Install dependencies:

```bash
npm install
```

2. Configure environment variables:

```bash
cp .env.example .env
```

Edit `.env`:

**Development:**

```env
NODE_ENV=development
PORT=3001

# OzRunways data source
OZRUNWAYS_URL=https://tx.ozrunways.com/tx/geo
OZRUNWAYS_FETCH_INTERVAL=10000

# CORS
CORS_ORIGIN=http://localhost:3000

# Logging
LOG_LEVEL=info
```

**Production:**

```env
NODE_ENV=production
PORT=3003

# OzRunways data source
OZRUNWAYS_URL=https://tx.ozrunways.com/tx/geo
OZRUNWAYS_FETCH_INTERVAL=10000

# CORS - Allow frontend origin
CORS_ORIGIN=http://103.193.179.213:3004,http://localhost:3000,http://localhost:3004

# Logging
LOG_LEVEL=info
```

3. Run the server:

```bash
npm run dev
```

The server will start on http://localhost:3001 (development) or http://103.193.179.213:3003 (production)

## API Endpoints

### Health Check

```bash
GET /api/health
```

Response:

```json
{
  "status": "ok",
  "timestamp": "2025-11-14T10:30:00Z",
  "uptime": 123.45,
  "aircraft": {
    "count": 96,
    "message": "In-memory store active"
  }
}
```

### Get All Aircraft

```bash
GET /api/aircraft
```

Response:

```json
{
  "status": "success",
  "data": [
    {
      "callsign": "VH-ABC",
      "latitude": -37.8136,
      "longitude": 144.9631,
      "altitude": 5000,
      "heading": 270,
      "speed": 120,
      "vertical_rate": 0,
      "last_updated": "2025-11-14T10:30:00Z"
    }
  ],
  "count": 1,
  "timestamp": "2025-11-14T10:30:00Z"
}
```

### Get Specific Aircraft

```bash
GET /api/aircraft/:callsign
```

Example:

```bash
GET /api/aircraft/VH-ABC
```

## WebSocket

Connect to the WebSocket server at the same host/port:

**Development:**

```
ws://localhost:3001
```

**Production:**

```
ws://103.193.179.213:3003
```

### WebSocket Messages

**Aircraft Update Event:**

```json
{
  "event": "aircraft_update",
  "data": [
    {
      "callsign": "VH-ABC",
      "latitude": -37.8136,
      "longitude": 144.9631,
      "altitude": 5000,
      "heading": 270,
      "speed": 120,
      "vertical_rate": 0,
      "timestamp": "2025-11-14T10:30:00Z"
    }
  ],
  "timestamp": "2025-11-14T10:30:00Z"
}
```

## Data Source

### Endpoint Discovery

The backend fetches data from `https://tx.ozrunways.com/tx/geo`, which was discovered through network traffic analysis of the tx.ozrunways.com website.

### Data Format

The endpoint returns GeoJSON FeatureCollection format:

```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "geometry": {
        "type": "Point",
        "coordinates": [longitude, latitude]
      },
      "properties": {
        "name": "CALLSIGN",
        "trk": 202,
        "popupContent": "<h2>CALLSIGN</h2>...<dt>Altitude</dt><dd>2,200 ft</dd>..."
      }
    }
  ]
}
```

### Data Processing

The backend:

1. Fetches data from OzRunways endpoint every 10 seconds (configurable)
2. Parses GeoJSON format
3. Extracts altitude and speed from HTML `popupContent`
4. Transforms to standardized format
5. Stores in memory
6. Broadcasts updates to all connected WebSocket clients

## Architecture

### Design Decisions

**No Database**: This lightweight application uses in-memory storage because:

- No historical data requirements
- Real-time data only (last 5 minutes)
- Simpler deployment (no database setup needed)
- Faster performance (no I/O overhead)
- Sufficient for the task requirements

**HTTP Polling**: The backend polls the OzRunways endpoint every 10 seconds because:

- The source doesn't provide WebSocket
- Polling interval balances freshness vs. server load
- Simple and reliable approach

**In-Memory Storage**: Aircraft data stored in a Map structure:

- O(1) lookup performance
- Automatic cleanup of stale data (>1 hour old)
- No external dependencies

**WebSocket Broadcasting**: Real-time updates sent to all connected clients:

- Low latency updates
- Efficient one-to-many broadcasting
- Automatic reconnection handling

## Project Structure

```
src/
├── app.js                 # Express application setup
├── server.js              # Server entry point
├── config/
│   └── database.js        # (Not used - kept for reference)
├── services/
│   ├── ozrunways.service.js    # Data fetcher from tx.ozrunways.com
│   ├── aircraft.service.js     # In-memory aircraft storage
│   └── websocket.service.js    # WebSocket server
├── controllers/
│   └── aircraft.controller.js  # API route handlers
├── routes/
│   └── aircraft.routes.js      # API routes
└── utils/
    └── logger.js               # Winston logger
```

## Environment Variables

| Variable                   | Description           | Default       | Production Example                |
| -------------------------- | --------------------- | ------------- | --------------------------------- |
| `NODE_ENV`                 | Environment mode      | `development` | `production`                      |
| `PORT`                     | Server port           | `3001`        | `3003`                            |
| `OZRUNWAYS_URL`            | Data source endpoint  | Required      | `https://tx.ozrunways.com/tx/geo` |
| `OZRUNWAYS_FETCH_INTERVAL` | Polling interval (ms) | `10000`       | `10000`                           |
| `CORS_ORIGIN`              | Allowed CORS origins  | `*`           | `http://103.193.179.213:3004`     |
| `LOG_LEVEL`                | Logging level         | `info`        | `info`                            |

## Testing

### Test Health Endpoint

```bash
curl http://localhost:3001/api/health
```

### Test Aircraft Endpoint

```bash
curl http://localhost:3001/api/aircraft
```

### Test WebSocket

Use `wscat`:

```bash
npm install -g wscat
wscat -c ws://localhost:3001
```

## Logging

The backend uses Winston for structured logging. Logs include:

- Server startup/shutdown
- Data fetch operations
- WebSocket connections
- Errors and warnings

Log level can be configured via `LOG_LEVEL` environment variable.

## Error Handling

- Automatic reconnection for OzRunways data fetcher
- Graceful error handling for API endpoints
- WebSocket connection error recovery
- Stale data cleanup (removes aircraft older than 1 hour)

## Performance

- In-memory storage: O(1) lookups
- Efficient data processing: Only processes new/updated aircraft
- WebSocket broadcasting: Single message to all clients
- Automatic cleanup: Removes stale data periodically

## Deployment

### Production Server

The backend is deployed on a Linux server using PM2 for process management:

- **Server:** 103.193.179.213:2222
- **Port:** 3003
- **Process Manager:** PM2
- **Status:** Running and accessible at http://103.193.179.213:3003

### Deployment Commands

```bash
# Start with PM2
pm2 start src/server.js --name aircraft-tracker-backend

# Save PM2 configuration
pm2 save

# View logs
pm2 logs aircraft-tracker-backend

# Restart
pm2 restart aircraft-tracker-backend
```

## License

MIT
