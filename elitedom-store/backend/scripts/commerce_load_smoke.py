"""Bounded HTTP load smoke on an isolated GitHub Actions database, never production."""

import asyncio
import json
import os
import time
from decimal import Decimal
from uuid import uuid4

from httpx import AsyncClient, Limits
from sqlalchemy import func, select

from app.config import get_settings
from app.database import async_session_factory, engine
from app.models import ProductTemplate, SaleOrder, SaleOrderLine
from app.modules.fulfillment.models import InventoryReservation
from app.modules.inventory.reservations import RESERVED

BUYERS = 24
STOCK = 12
BASE = "/api/v1/orders"


async def main() -> None:
    settings = get_settings()
    if (
        os.getenv("GITHUB_ACTIONS") != "true"
        or settings.environment != "development"
        or settings.postgres_host != "127.0.0.1"
        or settings.app_postgres_db != "elitedom_store"
    ):
        raise RuntimeError("This destructive fixture is restricted to the isolated CI database.")
    async with async_session_factory() as db:
        product = ProductTemplate(
            name="CI load fixture", sku=f"CI-LOAD-{uuid4().hex}",
            tracking="barcode", base_cost_usd=Decimal("10"),
            target_margin_percent=Decimal("20"), list_price=Decimal("100"),
            stock_qty=STOCK,
        )
        db.add(product)
        await db.flush()
        product_id = product.id
        await db.commit()

    requests = []
    async with AsyncClient(
        base_url="http://127.0.0.1:8765", timeout=60,
        limits=Limits(max_connections=BUYERS, max_keepalive_connections=BUYERS),
    ) as client:
        for _ in range(BUYERS):
            params = {"session_id": f"ci-load-{uuid4().hex}"}
            added = await client.post(
                f"{BASE}/cart/items", params=params,
                json={"product_id": product_id, "quantity": 1},
            )
            assert added.status_code == 200, added.text
            quote = await client.get(
                f"{BASE}/checkout/quote", params={**params, "governorate": "Cairo"},
            )
            assert quote.status_code == 200, quote.text
            requests.append((params, {
                "customer_name": "CI Load Buyer", "customer_mobile": "01012345678",
                "shipping_address": "15 CI Test Cairo Street", "shipping_governorate": "Cairo",
                "payment_method": "cod", "expected_total": quote.json()["amount_total"],
                "checkout_cart_id": quote.json()["cart_id"],
            }))

        async def submit(params, payload):
            started = time.perf_counter()
            response = await client.post(f"{BASE}/checkout", params=params, json=payload)
            return response, (time.perf_counter() - started) * 1000

        start = time.perf_counter()
        results = await asyncio.gather(*(submit(params, payload) for params, payload in requests))
        elapsed = time.perf_counter() - start
        statuses = [response.status_code for response, _ in results]
        assert statuses.count(201) == STOCK and statuses.count(422) == BUYERS - STOCK, statuses
        order_ids = set()
        for response, _ in results:
            if response.status_code == 201:
                body = response.json()
                assert body["order"]["payment_method"] == "cod" and not body["replayed"]
                order_ids.add(body["order"]["id"])
            else:
                assert response.json()["detail"]["error_code"] == "ELITE_3002", response.text
        assert len(order_ids) == STOCK

        replays = await asyncio.gather(*(
            submit(params, payload)
            for (params, payload), (response, _) in zip(requests, results, strict=True)
            if response.status_code == 201
        ))
        assert all(r.status_code == 201 and r.json()["replayed"] for r, _ in replays)
        assert {r.json()["order"]["id"] for r, _ in replays} == order_ids

    async with async_session_factory() as db:
        persisted = await db.get(ProductTemplate, product_id)
        assert persisted is not None and persisted.stock_qty == 0
        count = await db.scalar(select(func.count(SaleOrder.id)))
        assert count == STOCK, count
        total_quantity = await db.scalar(
            select(func.sum(SaleOrderLine.quantity)).where(SaleOrderLine.product_id == product_id)
        )
        assert total_quantity == STOCK
        reserved = await db.scalar(
            select(func.sum(InventoryReservation.quantity)).where(
                InventoryReservation.product_id == product_id, InventoryReservation.status == RESERVED,
            )
        )
        assert reserved == STOCK
    times = sorted(ms for _, ms in results)
    print(json.dumps({
        "buyers": BUYERS, "orders": STOCK, "expected_stock_rejections": BUYERS - STOCK,
        "successful_replays": STOCK, "unexpected_responses": 0,
        "elapsed_seconds": round(elapsed, 3), "requests_per_second": round(BUYERS / elapsed, 2),
        "p95_ms": round(times[(95 * len(times) + 99) // 100 - 1], 2),
        "max_ms": round(times[-1], 2),
    }))
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
