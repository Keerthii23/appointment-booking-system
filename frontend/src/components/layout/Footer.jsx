function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <p>&copy; {currentYear} Appointment Booking System</p>
    </footer>
  );
}

export default Footer;
