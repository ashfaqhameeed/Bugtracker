from flask import Blueprint, jsonify
from app.models.bug_model import Bug
from app.services.escalation_service import check_escalation

dashboard_bp = Blueprint("dashboard", __name__)

@dashboard_bp.route("/stats", methods=["GET"])
def get_stats():

    bugs = Bug.query.all()

    total = len(bugs)
    status_distribution = {}
    priority_distribution = {}
    open_count = 0
    closed = 0
    reopened = 0
    critical = 0
    escalated_count = 0

    for bug in bugs:

        status_distribution[bug.status] = status_distribution.get(bug.status, 0) + 1
        priority_distribution[bug.priority] = priority_distribution.get(bug.priority, 0) + 1

        if bug.status == "Open":
            open_count += 1
        elif bug.status == "Closed":
            closed += 1
        elif bug.status == "Reopened":
            reopened += 1

        if bug.severity == "Critical":
            critical += 1

        # 🔥 Escalation logic
        if check_escalation(bug):
            escalated_count += 1
            status_distribution["Escalated"] = status_distribution.get("Escalated", 0) + 1

    return jsonify({
        "total_bugs": total,
        "open_bugs": open_count,
        "closed_bugs": closed,
        "critical_bugs": critical,
        "escalated_bugs": escalated_count,
        "reopened_bugs": reopened,
        "status_distribution": status_distribution,
        "priority_distribution": priority_distribution,
    })
