import os

import pytest
from fastapi.testclient import TestClient

# TEST_DATABASE_URL lets CI run the same tests against PostgreSQL.
os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL", "sqlite:///./_test.db")
os.environ["JWT_SECRET"] = "test-only-secret-not-used-anywhere-else"
os.environ["COOKIE_SECURE"] = "false"
os.environ["ALLOWED_ORIGINS"] = "http://localhost:3100"

from app.db import Base, get_engine  # noqa: E402
from app.main import app  # noqa: E402

PASSWORD = "Test-Passw0rd!"


@pytest.fixture(autouse=True)
def database():
    Base.metadata.drop_all(get_engine())
    Base.metadata.create_all(get_engine())
    yield
    Base.metadata.drop_all(get_engine())


@pytest.fixture
def make_client():
    def make(email: str | None = None) -> TestClient:
        client = TestClient(app)
        if email:
            response = client.post("/auth/register", json={"email": email, "password": PASSWORD})
            assert response.status_code == 201, response.text
        return client

    return make


@pytest.fixture
def client(make_client):
    return make_client("owner@example.com")


@pytest.fixture
def system_id(client):
    response = client.post(
        "/systems",
        json={
            "name": "Screening tool",
            "purpose": "Ranks job applications for recruiters.",
            "industry": "Human resources",
            "intended_users": "Recruiters",
        },
    )
    assert response.status_code == 201, response.text
    return response.json()["id"]
