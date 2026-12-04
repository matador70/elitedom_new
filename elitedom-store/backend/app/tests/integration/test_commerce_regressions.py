"""Commercial MVP regression tests for rejected mutations and lifecycle transitions."""

from datetime import UTC, datetime
from decimal import Decimal

import pytest
from httpx import AsyncClient
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Partner, SaleOrder
from app.modules.fulfillment.service import (
    CANCELLED,
    CONFIRMED,
    DELIVERED,
    PAYMENT_PENDING,
    PROCESSING,
    READY_TO_SHIP,
    RETURN_REQUESTED,
    RETURNED,
    SHIPPED,
    FulfillmentLifecycleService,
)
from app.shared.exceptions import InvalidOrderStateTransition, ResourceNotFoundError
from app.tests.integration.test_guest_cart_checkout import _create_product


@pytest.mark.parametrize("operation", ["missing", "inactive", "too_many", "cumulative", "update", "foreign_delete"])
async def test_cart_rejections_preserve_existing_quantity(client: AsyncClient, db_session: AsyncSession, operation: str):
    product = await _create_product(db_session)
    params = {"session_id": "regression-cart"}
    base = "/api/v1/orders/cart"
    added = await client.post(f"{base}/items", params=params, json={"product_id": product.id, "quantity": 2})
    assert added.status_code == 200
    item_id = added.json()["items"][0]["id"]
    if operation == "missing":
        response = await client.post(f"{base}/items", params=params, json={"product_id": product.id + 999, "quantity": 1})
        expected = 404
    elif operation == "inactive":
        product.is_active = False
        await db_session.flush()
        response = await client.post(f"{base}/items", params=params, json={"product_id": product.id, "quantity": 1})
        expected = 404
    elif operation == "too_many":
        response = await client.post(f"{base}/items", params=params, json={"product_id": product.id, "quantity": 5})
        expected = 422
    elif operation == "cumulative":
        response = await client.post(f"{base}/items", params=params, json={"product_id": product.id, "quantity": 3})
        expected = 422
    elif operation == "update":
        response = await client.put(f"{base}/items/{item_id}", params=params, json={"quantity": 5})
        expected = 422
    else:
        response = await client.delete(f"{base}/items/{item_id}", params={"session_id": "other"})
        expected = 404
    assert response.status_code == expected, response.text
    cart = await client.get(base, params=params)
    assert cart.status_code == 200
    assert cart.json()["item_count"] == 2
    await db_session.refresh(product)
    assert product.stock_qty == 4


@pytest.mark.parametrize("operation", ["empty", "no_contact", "invalid_mobile", "changed_total", "inactive", "out_of_stock", "foreign_cart"])
async def test_checkout_rejects_without_creating_order(client: AsyncClient, db_session: AsyncSession, operation: str):
    product = await _create_product(db_session)
    params = {"session_id": "checkout-regression"}
    base = "/api/v1/orders"
    payload = {
        "customer_name": "Guest Buyer",
        "customer_mobile": "01012345678",
        "shipping_address": "15 Cairo Street",
        "shipping_governorate": "Cairo",
        "payment_method": "cod",
    }
    if operation != "empty":
        added = await client.post(f"{base}/cart/items", params=params, json={"product_id": product.id, "quantity": 2})
        assert added.status_code == 200
        quote = await client.get(f"{base}/checkout/quote", params={**params, "governorate": "Cairo"})
        assert quote.status_code == 200
        payload.update(expected_total=quote.json()["amount_total"], checkout_cart_id=quote.json()["cart_id"])
    expected = 404
    if operation == "no_contact":
        payload.pop("customer_name")
        payload.pop("customer_mobile")
        expected = 422
    elif operation == "invalid_mobile":
        payload["customer_mobile"] = "12345678900"
        expected = 422
    elif operation == "changed_total":
        payload["expected_total"] = "1.00"
        expected = 409
    elif operation == "inactive":
        product.is_active = False
    elif operation == "out_of_stock":
        product.stock_qty = 1
        expected = 422
    elif operation == "foreign_cart":
        params = {"session_id": "unrelated-guest"}
    await db_session.flush()
    response = await client.post(f"{base}/checkout", params=params, json=payload)
    assert response.status_code == expected, response.text
    assert await db_session.scalar(select(func.count(SaleOrder.id))) == 0
    assert await db_session.scalar(select(func.count(Partner.id))) == 0
    await db_session.refresh(product)
    assert product.stock_qty == (1 if operation == "out_of_stock" else 4)


