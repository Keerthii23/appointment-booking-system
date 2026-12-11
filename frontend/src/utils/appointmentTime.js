const TIME_24_HOUR_REGEX = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

/**
 * Format a backend wall-clock time without interpreting it in the browser's timezone.
 * Appointment times are local schedule values, not UTC timestamps.
 */
export const formatAppointmentTime = (time) => {
  if (typeof time !== 'string' || !TIME_24_HOUR_REGEX.test(time)) return time;

  const [hours, minutes] = time.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const twelveHour = hours % 12 || 12;

  return `${String(twelveHour).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${period}`;
};
