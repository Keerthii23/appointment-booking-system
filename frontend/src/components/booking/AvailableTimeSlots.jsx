import { useEffect, useState } from 'react';
import { getAppointmentAvailability } from '../../services/api.js';
import '../../styles/AvailableTimeSlots.css';

const isValidDate = (value) =>
  value instanceof Date && !Number.isNaN(value.getTime());

const toApiDate = (date) =>
  [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');

function AvailableTimeSlots({
  serviceId = '',
  selectedDate = null,
  selectedTime = null,
  onSelectTime,
}) {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const validDate = isValidDate(selectedDate) ? selectedDate : null;
  const dateKey = validDate ? toApiDate(validDate) : '';

  useEffect(() => {
    if (onSelectTime && selectedTime) onSelectTime(null);
    if (!dateKey || !serviceId) {
      setSlots([]);
      setLoading(false);
      setError('');
      return undefined;
    }

    let active = true;
    setLoading(true);
    setError('');
    getAppointmentAvailability(serviceId, dateKey)
      .then((availableSlots) => {
        if (active) setSlots(availableSlots);
      })
      .catch((requestError) => {
        if (active) {
          setSlots([]);
          setError(requestError.message || 'Unable to load available slots.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
    // Reset the chosen time and reload whenever the date or service changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey, serviceId]);

  if (!validDate) {
    return (
      <div className="time-slots-container" role="region" aria-label="Available Time Slots">
        <h3 className="time-slots-heading">Available Time Slots</h3>
        <p className="time-slots-empty">Please select a date on the calendar to view available time slots.</p>
      </div>
    );
  }

  const formattedDate = validDate.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="time-slots-container" role="region" aria-label="Available Time Slots">
      <div className="time-slots-header">
        <h3 className="time-slots-heading">Available Time Slots</h3>
        <span className="time-slots-date">{formattedDate}</span>
      </div>

      {loading ? (
        <p className="time-slots-empty" role="status">Checking live availability...</p>
      ) : error ? (
        <p className="time-slots-empty" role="alert">{error}</p>
      ) : slots.length === 0 ? (
        <p className="time-slots-empty">No time slots are available for this date. Please choose another day.</p>
      ) : (
        <div className="time-slots-grid">
          {slots.map(({ time, available }) => {
            const displayTime = new Date(`2000-01-01T${time}:00`).toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: true,
            });
            const isSelected = selectedTime === displayTime;
            const classNames = ['time-slot-btn'];
            if (!available) classNames.push('is-unavailable');
            if (isSelected) classNames.push('is-selected');

            return (
              <button
                key={time}
                type="button"
                className={classNames.join(' ')}
                disabled={!available}
                aria-pressed={isSelected}
                onClick={() => available && onSelectTime && onSelectTime(displayTime)}
              >
                {displayTime}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default AvailableTimeSlots;
