"""Product module: catalog and inventory management (FR2, FR3, FR6).

Exposes REST endpoints with FastAPI to list, create, update and delete
products. Product names are stored in lowercase to avoid duplicates (NFR1).
"""

from typing import Optional

from fastapi import APIRouter, HTTPException

from app.database import get_connection
from app.schemas import ProductCreate, ProductUpdate

# Router with prefix and tag to group the routes in Swagger UI.
router = APIRouter(
    prefix="/products",
    tags=["Products"]
)


def row_to_product(row) -> dict:
    """Convert a row of the Product table into a dictionary."""
    return {
        "product_id": row[0],
        "name": row[1],
        "price": row[2],
        "stock": row[3],
    }


# --- READ ENDPOINTS ---

@router.get("", summary="List products")
def get_products(max_stock: Optional[int] = None):
    """Return the product catalog (FR3).

    Use the optional `max_stock` query parameter to get only the products whose
    stock is that value or lower, for example `/products?max_stock=5` for a
    low-stock report.
    """
    sql = "SELECT product_id, name, price, stock FROM Product"
    params = ()
    if max_stock is not None:
        sql += " WHERE stock <= ?"
        params = (max_stock,)

    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(sql, params)
        rows = cursor.fetchall()
    finally:
        conn.close()

    return {"products": [row_to_product(row) for row in rows]}


@router.get(
    "/{product_id}",
    summary="Get one product",
    responses={404: {"description": "The product does not exist"}},
)
def get_single_product(product_id: int):
    """Return a single product by its identifier."""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT product_id, name, price, stock FROM Product WHERE product_id = ?",
            (product_id,),
        )
        row = cursor.fetchone()
    finally:
        conn.close()

    if row is None:
        raise HTTPException(status_code=404, detail=f"Product with ID {product_id} not found")
    return row_to_product(row)


# --- WRITE ENDPOINTS (Admin Tools) ---

@router.post(
    "",
    status_code=201,
    summary="Create a product",
    responses={400: {"description": "A product with the same name already exists"}},
)
def create_product(product: ProductCreate):
    """Register a new product (FR2). The name is saved in lowercase."""
    name = product.name.strip().lower()

    conn = get_connection()
    try:
        cursor = conn.cursor()

        # Check if a product with the same name already exists (case-insensitive check).
        cursor.execute("SELECT product_id FROM Product WHERE name = ?", (name,))
        if cursor.fetchone():
            raise HTTPException(status_code=400, detail=f"Product with name '{product.name}' already exists.")

        cursor.execute(
            "INSERT INTO Product (name, price, stock) VALUES (?, ?, ?)",
            (name, product.price, product.stock),
        )
        conn.commit()
        new_id = cursor.lastrowid
    finally:
        conn.close()

    return {
        "message": "Product created successfully! 📦",
        "product_id": new_id,
        "name": name,
        "price": product.price,
        "stock": product.stock,
    }


@router.put(
    "/{product_id}",
    summary="Update price and/or stock",
    responses={
        400: {"description": "No fields were provided to update"},
        404: {"description": "The product does not exist"},
    },
)
def update_product(product_id: int, product_update: ProductUpdate):
    """Change the price and/or the stock of a product (FR6).

    Only the fields sent in the request body are modified.
    """
    changes = product_update.model_dump(exclude_none=True)
    if not changes:
        raise HTTPException(status_code=400, detail="No fields were provided to update")

    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT price, stock FROM Product WHERE product_id = ?", (product_id,))
        current = cursor.fetchone()
        if current is None:
            raise HTTPException(status_code=404, detail=f"Product with ID {product_id} not found")

        new_price = changes.get("price", current[0])
        new_stock = changes.get("stock", current[1])
        cursor.execute(
            "UPDATE Product SET price = ?, stock = ? WHERE product_id = ?",
            (new_price, new_stock, product_id),
        )
        conn.commit()
    finally:
        conn.close()

    return {
        "message": "Product updated successfully 🔄",
        "product_id": product_id,
        "new_price": new_price,
        "new_stock": new_stock,
    }


@router.delete(
    "/{product_id}",
    summary="Delete a product",
    responses={
        404: {"description": "The product does not exist"},
        409: {"description": "The product is part of existing orders"},
    },
)
def delete_product(product_id: int):
    """Delete a product (FR6).

    A product that already appears in an order cannot be deleted, so the
    invoices of past orders keep their information.
    """
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT product_id FROM Product WHERE product_id = ?", (product_id,))
        if cursor.fetchone() is None:
            raise HTTPException(status_code=404, detail=f"Product with ID {product_id} not found")

        cursor.execute("SELECT 1 FROM Order_items WHERE product_id = ? LIMIT 1", (product_id,))
        if cursor.fetchone():
            raise HTTPException(
                status_code=409,
                detail="Cannot delete a product that is part of existing orders",
            )

        cursor.execute("DELETE FROM Product WHERE product_id = ?", (product_id,))
        conn.commit()
    finally:
        conn.close()

    return {
        "message": "Product deleted successfully 🗑️",
        "product_id": product_id,
    }
