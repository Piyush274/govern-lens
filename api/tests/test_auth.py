import pytest

from .conftest import PASSWORD


@pytest.mark.parametrize(
    "method,path",
    [
        ("get", "/auth/me"),
        ("get", "/systems"),
        ("post", "/systems"),
        ("get", "/systems/1"),
        ("delete", "/systems/1"),
        ("post", "/systems/1/risks"),
        ("patch", "/risks/1"),
        ("patch", "/actions/1"),
        ("get", "/dashboard/summary"),
        ("get", "/catalogue"),
    ],
)
def test_routes_require_sign_in(make_client, method, path):
    assert make_client().request(method, path, json={}).status_code == 401


def test_session_cookie_is_http_only(make_client):
    response = make_client().post(
        "/auth/register", json={"email": "a@example.com", "password": PASSWORD}
    )
    cookie = response.headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=lax" in cookie
    assert "password" not in response.text


def test_forged_token_is_rejected(make_client):
    client = make_client()
    client.cookies.set("gl_session", "not.a.token")
    assert client.get("/systems").status_code == 401


def test_logout_ends_the_session(client):
    assert client.post("/auth/logout").status_code == 204
    assert client.get("/auth/me").status_code == 401


def test_duplicate_email_is_rejected_case_insensitively(make_client, client):
    response = make_client().post(
        "/auth/register", json={"email": "OWNER@example.com", "password": PASSWORD}
    )
    assert response.status_code == 409


def test_short_password_is_rejected(make_client):
    response = make_client().post(
        "/auth/register", json={"email": "a@example.com", "password": "short"}
    )
    assert response.status_code == 422


def test_repeated_failures_lock_sign_in(make_client, client):
    anon = make_client()
    body = {"email": "owner@example.com", "password": "wrong-password"}
    for _ in range(5):
        assert anon.post("/auth/login", json=body).status_code == 401
    body["password"] = PASSWORD
    assert anon.post("/auth/login", json=body).status_code == 429


def test_cross_origin_write_is_blocked(client):
    response = client.post("/auth/logout", headers={"Origin": "https://evil.example"})
    assert response.status_code == 403
    assert client.get("/auth/me").status_code == 200
