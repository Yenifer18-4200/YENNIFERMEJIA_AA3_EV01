# Virtual Store – React Frontend

Frontend of the Virtual Store project (activity GA7-220501096-AA4, evidence AA4-EV03).
It replaces the HTML templates served by FastAPI with a React single-page application
that consumes the existing REST API.

## Technologies

- React 18 with function components and hooks
- Vite (development server and build)
- React Router (navigation and protected routes)
- Bootstrap 5 and Font Awesome (same look as the original templates)

## Requirements

- Node.js 18 or newer
- The backend running at `http://127.0.0.1:8000` (see the README in the project root)

## How to run

```bash
# 1. Start the backend from the project root
uvicorn app.server:app --reload

# 2. In another terminal, start the frontend
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. If the backend uses another address, copy `.env.example`
to `.env` and change `VITE_API_URL`.

To create the production build use `npm run build` (the result is created in `dist/`).

## First use

1. Open **Create an account** on the login page and register a user with the **Admin** role
   (the administrator can manage products and users).
2. Log in with that account. Customers can browse products, place their own orders and see
   their invoices.

## Folder structure

```
frontend/src/
├── main.jsx            Entry point
├── App.jsx             Routes and authentication provider
├── index.css           Styles (palette of the original templates)
├── api/                client.js (fetch + errors) and one service per module
├── context/            AuthContext.jsx (authenticated user)
├── hooks/              useFetch.js (load data, loading and error states)
├── utils/              helpers.js (currency format, email pattern, constants)
├── components/
│   ├── layout/         MainLayout, Sidebar, PageHeader, ProtectedRoute
│   ├── ui/             StatCard, DataTable, StockBadge, Notification, InvoiceSummary
│   └── forms/          LoginForm, ProductForm, UserForm, OrderForm
└── pages/              Home, Login, Dashboard, Products, Orders, Users, Invoice
```

## Pages and API endpoints

| Page | Route | Endpoints used |
|------|-------|----------------|
| Home | `/` | – |
| Login / registration | `/login` | `POST /users/login`, `POST /users` |
| Dashboard | `/dashboard` | `GET /products`, `GET /orders`, `GET /users` |
| Products | `/products` | `GET`, `POST`, `PUT`, `DELETE /products` |
| Orders | `/orders` | `GET /orders`, `POST /orders` |
| Users (admin) | `/users` | `GET`, `POST`, `PUT`, `DELETE /users` |
| Invoice | `/invoice` | `GET /orders`, `GET /orders/{id}/invoice` |

## Access rules

- Every internal page requires a logged-in user (`ProtectedRoute`).
- `/users` is only for administrators; customers are redirected to the dashboard.
- Creating, editing and deleting products is only shown to administrators.
- Customers only see and create their own orders.

## Coding standards

- One component per file; component files use PascalCase and `.jsx`; other files use camelCase and `.js`.
- Variables and functions in camelCase, constants in UPPER_SNAKE_CASE.
- Code and comments in English, as in the rest of the repository.
- Every file starts with a comment that explains its purpose; functions and component props are documented with JSDoc.
- Validation rules in the forms repeat the ones of the backend schemas (`app/schemas.py`).
- All requests go through `src/api/`, so components never call `fetch` directly.
- Commits follow the Conventional Commits style used in the repository (`feat:`, `docs:`, `chore:`).

## Notes

- The API does not return a token, so the session is kept in `sessionStorage` and ends when the tab is closed.
- The invoice page shows the items of each order, loaded from `GET /orders/{id}/invoice`.
- Product names cannot be changed after creation because `PUT /products/{id}` only updates price and stock.
