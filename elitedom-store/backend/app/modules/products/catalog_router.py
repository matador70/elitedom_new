"""Public, locale-aware Stage 8 catalogue API."""

from __future__ import annotations

from decimal import Decimal
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.modules.products.catalog_schemas import (
    CatalogCategoryResponse,
    CatalogLocale,
    CatalogProductListResponse,
    CatalogProductResponse,
)
from app.modules.products.catalog_service import CatalogContentService

router = APIRouter()


@router.get("/products", response_model=CatalogProductListResponse)
async def list_catalog_products(
    locale: CatalogLocale = Query(default="en"),
    q: str | None = Query(default=None, min_length=1, max_length=200),
    category: str | None = Query(default=None, min_length=1, max_length=128),
    featured: bool | None = Query(default=None),
    brand: str | None = Query(default=None, min_length=1, max_length=128),
    min_price: Decimal | None = Query(default=None, ge=0),
    max_price: Decimal | None = Query(default=None, ge=0),
    availability: Literal["in_stock", "on_request"] | None = Query(default=None),
    sort: Literal["featured", "price-asc", "price-desc"] = Query(default="featured"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
) -> CatalogProductListResponse:
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(status_code=422, detail="Minimum price exceeds maximum price.")
    return await CatalogContentService(db).list_public_products(
        locale=locale,
        query=q,
        category_slug=category,
        featured=featured,
        brand=brand,
        min_price=min_price,
        max_price=max_price,
        availability=availability,
        sort=sort,
        page=page,
        limit=limit,
    )


@router.get("/products/{identifier}", response_model=CatalogProductResponse)
async def get_catalog_product(
    identifier: str,
    locale: CatalogLocale = Query(default="en"),
    db: AsyncSession = Depends(get_db),
) -> CatalogProductResponse:
    return await CatalogContentService(db).get_public_product(identifier, locale=locale)


@router.get("/categories", response_model=list[CatalogCategoryResponse])
async def list_catalog_categories(
    locale: CatalogLocale = Query(default="en"),
    db: AsyncSession = Depends(get_db),
) -> list[CatalogCategoryResponse]:
    return await CatalogContentService(db).list_public_categories(locale=locale)
