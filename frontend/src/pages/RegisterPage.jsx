import { useState } from 'react';
import Button from '../components/common/Button.jsx';
import Card from '../components/common/Card.jsx';
import { registerAccount, saveSession } from '../services/api.js';
import { PHONE_REGEX } from '../utils/registrationValidation.js';
import '../styles/AuthForm.css';

const INITIAL_FORM = { fullName: '', email: '', phone: '', password: '', confirmPassword: '' };
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[d\s()-]{7,15}$/;

function RegisterPage({ onAuthenticated }) {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    setSubmitError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!formData.fullName.trim()) nextErrors.fullName = 'Full name is required.';
    if (!formData.email.trim()) nextErrors.email = 'Email address is required.';
    else if (!EMAIL_REGEX.test(formData.email.trim())) nextErrors.email = 'Please enter a valid email address.';
    if (!formData.phone.trim()) nextErrors.phone = 'Phone number is required.';
    else if (!PHONE_REGEX.test(formData.phone.trim())) nextErrors.phone = 'Please enter a valid phone number.';
    if (!formData.password) nextErrors.password = 'Password is required.';
    else if (formData.password.length < 8) nextErrors.password = 'Password must be at least 8 characters.';
    if (!formData.confirmPassword) nextErrors.confirmPassword = 'Please confirm your password.';
    else if (formData.confirmPassword !== formData.password) nextErrors.confirmPassword = 'Passwords do not match.';

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitError('');
    setSubmitting(true);
    try {
      const response = await registerAccount({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        password: formData.password,
      });
      saveSession(response.data);
      onAuthenticated?.(response.data);
      window.location.hash = response.data.user?.role === 'admin' ? '#admin' : '#dashboard';
    } catch (error) {
      setSubmitError(error.message || 'Unable to create your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-section">
      <Card className="auth-card">
        <div className="auth-header">
          <h1>Create an Account</h1>
          <p>Register to start scheduling and managing your appointments.</p>
        </div>
        {submitError && <div className="form-error" role="alert">{submitError}</div>}
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="fullName">Full Name</label>
            <input id="fullName" name="fullName" type="text" placeholder="Enter your full name" value={formData.fullName} onChange={handleChange} aria-invalid={Boolean(errors.fullName)} />
            {errors.fullName && <span className="form-error" role="alert">{errors.fullName}</span>}
          </div>
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input id="email" name="email" type="email" placeholder="you@example.com" value={formData.email} onChange={handleChange} aria-invalid={Boolean(errors.email)} />
            {errors.email && <span className="form-error" role="alert">{errors.email}</span>}
          </div>
          <div className="form-group">
            <label htmlFor="phone">Phone Number</label>
            <input id="phone" name="phone" type="tel" placeholder="+1 (555) 123-4567" value={formData.phone} onChange={handleChange} aria-invalid={Boolean(errors.phone)} />
            {errors.phone && <span className="form-error" role="alert">{errors.phone}</span>}
          </div>
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="password-field">
              <input id="password" name="password" type={showPassword ? 'text' : 'password'} placeholder="Create a password" value={formData.password} onChange={handleChange} aria-invalid={Boolean(errors.password)} />
              <button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button>
            </div>
            {errors.password && <span className="form-error" role="alert">{errors.password}</span>}
          </div>
          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <div className="password-field">
              <input id="confirmPassword" name="confirmPassword" type={showConfirmPassword ? 'text' : 'password'} placeholder="Re-enter your password" value={formData.confirmPassword} onChange={handleChange} aria-invalid={Boolean(errors.confirmPassword)} />
              <button type="button" className="password-toggle" onClick={() => setShowConfirmPassword((value) => !value)} aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}>{showConfirmPassword ? 'Hide' : 'Show'}</button>
            </div>
            {errors.confirmPassword && <span className="form-error" role="alert">{errors.confirmPassword}</span>}
          </div>
          <Button type="submit" variant="primary" className="auth-submit" disabled={submitting}>{submitting ? 'Creating account...' : 'Register'}</Button>
        </form>
        <p className="auth-footer-text">Already have an account? <a href="#login">Login here</a></p>
      </Card>
    </section>
  );
}

export default RegisterPage;
