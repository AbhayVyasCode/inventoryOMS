"""Tests for the product endpoints."""

from __future__ import annotations


def test_create_product(client):
    resp = client.post(
        "/products",
        json={
            "name": "Gadget",
            "sku": "GAD-1",
            "description": "A gadget",
            "price": 12.5,
            "quantity": 30,
        },
    )
    assert resp.status_code == 201
    body = resp.json()
    assert body["id"] > 0
    assert body["name"] == "Gadget"
    assert body["sku"] == "GAD-1"
    assert body["price"] == 12.5
    assert body["quantity"] == 30
    assert body["is_low_stock"] is False
    assert "created_at" in body and "updated_at" in body


def test_create_product_low_stock_flag(make_product):
    product = make_product(sku="LOW-1", quantity=3, low_stock_threshold=10)
    assert product["is_low_stock"] is True


def test_list_products_newest_first(client, make_product):
    make_product(sku="A-1")
    make_product(sku="B-2")
    resp = client.get("/products")
    assert resp.status_code == 200
    skus = [p["sku"] for p in resp.json()]
    assert skus[0] == "B-2"  # newest first
    assert skus[1] == "A-1"


def test_list_products_search(client, make_product):
    make_product(name="Red Mug", sku="MUG-RED")
    make_product(name="Blue Plate", sku="PLATE-BLUE")
    resp = client.get("/products", params={"search": "mug"})
    assert resp.status_code == 200
    results = resp.json()
    assert len(results) == 1
    assert results[0]["sku"] == "MUG-RED"

    # Search by SKU substring (case-insensitive).
    resp = client.get("/products", params={"search": "blue"})
    assert len(resp.json()) == 1


def test_list_products_low_stock_filter(client, make_product):
    make_product(sku="OK-1", quantity=100, low_stock_threshold=10)
    make_product(sku="LOW-1", quantity=2, low_stock_threshold=10)
    resp = client.get("/products", params={"low_stock": "true"})
    assert resp.status_code == 200
    results = resp.json()
    assert len(results) == 1
    assert results[0]["sku"] == "LOW-1"


def test_get_product(client, make_product):
    product = make_product(sku="GET-1")
    resp = client.get(f"/products/{product['id']}")
    assert resp.status_code == 200
    assert resp.json()["id"] == product["id"]


def test_get_product_404(client):
    resp = client.get("/products/9999")
    assert resp.status_code == 404


def test_update_product_partial(client, make_product):
    product = make_product(sku="UPD-1", price=10.0, quantity=5)
    resp = client.put(
        f"/products/{product['id']}",
        json={"price": 99.99},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["price"] == 99.99
    assert body["quantity"] == 5  # unchanged


def test_update_product_404(client):
    resp = client.put("/products/9999", json={"price": 1.0})
    assert resp.status_code == 404


def test_duplicate_sku_409_on_create(client, make_product):
    make_product(sku="DUP-1")
    resp = client.post(
        "/products",
        json={"name": "Other", "sku": "DUP-1", "price": 1.0, "quantity": 1},
    )
    assert resp.status_code == 409


def test_duplicate_sku_409_on_update(client, make_product):
    make_product(sku="EXIST-1")
    other = make_product(sku="OTHER-1")
    resp = client.put(f"/products/{other['id']}", json={"sku": "EXIST-1"})
    assert resp.status_code == 409


def test_negative_price_422(client):
    resp = client.post(
        "/products",
        json={"name": "Bad", "sku": "BAD-1", "price": -5, "quantity": 1},
    )
    assert resp.status_code == 422


def test_negative_quantity_422(client):
    resp = client.post(
        "/products",
        json={"name": "Bad", "sku": "BAD-2", "price": 5, "quantity": -1},
    )
    assert resp.status_code == 422


def test_delete_product(client, make_product):
    product = make_product(sku="DEL-1")
    resp = client.delete(f"/products/{product['id']}")
    assert resp.status_code == 204
    assert client.get(f"/products/{product['id']}").status_code == 404


def test_delete_product_404(client):
    resp = client.delete("/products/9999")
    assert resp.status_code == 404


def test_delete_product_referenced_by_order_409(client, make_product, make_customer):
    product = make_product(sku="REF-1", quantity=10, price=5.0)
    customer = make_customer()
    order_resp = client.post(
        "/orders",
        json={
            "customer_id": customer["id"],
            "items": [{"product_id": product["id"], "quantity": 2}],
        },
    )
    assert order_resp.status_code == 201

    resp = client.delete(f"/products/{product['id']}")
    assert resp.status_code == 409
