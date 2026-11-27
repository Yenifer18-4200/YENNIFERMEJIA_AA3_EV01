/** Form to create or edit a product (FR2, FR6). */
import { useState } from 'react';

/**
 * @param {'create' | 'edit'} [mode] - In "edit" mode the name is read-only (the API only changes price and stock).
 * @param {{ name: string, price: number, stock: number }} [initialValues] - Product being edited.
 * @param {(data: object) => Promise<boolean>} onSubmit - Receives valid data; resolves to true on success.
 * @param {() => void} [onCancel] - Shown only in edit mode.
 */
export default function ProductForm({ mode = 'create', initialValues, onSubmit, onCancel }) {
  const isEdit = mode === 'edit';
  const [values, setValues] = useState({
    name: initialValues?.name ?? '',
    price: initialValues?.price ?? '',
    stock: initialValues?.stock ?? '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    setValues({ ...values, [event.target.name]: event.target.value });
  };

  /** Same rules as the ProductCreate schema: price greater than 0 and stock greater than or equal to 0. */
  const validate = () => {
    const found = {};
    if (!isEdit && values.name.trim() === '') {
      found.name = 'The name is required.';
    }
    if (values.price === '' || Number(values.price) <= 0) {
      found.price = 'The price must be greater than 0.';
    }
    if (values.stock === '' || !Number.isInteger(Number(values.stock)) || Number(values.stock) < 0) {
      found.stock = 'The stock must be a whole number of 0 or more.';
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

    const data = { price: Number(values.price), stock: Number(values.stock) };
    if (!isEdit) {
      data.name = values.name.trim();
    }

    setSubmitting(true);
    const success = await onSubmit(data);
    setSubmitting(false);
    // After creating a product the form is cleared so another one can be added.
    if (success && !isEdit) {
      setValues({ name: '', price: '', stock: '' });
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="row g-3 align-items-start mb-4">
      <div className="col-md-4">
        <label htmlFor="product-name" className="form-label">Name</label>
        <input
          id="product-name"
          name="name"
          className={`form-control ${errors.name ? 'is-invalid' : ''}`}
          value={values.name}
          onChange={handleChange}
          disabled={isEdit}
        />
        <div className="invalid-feedback">{errors.name}</div>
      </div>

      <div className="col-md-3">
        <label htmlFor="product-price" className="form-label">Price</label>
        <input
          id="product-price"
          name="price"
          type="number"
          step="0.01"
          className={`form-control ${errors.price ? 'is-invalid' : ''}`}
          value={values.price}
          onChange={handleChange}
        />
        <div className="invalid-feedback">{errors.price}</div>
      </div>

      <div className="col-md-2">
        <label htmlFor="product-stock" className="form-label">Stock</label>
        <input
          id="product-stock"
          name="stock"
          type="number"
          className={`form-control ${errors.stock ? 'is-invalid' : ''}`}
          value={values.stock}
          onChange={handleChange}
        />
        <div className="invalid-feedback">{errors.stock}</div>
      </div>

      <div className="col-md-3 d-flex gap-2 form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {isEdit ? 'Save changes' : 'Add product'}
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
