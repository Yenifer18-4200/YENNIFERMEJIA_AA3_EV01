# Virtual Store API – Web Services Documentation

Reference of every web service of the Virtual Store project (activity GA7-220501096-AA5,
evidence AA5-EV01). The same information is available interactively in Swagger UI at
`http://127.0.0.1:8000/docs` while the server is running.

## 1. Design

### 1.1 Resources and requirements

The API is organized around the three main resources of the database design (ERD). Each service
is mapped to the functional requirements of `database_design/requirements.md`.

| Resource | Base path | Tables | Requirements |
|---|---|---|---|
| Users | `/users` | `User` | FR1 |
| Products | `/products` | `Product` | FR2, FR3, FR6 |
| Orders | `/orders` | `Order`, `Order_items` (+ `User`, `Product` in invoices) | FR4, FR5, FR7 |
| System | `/health` | – | NFR2 |

### 1.2 Design rules

- **REST over HTTP with JSON.** Resources are nouns in the URL, and the HTTP method is the action:
  `GET` reads, `POST` creates, `PUT` updates, `DELETE` removes.
- **Stateless.** Every request carries all the data it needs; the server keeps no session.
- **Standard status codes** (section 1.3) and a uniform error body (section 1.4).
- **Validation at the border.** Pydantic schemas (`app/schemas.py`) reject malformed data with `422`
  before any business logic runs (NFR2).
- **Atomic writes.** Operations that change several tables (create an order, add an item to an
  order) run in one transaction and are rolled back if any step fails (NFR3).
- **Passwords never leave the server.** They are stored hashed (PBKDF2-SHA256) and no response
  includes them.
- **Product names are normalized** to lowercase to prevent duplicates (NFR1).

### 1.3 Status codes

| Code | Meaning | Used when |
|---|---|---|
| `200 OK` | The request worked | Reads, updates and deletes |
| `201 Created` | A resource was created | `POST` that creates a user, product, order or order item |
| `400 Bad Request` | Business rule not met | Duplicate email or product name, not enough stock, no fields to update |
| `401 Unauthorized` | Wrong credentials | Login with a wrong email or password |
| `404 Not Found` | The resource does not exist | Unknown user, product or order |
| `409 Conflict` | The action conflicts with existing data | Deleting a product that is part of an order |
| `422 Unprocessable Entity` | Invalid body or parameters | Missing fields, negative numbers, invalid email |
| `500 Internal Server Error` | Unexpected database error | A write failed and was rolled back |

### 1.4 Error format

Business errors (`400`, `401`, `404`, `409`, `500`) return one message:

```json
{ "detail": "Product with ID 99 not found" }
```

Validation errors (`422`) return a list with the field and the reason:

```json
{
  "detail": [
    { "type": "greater_than", "loc": ["body", "price"], "msg": "Input should be greater than 0" }
  ]
}
```

### 1.5 Conventions

- Base URL in development: `http://127.0.0.1:8000`.
- Requests with a body use the header `Content-Type: application/json`.
- CORS is enabled for every origin so the React frontend (port 5173) can call the API.
- Dates use the format `YYYY-MM-DD HH:MM:SS`.

---

## 2. Services summary

| # | Method | Endpoint | Description | Requirement |
|---|---|---|---|---|
| 1 | `POST` | `/users` | Register a user | FR1 |
| 2 | `POST` | `/users/login` | Log in with email and password | FR1 |
| 3 | `GET` | `/users` | List users | FR1 |
| 4 | `GET` | `/users/{user_id}` | Get one user | FR1 |
| 5 | `PUT` | `/users/{user_id}` | Update name and/or role | FR1 |
| 6 | `DELETE` | `/users/{user_id}` | Delete a user | FR1 |
| 7 | `GET` | `/products` | List products (optional low-stock filter) | FR3 |
| 8 | `GET` | `/products/{product_id}` | Get one product | FR3 |
| 9 | `POST` | `/products` | Create a product | FR2 |
| 10 | `PUT` | `/products/{product_id}` | Update price and/or stock | FR6 |
| 11 | `DELETE` | `/products/{product_id}` | Delete a product | FR6 |
| 12 | `POST` | `/orders` | Create an order with one product | FR4, FR5 |
| 13 | `POST` | `/orders/{order_id}/items` | Add a product to an order | FR5 |
| 14 | `GET` | `/orders` | List orders (optional customer filter) | FR4 |
| 15 | `GET` | `/orders/{order_id}` | Get one order with its items | FR4, FR5 |
| 16 | `GET` | `/orders/{order_id}/invoice` | Get the invoice of an order | FR7 |
| 17 | `GET` | `/health` | Check that the API is running | NFR2 |

