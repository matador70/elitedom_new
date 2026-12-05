"""Integration coverage for guest cart ownership and checkout conversion."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal
from uuid import uuid4

import pytest
from httpx import AsyncClient
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Cart, Partner, ProductTemplate, SaleOrder
from app.modules.auth.models import AuthSession
from app.shared.security import create_access_token


async def _create_product(db: AsyncSession) -> ProductTemplate:
    product = ProductTemplate(
        name="Guest Checkout GPU",
        sku="GUEST-CHECKOUT-GPU-001",
        base_cost_usd=Decimal("100.00"),
        target_margin_percent=Decimal("20.00"),
        list_price=Decimal("6000.00"),
        stock_qty=4,
    )
    db.add(product)
    await db.flush()
    return product


async def _authorization(db: AsyncSession, customer: Partner) -> dict[str, str]:
    session_id = str(uuid4())
    db.add(
        AuthSession(
            id=session_id,
            partner_id=customer.id,
            refresh_token_hash="0" * 64,
            auth_method="test",
            expires_at=datetime.now(UTC) + timedelta(days=1),
        )
    )
    await db.flush()
    access_token = create_access_token(
        {
            "sub": str(customer.id),
            "email": customer.email,
            "role": customer.role,
            "sid": session_id,
        }
    )
    return {"Authorization": f"Bearer {access_token}"}


@pytest.mark.asyncio
async def test_guest_cart_is_session_scoped_and_requires_an_explicit_session(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    product = await _create_product(db_session)

    missing_session = await client.get("/api/v1/orders/cart")
    assert missing_session.status_code == 400

    add_response = await client.post(
        "/api/v1/orders/cart/items?session_id=guest-session-a",
        json={"product_id": product.id, "quantity": 2},
    )
    assert add_response.status_code == 200
    cart = add_response.json()
    assert cart["partner_id"] is None
    assert cart["session_id"] == "guest-session-a"
    assert cart["item_count"] == 2
    assert cart["subtotal"] == "12000.00"

    item_id = cart["items"][0]["id"]
    other_session_update = await client.put(
        f"/api/v1/orders/cart/items/{item_id}?session_id=guest-session-b",
        json={"quantity": 1},
    )
    assert other_session_update.status_code == 404

    owner_update = await client.put(
        f"/api/v1/orders/cart/items/{item_id}?session_id=guest-session-a",
        json={"quantity": 1},
    )
    assert owner_update.status_code == 200
    assert owner_update.json()["items"][0]["quantity"] == 1

    owner_cart = await client.get("/api/v1/orders/cart?session_id=guest-session-a")
    assert owner_cart.status_code == 200
    assert owner_cart.json()["items"][0]["quantity"] == 1

    removed = await client.delete(f"/api/v1/orders/cart/items/{item_id}?session_id=guest-session-a")
    assert removed.status_code == 200
    assert removed.json()["item_count"] == 0
    assert removed.json()["items"] == []


@pytest.mark.asyncio
async def test_guest_checkout_creates_or_reuses_a_passwordless_partner_and_deactivates_cart(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    product = await _create_product(db_session)
    guest_email = "guest.buyer@elitedom.store"

    first_add = await client.post(
        "/api/v1/orders/cart/items?session_id=guest-checkout-one",
        json={"product_id": product.id, "quantity": 1},
    )
    assert first_add.status_code == 200
    first_cart_id = first_add.json()["id"]

    checkout_payload = {
        "customer_name": "Guest Buyer",
        "customer_email": guest_email,
        "customer_mobile": "+201012345678",
        "shipping_address": "15 El Matareya Street, Cairo",
        "shipping_governorate": "Cairo",
        "payment_method": "cod",
    }
    first_checkout = await client.post(
        "/api/v1/orders/checkout?session_id=guest-checkout-one",
        json=checkout_payload,
    )
    assert first_checkout.status_code == 201
    first_result = first_checkout.json()
    assert first_result["order"]["amount_subtotal"] == "6000.00"
    assert first_result["order"]["amount_shipping"] == "150.00"
    assert first_result["order"]["amount_tax"] == "861.00"
    assert first_result["order"]["amount_total"] == "7011.00"
    assert first_result["order"]["state"] == "sent"
    assert first_result["order"]["order_lines"][0]["product_id"] == product.id
    assert first_result["payment_gateway_url"] is None

    partner = await db_session.scalar(select(Partner).where(Partner.email == guest_email))
    assert partner is not None
    assert partner.password_hash is None
    assert partner.phone == "+201012345678"

    completed_cart = await db_session.get(Cart, first_cart_id)
    assert completed_cart is not None
    assert completed_cart.partner_id == partner.id
    assert completed_cart.is_active is False

    second_add = await client.post(
        "/api/v1/orders/cart/items?session_id=guest-checkout-two",
        json={"product_id": product.id, "quantity": 1},
    )
    assert second_add.status_code == 200
    second_checkout = await client.post(
        "/api/v1/orders/checkout?session_id=guest-checkout-two",
        json=checkout_payload,
    )
    assert second_checkout.status_code == 201
    assert second_checkout.json()["order"]["partner_id"] == partner.id

    partner_count = await db_session.scalar(
        select(func.count(Partner.id)).where(Partner.email == guest_email)
    )
    assert partner_count == 1
    order_count = await db_session.scalar(
        select(func.count(SaleOrder.id)).where(SaleOrder.partner_id == partner.id)
    )
    assert order_count == 2


@pytest.mark.asyncio
async def test_authenticated_cart_and_checkout_remain_partner_owned(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    product = await _create_product(db_session)
    customer = Partner(
        name="Authenticated Customer",
        email="authenticated.customer@elitedom.store",
        phone="01012345678",
        password_hash="unused-in-this-token-test",
    )
    db_session.add(customer)
    await db_session.flush()

    authorization = await _authorization(db_session, customer)

    add_response = await client.post(
        "/api/v1/orders/cart/items?session_id=ignored-for-authenticated-user",
        json={"product_id": product.id, "quantity": 1},
        headers=authorization,
    )
    assert add_response.status_code == 200
    assert add_response.json()["partner_id"] == customer.id
    assert add_response.json()["session_id"] is None

    checkout_response = await client.post(
        "/api/v1/orders/checkout?session_id=ignored-for-authenticated-user",
        json={
            "shipping_address": "12 Tahrir Square, Cairo",
            "shipping_governorate": "Cairo",
            "payment_method": "cod",
        },
        headers=authorization,
    )
    assert checkout_response.status_code == 201
    assert checkout_response.json()["order"]["partner_id"] == customer.id


@pytest.mark.asyncio
async def test_authenticated_cart_sync_merges_only_the_requested_guest_session(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    product = await _create_product(db_session)
    customer = Partner(
        name="Cart Sync Customer",
        email="cart.sync@elitedom.store",
        phone="01012345678",
        password_hash="unused-in-this-token-test",
    )
    db_session.add(customer)
    await db_session.flush()

    guest_cart_response = await client.post(
        "/api/v1/orders/cart/items?session_id=guest-cart-to-sync",
        json={"product_id": product.id, "quantity": 1},
    )
    assert guest_cart_response.status_code == 200
    guest_cart_id = guest_cart_response.json()["id"]

    authorization = await _authorization(db_session, customer)
    own_cart_response = await client.post(
        "/api/v1/orders/cart/items",
        json={"product_id": product.id, "quantity": 2},
        headers=authorization,
    )
    assert own_cart_response.status_code == 200

    synced = await client.post(
        "/api/v1/orders/cart/sync?session_id=guest-cart-to-sync",
        headers=authorization,
    )
    assert synced.status_code == 200
    assert synced.json()["partner_id"] == customer.id
    assert synced.json()["session_id"] is None
    assert synced.json()["items"][0]["quantity"] == 3

    guest_cart = await db_session.get(Cart, guest_cart_id)
    assert guest_cart is not None
    assert guest_cart.partner_id is None
    assert guest_cart.is_active is False


@pytest.mark.asyncio
async def test_guest_checkout_cannot_attach_an_order_to_a_registered_email(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    product = await _create_product(db_session)
    account = Partner(
        name="Protected Account",
        email="protected@elitedom.store",
        phone="01012345678",
        password_hash="a-real-account-hash",
    )
    db_session.add(account)
    await db_session.flush()

    await client.post(
        "/api/v1/orders/cart/items?session_id=guest-protected-email",
        json={"product_id": product.id, "quantity": 1},
    )
    response = await client.post(
        "/api/v1/orders/checkout?session_id=guest-protected-email",
        json={
            "customer_name": "Unverified Guest",
            "customer_email": account.email,
            "customer_mobile": "+201012345678",
            "shipping_address": "15 El Matareya Street, Cairo",
            "shipping_governorate": "Cairo",
            "payment_method": "cod",
        },
    )
    assert response.status_code == 409
    order_count = await db_session.scalar(
        select(func.count(SaleOrder.id)).where(SaleOrder.partner_id == account.id)
    )
    assert order_count == 0


@pytest.mark.asyncio
async def test_registration_cannot_claim_a_passwordless_guest_without_identity_proof(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    guest = Partner(
        name="Guest Buyer",
        email="claimable.guest@elitedom.store",
        phone="01012345678",
        password_hash=None,
        email_verified=False,
    )
    db_session.add(guest)
    await db_session.flush()

    response = await client.post(
        "/api/v1/auth/register",
        json={
            "name": "Claimed Customer",
            "email": "CLAIMABLE.GUEST@elitedom.store",
            "mobile": "+201012345678",
            "password": "StrongPassword1!",
        },
    )
    assert response.status_code == 409
    assert response.json()["detail"]["error_code"] == "ELITE_1004"
    await db_session.refresh(guest)
    assert guest.name == "Guest Buyer"
    assert guest.phone == "01012345678"
    assert guest.password_hash is None

    login_response = await client.post(
        "/api/v1/auth/login",
        json={"email": "CLAIMABLE.GUEST@elitedom.store", "password": "StrongPassword1!"},
    )
    assert login_response.status_code == 401

    challenge = await client.post(
        "/api/v1/auth/otp/request",
        json={"mobile": "+201012345678", "name": "Guest Buyer"},
    )
    assert challenge.status_code == 201
    challenge_payload = challenge.json()

    verification = await client.post(
        "/api/v1/auth/otp/verify",
        json={
            "challenge_id": challenge_payload["challenge_id"],
            "mobile": "+201012345678",
            "code": challenge_payload["debug_code"],
        },
    )
    assert verification.status_code == 200
    assert verification.json()["user_id"] == guest.id

    recovery = await client.post(
        "/api/v1/auth/password/recovery",
        headers={"Authorization": f"Bearer {verification.json()['access_token']}"},
        json={"new_password": "VerifiedOwnerPassword1!"},
    )
    assert recovery.status_code == 204

    verified_login = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "claimable.guest@elitedom.store",
            "password": "VerifiedOwnerPassword1!",
        },
    )
    assert verified_login.status_code == 200
    assert verified_login.json()["user_id"] == guest.id


@pytest.mark.asyncio
async def test_checkout_quote_is_owner_scoped_and_rejects_stale_total(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    product = await _create_product(db_session)
    session_id = "guest-quote"
    assert (await client.post(
        f"/api/v1/orders/cart/items?session_id={session_id}",
        json={"product_id": product.id, "quantity": 1},
    )).status_code == 200
    quote_path = "/api/v1/orders/checkout/quote"
    other = await client.get(f"{quote_path}?governorate=Cairo&session_id=other-guest")
    assert other.status_code == 404
    quote = await client.get(f"{quote_path}?governorate=Cairo&session_id={session_id}")
    assert quote.status_code == 200
    assert quote.json() == {
        "cart_id": quote.json()["cart_id"],
        "amount_subtotal": "6000.00",
        "amount_shipping": "150.00",
        "amount_tax": "861.00",
        "amount_total": "7011.00",
        "currency": "EGP",
        "estimated_delivery_date": None,
    }
    assert await db_session.scalar(select(func.count(SaleOrder.id))) == 0
    payload = {
        "customer_name": "Guest Quote",
        "customer_email": "quote.buyer@example.com",
        "customer_mobile": "+201012345678",
        "shipping_address": "15 Cairo Street",
        "shipping_governorate": "Cairo",
        "payment_method": "cod",
        "expected_total": "7011.00",
    }
    product.list_price = Decimal("6100.00")
    await db_session.flush()
    checkout_path = f"/api/v1/orders/checkout?session_id={session_id}"
    stale = await client.post(checkout_path, json=payload)
    assert stale.status_code == 409
    assert await db_session.scalar(select(func.count(SaleOrder.id))) == 0
    assert await db_session.scalar(select(func.count(Partner.id))) == 0
    await db_session.refresh(product)
    assert product.stock_qty == 4

    updated = await client.get(f"{quote_path}?governorate=Cairo&session_id={session_id}")
    assert updated.status_code == 200
    payload["expected_total"] = updated.json()["amount_total"]
    placed = await client.post(checkout_path, json=payload)
    assert placed.status_code == 201
    assert placed.json()["order"]["amount_total"] == payload["expected_total"]
    duplicate = await client.post(checkout_path, json=payload)
    assert duplicate.status_code == 404
    assert await db_session.scalar(select(func.count(SaleOrder.id))) == 1
    await db_session.refresh(product)
    assert product.stock_qty == 3


@pytest.mark.asyncio
async def test_phone_only_cod_is_isolated_and_requires_confirmed_quote(
    client: AsyncClient, db_session: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    from types import SimpleNamespace

    from app.modules.orders import service

    product = await _create_product(db_session)
    session_id = "phone-only-cod"
    assert (await client.post(
        "/api/v1/orders/cart/items",
        params={"session_id": session_id},
        json={"product_id": product.id, "quantity": 1},
    )).status_code == 200
    quote = await client.get(
        "/api/v1/orders/checkout/quote",
        params={"session_id": session_id, "governorate": "Cairo"},
    )
    assert quote.status_code == 200
    monkeypatch.setattr(service, "get_settings", lambda: SimpleNamespace(environment="staging"))
    payload = {
        "customer_name": "Phone-only buyer",
        "customer_mobile": "01012345678",
        "shipping_address": "15 Cairo Street",
        "shipping_governorate": "Cairo",
    }
    path = f"/api/v1/orders/checkout?session_id={session_id}"
    missing = await client.post(path, json=payload)
    assert missing.status_code == 422
    assert await db_session.scalar(select(func.count(SaleOrder.id))) == 0
    payload["expected_total"] = quote.json()["amount_total"]
    assert (await client.post(path, json=payload)).status_code == 422
    payload["checkout_cart_id"] = quote.json()["cart_id"]
    placed = await client.post(path, json=payload)
    assert placed.status_code == 201, placed.text
    order = placed.json()["order"]
    assert order["payment_method"] == "cod"
    assert order["amount_total"] == payload["expected_total"]
    guest = await db_session.get(Partner, order["partner_id"])
    assert guest is not None
    assert guest.email.endswith("@guest.elitedom.local")
    assert guest.password_hash is None and not guest.email_verified
    retry = await client.post(path, json=payload)
    assert retry.status_code == 201, retry.text
    assert retry.json()["order"]["id"] == order["id"]
    assert retry.json()["replayed"] is True
    assert (await client.post(path, json={**payload, "shipping_address": "16 Cairo Street"})).status_code == 409
    other_path = "/api/v1/orders/checkout?session_id=unrelated-guest"
    assert (await client.post(other_path, json=payload)).status_code == 404
    await db_session.refresh(product)
    assert product.stock_qty == 3

    # OTP login must never claim the anonymous order's contact record.
    challenge = await client.post(
        "/api/v1/auth/otp/request", json={"mobile": "01012345678"}
    )
    assert challenge.status_code == 201, challenge.text
    challenge_data = challenge.json()
    verified = await client.post(
        "/api/v1/auth/otp/verify",
        json={
            "challenge_id": challenge_data["challenge_id"],
            "mobile": "01012345678",
            "code": challenge_data["debug_code"],
        },
    )
    assert verified.status_code == 200, verified.text
    assert verified.json()["user_id"] != guest.id


@pytest.mark.asyncio
async def test_authenticated_order_isolation_and_idempotent_customer_cancellation(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    product = await _create_product(db_session)
    customers = [
        Partner(name=f"Buyer {n}", email=f"owner-{n}@example.com", phone="01012345678")
        for n in (1, 2)
    ]
    db_session.add_all(customers)
    await db_session.flush()
    owner, stranger = [await _authorization(db_session, customer) for customer in customers]
    added = await client.post(
        "/api/v1/orders/cart/items",
        headers=owner,
        json={"product_id": product.id, "quantity": 2},
    )
    assert added.status_code == 200, added.text
    quote = await client.get(
        "/api/v1/orders/checkout/quote", headers=owner, params={"governorate": "Cairo"},
    )
    assert quote.status_code == 200, quote.text
    payload = {
        "shipping_address": "15 Cairo Street",
        "shipping_governorate": "Cairo",
        "expected_total": quote.json()["amount_total"],
        "checkout_cart_id": quote.json()["cart_id"],
    }
    placed = await client.post("/api/v1/orders/checkout", headers=owner, json=payload)
    assert placed.status_code == 201, placed.text
    order_id = placed.json()["order"]["id"]
    path = f"/api/v1/orders/{order_id}"
    assert (await client.get(path, headers=owner)).status_code == 200
    assert (await client.get(path, headers=stranger)).status_code == 403
    foreign_orders = await client.get("/api/v1/orders", headers=stranger)
    assert foreign_orders.status_code == 200
    assert foreign_orders.json()["total_count"] == 0
    own_orders = await client.get("/api/v1/orders", headers=owner, params={"status": "sent"})
    assert own_orders.status_code == 200 and own_orders.json()["total_count"] == 1
    assert (await client.post(f"{path}/cancel", headers=stranger)).status_code == 403
    await db_session.refresh(product)
    assert product.stock_qty == 2
    cancelled = await client.post(f"{path}/cancel", headers=owner)
    assert cancelled.status_code == 200, cancelled.text
    assert cancelled.json()["released_quantity"] == 2
    repeated = await client.post(f"{path}/cancel", headers=owner)
    assert repeated.status_code == 200
    assert repeated.json()["released_quantity"] == 0
    await db_session.refresh(product)
    assert product.stock_qty == 4
    replay = await client.post("/api/v1/orders/checkout", headers=owner, json=payload)
    assert replay.status_code == 201
    assert replay.json()["order"]["id"] == order_id
    assert replay.json()["order"]["state"] == "cancel"
    assert replay.json()["replayed"] is True
