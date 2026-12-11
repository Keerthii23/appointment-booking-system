import { useCallback, useEffect, useState } from 'react';
import Button from '../components/common/Button.jsx';
import Card from '../components/common/Card.jsx';
import { getAdminAppointments, updateAdminAppointmentStatus } from '../services/api.js';
import '../styles/DashboardPage.css';

const STATUSES = ['Confirmed', 'Pending', 'Completed', 'Cancelled'];

function AdminDashboardPage({ onLogout }) {
  const [appointments, setAppointments] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');
  const [error, setError] = useState('');

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setAppointments(await getAdminAppointments(filter));
    } catch (requestError) {
      setError(requestError.message || 'Unable to load appointments.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { loadAppointments(); }, [loadAppointments]);

  useEffect(() => {
    let active = true;
    getAdminAppointmentSummary()
      .then((data) => { if (active) setSummary(data); })
      .catch((requestError) => { if (active) setError(requestError.message || 'Unable to load appointment summary.'); });
    return () => { active = false; };
  }, []);

  const changeStatus = async (id, status) => {
    setUpdatingId(id);
    setError('');
    try {
      await updateAdminAppointmentStatus(id, status);
      await loadAppointments();
    } catch (requestError) {
      setError(requestError.message || 'Unable to update appointment.');
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <main className="dashboard">
      <section className="dashboard-welcome">
        <div className="dashboard-welcome-text">
          <h1>Administrator Dashboard</h1>
          <p>Review customer bookings and manage appointment statuses.</p>
        </div>
        <nav className="dashboard-nav" aria-label="Administrator navigation">
          <a href="#top" className="dashboard-nav-link">Home</a>
          <Button variant="secondary" onClick={onLogout}>Sign out</Button>
        </nav>
      </section>

      {error && <div className="dashboard-error-banner" role="alert">{error}</div>}

      <section className="dashboard-summary" aria-label="Appointment summary">
        <div className="summary-grid">
          {[
            { label: 'All appointments', value: summary.total },
            { label: 'Active appointments', value: summary.active },
            { label: 'Pending', value: summary.byStatus.Pending },
            { label: 'Confirmed', value: summary.byStatus.Confirmed },
            { label: 'Completed', value: summary.byStatus.Completed },
            { label: 'Cancelled', value: summary.byStatus.Cancelled },
          ].map((item) => (
            <Card key={item.label} className="summary-card">
              <span className="summary-label">{item.label}</span>
              <strong className="summary-value">{item.value}</strong>
            </Card>
          ))}
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-header">
          <h2>All Appointments ({pagination.total ?? appointments.length})</h2>
          <label>
            Filter by status{' '}
            <select value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="">All statuses</option>
              {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </label>
        </div>

        {loading ? (
          <Card className="dashboard-state-card"><p className="dashboard-state-message">Loading appointments...</p></Card>
        ) : appointments.length === 0 ? (
          <Card className="dashboard-state-card"><p className="dashboard-state-message">No appointments match this filter.</p></Card>
        ) : (
          <div className="appointments-list">
            {appointments.map((appointment) => (
              <Card key={appointment._id} className="appointment-card">
                <div className="appointment-info">
                  <h3>{appointment.serviceName}</h3>
                  <p className="appointment-meta">
                    {appointment.customerName} · {appointment.email} · {appointment.phone}
                  </p>
                  <p className="appointment-meta">
                    {appointment.appointmentDate} at {appointment.appointmentTime}
                  </p>
                </div>
                <div className="appointment-actions">
                  <span className={`status-badge status-${appointment.status.toLowerCase()}`}>{appointment.status}</span>
                  <select
                    aria-label={`Update status for ${appointment.customerName}'s appointment`}
                    value={appointment.status}
                    disabled={updatingId === appointment._id}
                    onChange={(event) => changeStatus(appointment._id, event.target.value)}
                  >
                    {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default AdminDashboardPage;
