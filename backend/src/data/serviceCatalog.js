export const SERVICE_CATALOG = Object.freeze({
  'general-health-checkup': 'General Health Check-up',
  'dental-consultation': 'Dental Consultation',
  'business-strategy-session': 'Business Strategy Session',
  'wellness-spa-therapy': 'Wellness & Spa Therapy',
  'home-technical-inspection': 'Home Technical Inspection',
  'financial-planning-review': 'Financial Planning Review',
});

export const isValidService = (serviceId, serviceName) =>
  typeof serviceId === 'string' &&
  typeof serviceName === 'string' &&
  SERVICE_CATALOG[serviceId.trim()] === serviceName.trim();
