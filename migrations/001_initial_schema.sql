-- Aircraft positions table
CREATE TABLE IF NOT EXISTS aircraft_positions (
    id SERIAL PRIMARY KEY,
    callsign VARCHAR(10) NOT NULL UNIQUE,
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    altitude INTEGER,
    heading INTEGER CHECK (heading >= 0 AND heading < 360),
    speed INTEGER CHECK (speed >= 0),
    vertical_rate INTEGER,
    last_updated TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_aircraft_callsign ON aircraft_positions(callsign);
CREATE INDEX IF NOT EXISTS idx_last_updated ON aircraft_positions(last_updated);

CREATE TABLE IF NOT EXISTS aircraft_metadata (
    id SERIAL PRIMARY KEY,
    callsign VARCHAR(10) UNIQUE NOT NULL,
    aircraft_type VARCHAR(50),
    registration VARCHAR(20),
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS system_logs (
    id SERIAL PRIMARY KEY,
    level VARCHAR(10) NOT NULL,
    service VARCHAR(50),
    message TEXT NOT NULL,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_logs_created ON system_logs(created_at);
