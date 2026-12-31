from fastapi import APIRouter

from .. import schemas, services
from ..deps import CurrentUser, Db
from ..governance import CATALOGUE_VERSION, CATEGORIES
from .systems import load_systems

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard/summary", response_model=schemas.DashboardSummary)
def summary(db: Db, user: CurrentUser):
    systems = load_systems(db, user.id)
    risks = [r for s in systems for r in s.risks]
    open_risks = [r for r in risks if r.status != "addressed"]

    attention = []
    for system in systems:
        view = services.summarise(system)
        high = sum(r.level == "high" and r.status != "addressed" for r in system.risks)
        if high:
            reason = f"{high} open high risk{'s' if high > 1 else ''}"
        elif view.review_overdue:
            reason = f"Review overdue since {view.next_review_date:%d %b %Y}"
        elif view.assessment_status == "not_started":
            reason = "Not assessed yet"
        else:
            continue
        attention.append(
            schemas.AttentionItem(system_id=system.id, system_name=system.name, reason=reason)
        )

    levels = ("low", "medium", "high")
    return schemas.DashboardSummary(
        total_systems=len(systems),
        by_status={
            status: sum(s.assessment_status == status for s in systems)
            for status in ("not_started", "in_progress", "completed")
        },
        open_risks_by_level={lv: sum(r.level == lv for r in open_risks) for lv in levels},
        risks_by_category={
            c: {lv: sum(r.category == c and r.level == lv for r in open_risks) for lv in levels}
            for c in CATEGORIES
        },
        addressed_risks=len(risks) - len(open_risks),
        attention=attention,
    )


@router.get("/catalogue")
def catalogue(user: CurrentUser):
    return {
        "version": CATALOGUE_VERSION,
        "categories": [
            {"id": key, "label": v["label"], "question": v["question"], "example": v["example"]}
            for key, v in CATEGORIES.items()
        ],
    }
