import os
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Read DATABASE_URL from env for deployment flexibility while defaulting to local SQLite.
SQLALCHEMY_DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./salarite.db")

# SQLite restricts a connection to the creating thread, so disable that check
# because FastAPI handles requests across multiple worker threads.
connect_args = (
    {"check_same_thread": False}
    if SQLALCHEMY_DATABASE_URL.startswith("sqlite")
    else {}
)

engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args=connect_args)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    # Yield a request-scoped session and always close it to avoid leaking connections.
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
