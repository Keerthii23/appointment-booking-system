import Button from '../components/common/Button.jsx';
import Card from '../components/common/Card.jsx';
import { SERVICES_DATA } from '../data/servicesData.js';
import '../styles/ServiceDetailsPage.css';

function ServiceDetailsPage({ serviceId }) {
  const service = SERVICES_DATA.find((item) => item.id === serviceId);

  if (!service) {
    return (
      <section className="service-details-section">
        <Card className="service-not-found-card">
          <h1>Service Not Found</h1>
          <p>
            The service you are looking for does not exist or may have been
            removed.
          </p>
          <a href="#services" className="back-link">
            <Button variant="primary">Back to Services</Button>
          </a>
        </Card>
      </section>
    );
  }

  return (
    <section className="service-details-section">
      <div className="service-details-breadcrumb">
        <a href="#services">&larr; Back to Services</a>
      </div>

      <Card className="service-details-card">
        <div className="service-details-header">
          <span className="service-category-badge">{service.category}</span>
          <h1>{service.name}</h1>
        </div>

        <p className="service-details-description">{service.description}</p>

        <div className="service-details-meta">
          <div className="meta-item">
            <span className="meta-label">Duration</span>
            <strong className="meta-value">{service.duration}</strong>
          </div>
          <div className="meta-item">
            <span className="meta-label">Price</span>
            <strong className="meta-value">{service.price}</strong>
          </div>
        </div>

        <div className="service-details-actions">
          <Button
            variant="primary"
            onClick={() => {
              window.location.hash = `#book/${service.id}`;
            }}
          >
            Book Appointment
          </Button>
          <a href="#services" className="back-link">
            <Button variant="secondary">Browse Other Services</Button>
          </a>
        </div>
      </Card>
    </section>
  );
}

export default ServiceDetailsPage;
