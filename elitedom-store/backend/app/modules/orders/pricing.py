"""Server-authoritative cart pricing and shipping/tax policy (no persistence or provider calls)."""

from datetime import date, datetime, timedelta
from decimal import ROUND_HALF_UP, Decimal
from zoneinfo import ZoneInfo

from app.models import Cart, ProductTemplate
from app.modules.orders.schemas import CheckoutQuoteResponse
from app.shared.exceptions import InsufficientStockError, ResourceNotFoundError

# Governorate shipping rates (EGP) per FR-CART-004
GOVERNORATE_SHIPPING_RATES: dict[str, Decimal] = {
    "Cairo": Decimal("150.00"),
    "Giza": Decimal("50.00"),
    "Alexandria": Decimal("75.00"),
    "Qalyubia": Decimal("60.00"),
    "Dakahlia": Decimal("80.00"),
    "Sharqia": Decimal("80.00"),
    "Red Sea": Decimal("150.00"),
    "Aswan": Decimal("150.00"),
    "Luxor": Decimal("120.00"),
}
DEFAULT_SHIPPING_RATE = Decimal("100.00")
MONEY_QUANTUM = Decimal("0.01")


def cart_pricing(
    cart: Cart, products_by_id: dict[int, ProductTemplate]
) -> tuple[Decimal, dict[int, int], bool]:
    subtotal = Decimal("0.00")
    is_dropship_order = False
    requested_quantities: dict[int, int] = {}
    for item in cart.items:
        prod = products_by_id.get(item.product_id)
        if not prod or not prod.is_active:
            raise ResourceNotFoundError("Product", item.product_id)
        requested_quantities[item.product_id] = (
            requested_quantities.get(item.product_id, 0) + item.quantity
        )
        if prod.is_dropship_enabled:
            is_dropship_order = True
        subtotal += prod.list_price * item.quantity

    for product_id, quantity in requested_quantities.items():
        prod = products_by_id[product_id]
        if prod.stock_qty < quantity and not prod.is_dropship_enabled:
            raise InsufficientStockError(prod.sku, quantity, prod.stock_qty)

    return subtotal, requested_quantities, is_dropship_order

def estimate_delivery_date(
    governorate: str,
    delivery_days: dict[str, int],
    all_in_stock: bool,
    today: date | None = None,
) -> date | None:
    """Only estimate for configured regions and stock-ready orders."""
    days = delivery_days.get(governorate)
    if not all_in_stock or days is None:
        return None
    return (today or datetime.now(ZoneInfo("Africa/Cairo")).date()) + timedelta(days=days)


def calculate_quote(subtotal: Decimal, governorate: str) -> CheckoutQuoteResponse:
    shipping_fee = GOVERNORATE_SHIPPING_RATES.get(
        governorate, DEFAULT_SHIPPING_RATE
    )
    tax = ((subtotal + shipping_fee) * Decimal("0.14")).quantize(
        MONEY_QUANTUM, rounding=ROUND_HALF_UP
    )
    total = (subtotal + shipping_fee + tax).quantize(MONEY_QUANTUM, rounding=ROUND_HALF_UP)

    return CheckoutQuoteResponse(
        amount_subtotal=subtotal,
        amount_shipping=shipping_fee,
        amount_tax=tax,
        amount_total=total,
        currency="EGP",
    )
