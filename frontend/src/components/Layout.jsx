import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import {
  MenuIcon,
  DashboardIcon,
  ProductsIcon,
  CustomersIcon,
  OrdersIcon,
  CodeIcon,
} from './icons.jsx';
import ThemeToggle from './ThemeToggle.jsx';

// Interactive API docs live on the backend; honour the configured API base.
const DOCS_URL =
  (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '') +
  '/docs';

// Map route paths to a header title + icon. The longest matching prefix wins so
// /app/orders/:id still resolves to "Orders".
const SECTIONS = [
  { match: (p) => p === '/app' || p === '/app/', title: 'Dashboard', Icon: DashboardIcon },
  { match: (p) => p.startsWith('/app/products'), title: 'Products', Icon: ProductsIcon },
  { match: (p) => p.startsWith('/app/customers'), title: 'Customers', Icon: CustomersIcon },
  { match: (p) => p.startsWith('/app/orders'), title: 'Orders', Icon: OrdersIcon },
];

function sectionForPath(pathname) {
  return (
    SECTIONS.find((s) => s.match(pathname)) || {
      title: 'Inventory & Order Management',
      Icon: DashboardIcon,
    }
  );
}

/**
 * Layout — application shell.
 *
 * Renders the fixed sidebar, a sticky top header (current section icon + title,
 * a mobile hamburger and a quick link to the API docs), and the routed page via
 * <Outlet/>. Manages the mobile drawer and closes it on route change.
 */
export default function Layout() {
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { title, Icon } = sectionForPath(location.pathname);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  return (
    <div className="app-shell">
      <Sidebar
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onNavigate={() => setDrawerOpen(false)}
      />

      {/* Backdrop for the mobile drawer. */}
      {drawerOpen ? (
        <div
          className="drawer-backdrop"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      <div className="app-main">
        <header className="app-header">
          <button
            type="button"
            className="app-header__menu"
            aria-label="Open menu"
            onClick={() => setDrawerOpen(true)}
          >
            <MenuIcon size={22} />
          </button>
          <span className="app-header__icon" aria-hidden="true">
            <Icon size={19} />
          </span>
          <h1 className="app-header__title">{title}</h1>
          <div className="app-header__right">
            <ThemeToggle />
            <a
              className="app-header__link"
              href={DOCS_URL}
              target="_blank"
              rel="noreferrer"
            >
              <CodeIcon size={16} /> API Docs
            </a>
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
