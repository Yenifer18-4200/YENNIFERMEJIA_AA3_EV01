/** Common structure of the internal pages: sidebar on the left and the active page on the right. */
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';

export default function MainLayout() {
  return (
    <div className="app-shell">
      <Sidebar />
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
