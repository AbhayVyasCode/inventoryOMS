import { BoxIcon } from './icons.jsx';
import '../pages/features-fx.css';

/**
 * FeatureFx — bespoke, pure-CSS animated visualization for each feature card,
 * shown in place of the descriptive paragraph. Purely decorative
 * (aria-hidden); each card keeps an .sr-only description for screen readers.
 */
export default function FeatureFx({ type }) {
  switch (type) {
    case 'products':
      return <ProductsFx />;
    case 'customers':
      return <CustomersFx />;
    case 'orders':
      return <OrdersFx />;
    case 'inventory':
      return <InventoryFx />;
    case 'dashboard':
      return <DashboardFx />;
    case 'api':
      return <ApiFx />;
    default:
      return null;
  }
}

function ProductsFx() {
  return (
    <div className="feat-fx feat-fx--products" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div className="pf-row" style={{ '--i': i }} key={i}>
          <span className="pf-dot" />
          <span className="pf-line" />
          <span className="pf-price" />
          <span className="pf-stock">
            <i />
          </span>
        </div>
      ))}
      <span className="pf-sheen" />
    </div>
  );
}

function CustomersFx() {
  const Check = () => (
    <span className="cf-check">
      <svg viewBox="0 0 24 24">
        <path d="M20 6 9 17l-5-5" />
      </svg>
    </span>
  );
  return (
    <div className="feat-fx feat-fx--customers" aria-hidden="true">
      <div className="cf-row">
        <span className="cf-av cf-av--a" />
        <span className="cf-lines">
          <i />
          <i />
        </span>
        <Check />
      </div>
      <div className="cf-row">
        <span className="cf-av cf-av--b" />
        <span className="cf-lines">
          <i />
          <i />
        </span>
        <Check />
      </div>
      <div className="cf-row cf-row--dupe">
        <span className="cf-av cf-av--c" />
        <span className="cf-lines">
          <i />
          <i />
        </span>
        <span className="cf-x">✕</span>
      </div>
    </div>
  );
}

function OrdersFx() {
  return (
    <div className="feat-fx feat-fx--orders" aria-hidden="true">
      <div className="of-items">
        {[0, 1, 2].map((i) => (
          <div className="of-item" style={{ '--i': i }} key={i}>
            <span className="of-pname" />
            <span className="of-qty" />
            <span className="of-sub" />
          </div>
        ))}
      </div>
      <div className="of-total">
        <span className="of-total-label" />
        <span className="of-total-num" />
      </div>
      <div className="of-bar">
        <i />
      </div>
    </div>
  );
}

function InventoryFx() {
  return (
    <div className="feat-fx feat-fx--inventory" aria-hidden="true">
      <div className="if-ring">
        <span className="if-center">
          <BoxIcon size={26} />
        </span>
      </div>
      <span className="if-badge if-badge--out">&minus;1</span>
      <span className="if-badge if-badge--in">+1</span>
    </div>
  );
}

function DashboardFx() {
  return (
    <div className="feat-fx feat-fx--dashboard" aria-hidden="true">
      <div className="df-head">
        <span className="df-live">
          <i /> LIVE
        </span>
      </div>
      <svg className="df-spark" viewBox="0 0 100 28" preserveAspectRatio="none">
        <path d="M0 23 L17 15 L33 19 L50 7 L67 12 L84 4 L100 9" />
      </svg>
      <div className="df-bars">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span className="df-bar" style={{ '--i': i }} key={i} />
        ))}
      </div>
    </div>
  );
}

function ApiFx() {
  return (
    <div className="feat-fx feat-fx--api" aria-hidden="true">
      <div className="af-bar">
        <span className="af-dot" />
        <span className="af-dot" />
        <span className="af-dot" />
        <span className="af-addr">/api</span>
      </div>
      <div className="af-body">
        <div className="af-req">
          <span className="af-method">POST</span>
          <span className="af-path">/orders</span>
        </div>
        <div className="af-resp">
          <span className="af-status">201 Created</span>
          <span className="af-json" />
        </div>
      </div>
    </div>
  );
}
