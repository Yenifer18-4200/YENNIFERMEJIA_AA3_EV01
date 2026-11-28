"""Order module: order creation, history, detail and invoices (FR4, FR5, FR7).

Every write operation runs inside one database transaction, so an error in
the middle of an order never leaves the tables inconsistent (NFR3).
"""

import sqlite3
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException

from app.database import get_connection
from app.schemas import OrderCreate, OrderItemCreate

# Router with prefix and tag to group the routes in Swagger UI.
router = APIRouter(
    prefix="/orders",
    tags=["Orders"]
)

# Status saved for every order that is processed correctly.
STATUS_COMPLETED = "completed"

# Columns of the "Order" table returned by the listing and detail endpoints.
ORDER_COLUMNS = "order_id, user_id, date, total_amount, status"


def row_to_order(row) -> dict:
    """Convert a row of the "Order" table into a dictionary."""
    return {
        "order_id": row[0],
        "user_id": row[1],
        "date": row[2],
        "total_amount": row[3],
        "status": row[4],
    }


def fetch_user(cursor, user_id: int):
    """Return the user row or answer 404 when it does not exist."""
    cursor.execute("SELECT user_id, name FROM User WHERE user_id = ?", (user_id,))
    row = cursor.fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail=f"User with ID {user_id} not found")
    return row


def fetch_product(cursor, product_id: int):
    """Return (name, price, stock) of a product or answer 404 when it does not exist."""
    cursor.execute("SELECT name, price, stock FROM Product WHERE product_id = ?", (product_id,))
    row = cursor.fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail=f"Product with ID {product_id} not found")
    return row


def check_stock(stock: int, quantity: int) -> None:
    """Answer 400 when there are not enough units to cover the quantity."""
    if stock < quantity:
        raise HTTPException(status_code=400, detail=f"Not enough stock. Only {stock} available.")


def reserve_stock(cursor, product_id: int, quantity: int) -> None:
    """Subtract the units from the stock, only if they are still available.

    The condition in the UPDATE protects against two orders buying the last
    units at the same time.
    """
    cursor.execute(
        "UPDATE Product SET stock = stock - ? WHERE product_id = ? AND stock >= ?",
        (quantity, product_id, quantity),
    )
    if cursor.rowcount == 0:
        raise HTTPException(status_code=400, detail="Not enough stock for this product.")


# --- WRITE ENDPOINTS ---

@router.post(
    "",
    status_code=201,
    summary="Create an order",
    responses={
        400: {"description": "Not enough stock"},
        404: {"description": "The user or the product does not exist"},
    },
)
def create_order(order: OrderCreate):
    """Create an order with one product (FR4, FR5).

    It validates the user, the product and the stock, saves the order and its
    line item, and subtracts the stock, all in one transaction.
    """
    conn = get_connection()
    try:
        cursor = conn.cursor()

        fetch_user(cursor, order.user_id)
        _, price, stock = fetch_product(cursor, order.product_id)
        check_stock(stock, order.quantity)

        total_amount = round(price * order.quantity, 2)
        current_date = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        cursor.execute(
            'INSERT INTO "Order" (user_id, total_amount, status, date) VALUES (?, ?, ?, ?)',
            (order.user_id, total_amount, STATUS_COMPLETED, current_date),
        )
        new_order_id = cursor.lastrowid

        cursor.execute(
            "INSERT INTO Order_items (order_id, product_id, quantity) VALUES (?, ?, ?)",
            (new_order_id, order.product_id, order.quantity),
        )
        reserve_stock(cursor, order.product_id, order.quantity)

        conn.commit()
    except HTTPException:
        conn.rollback()
        raise
    except sqlite3.Error:
        conn.rollback()
        raise HTTPException(status_code=500, detail="Database error while processing the order")
    finally:
        conn.close()

    return {
        "message": "Order processed successfully! 🎉",
        "order_id": new_order_id,
        "total_paid": total_amount,
        "remaining_stock": stock - order.quantity,
    }


