"""Tests for the order endpoints and stock business logic."""

from __future__ import annotations


def test_create_order_reduces_stock_and_computes_total(
    client, make_product, make_customer
):
    p1 = make_product(sku="OP-1", price=10.0, quantity=20)
    p2 = make_product(sku="OP-2", price=2.5, quantity=20)
    customer = make_customer()

    resp = client.post(
        "/orders",
        json={
            "customer_id": customer["id"],
            "items": [
                {"product_id": p1["id"], "quantity": 3},  # 30.00
                {"product_id": p2["id"], "quantity": 4},  # 10.00
            ],
        },
    )
    assert resp.status_code == 201
    body = resp.json()

    # Total computed by backend: 3*10 + 4*2.5 = 40.00
    assert body["total_amount"] == 40.0
    assert body["customer_name"] == customer["full_name"]
    assert body["status"] == "confirmed"
    assert len(body["items"]) == 2

    # Each line has snapshots.
    line1 = next(i for i in body["items"] if i["product_id"] == p1["id"])
    assert line1["unit_price"] == 10.0
    assert line1["subtotal"] == 30.0
    assert line1["product_name"] == p1["name"]

    # Stock reduced.
    assert client.get(f"/products/{p1['id']}").json()["quantity"] == 17
    assert client.get(f"/products/{p2['id']}").json()["quantity"] == 16


def test_create_order_insufficient_stock_400_no_partial_change(
    client, make_product, make_customer
):
    p1 = make_product(sku="ENOUGH", price=5.0, quantity=10)
    p2 = make_product(sku="TOOFEW", price=5.0, quantity=1)
    customer = make_customer()

    resp = client.post(
        "/orders",
        json={
            "customer_id": customer["id"],
            "items": [
                {"product_id": p1["id"], "quantity": 5},   # fine
                {"product_id": p2["id"], "quantity": 50},  # too many
            ],
        },
    )
    assert resp.status_code == 400
    assert "TOOFEW".lower() in resp.text.lower() or "Insufficient" in resp.text

    # NO stock should have changed (all-or-nothing).
    assert client.get(f"/products/{p1['id']}").json()["quantity"] == 10
    assert client.get(f"/products/{p2['id']}").json()["quantity"] == 1

    # No order created.
    assert client.get("/orders").json() == []


def test_create_order_customer_404(client, make_product):
    product = make_product(sku="CUST404", quantity=5, price=1.0)
    resp = client.post(
        "/orders",
        json={
            "customer_id": 9999,
            "items": [{"product_id": product["id"], "quantity": 1}],
        },
    )
    assert resp.status_code == 404


def test_create_order_product_404(client, make_customer):
    customer = make_customer()
    resp = client.post(
        "/orders",
        json={
            "customer_id": customer["id"],
            "items": [{"product_id": 9999, "quantity": 1}],
        },
    )
    assert resp.status_code == 404


def test_create_order_empty_items_422(client, make_customer):
    customer = make_customer()
    resp = client.post(
        "/orders",
        json={"customer_id": customer["id"], "items": []},
    )
    assert resp.status_code == 422


def test_create_order_zero_quantity_422(client, make_product, make_customer):
    product = make_product(sku="ZQ-1", quantity=10, price=1.0)
    customer = make_customer()
    resp = client.post(
        "/orders",
        json={
            "customer_id": customer["id"],
            "items": [{"product_id": product["id"], "quantity": 0}],
        },
    )
    assert resp.status_code == 422


def test_list_and_get_order(client, make_product, make_customer):
    product = make_product(sku="LG-1", quantity=10, price=3.0)
    customer = make_customer()
    created = client.post(
        "/orders",
        json={
            "customer_id": customer["id"],
            "items": [{"product_id": product["id"], "quantity": 2}],
        },
    ).json()

    list_resp = client.get("/orders")
    assert list_resp.status_code == 200
    assert len(list_resp.json()) == 1

    get_resp = client.get(f"/orders/{created['id']}")
    assert get_resp.status_code == 200
    assert get_resp.json()["id"] == created["id"]


def test_get_order_404(client):
    assert client.get("/orders/9999").status_code == 404


def test_delete_order_restores_stock(client, make_product, make_customer):
    product = make_product(sku="RESTORE-1", quantity=10, price=4.0)
    customer = make_customer()

    order = client.post(
        "/orders",
        json={
            "customer_id": customer["id"],
            "items": [{"product_id": product["id"], "quantity": 6}],
        },
    ).json()
    assert client.get(f"/products/{product['id']}").json()["quantity"] == 4

    resp = client.delete(f"/orders/{order['id']}")
    assert resp.status_code == 204

    # Stock restored.
    assert client.get(f"/products/{product['id']}").json()["quantity"] == 10
    # Order gone.
    assert client.get(f"/orders/{order['id']}").status_code == 404


def test_delete_order_404(client):
    assert client.delete("/orders/9999").status_code == 404
