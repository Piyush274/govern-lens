from app import release, seed


def test_demo_account_can_sign_in_and_sees_data(monkeypatch, make_client):
    monkeypatch.setenv("SEED_EMAIL", "demo@example.com")
    monkeypatch.setenv("SEED_PASSWORD", "Demo-Passw0rd!")
    seed.main()
    client = make_client()
    response = client.post(
        "/auth/login", json={"email": "demo@example.com", "password": "Demo-Passw0rd!"}
    )
    assert response.status_code == 200, response.text
    assert client.get("/dashboard/summary").json()["total_systems"] == 3


def test_release_step_does_nothing_without_a_database(monkeypatch):
    monkeypatch.delenv("DATABASE_URL")
    release.main()
