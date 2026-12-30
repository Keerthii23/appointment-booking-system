import nodemailer from 'nodemailer';

export const createAppointmentEmailService = ({ transport, from }) => {
  const send = async (appointment, subject, message) => {
    if (!appointment?.email) {
      return { sent: false, reason: 'missing_email' };
    }

    await transport.sendMail({
      from,
      to: appointment.email,
      subject,
      text: message,
      html: `<main><h2>${subject}</h2><p>${message.replace(/\n/g, '<br>')}</p></main>`
    });

    return { sent: true };
  };

  return {
    sendBookingConfirmation(appointment) {
      return send(
        appointment,
        'Appointment booking confirmation',
        `Hello ${appointment.customerName},\n\nYour appointment for ${appointment.serviceName} has been booked.\nDate: ${appointment.appointmentDate}\nTime: ${appointment.appointmentTime}\nStatus: ${appointment.status}\n\nThank you.`
      );
    },

    sendStatusUpdate(appointment) {
      return send(
        appointment,
        `Appointment status updated: ${appointment.status}`,
        `Hello ${appointment.customerName},\n\nYour appointment status has been updated.\nService: ${appointment.serviceName}\nDate: ${appointment.appointmentDate}\nTime: ${appointment.appointmentTime}\nNew status: ${appointment.status}\n\nThank you.`
      );
    }
  };
};

let emailService;

const getEmailService = () => {
  if (emailService) return emailService;

  const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_USER,
    SMTP_PASS,
    SMTP_SECURE,
    EMAIL_FROM
  } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !EMAIL_FROM) {
    return null;
  }

  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: SMTP_SECURE === 'true',
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS
    }
  });

  emailService = createAppointmentEmailService({
    transport,
    from: EMAIL_FROM
  });

  return emailService;
};

const safelySend = async (method, appointment) => {
  try {
    const service = getEmailService();

    if (!service) {
      return { sent: false, reason: 'email_not_configured' };
    }

    return await service[method](appointment);
  } catch (error) {
    console.error(`Appointment email failed: ${error.message}`);
    return { sent: false, reason: 'delivery_failed' };
  }
};

export const notifyAppointmentBooked = (appointment) =>
  safelySend('sendBookingConfirmation', appointment);

export const notifyAppointmentStatusUpdated = (appointment) =>
  safelySend('sendStatusUpdate', appointment);
