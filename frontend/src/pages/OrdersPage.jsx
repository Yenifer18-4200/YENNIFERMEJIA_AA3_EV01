/** Order history and creation of new orders (FR4, FR5). */
import { useState } from 'react';
import { createOrder, filterOrdersForUser, getOrders } from '../api/ordersService.js';
import { getProducts } from '../api/productsService.js';
import { getUsers } from '../api/usersService.js';
import OrderForm from '../components/forms/OrderForm.jsx';
import PageHeader from '../components/layout/PageHeader.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Notification from '../components/ui/Notification.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useFetch from '../hooks/useFetch.js';
import { buildUserNameMap, formatCurrency } from '../utils/helpers.js';

export default function OrdersPage() {
  const { user, isAdmin } = useAuth();
  const { data, loading, error, reload } = useFetch(() =>
    Promise.all([getOrders(), getUsers(), getProducts()]),
  );
  const [notice, setNotice] = useState(null);

  const [allOrders, users, products] = data ?? [[], [], []];
  const orders = filterOrdersForUser(allOrders, user);
  const userNames = buildUserNameMap(users);

  // A customer can only place orders for their own account.
  const selectableUsers = isAdmin ? users : users.filter((item) => item.user_id === user.user_id);

  const handleCreate = async (order) => {
    try {
      const result = await createOrder(order);
      setNotice({
        type: 'success',
        message: `Order #${result.order_id} created. Total: ${formatCurrency(result.total_paid)}.`,
      });
      reload(); // Refresh the orders and the product stock.
      return true;
    } catch (err) {
      setNotice({ type: 'error', message: err.message });
      return false;
    }
  };

  const columns = [
    { key: 'order_id', header: 'ID' },
    { key: 'customer', header: 'Customer', render: (order) => userNames[order.user_id] ?? 'Unknown' },
    { key: 'date', header: 'Date' },
    { key: 'total_amount', header: 'Total', render: (order) => formatCurrency(order.total_amount) },
  ];

  return (
    <>
      <PageHeader title="Orders" />
      <Notification notice={notice} onClose={() => setNotice(null)} />
      {error && <div className="alert alert-danger">{error}</div>}

      <section>
        <h2 className="h5">New order</h2>
        {!loading && (
          <OrderForm
            users={selectableUsers}
            products={products}
            lockedUserId={isAdmin ? null : user.user_id}
            onSubmit={handleCreate}
          />
        )}
      </section>

      <DataTable
        columns={columns}
        rows={orders}
        rowKey="order_id"
        loading={loading}
        emptyMessage="There are no orders yet."
      />
    </>
  );
}
