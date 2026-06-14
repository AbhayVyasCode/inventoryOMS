"""Order endpoints.

Note: deleting an order RESTORES the ordered quantities back to each
product's stock before removing the order and its line items.
"""

from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from .. import crud, schemas
from ..database import get_db

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.post(
    "",
    response_model=schemas.OrderOut,
    status_code=status.HTTP_201_CREATED,
    summary="Create an order (validates stock, reduces inventory atomically)",
)
def create_order(
    payload: schemas.OrderCreate, db: Session = Depends(get_db)
) -> schemas.OrderOut:
    return crud.create_order(db, payload)


@router.get(
    "",
    response_model=List[schemas.OrderOut],
    summary="List orders (newest first)",
)
def list_orders(db: Session = Depends(get_db)) -> List[schemas.OrderOut]:
    return crud.list_orders(db)


@router.get(
    "/{order_id}",
    response_model=schemas.OrderOut,
    summary="Get a single order",
)
def get_order(order_id: int, db: Session = Depends(get_db)) -> schemas.OrderOut:
    return crud.get_order(db, order_id)


@router.delete(
    "/{order_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Cancel/delete an order and restore its stock",
)
def delete_order(order_id: int, db: Session = Depends(get_db)) -> Response:
    crud.delete_order(db, order_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
