import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BoxIcon,
  ProductsIcon,
  CustomersIcon,
  OrdersIcon,
  BarChartIcon,
  CodeIcon,
  ArrowRightIcon,
  CheckIcon,
  ZapIcon,
  ShieldIcon,
  ServerIcon,
  DatabaseIcon,
  LayersIcon,
  GithubIcon,
  MenuIcon,
  CloseIcon,
} from '../components/icons.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import FeatureFx from '../components/FeatureFx.jsx';
import StackFx from '../components/StackFx.jsx';
import './Landing.css';

/* The app shell lives under /app. */
const APP_URL = '/app';
/* Swagger docs are served by the backend; honour the configured API base. */
const DOCS_URL =
  (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '') +
  '/docs';
/* Public repository (used by the nav GitHub icon and the footer link). */
const GITHUB_URL = 'https://github.com/AbhayVyasCode/inventoryOMS';

const NAV_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#workflow', label: 'How it works' },
  { href: '#backend', label: 'Backend' },
  { href: '#tech', label: 'Tech' },
];

const FEATURES = [
  {
    icon: ProductsIcon,
    fx: 'products',
    title: 'Product Management',
    text: 'Full CRUD for your catalog — unique SKUs, pricing, descriptions and live stock levels. Add, edit or remove products in seconds.',
  },
  {
    icon: CustomersIcon,
    fx: 'customers',
    title: 'Customer Directory',
    text: 'Keep a clean customer list with validated, unique email addresses and contact details. No duplicates, ever.',
  },
  {
    icon: OrdersIcon,
    fx: 'orders',
    title: 'Order Processing',
    text: 'Build multi-item orders against real customers. The total is calculated on the server, so the numbers are always right.',
  },
  {
    icon: BoxIcon,
    fx: 'inventory',
    title: 'Automatic Inventory',
    text: 'Stock is deducted the moment an order is placed — and restored automatically if that order is cancelled.',
  },
  {
    icon: BarChartIcon,
    fx: 'dashboard',
    title: 'Live Dashboard',
    text: 'Totals, inventory value, low-stock alerts and recent activity, all summarised in a single real-time view.',
  },
  {
    icon: CodeIcon,
    fx: 'api',
    title: 'Developer-first API',
    text: 'A clean, predictable REST API with interactive Swagger documentation generated automatically.',
  },
];

const STEPS = [
  { n: 1, title: 'Add your products', text: 'Create products with a SKU, price and starting quantity.' },
  { n: 2, title: 'Add your customers', text: 'Capture customer names, emails and phone numbers.' },
  { n: 3, title: 'Create an order', text: 'Pick a customer, add line items, and let the API total it up.' },
  { n: 4, title: 'Track everything', text: 'Stock and dashboard metrics update instantly and accurately.' },
];

const RULES = [
  'Unique SKUs & emails, enforced at the database level',
  'Orders can never oversell — stock is checked atomically',
  'Order totals are always computed server-side',
  'Stock auto-deducts on order, auto-restores on cancel',
  'Prices and quantities can never go negative',
  'Correct HTTP semantics: 201, 204, 404, 409, 422',
];

const TECH = [
  { icon: ServerIcon, name: 'FastAPI', tag: 'Python backend' },
  { icon: CodeIcon, name: 'React', tag: 'Vite frontend' },
  { icon: DatabaseIcon, name: 'PostgreSQL', tag: 'Relational store' },
  { icon: BoxIcon, name: 'Docker', tag: 'Containerized' },
  { icon: LayersIcon, name: 'SQLAlchemy', tag: 'ORM layer' },
  { icon: ShieldIcon, name: 'Pydantic', tag: 'Validation' },
];

const MOCK_STATS = [
  { k: 'Products', v: '8', i: ProductsIcon },
  { k: 'Customers', v: '4', i: CustomersIcon },
  { k: 'Orders', v: '2', i: OrdersIcon },
  { k: 'Low stock', v: '3', i: BarChartIcon },
];

const MOCK_ROWS = [
  { n: 'USB-C Cable', s: 'USB-C-1M', q: 6, tone: 'warn', label: 'Low' },
  { n: 'Wireless Mouse', s: 'WM-200', q: 0, tone: 'bad', label: 'Out of stock' },
  { n: 'Notebook A5', s: 'NB-A5', q: 9, tone: 'warn', label: 'Low' },
];

