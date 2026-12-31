from typing import Annotated

from fastapi import Cookie, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from .db import get_db
from .models import AISystem, Risk, RiskAction, User
from .security import read_token

SESSION_COOKIE = "gl_session"
Db = Annotated[Session, Depends(get_db)]


def current_user(db: Db, gl_session: Annotated[str | None, Cookie()] = None) -> User:
    user_id = read_token(gl_session) if gl_session else None
    user = db.get(User, user_id) if user_id else None
    if user is None:
        raise HTTPException(401, "Sign in required")
    return user


CurrentUser = Annotated[User, Depends(current_user)]

# Every lookup joins on the owner. Another user's record is reported as missing (404),
# so ids cannot be probed.


def owned_system(system_id: int, db: Db, user: CurrentUser) -> AISystem:
    system = db.scalar(
        select(AISystem).where(AISystem.id == system_id, AISystem.owner_id == user.id)
    )
    if system is None:
        raise HTTPException(404, "AI system not found")
    return system


def owned_risk(risk_id: int, db: Db, user: CurrentUser) -> Risk:
    risk = db.scalar(
        select(Risk).join(AISystem).where(Risk.id == risk_id, AISystem.owner_id == user.id)
    )
    if risk is None:
        raise HTTPException(404, "Risk not found")
    return risk


def owned_action(action_id: int, db: Db, user: CurrentUser) -> RiskAction:
    action = db.scalar(
        select(RiskAction)
        .join(Risk)
        .join(AISystem)
        .where(RiskAction.id == action_id, AISystem.owner_id == user.id)
    )
    if action is None:
        raise HTTPException(404, "Action not found")
    return action


OwnedSystem = Annotated[AISystem, Depends(owned_system)]
OwnedRisk = Annotated[Risk, Depends(owned_risk)]
OwnedAction = Annotated[RiskAction, Depends(owned_action)]
