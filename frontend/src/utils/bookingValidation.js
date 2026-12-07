export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

export const validateBookingForm = ({
  selectedService,
  selectedDate,
  selectedTime,
  customer,
}) => {
  const errors = {};

  if (!selectedService) {
    errors.service = 'Please select a service.';
  }
  if (!selectedDate) {
    errors.date = 'Please select an appointment date.';
  }
  if (!selectedTime) {
    errors.time = 'Please select an available time slot.';
  }
  if (!customer?.fullName?.trim()) {
    errors.fullName = 'Full name is required.';
  }
  if (!customer?.email?.trim()) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(customer.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!customer?.phone?.trim()) {
    errors.phone = 'Phone number is required.';
  } else if (!PHONE_REGEX.test(customer.phone.trim())) {
    errors.phone = 'Please enter a valid phone number.';
  }

  return errors;
};
