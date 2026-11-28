from typing import Literal, Optional

from pydantic import BaseModel, Field  # type: ignore[import-not-found]

# Simple regular expression to validate the format of an email address.
EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


# ---------- Order module schemas (FR4, FR5) ----------

class OrderCreate(BaseModel):
    """Data required to create an order with a first product."""
    user_id: int
    product_id: int
    quantity: int = Field(gt=0)

    model_config = {
        "json_schema_extra": {"examples": [{"user_id": 1, "product_id": 2, "quantity": 3}]}
    }


class OrderItemCreate(BaseModel):
    """Data required to add another product to an existing order."""
    product_id: int
    quantity: int = Field(gt=0)

    model_config = {
        "json_schema_extra": {"examples": [{"product_id": 4, "quantity": 1}]}
    }


# ---------- Product module schemas (FR2, FR6) ----------

class ProductCreate(BaseModel):
    """Data required to register a product."""
    name: str = Field(min_length=1, max_length=100)
    price: float = Field(gt=0)
    stock: int = Field(ge=0)         # ge=0 means Greater than or equal to 0

    model_config = {
        "json_schema_extra": {"examples": [{"name": "Wireless Mouse", "price": 25.5, "stock": 40}]}
    }


class ProductUpdate(BaseModel):
    """Fields that can be changed on an existing product (all optional)."""
    price: float = Field(None, gt=0)
    stock: int = Field(None, ge=0)

    model_config = {
        "json_schema_extra": {"examples": [{"price": 29.9, "stock": 60}]}
    }


# ---------- User module schemas (FR1) ----------

class UserCreate(BaseModel):
    """Data required to register a user."""
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(pattern=EMAIL_PATTERN)
    password: str = Field(min_length=6, max_length=100)
    role: Literal["customer", "admin"] = "customer"


class UserLogin(BaseModel):
    """Data required to log in."""
    email: str = Field(pattern=EMAIL_PATTERN)
    password: str


class UserUpdate(BaseModel):
    """Fields that can be changed on an existing user (all optional)."""
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    role: Optional[Literal["customer", "admin"]] = None