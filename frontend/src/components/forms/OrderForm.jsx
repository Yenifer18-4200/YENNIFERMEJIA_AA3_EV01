/** Form to create an order (FR4, FR5): customer, product and quantity. */
import { useState } from 'react';

/**
 * @param {Array} users - Users that can be selected (customers only get themselves).
 * @param {Array} products - Available products.
 * @param {(order: { user_id: number, product_id: number, quantity: number }) => Promise<boolean>} onSubmit
 *   Receives valid data; resolves to true when the order was created.
 * @param {number | null} [lockedUserId] - When set, the customer cannot be changed.
 */
export default function OrderForm({ users, products, onSubmit, lockedUserId = null }) {
  const [values, setValues] = useState({
    user_id: lockedUserId ? String(lockedUserId) : '',
    product_id: '',
    quantity: '1',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    setValues({ ...values, [event.target.name]: event.target.value });
  };

  /** Validates the data and checks the requested quantity against the product stock. */
  const validate = () => {
    const found = {};
    if (values.user_id === '') {
      found.user_id = 'Select a customer.';
    }
    const product = products.find((item) => String(item.product_id) === values.product_id);
    if (!product) {
      found.product_id = 'Select a product.';
    }
    const quantity = Number(values.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      found.quantity = 'The quantity must be a whole number greater than 0.';
    } else if (product && quantity > product.stock) {
      found.quantity = `Only ${product.stock} units are available.`;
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
    const success = await onSubmit({
      user_id: Number(values.user_id),
      product_id: Number(values.product_id),
      quantity: Number(values.quantity),
    });
    setSubmitting(false);
    if (success) {
      setValues({ ...values, product_id: '', quantity: '1' });
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="row g-3 align-items-start mb-4">
      <div className="col-md-3">
        <label htmlFor="order-user" className="form-label">Customer</label>
        <select
          id="order-user"
          name="user_id"
          className={`form-select ${errors.user_id ? 'is-invalid' : ''}`}
          value={values.user_id}
          onChange={handleChange}
          disabled={lockedUserId !== null}
        >
          <option value="">Select...</option>
          {users.map((user) => (
            <option key={user.user_id} value={user.user_id}>
              {user.name}
            </option>
          ))}
        </select>
        <div className="invalid-feedback">{errors.user_id}</div>
      </div>

      <div className="col-md-4">
        <label htmlFor="order-product" className="form-label">Product</label>
        <select
          id="order-product"
          name="product_id"
          className={`form-select ${errors.product_id ? 'is-invalid' : ''}`}
          value={values.product_id}
          onChange={handleChange}
        >
          <option value="">Select...</option>
          {products.map((product) => (
            <option key={product.product_id} value={product.product_id} disabled={product.stock === 0}>
              {product.name} (stock: {product.stock})
            </option>
          ))}
        </select>
        <div className="invalid-feedback">{errors.product_id}</div>
      </div>

      <div className="col-md-2">
        <label htmlFor="order-quantity" className="form-label">Quantity</label>
        <input
          id="order-quantity"
          name="quantity"
          type="number"
          className={`form-control ${errors.quantity ? 'is-invalid' : ''}`}
          value={values.quantity}
          onChange={handleChange}
        />
        <div className="invalid-feedback">{errors.quantity}</div>
      </div>

      <div className="col-md-3 form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Processing...' : 'Place order'}
        </button>
      </div>
    </form>
  );
}
