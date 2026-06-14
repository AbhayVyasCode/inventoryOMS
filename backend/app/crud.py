"""Database operations and business logic.

All functions raise :class:`fastapi.HTTPException` with the correct status
codes so routers can stay thin. Stock validation, snapshotting and the
all-or-nothing transactional order flow live here.
"""

from __future__ import annotations

from decimal import ROUND_HALF_UP, Decimal
from typing import List, Optional

from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from . import models, schemas
from .config import settings

TWO_PLACES = Decimal("0.01")


def _money(value) -> Decimal:
    """Normalise a numeric value to a 2-decimal Decimal."""
    if not isinstance(value, Decimal):
        value = Decimal(str(value))
    return value.quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def _effective_threshold(product: models.Product) -> int:
    """Per-product threshold, falling back to the global setting if unset."""
    if product.low_stock_threshold is not None:
        return product.low_stock_threshold
    return settings.LOW_STOCK_THRESHOLD


def _product_out(product: models.Product) -> schemas.ProductOut:
    """Build a ProductOut, computing the ``is_low_stock`` flag."""
    out = schemas.ProductOut.model_validate(product)
    out.is_low_stock = product.quantity <= _effective_threshold(product)
    return out


def _order_out(order: models.Order) -> schemas.OrderOut:
    """Build an OrderOut including the denormalised customer name."""
    return schemas.OrderOut(
        id=order.id,
        customer_id=order.customer_id,
        customer_name=order.customer.full_name if order.customer else "",
        status=order.status,
        total_amount=order.total_amount,
        created_at=order.created_at,
        items=[schemas.OrderItemOut.model_validate(item) for item in order.items],
    )


# --------------------------------------------------------------------------- #
# Product CRUD
# --------------------------------------------------------------------------- #
def create_product(db: Session, payload: schemas.ProductCreate) -> schemas.ProductOut:
    existing = db.scalar(select(models.Product).where(models.Product.sku == payload.sku))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A product with SKU '{payload.sku}' already exists.",
        )

    product = models.Product(
        name=payload.name,
        sku=payload.sku,
        description=payload.description,
        price=_money(payload.price),
        quantity=payload.quantity,
        low_stock_threshold=payload.low_stock_threshold,
    )
    db.add(product)
    db.commit()
    db.refresh(product)
    return _product_out(product)


def list_products(
    db: Session,
    search: Optional[str] = None,
    low_stock: bool = False,
) -> List[schemas.ProductOut]:
    stmt = select(models.Product)

    if search:
        term = f"%{search.strip().lower()}%"
        stmt = stmt.where(
            or_(
                func.lower(models.Product.name).like(term),
                func.lower(models.Product.sku).like(term),
            )
        )

    stmt = stmt.order_by(models.Product.id.desc())
    products = list(db.scalars(stmt).all())

    results = [_product_out(p) for p in products]
    if low_stock:
        results = [p for p in results if p.is_low_stock]
    return results


def get_product(db: Session, product_id: int) -> models.Product:
    product = db.get(models.Product, product_id)
    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product with id {product_id} not found.",
        )
    return product


def get_product_out(db: Session, product_id: int) -> schemas.ProductOut:
    return _product_out(get_product(db, product_id))


def update_product(
    db: Session, product_id: int, payload: schemas.ProductUpdate
) -> schemas.ProductOut:
    product = get_product(db, product_id)
    data = payload.model_dump(exclude_unset=True)

    new_sku = data.get("sku")
    if new_sku is not None and new_sku != product.sku:
        clash = db.scalar(select(models.Product).where(models.Product.sku == new_sku))
        if clash is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"A product with SKU '{new_sku}' already exists.",
            )

    if "price" in data and data["price"] is not None:
        data["price"] = _money(data["price"])

    for field, value in data.items():
        setattr(product, field, value)

    db.commit()
    db.refresh(product)
    return _product_out(product)


def delete_product(db: Session, product_id: int) -> None:
    product = get_product(db, product_id)

    referenced = db.scalar(
        select(func.count())
        .select_from(models.OrderItem)
        .where(models.OrderItem.product_id == product_id)
    )
    if referenced:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Cannot delete product '{product.name}' because it is "
                f"referenced by {referenced} existing order item(s)."
            ),
        )

    db.delete(product)
    db.commit()


# --------------------------------------------------------------------------- #
# Customer CRUD
# --------------------------------------------------------------------------- #
def create_customer(
    db: Session, payload: schemas.CustomerCreate
) -> schemas.CustomerOut:
    existing = db.scalar(
        select(models.Customer).where(models.Customer.email == payload.email)
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A customer with email '{payload.email}' already exists.",
        )

    customer = models.Customer(
        full_name=payload.full_name,
        email=str(payload.email),
        phone=payload.phone,
    )
    db.add(customer)
    db.commit()
    db.refresh(customer)
    return schemas.CustomerOut.model_validate(customer)


def list_customers(db: Session) -> List[schemas.CustomerOut]:
    customers = db.scalars(
        select(models.Customer).order_by(models.Customer.id.desc())
    ).all()
    return [schemas.CustomerOut.model_validate(c) for c in customers]


def get_customer(db: Session, customer_id: int) -> models.Customer:
    customer = db.get(models.Customer, customer_id)
    if customer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Customer with id {customer_id} not found.",
        )
    return customer


def get_customer_out(db: Session, customer_id: int) -> schemas.CustomerOut:
    return schemas.CustomerOut.model_validate(get_customer(db, customer_id))


