/** Invoice page: choose an order and see its invoice, loaded from the API (FR7). */
import { useState } from 'react';
import { filterOrdersForUser, getInvoice, getOrders } from '../api/ordersService.js';
import { getUsers } from '../api/usersService.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import InvoiceSummary from '../components/ui/InvoiceSummary.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useFetch from '../hooks/useFetch.js';
import { buildUserNameMap, formatCurrency } from '../utils/helpers.js';

export default function InvoicePage() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch(() => Promise.all([getOrders(), getUsers()]));
  const [selectedId, setSelectedId] = useState('');

  // The invoice is requested again every time another order is selected.
  const {
    data: invoice,
    loading: invoiceLoading,
    error: invoiceError,
  } = useFetch(() => (selectedId ? getInvoice(selectedId) : Promise.resolve(null)), [selectedId]);

  const [allOrders, users] = data ?? [[], []];
  const orders = filterOrdersForUser(allOrders, user);
  const userNames = buildUserNameMap(users);

  return (
    <>
      <PageHeader title="Invoice">
        {invoice && (
          <button type="button" className="btn btn-outline-primary no-print" onClick={() => window.print()}>
            <i className="fa-solid fa-print" /> Print
          </button>
        )}
      </PageHeader>
      {(error || invoiceError) && <div className="alert alert-danger">{error || invoiceError}</div>}

      <div className="mb-4 no-print" style={{ maxWidth: 480 }}>
        <label htmlFor="invoice-order" className="form-label">Order</label>
        <select
          id="invoice-order"
          className="form-select"
          value={selectedId}
          disabled={loading}
          onChange={(event) => setSelectedId(event.target.value)}
        >
          <option value="">Select an order...</option>
          {orders.map((order) => (
            <option key={order.order_id} value={order.order_id}>
              #{order.order_id} - {userNames[order.user_id] ?? 'Unknown'} - {formatCurrency(order.total_amount)}
            </option>
          ))}
        </select>
      </div>

      {selectedId && invoiceLoading && <p className="text-muted">Loading invoice...</p>}
      {selectedId && !invoiceLoading && invoice && <InvoiceSummary invoice={invoice} />}
      {!selectedId && <p className="text-muted">Select an order to see its invoice.</p>}
    </>
  );
}
