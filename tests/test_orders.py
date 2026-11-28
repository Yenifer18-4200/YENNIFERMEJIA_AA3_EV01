"""Automated tests for the order module (FR4, FR5, FR7)."""


def make_order(client, user_id, product_id, quantity=1):
    """Create an order through the API and return the response."""
    return client.post("/orders", json={"user_id": user_id, "product_id": product_id, "quantity": quantity})


def test_create_order_ok(store_client, store_db):
    user_id = store_db.add_user()
    product_id = store_db.add_product("laptop", 1000.0, 10)

    response = make_order(store_client, user_id, product_id, 3)

    assert response.status_code == 201
    body = response.json()
    assert body["total_paid"] == 3000.0
    assert body["remaining_stock"] == 7
    assert store_db.stock_of(product_id) == 7
    assert store_db.query('SELECT user_id, total_amount, status FROM "Order"') == [(user_id, 3000.0, "completed")]
    assert store_db.query("SELECT order_id, product_id, quantity FROM Order_items") == [(body["order_id"], product_id, 3)]


def test_create_order_user_not_found(store_client, store_db):
    product_id = store_db.add_product()
    assert make_order(store_client, 999, product_id).status_code == 404


def test_create_order_product_not_found(store_client, store_db):
    user_id = store_db.add_user()
    assert make_order(store_client, user_id, 999).status_code == 404


def test_create_order_not_enough_stock_changes_nothing(store_client, store_db):
    user_id = store_db.add_user()
    product_id = store_db.add_product("laptop", 1000.0, 2)

    response = make_order(store_client, user_id, product_id, 5)

    assert response.status_code == 400
    assert store_db.stock_of(product_id) == 2
    assert store_db.query('SELECT * FROM "Order"') == []
    assert store_db.query("SELECT * FROM Order_items") == []


def test_create_order_invalid_quantity(store_client, store_db):
    user_id = store_db.add_user()
    product_id = store_db.add_product()
    assert make_order(store_client, user_id, product_id, 0).status_code == 422
    assert make_order(store_client, user_id, product_id, -2).status_code == 422


def test_list_orders_newest_first(store_client, store_db):
    user_id = store_db.add_user()
    product_id = store_db.add_product(stock=10)
    first = make_order(store_client, user_id, product_id).json()["order_id"]
    second = make_order(store_client, user_id, product_id).json()["order_id"]

    orders = store_client.get("/orders").json()["orders"]

    assert [o["order_id"] for o in orders] == [second, first]
    assert orders[0]["status"] == "completed"


def test_list_orders_filtered_by_user(store_client, store_db):
    ana = store_db.add_user("Ana Torres", "ana@example.com")
    luis = store_db.add_user("Luis Perez", "luis@example.com")
    product_id = store_db.add_product(stock=10)
    make_order(store_client, ana, product_id)
    make_order(store_client, luis, product_id)

    orders = store_client.get(f"/orders?user_id={luis}").json()["orders"]

    assert [o["user_id"] for o in orders] == [luis]


def test_get_single_order_with_items(store_client, store_db):
    user_id = store_db.add_user()
    product_id = store_db.add_product(stock=10)
    order_id = make_order(store_client, user_id, product_id, 2).json()["order_id"]

    response = store_client.get(f"/orders/{order_id}")

    assert response.status_code == 200
    body = response.json()
    assert body["order_id"] == order_id
    assert body["items"] == [{"product_id": product_id, "quantity": 2}]


def test_get_order_not_found(store_client):
    assert store_client.get("/orders/999").status_code == 404


def test_add_item_with_a_new_product(store_client, store_db):
    user_id = store_db.add_user()
    laptop = store_db.add_product("laptop", 1000.0, 10)
    mouse = store_db.add_product("mouse", 25.0, 40)
    order_id = make_order(store_client, user_id, laptop, 1).json()["order_id"]

    response = store_client.post(f"/orders/{order_id}/items", json={"product_id": mouse, "quantity": 2})

    assert response.status_code == 201
    body = response.json()
    assert body["order_total"] == 1050.0
    assert body["remaining_stock"] == 38
    assert store_db.stock_of(mouse) == 38
    assert len(store_db.query("SELECT * FROM Order_items WHERE order_id = ?", (order_id,))) == 2


def test_add_item_with_the_same_product_increases_the_quantity(store_client, store_db):
    user_id = store_db.add_user()
    laptop = store_db.add_product("laptop", 1000.0, 10)
    order_id = make_order(store_client, user_id, laptop, 1).json()["order_id"]

    response = store_client.post(f"/orders/{order_id}/items", json={"product_id": laptop, "quantity": 2})

    assert response.json()["quantity"] == 3
    assert store_db.query("SELECT quantity FROM Order_items WHERE order_id = ?", (order_id,)) == [(3,)]
    assert store_db.query('SELECT total_amount FROM "Order"') == [(3000.0,)]


def test_add_item_not_enough_stock_changes_nothing(store_client, store_db):
    user_id = store_db.add_user()
    laptop = store_db.add_product("laptop", 1000.0, 10)
    mouse = store_db.add_product("mouse", 25.0, 1)
    order_id = make_order(store_client, user_id, laptop, 1).json()["order_id"]

    response = store_client.post(f"/orders/{order_id}/items", json={"product_id": mouse, "quantity": 5})

    assert response.status_code == 400
    assert store_db.stock_of(mouse) == 1
    assert store_db.query('SELECT total_amount FROM "Order"') == [(1000.0,)]


def test_add_item_order_or_product_not_found(store_client, store_db):
    user_id = store_db.add_user()
    laptop = store_db.add_product("laptop", 1000.0, 10)
    order_id = make_order(store_client, user_id, laptop, 1).json()["order_id"]

    assert store_client.post("/orders/999/items", json={"product_id": laptop, "quantity": 1}).status_code == 404
    assert store_client.post(f"/orders/{order_id}/items", json={"product_id": 999, "quantity": 1}).status_code == 404


def test_invoice_joins_the_four_tables(store_client, store_db):
    user_id = store_db.add_user("Ana Torres", "ana@example.com")
    laptop = store_db.add_product("laptop", 1000.0, 10)
    mouse = store_db.add_product("mouse", 25.5, 40)
    order_id = make_order(store_client, user_id, laptop, 2).json()["order_id"]
    store_client.post(f"/orders/{order_id}/items", json={"product_id": mouse, "quantity": 2})

    response = store_client.get(f"/orders/{order_id}/invoice")

    assert response.status_code == 200
    invoice = response.json()
    assert invoice["invoice_number"] == order_id
    assert invoice["status"] == "completed"
    assert invoice["customer"] == {"user_id": user_id, "name": "Ana Torres", "email": "ana@example.com"}
    assert invoice["items"] == [
        {"product_id": laptop, "product_name": "laptop", "unit_price": 1000.0, "quantity": 2, "subtotal": 2000.0},
        {"product_id": mouse, "product_name": "mouse", "unit_price": 25.5, "quantity": 2, "subtotal": 51.0},
    ]
    assert invoice["total"] == 2051.0


def test_invoice_of_an_order_without_items(store_client, store_db):
    user_id = store_db.add_user()
    order_id = store_db.run(
        'INSERT INTO "Order" (user_id, total_amount, status, date) VALUES (?, ?, ?, ?)',
        (user_id, 0, "completed", "2026-11-01 10:00:00"),
    )
    invoice = store_client.get(f"/orders/{order_id}/invoice").json()
    assert invoice["items"] == []
    assert invoice["customer"]["name"] == "Ana Torres"


def test_invoice_not_found(store_client):
    assert store_client.get("/orders/999/invoice").status_code == 404
