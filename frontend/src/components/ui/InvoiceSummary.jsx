/** Shows an invoice returned by GET /orders/{id}/invoice: customer, items and total (FR7). */
import { formatCurrency } from '../../utils/helpers.js';

export default function InvoiceSummary({ invoice }) {
  return (
    <div className="card shadow-sm invoice-card">
      <div className="card-body">
        <h2 className="h4 mb-4">Invoice Receipt</h2>
        <dl className="row">
          <dt className="col-sm-4">Invoice number</dt>
          <dd className="col-sm-8">#{invoice.invoice_number}</dd>

          <dt className="col-sm-4">Date</dt>
          <dd className="col-sm-8">{invoice.date}</dd>

          <dt className="col-sm-4">Customer</dt>
          <dd className="col-sm-8">{invoice.customer ? invoice.customer.name : 'Unknown'}</dd>
        </dl>

        <div className="table-responsive">
          <table className="table align-middle">
            <thead>
              <tr>
                <th>Product</th>
                <th className="text-end">Unit price</th>
                <th className="text-end">Qty</th>
                <th className="text-end">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item) => (
                <tr key={item.product_id}>
                  <td>{item.product_name}</td>
                  <td className="text-end">{formatCurrency(item.unit_price)}</td>
                  <td className="text-end">{item.quantity}</td>
                  <td className="text-end">{formatCurrency(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th colSpan={3} className="text-end">Total</th>
                <th className="text-end">{formatCurrency(invoice.total)}</th>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
