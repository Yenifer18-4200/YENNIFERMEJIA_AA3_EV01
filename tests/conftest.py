"""Shared fixtures for the product, order and system tests.

Each test uses a temporary SQLite database with the same four tables as
scripts/create_tables.py, so the real data in virtual_store.db is never modified.
"""

import sqlite3

import pytest
from fastapi.testclient import TestClient

# Structure of the tables, identical to the one used by the project (see the ERD).
CREATE_TABLES = """
CREATE TABLE User (
    user_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL
);
CREATE TABLE Product (
    product_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    stock INTEGER NOT NULL
);
CREATE TABLE "Order" (
    order_id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) NOT NULL,
    date TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES User (user_id)
);
CREATE TABLE Order_items (
    order_item_id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    FOREIGN KEY (order_id) REFERENCES "Order" (order_id),
    FOREIGN KEY (product_id) REFERENCES Product (product_id)
);
"""


class StoreDatabase:
    """Small helper to insert test data and to read the tables directly."""

    def __init__(self, path):
        self.path = path

    def run(self, sql, params=()):
        """Execute a write statement and return the id of the last inserted row."""
        conn = sqlite3.connect(self.path)
        cursor = conn.execute(sql, params)
        conn.commit()
        last_id = cursor.lastrowid
        conn.close()
        return last_id

    def query(self, sql, params=()):
        """Execute a SELECT and return all the rows."""
        conn = sqlite3.connect(self.path)
        rows = conn.execute(sql, params).fetchall()
        conn.close()
        return rows

    def add_user(self, name="Ana Torres", email="ana@example.com", role="customer"):
        return self.run(
            "INSERT INTO User (name, email, password, role) VALUES (?, ?, ?, ?)",
            (name, email, "not-a-real-hash", role),
        )

    def add_product(self, name="laptop", price=1000.0, stock=10):
        return self.run(
            "INSERT INTO Product (name, price, stock) VALUES (?, ?, ?)",
            (name, price, stock),
        )

    def stock_of(self, product_id):
        return self.query("SELECT stock FROM Product WHERE product_id = ?", (product_id,))[0][0]


@pytest.fixture()
def store_db(tmp_path, monkeypatch):
    """Create a temporary database with all the tables and point the application to it."""
    file_path = tmp_path / "store.db"
    conn = sqlite3.connect(file_path)
    conn.executescript(CREATE_TABLES)
    conn.commit()
    conn.close()
    monkeypatch.setenv("DB_PATH", str(file_path))
    return StoreDatabase(file_path)


@pytest.fixture()
def store_client(store_db):
    """FastAPI test client connected to the temporary database."""
    from app.server import app
    return TestClient(app)