@router.post(
    "/{order_id}/items",
    status_code=201,
    summary="Add a product to an order",
    responses={
        400: {"description": "Not enough stock"},
        404: {"description": "The order or the product does not exist"},
    },
)
def add_order_item(order_id: int, item: OrderItemCreate):
    """Add another product to an existing order (FR5).

    If the product is already in the order, its quantity is increased. The
    order total and the product stock are updated in the same transaction.
    """
    conn = get_connection()
    try:
        cursor = conn.cursor()

        cursor.execute('SELECT total_amount FROM "Order" WHERE order_id = ?', (order_id,))
        order_row = cursor.fetchone()
        if order_row is None:
            raise HTTPException(status_code=404, detail=f"Order with ID {order_id} not found")

        _, price, stock = fetch_product(cursor, item.product_id)
        check_stock(stock, item.quantity)

        # The junction table keeps one line per product in each order.
        cursor.execute(
            "SELECT order_item_id, quantity FROM Order_items WHERE order_id = ? AND product_id = ?",
            (order_id, item.product_id),
        )
        line = cursor.fetchone()
        if line:
            line_quantity = line[1] + item.quantity
            cursor.execute(
                "UPDATE Order_items SET quantity = ? WHERE order_item_id = ?",
                (line_quantity, line[0]),
            )
        else:
            line_quantity = item.quantity
            cursor.execute(
                "INSERT INTO Order_items (order_id, product_id, quantity) VALUES (?, ?, ?)",
                (order_id, item.product_id, item.quantity),
            )

        reserve_stock(cursor, item.product_id, item.quantity)

        new_total = round(order_row[0] + price * item.quantity, 2)
        cursor.execute('UPDATE "Order" SET total_amount = ? WHERE order_id = ?', (new_total, order_id))

        conn.commit()
    except HTTPException:
        conn.rollback()
        raise
    except sqlite3.Error:
        conn.rollback()
        raise HTTPException(status_code=500, detail="Database error while updating the order")
    finally:
        conn.close()

    return {
        "message": "Item added to the order",
        "order_id": order_id,
        "product_id": item.product_id,
        "quantity": line_quantity,
        "order_total": new_total,
        "remaining_stock": stock - item.quantity,
    }


# --- READ ENDPOINTS ---

@router.get("", summary="List orders")
def get_order_history(user_id: Optional[int] = None):
    """Return the order history, newest first.

    Use the optional `user_id` query parameter to get only the orders of one
    customer.
    """
    sql = f'SELECT {ORDER_COLUMNS} FROM "Order"'
    params = ()
    if user_id is not None:
        sql += " WHERE user_id = ?"
        params = (user_id,)
    sql += " ORDER BY order_id DESC"

    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(sql, params)
        rows = cursor.fetchall()
    finally:
        conn.close()

    return {"orders": [row_to_order(row) for row in rows]}


@router.get(
    "/{order_id}",
    summary="Get one order",
    responses={404: {"description": "The order does not exist"}},
)
def get_single_order(order_id: int):
    """Return one order with the products (and quantities) it contains."""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(f'SELECT {ORDER_COLUMNS} FROM "Order" WHERE order_id = ?', (order_id,))
        row = cursor.fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail=f"Order with ID {order_id} not found")

        cursor.execute(
            "SELECT product_id, quantity FROM Order_items WHERE order_id = ? ORDER BY order_item_id",
            (order_id,),
        )
        items = [{"product_id": item[0], "quantity": item[1]} for item in cursor.fetchall()]
    finally:
        conn.close()

    return {**row_to_order(row), "items": items}


@router.get(
    "/{order_id}/invoice",
    summary="Get the invoice of an order",
    responses={404: {"description": "The order does not exist"}},
)
def get_invoice(order_id: int):
    """Return the invoice of an order (FR7).

    The data is compiled with one query that joins four tables: "Order",
    User (customer), Order_items and Product. Each line shows the product
    name, its current unit price, the quantity and the subtotal.
    """
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT o.order_id, o.date, o.status, o.total_amount,
                   u.user_id, u.name, u.email,
                   p.product_id, p.name, p.price, oi.quantity
            FROM "Order" AS o
            LEFT JOIN User AS u ON u.user_id = o.user_id
            LEFT JOIN Order_items AS oi ON oi.order_id = o.order_id
            LEFT JOIN Product AS p ON p.product_id = oi.product_id
            WHERE o.order_id = ?
            ORDER BY oi.order_item_id
            """,
            (order_id,),
        )
        rows = cursor.fetchall()
    finally:
        conn.close()

    if not rows:
        raise HTTPException(status_code=404, detail=f"Order with ID {order_id} not found")

    header = rows[0]
    items = []
    for row in rows:
        quantity = row[10]
        if quantity is None:
            continue  # The order has no line items yet.
        unit_price = row[9] if row[9] is not None else 0.0  # The product was deleted.
        items.append({
            "product_id": row[7],
            "product_name": row[8] if row[8] is not None else "(deleted product)",
            "unit_price": unit_price,
            "quantity": quantity,
            "subtotal": round(unit_price * quantity, 2),
        })

    customer = None
    if header[4] is not None:
        customer = {"user_id": header[4], "name": header[5], "email": header[6]}

    return {
        "invoice_number": header[0],
        "date": header[1],
        "status": header[2],
        "customer": customer,
        "items": items,
        "total": header[3],
    }
