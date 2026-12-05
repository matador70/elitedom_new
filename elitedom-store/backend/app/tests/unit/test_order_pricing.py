"""Regression tests for the existing server pricing policy and stock rules."""

from decimal import Decimal

import pytest

from app.models import Cart, CartItem, ProductTemplate
from app.modules.orders.pricing import calculate_quote, cart_pricing
from app.shared.exceptions import InsufficientStockError, ResourceNotFoundError


def product(*, stock: int = 4, dropship: bool = False, active: bool = True) -> ProductTemplate:
    return ProductTemplate(
        id=1, sku="TEST-1", list_price=Decimal("125.50"),
        stock_qty=stock, is_dropship_enabled=dropship, is_active=active,
    )


def cart(*quantities: int) -> Cart:
    return Cart(items=[CartItem(product_id=1, quantity=quantity) for quantity in quantities])


def test_existing_egypt_shipping_policy_and_decimal_rounding() -> None:
    quote = calculate_quote(Decimal("0.05"), "Giza")
    assert quote.amount_subtotal == Decimal("0.05")
    assert quote.amount_shipping == Decimal("50.00")
    assert quote.amount_tax == Decimal("7.01")
    assert quote.amount_total == Decimal("57.06")
    assert quote.currency == "EGP"


def test_existing_shipping_fallback() -> None:
    quote = calculate_quote(Decimal("100.00"), "Unknown")
    assert quote.amount_shipping == Decimal("100.00")
    assert quote.amount_tax == Decimal("28.00")
    assert quote.amount_total == Decimal("228.00")


def test_cart_pricing_aggregates_quantities() -> None:
    assert cart_pricing(cart(1, 2), {1: product()}) == (Decimal("376.50"), {1: 3}, False)


def test_stock_limit_checks_aggregated_quantity() -> None:
    with pytest.raises(InsufficientStockError):
        cart_pricing(cart(2, 3), {1: product()})


def test_dropship_cart_does_not_require_local_stock() -> None:
    assert cart_pricing(cart(2), {1: product(stock=0, dropship=True)}) == (
        Decimal("251.00"), {1: 2}, True,
    )


@pytest.mark.parametrize("products", [{}, {1: product(active=False)}])
def test_missing_or_inactive_product_is_rejected(products: dict[int, ProductTemplate]) -> None:
    with pytest.raises(ResourceNotFoundError):
        cart_pricing(cart(1), products)


def test_delivery_estimate_requires_a_configured_region_and_ready_stock():
    from datetime import date

    from app.modules.orders.pricing import estimate_delivery_date

    today = date(2026, 12, 5)
    assert estimate_delivery_date("Cairo", {"Cairo": 2}, True, today) == date(2026, 12, 7)
    assert estimate_delivery_date("Cairo", {}, True, today) is None
    assert estimate_delivery_date("Cairo", {"Cairo": 2}, False, today) is None