def delete_customer(db: Session, customer_id: int) -> None:
    customer = get_customer(db, customer_id)

    order_count = db.scalar(
        select(func.count())
        .select_from(models.Order)
        .where(models.Order.customer_id == customer_id)
    )
    if order_count:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Cannot delete customer '{customer.full_name}' because they "
                f"have {order_count} existing order(s)."
            ),
        )

    db.delete(customer)
    db.commit()


# --------------------------------------------------------------------------- #
# Order CRUD + business logic
# --------------------------------------------------------------------------- #
def _load_order(db: Session, order_id: int) -> models.Order:
    order = db.scalar(
        select(models.Order)
        .where(models.Order.id == order_id)
        .options(
            selectinload(models.Order.items),
            selectinload(models.Order.customer),
        )
    )
    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Order with id {order_id} not found.",
        )
    return order


def create_order(db: Session, payload: schemas.OrderCreate) -> schemas.OrderOut:
    """Create an order atomically.

    Performs ALL validation (customer exists, every product exists, stock is
    sufficient for each line) before any mutation. If anything fails, no
    stock is changed and no order is created.
    """
    # 1. Validate customer.
    customer = db.get(models.Customer, payload.customer_id)
    if customer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Customer with id {payload.customer_id} not found.",
        )

    # 2. Aggregate requested quantities per product (handles duplicate lines).
    requested: dict[int, int] = {}
    for item in payload.items:
        requested[item.product_id] = requested.get(item.product_id, 0) + item.quantity

    # 3. Load every product and validate existence + stock up-front.
    #
    # On databases that support row-level locking (e.g. PostgreSQL) we acquire
    # ``SELECT ... FOR UPDATE`` on each product row so that concurrent order
    # creations serialise on the same product and cannot oversell. SQLite does
    # not support (and silently ignores) FOR UPDATE, so we skip the locking
    # hint there to keep its single-writer behaviour unchanged.
    supports_for_update = db.bind is not None and db.bind.dialect.name != "sqlite"
    products: dict[int, models.Product] = {}
    # Lock products in a deterministic order to avoid deadlocks between
    # concurrent orders touching overlapping product sets.
    for product_id in sorted(requested):
        qty = requested[product_id]
        if supports_for_update:
            product = db.get(
                models.Product, product_id, with_for_update=True
            )
        else:
            product = db.get(models.Product, product_id)
        if product is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Product with id {product_id} not found.",
            )
        if product.quantity < qty:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Insufficient stock for product '{product.name}' "
                    f"(id {product_id}): requested {qty}, available "
                    f"{product.quantity}."
                ),
            )
        products[product_id] = product

    # 4. All checks passed — build the order and mutate stock in one go.
    order = models.Order(customer_id=customer.id, status="confirmed")
    total = Decimal("0.00")

    for item in payload.items:
        product = products[item.product_id]
        unit_price = _money(product.price)
        subtotal = _money(unit_price * item.quantity)
        total += subtotal

        order.items.append(
            models.OrderItem(
                product_id=product.id,
                product_name=product.name,
                quantity=item.quantity,
                unit_price=unit_price,
                subtotal=subtotal,
            )
        )

    # Reduce stock per aggregated request.
    for product_id, qty in requested.items():
        products[product_id].quantity -= qty

    order.total_amount = _money(total)

    db.add(order)
    db.commit()

    return _order_out(_load_order(db, order.id))


def list_orders(db: Session) -> List[schemas.OrderOut]:
    orders = db.scalars(
        select(models.Order)
        .order_by(models.Order.id.desc())
        .options(
            selectinload(models.Order.items),
            selectinload(models.Order.customer),
        )
    ).all()
    return [_order_out(o) for o in orders]


def get_order(db: Session, order_id: int) -> schemas.OrderOut:
    return _order_out(_load_order(db, order_id))


def delete_order(db: Session, order_id: int) -> None:
    """Cancel/delete an order and restore the stock for its line items.

    Each line item's quantity is added back to the corresponding product
    (if the product still exists). The order and its items are then removed.
    """
    order = _load_order(db, order_id)

    for item in order.items:
        product = db.get(models.Product, item.product_id)
        if product is not None:
            product.quantity += item.quantity

    db.delete(order)
    db.commit()


# --------------------------------------------------------------------------- #
# Dashboard aggregation
# --------------------------------------------------------------------------- #
def get_dashboard_summary(db: Session) -> schemas.DashboardSummary:
    total_products = db.scalar(select(func.count()).select_from(models.Product)) or 0
    total_customers = db.scalar(select(func.count()).select_from(models.Customer)) or 0
    total_orders = db.scalar(select(func.count()).select_from(models.Order)) or 0

    all_products = list(db.scalars(select(models.Product)).all())

    low_stock_products: List[schemas.ProductOut] = []
    inventory_value = Decimal("0.00")
    for product in all_products:
        out = _product_out(product)
        inventory_value += _money(product.price) * product.quantity
        if out.is_low_stock:
            low_stock_products.append(out)

    recent = db.scalars(
        select(models.Order)
        .order_by(models.Order.id.desc())
        .limit(5)
        .options(
            selectinload(models.Order.items),
            selectinload(models.Order.customer),
        )
    ).all()
    recent_orders = [_order_out(o) for o in recent]

    return schemas.DashboardSummary(
        total_products=total_products,
        total_customers=total_customers,
        total_orders=total_orders,
        low_stock_count=len(low_stock_products),
        total_inventory_value=float(_money(inventory_value)),
        low_stock_products=low_stock_products,
        recent_orders=recent_orders,
    )
