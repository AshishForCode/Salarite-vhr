from typing import List, Literal, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from database import get_db
from models import Activity, Interview, Task, User
from schemas import InterviewCreate, InterviewOut, InterviewStatusUpdate
from ws import manager

router = APIRouter(prefix="/interviews", tags=["interviews"])


@router.post("", response_model=InterviewOut, status_code=status.HTTP_201_CREATED)
async def create_interview(payload: InterviewCreate, db: Session = Depends(get_db)):
    # Verify optional task_id exists before linking so we don't store a broken reference.
    if payload.task_id is not None:
        task = db.query(Task).filter(Task.id == payload.task_id).first()
        if not task:
            raise HTTPException(status_code=404, detail="Linked task not found")

    creator_id = payload.created_by
    if creator_id is not None:
        creator = db.query(User).filter(User.id == creator_id).first()
        if not creator:
            raise HTTPException(status_code=404, detail="Creator user not found")
    else:
        # Default to the demo Virtual HR user when no explicit creator is passed.
        hr_user = db.query(User).filter(User.role == "hr").first()
        if not hr_user:
            raise HTTPException(status_code=400, detail="No HR user available")
        creator_id = hr_user.id

    interview = Interview(
        candidate_name=payload.candidate_name.strip(),
        candidate_email=payload.candidate_email.strip(),
        mode=payload.mode,
        scheduled_at=payload.scheduled_at,
        status="scheduled",
        task_id=payload.task_id,
        created_by=creator_id,
    )
    db.add(interview)
    # Flush first so SQLite assigns the auto-increment ID needed for room_link.
    db.flush()
    interview.room_link = f"/room/{interview.id}"

    db.add(
        Activity(
            message=f"HR scheduled {interview.mode} interview for {interview.candidate_name}"
        )
    )
    db.commit()
    db.refresh(interview)

    await manager.broadcast(
        {"type": "interview_scheduled", "interview_id": interview.id}
    )
    return interview


@router.get("", response_model=List[InterviewOut])
def list_interviews(
    status_filter: Optional[Literal["scheduled", "completed", "cancelled"]] = Query(
        default=None, alias="status"
    ),
    db: Session = Depends(get_db),
):
    query = db.query(Interview)
    if status_filter is not None:
        query = query.filter(Interview.status == status_filter)
    # Show soonest upcoming interviews first so HR sees what needs attention next.
    return query.order_by(Interview.scheduled_at.asc()).all()


@router.get("/{interview_id}", response_model=InterviewOut)
def get_interview(interview_id: int, db: Session = Depends(get_db)):
    interview = db.query(Interview).filter(Interview.id == interview_id).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
    return interview


@router.patch("/{interview_id}", response_model=InterviewOut)
async def update_interview_status(
    interview_id: int, payload: InterviewStatusUpdate, db: Session = Depends(get_db)
):
    interview = db.query(Interview).filter(Interview.id == interview_id).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")

    interview.status = payload.status
    db.commit()
    db.refresh(interview)

    await manager.broadcast(
        {"type": "interview_updated", "interview_id": interview.id}
    )
    return interview
