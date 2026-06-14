# Inventory & Order Management System

A production-ready, full-stack application for managing products, customers, and
orders with real-time stock tracking and a live dashboard. The backend is a
FastAPI REST API backed by SQLAlchemy 2.0; the frontend is a React (Vite) single
-page app. It runs locally with **zero external dependencies** (SQLite fallback)
and ships with a complete Docker Compose stack (PostgreSQL + API + nginx) for
production.

**Tech stack**

![Python](https://img.shields.io/badge/Python-3.11-3776AB)
![FastAPI](https://img.shields.io/badge/FastAPI-async-009688)
![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.0-CA3A2C)
![Pydantic](https://img.shields.io/badge/Pydantic-v2-E92063)
![React](https://img.shields.io/badge/React-18-61DAFB)
![Vite](https://img.shields.io/badge/Vite-build-646CFF)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED)
![License](https://img.shields.io/badge/License-MIT-green)

---

## 1. Overview

This system lets you:

- Maintain a **product catalog** with SKUs, prices, and stock levels.
- Manage a **customer** directory.
- Place **orders** that atomically validate stock, snapshot prices, and
  decrement inventory — with stock restored automatically when an order is
  cancelled.
- Monitor the business at a glance via a **dashboard** (totals, low-stock alerts,
  inventory value, recent orders).

The API is fully documented and interactively explorable at **`/docs`** (Swagger
UI) and **`/redoc`**.

---

## 2. Features

### Products
- Create, list, search (case-insensitive by name or SKU), update (partial), and
  delete products.
- Unique SKU enforcement (duplicate SKU → `409 Conflict`).
- Low-stock flagging via a configurable threshold; filter with `?low_stock=true`.
- Deleting a product that is referenced by existing order items is blocked
  (`409 Conflict`).

### Customers
- Create, list, fetch, and delete customers.
- Unique email enforcement (duplicate email → `409 Conflict`).
- Deleting a customer who has orders is blocked (`409 Conflict`).

### Orders
- Place an order with multiple line items in a single atomic transaction.
- **All-or-nothing**: customer existence, product existence, and per-item stock
  are validated *before* anything is written. If any check fails, no order is
  created and no stock is changed.
- On success: the backend snapshots each product's current price, computes each
  line subtotal and the order total, and decrements stock.
- On delete/cancel: stock is **restored** to the products for that order's line
  items, then the order is removed.

### Dashboard
- Aggregated totals (products, customers, orders), low-stock count, total
  inventory value, the list of low-stock products, and the 5 most recent orders.

### Business rules summary

| Rule | Behaviour |
|------|-----------|
| Duplicate SKU | `409 Conflict` |
| Duplicate customer email | `409 Conflict` |
| Negative price / quantity | `422 Unprocessable Entity` (Pydantic) |
| Order item quantity must be `> 0` | `422` |
| Customer/product not found on order | `404` (names the missing id) |
| Insufficient stock | `400` (names the product and available qty) |
| Delete product in use | `409` |
| Delete customer with orders | `409` |
| Cancel order | Restores stock, then deletes |
| Money | `Numeric(10,2)`, rounded to 2 decimals, serialized as JSON numbers |

---

## 3. Architecture

```
                    ┌──────────────────────────────┐
                    │            Browser            │
                    └───────────────┬──────────────┘
                                    │ HTTP (axios)
                                    ▼
            ┌───────────────────────────────────────────┐
            │   Frontend — React 18 + Vite (SPA)         │
            │   served by nginx  :80  (host :3000)       │
            └───────────────────────┬───────────────────┘
                                    │ REST / JSON  (VITE_API_URL)
                                    ▼
            ┌───────────────────────────────────────────┐
            │   Backend — FastAPI + Uvicorn  :8000       │
            │   SQLAlchemy 2.0 ORM · Pydantic v2         │
            └───────────────────────┬───────────────────┘
                                    │ SQL (psycopg2)
                                    ▼
            ┌───────────────────────────────────────────┐
            │   Database — PostgreSQL 16  :5432          │
            │   (SQLite fallback for local dev)          │
            └───────────────────────────────────────────┘
```

---

## 4. Project structure

```
Inventory & Order Management System/
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI app, CORS, routers, startup DB init
│   │   ├── config.py          # pydantic-settings configuration
│   │   ├── database.py        # engine, session, Base
│   │   ├── models.py          # SQLAlchemy models
│   │   ├── schemas.py         # Pydantic v2 schemas
│   │   └── routers/           # products, customers, orders, dashboard
│   ├── tests/                 # pytest suite
│   ├── requirements.txt
│   ├── seed.py                # optional sample-data seeder
│   ├── Dockerfile             # ← built by this deployment layer
│   └── .dockerignore          # ← built by this deployment layer
├── frontend/
│   ├── src/                   # React components, pages, api client
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── Dockerfile             # ← built by this deployment layer
│   ├── nginx.conf             # ← built by this deployment layer
│   └── .dockerignore          # ← built by this deployment layer
├── docker-compose.yml         # db + backend + frontend stack
├── render.yaml                # Render blueprint (managed Postgres + backend)
├── .github/workflows/
│   └── docker-publish.yml     # CI: build & push backend image to Docker Hub
├── .env.example               # copy to .env for docker compose
├── .gitignore
├── LICENSE                    # MIT
└── README.md
```

> Files marked “← built by this deployment layer” are the containerization,
> CI, and ops files. The `backend/app` and `frontend/src` sources are
> implemented separately but conform to the same shared contract.

---

## 5. API reference

Base URL (local): `http://localhost:8000`. Interactive docs at
**`http://localhost:8000/docs`**.

### Products

| Method | Path | Description | Status codes |
|--------|------|-------------|--------------|
| POST   | `/products`        | Create a product | `201`, `409` (dup SKU), `422` |
| GET    | `/products`        | List products (newest first). Query: `?search=`, `?low_stock=true` | `200` |
| GET    | `/products/{id}`   | Get one product | `200`, `404` |
| PUT    | `/products/{id}`   | Partial update | `200`, `404`, `409`, `422` |
| DELETE | `/products/{id}`   | Delete a product | `204`, `404`, `409` (in use) |

### Customers

| Method | Path | Description | Status codes |
|--------|------|-------------|--------------|
| POST   | `/customers`       | Create a customer | `201`, `409` (dup email), `422` |
| GET    | `/customers`       | List customers (newest first) | `200` |
| GET    | `/customers/{id}`  | Get one customer | `200`, `404` |
| DELETE | `/customers/{id}`  | Delete a customer | `204`, `404`, `409` (has orders) |

### Orders

| Method | Path | Description | Status codes |
|--------|------|-------------|--------------|
| POST   | `/orders`          | Create an order (validates stock, snapshots prices, decrements stock) | `201`, `400` (stock), `404` (customer/product), `422` |
| GET    | `/orders`          | List orders (newest first; nested items + `customer_name`) | `200` |
| GET    | `/orders/{id}`     | Get one order | `200`, `404` |
| DELETE | `/orders/{id}`     | Cancel/delete an order (restores stock) | `204`, `404` |

### Dashboard & system

| Method | Path | Description | Status codes |
|--------|------|-------------|--------------|
| GET | `/dashboard/summary` | Totals, low-stock count, inventory value, low-stock products, recent orders | `200` |
| GET | `/health`            | Health check `{ "status": "ok" }` | `200` |
| GET | `/`                  | API info + link to `/docs` | `200` |

**Order request body** (`POST /orders`):

```json
{
  "customer_id": 1,
  "items": [
    { "product_id": 1, "quantity": 2 },
    { "product_id": 4, "quantity": 1 }
  ]
}
```

**Order response shape** (`OrderOut`):

```json
{
  "id": 10,
  "customer_id": 1,
  "customer_name": "Ada Lovelace",
  "status": "confirmed",
  "total_amount": 129.97,
  "created_at": "2026-06-14T12:00:00Z",
  "items": [
    {
      "id": 21,
      "product_id": 1,
      "product_name": "Wireless Mouse",
      "quantity": 2,
      "unit_price": 24.99,
      "subtotal": 49.98
    }
  ]
}
```

> Interactive, always-up-to-date documentation is available at **`/docs`**
> (Swagger UI) and **`/redoc`**.

---

## 6. Run locally WITHOUT Docker

The backend defaults to **SQLite**, so you do **not** need PostgreSQL for local
development.

### Backend

**Windows (PowerShell):**

```powershell
cd backend
python -m venv venv
venv\Scripts\Activate.ps1
pip install -r requirements.txt
python seed.py            # optional: load sample data
uvicorn app.main:app --reload
```

**macOS / Linux:**

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python seed.py            # optional: load sample data
uvicorn app.main:app --reload
```

The API is now at `http://localhost:8000` (docs at `http://localhost:8000/docs`).
A `inventory.db` SQLite file is created automatically in `backend/`.

### Frontend

**Windows (PowerShell):**

```powershell
cd frontend
npm install
$env:VITE_API_URL = "http://localhost:8000"
npm run dev
```

**macOS / Linux:**

```bash
cd frontend
npm install
export VITE_API_URL="http://localhost:8000"
npm run dev
```

The dev server runs at `http://localhost:5173`.

> Tip: instead of exporting the variable each time, create `frontend/.env` with
> `VITE_API_URL=http://localhost:8000`.

> **Windows note — `&` or spaces in the folder path.** If the project lives in a
> path containing `&` or other shell-special characters (for example the default
> assignment folder `Inventory & Order Management System`), `npm run dev` /
> `npm run build` may fail on Windows with
> `Error: Cannot find module '...\vite\bin\vite.js'`. This is an npm/Windows
> path-shim quirk, **not** a problem with the code. Two ways around it:
>
> 1. Run Vite through Node directly (works from any path):
>    ```powershell
>    node node_modules/vite/bin/vite.js          # dev server
>    node node_modules/vite/bin/vite.js build    # production build
>    ```
> 2. Or clone/copy the project into a path **without** `&` or spaces (e.g.
>    `C:\dev\inventory-order-management-system`). Cloning the GitHub repo normally
>    produces such a folder, so `npm run dev` / `npm run build` work as-is there,
>    as they do in Docker and on Vercel/Netlify.

---

## 7. Run with Docker Compose

Runs the full production-like stack: PostgreSQL + FastAPI + nginx.

```bash
# 1) Create your environment file from the template
cp .env.example .env        # macOS/Linux
copy .env.example .env       # Windows

# 2) Build and start everything
docker compose up --build
```

Then open:

| Service  | URL |
|----------|-----|
| Frontend | http://localhost:3000 |
| Backend  | http://localhost:8000 |
| API docs | http://localhost:8000/docs |

Stop the stack with `Ctrl+C`, then `docker compose down`. Add `-v` to also delete
the database volume (`docker compose down -v`).

---

## 8. Environment variables

### Backend

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `sqlite:///./inventory.db` | SQLAlchemy connection URL. Docker value: `postgresql+psycopg2://postgres:postgres@db:5432/inventory` |
| `BACKEND_CORS_ORIGINS` | `*` | Comma-separated allowed origins (`*` = all) |
| `LOW_STOCK_THRESHOLD` | `10` | Products with `quantity <= threshold` are low stock |
| `PROJECT_NAME` | `Inventory & Order Management API` | API title shown in `/docs` |

### Frontend (Vite — must be prefixed `VITE_`)

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://localhost:8000` | Backend base URL, **no trailing slash**. Baked in at build time. |

### Compose-only (read from `.env` by docker-compose)

| Variable | Default | Description |
|----------|---------|-------------|
| `POSTGRES_USER` | `postgres` | Postgres username |
| `POSTGRES_PASSWORD` | `postgres` | Postgres password |
| `POSTGRES_DB` | `inventory` | Postgres database name |

---

## 9. Testing

The backend ships with a pytest suite (runs against an isolated SQLite database).

**Windows (PowerShell):**

```powershell
cd backend
venv\Scripts\Activate.ps1
pip install -r requirements.txt
pytest -v
```

**macOS / Linux:**

```bash
cd backend
source venv/bin/activate
pip install -r requirements.txt
pytest -v
```

---

## 10. Deployment guide

### Backend on Render (using `render.yaml`)

1. Push this repository to GitHub.
2. In Render: **New → Blueprint**, select the repo. Render reads `render.yaml`
   and provisions a managed PostgreSQL database plus a Docker web service built
   from `backend/Dockerfile`.
3. Click **Apply**. `DATABASE_URL` is wired automatically from the managed
   database.
4. After the service is live, set `BACKEND_CORS_ORIGINS` to your deployed
   frontend origin (e.g. `https://your-frontend.vercel.app`).

**Railway:** create a project, add a PostgreSQL plugin, then a service from this
repo's `backend/` (Docker). Set `DATABASE_URL` to the plugin's connection string
and the remaining env vars from the table above.

**Fly.io:** `fly launch` inside `backend/`, attach a Postgres app
(`fly postgres create` + `fly postgres attach`), then `fly deploy`. Fly injects
`DATABASE_URL`; set the other vars with `fly secrets set`.

### Frontend on Vercel / Netlify

1. Import the repo and set the project root/base directory to `frontend/`.
2. Build command: `npm run build`. Output/publish directory: `dist`.
3. Add an environment variable **`VITE_API_URL`** pointing to your deployed
   backend URL (no trailing slash), e.g. `https://inventory-backend.onrender.com`.
4. Deploy. (For SPA routing on Netlify, add a redirect from `/*` to `/index.html`
   with status `200`; Vercel handles SPA routing automatically.)

### Publish the backend image to Docker Hub

**Manually:**

```bash
# From the repository root
docker build -t <your-dockerhub-username>/inventory-backend:latest ./backend
docker tag <your-dockerhub-username>/inventory-backend:latest <your-dockerhub-username>/inventory-backend:v1
docker login
docker push <your-dockerhub-username>/inventory-backend:latest
docker push <your-dockerhub-username>/inventory-backend:v1
```

**Automatically (GitHub Actions):** the workflow at
`.github/workflows/docker-publish.yml` builds and pushes the backend image on
every push to `main` (and on manual dispatch), tagging both `:latest` and the
commit SHA. Add these repository secrets first
(**Settings → Secrets and variables → Actions**):

| Secret | Description |
|--------|-------------|
| `DOCKERHUB_USERNAME` | Your Docker Hub username/organisation |
| `DOCKERHUB_TOKEN` | A Docker Hub access token (Account Settings → Security) |

### Submission deliverables checklist

- [ ] GitHub repository URL: `__________________________`
- [ ] Docker Hub image link: `__________________________`
- [ ] Live frontend URL: `__________________________`
- [ ] Live backend URL (and `/docs`): `__________________________`

---

## 11. License

Released under the [MIT License](./LICENSE). © 2026.
