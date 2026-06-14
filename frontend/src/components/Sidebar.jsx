import { NavLink } from 'react-router-dom';
import {
  DashboardIcon,
  ProductsIcon,
  CustomersIcon,
  OrdersIcon,
  BoxIcon,
  CloseIcon,
} from './icons.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: DashboardIcon, end: true },
  { to: '/products', label: 'Products', icon: ProductsIcon },
  { to: '/customers', label: 'Customers', icon: CustomersIcon },
  { to: '/orders', label: 'Orders', icon: OrdersIcon },
];

/**
 * Sidebar — brand + primary navigation.
 *
 * On mobile it becomes an off-canvas drawer controlled by `open`; selecting a
 * link calls `onNavigate` so the parent can close the drawer.
 *
 * @param {boolean} open
 * @param {() => void} onClose
 * @param {() => void} onNavigate
 */
export default function Sidebar({ open, onClose, onNavigate }) {
  return (
    <aside className={`sidebar ${open ? 'sidebar--open' : ''}`}>
      <div className="sidebar__brand">
        <span className="sidebar__brand-logo" aria-hidden="true">
          <BoxIcon size={22} />
        </span>
        <span className="sidebar__brand-text">
          Inventory<span className="sidebar__brand-accent">OMS</span>
        </span>
        <button
          type="button"
          className="sidebar__close"
          aria-label="Close menu"
          onClick={onClose}
        >
          <CloseIcon size={20} />
        </button>
      </div>

      <nav className="sidebar__nav" aria-label="Primary">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`
            }
          >
            <span className="sidebar__link-icon">
              <Icon size={20} />
            </span>
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar__footer">
        <span className="sidebar__footer-text">Inventory &amp; Orders</span>
        <span className="sidebar__footer-sub">v1.0.0</span>
      </div>
    </aside>
  );
}

export { NAV_ITEMS };
