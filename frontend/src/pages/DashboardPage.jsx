import { useState, useEffect, useCallback, useRef } from 'react';
import Button from '../components/common/Button.jsx';
import Card from '../components/common/Card.jsx';
import { cancelAppointment, getAppointmentsPage, getAppointmentAvailability, rescheduleAppointment } from '../services/api.js';
import { getValidPage } from '../utils/pagination.js';
import { createRequestSequence } from '../utils/requestSequence.js';
import '../styles/DashboardPage.css';

const UPCOMING_STATUSES = new Set(['Confirmed', 'Pending']);
const HISTORY_STATUSES = new Set(['Completed', 'Cancelled']);

function DashboardPage({ onLogout }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState('');
  const [editingId, setEditingId] = useState('');
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedTime, setSelectedTime] = useState('');
  const [slotLoading, setSlotLoading] = useState(false);
  const [savingReschedule, setSavingReschedule] = useState(false);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [pagination, setPagination] = useState({ page: 1, totalPages: 0, hasNextPage: false, hasPreviousPage: false });
  const appointmentsRequestRef = useRef(null);
  if (!appointmentsRequestRef.current) appointmentsRequestRef.current = createRequestSequence();

  const fetchAppointments = useCallback(async () => {
    const requestId = appointmentsRequestRef.current.next();
    setLoading(true);
    setError('');
    try {
      const response = await getAppointmentsPage({ page, limit: 10, status: statusFilter });
      if (!appointmentsRequestRef.current.isCurrent(requestId)) return;
      const validPage = getValidPage(page, response.pagination.totalPages);
      if (validPage !== page) {
        setPage(validPage);
        return;
      }
      setAppointments(response.data);
      setPagination(response.pagination);
    } catch (err) {
      if (appointmentsRequestRef.current.isCurrent(requestId)) {
        setError(err.message || 'Unable to load appointments.');
      }
    } finally {
      if (appointmentsRequestRef.current.isCurrent(requestId)) setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchAppointments();
    return () => appointmentsRequestRef.current.invalidate();
  }, [fetchAppointments]);

  const handleCancelAppointment = async (appointmentId) => {
    const confirmed = window.confirm('Are you sure you want to cancel this appointment?');
    if (!confirmed) return;
    setCancellingId(appointmentId);
    setError('');
    try {
      await cancelAppointment(appointmentId);
      await fetchAppointments();
    } catch (err) {
      setError(err.message || 'Unable to cancel this appointment.');
    } finally {
      setCancellingId('');
    }
  };

  const openReschedule = async (appointment) => {
    const appointmentId = appointment._id || appointment.id;
    setEditingId(appointmentId);
    setRescheduleDate(appointment.appointmentDate);
    setSelectedTime('');
    setAvailableSlots([]);
    setError('');
    setSlotLoading(true);
    try {
      const slots = await getAppointmentAvailability(
        appointment.serviceId,
        appointment.appointmentDate
      );
      setAvailableSlots(slots);
    } catch (err) {
      setError(err.message || 'Unable to load available times.');
    } finally {
      setSlotLoading(false);
    }
  };

  const changeRescheduleDate = async (date) => {
    setRescheduleDate(date);
    setSelectedTime('');
    setAvailableSlots([]);
    if (!date) return;
    const appointment = appointments.find(
      (item) => (item._id || item.id) === editingId
    );
    if (!appointment) return;

    setSlotLoading(true);
    try {
      const slots = await getAppointmentAvailability(appointment.serviceId, date);
      setAvailableSlots(slots);
    } catch (err) {
      setError(err.message || 'Unable to load available times.');
    } finally {
      setSlotLoading(false);
    }
  };

  const submitReschedule = async () => {
    if (!editingId || !rescheduleDate || !selectedTime) return;
    setSavingReschedule(true);
    setError('');
    try {
      await rescheduleAppointment(editingId, {
        appointmentDate: rescheduleDate,
        appointmentTime: selectedTime,
      });
      setEditingId('');
      await fetchAppointments();
    } catch (err) {
      setError(err.message || 'Unable to reschedule appointment.');
    } finally {
      setSavingReschedule(false);
    }
  };

  const upcomingAppointments = appointments.filter((apt) =>
    UPCOMING_STATUSES.has(apt.status)
  );
  const historyAppointments = appointments.filter((apt) =>
    HISTORY_STATUSES.has(apt.status)
  );

  const summaryStats = [
    { id: 'total', label: statusFilter ? 'Matching Appointments' : 'All Appointments', value: pagination.total },
    {
      id: 'upcoming',
      label: 'Upcoming on This Page',
      value: upcomingAppointments.length,
    },
    {
      id: 'completed',
      label: 'Completed on This Page',
      value: appointments.filter((apt) => apt.status === 'Completed').length,
    },
    {
      id: 'cancelled',
      label: 'Cancelled on This Page',
      value: appointments.filter((apt) => apt.status === 'Cancelled').length,
    },
  ];

  return (
    <div className="dashboard">
      {/* Welcome & Quick Navigation */}
      <section className="dashboard-welcome">
        <div className="dashboard-welcome-text">
          <h1>Appointment Dashboard</h1>
          <p>
            View upcoming appointments, review appointment history, and refresh
            the latest schedule.
          </p>
        </div>
        <nav className="dashboard-nav" aria-label="Dashboard navigation">
          <a href="#dashboard" className="dashboard-nav-link is-active">
            Overview
          </a>
          <a href="#upcoming-appointments" className="dashboard-nav-link">
            Upcoming
          </a>
          <a href="#recent-history" className="dashboard-nav-link">
            History
          </a>
          <a href="#top" className="dashboard-nav-link">
            Home
          </a>
          <Button variant="secondary" onClick={onLogout}>Sign out</Button>
          <Button
            variant="secondary"
            onClick={fetchAppointments}
            disabled={loading}
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
        </nav>
      </section>

      {error && (
        <div className="dashboard-error-banner" role="alert">
          <span>{error}</span>
          <Button variant="secondary" onClick={fetchAppointments}>
            Retry
          </Button>
        </div>
      )}

      {/* Summary Cards */}
      <section className="dashboard-summary" aria-label="Appointment summary">
        <div className="summary-grid">
          {summaryStats.map((stat) => (
            <Card key={stat.id} className="summary-card">
              <span className="summary-label">{stat.label}</span>
              <strong className="summary-value">{stat.value}</strong>
            </Card>
          ))}
        </div>
      </section>

      {/* Upcoming Appointments */}
      <section id="upcoming-appointments" className="dashboard-section">
        <div className="dashboard-section-header">
          <h2>Upcoming Appointments</h2>
          <label className="appointment-filter-label">
            Filter by status{' '}
            <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </label>
          <Button
            variant="primary"
            onClick={() => {
              window.location.hash = '#book';
            }}
          >
            Book New Appointment
          </Button>
        </div>

        {loading ? (
          <Card className="dashboard-state-card">
            <p className="dashboard-state-message">
              Loading upcoming appointments...
            </p>
          </Card>
        ) : upcomingAppointments.length === 0 ? (
          <Card className="dashboard-state-card">
            <p className="dashboard-state-message">
              No upcoming appointments found.
            </p>
          </Card>
        ) : (
          <div className="appointments-list">
            {upcomingAppointments.map((apt) => (
              <Card key={apt._id || apt.id} className="appointment-card">
                <div className="appointment-info">
                  <h3>{apt.serviceName}</h3>
                  <p className="appointment-meta">
                    {apt.customerName} &middot; {apt.appointmentDate} at{' '}
                    {apt.appointmentTime}
                  </p>
                </div>
                <div className="appointment-actions">
                  <span
                    className={`status-badge status-${(
                      apt.status || 'Confirmed'
                    ).toLowerCase()}`}
                  >
                    {apt.status || 'Confirmed'}
                  </span>
                  <Button
                    variant="secondary"
                    onClick={() => openReschedule(apt)}
                    disabled={cancellingId === (apt._id || apt.id) || savingReschedule}
                  >
                    Reschedule
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={cancellingId === (apt._id || apt.id)}
                    onClick={() => handleCancelAppointment(apt._id || apt.id)}
                  >
                    {cancellingId === (apt._id || apt.id) ? 'Cancelling...' : 'Cancel'}
                  </Button>
                </div>
                {editingId === (apt._id || apt.id) && (
                  <div className="reschedule-panel">
                    <h4>Choose a new appointment time</h4>
                    <label>
                      New date
                      <input
                        type="date"
                        value={rescheduleDate}
                        min={new Date().toISOString().slice(0, 10)}
                        onChange={(event) => changeRescheduleDate(event.target.value)}
                      />
                    </label>
                    <label>
                      Available time
                      <select
                        value={selectedTime}
                        onChange={(event) => setSelectedTime(event.target.value)}
                        disabled={slotLoading}
                      >
                        <option value="">
                          {slotLoading ? 'Loading times...' : 'Select a time'}
                        </option>
                        {availableSlots.filter((slot) => slot.available).map((slot) => (
                          <option key={slot.time} value={slot.time}>{slot.time}</option>
                        ))}
                      </select>
                    </label>
                    {!slotLoading && availableSlots.every((slot) => !slot.available) && (
                      <p>No available times for this date.</p>
                    )}
                    <div className="reschedule-actions">
                      <Button
                        variant="primary"
                        disabled={!selectedTime || slotLoading || savingReschedule}
                        onClick={submitReschedule}
                      >
                        {savingReschedule ? 'Saving...' : 'Confirm reschedule'}
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => setEditingId('')}
                        disabled={savingReschedule}
                      >
                        Close
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Appointment History */}
      <section id="recent-history" className="dashboard-section">
        <div className="dashboard-section-header">
          <h2>Appointment History</h2>
        </div>

        {loading ? (
          <Card className="dashboard-state-card">
            <p className="dashboard-state-message">
              Loading appointment history...
            </p>
          </Card>
        ) : historyAppointments.length === 0 ? (
          <Card className="dashboard-state-card">
            <p className="dashboard-state-message">
              No past appointments in history yet.
            </p>
          </Card>
        ) : (
          <div className="appointments-list">
            {historyAppointments.map((apt) => (
              <Card key={apt._id || apt.id} className="appointment-card">
                <div className="appointment-info">
                  <h3>{apt.serviceName}</h3>
                  <p className="appointment-meta">
                    {apt.customerName} &middot; {apt.appointmentDate} at{' '}
                    {apt.appointmentTime}
                  </p>
                </div>
                <span
                  className={`status-badge status-${(
                    apt.status || 'Completed'
                  ).toLowerCase()}`}
                >
                  {apt.status || 'Completed'}
                </span>
              </Card>
            ))}
          </div>
        )}
        {!loading && pagination.totalPages > 1 && (
          <div className="dashboard-section-header" aria-label="Appointment pagination">
            <span>Page {pagination.page} of {pagination.totalPages}</span>
            <div className="dashboard-nav">
              <Button variant="secondary" disabled={!pagination.hasPreviousPage} onClick={() => setPage((current) => current - 1)}>Previous</Button>
              <Button variant="secondary" disabled={!pagination.hasNextPage} onClick={() => setPage((current) => current + 1)}>Next</Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default DashboardPage;