/**
 * Landing — public marketing page.
 *
 * Standalone (no app shell). Uses progressive-enhancement scroll reveal that
 * respects prefers-reduced-motion and degrades gracefully when JS is absent.
 */
export default function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);

  // Scroll-reveal animations (enhancement only — content is visible without it).
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined') return;

    document.body.classList.add('lp-js-reveal');
    const els = Array.from(document.querySelectorAll('[data-reveal]'));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    els.forEach((el) => io.observe(el));

    return () => {
      io.disconnect();
      document.body.classList.remove('lp-js-reveal');
    };
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="lp" id="top">
      {/* ---- NAVBAR ---- */}
      <header className="lp-nav">
        <div className="lp-container lp-nav__inner">
          <a href="#top" className="lp-brand" onClick={closeMenu}>
            <span className="lp-brand__logo" aria-hidden="true">
              <BoxIcon size={20} />
            </span>
            <span className="lp-brand__text">
              Inventory<span className="lp-brand__accent">OMS</span>
            </span>
          </a>

          <nav className="lp-nav__links" aria-label="Primary">
            {NAV_LINKS.map((l) => (
              <a key={l.href} href={l.href} className="lp-nav__link">
                {l.label}
              </a>
            ))}
          </nav>

          <div className="lp-nav__actions">
            <a
              href={GITHUB_URL}
              className="lp-nav__icon-link"
              aria-label="GitHub repository"
              target="_blank"
              rel="noreferrer"
            >
              <GithubIcon size={20} />
            </a>
            <Link to={APP_URL} className="lp-btn lp-btn--primary lp-btn--sm">
              Open Dashboard <ArrowRightIcon size={16} />
            </Link>
          </div>

          <ThemeToggle className="theme-toggle lp-nav__toggle" />

          <button
            type="button"
            className="lp-nav__burger"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
          </button>
        </div>

        {/* Mobile dropdown */}
        <div className={`lp-mobile ${menuOpen ? 'is-open' : ''}`}>
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} className="lp-mobile__link" onClick={closeMenu}>
              {l.label}
            </a>
          ))}
          <Link to={APP_URL} className="lp-btn lp-btn--primary lp-mobile__cta" onClick={closeMenu}>
            Open Dashboard <ArrowRightIcon size={16} />
          </Link>
        </div>
      </header>

      <main>
        {/* ---- HERO ---- */}
        <section className="lp-hero">
          <div className="lp-hero__bg" aria-hidden="true" />
          <div className="lp-container lp-hero__inner">
            <div className="lp-hero__copy">
              <span className="lp-eyebrow">
                <ZapIcon size={14} /> Full-stack · Containerized · Production-ready
              </span>
              <h1 className="lp-hero__title">
                Inventory &amp; orders,{' '}
                <span className="lp-grad">under control.</span>
              </h1>
              <p className="lp-hero__sub">
                A clean, full-stack system to manage products, customers and
                orders — with automatic stock control, server-computed totals
                and a real-time dashboard. Built on FastAPI, React and PostgreSQL.
              </p>
              <div className="lp-hero__cta">
                <Link to={APP_URL} className="lp-btn lp-btn--primary lp-btn--lg">
                  Open the Dashboard <ArrowRightIcon size={18} />
                </Link>
                <a
                  href={DOCS_URL}
                  className="lp-btn lp-btn--ghost lp-btn--lg"
                  target="_blank"
                  rel="noreferrer"
                >
                  View API docs
                </a>
              </div>
            </div>

            {/* Product preview mockup */}
            <div className="lp-hero__visual" data-reveal>
              <div className="lp-hero__glow" aria-hidden="true" />
              <div className="lp-mock" role="img" aria-label="Preview of the InventoryOMS dashboard">
                <div className="lp-mock__bar">
                  <span className="lp-mock__dot" />
                  <span className="lp-mock__dot" />
                  <span className="lp-mock__dot" />
                  <span className="lp-mock__addr">inventoryoms.app/app</span>
                </div>
                <div className="lp-mock__body">
                  <div className="lp-mock__stats">
                    {MOCK_STATS.map((s, i) => (
                      <div className="lp-mock__stat" key={s.k}>
                        <span className="lp-mock__stat-icon">
                          <s.i size={15} />
                        </span>
                        <span
                          className={`lp-mock__stat-v lp-mock__stat-v--${s.v}`}
                          style={{ '--mi': i }}
                        />
                        <span className="lp-mock__stat-k">{s.k}</span>
                      </div>
                    ))}
                  </div>
                  <div className="lp-mock__panel">
                    <div className="lp-mock__panel-head">
                      <span>Low Stock Products</span>
                      <span className="lp-mock__link">View all</span>
                    </div>
                    {MOCK_ROWS.map((r) => (
                      <div className="lp-mock__row" key={r.s}>
                        <span className="lp-mock__row-name">{r.n}</span>
                        <span className="lp-mock__row-sku">{r.s}</span>
                        <span className="lp-mock__row-q">{r.q}</span>
                        <span className={`lp-pill lp-pill--${r.tone}`}>{r.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="lp-mock__toast" aria-hidden="true">
                  <span className="lp-mock__toast-ic">
                    <CheckIcon size={13} />
                  </span>
                  Order #8 placed
                </div>
              </div>
            </div>
          </div>

        </section>

        {/* ---- FEATURES ---- */}
        <section id="features" className="lp-section">
          <div className="lp-container">
            <div className="lp-head" data-reveal>
              <span className="lp-tag">Features</span>
              <h2 className="lp-h2">Everything you need to run the back office</h2>
              <p className="lp-lead">
                Four connected modules — products, customers, orders and
                inventory — working together behind one clean interface.
              </p>
            </div>
            <div className="lp-grid">
              {FEATURES.map((f, idx) => (
                <article
                  className="lp-card"
                  key={f.title}
                  data-reveal
                  style={{ '--d': `${idx * 60}ms` }}
                >
                  <span className="lp-card__icon">
                    <f.icon size={22} />
                  </span>
                  <h3 className="lp-card__title">{f.title}</h3>
                  <span className="sr-only">{f.text}</span>
                  <FeatureFx type={f.fx} />
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ---- WORKFLOW ---- */}
        <section id="workflow" className="lp-section lp-section--tint">
          <div className="lp-container">
            <div className="lp-head" data-reveal>
              <span className="lp-tag">How it works</span>
              <h2 className="lp-h2">From empty database to fulfilled order in four steps</h2>
            </div>
            <ol className="lp-steps">
              {STEPS.map((s, idx) => (
                <li
                  className="lp-step"
                  key={s.n}
                  data-reveal
                  style={{ '--d': `${idx * 70}ms`, '--si': idx }}
                >
                  <span className="lp-step__n">{s.n}</span>
                  <h3 className="lp-step__title">{s.title}</h3>
                  <p className="lp-step__text">{s.text}</p>
                </li>
              ))}
              <li className="lp-steps__fill" aria-hidden="true" />
              <li className="lp-steps__arrow" aria-hidden="true">
                <ArrowRightIcon size={14} />
              </li>
            </ol>
          </div>
        </section>

        {/* ---- BACKEND (dark) ---- */}
        <section id="backend" className="lp-section lp-section--dark">
          <div className="lp-container lp-backend">
            <div className="lp-backend__copy" data-reveal>
              <span className="lp-tag lp-tag--light">
                <ShieldIcon size={14} /> Smart by default
              </span>
              <h2 className="lp-h2 lp-h2--light">
                The business logic lives in the backend — where it belongs
              </h2>
              <p className="lp-lead lp-lead--light">
                The frontend stays simple because the API enforces every rule.
                No client can corrupt your data or oversell your stock.
              </p>
              <ul className="lp-checks">
                {RULES.map((r, i) => (
                  <li key={r} style={{ '--ci': i }}>
                    <span className="lp-check">
                      <CheckIcon size={14} />
                    </span>
                    {r}
                  </li>
                ))}
              </ul>
            </div>

            <div className="lp-backend__code" data-reveal>
              <div className="lp-code">
                <div className="lp-code__bar">
                  <span className="lp-mock__dot" />
                  <span className="lp-mock__dot" />
                  <span className="lp-mock__dot" />
                  <span className="lp-code__file">POST /orders</span>
                </div>
                <pre className="lp-code__pre">
                  <span className="lp-code__req">Request</span>
{`{
  "customer_id": 2,
  "items": [
    { "product_id": 1, "quantity": 3 }
  ]
}`}
                </pre>
                <div className="lp-code__divider">
                  <span>201 Created</span>
                </div>
                <pre className="lp-code__pre">
{`{
  "id": 7,
  "customer_name": "Bob Smith",
  "total_amount": 74.97,`}
                  <span className="lp-code__cmt">   // computed for you</span>
{`
  "status": "confirmed",
  "items": [ ... ]
}`}
                  <span className="lp-code__cursor" aria-hidden="true" />
                </pre>
              </div>
            </div>
          </div>
        </section>

        {/* ---- TECH ---- */}
        <section id="tech" className="lp-section">
          <div className="lp-container">
            <div className="lp-head" data-reveal>
              <span className="lp-tag">Tech stack</span>
              <h2 className="lp-h2">Built on a modern, production-ready foundation</h2>
              <p className="lp-lead">
                Battle-tested open-source tools, fully containerized and ready to
                deploy to Render, Railway, Fly.io, Vercel or Netlify.
              </p>
            </div>
            <div data-reveal>
              <ul className="sr-only">
                {TECH.map((t) => (
                  <li key={t.name}>
                    {t.name} — {t.tag}
                  </li>
                ))}
              </ul>
              <StackFx />
            </div>
          </div>
        </section>

        {/* ---- CTA ---- */}
        <section className="lp-section">
          <div className="lp-container">
            <div className="lp-cta" data-reveal>
              <div className="lp-cta__bg" aria-hidden="true" />
              <h2 className="lp-cta__title">Ready to take control of your inventory?</h2>
              <p className="lp-cta__sub">
                Open the dashboard and start managing products, customers and
                orders right now — no sign-up required.
              </p>
              <div className="lp-cta__actions">
                <Link to={APP_URL} className="lp-btn lp-btn--light lp-btn--lg">
                  Open the Dashboard <ArrowRightIcon size={18} />
                </Link>
                <a
                  href={DOCS_URL}
                  className="lp-btn lp-btn--outline-light lp-btn--lg"
                  target="_blank"
                  rel="noreferrer"
                >
                  Explore the API
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ---- FOOTER ---- */}
      <footer className="lp-footer">
        <div className="lp-container lp-footer__inner">
          <div className="lp-footer__brand">
            <a href="#top" className="lp-brand lp-brand--footer">
              <span className="lp-brand__logo" aria-hidden="true">
                <BoxIcon size={20} />
              </span>
              <span className="lp-brand__text">
                Inventory<span className="lp-brand__accent">OMS</span>
              </span>
            </a>
            <p className="lp-footer__tag">
              A full-stack inventory &amp; order management system.
              FastAPI · React · PostgreSQL · Docker.
            </p>
          </div>

          <div className="lp-footer__cols">
            <div className="lp-footer__col">
              <span className="lp-footer__h">Product</span>
              <a href="#features">Features</a>
              <a href="#workflow">How it works</a>
              <Link to={APP_URL}>Dashboard</Link>
            </div>
            <div className="lp-footer__col">
              <span className="lp-footer__h">Developers</span>
              <a href={DOCS_URL} target="_blank" rel="noreferrer">
                API docs
              </a>
              <a href="#backend">Business rules</a>
              <a href={GITHUB_URL} target="_blank" rel="noreferrer">
                Source code
              </a>
            </div>
            <div className="lp-footer__col">
              <span className="lp-footer__h">Modules</span>
              <Link to={`${APP_URL}/products`}>Products</Link>
              <Link to={`${APP_URL}/customers`}>Customers</Link>
              <Link to={`${APP_URL}/orders`}>Orders</Link>
            </div>
          </div>
        </div>

        <div className="lp-container lp-footer__bar">
          <span>© 2026 InventoryOMS. Built with FastAPI, React &amp; PostgreSQL.</span>
          <span className="lp-footer__made">Containerized &amp; deploy-ready</span>
        </div>
      </footer>
    </div>
  );
}
