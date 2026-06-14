"""Pydantic v2 schemas for request/response validation and serialization.

Monetary values use ``Decimal`` internally and serialize as JSON numbers
rounded to 2 decimal places.
"""

from __future__ import annotations

from datetime import datetime
from decimal import ROUND_HALF_UP, Decimal
from typing import List, Optional

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_serializer,
    field_validator,
)

TWO_PLACES = Decimal("0.01")


def _round_money(value: Decimal) -> float:
    """Round a Decimal to 2 places (half-up) and return as float for JSON."""
    if not isinstance(value, Decimal):
        value = Decimal(str(value))
    return float(value.quantize(TWO_PLACES, rounding=ROUND_HALF_UP))


# --------------------------------------------------------------------------- #
# Product schemas
# --------------------------------------------------------------------------- #
class ProductBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    sku: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    price: Decimal = Field(..., ge=0)
    quantity: int = Field(0, ge=0)
    low_stock_threshold: int = Field(10, ge=0)

    @field_validator("name", "sku")
    @classmethod
    def _strip_required(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("must not be empty")
        return v


class ProductCreate(ProductBase):
    """Payload for creating a product."""


class ProductUpdate(BaseModel):
    """Partial update payload — every field is optional."""

    name: Optional[str] = Field(None, min_length=1, max_length=255)
    sku: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    price: Optional[Decimal] = Field(None, ge=0)
    quantity: Optional[int] = Field(None, ge=0)
    low_stock_threshold: Optional[int] = Field(None, ge=0)

    @field_validator("name", "sku")
    @classmethod
    def _strip_optional(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        v = v.strip()
        if not v:
            raise ValueError("must not be empty")
        return v


class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    sku: str
    description: Optional[str] = None
    price: Decimal
    quantity: int
    low_stock_threshold: int
    is_low_stock: bool = False
    created_at: datetime
    updated_at: datetime

    @field_serializer("price")
    def _ser_price(self, value: Decimal) -> float:
        return _round_money(value)


# --------------------------------------------------------------------------- #
# Customer schemas
# --------------------------------------------------------------------------- #
class CustomerCreate(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=255)
    email: EmailStr
    phone: str = Field(..., min_length=1, max_length=50)

    @field_validator("full_name", "phone")
    @classmethod
    def _strip_required(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("must not be empty")
        return v


class CustomerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: EmailStr
    phone: str
    created_at: datetime


# --------------------------------------------------------------------------- #
# Order schemas
# --------------------------------------------------------------------------- #
class OrderItemCreate(BaseModel):
    product_id: int = Field(..., gt=0)
    quantity: int = Field(..., gt=0)


class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    product_name: str
    quantity: int
    unit_price: Decimal
    subtotal: Decimal

    @field_serializer("unit_price", "subtotal")
    def _ser_money(self, value: Decimal) -> float:
        return _round_money(value)


class OrderCreate(BaseModel):
    customer_id: int = Field(..., gt=0)
    items: List[OrderItemCreate] = Field(..., min_length=1)


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    customer_id: int
    customer_name: str
    status: str
    total_amount: Decimal
    created_at: datetime
    items: List[OrderItemOut]

    @field_serializer("total_amount")
    def _ser_total(self, value: Decimal) -> float:
        return _round_money(value)


# --------------------------------------------------------------------------- #
# Dashboard schema
# --------------------------------------------------------------------------- #
class DashboardSummary(BaseModel):
    total_products: int
    total_customers: int
    total_orders: int
    low_stock_count: int
    total_inventory_value: float
    low_stock_products: List[ProductOut]
    recent_orders: List[OrderOut]


# --------------------------------------------------------------------------- #
# Generic message schema
# --------------------------------------------------------------------------- #
class Message(BaseModel):
    detail: str
