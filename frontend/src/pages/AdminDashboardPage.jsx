import { useCallback, useEffect, useState, useRef } from 'react';
import Button from '../components/common/Button.jsx';
import Card from '../components/common/Card.jsx';
import { downloadAdminAppointmentsCsv, getAdminAppointmentSummary, getAdminAppointmentsPage, updateAdminAppointmentStatus } from '../services/api.js';
import { getAllowedNextStatuses } from '../utils/appointmentStatus.js';
import { getValidPage } from '../utils/pagination.js';
import { createRequestSequence } from '../utils/requestSequence.js';
import '../styles/DashboardPage.css';

const STATUSES = ['Pending', 'Confirmed', 'Completed', 'Cancelled'];

function AdminDashboardPage({ onLogout }) {
  const [appointments, setAppointments] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 0, hasNextPage: false, hasPreviousPage: false });
  const [summary, setSummary] = useState({ total: 0, active: 0, byStatus: { Pending: 0, Confirmed: 0, Completed: 0, Cancelled: 0 } });
  const appointmentsRequestRef = useRef(null);
  const summaryRequestRef = useRef(null);
  if (!appointmentsRequestRef.current) appointmentsRequestRef.current = createRequestSequence();
  if (!summaryRequestRef.current) summaryRequestRef.current = createRequestSequence();

  const loadAppointments = useCallback(async () => {
    const requestId = appointmentsRequestRef.current.next();
    setLoading(true);
    setError('');
    try {
      const response = await getAdminAppointmentsPage({ page, limit: 10, status: filter, fromDate, toDate });
      if (!appointmentsRequestRef.current.isCurrent(requestId)) return;
      const validPage = getValidPage(page, response.pagination.totalPages);
      if (validPage !== page) {
        setPage(validPage);
        return;
      }
      setAppointments(response.data);
      setPagination(response.pagination);
    } catch (requestError) {
      if (appointmentsRequestRef.current.isCurrent(requestId)) {
        setError(requestError.message || 'Unable to load appointments.');
      }
    } finally {
      if (appointmentsRequestRef.current.isCurrent(requestId)) setLoading(false);
    }
  }, [filter, fromDate, toDate, page]);

  useEffect(() => {
    loadAppointments();
    return () => appointmentsRequestRef.current.invalidate();
  }, [loadAppointments]);

  const loadSummary = useCallback(async () => {
    const requestId = summaryRequestRef.current.next();
    try {
      const data = await getAdminAppointmentSummary();
      if (summaryRequestRef.current.isCurrent(requestId)) setSummary(data);
    } catch (requestError) {
      if (summaryRequestRef.current.isCurrent(requestId)) {
        setError(requestError.message || 'Unable to load appointment summary.');
      }
    }
  }, []);

  useEffect(() => {
    loadSummary();
    return () => summaryRequestRef.current.invalidate();
  }, [loadSummary]);

  const changeStatus = async (id, status) => {
    setUpdatingId(id);
    setError('');
    try {
      await updateAdminAppointmentStatus(id, status);
      await Promise.all([loadAppointments(), loadSummary()]);
    } catch (requestError) {
      setError(requestError.message || 'Unable to update appointment.');
    } finally {
      setUpdatingId('');
    }
  };

  const exportAppointments = async () => {
    setExporting(true);
    setError('');

    try {
      await downloadAdminAppointmentsCsv({
        status: filter,
        fromDate,
        toDate
      });
    } catch (requestError) {
      setError(requestError.message || 'Unable to export appointments.');
    } finally {
      setExporting(false);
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
          <Button variant="secondary" disabled={exporting} onClick={exportAppointments}>
            {exporting ? 'Exporting...' : 'Export CSV'}
          </Button>
          <label>
            Filter by status{' '}
            <select value={filter} onChange={(event) => { setFilter(event.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </label>
          <label>From date <input type="date" value={fromDate} onChange={(event) => { setFromDate(event.target.value); setPage(1); }} /></label>
          <label>To date <input type="date" value={toDate} min={fromDate || undefined} onChange={(event) => { setToDate(event.target.value); setPage(1); }} /></label>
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
                    {appointment.customerName} Â· {appointment.email} Â· {appointment.phone}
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
                    {getAllowedNextStatuses(appointment.status).map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </div>
              </Card>
            ))}
          </div>
        )}
        {!loading && pagination.totalPages > 1 && (
          <div className="dashboard-section-header" aria-label="Admin appointment pagination">
            <span>Page {pagination.page} of {pagination.totalPages} Â· {pagination.total} appointments</span>
            <div className="dashboard-nav">
              <Button variant="secondary" disabled={!pagination.hasPreviousPage} onClick={() => setPage((current) => current - 1)}>Previous</Button>
              <Button variant="secondary" disabled={!pagination.hasNextPage} onClick={() => setPage((current) => current + 1)}>Next</Button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

export default AdminDashboardPage;