---

## 3. Users

### 3.1 `POST /users` – Register a user

Creates a user. The password is saved hashed.

**Body**

| Field | Type | Rules |
|---|---|---|
| `name` | string | 2 to 100 characters |
| `email` | string | Valid email format, unique (saved in lowercase) |
| `password` | string | 6 to 100 characters |
| `role` | string | `customer` (default) or `admin` |

```json
{ "name": "Ana Torres", "email": "ana@example.com", "password": "secret123", "role": "customer" }
```

**Response `201`**

```json
{
  "message": "User registered successfully",
  "user": { "user_id": 3, "name": "Ana Torres", "email": "ana@example.com", "role": "customer" }
}
```

**Errors:** `400` email or name already registered · `422` invalid data.

```bash
curl -X POST http://127.0.0.1:8000/users -H "Content-Type: application/json" \
  -d '{"name":"Ana Torres","email":"ana@example.com","password":"secret123"}'
```

### 3.2 `POST /users/login` – Log in

Checks the email and the password. The API returns the user but no token, so the client keeps the
user while the session lasts.

**Body:** `email` (valid format) and `password`.

**Response `200`**

```json
{
  "message": "Login successful",
  "user": { "user_id": 3, "name": "Ana Torres", "email": "ana@example.com", "role": "customer" }
}
```

**Errors:** `401` incorrect email or password (the same message for both, so it gives no hints) · `422` invalid format.

### 3.3 `GET /users` – List users

**Response `200`**

```json
{ "users": [ { "user_id": 1, "name": "Ana Torres", "email": "ana@example.com", "role": "customer" } ] }
```

### 3.4 `GET /users/{user_id}` – Get one user

**Response `200`:** the user object. **Errors:** `404` user not found · `422` the id is not a number.

### 3.5 `PUT /users/{user_id}` – Update a user

Changes the `name` and/or the `role`. The email and the password cannot be changed with this service.

**Body (at least one field)**

```json
{ "name": "Ana Maria Torres", "role": "admin" }
```

**Response `200`**

```json
{
  "message": "User updated",
  "user": { "user_id": 3, "name": "Ana Maria Torres", "email": "ana@example.com", "role": "admin" }
}
```

**Errors:** `400` no fields or name already used · `404` user not found · `422` invalid data.

### 3.6 `DELETE /users/{user_id}` – Delete a user

**Response `200`:** `{ "message": "User 3 deleted" }` · **Errors:** `404` user not found.

---

## 4. Products

### 4.1 `GET /products` – List products (FR3)

**Query parameter (optional)**

| Name | Type | Description |
|---|---|---|
| `max_stock` | integer | Returns only the products whose stock is this value or lower (low-stock report) |

**Response `200`**

```json
{
  "products": [
    { "product_id": 1, "name": "laptop", "price": 1200.0, "stock": 10 },
    { "product_id": 2, "name": "mouse", "price": 25.5, "stock": 3 }
  ]
}
```

```bash
curl "http://127.0.0.1:8000/products?max_stock=5"
```

### 4.2 `GET /products/{product_id}` – Get one product

**Response `200`:** `{ "product_id": 1, "name": "laptop", "price": 1200.0, "stock": 10 }`  
**Errors:** `404` product not found.

### 4.3 `POST /products` – Create a product (FR2)

**Body**

| Field | Type | Rules |
|---|---|---|
| `name` | string | 1 to 100 characters, unique (saved in lowercase) |
| `price` | number | Greater than 0 |
| `stock` | integer | 0 or more |

```json
{ "name": "Wireless Mouse", "price": 25.5, "stock": 40 }
```

**Response `201`**

```json
{
  "message": "Product created successfully! 📦",
  "product_id": 5,
  "name": "wireless mouse",
  "price": 25.5,
  "stock": 40
}
```

**Errors:** `400` a product with that name already exists · `422` invalid data.

### 4.4 `PUT /products/{product_id}` – Update price and/or stock (FR6)

Only the fields sent are changed. The name cannot be changed.

**Body (at least one field)**

```json
{ "price": 29.9, "stock": 60 }
```

**Response `200`**

```json
{ "message": "Product updated successfully 🔄", "product_id": 5, "new_price": 29.9, "new_stock": 60 }
```

**Errors:** `400` no fields provided · `404` product not found · `422` invalid data.

### 4.5 `DELETE /products/{product_id}` – Delete a product (FR6)

**Response `200`:** `{ "message": "Product deleted successfully 🗑️", "product_id": 5 }`

