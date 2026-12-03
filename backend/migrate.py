from app import app, db
from sqlalchemy import text
import traceback

with app.app_context():
    try:
        db.session.execute(text('ALTER TABLE complaints ADD COLUMN rating INTEGER DEFAULT 0'))
        print("Added rating column")
    except Exception as e:
        print(f"Rating column might already exist: {e}")

    try:
        db.session.execute(text('ALTER TABLE complaints ADD COLUMN resolved_at DATETIME'))
        print("Added resolved_at column")
    except Exception as e:
        print(f"resolved_at column might already exist: {e}")

    try:
        db.session.commit()
        print("Migration complete")
    except Exception as e:
        print(f"Commit failed: {e}")
