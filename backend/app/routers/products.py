"""Product endpoints."""

from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from .. import crud, schemas
from ..database import get_db

router = APIRouter(prefix="/products", tags=["Products"])


@router.post(
    "",
    response_model=schemas.ProductOut,
    status_code=status.HTTP_201_CREATED,
    summary="Create a product",
)
def create_product(
    payload: schemas.ProductCreate, db: Session = Depends(get_db)
) -> schemas.ProductOut:
    return crud.create_product(db, payload)


@router.get(
    "",
    response_model=List[schemas.ProductOut],
    summary="List products (newest first)",
)
def list_products(
    search: Optional[str] = Query(
        None, description="Case-insensitive match on name or SKU."
    ),
    low_stock: bool = Query(
        False, description="Only return products at or below their threshold."
    ),
    db: Session = Depends(get_db),
) -> List[schemas.ProductOut]:
    return crud.list_products(db, search=search, low_stock=low_stock)


@router.get(
    "/{product_id}",
    response_model=schemas.ProductOut,
    summary="Get a single product",
)
def get_product(
    product_id: int, db: Session = Depends(get_db)
) -> schemas.ProductOut:
    return crud.get_product_out(db, product_id)


@router.put(
    "/{product_id}",
    response_model=schemas.ProductOut,
    summary="Update a product (partial)",
)
def update_product(
    product_id: int,
    payload: schemas.ProductUpdate,
    db: Session = Depends(get_db),
) -> schemas.ProductOut:
    return crud.update_product(db, product_id, payload)


@router.delete(
    "/{product_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a product",
)
def delete_product(product_id: int, db: Session = Depends(get_db)) -> Response:
    crud.delete_product(db, product_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
