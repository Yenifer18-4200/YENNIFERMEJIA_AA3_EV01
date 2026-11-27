/** Form to register or edit a user (FR1). */
import { useState } from 'react';
import { EMAIL_PATTERN } from '../../utils/helpers.js';

/**
 * @param {'create' | 'edit'} [mode] - In "edit" mode only the name and the role can be changed (UserUpdate schema).
 * @param {{ name: string, email: string, role: string }} [initialValues] - User being edited.
 * @param {(data: object) => Promise<boolean>} onSubmit - Receives valid data; resolves to true on success.
 * @param {() => void} [onCancel] - Shown only in edit mode.
 */
export default function UserForm({ mode = 'create', initialValues, onSubmit, onCancel }) {
  const isEdit = mode === 'edit';
  const [values, setValues] = useState({
    name: initialValues?.name ?? '',
    email: initialValues?.email ?? '',
    password: '',
    role: initialValues?.role ?? 'customer',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    setValues({ ...values, [event.target.name]: event.target.value });
  };

  /** Same rules as the UserCreate and UserUpdate schemas of the backend. */
  const validate = () => {
    const found = {};
    const name = values.name.trim();
    if (name.length < 2 || name.length > 100) {
      found.name = 'The name must have between 2 and 100 characters.';
    }
    if (!isEdit) {
      if (!EMAIL_PATTERN.test(values.email.trim())) {
        found.email = 'Enter a valid email address.';
      }
      if (values.password.length < 6 || values.password.length > 100) {
        found.password = 'The password must have between 6 and 100 characters.';
      }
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

    const data = isEdit
      ? { name: values.name.trim(), role: values.role }
      : {
          name: values.name.trim(),
          email: values.email.trim(),
          password: values.password,
          role: values.role,
        };

    setSubmitting(true);
    const success = await onSubmit(data);
    setSubmitting(false);
    if (success && !isEdit) {
      setValues({ name: '', email: '', password: '', role: 'customer' });
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="row g-3 align-items-start mb-4">
      <div className="col-md-3">
        <label htmlFor={`user-name-${mode}`} className="form-label">Name</label>
        <input
          id={`user-name-${mode}`}
          name="name"
          className={`form-control ${errors.name ? 'is-invalid' : ''}`}
          value={values.name}
          onChange={handleChange}
        />
        <div className="invalid-feedback">{errors.name}</div>
      </div>

      {!isEdit && (
        <>
          <div className="col-md-3">
            <label htmlFor="user-email" className="form-label">Email</label>
            <input
              id="user-email"
              name="email"
              type="email"
              className={`form-control ${errors.email ? 'is-invalid' : ''}`}
              value={values.email}
              onChange={handleChange}
            />
            <div className="invalid-feedback">{errors.email}</div>
          </div>

          <div className="col-md-2">
            <label htmlFor="user-password" className="form-label">Password</label>
            <input
              id="user-password"
              name="password"
              type="password"
              className={`form-control ${errors.password ? 'is-invalid' : ''}`}
              value={values.password}
              onChange={handleChange}
            />
            <div className="invalid-feedback">{errors.password}</div>
          </div>
        </>
      )}

      <div className="col-md-2">
        <label htmlFor={`user-role-${mode}`} className="form-label">Role</label>
        <select
          id={`user-role-${mode}`}
          name="role"
          className="form-select"
          value={values.role}
          onChange={handleChange}
        >
          <option value="customer">Customer</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      <div className="col-md-2 d-flex gap-2 form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {isEdit ? 'Save' : 'Register'}
        </button>
        {isEdit && (
          <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