**Errors:** `404` product not found · `409` the product appears in existing orders, so it cannot be
deleted and past invoices keep their information.

---

## 5. Orders

### 5.1 `POST /orders` – Create an order (FR4, FR5)

Validates the user, the product and the stock; saves the order (status `completed`) and its item;
and subtracts the stock. Everything happens in one transaction.

**Body**

| Field | Type | Rules |
|---|---|---|
| `user_id` | integer | An existing user |
| `product_id` | integer | An existing product |
| `quantity` | integer | Greater than 0 and not above the stock |

```json
{ "user_id": 1, "product_id": 2, "quantity": 3 }
```

**Response `201`**

```json
{
  "message": "Order processed successfully! 🎉",
  "order_id": 12,
  "total_paid": 76.5,
  "remaining_stock": 37
}
```

**Errors:** `400` not enough stock · `404` user or product not found · `422` invalid data.  
If any error happens, nothing is saved: the stock and the tables stay as they were.

### 5.2 `POST /orders/{order_id}/items` – Add a product to an order (FR5)

Adds another product to an existing order, so one order can contain several products. If the product
is already in the order, its quantity is increased. The order total and the stock are updated in the
same transaction.

**Body:** `product_id` (existing product) and `quantity` (greater than 0).

```json
{ "product_id": 4, "quantity": 1 }
```

**Response `201`**

```json
{
  "message": "Item added to the order",
  "order_id": 12,
  "product_id": 4,
  "quantity": 1,
  "order_total": 1276.5,
  "remaining_stock": 9
}
```

`quantity` is the total quantity of that product in the order after the change.

**Errors:** `400` not enough stock · `404` order or product not found · `422` invalid data.

### 5.3 `GET /orders` – List orders (FR4)

Returns the order history, newest first.

**Query parameter (optional)**

| Name | Type | Description |
|---|---|---|
| `user_id` | integer | Returns only the orders of that customer |

**Response `200`**

```json
{
  "orders": [
    { "order_id": 12, "user_id": 1, "date": "2026-11-27 12:00:00", "total_amount": 1276.5, "status": "completed" }
  ]
}
```

### 5.4 `GET /orders/{order_id}` – Get one order

**Response `200`**

```json
{
  "order_id": 12,
  "user_id": 1,
  "date": "2026-11-27 12:00:00",
  "total_amount": 1276.5,
  "status": "completed",
  "items": [ { "product_id": 2, "quantity": 3 }, { "product_id": 4, "quantity": 1 } ]
}
```

**Errors:** `404` order not found.

### 5.5 `GET /orders/{order_id}/invoice` – Get the invoice (FR7)

Compiles the invoice with one SQL query that joins four tables: `Order`, `User` (customer),
`Order_items` and `Product`.

**Response `200`**

```json
{
  "invoice_number": 12,
  "date": "2026-11-27 12:00:00",
  "status": "completed",
  "customer": { "user_id": 1, "name": "Ana Torres", "email": "ana@example.com" },
  "items": [
    { "product_id": 2, "product_name": "mouse", "unit_price": 25.5, "quantity": 3, "subtotal": 76.5 },
    { "product_id": 4, "product_name": "laptop", "unit_price": 1200.0, "quantity": 1, "subtotal": 1200.0 }
  ],
  "total": 1276.5
}
```

- `total` is the amount saved in the order when it was created or changed.
- `unit_price` is the current price of the product, because the `Order_items` table of the ERD does
  not store the price at the time of the sale.

**Errors:** `404` order not found.

---

## 6. System

### 6.1 `GET /health` – Service status

**Response `200`**

```json
{ "status": "ok", "service": "Virtual Store API", "version": "1.1.0" }
```

---

## 7. Testing

The services are covered by automated tests (`tests/`), which use a temporary database and never
modify `virtual_store.db`:

```bash
python -m pytest -v
```

| File | Covers |
|---|---|
| `tests/test_users.py` | Services 1 to 6 |
| `tests/test_products.py` | Services 7 to 11 |
| `tests/test_orders.py` | Services 12 to 16 |
| `tests/test_system.py` | Service 17 |

### 7.1 Postman collection

The folder `postman/` contains a Postman collection with 39 requests (and their automated checks) that
cover the 17 services, including the error cases. See `postman/README.md` to run it.

## 8. Known limitations

- The API does not issue tokens, so the endpoints are not protected by role. The React frontend hides
  the administrator tools from customers, but the API itself does not enforce it yet.
- Deleting a user does not check their orders.
- Invoice unit prices use the current price of each product (see 5.5).
