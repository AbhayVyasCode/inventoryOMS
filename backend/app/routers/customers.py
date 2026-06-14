"""Customer endpoints."""

from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from .. import crud, schemas
from ..database import get_db

router = APIRouter(prefix="/customers", tags=["Customers"])


@router.post(
    "",
    response_model=schemas.CustomerOut,
    status_code=status.HTTP_201_CREATED,
    summary="Create a customer",
)
def create_customer(
    payload: schemas.CustomerCreate, db: Session = Depends(get_db)
) -> schemas.CustomerOut:
    return crud.create_customer(db, payload)


@router.get(
    "",
    response_model=List[schemas.CustomerOut],
    summary="List customers (newest first)",
)
def list_customers(db: Session = Depends(get_db)) -> List[schemas.CustomerOut]:
    return crud.list_customers(db)


@router.get(
    "/{customer_id}",
    response_model=schemas.CustomerOut,
    summary="Get a single customer",
)
def get_customer(
    customer_id: int, db: Session = Depends(get_db)
) -> schemas.CustomerOut:
    return crud.get_customer_out(db, customer_id)


@router.delete(
    "/{customer_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a customer",
)
def delete_customer(customer_id: int, db: Session = Depends(get_db)) -> Response:
    crud.delete_customer(db, customer_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
