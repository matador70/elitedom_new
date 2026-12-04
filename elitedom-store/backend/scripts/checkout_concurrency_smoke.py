"""Real PostgreSQL smoke test: two simultaneous requests must consume one cart once."""
import asyncio
from decimal import Decimal
from uuid import uuid4

from httpx import ASGITransport, AsyncClient
from sqlalchemy import func, select

from app.database import async_session_factory
from app.main import app
from app.models import Partner, ProductTemplate, SaleOrder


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
        path = f"/api/v1/orders/checkout?session_id={session_id}"
        results = await asyncio.gather(*(client.post(path, json=payload) for _ in range(2)))
        assert sorted(r.status_code for r in results) == [201, 404], [r.text for r in results]

    async with async_session_factory() as db:
        count = await db.scalar(
            select(func.count(SaleOrder.id)).join(Partner).where(Partner.email == email)
        )
        assert count == 1, count
        product = await db.get(ProductTemplate, product_id)
        assert product is not None and product.stock_qty == 3
    print("PostgreSQL concurrent checkout passed: one order, one stock decrement.")


if __name__ == "__main__":
    asyncio.run(main())
