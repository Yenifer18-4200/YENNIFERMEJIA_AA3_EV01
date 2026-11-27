/** Navigation menu of the internal pages. The active link is highlighted by NavLink. */
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

/** Menu items: route, text and Font Awesome icon. "adminOnly" items are hidden from customers. */
const MENU_ITEMS = [
  { to: '/', label: 'Home', icon: 'fa-house' },
  { to: '/dashboard', label: 'Dashboard', icon: 'fa-chart-line' },
  { to: '/products', label: 'Products', icon: 'fa-box' },
  { to: '/orders', label: 'Orders', icon: 'fa-cart-shopping' },
  { to: '/users', label: 'Users', icon: 'fa-users', adminOnly: true },
  { to: '/invoice', label: 'Invoice', icon: 'fa-file-invoice' },
];

export default function Sidebar() {
  const { user, isAdmin, logout } = useAuth();

  return (
    <aside className="sidebar">
      <h2 className="logo">Virtual Store</h2>
      <nav>
        {MENU_ITEMS.filter((item) => !item.adminOnly || isAdmin).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <i className={`fa-solid ${item.icon}`} /> {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-user">
        <small>
          {user.name} ({user.role})
        </small>
        <button type="button" className="btn btn-light btn-sm mt-2 w-100" onClick={logout}>
          <i className="fa-solid fa-right-from-bracket" /> Log out
        </button>
      </div>
    </aside>
  );
}
