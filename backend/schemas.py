from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


def _require_non_empty(value: str, field_name: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_name} cannot be empty")
    return cleaned


class LoginRequest(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: str

    model_config = ConfigDict(from_attributes=True)


class TaskCreate(BaseModel):
    title: str
    description: str = ""
    priority: Literal["low", "medium", "high"] = "medium"
    due_date: Optional[str] = None
    created_by: Optional[int] = None
    assigned_to: Optional[int] = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        return _require_non_empty(value, "title")


class TaskUpdate(BaseModel):
    status: Optional[Literal["pending", "in_progress", "completed"]] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)


class TaskOut(BaseModel):
    id: int
    title: str
    description: str
    priority: str
    status: str
    progress: int
    due_date: Optional[str] = None
    created_by: int
    assigned_to: Optional[int] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class InterviewCreate(BaseModel):
    candidate_name: str
    candidate_email: str
    mode: Literal["voice", "video", "chat"]
    scheduled_at: datetime
    task_id: Optional[int] = None
    # Optional so clients can omit it and let the backend default to the demo HR user.
    created_by: Optional[int] = None

    @field_validator("candidate_name")
    @classmethod
    def validate_candidate_name(cls, value: str) -> str:
        return _require_non_empty(value, "candidate_name")

    @field_validator("candidate_email")
    @classmethod
    def validate_candidate_email(cls, value: str) -> str:
        cleaned = _require_non_empty(value, "candidate_email")
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("candidate_email must be a valid email address")
        return cleaned


class InterviewStatusUpdate(BaseModel):
    status: Literal["completed", "cancelled"]


class InterviewOut(BaseModel):
    id: int
    candidate_name: str
    candidate_email: str
    mode: str
    scheduled_at: datetime
    status: str
    task_id: Optional[int] = None
    created_by: int
    room_link: Optional[str] = None

    # Allow Pydantic to read fields directly from SQLAlchemy ORM model instances.
    model_config = ConfigDict(from_attributes=True)


class ActivityOut(BaseModel):
    id: int
    message: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
