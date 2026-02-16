from flask import current_app
from flask_mail import Message
from app.extensions import mail


def build_bug_email_body(bug, assigned_user=None, current_status=None):
    assigned_name = assigned_user.username if assigned_user else "Unassigned"
    deadline_value = bug.deadline.isoformat() if bug.deadline else "Not set"
    status_value = current_status or bug.status

    lines = [
        "Bug Notification",
        "",
        f"Bug Title: {bug.title}",
        f"Bug ID: {bug.id}",
        f"Current Status: {status_value}",
        f"Assigned Developer: {assigned_name}",
        f"Deadline: {deadline_value}",
    ]
    return "\n".join(lines)


def build_otp_email_body(username, otp_code, expires_minutes):
    lines = [
        "BugTracker Email Verification",
        "",
        f"Hi {username},",
        "",
        f"Your OTP code is: {otp_code}",
        f"This code expires in {expires_minutes} minutes.",
        "",
        "If you did not request this, please ignore this email.",
    ]
    return "\n".join(lines)


def build_reset_otp_email_body(username, otp_code, expires_minutes):
    lines = [
        "BugTracker Password Reset",
        "",
        f"Hi {username},",
        "",
        f"Your password reset OTP is: {otp_code}",
        f"This code expires in {expires_minutes} minutes.",
        "",
        "If you did not request a password reset, please ignore this email.",
    ]
    return "\n".join(lines)


def build_resolution_email_body(bug, resolved_by, resolved_at, resolved_role=None):
    resolved_name = resolved_by.username if resolved_by else "Unknown"
    resolved_time = resolved_at.isoformat() if resolved_at else "Unknown"
    role_value = resolved_role.title() if resolved_role else "Unknown"

    lines = [
        "Bug Resolved",
        "",
        f"Bug ID: {bug.id}",
        f"Bug Title: {bug.title}",
        f"Bug Description: {bug.description}",
        f"Resolved By: {resolved_name} ({role_value})",
        f"Resolved At: {resolved_time}",
    ]
    return "\n".join(lines)


def send_notification_email(to_email, subject, message_body):
    if not current_app.config.get("MAIL_ENABLED", True):
        current_app.logger.info("Email disabled; skipping send to %s.", to_email)
        return False

    if not to_email:
        current_app.logger.warning("Email not sent: missing recipient.")
        return False

    try:
        message = Message(subject=subject, recipients=[to_email], body=message_body)
        mail.send(message)
        return True
    except Exception as exc:
        current_app.logger.exception("Failed to send email to %s: %s", to_email, exc)
        return False