async def _legacy_order(db: AsyncSession, state: str) -> SaleOrder:
    partner = Partner(name="Lifecycle Buyer", email="lifecycle@example.com", phone="01012345678")
    db.add(partner)
    await db.flush()
    order = SaleOrder(
        name="SO-LIFECYCLE-TEST", partner_id=partner.id, state=state,
        payment_method="cod", payment_status="pending",
        amount_subtotal=Decimal("100"), amount_shipping=Decimal("10"),
        amount_tax=Decimal("0"), amount_total=Decimal("110"),
        currency="EGP", shipping_address="Test Cairo address", shipping_governorate="Cairo",
    )
    db.add(order)
    await db.flush()
    return order


@pytest.mark.parametrize(("legacy", "expected"), [
    ("draft", PAYMENT_PENDING), ("sent", CONFIRMED), ("sale", CONFIRMED),
    ("done", SHIPPED), ("cancel", CANCELLED),
])
async def test_legacy_fulfillment_mapping(db_session: AsyncSession, legacy: str, expected: str):
    order = await _legacy_order(db_session, legacy)
    service = FulfillmentLifecycleService(db_session)
    record = await service.get(order.id)
    assert record.status == expected
    assert (await service.get(order.id)).order_id == order.id
    if expected == CONFIRMED:
        assert record.confirmed_at is not None
    elif expected == SHIPPED:
        assert record.shipped_at is not None
    elif expected == CANCELLED:
        assert record.cancelled_at is not None


async def test_fulfillment_forward_timestamps_and_terminal_guards(db_session: AsyncSession):
    order = await _legacy_order(db_session, "draft")
    service = FulfillmentLifecycleService(db_session)
    now = datetime.now(UTC)
    with pytest.raises(InvalidOrderStateTransition):
        await service.transition(order.id, DELIVERED)
    for target, stamp in [
        (CONFIRMED, "confirmed_at"), (PROCESSING, "processing_at"),
        (READY_TO_SHIP, "ready_to_ship_at"), (SHIPPED, "shipped_at"),
        (DELIVERED, "delivered_at"), (RETURN_REQUESTED, "return_requested_at"),
        (RETURNED, "returned_at"),
    ]:
        record = await service.transition(order.id, target, occurred_at=now)
        assert record.status == target
        assert getattr(record, stamp) is not None
        same = await service.transition(order.id, target)
        assert getattr(same, stamp) == getattr(record, stamp)
    with pytest.raises(InvalidOrderStateTransition):
        await service.cancel(order.id, reason="not permitted")
    _, changed = await service.force_forward_from_integration(order.id, DELIVERED)
    assert changed is False


@pytest.mark.parametrize("reason", ["customer_request", "payment_failed"])
async def test_late_payment_cannot_reopen_customer_cancelled_order(db_session: AsyncSession, reason: str):
    order = await _legacy_order(db_session, "draft")
    service = FulfillmentLifecycleService(db_session)
    record, changed = await service.cancel(order.id, reason=reason)
    assert changed and record.status == CANCELLED
    _, repeated = await service.cancel(order.id, reason="retry")
    assert repeated is False
    record, reopened = await service.confirm_after_verified_payment(order.id)
    assert reopened == (reason == "payment_failed")
    assert record.status == (CONFIRMED if reopened else CANCELLED)


async def test_integration_only_moves_fulfillment_forward(db_session: AsyncSession):
    order = await _legacy_order(db_session, "draft")
    service = FulfillmentLifecycleService(db_session)
    with pytest.raises(ResourceNotFoundError):
        await service.get(order.id + 999)
    record, changed = await service.force_forward_from_integration(order.id, SHIPPED)
    assert changed and record.status == SHIPPED
    for target in (SHIPPED, CONFIRMED, "unknown"):
        record, changed = await service.force_forward_from_integration(order.id, target)
        assert not changed and record.status == SHIPPED
