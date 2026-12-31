from datetime import date, datetime, timezone

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class LoginFailure(Base):
    """Stored in the database so the limit holds across serverless instances."""

    __tablename__ = "login_failures"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(254), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class AISystem(Base):
    __tablename__ = "ai_systems"
    __table_args__ = (
        CheckConstraint(
            "assessment_status IN ('not_started','in_progress','completed')",
            name="ck_system_status",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(120))
    purpose: Mapped[str] = mapped_column(Text)
    industry: Mapped[str] = mapped_column(String(80))
    intended_users: Mapped[str] = mapped_column(String(300))
    assessment_status: Mapped[str] = mapped_column(String(20), default="not_started")
    next_review_date: Mapped[date | None]
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    risks: Mapped[list["Risk"]] = relationship(
        back_populates="system", cascade="all, delete-orphan", order_by="Risk.id"
    )
    activity: Mapped[list["Activity"]] = relationship(
        cascade="all, delete-orphan", order_by="Activity.id.desc()"
    )


class Risk(Base):
    __tablename__ = "risks"
    __table_args__ = (
        CheckConstraint(
            "category IN ('bias','privacy','transparency','security')", name="ck_risk_category"
        ),
        CheckConstraint("level IN ('low','medium','high')", name="ck_risk_level"),
        CheckConstraint("status IN ('open','mitigating','addressed')", name="ck_risk_status"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    system_id: Mapped[int] = mapped_column(
        ForeignKey("ai_systems.id", ondelete="CASCADE"), index=True
    )
    category: Mapped[str] = mapped_column(String(20))
    title: Mapped[str] = mapped_column(String(160))
    description: Mapped[str] = mapped_column(Text)
    level: Mapped[str] = mapped_column(String(10))
    status: Mapped[str] = mapped_column(String(20), default="open")
    mitigation_note: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    system: Mapped[AISystem] = relationship(back_populates="risks")
    actions: Mapped[list["RiskAction"]] = relationship(
        back_populates="risk", cascade="all, delete-orphan", order_by="RiskAction.id"
    )


class RiskAction(Base):
    __tablename__ = "risk_actions"
    __table_args__ = (
        CheckConstraint("kind IN ('mitigation','oversight','review')", name="ck_action_kind"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    risk_id: Mapped[int] = mapped_column(ForeignKey("risks.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(20))
    text: Mapped[str] = mapped_column(String(400))
    done: Mapped[bool] = mapped_column(default=False)

    risk: Mapped[Risk] = relationship(back_populates="actions")


class Activity(Base):
    __tablename__ = "activity_log"

    id: Mapped[int] = mapped_column(primary_key=True)
    system_id: Mapped[int] = mapped_column(
        ForeignKey("ai_systems.id", ondelete="CASCADE"), index=True
    )
    user_email: Mapped[str] = mapped_column(String(254))
    event: Mapped[str] = mapped_column(String(300))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
