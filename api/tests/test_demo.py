import pytest

from app import seed
from app.config import get_settings

DEMO = "demo@example.com"


@pytest.fixture
def demo(monkeypatch):
    monkeypatch.setenv("DEMO_LOGIN", "true")
    monkeypatch.setenv("SEED_EMAIL", DEMO)
    monkeypatch.setenv("SEED_PASSWORD", "Test-Passw0rd!")
    get_settings.cache_clear()
    seed.main()
    yield
    get_settings.cache_clear()


def test_demo_login_is_off_by_default(make_client):
    anonymous = make_client()
    assert anonymous.get("/auth/demo").json() == {"enabled": False}
    assert anonymous.post("/auth/demo").status_code == 404


def test_demo_login_signs_in_to_the_demo_account_only(demo, make_client):
    other = make_client("someone@example.com")
    visitor = make_client()
    assert visitor.get("/auth/demo").json() == {"enabled": True}
    assert visitor.post("/auth/demo").json()["email"] == DEMO
    assert len(visitor.get("/systems").json()) == 3
    assert other.get("/systems").json() == []


def test_demo_examples_come_back_after_being_deleted(demo, make_client):
    visitor = make_client()
    visitor.post("/auth/demo")
    for system in visitor.get("/systems").json():
        assert visitor.delete(f"/systems/{system['id']}").status_code == 204
    visitor.post("/auth/demo")
    assert len(visitor.get("/systems").json()) == 3


def test_demo_login_rejects_other_origins(demo, make_client):
    response = make_client().post("/auth/demo", headers={"Origin": "https://evil.example"})
    assert response.status_code == 403
