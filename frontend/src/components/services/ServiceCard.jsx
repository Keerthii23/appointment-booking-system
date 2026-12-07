import Button from '../common/Button.jsx';
import Card from '../common/Card.jsx';

function ServiceCard({ service, onViewDetails }) {
  return (
    <Card className="service-listing-card">
      <div className="service-card-top">
        <span className="service-category-badge">{service.category}</span>
        <h3>{service.name}</h3>
        <p className="service-card-description">{service.description}</p>
      </div>

      <div className="service-card-footer">
        <div className="service-meta">
          <span className="service-duration">{service.duration}</span>
          <strong className="service-price">{service.price}</strong>
        </div>
        <Button
          variant="primary"
          onClick={() => onViewDetails(service.id)}
          className="service-details-btn"
        >
          View Details
        </Button>
      </div>
    </Card>
  );
}

export default ServiceCard;
