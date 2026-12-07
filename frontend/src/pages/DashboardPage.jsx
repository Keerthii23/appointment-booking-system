import Button from '../components/common/Button.jsx';
import Card from '../components/common/Card.jsx';
import '../styles/DashboardPage.css';

const SUMMARY_STATS = [
  { id: 'total', label: 'Total Appointments', value: 12 },
  { id: 'upcoming', label: 'Upcoming Appointments', value: 3 },
  { id: 'completed', label: 'Completed Appointments', value: 8 },
  { id: 'cancelled', label: 'Cancelled Appointments', value: 1 },
];

const UPCOMING_APPOINTMENTS = [
  {
    id: 'apt-101',
    service: 'General Health Check-up',
    provider: 'Dr. Sarah Jenkins',
    date: 'Dec 12, 2026',
    time: '10:30 AM',
    status: 'Confirmed',
  },
  {
    id: 'apt-102',
    service: 'Business Strategy Consultation',
    provider: 'Alex Rivera',
    date: 'Dec 15, 2026',
    time: '02:00 PM',
    status: 'Confirmed',
  },
  {
    id: 'apt-103',
    service: 'Wellness & Spa Session',
    provider: 'Maya Lin',
    date: 'Dec 19, 2026',
    time: '11:15 AM',
    status: 'Pending',
  },
];

const RECENT_HISTORY = [
  {
    id: 'apt-098',
    service: 'Dental Consultation',
    provider: 'Dr. Kevin Patel',
    date: 'Nov 28, 2026',
    time: '09:00 AM',
    status: 'Completed',
  },
  {
    id: 'apt-095',
    service: 'Home Technical Inspection',
    provider: 'Jordan Brooks',
    date: 'Nov 18, 2026',
    time: '03:30 PM',
    status: 'Completed',
  },
  {
    id: 'apt-091',
    service: 'Financial Planning Review',
    provider: 'Elena Gomez',
    date: 'Nov 05, 2026',
    time: '01:00 PM',
    status: 'Cancelled',
  },
];

function DashboardPage() {
  return (
    <div className="dashboard">
      {/* Welcome & Quick Navigation */}
      <section className="dashboard-welcome">
        <div className="dashboard-welcome-text">
          <h1>Welcome back, User!</h1>
          <p>
            Here is an overview of your upcoming schedule and recent
            appointments.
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
        </nav>
      </section>

      {/* Summary Cards */}
      <section className="dashboard-summary" aria-label="Appointment summary">
        <div className="summary-grid">
          {SUMMARY_STATS.map((stat) => (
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
          <Button variant="primary">Book New Appointment</Button>
        </div>
        <div className="appointments-list">
          {UPCOMING_APPOINTMENTS.map((apt) => (
            <Card key={apt.id} className="appointment-card">
              <div className="appointment-info">
                <h3>{apt.service}</h3>
                <p className="appointment-meta">
                  With {apt.provider} &middot; {apt.date} at {apt.time}
                </p>
              </div>
              <span
                className={`status-badge status-${apt.status.toLowerCase()}`}
              >
                {apt.status}
              </span>
            </Card>
          ))}
        </div>
      </section>

      {/* Recent Appointment History */}
      <section id="recent-history" className="dashboard-section">
        <div className="dashboard-section-header">
          <h2>Recent Appointment History</h2>
        </div>
        <div className="appointments-list">
          {RECENT_HISTORY.map((apt) => (
            <Card key={apt.id} className="appointment-card">
              <div className="appointment-info">
                <h3>{apt.service}</h3>
                <p className="appointment-meta">
                  With {apt.provider} &middot; {apt.date} at {apt.time}
                </p>
              </div>
              <span
                className={`status-badge status-${apt.status.toLowerCase()}`}
              >
                {apt.status}
              </span>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}

export default DashboardPage;
