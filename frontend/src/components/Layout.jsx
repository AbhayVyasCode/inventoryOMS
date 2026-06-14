import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import { MenuIcon } from './icons.jsx';

// Map route paths to header titles. The longest matching prefix wins so
// /orders/:id still resolves to "Orders".
const TITLES = [
  { match: (p) => p === '/', title: 'Dashboard' },
  { match: (p) => p.startsWith('/products'), title: 'Products' },
  { match: (p) => p.startsWith('/customers'), title: 'Customers' },
  { match: (p) => p.startsWith('/orders'), title: 'Orders' },
];

function titleForPath(pathname) {
  const found = TITLES.find((t) => t.match(pathname));
  return found ? found.title : 'Inventory & Order Management';
}

/**
 * Layout — application shell.
 *
 * Renders the fixed sidebar, a top header with the current page title and a
 * mobile hamburger, and the routed page via <Outlet/>. Manages the mobile
 * drawer open/close state and closes it on route change.
 */
export default function Layout() {
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const title = titleForPath(location.pathname);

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
          <h1 className="app-header__title">{title}</h1>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
