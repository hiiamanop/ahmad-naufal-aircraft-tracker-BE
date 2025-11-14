const { Pool } = require('pg');
const logger = require('../utils/logger');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: parseInt(process.env.DB_POOL_MAX, 10) || 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});

pool.on('error', (err) => {
  logger.error('Unexpected database error', err);
});

pool.query('SELECT NOW()').then(() => {
  logger.info('Database connected successfully');
}).catch((err) => {
  logger.error('Database connection failed', err);
  process.exit(1);
});

module.exports = pool;
