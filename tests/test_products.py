"""Automated tests for the product module (FR2, FR3, FR6)."""


def test_list_products_empty(store_client):
    response = store_client.get("/products")
    assert response.status_code == 200
    assert response.json() == {"products": []}


def test_list_products(store_client, store_db):
    store_db.add_product("laptop", 1200.0, 5)
    store_db.add_product("mouse", 25.0, 40)
    products = store_client.get("/products").json()["products"]
    assert [p["name"] for p in products] == ["laptop", "mouse"]


def test_list_products_low_stock_filter(store_client, store_db):
    store_db.add_product("laptop", 1200.0, 50)
    store_db.add_product("mouse", 25.0, 3)
    response = store_client.get("/products?max_stock=5")
    assert [p["name"] for p in response.json()["products"]] == ["mouse"]


def test_get_single_product(store_client, store_db):
    product_id = store_db.add_product("laptop", 1200.0, 5)
    response = store_client.get(f"/products/{product_id}")
    assert response.status_code == 200
    assert response.json() == {"product_id": product_id, "name": "laptop", "price": 1200.0, "stock": 5}


def test_get_product_not_found(store_client):
    assert store_client.get("/products/999").status_code == 404


def test_create_product_saves_lowercase_name(store_client, store_db):
    response = store_client.post("/products", json={"name": "Wireless Mouse", "price": 25.5, "stock": 40})
    assert response.status_code == 201
    body = response.json()
    assert body["name"] == "wireless mouse"
    assert store_db.query("SELECT name, price, stock FROM Product") == [("wireless mouse", 25.5, 40)]


def test_create_product_duplicate_name(store_client, store_db):
    store_db.add_product("laptop", 1200.0, 5)
    response = store_client.post("/products", json={"name": "LAPTOP", "price": 10, "stock": 1})
    assert response.status_code == 400


def test_create_product_invalid_data(store_client):
    assert store_client.post("/products", json={"name": "x", "price": 0, "stock": 1}).status_code == 422
    assert store_client.post("/products", json={"name": "x", "price": 5, "stock": -1}).status_code == 422
    assert store_client.post("/products", json={"name": "", "price": 5, "stock": 1}).status_code == 422
    assert store_client.post("/products", json={"price": 5, "stock": 1}).status_code == 422


def test_update_price_and_stock(store_client, store_db):
    product_id = store_db.add_product("laptop", 1200.0, 5)
    response = store_client.put(f"/products/{product_id}", json={"price": 999.0, "stock": 8})
    assert response.status_code == 200
    assert response.json()["new_price"] == 999.0
    assert store_db.query("SELECT price, stock FROM Product") == [(999.0, 8)]


def test_update_only_one_field_keeps_the_other(store_client, store_db):
    product_id = store_db.add_product("laptop", 1200.0, 5)
    store_client.put(f"/products/{product_id}", json={"stock": 20})
    assert store_db.query("SELECT price, stock FROM Product") == [(1200.0, 20)]


def test_update_without_fields(store_client, store_db):
    product_id = store_db.add_product("laptop", 1200.0, 5)
    assert store_client.put(f"/products/{product_id}", json={}).status_code == 400


def test_update_product_not_found(store_client):
    assert store_client.put("/products/999", json={"price": 5}).status_code == 404


def test_delete_product(store_client, store_db):
    product_id = store_db.add_product("laptop", 1200.0, 5)
    response = store_client.delete(f"/products/{product_id}")
    assert response.status_code == 200
    assert store_db.query("SELECT * FROM Product") == []


def test_delete_product_not_found(store_client):
    assert store_client.delete("/products/999").status_code == 404


def test_delete_product_used_in_an_order_is_rejected(store_client, store_db):
    user_id = store_db.add_user()
    product_id = store_db.add_product("laptop", 1000.0, 5)
    store_client.post("/orders", json={"user_id": user_id, "product_id": product_id, "quantity": 1})
    response = store_client.delete(f"/products/{product_id}")
    assert response.status_code == 409
    assert len(store_db.query("SELECT * FROM Product")) == 1
