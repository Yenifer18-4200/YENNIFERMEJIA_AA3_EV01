/** Shows the data of one order in invoice format (FR7). */
import { formatCurrency } from '../../utils/helpers.js';

export default function InvoiceSummary({ order, customerName }) {
  return (
    <div className="card shadow-sm invoice-card">
      <div className="card-body">
        <h2 className="h4 mb-4">Invoice Receipt</h2>
        <dl className="row mb-0">
          <dt className="col-sm-4">Invoice number</dt>
          <dd className="col-sm-8">#{order.order_id}</dd>

          <dt className="col-sm-4">Date</dt>
          <dd className="col-sm-8">{order.date}</dd>

          <dt className="col-sm-4">Customer</dt>
          <dd className="col-sm-8">{customerName}</dd>

          <dt className="col-sm-4">Total</dt>
          <dd className="col-sm-8 fw-bold">{formatCurrency(order.total_amount)}</dd>
        </dl>
      </div>
    </div>
  );
}
