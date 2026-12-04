"""Provider-bound identity verification without live provider calls."""
from datetime import UTC, datetime, timedelta
from json import loads

import httpx
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.auth import service
from app.shared.exceptions import InvalidCredentialsError


@pytest.mark.parametrize("invalid", [None, "audience", "issuer", "unverified", "subject", "http"])
async def test_google_identity_claims(db_session: AsyncSession, monkeypatch, invalid):
    monkeypatch.setattr(service.settings, "google_oauth_client_id", "test-google-client")
    claims = {
        "iss": "https://accounts.google.com", "aud": "test-google-client",
        "sub": "google-subject", "email": "buyer@example.com", "email_verified": True,
        "name": "Buyer",
    }
    if invalid == "audience":
        claims["aud"] = "other"
    elif invalid == "issuer":
        claims["iss"] = "https://other.example.com"
    elif invalid == "unverified":
        claims["email_verified"] = False
    elif invalid == "subject":
        claims.pop("sub")
    original = httpx.AsyncClient

    def handler(request):
        assert request.url.host == "oauth2.googleapis.com"
        return httpx.Response(503 if invalid == "http" else 200, json=claims)

    monkeypatch.setattr(service.httpx, "AsyncClient", lambda **kwargs: original(
        transport=httpx.MockTransport(handler), **kwargs
    ))
    auth = service.AuthService(db_session)
    if invalid is None:
        assert await auth._verify_oauth_identity(provider="google", id_token="test") == (
            "google-subject", "buyer@example.com", "Buyer"
        )
    else:
        with pytest.raises(InvalidCredentialsError):
            await auth._verify_google_id_token("test")


@pytest.mark.parametrize("invalid", [None, "audience", "issuer", "expired", "kid", "signature"])
async def test_apple_identity_signature_and_claims(db_session: AsyncSession, monkeypatch, invalid):
    monkeypatch.setattr(service.settings, "apple_oauth_client_id", "test-apple-client")
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    jwk = loads(jwt.algorithms.RSAAlgorithm.to_jwk(key.public_key()))
    jwk["kid"] = "test-key"
    claims = {
        "iss": "https://appleid.apple.com", "aud": "test-apple-client",
        "sub": "apple-subject", "email": "buyer@example.com", "email_verified": True,
        "exp": datetime.now(UTC) + timedelta(minutes=5),
    }
    if invalid == "audience":
        claims["aud"] = "other"
    elif invalid == "issuer":
        claims["iss"] = "https://other.example.com"
    elif invalid == "expired":
        claims["exp"] = datetime.now(UTC) - timedelta(minutes=5)
    signer = rsa.generate_private_key(public_exponent=65537, key_size=2048) if invalid == "signature" else key
    token = jwt.encode(claims, signer, algorithm="RS256", headers={
        "kid": "unknown" if invalid == "kid" else "test-key"
    })
    original = httpx.AsyncClient

    def handler(request):
        assert request.url.host == "appleid.apple.com"
        return httpx.Response(200, json={"keys": [jwk]})

    monkeypatch.setattr(service.httpx, "AsyncClient", lambda **kwargs: original(
        transport=httpx.MockTransport(handler), **kwargs
    ))
    auth = service.AuthService(db_session)
    if invalid is None:
        assert await auth._verify_oauth_identity(provider="apple", id_token=token) == (
            "apple-subject", "buyer@example.com", "buyer"
        )
    else:
        with pytest.raises(InvalidCredentialsError):
            await auth._verify_apple_id_token(token)
