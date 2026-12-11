import { useState } from 'react';
import '../../styles/AppointmentCalendar.css';
import { isSelectableAppointmentDate } from '../../utils/appointmentDate.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const toStartOfDay = (date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const isSameDay = (a, b) =>
  Boolean(a && b) &&
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

function AppointmentCalendar({ selectedDate = null, onSelectDate }) {
  const today = toStartOfDay(new Date());
  const initialDate = selectedDate ? toStartOfDay(new Date(selectedDate)) : today;

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((prev) => prev - 1);
    } else {
      setViewMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((prev) => prev + 1);
    } else {
      setViewMonth((prev) => prev + 1);
    }
  };

  const handleDateClick = (day) => {
    const clickedDate = new Date(viewYear, viewMonth, day);
    if (!isSelectableAppointmentDate(clickedDate, today)) {
      return;
    }
    if (onSelectDate) {
      onSelectDate(clickedDate);
    }
  };

  const normalizedSelected = selectedDate
    ? toStartOfDay(new Date(selectedDate))
    : null;

  const cells = [];
  for (let i = 0; i < firstDayOfMonth; i += 1) {
    cells.push(<div key={`empty-${i}`} className="calendar-cell is-empty" />);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const cellDate = new Date(viewYear, viewMonth, day);
    const isPast = cellDate < today;
    const isSunday = cellDate.getDay() === 0;
    const isUnavailable = !isSelectableAppointmentDate(cellDate, today);
    const isToday = isSameDay(cellDate, today);
    const isSelected = isSameDay(cellDate, normalizedSelected);

    const classNames = ['calendar-day'];
    if (isPast) classNames.push('is-past');
    if (isSunday) classNames.push('is-unavailable');
    if (isToday) classNames.push('is-today');
    if (isSelected) classNames.push('is-selected');

    cells.push(
      <button
        key={day}
        type="button"
        className={classNames.join(' ')}
        disabled={isUnavailable}
        aria-pressed={isSelected}
        aria-label={`${MONTHS[viewMonth]} ${day}, ${viewYear}${
          isToday ? ' (Today)' : '',
          isSunday ? ' (Unavailable: closed on Sundays)' : ''
        }`}
        onClick={() => handleDateClick(day)}
      >
        {day}
      </button>
    );
  }

  return (
    <div className="appointment-calendar" role="region" aria-label="Appointment Calendar">
      <div className="calendar-header">
        <button
          type="button"
          className="calendar-nav-btn"
          onClick={handlePrevMonth}
          aria-label="Previous month"
        >
          &lsaquo;
        </button>
        <h3 className="calendar-month-label">
          {MONTHS[viewMonth]} {viewYear}
        </h3>
        <button
          type="button"
          className="calendar-nav-btn"
          onClick={handleNextMonth}
          aria-label="Next month"
        >
          &rsaquo;
        </button>
      </div>

      <div className="calendar-weekdays" aria-hidden="true">
        {WEEKDAYS.map((day) => (
          <div key={day} className="calendar-weekday">
            {day}
          </div>
        ))}
      </div>

      <div className="calendar-grid">{cells}</div>
    </div>
  );
}

export default AppointmentCalendar;
