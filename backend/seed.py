"""Idempotent database seeding script.

Inserts a set of sample products, customers and a couple of orders, but only
when the corresponding tables are empty, so it is safe to run repeatedly.

Run from the ``backend/`` directory::

    python seed.py
    # or
    python -m seed
"""

from __future__ import annotations

from decimal import Decimal

from app.database import SessionLocal, init_db
from app.models import Customer, Order, OrderItem, Product

SAMPLE_PRODUCTS = [
    # name, sku, description, price, quantity, low_stock_threshold
    ("Wireless Mouse", "WM-001", "Ergonomic 2.4GHz wireless mouse", "24.99", 150, 20),
    ("Mechanical Keyboard", "KB-100", "RGB mechanical keyboard, blue switches", "79.50", 60, 15),
    ("USB-C Hub", "HUB-7P", "7-in-1 USB-C hub with HDMI & PD", "39.00", 8, 10),
    ("27\" Monitor", "MON-27", "27-inch 1440p IPS monitor", "229.99", 25, 5),
    ("Laptop Stand", "LS-ALU", "Aluminium adjustable laptop stand", "34.95", 5, 10),
    ("Noise-Cancelling Headphones", "HP-NC", "Over-ear ANC headphones", "149.00", 40, 12),
    ("Webcam 1080p", "CAM-1080", "Full HD webcam with privacy shutter", "45.00", 0, 10),
    ("Desk Mat", "DM-XL", "Extra-large felt desk mat", "19.99", 200, 25),
]

SAMPLE_CUSTOMERS = [
    # full_name, email, phone
    ("Alice Johnson", "alice.johnson@example.com", "+1-555-0101"),
    ("Bob Smith", "bob.smith@example.com", "+1-555-0102"),
    ("Carla Diaz", "carla.diaz@example.com", "+1-555-0103"),
    ("David Lee", "david.lee@example.com", "+1-555-0104"),
]


def _seed_products(db) -> bool:
    if db.query(Product).count() > 0:
        print("Products already present — skipping product seed.")
        return False
    for name, sku, desc, price, qty, threshold in SAMPLE_PRODUCTS:
        db.add(
            Product(
                name=name,
                sku=sku,
                description=desc,
                price=Decimal(price),
                quantity=qty,
                low_stock_threshold=threshold,
            )
        )
    db.commit()
    print(f"Seeded {len(SAMPLE_PRODUCTS)} products.")
    return True


def _seed_customers(db) -> bool:
    if db.query(Customer).count() > 0:
        print("Customers already present — skipping customer seed.")
        return False
    for full_name, email, phone in SAMPLE_CUSTOMERS:
        db.add(Customer(full_name=full_name, email=email, phone=phone))
    db.commit()
    print(f"Seeded {len(SAMPLE_CUSTOMERS)} customers.")
    return True


def _seed_orders(db) -> bool:
    if db.query(Order).count() > 0:
        print("Orders already present — skipping order seed.")
        return False

    customers = db.query(Customer).order_by(Customer.id).all()
    products = {p.sku: p for p in db.query(Product).all()}
    if not customers or not products:
        print("Cannot seed orders without customers and products.")
        return False

    # Helper to build an order, snapshot prices and reduce stock.
    def make_order(customer: Customer, lines: list[tuple[str, int]]) -> None:
        order = Order(customer_id=customer.id, status="confirmed")
        total = Decimal("0.00")
        for sku, qty in lines:
            product = products[sku]
            if product.quantity < qty:
                # Keep seed robust: skip lines that would oversell.
                continue
            unit_price = Decimal(str(product.price))
            subtotal = (unit_price * qty).quantize(Decimal("0.01"))
            total += subtotal
            order.items.append(
                OrderItem(
                    product_id=product.id,
                    product_name=product.name,
                    quantity=qty,
                    unit_price=unit_price,
                    subtotal=subtotal,
                )
            )
            product.quantity -= qty
        order.total_amount = total.quantize(Decimal("0.01"))
        db.add(order)

    make_order(customers[0], [("WM-001", 2), ("KB-100", 1)])
    make_order(customers[1], [("MON-27", 1), ("DM-XL", 1)])

    db.commit()
    print("Seeded 2 sample orders.")
    return True


def seed() -> None:
    """Run the full idempotent seed."""
    init_db()
    db = SessionLocal()
    try:
        _seed_products(db)
        _seed_customers(db)
        _seed_orders(db)
        print("Seeding complete.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
