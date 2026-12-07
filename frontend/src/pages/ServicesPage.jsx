import ServiceCard from '../components/services/ServiceCard.jsx';
import { SERVICES_DATA } from '../data/servicesData.js';
import '../styles/ServicesPage.css';

function ServicesPage() {
  const handleViewDetails = (serviceId) => {
    window.location.hash = `#service/${serviceId}`;
  };

  return (
    <div className="services-page">
      <section className="services-header">
        <h1>Available Services</h1>
        <p>
          Browse our appointment services below. Select any service to view full
          details and get started with your booking.
        </p>
      </section>

      <section className="services-grid" aria-label="Service listing">
        {SERVICES_DATA.map((service) => (
          <ServiceCard
            key={service.id}
            service={service}
            onViewDetails={handleViewDetails}
          />
        ))}
      </section>
    </div>
  );
}

export default ServicesPage;
