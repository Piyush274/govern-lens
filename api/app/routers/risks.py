from fastapi import APIRouter, HTTPException

from .. import schemas, services
from ..deps import CurrentUser, Db, OwnedAction, OwnedRisk, OwnedSystem
from ..models import Risk

router = APIRouter(tags=["risk assessment"])


@router.post("/systems/{system_id}/risks", status_code=201, response_model=schemas.SystemDetail)
def add_risk(body: schemas.RiskCreate, system: OwnedSystem, db: Db, user: CurrentUser):
    if len(system.risks) >= 50:
        raise HTTPException(409, "This system already has the maximum of 50 risks")
    risk = Risk(**body.model_dump(), status="open")
    services.apply_recommendations(risk)
    system.risks.append(risk)
    services.reopen(system)
    services.log(system, user, f"Added {risk.level} {risk.category} risk “{risk.title}”")
    db.commit()
    return services.detail(system)


@router.patch("/risks/{risk_id}", response_model=schemas.SystemDetail)
def update_risk(body: schemas.RiskUpdate, risk: OwnedRisk, db: Db, user: CurrentUser):
    system = risk.system
    changes = {
        k: v for k, v in body.model_dump(exclude_none=True).items() if getattr(risk, k) != v
    }
    if not changes:
        return services.detail(system)

    for key, value in changes.items():
        setattr(risk, key, value)
    if "level" in changes:
        services.apply_recommendations(risk)
    if risk.status == "addressed" and not all(a.done for a in risk.actions):
        if "status" in changes:
            raise HTTPException(409, "Complete every recommended action before marking this addressed")
        risk.status = "mitigating"  # a level change added actions that are still to do

    if {"title", "description", "level"} & set(changes):
        services.reopen(system)
    else:
        services.reschedule_review(system)
    what = ", ".join(
        f"{k} to {v}" if k in ("level", "status") else k.replace("_", " ")
        for k, v in changes.items()
    )
    services.log(system, user, f"Changed “{risk.title}”: {what}")
    db.commit()
    return services.detail(system)


@router.delete("/risks/{risk_id}", response_model=schemas.SystemDetail)
def delete_risk(risk: OwnedRisk, db: Db, user: CurrentUser):
    system = risk.system
    system.risks.remove(risk)
    services.reopen(system)
    services.log(system, user, f"Removed {risk.category} risk “{risk.title}”")
    db.commit()
    return services.detail(system)


@router.patch("/actions/{action_id}", response_model=schemas.SystemDetail)
def update_action(body: schemas.ActionUpdate, action: OwnedAction, db: Db, user: CurrentUser):
    risk = action.risk
    system = risk.system
    if action.done != body.done:
        action.done = body.done
        if body.done and risk.status == "open":
            risk.status = "mitigating"
        elif not body.done and risk.status == "addressed":
            risk.status = "mitigating"
        services.reschedule_review(system)
        verb = "Completed" if body.done else "Reopened"
        services.log(system, user, f"{verb} {action.kind} action on “{risk.title}”")
        db.commit()
    return services.detail(system)
