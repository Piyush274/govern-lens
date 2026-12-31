from datetime import timedelta

from fastapi import APIRouter, HTTPException, Response
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError

from .. import schemas, seed
from ..config import get_settings
from ..deps import SESSION_COOKIE, CurrentUser, Db
from ..models import AISystem, LoginFailure, User, utcnow
from ..security import DUMMY_HASH, create_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["authentication"])

MAX_FAILURES = 5
LOCK_WINDOW = timedelta(minutes=15)


def _start_session(response: Response, user: User) -> User:
    settings = get_settings()
    response.set_cookie(
        SESSION_COOKIE,
        create_token(user.id),
        max_age=settings.session_hours * 3600,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        path="/",
    )
    return user


@router.post("/register", status_code=201, response_model=schemas.UserOut)
def register(body: schemas.Registration, response: Response, db: Db):
    user = User(email=body.email.lower(), password_hash=hash_password(body.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "An account with this email already exists") from None
    return _start_session(response, user)


@router.post("/login", response_model=schemas.UserOut)
def login(body: schemas.Credentials, response: Response, db: Db):
    email = body.email.lower()
    since = utcnow() - LOCK_WINDOW
    failures = db.scalar(
        select(func.count()).where(LoginFailure.email == email, LoginFailure.created_at > since)
    )
    if failures >= MAX_FAILURES:
        raise HTTPException(429, "Too many attempts. Try again in 15 minutes.")

    user = db.scalar(select(User).where(User.email == email))
    valid = verify_password(body.password, user.password_hash if user else DUMMY_HASH)
    if not (user and valid):
        db.add(LoginFailure(email=email))
        db.commit()
        raise HTTPException(401, "Email or password is incorrect")

    db.execute(delete(LoginFailure).where(LoginFailure.email == email))
    db.commit()
    return _start_session(response, user)


def _demo_email() -> str | None:
    settings = get_settings()
    return settings.seed_email.lower() if settings.demo_login and settings.seed_email else None


@router.get("/demo")
def demo_available():
    return {"enabled": _demo_email() is not None}


@router.post("/demo", response_model=schemas.UserOut)
def demo_login(response: Response, db: Db):
    """Sign in to the shared demo account without a password. Only ever that account."""
    email = _demo_email()
    user = db.scalar(select(User).where(User.email == email)) if email else None
    if user is None:
        raise HTTPException(404, "Demo sign-in is not available")
    # Visitors share this account, so put the examples back if someone removed them all.
    if not db.scalar(select(func.count()).select_from(AISystem).where(AISystem.owner_id == user.id)):
        seed.add_examples(db, user)
        db.commit()
    return _start_session(response, user)


@router.post("/logout", status_code=204)
def logout(response: Response):
    response.delete_cookie(SESSION_COOKIE, path="/")


@router.get("/me", response_model=schemas.UserOut)
def me(user: CurrentUser):
    return user
