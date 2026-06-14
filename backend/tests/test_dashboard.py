"""Tests for the dashboard summary endpoint."""

from __future__ import annotations


def test_dashboard_empty(client):
    resp = client.get("/dashboard/summary")
    assert resp.status_code == 200
    body = resp.json()
    assert body["total_products"] == 0
    assert body["total_customers"] == 0
    assert body["total_orders"] == 0
    assert body["low_stock_count"] == 0
    assert body["total_inventory_value"] == 0
    assert body["low_stock_products"] == []
    assert body["recent_orders"] == []


def test_dashboard_counts_and_low_stock(client, make_product, make_customer):
    # Two healthy products, one low-stock product.
    make_product(sku="DH-1", price=10.0, quantity=100, low_stock_threshold=10)
    make_product(sku="DH-2", price=5.0, quantity=50, low_stock_threshold=10)
    make_product(sku="DH-LOW", price=2.0, quantity=3, low_stock_threshold=10)

    make_customer(email="dash@example.com")

    resp = client.get("/dashboard/summary")
    assert resp.status_code == 200
    body = resp.json()

    assert body["total_products"] == 3
    assert body["total_customers"] == 1
    assert body["low_stock_count"] == 1
    assert len(body["low_stock_products"]) == 1
    assert body["low_stock_products"][0]["sku"] == "DH-LOW"

    # Inventory value = 10*100 + 5*50 + 2*3 = 1000 + 250 + 6 = 1256.0
    assert body["total_inventory_value"] == 1256.0


def test_dashboard_recent_orders(client, make_product, make_customer):
    product = make_product(sku="DR-1", price=10.0, quantity=1000)
    customer = make_customer()

    for _ in range(6):
        resp = client.post(
            "/orders",
            json={
                "customer_id": customer["id"],
                "items": [{"product_id": product["id"], "quantity": 1}],
            },
        )
        assert resp.status_code == 201

    body = client.get("/dashboard/summary").json()
    assert body["total_orders"] == 6
    # Capped at 5 most recent.
    assert len(body["recent_orders"]) == 5
