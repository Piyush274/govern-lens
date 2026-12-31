"""Assessment rules. Kept free of HTTP so they can be tested and reasoned about directly."""

from datetime import timedelta

from . import schemas
from .governance import CATEGORIES, REVIEW_DAYS, actions_for
from .models import Activity, AISystem, Risk, RiskAction, User, utcnow

LEVEL_RANK = {"low": 1, "medium": 2, "high": 3}


def overall_level(risks: list[Risk]) -> str:
    """Highest open level, never an average, so one High risk cannot be diluted."""
    if not risks:
        return "not_assessed"
    open_levels = [r.level for r in risks if r.status != "addressed"]
    return max(open_levels, key=LEVEL_RANK.__getitem__) if open_levels else "addressed"


def missing_categories(system: AISystem) -> list[str]:
    present = {r.category for r in system.risks}
    return [c for c in CATEGORIES if c not in present]


def reopen(system: AISystem) -> None:
    """A changed risk picture invalidates any earlier sign-off."""
    system.assessment_status = "in_progress" if system.risks else "not_started"
    system.completed_at = None
    system.next_review_date = None


def complete(system: AISystem) -> None:
    level = overall_level(system.risks)
    system.assessment_status = "completed"
    system.completed_at = utcnow()
    system.next_review_date = system.completed_at.date() + timedelta(days=REVIEW_DAYS.get(level, 180))


def reschedule_review(system: AISystem) -> None:
    """Keep the date in step with the open risk level, counted from sign-off."""
    if system.assessment_status == "completed" and system.completed_at:
        days = REVIEW_DAYS.get(overall_level(system.risks), 180)
        system.next_review_date = system.completed_at.date() + timedelta(days=days)


def apply_recommendations(risk: Risk) -> None:
    """Rebuild a risk's actions for its level, keeping ticks on unchanged items."""
    done = {a.text for a in risk.actions if a.done}
    risk.actions = [
        RiskAction(kind=kind, text=text, done=text in done)
        for kind, text in actions_for(risk.category, risk.level)
    ]


def log(system: AISystem, user: User, event: str) -> None:
    system.activity.append(Activity(user_email=user.email, event=event[:300]))


def summarise(system: AISystem) -> schemas.SystemSummary:
    risks = system.risks
    actions = [a for r in risks for a in r.actions]
    return schemas.SystemSummary(
        id=system.id,
        name=system.name,
        purpose=system.purpose,
        industry=system.industry,
        intended_users=system.intended_users,
        assessment_status=system.assessment_status,
        overall_level=overall_level(risks),
        coverage={c: overall_level([r for r in risks if r.category == c]) for c in CATEGORIES},
        risk_count=len(risks),
        open_risk_count=sum(r.status != "addressed" for r in risks),
        actions_done=sum(a.done for a in actions),
        actions_total=len(actions),
        next_review_date=system.next_review_date,
        review_overdue=bool(system.next_review_date and system.next_review_date < utcnow().date()),
        created_at=system.created_at,
    )


def detail(system: AISystem) -> schemas.SystemDetail:
    return schemas.SystemDetail(
        **summarise(system).model_dump(),
        risks=[schemas.RiskOut.model_validate(r) for r in system.risks],
        activity=[schemas.ActivityOut.model_validate(a) for a in system.activity[:50]],
    )
