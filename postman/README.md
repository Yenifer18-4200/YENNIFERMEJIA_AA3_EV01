# Postman tests – Virtual Store API

`Virtual_Store_API.postman_collection.json` contains 39 requests that test every web service of the
API (users, products, orders, invoices, deletions and the health check). Each request has automated
checks (status code, response body and response time under 2 seconds).

## How to run

1. Start the API from the project root: `uvicorn app.server:app --reload`
2. In Postman choose **Import** and select `Virtual_Store_API.postman_collection.json`.
3. Right-click the collection, choose **Run collection** and press **Run**.

The requests share data (ids of the user, product and order created during the run) through
collection variables, so they must run in order. Every run creates its own data with a unique name, so
it can be repeated without conflicts. The variable `baseUrl` (default `http://127.0.0.1:8000`) can be
changed in the **Variables** tab of the collection.

## Groups

| Folder | Requests | Services tested |
|---|---|---|
| 0. System | 1 | `GET /health` |
| 1. Users | 9 | register, login, list, get, update (valid and invalid cases) |
| 2. Products | 9 | create, list, low-stock filter, get, update (valid and invalid cases) |
| 3. Orders | 13 | create, add item, list, filter, get, invoice (valid and invalid cases) |
| 4. Delete operations | 7 | delete product and user, including the conflict (409) case |
