function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-grid">
          <div className="footer-section">
            <h3 className="footer-brand">Appointment Booking System</h3>
            <p className="footer-description">
              A modern, reliable platform to schedule, manage, and organize your
              appointments effortlessly.
            </p>
          </div>

          <div className="footer-section">
            <h4 className="footer-heading">Quick Links</h4>
            <ul className="footer-links">
              <li>
                <a href="#top">Home</a>
              </li>
              <li>
                <a href="#services">Services</a>
              </li>
              <li>
                <a href="#login">Login</a>
              </li>
              <li>
                <a href="#register">Register</a>
              </li>
            </ul>
          </div>

          <div className="footer-section">
            <h4 className="footer-heading">Contact</h4>
            <ul className="footer-contact">
              <li>Email: support@appointmentbooking.local</li>
              <li>Phone: +1 (555) 123-4567</li>
              <li>Hours: Mon – Fri, 9:00 AM – 6:00 PM</li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>&copy; {currentYear} Appointment Booking System. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
