/** Login form (FR1). The backend validates the email and the password with POST /users/login. */
import { useState } from 'react';
import { EMAIL_PATTERN } from '../../utils/helpers.js';

/**
 * @param {(credentials: { email: string, password: string }) => Promise<boolean>} onSubmit
 *   Called with valid data; it must resolve to true when the login worked.
 */
export default function LoginForm({ onSubmit }) {
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    setValues({ ...values, [event.target.name]: event.target.value });
  };

  /** Same rules as the UserLogin schema of the backend. */
  const validate = () => {
    const found = {};
    if (!EMAIL_PATTERN.test(values.email.trim())) {
      found.email = 'Enter a valid email address.';
    }
    if (values.password === '') {
      found.password = 'Enter your password.';
    }
    return found;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }
    setSubmitting(true);
    await onSubmit({ email: values.email.trim(), password: values.password });
    setSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="mb-3">
        <label htmlFor="login-email" className="form-label">
          <i className="fa-solid fa-user" /> Email
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          className={`form-control ${errors.email ? 'is-invalid' : ''}`}
          value={values.email}
          onChange={handleChange}
          placeholder="name@example.com"
        />
        <div className="invalid-feedback">{errors.email}</div>
      </div>

      <div className="mb-3">
        <label htmlFor="login-password" className="form-label">
          <i className="fa-solid fa-lock" /> Password
        </label>
        <input
          id="login-password"
          name="password"
          type="password"
          className={`form-control ${errors.password ? 'is-invalid' : ''}`}
          value={values.password}
          onChange={handleChange}
          placeholder="Enter your password"
        />
        <div className="invalid-feedback">{errors.password}</div>
      </div>

      <button type="submit" className="btn btn-primary w-100" disabled={submitting}>
        <i className="fa-solid fa-right-to-bracket" /> {submitting ? 'Signing in...' : 'Login'}
      </button>
    </form>
  );
}
