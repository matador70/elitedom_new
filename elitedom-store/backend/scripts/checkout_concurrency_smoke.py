"""Real PostgreSQL smoke test: two simultaneous requests must consume one cart once."""
import asyncio
from decimal import Decimal
from uuid import uuid4

from httpx import ASGITransport, AsyncClient
from sqlalchemy import func, select

from app.database import async_session_factory
from app.main import app
from app.models import Partner, ProductTemplate, SaleOrder
from app.modules.fulfillment.cancellation import OrderCancellationService


async def main() -> None:
    suffix = uuid4().hex
    session_id = f"checkout-race-{suffix}"
    email = f"checkout-{suffix}@example.com"
    async with async_session_factory() as db:
        product = ProductTemplate(
            name="Checkout Race", sku=f"CHECKOUT-{suffix}",
            base_cost_usd=Decimal("10"), target_margin_percent=Decimal("20"),
            list_price=Decimal("100.00"), stock_qty=4,
        )
        db.add(product)
        await db.flush()
        product_id = product.id
        await db.commit()

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://checkout-ci") as client:
        added = await client.post(
            f"/api/v1/orders/cart/items?session_id={session_id}",
            json={"product_id": product_id, "quantity": 1},
        )
        assert added.status_code == 200, added.text
        payload = {
            "customer_name": "Checkout Race",
            "customer_email": email,
            "customer_mobile": "+201012345678",
            "shipping_address": "10 Cairo Street",
            "shipping_governorate": "Cairo",
            "payment_method": "cod",
        }
        quote = await client.get(
            "/api/v1/orders/checkout/quote",
            params={"session_id": session_id, "governorate": "Cairo"},
        )
        assert quote.status_code == 200, quote.text
        payload["expected_total"] = quote.json()["amount_total"]
        payload["checkout_cart_id"] = quote.json()["cart_id"]
        path = f"/api/v1/orders/checkout?session_id={session_id}"
        results = await asyncio.gather(*(client.post(path, json=payload) for _ in range(2)))
        assert all(r.status_code == 201 for r in results), [r.text for r in results]
        assert len({r.json()["order"]["id"] for r in results}) == 1
        assert sorted(r.json()["replayed"] for r in results) == [False, True]
        order_id = results[0].json()["order"]["id"]

    async with async_session_factory() as db:
        count = await db.scalar(
            select(func.count(SaleOrder.id)).join(Partner).where(Partner.email == email)
        )
        assert count == 1, count
        product = await db.get(ProductTemplate, product_id)
        assert product is not None and product.stock_qty == 3
        cancellation = await OrderCancellationService(db).cancel(order_id, reason="CI cancellation")
        assert cancellation["released_quantity"] == 1
        await db.commit()

    async with async_session_factory() as db:
        repeated = await OrderCancellationService(db).cancel(order_id, reason="CI replay")
        assert repeated["released_quantity"] == 0
        await db.commit()
        product = await db.get(ProductTemplate, product_id)
        assert product is not None and product.stock_qty == 4

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://checkout-ci") as client:
        replay = await client.post(path, json=payload)
        assert replay.status_code == 201 and replay.json()["replayed"] is True, replay.text
        assert replay.json()["order"]["id"] == order_id
        assert replay.json()["order"]["state"] == "cancel"
    print("PostgreSQL concurrent COD checkout, replay and cancellation passed.")
    await competing_buyers()


async def competing_buyers() -> None:
    suffix = uuid4().hex
    async with async_session_factory() as db:
        product = ProductTemplate(
            name="Last unit", sku=f"LAST-{suffix}", tracking="barcode",
            base_cost_usd=Decimal("10"), target_margin_percent=Decimal("20"),
            list_price=Decimal("100.00"), stock_qty=1,
        )
        db.add(product)
        await db.flush()
        product_id = product.id
        await db.commit()

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://checkout-ci") as client:
        requests = []
        for buyer in ("a", "b"):
            session_id = f"last-{suffix}-{buyer}"
            params = {"session_id": session_id}
            added = await client.post(
                "/api/v1/orders/cart/items", params=params,
                json={"product_id": product_id, "quantity": 1},
            )
            assert added.status_code == 200, added.text
            quote = await client.get(
                "/api/v1/orders/checkout/quote",
                params={**params, "governorate": "Cairo"},
            )
            assert quote.status_code == 200, quote.text
            payload = {
                "customer_name": f"Buyer {buyer}",
                "customer_email": f"last-{suffix}-{buyer}@example.com",
                "customer_mobile": "+201012345678",
                "shipping_address": "10 Cairo Street",
                "shipping_governorate": "Cairo",
                "expected_total": quote.json()["amount_total"],
                "checkout_cart_id": quote.json()["cart_id"],
            }
            requests.append((params, payload))
        results = await asyncio.gather(*(
            client.post("/api/v1/orders/checkout", params=params, json=payload)
            for params, payload in requests
        ))
        assert sorted(r.status_code for r in results) == [201, 422], [r.text for r in results]

    async with async_session_factory() as db:
        product = await db.get(ProductTemplate, product_id)
        assert product is not None and product.stock_qty == 0
        count = await db.scalar(
            select(func.count(SaleOrder.id)).join(Partner)
            .where(Partner.email.like(f"last-{suffix}-%@example.com"))
        )
        assert count == 1, count
    print("PostgreSQL competing buyers passed: one last unit, one order.")


if __name__ == "__main__":
    asyncio.run(main())
