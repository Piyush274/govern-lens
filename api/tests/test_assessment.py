from datetime import datetime, timedelta, timezone

import pytest

CATEGORIES = ["bias", "privacy", "transparency", "security"]


def add_risk(client, system_id, category="bias", level="high"):
    response = client.post(
        f"/systems/{system_id}/risks",
        json={
            "category": category,
            "title": f"A {category} risk",
            "description": "Something that could harm candidates.",
            "level": level,
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def finish_actions(client, risk):
    for action in risk["actions"]:
        client.patch(f"/actions/{action['id']}", json={"done": True})


@pytest.mark.parametrize(
    "patch",
    [
        {"name": " "},
        {"purpose": "too short"},
        {"industry": "x" * 81},
        {"intended_users": None},
        {"owner_id": 99},
        {"name": "bad\u0000name"},
    ],
)
def test_registration_is_validated(client, patch):
    body = {
        "name": "Tool",
        "purpose": "Ranks job applications.",
        "industry": "HR",
        "intended_users": "Recruiters",
    } | patch
    assert client.post("/systems", json=body).status_code == 422


def test_invalid_level_and_category_are_rejected(client, system_id):
    base = {"title": "Risk", "description": "Long enough text.", "category": "bias", "level": "low"}
    for bad in ({"level": "critical"}, {"category": "weather"}):
        assert client.post(f"/systems/{system_id}/risks", json=base | bad).status_code == 422


def test_new_system_is_not_assessed_rather_than_low(client, system_id):
    system = client.get(f"/systems/{system_id}").json()
    assert system["overall_level"] == "not_assessed"
    assert system["assessment_status"] == "not_started"


def test_higher_levels_get_stronger_recommendations(client, system_id):
    low = add_risk(client, system_id, "bias", "low")["risks"][-1]["actions"]
    high = add_risk(client, system_id, "bias", "high")["risks"][-1]["actions"]
    assert len(high) > len(low)
    assert {a["kind"] for a in high} == {"mitigation", "oversight", "review"}
    assert any("before any decision" in a["text"] for a in high)


def test_overall_level_is_the_highest_open_risk(client, system_id):
    add_risk(client, system_id, "bias", "low")
    system = add_risk(client, system_id, "security", "high")
    assert system["overall_level"] == "high"


def test_completion_needs_every_category(client, system_id):
    add_risk(client, system_id, "bias")
    response = client.post(f"/systems/{system_id}/complete")
    assert response.status_code == 409
    assert "privacy" in response.json()["detail"]


def test_completion_sets_review_date_and_changes_reopen(client, system_id):
    for category in CATEGORIES:
        add_risk(client, system_id, category, "medium")
    done = client.post(f"/systems/{system_id}/complete").json()
    assert done["assessment_status"] == "completed"
    assert done["next_review_date"] == str(datetime.now(timezone.utc).date() + timedelta(days=90))

    changed = client.patch(f"/risks/{done['risks'][0]['id']}", json={"level": "high"}).json()
    assert changed["assessment_status"] == "in_progress"
    assert changed["next_review_date"] is None


def test_risk_cannot_be_addressed_with_actions_outstanding(client, system_id):
    risk = add_risk(client, system_id)["risks"][0]
    url = f"/risks/{risk['id']}"
    assert client.patch(url, json={"status": "addressed"}).status_code == 409

    finish_actions(client, risk)
    system = client.patch(url, json={"status": "addressed"}).json()
    assert system["overall_level"] == "addressed"
    assert system["open_risk_count"] == 0


def test_unticking_an_action_reopens_an_addressed_risk(client, system_id):
    risk = add_risk(client, system_id)["risks"][0]
    finish_actions(client, risk)
    client.patch(f"/risks/{risk['id']}", json={"status": "addressed"})
    system = client.patch(f"/actions/{risk['actions'][0]['id']}", json={"done": False}).json()
    assert system["risks"][0]["status"] == "mitigating"


def test_changes_are_logged_with_the_author(client, system_id):
    system = add_risk(client, system_id)
    assert system["activity"][0]["user_email"] == "owner@example.com"
    assert "bias risk" in system["activity"][0]["event"]


def test_dashboard_counts(client, system_id):
    add_risk(client, system_id, "bias", "high")
    add_risk(client, system_id, "privacy", "low")
    summary = client.get("/dashboard/summary").json()
    assert summary["total_systems"] == 1
    assert summary["open_risks_by_level"] == {"low": 1, "medium": 0, "high": 1}
    assert summary["by_status"]["in_progress"] == 1
    assert summary["attention"][0]["reason"] == "1 open high risk"


def test_another_user_cannot_see_or_change_records(make_client, client, system_id):
    risk = add_risk(client, system_id)["risks"][0]
    other = make_client("other@example.com")

    assert other.get("/systems").json() == []
    assert other.get(f"/systems/{system_id}").status_code == 404
    assert other.delete(f"/systems/{system_id}").status_code == 404
    assert other.post(f"/systems/{system_id}/complete").status_code == 404
    assert other.patch(f"/risks/{risk['id']}", json={"level": "low"}).status_code == 404
    assert other.delete(f"/risks/{risk['id']}").status_code == 404
    action = risk["actions"][0]["id"]
    assert other.patch(f"/actions/{action}", json={"done": True}).status_code == 404


def test_deleting_a_system_removes_its_risks(client, system_id):
    risk = add_risk(client, system_id)["risks"][0]
    assert client.delete(f"/systems/{system_id}").status_code == 204
    assert client.patch(f"/risks/{risk['id']}", json={"level": "low"}).status_code == 404
