"""Tests for the customer endpoints."""

from __future__ import annotations


def test_create_customer(client):
    resp = client.post(
        "/customers",
        json={
            "full_name": "Jane Doe",
            "email": "jane.doe@example.com",
            "phone": "+1-555-1234",
        },
    )
    assert resp.status_code == 201
    body = resp.json()
    assert body["id"] > 0
    assert body["email"] == "jane.doe@example.com"
    assert "created_at" in body


def test_list_customers_newest_first(client, make_customer):
    make_customer(email="first@example.com")
    make_customer(email="second@example.com")
    resp = client.get("/customers")
    assert resp.status_code == 200
    emails = [c["email"] for c in resp.json()]
    assert emails[0] == "second@example.com"


def test_get_customer(client, make_customer):
    customer = make_customer(email="get@example.com")
    resp = client.get(f"/customers/{customer['id']}")
    assert resp.status_code == 200
    assert resp.json()["id"] == customer["id"]


def test_get_customer_404(client):
    assert client.get("/customers/9999").status_code == 404


def test_duplicate_email_409(client, make_customer):
    make_customer(email="dup@example.com")
    resp = client.post(
        "/customers",
        json={
            "full_name": "Another",
            "email": "dup@example.com",
            "phone": "+1-555-9999",
        },
    )
    assert resp.status_code == 409


def test_invalid_email_422(client):
    resp = client.post(
        "/customers",
        json={"full_name": "Bad", "email": "not-an-email", "phone": "+1-555-0000"},
    )
    assert resp.status_code == 422


def test_delete_customer(client, make_customer):
    customer = make_customer(email="del@example.com")
    resp = client.delete(f"/customers/{customer['id']}")
    assert resp.status_code == 204
    assert client.get(f"/customers/{customer['id']}").status_code == 404


def test_delete_customer_404(client):
    assert client.delete("/customers/9999").status_code == 404


def test_delete_customer_with_orders_409(client, make_customer, make_product):
    customer = make_customer(email="hasorders@example.com")
    product = make_product(sku="CUST-REF", quantity=10, price=5.0)
    order_resp = client.post(
        "/orders",
        json={
            "customer_id": customer["id"],
            "items": [{"product_id": product["id"], "quantity": 1}],
        },
    )
    assert order_resp.status_code == 201

    resp = client.delete(f"/customers/{customer['id']}")
    assert resp.status_code == 409
