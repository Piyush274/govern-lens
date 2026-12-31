from fastapi import APIRouter, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from .. import schemas, services
from ..deps import CurrentUser, Db, OwnedSystem
from ..models import AISystem, Risk

router = APIRouter(prefix="/systems", tags=["AI systems"])


def load_systems(db, user_id: int) -> list[AISystem]:
    query = (
        select(AISystem)
        .where(AISystem.owner_id == user_id)
        .options(selectinload(AISystem.risks).selectinload(Risk.actions))
        .order_by(AISystem.created_at.desc(), AISystem.id.desc())
    )
    return list(db.scalars(query))


@router.get("", response_model=list[schemas.SystemSummary])
def list_systems(db: Db, user: CurrentUser):
    return [services.summarise(s) for s in load_systems(db, user.id)]


@router.post("", status_code=201, response_model=schemas.SystemDetail)
def register_system(body: schemas.SystemCreate, db: Db, user: CurrentUser):
    system = AISystem(owner_id=user.id, **body.model_dump())
    services.log(system, user, f"Registered AI system “{system.name}”")
    db.add(system)
    db.commit()
    return services.detail(system)


@router.get("/{system_id}", response_model=schemas.SystemDetail)
def get_system(system: OwnedSystem):
    return services.detail(system)


@router.patch("/{system_id}", response_model=schemas.SystemDetail)
def update_system(body: schemas.SystemUpdate, system: OwnedSystem, db: Db, user: CurrentUser):
    changes = body.model_dump(exclude_none=True)
    changed = [k for k, v in changes.items() if getattr(system, k) != v]
    if changed:
        for key in changed:
            setattr(system, key, changes[key])
        # A new purpose or audience changes what was assessed.
        if {"purpose", "intended_users", "industry"} & set(changed):
            services.reopen(system)
        services.log(system, user, "Updated " + ", ".join(k.replace("_", " ") for k in changed))
        db.commit()
    return services.detail(system)


@router.delete("/{system_id}", status_code=204)
def delete_system(system: OwnedSystem, db: Db):
    db.delete(system)
    db.commit()


@router.post("/{system_id}/complete", response_model=schemas.SystemDetail)
def complete_assessment(system: OwnedSystem, db: Db, user: CurrentUser):
    missing = services.missing_categories(system)
    if missing:
        raise HTTPException(409, "Record a risk for every category first. Missing: " + ", ".join(missing))
    services.complete(system)
    services.log(system, user, "Completed the assessment")
    db.commit()
    return services.detail(system)
