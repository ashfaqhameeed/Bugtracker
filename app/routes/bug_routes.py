from flask import Blueprint, request, jsonify, current_app
from app.models.bug_model import Bug
from app.extensions import db
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
import os
import math
from datetime import datetime
from app.services.severity_service import suggest_severity
from app.models.user_model import User
from app.services.escalation_service import check_escalation
from app.services.email_service import build_bug_email_body, build_resolution_email_body, send_notification_email


bug_bp = Blueprint("bug", __name__)

def build_screenshot_url(filename):
    if not filename:
        return None
    base = request.host_url.rstrip("/")
    return f"{base}/uploads/{filename}"

def serialize_bug(bug, user_lookup=None):
    if user_lookup is None:
        user_lookup = {}

    is_escalated = check_escalation(bug)
    status_value = "Escalated" if is_escalated else bug.status

    return {
        "id": bug.id,
        "title": bug.title,
        "description": bug.description,
        "priority": bug.priority,
        "severity": bug.severity,
        "status": status_value,
        "deadline": bug.deadline.isoformat() if bug.deadline else None,
        "screenshot": build_screenshot_url(bug.screenshot),
        "reopen_count": bug.reopen_count,
        "escalated": is_escalated,
        "assigned_to": user_lookup.get(bug.assigned_to),
        "created_by": user_lookup.get(bug.created_by),
        "created_at": bug.created_at.isoformat() if bug.created_at else None,
        "updated_at": None,
    }

def get_user_lookup(bugs):
    user_ids = set()
    for bug in bugs:
        if bug.created_by:
            user_ids.add(bug.created_by)
        if bug.assigned_to:
            user_ids.add(bug.assigned_to)

    if not user_ids:
        return {}

    users = User.query.filter(User.id.in_(user_ids)).all()
    return {user.id: user.username for user in users}


def get_user_by_id(user_id):
    if not user_id:
        return None
    return User.query.get(int(user_id))


def notify_assignment(bug, developer_user):
    if not developer_user or not developer_user.email:
        current_app.logger.warning("Assignment email skipped for bug %s: missing developer email.", bug.id)
        return False

    subject = f"Bug Assigned: {bug.title} (#{bug.id})"
    body = build_bug_email_body(bug, assigned_user=developer_user)
    return send_notification_email(developer_user.email, subject, body)


def notify_resolution(bug, creator_user, resolver_user):
    if not creator_user or not creator_user.email:
        current_app.logger.warning("Resolution email skipped for bug %s: missing creator email.", bug.id)
        return False

    subject = f"Bug Resolved: {bug.title} (#{bug.id})"
    resolved_role = (resolver_user.role or "") if resolver_user else ""
    body = build_resolution_email_body(
        bug,
        resolved_by=resolver_user,
        resolved_at=bug.resolved_at,
        resolved_role=resolved_role,
    )
    return send_notification_email(creator_user.email, subject, body)


def process_escalation_notifications(bugs):
    updated = False

    for bug in bugs:
        if bug.escalation_notified:
            continue
        if not check_escalation(bug):
            continue

        assigned_user = get_user_by_id(bug.assigned_to)
        creator_user = get_user_by_id(bug.created_by)
        recipient_email = None

        if assigned_user and assigned_user.email:
            recipient_email = assigned_user.email
        elif creator_user and creator_user.email:
            recipient_email = creator_user.email

        if not recipient_email:
            current_app.logger.warning("Escalation email skipped for bug %s: no recipient email.", bug.id)
            continue

        subject = f"Bug Escalated: {bug.title} (#{bug.id})"
        body = build_bug_email_body(bug, assigned_user=assigned_user, current_status="Escalated")

        if send_notification_email(recipient_email, subject, body):
            bug.escalation_notified = True
            updated = True

    if updated:
        db.session.commit()

@bug_bp.route("/create", methods=["POST"])
@bug_bp.route("/bugs/create", methods=["POST"])
@jwt_required()
def create_bug():

    user_id = int(get_jwt_identity())

    title = request.form.get("title")
    description = request.form.get("description")
    priority = request.form.get("priority")
    deadline = request.form.get("deadline")

    # Smart severity suggestion
    severity = suggest_severity(description)

    file = request.files.get("screenshot")

    filename = None
    if file:
        filename = secure_filename(file.filename)
        upload_folder = current_app.config.get("UPLOAD_FOLDER", "app/uploads")
        os.makedirs(upload_folder, exist_ok=True)
        file.save(os.path.join(upload_folder, filename))

    bug = Bug(
        title=title,
        description=description,
        priority=priority,
        severity=severity,
        deadline=datetime.strptime(deadline, "%Y-%m-%d") if deadline else None,
        screenshot=filename,
        created_by=user_id
    )

    db.session.add(bug)
    db.session.commit()

    user_lookup = get_user_lookup([bug])
    return jsonify(serialize_bug(bug, user_lookup)), 201

@bug_bp.route("/bugs/<int:bug_id>", methods=["GET"])
@jwt_required()
def get_bug(bug_id):
    bug = Bug.query.get_or_404(bug_id)
    user_id = int(get_jwt_identity())
    current_user = User.query.get(user_id)
    current_role = (current_user.role or "").lower()

    # Developers can only view bugs assigned to them
    if current_role == "developer" and bug.assigned_to != user_id:
        return jsonify({"message": "Developers can only access assigned bugs"}), 403

    process_escalation_notifications([bug])

    user_lookup = get_user_lookup([bug])
    return jsonify(serialize_bug(bug, user_lookup))

