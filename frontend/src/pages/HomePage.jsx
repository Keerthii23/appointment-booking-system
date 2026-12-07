import Button from '../components/common/Button.jsx';
import Card from '../components/common/Card.jsx';
import '../styles/HomePage.css';

const SERVICES = [
  {
    id: 'medical',
    icon: '🩺',
    title: 'Medical & Health',
    description:
      'Schedule check-ups, specialist consultations, and routine health visits with ease.',
  },
  {
    id: 'consulting',
    icon: '💼',
    title: 'Business Consulting',
    description:
      'Book one-on-one strategy sessions, financial reviews, and advisory meetings.',
  },
  {
    id: 'wellness',
    icon: '✨',
    title: 'Beauty & Wellness',
    description:
      'Reserve salon, spa, fitness, and personal care appointments at your convenience.',
  },
  {
    id: 'technical',
    icon: '🛠️',
    title: 'Home & Technical',
    description:
      'Arrange maintenance, repairs, and technical support visits without phone tag.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Choose a Service',
    description: 'Browse available service categories and select what you need.',
  },
  {
    step: '02',
    title: 'Pick a Date & Time',
    description: 'View open slots and pick a time that fits your schedule.',
  },
  {
    step: '03',
    title: 'Confirm Details',
    description: 'Review your appointment summary and enter your contact info.',
  },
  {
    step: '04',
    title: 'Stay Organized',
    description: 'Receive instant confirmation and keep track of your bookings.',
  },
];

const BENEFITS = [
  {
    title: 'Easy Online Booking',
    description: 'A clean, intuitive flow that lets you schedule in under a minute.',
  },
  {
    title: 'Time-Saving Scheduling',
    description: 'Eliminate back-and-forth calls and long waiting times.',
  },
  {
    title: '24/7 Convenience',
    description: 'Book or review appointments anytime from desktop or mobile.',
  },
  {
    title: 'Organized Appointments',
    description: 'Keep all your upcoming sessions structured in one place.',
  },
];

function HomePage() {
  const scrollToServices = () => {
    const el = document.getElementById('services');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="homepage">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <span className="hero-badge">Simple &amp; Reliable Scheduling</span>
          <h1>Book Your Appointments Effortlessly</h1>
          <p className="hero-description">
            A modern appointment booking platform designed to help you discover
            services, choose convenient time slots, and stay organized—all in
            one place.
          </p>
          <div className="hero-actions">
            <Button variant="primary">Book an Appointment</Button>
            <Button variant="secondary" onClick={scrollToServices}>
              Explore Services
            </Button>
          </div>
        </div>
      </section>

      {/* Services Overview */}
      <section id="services" className="home-section">
        <div className="section-header">
          <h2>Services Overview</h2>
          <p>
            Explore the types of appointments you can schedule through our
            platform.
          </p>
        </div>
        <div className="grid-4">
          {SERVICES.map((service) => (
            <Card key={service.id} className="service-card">
              <div className="service-icon" aria-hidden="true">
                {service.icon}
              </div>
              <h3>{service.title}</h3>
              <p>{service.description}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="home-section">
        <div className="section-header">
          <h2>How It Works</h2>
          <p>Get your appointment scheduled in four simple steps.</p>
        </div>
        <div className="grid-4">
          {STEPS.map((item) => (
            <Card key={item.step} className="step-card">
              <span className="step-number">{item.step}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="home-section">
        <div className="section-header">
          <h2>Why Choose Us</h2>
          <p>Built for speed, clarity, and everyday convenience.</p>
        </div>
        <div className="grid-2">
          {BENEFITS.map((benefit) => (
            <Card key={benefit.title} className="benefit-card">
              <h3>{benefit.title}</h3>
              <p>{benefit.description}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Call-to-Action Section */}
      <section className="cta-section">
        <Card className="cta-card">
          <h2>Ready to Schedule Your Next Appointment?</h2>
          <p>
            Experience fast, organized, and stress-free booking tailored to your
            schedule.
          </p>
          <Button variant="primary">Get Started</Button>
        </Card>
      </section>
    </div>
  );
}

export default HomePage;
