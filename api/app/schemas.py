from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints, field_validator

Category = Literal["bias", "privacy", "transparency", "security"]
Level = Literal["low", "medium", "high"]
RiskStatus = Literal["open", "mitigating", "addressed"]
AssessmentStatus = Literal["not_started", "in_progress", "completed"]
OverallLevel = Literal["not_assessed", "low", "medium", "high", "addressed"]


def _text(minimum: int, maximum: int):
    return Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=minimum, max_length=maximum)
    ]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")

    @field_validator("*", mode="before")
    @classmethod
    def no_nul_bytes(cls, value):
        # PostgreSQL rejects NUL in text; fail as a validation error, not a 500.
        if isinstance(value, str) and "\x00" in value:
            raise ValueError("Contains an invalid character")
        return value


class Credentials(Input):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class Registration(Input):
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str


class SystemCreate(Input):
    name: _text(2, 120)
    purpose: _text(10, 2000)
    industry: _text(2, 80)
    intended_users: _text(2, 300)


class SystemUpdate(Input):
    name: _text(2, 120) | None = None
    purpose: _text(10, 2000) | None = None
    industry: _text(2, 80) | None = None
    intended_users: _text(2, 300) | None = None


class RiskCreate(Input):
    category: Category
    title: _text(3, 160)
    description: _text(10, 2000)
    level: Level


class RiskUpdate(Input):
    title: _text(3, 160) | None = None
    description: _text(10, 2000) | None = None
    level: Level | None = None
    status: RiskStatus | None = None
    mitigation_note: _text(0, 2000) | None = None


class ActionUpdate(Input):
    done: bool


class ActionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    kind: Literal["mitigation", "oversight", "review"]
    text: str
    done: bool


class RiskOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    category: Category
    title: str
    description: str
    level: Level
    status: RiskStatus
    mitigation_note: str
    actions: list[ActionOut]


class ActivityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_email: str
    event: str
    created_at: datetime


class SystemSummary(BaseModel):
    id: int
    name: str
    purpose: str
    industry: str
    intended_users: str
    assessment_status: AssessmentStatus
    overall_level: OverallLevel
    coverage: dict[Category, OverallLevel]
    risk_count: int
    open_risk_count: int
    actions_done: int
    actions_total: int
    next_review_date: date | None
    review_overdue: bool
    created_at: datetime


class SystemDetail(SystemSummary):
    risks: list[RiskOut]
    activity: list[ActivityOut]


class AttentionItem(BaseModel):
    system_id: int
    system_name: str
    reason: str


class DashboardSummary(BaseModel):
    total_systems: int
    by_status: dict[AssessmentStatus, int]
    open_risks_by_level: dict[Level, int]
    risks_by_category: dict[Category, dict[Level, int]]
    addressed_risks: int
    attention: list[AttentionItem]