@bug_bp.route("/update_status/<int:bug_id>", methods=["PUT"])
@jwt_required()
def update_status(bug_id):

    user_id = int(get_jwt_identity())
    current_user = User.query.get(user_id)
    current_role = (current_user.role or "").lower()

    bug = Bug.query.get_or_404(bug_id)
    data = request.json
    new_status = data.get("status")

    old_status = bug.status

    # 🔹 Tester can only reopen
    if current_role == "tester":
        if new_status != "Reopened":
            return jsonify({"message": "Tester can only reopen bugs"}), 403

    # 🔹 Developer can only move to In Progress or Resolved
    if current_role == "developer":
        if bug.assigned_to != user_id:
            return jsonify({"message": "Developers can only update assigned bugs"}), 403
        if new_status not in ["In Progress", "Resolved"]:
            return jsonify({"message": "Developer cannot set this status"}), 403

    # 🔹 Admin can close bug
    if current_role == "admin":
        if new_status not in ["Closed"]:
            return jsonify({"message": "Admin can only close bugs"}), 403

    # Reopen logic
    if old_status == "Closed" and new_status == "Reopened":
        bug.reopen_count += 1

    if new_status == "Resolved":
        bug.resolved_at = datetime.utcnow()
    elif old_status == "Resolved":
        bug.resolved_at = None

    bug.status = new_status
    db.session.commit()

    if new_status == "Resolved":
        creator_user = get_user_by_id(bug.created_by)
        notify_resolution(bug, creator_user, current_user)

    user_lookup = get_user_lookup([bug])
    return jsonify({
        "message": "Status updated",
        "reopen_count": bug.reopen_count,
        "bug": serialize_bug(bug, user_lookup),
    })

@bug_bp.route("/reopen/<int:bug_id>", methods=["PUT"])
@jwt_required()
def reopen_bug(bug_id):
    user_id = get_jwt_identity()
    current_user = User.query.get(int(user_id))
    current_role = (current_user.role or "").lower()

    if current_role not in ["tester", "admin"]:
        return jsonify({"message": "Only tester or admin can reopen bugs"}), 403

    bug = Bug.query.get_or_404(bug_id)

    if bug.status not in ["Resolved", "Closed"]:
        return jsonify({"message": "Bug can only be reopened from Resolved or Closed"}), 400

    bug.status = "Reopened"
    bug.reopen_count += 1
    bug.resolved_at = None
    db.session.commit()

    user_lookup = get_user_lookup([bug])
    return jsonify({
        "message": "Bug reopened",
        "reopen_count": bug.reopen_count,
        "bug": serialize_bug(bug, user_lookup),
    })

@bug_bp.route("/assign/<int:bug_id>", methods=["PUT"])
@jwt_required()
def assign_bug(bug_id):

    user_id = get_jwt_identity()
    current_user = User.query.get(int(user_id))
    current_role = (current_user.role or "").lower()

    if current_role != "admin":
        return jsonify({"message": "Only admin can assign bugs"}), 403

    bug = Bug.query.get_or_404(bug_id)
    data = request.json

    developer_id = data.get("developer_id")

    if not developer_id:
        return jsonify({"message": "Developer ID required"}), 400

    bug.assigned_to = developer_id
    bug.status = "Assigned"

    db.session.commit()

    developer_user = get_user_by_id(developer_id)
    notify_assignment(bug, developer_user)

    return jsonify({"message": "Bug assigned successfully"})

@bug_bp.route("/bugs", methods=["GET"])
@jwt_required()
def list_bugs():

    # Get query parameters
    status = request.args.get("status")
    priority = request.args.get("priority")
    search = request.args.get("search")
    page = request.args.get("page", 1, type=int)
    limit = request.args.get("limit", 5, type=int)

    user_id = int(get_jwt_identity())
    current_user = User.query.get(user_id)
    current_role = (current_user.role or "").lower()

    query = Bug.query

    if current_role == "developer":
        query = query.filter(Bug.assigned_to == user_id)

    # 🔎 Filter by status
    if status and status != "Escalated":
        query = query.filter(Bug.status == status)

    # 🔎 Filter by priority
    if priority:
        query = query.filter(Bug.priority == priority)

    # 🔎 Search by title
    if search:
        query = query.filter(Bug.title.ilike(f"%{search}%"))

    if status == "Escalated":
        all_bugs = query.all()
        escalated_bugs = [bug for bug in all_bugs if check_escalation(bug)]

        total = len(escalated_bugs)
        pages = math.ceil(total / limit) if limit else 1
        pages = pages if pages > 0 else 1
        start = (page - 1) * limit
        end = start + limit
        page_items = escalated_bugs[start:end]
    else:
        paginated = query.paginate(page=page, per_page=limit, error_out=False)
        total = paginated.total
        pages = paginated.pages
        page_items = paginated.items

    process_escalation_notifications(page_items)

    user_lookup = get_user_lookup(page_items)
    bugs = [serialize_bug(bug, user_lookup) for bug in page_items]

    return jsonify({
        "total": total,
        "page": page,
        "pages": pages,
        "bugs": bugs,
    })
