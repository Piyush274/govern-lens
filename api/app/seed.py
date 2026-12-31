"""Create the demo account and a partly assessed recruitment screening tool.

Run: python -m app.seed
"""

import os

from dotenv import load_dotenv
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import services
from .db import get_engine
from .governance import CATEGORIES
from .models import AISystem, Risk, User
from .schemas import Registration
from .security import hash_password


def seed_risk(system: AISystem, category: str, level: str, done: int = 0) -> Risk:
    example = CATEGORIES[category]["example"]
    risk = Risk(category=category, level=level, status="open", **example)
    services.apply_recommendations(risk)
    for action in risk.actions[:done]:
        action.done = True
    if done:
        risk.status = "addressed" if done >= len(risk.actions) else "mitigating"
    system.risks.append(risk)
    return risk


def add_examples(db: Session, user: User) -> None:
    """Three example systems at different stages. The caller commits."""
    screening = AISystem(
        owner_id=user.id,
        name="Recruitment Screening Assistant",
        purpose="Ranks incoming job applications against the role description so recruiters "
        "can decide whom to interview first.",
        industry="Human resources",
        intended_users="Internal recruiters and hiring managers",
    )
    seed_risk(screening, "bias", "high", done=2)
    seed_risk(screening, "privacy", "medium", done=5)
    seed_risk(screening, "transparency", "medium", done=1)
    seed_risk(screening, "security", "high")

    chatbot = AISystem(
        owner_id=user.id,
        name="Candidate FAQ Chatbot",
        purpose="Answers applicants' questions about open roles and the hiring process.",
        industry="Human resources",
        intended_users="Job applicants",
    )
    seed_risk(chatbot, "transparency", "low", done=4)
    seed_risk(chatbot, "privacy", "low", done=4)
    seed_risk(chatbot, "bias", "low", done=4)
    seed_risk(chatbot, "security", "low", done=4)

    scheduler = AISystem(
        owner_id=user.id,
        name="Interview Scheduling Optimiser",
        purpose="Proposes interview times from calendar availability.",
        industry="Human resources",
        intended_users="Recruiting coordinators",
    )

    for system in (screening, chatbot, scheduler):
        db.add(system)
        services.log(system, user, f"Registered AI system “{system.name}” (demo data)")
    screening.assessment_status = "in_progress"
    services.complete(chatbot)


def main() -> None:
    load_dotenv()
    email = os.environ.get("SEED_EMAIL", "").lower()
    password = os.environ.get("SEED_PASSWORD", "")
    if not email or len(password) < 10:
        raise SystemExit("Set SEED_EMAIL and SEED_PASSWORD (10+ characters).")
    Registration(email=email, password=password)  # same rules as sign-up

    with Session(get_engine()) as db:
        if db.scalar(select(User).where(User.email == email)):
            print("Demo account already exists; nothing to do.")
            return
        user = User(email=email, password_hash=hash_password(password))
        db.add(user)
        db.flush()

        add_examples(db, user)
        db.commit()
        print(f"Seeded 3 AI systems for {email}")


if __name__ == "__main__":
    main()
