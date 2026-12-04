"""Odoo responses must be validated before local state can be advanced."""

from unittest.mock import Mock

import pytest

from app.integrations.odoo import client


@pytest.mark.parametrize("uid", [False, True, None, 0, -1, "7", {"id": 7}])
def test_authenticate_rejects_invalid_remote_uid(monkeypatch, uid):
    odoo = client.OdooClient()
    monkeypatch.setattr(client.OdooClient, "is_configured", property(lambda self: True))
    remote = Mock()
    remote.authenticate.return_value = uid
    monkeypatch.setattr(client.OdooClient, "common", property(lambda self: remote))
    with pytest.raises(ConnectionError):
        odoo.authenticate()
    assert odoo._uid is None


def test_authentication_caches_only_valid_uid(monkeypatch):
    odoo = client.OdooClient()
    monkeypatch.setattr(client.OdooClient, "is_configured", property(lambda self: True))
    remote = Mock()
    remote.authenticate.return_value = 7
    monkeypatch.setattr(client.OdooClient, "common", property(lambda self: remote))
    assert odoo.authenticate() == 7
    assert odoo.authenticate() == 7
    remote.authenticate.assert_called_once()


@pytest.mark.parametrize("rows", [False, None, {}, [1], [{"id": 1}, None]])
def test_search_read_rejects_malformed_records(monkeypatch, rows):
    odoo = client.OdooClient()
    monkeypatch.setattr(odoo, "execute", Mock(return_value=rows))
    with pytest.raises(ConnectionError, match="invalid search_read"):
        odoo.get_products()


def test_valid_search_and_order_responses(monkeypatch):
    odoo = client.OdooClient()
    execute = Mock(side_effect=[[{"id": 1}], [{"id": 2}], [], [], 42, True, False])
    monkeypatch.setattr(odoo, "execute", execute)
    assert odoo.get_products() == [{"id": 1}]
    assert odoo.get_stock_levels([2]) == [{"id": 2}]
    assert odoo.get_currencies() == []
    assert odoo.get_currency_rates([1]) == []
    assert odoo.create_sale_order({"partner_id": 1}) == 42
    assert odoo.confirm_sale_order(42) is True
    assert odoo.confirm_sale_order(42) is False


@pytest.mark.parametrize("response", [False, True, 0, -1, "42", None])
def test_create_sale_order_rejects_invalid_identifier(monkeypatch, response):
    odoo = client.OdooClient()
    monkeypatch.setattr(odoo, "execute", Mock(return_value=response))
    with pytest.raises(ConnectionError, match="invalid sale order identifier"):
        odoo.create_sale_order({"partner_id": 1})


@pytest.mark.parametrize("response", [1, None, "true", {"state": "sale"}])
def test_confirmation_rejects_ambiguous_result(monkeypatch, response):
    odoo = client.OdooClient()
    monkeypatch.setattr(odoo, "execute", Mock(return_value=response))
    with pytest.raises(ConnectionError, match="invalid order confirmation"):
        odoo.confirm_sale_order(42)
