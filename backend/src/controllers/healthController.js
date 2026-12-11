import mongoose from 'mongoose';

/**
 * Health check controller.
 * Returns basic service status and current server timestamp.
 */
export const getHealthStatus = (_req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Appointment Booking System API is running',
    timestamp: new Date().toISOString(),
  });
};

/**
 * Readiness probe for orchestrators and deployment health checks.
 * A process is ready to serve requests only after MongoDB is connected.
 */
export const getReadinessStatus = (_req, res) => {
  const databaseReady = mongoose.connection.readyState === 1;
  return res.status(databaseReady ? 200 : 503).json({
    status: databaseReady ? 'ready' : 'not_ready',
    checks: {
      database: databaseReady ? 'connected' : 'disconnected',
    },
    timestamp: new Date().toISOString(),
  });
};
