import { useEffect } from 'react';
import '../../styles/AvailableTimeSlots.css';

const BASE_TIME_SLOTS = [
  '09:00 AM',
  '09:45 AM',
  '10:30 AM',
  '11:15 AM',
  '01:00 PM',
  '01:45 PM',
  '02:30 PM',
  '03:15 PM',
  '04:00 PM',
];

const getSlotsForDate = (date) => {
  const dayOfWeek = date.getDay();
  if (dayOfWeek === 0) {
    return [];
  }

  const dayOfMonth = date.getDate();
  return BASE_TIME_SLOTS.map((time, index) => ({
    time,
    available: (dayOfMonth + index) % 4 !== 0,
  }));
};

const isValidDate = (value) =>
  value instanceof Date && !Number.isNaN(value.getTime());

function AvailableTimeSlots({
  selectedDate = null,
  selectedTime = null,
  onSelectTime,
}) {
  const validDate = isValidDate(selectedDate) ? selectedDate : null;
  const dateKey = validDate ? validDate.toDateString() : '';

  useEffect(() => {
    if (onSelectTime && selectedTime) {
      onSelectTime(null);
    }
    // Reset selected time whenever the selected date changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey]);

  if (!validDate) {
    return (
      <div
        className="time-slots-container"
        role="region"
        aria-label="Available Time Slots"
      >
        <h3 className="time-slots-heading">Available Time Slots</h3>
        <p className="time-slots-empty">
          Please select a date on the calendar to view available time slots.
        </p>
      </div>
    );
  }

  const slots = getSlotsForDate(validDate);
  const formattedDate = validDate.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div
      className="time-slots-container"
      role="region"
      aria-label="Available Time Slots"
    >
      <div className="time-slots-header">
        <h3 className="time-slots-heading">Available Time Slots</h3>
        <span className="time-slots-date">{formattedDate}</span>
      </div>

      {slots.length === 0 ? (
        <p className="time-slots-empty">
          No time slots are available for this date. Please choose another day.
        </p>
      ) : (
        <div className="time-slots-grid">
          {slots.map(({ time, available }) => {
            const isSelected = selectedTime === time;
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
                onClick={() => available && onSelectTime && onSelectTime(time)}
              >
                {time}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default AvailableTimeSlots;
