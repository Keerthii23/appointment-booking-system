import { useState } from 'react';
import Button from '../components/common/Button.jsx';
import Card from '../components/common/Card.jsx';
import { loginAccount, saveSession } from '../services/api.js';
import '../styles/AuthForm.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function LoginPage({ onAuthenticated }) {
  const [formData, setFormData] = useState({ email: '', password: '', rememberMe: false });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    setSubmitError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!formData.email.trim()) nextErrors.email = 'Email address is required.';
    else if (!EMAIL_REGEX.test(formData.email.trim())) nextErrors.email = 'Please enter a valid email address.';
    if (!formData.password) nextErrors.password = 'Password is required.';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitError('');
    setSubmitting(true);
    try {
      const response = await loginAccount({ email: formData.email.trim(), password: formData.password });
      saveSession(response.data, formData.rememberMe);
      onAuthenticated?.(response.data);
      window.location.hash = response.data.user?.role === 'admin' ? '#admin' : '#dashboard';
    } catch (error) {
      setSubmitError(error.message || 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-section">
      <Card className="auth-card">
        <div className="auth-header">
          <h1>Welcome Back</h1>
          <p>Sign in to view and manage your appointments.</p>
        </div>
        {submitError && <div className="form-error" role="alert">{submitError}</div>}
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="login-email">Email Address</label>
            <input id="login-email" name="email" type="email" placeholder="you@example.com" value={formData.email} onChange={handleChange} aria-invalid={Boolean(errors.email)} />
            {errors.email && <span className="form-error" role="alert">{errors.email}</span>}
          </div>
          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <div className="password-field">
              <input id="login-password" name="password" type={showPassword ? 'text' : 'password'} placeholder="Enter your password" value={formData.password} onChange={handleChange} aria-invalid={Boolean(errors.password)} />
              <button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button>
            </div>
            {errors.password && <span className="form-error" role="alert">{errors.password}</span>}
          </div>
          <div className="form-options-row">
            <label className="checkbox-label" htmlFor="rememberMe">
              <input id="rememberMe" name="rememberMe" type="checkbox" checked={formData.rememberMe} onChange={handleChange} />
              <span>Remember me</span>
            </label>
          </div>
          <Button type="submit" variant="primary" className="auth-submit" disabled={submitting}>{submitting ? 'Signing in...' : 'Login'}</Button>
        </form>
        <p className="auth-footer-text">Don&apos;t have an account? <a href="#register">Register here</a></p>
      </Card>
    </section>
  );
}

export default LoginPage;
