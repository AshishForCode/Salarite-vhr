from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from database import Base


def utc_now():
    # Use timezone-aware UTC timestamps instead of deprecated datetime.utcnow().
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    # Kept plain for demo simplicity since auth is out of scope for this prototype.
    password = Column(String, nullable=False)
    role = Column(String, nullable=False)  # "employer" or "hr"

    created_tasks = relationship(
        "Task", back_populates="creator", foreign_keys="Task.created_by"
    )
    assigned_tasks = relationship(
        "Task", back_populates="assignee", foreign_keys="Task.assigned_to"
    )
    interviews = relationship("Interview", back_populates="creator")


class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String, default="")
    priority = Column(String, default="medium")  # "low", "medium", "high"
    status = Column(String, default="pending")  # "pending", "in_progress", "completed"
    progress = Column(Integer, default=0)  # 0 to 100
    due_date = Column(String, nullable=True)  # Stored as YYYY-MM-DD to match HTML date inputs.
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    assigned_to = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    creator = relationship(
        "User", back_populates="created_tasks", foreign_keys=[created_by]
    )
    assignee = relationship(
        "User", back_populates="assigned_tasks", foreign_keys=[assigned_to]
    )
    interviews = relationship("Interview", back_populates="task")


class Interview(Base):
    __tablename__ = "interviews"

    id = Column(Integer, primary_key=True, index=True)
    candidate_name = Column(String, nullable=False)
    candidate_email = Column(String, nullable=False)
    mode = Column(String, nullable=False)  # "voice", "video", "chat"
    scheduled_at = Column(DateTime, nullable=False)
    status = Column(String, default="scheduled")  # "scheduled", "completed", "cancelled"
    task_id = Column(Integer, ForeignKey("tasks.id"), nullable=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    # Placeholder link generated for the simulated voice/video/chat call room.
    room_link = Column(String, nullable=True)

    task = relationship("Task", back_populates="interviews")
    creator = relationship("User", back_populates="interviews")


class Activity(Base):
    __tablename__ = "activities"

    id = Column(Integer, primary_key=True, index=True)
    message = Column(String, nullable=False)
    created_at = Column(DateTime, default=utc_now)
