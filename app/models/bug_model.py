from app.extensions import db
from datetime import datetime

class Bug(db.Model):
    __tablename__ = "bugs"

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200))
    description = db.Column(db.Text)
    priority = db.Column(db.String(20))
    severity = db.Column(db.String(20))
    status = db.Column(db.String(20), default="Open")
    reopen_count = db.Column(db.Integer, default=0)
    deadline = db.Column(db.Date)
    screenshot = db.Column(db.String(200))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    escalation_notified = db.Column(db.Boolean, default=False)
    resolved_at = db.Column(db.DateTime)

    created_by = db.Column(db.Integer, db.ForeignKey("users.id"))
    assigned_to = db.Column(db.Integer, db.ForeignKey("users.id"))
