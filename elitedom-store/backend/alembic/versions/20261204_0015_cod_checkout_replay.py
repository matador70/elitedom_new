"""Persist cart-scoped COD checkout replay metadata.

Revision ID: 0015_cod_checkout_replay
Revises: 0014_launch_acceptance
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0015_cod_checkout_replay"
down_revision: str | None = "0014_launch_acceptance"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("elitedom_cart", sa.Column("checkout_order_id", sa.Integer(), nullable=True))
    op.add_column(
        "elitedom_cart", sa.Column("checkout_request_hash", sa.String(64), nullable=True)
    )
    op.create_foreign_key(
        "fk_cart_checkout_order", "elitedom_cart", "sale_order",
        ["checkout_order_id"], ["id"],
    )


def downgrade() -> None:
    op.drop_constraint("fk_cart_checkout_order", "elitedom_cart", type_="foreignkey")
    op.drop_column("elitedom_cart", "checkout_request_hash")
    op.drop_column("elitedom_cart", "checkout_order_id")
