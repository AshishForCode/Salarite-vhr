from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
import os
from typing import List, Optional
from fastapi import Depends, FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from database import Base, SessionLocal, engine, get_db
from models import Activity, Interview, Task, User
from routers.interviews import router as interviews_router
from routers.tasks import router as tasks_router
from schemas import ActivityOut, LoginRequest, UserOut
from ws import manager


def seed_demo_data():
    db = SessionLocal()
    try:
        # Seed users and starter tasks only if the users table is empty.
        if db.query(User).first() is None:
            employer = User(
                name="Alex Rivera",
                email="employer@demo.com",
                password="demo123",
                role="employer",
            )
            hr = User(
                name="Maya Patel",
                email="hr@demo.com",
                password="demo123",
                role="hr",
            )
            db.add_all([employer, hr])
            db.flush()  # Populate user IDs before inserting tasks with foreign keys.

            sample_tasks = [
                Task(
                    title="Screen 20 resumes for Backend role",
                    description="Filter Python/FastAPI applicants and shortlist top 5 profiles.",
                    priority="high",
                    status="in_progress",
                    progress=60,
                    due_date="2026-12-08",
                    created_by=employer.id,
                    assigned_to=hr.id,
                ),
                Task(
                    title="Schedule interviews for Sales team",
                    description="Coordinate voice and video screening slots for 4 SDR candidates.",
                    priority="medium",
                    status="pending",
                    progress=10,
                    due_date="2026-12-10",
                    created_by=employer.id,
                    assigned_to=hr.id,
                ),
                Task(
                    title="Verify references for Frontend Intern",
                    description="Complete final reference check and prepare offer summary.",
                    priority="low",
                    status="completed",
                    progress=100,
                    due_date="2026-12-05",
                    created_by=employer.id,
                    assigned_to=hr.id,
                ),
            ]
            db.add_all(sample_tasks)
            db.commit()

        # Check interviews separately so an existing Step 1 database still gets seeded.
        if db.query(Interview).first() is None:
            hr_user = db.query(User).filter(User.role == "hr").first()
            first_task = db.query(Task).order_by(Task.id.asc()).first()
            if hr_user is not None:
                now = datetime.now(timezone.utc)
                sample_interviews = [
                    Interview(
                        candidate_name="Rohan Verma",
                        candidate_email="rohan.verma@example.com",
                        mode="video",
                        scheduled_at=now + timedelta(hours=3),
                        status="scheduled",
                        task_id=first_task.id if first_task else None,
                        created_by=hr_user.id,
                    ),
                    Interview(
                        candidate_name="Priya Nair",
                        candidate_email="priya.nair@example.com",
                        mode="voice",
                        scheduled_at=now + timedelta(days=1),
                        status="scheduled",
                        task_id=first_task.id if first_task else None,
                        created_by=hr_user.id,
                    ),
                ]
                db.add_all(sample_interviews)
                db.flush()  # Generate IDs so placeholder room links match the saved records.
                for item in sample_interviews:
                    item.room_link = f"/room/{item.id}"
                db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure tables and demo accounts exist automatically on first boot.
    Base.metadata.create_all(bind=engine)
    seed_demo_data()
    yield


app = FastAPI(title="Salarite Virtual HR + ATS API", lifespan=lifespan)

# Read FRONTEND_URL from env (supporting comma-separated origins) with a safe local default.
frontend_url_env = os.getenv(
    "FRONTEND_URL", "http://localhost:5173,http://127.0.0.1:5173"
)
allowed_origins = (
    ["*"]
    if frontend_url_env.strip() == "*"
    else [
        origin.strip().rstrip("/")
        for origin in frontend_url_env.split(",")
        if origin.strip()
    ]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(tasks_router)
app.include_router(interviews_router)


@app.post("/login", response_model=UserOut)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.strip()).first()
    if not user or user.password != payload.password:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return user


@app.get("/users", response_model=List[UserOut])
def list_users(role: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
    return query.order_by(User.id.asc()).all()


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.get("/activities", response_model=List[ActivityOut])
def list_activities(db: Session = Depends(get_db)):
    return (
        db.query(Activity)
        .order_by(Activity.created_at.desc(), Activity.id.desc())
        .limit(20)
        .all()
    )


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Keep the socket open while waiting for client messages or disconnect.
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
