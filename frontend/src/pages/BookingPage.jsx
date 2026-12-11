import { useState, useEffect } from 'react';
import AppointmentCalendar from '../components/booking/AppointmentCalendar.jsx';
import AvailableTimeSlots from '../components/booking/AvailableTimeSlots.jsx';
import Button from '../components/common/Button.jsx';
import Card from '../components/common/Card.jsx';
import { createAppointment } from '../services/api.js';
import { SERVICES_DATA } from '../data/servicesData.js';
import { validateBookingForm } from '../utils/bookingValidation.js';
import '../styles/BookingPage.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,15}$/;

function BookingPage({ initialServiceId = '', user }) {
  const [selectedServiceId, setSelectedServiceId] = useState(
    () =>
      SERVICES_DATA.find((s) => s.id === initialServiceId)?.id ||
      SERVICES_DATA[0]?.id ||
      ''
  );
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);
  const [customer, setCustomer] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  useEffect(() => {
    if (
      initialServiceId &&
      SERVICES_DATA.some((s) => s.id === initialServiceId)
    ) {
      setSelectedServiceId(initialServiceId);
    }
  }, [initialServiceId]);

  const selectedService = SERVICES_DATA.find(
    (item) => item.id === selectedServiceId
  );

  const handleCustomerChange = (event) => {
    const { name, value } = event.target;
    setCustomer((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleDateSelect = (date) => {
    setSelectedDate(date);
    if (errors.date) {
      setErrors((prev) => ({ ...prev, date: '' }));
    }
  };

  const handleTimeSelect = (time) => {
    setSelectedTime(time);
    if (time && errors.time) {
      setErrors((prev) => ({ ...prev, time: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};

    if (!selectedService) {
      nextErrors.service = 'Please select a service.';
    }
    if (!selectedDate) {
      nextErrors.date = 'Please select an appointment date.';
    }
    if (!selectedTime) {
      nextErrors.time = 'Please select an available time slot.';
    }
    if (!customer.fullName.trim()) {
      nextErrors.fullName = 'Full name is required.';
    }
    if (!customer.email.trim()) {
      nextErrors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(customer.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!customer.phone.trim()) {
      nextErrors.phone = 'Phone number is required.';
    } else if (!PHONE_REGEX.test(customer.phone.trim())) {
      nextErrors.phone = 'Please enter a valid phone number.';
    }

    return nextErrors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const validationErrors = validateBookingForm({
      selectedService,
      selectedDate,
      selectedTime,
      customer,
    });

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSubmitError('');
    setIsSubmitting(true);

    const formattedDate = [selectedDate.getFullYear(), String(selectedDate.getMonth() + 1).padStart(2, '0'), String(selectedDate.getDate()).padStart(2, '0')].join('-');
    const timeParts = selectedTime.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    const appointmentTime = timeParts
      ? `${String((Number(timeParts[1]) % 12) + (timeParts[3].toUpperCase() === 'PM' ? 12 : 0)).padStart(2, '0')}:${timeParts[2]}`
      : selectedTime;

    try {
      const response = await createAppointment({
        serviceId: selectedService.id,
        serviceName: selectedService.name,
        appointmentDate: formattedDate,
        appointmentTime,
      });

      const saved = response?.data || {};
      setConfirmedBooking({
        referenceId: saved._id || saved.id || 'Pending Reference',
        service: selectedService,
        date: selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
        time: selectedTime,
        customer: {
          fullName: customer.fullName.trim(),
          email: customer.email.trim(),
          phone: customer.phone.trim(),
        },
      });
    } catch (error) {
      setSubmitError(
        error.message || 'Unable to submit booking. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setConfirmedBooking(null);
    setSelectedDate(null);
    setSelectedTime(null);
    setCustomer({ fullName: user?.fullName || '', email: user?.email || '', phone: user?.phone || '' });
    setErrors({});
    setSubmitError('');
  };

  if (confirmedBooking) {
    return (
      <section className="booking-confirmation-section">
        <Card className="booking-confirmation-card">
          <span className="confirmation-badge">Booking Confirmed</span>
          <h1>Your Appointment Is Scheduled</h1>
          <p>
            Thank you, <strong>{confirmedBooking.customer.fullName}</strong>.
            Your appointment has been booked:
          </p>

          <div className="confirmation-details">
            <div className="summary-row">
              <span>Service</span>
              <strong>{confirmedBooking.referenceId}</strong>
            </div>
            <div className="summary-row">
              <span>Service</span>
              <strong>{confirmedBooking.service.name}</strong>
            </div>
            <div className="summary-row">
              <span>Date</span>
              <strong>{confirmedBooking.date}</strong>
            </div>
            <div className="summary-row">
              <span>Time</span>
              <strong>{confirmedBooking.time}</strong>
            </div>
            <div className="summary-row">
              <span>Duration &amp; Price</span>
              <strong>
                {confirmedBooking.service.duration} &middot;{' '}
                {confirmedBooking.service.price}
              </strong>
            </div>
            <div className="summary-row">
              <span>Email</span>
              <strong>{confirmedBooking.customer.email}</strong>
            </div>
            <div className="summary-row">
              <span>Phone</span>
              <strong>{confirmedBooking.customer.phone}</strong>
            </div>
          </div>

          <div className="confirmation-actions">
            <a href="#dashboard" className="back-link">
              <Button variant="primary">Go to Dashboard</Button>
            </a>
            <a href="#top" className="back-link">
              <Button variant="secondary">Return to Home</Button>
            </a>
            <Button variant="secondary" onClick={handleReset}>
              Book Another Appointment
            </Button>
            <a href="#services" className="back-link">
              <Button variant="secondary">Back to Services</Button>
            </a>
          </div>
        </Card>
      </section>
    );
  }

  const formattedSummaryDate = selectedDate
    ? selectedDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Not selected';

  return (
    <div className="booking-page">
      <div className="booking-header">
        <h1>Book an Appointment</h1>
        <p>
          Choose a service, pick a date and time slot, and enter your contact
          details.
        </p>
      </div>

      <form className="booking-layout" onSubmit={handleSubmit} noValidate>
        <div className="booking-main">
          {/* 1. Service Selection */}
          <Card className="booking-step-card">
            <h2>1. Select Service</h2>
            <div className="form-group">
              <label htmlFor="booking-service">Service</label>
              <select
                id="booking-service"
                value={selectedServiceId}
                onChange={(e) => {
                  setSelectedServiceId(e.target.value);
                  if (errors.service) {
                    setErrors((prev) => ({ ...prev, service: '' }));
                  }
                }}
              >
                {SERVICES_DATA.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name} ({service.duration} - {service.price})
                  </option>
                ))}
              </select>
              {errors.service && (
                <span className="form-error" role="alert">
                  {errors.service}
                </span>
              )}
            </div>
          </Card>

          {/* 2. Date & Time Selection */}
          <Card className="booking-step-card">
            <h2>2. Choose Date &amp; Time</h2>
            <div className="booking-datetime-grid">
              <div className="booking-calendar-wrap">
                <AppointmentCalendar
                  selectedDate={selectedDate}
                  onSelectDate={handleDateSelect}
                />
                {errors.date && (
                  <span className="form-error" role="alert">
                    {errors.date}
                  </span>
                )}
              </div>
              <div className="booking-slots-wrap">
                <AvailableTimeSlots
                  serviceId={selectedServiceId}
                  selectedDate={selectedDate}
                  selectedTime={selectedTime}
                  onSelectTime={handleTimeSelect}
                />
                {errors.time && (
                  <span className="form-error" role="alert">
                    {errors.time}
                  </span>
                )}
              </div>
            </div>
          </Card>

          {/* 3. Customer Details */}
          <Card className="booking-step-card">
            <h2>3. Your Details</h2>
            <div className="booking-customer-fields">
              <div className="form-group">
                <label htmlFor="booking-fullName">Full Name</label>
                <input
                  id="booking-fullName"
                  name="fullName"
                  type="text"
                  placeholder="Enter your full name"
                  value={customer.fullName}
                  readOnly
                  aria-invalid={Boolean(errors.fullName)}
                />
                {errors.fullName && (
                  <span className="form-error" role="alert">
                    {errors.fullName}
                  </span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="booking-email">Email Address</label>
                <input
                  id="booking-email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  value={customer.email}
                  readOnly
                  aria-invalid={Boolean(errors.email)}
                />
                {errors.email && (
                  <span className="form-error" role="alert">
                    {errors.email}
                  </span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="booking-phone">Phone Number</label>
                <input
                  id="booking-phone"
                  name="phone"
                  type="tel"
                  placeholder="+1 (555) 123-4567"
                  value={customer.phone}
                  readOnly
                  aria-invalid={Boolean(errors.phone)}
                />
                {errors.phone && (
                  <span className="form-error" role="alert">
                    {errors.phone}
                  </span>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* Booking Summary Sidebar */}
        <aside className="booking-summary-aside">
          <Card className="booking-summary-card">
            <h2>Booking Summary</h2>
            <div className="summary-rows">
              <div className="summary-row">
                <span>Service</span>
                <strong>{selectedService?.name || 'Not selected'}</strong>
              </div>
              <div className="summary-row">
                <span>Duration</span>
                <strong>{selectedService?.duration || '—'}</strong>
              </div>
              <div className="summary-row">
                <span>Price</span>
                <strong>{selectedService?.price || '—'}</strong>
              </div>
              <div className="summary-row">
                <span>Date</span>
                <strong>{formattedSummaryDate}</strong>
              </div>
              <div className="summary-row">
                <span>Time</span>
                <strong>{selectedTime || 'Not selected'}</strong>
              </div>
              <div className="summary-row">
                <span>Customer</span>
                <strong>{customer.fullName.trim() || '—'}</strong>
              </div>
            </div>

            {submitError && (
              <div className="booking-submit-error" role="alert">
                {submitError}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting}
              className="booking-submit-btn"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Booking'}
            </Button>
          </Card>
        </aside>
      </form>
    </div>
  );
}

export default BookingPage;
