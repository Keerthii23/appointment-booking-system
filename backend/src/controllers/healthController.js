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
