import os
from pathlib import Path

os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///./test.db"
os.environ["JWT_SECRET_KEY"] = "test-secret"

test_db_path = Path("test.db")
if test_db_path.exists():
    test_db_path.unlink()
