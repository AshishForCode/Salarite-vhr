from typing import List, Literal, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from database import get_db
from models import Activity, Task, User
from schemas import TaskCreate, TaskOut, TaskUpdate
from ws import manager

router = APIRouter(prefix="/tasks", tags=["tasks"])


@router.get("", response_model=List[TaskOut])
def list_tasks(
    status_filter: Optional[Literal["pending", "in_progress", "completed"]] = Query(
        default=None, alias="status"
    ),
    priority: Optional[Literal["low", "medium", "high"]] = None,
    db: Session = Depends(get_db),
):
    query = db.query(Task)
    if status_filter is not None:
        query = query.filter(Task.status == status_filter)
    if priority is not None:
        query = query.filter(Task.priority == priority)
    return query.order_by(Task.created_at.desc(), Task.id.desc()).all()


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
async def create_task(payload: TaskCreate, db: Session = Depends(get_db)):
    creator_id = payload.created_by
    if creator_id is not None:
        if not db.query(User).filter(User.id == creator_id).first():
            raise HTTPException(status_code=404, detail="Creator user not found")
    else:
        employer = db.query(User).filter(User.role == "employer").first()
        if not employer:
            raise HTTPException(status_code=400, detail="No employer user available")
        creator_id = employer.id

    assignee_id = payload.assigned_to
    if assignee_id is not None:
        if not db.query(User).filter(User.id == assignee_id).first():
            raise HTTPException(status_code=404, detail="Assignee user not found")
    else:
        hr_user = db.query(User).filter(User.role == "hr").first()
        assignee_id = hr_user.id if hr_user else None

    task = Task(
        title=payload.title,
        description=payload.description.strip(),
        priority=payload.priority,
        status="pending",
        progress=0,
        due_date=payload.due_date,
        created_by=creator_id,
        assigned_to=assignee_id,
    )
    db.add(task)
    db.flush()  # Populate task.id before broadcasting to connected dashboards.

    db.add(Activity(message=f"Employer assigned '{task.title}'"))
    db.commit()
    db.refresh(task)

    # Notify connected Employer/HR dashboards so the new task appears immediately.
    await manager.broadcast({"type": "task_created", "task_id": task.id})
    return task


@router.patch("/{task_id}", response_model=TaskOut)
async def update_task(
    task_id: int, payload: TaskUpdate, db: Session = Depends(get_db)
):
    if payload.status is None and payload.progress is None:
        raise HTTPException(
            status_code=400, detail="Provide status or progress to update"
        )

    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    if payload.progress is not None:
        task.progress = payload.progress
    if payload.status is not None:
        task.status = payload.status

    # Keep status and 100% progress aligned when only one field is edited.
    if payload.status == "completed" and payload.progress is None:
        task.progress = 100
    elif payload.progress == 100 and payload.status is None:
        task.status = "completed"
    elif payload.progress is not None and 0 < payload.progress < 100 and payload.status is None:
        if task.status == "pending":
            task.status = "in_progress"

    db.add(Activity(message=f"HR updated '{task.title}' to {task.progress}%"))
    db.commit()
    db.refresh(task)

    await manager.broadcast({"type": "task_updated", "task_id": task.id})
    return task
