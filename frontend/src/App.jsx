import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Landing from './pages/Landing.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Products from './pages/Products.jsx';
import Customers from './pages/Customers.jsx';
import Orders from './pages/Orders.jsx';
import OrderDetail from './pages/OrderDetail.jsx';

/**
 * Root component.
 *
 * Routes:
 *   /            -> public marketing landing page (standalone, no app shell)
 *   /app         -> dashboard (rendered inside the sidebar Layout)
 *   /app/...     -> products, customers, orders (inside the Layout)
 *
 * BrowserRouter and the global ToastProvider live in main.jsx so the whole
 * tree (including the Layout) has access to them.
 */
export default function App() {
  return (
    <Routes>
      {/* Public landing page */}
      <Route path="/" element={<Landing />} />

      {/* Authenticated-style app shell */}
      <Route path="/app" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="products" element={<Products />} />
        <Route path="customers" element={<Customers />} />
        <Route path="orders" element={<Orders />} />
        <Route path="orders/:id" element={<OrderDetail />} />
      </Route>

      {/* Unknown routes fall back to the landing page. */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
