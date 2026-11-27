/** Dashboard: totals of products, orders and users, and the most recent orders (FR7). */
import { getOrders, filterOrdersForUser } from '../api/ordersService.js';
import { getProducts } from '../api/productsService.js';
import { getUsers } from '../api/usersService.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import StatCard from '../components/ui/StatCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useFetch from '../hooks/useFetch.js';
import { buildUserNameMap, formatCurrency } from '../utils/helpers.js';

/** Number of orders shown in the "Recent Orders" table. */
const RECENT_ORDERS = 5;

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch(() =>
    Promise.all([getProducts(), getOrders(), getUsers()]),
  );

  const [products, allOrders, users] = data ?? [[], [], []];
  const orders = filterOrdersForUser(allOrders, user);
  const userNames = buildUserNameMap(users);

  const columns = [
    { key: 'order_id', header: 'ID' },
    { key: 'customer', header: 'Customer', render: (order) => userNames[order.user_id] ?? 'Unknown' },
    { key: 'date', header: 'Date' },
    { key: 'total_amount', header: 'Total', render: (order) => formatCurrency(order.total_amount) },
  ];

  return (
    <>
      <PageHeader title="Dashboard" />
      {error && <div className="alert alert-danger">{error}</div>}

      <div className="row g-4">
        <div className="col-md-4"><StatCard title="Products" value={products.length} /></div>
        <div className="col-md-4"><StatCard title="Orders" value={orders.length} /></div>
        <div className="col-md-4"><StatCard title="Users" value={users.length} /></div>
      </div>

      <div className="mt-5">
        <h3 className="h4">Recent Orders</h3>
        <DataTable
          columns={columns}
          rows={orders.slice(0, RECENT_ORDERS)}
          rowKey="order_id"
          loading={loading}
          emptyMessage="There are no orders yet."
        />
      </div>
    </>
  );
}
