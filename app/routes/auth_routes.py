from flask import Blueprint, request, jsonify, current_app
from app.models.user_model import User
from app.extensions import db
from flask_jwt_extended import create_access_token, jwt_required
from datetime import datetime, timedelta
import secrets
from app.services.email_service import build_otp_email_body, build_reset_otp_email_body, send_notification_email

auth_bp = Blueprint("auth", __name__)

ROLE_MAP = {
    "admin": "Admin",
    "developer": "Developer",
    "tester": "Tester",
}

def normalize_role(role):
    if not role:
        return None
    return role.strip().lower()

def display_role(role):
    if not role:
        return None
    return ROLE_MAP.get(role, role)


def generate_otp():
    return f"{secrets.randbelow(1000000):06d}"

@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.json or {}

    username = data.get("username")
    password = data.get("password")
    email = data.get("email")
    role = normalize_role(data.get("role"))

    if email:
        email = email.strip().lower()

    if not username or not password or not role or not email:
        return jsonify({"message": "username, email, password, and role are required"}), 400

    existing_username = User.query.filter_by(username=username).first()
    existing_email = User.query.filter_by(email=email).first()

    if existing_username and existing_username.is_active:
        return jsonify({"message": "Username already exists"}), 409

    if existing_email and existing_email.is_active:
        return jsonify({"message": "Email already exists"}), 409

    if existing_username and existing_email and existing_username.id != existing_email.id:
        return jsonify({"message": "Username or email already exists"}), 409

    user = existing_username or existing_email or User()
    user.username = username
    user.email = email
    user.role = role
    user.is_active = False
    user.set_password(password)

    otp_code = generate_otp()
    otp_minutes = current_app.config.get("OTP_EXPIRES_MINUTES", 10)
    user.otp_code = otp_code
    user.otp_expires_at = datetime.utcnow() + timedelta(minutes=otp_minutes)

    db.session.add(user)
    db.session.commit()

    subject = "Verify your BugTracker account"
    body = build_otp_email_body(user.username, otp_code, otp_minutes)
    sent = send_notification_email(user.email, subject, body)
    if not sent and current_app.config.get("MAIL_ENABLED", True):
        return jsonify({"message": "Failed to send OTP email"}), 500

    return jsonify({"message": "OTP sent to your email"}), 201


@auth_bp.route("/resend-otp", methods=["POST"])
def resend_otp():
    data = request.json or {}
    email = data.get("email")

    if email:
        email = email.strip().lower()

    if not email:
        return jsonify({"message": "email is required"}), 400

    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({"message": "User not found"}), 404

    if user.is_active:
        return jsonify({"message": "Account already verified"}), 400

    otp_code = generate_otp()
    otp_minutes = current_app.config.get("OTP_EXPIRES_MINUTES", 5)
    user.otp_code = otp_code
    user.otp_expires_at = datetime.utcnow() + timedelta(minutes=otp_minutes)
    db.session.commit()

    subject = "Verify your BugTracker account"
    body = build_otp_email_body(user.username, otp_code, otp_minutes)
    sent = send_notification_email(user.email, subject, body)
    if not sent and current_app.config.get("MAIL_ENABLED", True):
        return jsonify({"message": "Failed to send OTP email"}), 500

    return jsonify({"message": "OTP resent"}), 200


@auth_bp.route("/verify-otp", methods=["POST"])
def verify_otp():
    data = request.json or {}
    email = data.get("email")
    otp_code = data.get("otp")

    if email:
        email = email.strip().lower()

    if not email or not otp_code:
        return jsonify({"message": "email and otp are required"}), 400

    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({"message": "User not found"}), 404

    if user.is_active:
        return jsonify({"message": "Account already verified"}), 200

    if not user.otp_code or user.otp_code != otp_code:
        return jsonify({"message": "Invalid OTP"}), 400

    if user.otp_expires_at and user.otp_expires_at < datetime.utcnow():
        return jsonify({"message": "OTP expired"}), 400

    user.is_active = True
    user.otp_code = None
    user.otp_expires_at = None
    db.session.commit()

    return jsonify({"message": "Account verified"}), 200


@auth_bp.route("/forgot-password", methods=["POST"])
def forgot_password():
    data = request.json or {}
    identifier = data.get("identifier")

    if not identifier:
        return jsonify({"message": "username or email is required"}), 400

    user = User.query.filter_by(username=identifier).first()
    if not user:
        user = User.query.filter_by(email=identifier.strip().lower()).first()

    if not user:
        return jsonify({"message": "User not registered"}), 404

    otp_code = generate_otp()
    otp_minutes = current_app.config.get("OTP_EXPIRES_MINUTES", 5)
    user.reset_otp_code = otp_code
    user.reset_otp_expires_at = datetime.utcnow() + timedelta(minutes=otp_minutes)
    db.session.commit()

    subject = "Reset your BugTracker password"
    body = build_reset_otp_email_body(user.username, otp_code, otp_minutes)
    sent = send_notification_email(user.email, subject, body)
    if not sent and current_app.config.get("MAIL_ENABLED", True):
        return jsonify({"message": "Failed to send OTP email"}), 500

    return jsonify({"message": "OTP sent", "email": user.email}), 200


@auth_bp.route("/resend-reset-otp", methods=["POST"])
def resend_reset_otp():
    data = request.json or {}
    email = data.get("email")

    if email:
        email = email.strip().lower()

    if not email:
        return jsonify({"message": "email is required"}), 400

    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({"message": "User not registered"}), 404

    otp_code = generate_otp()
    otp_minutes = current_app.config.get("OTP_EXPIRES_MINUTES", 5)
    user.reset_otp_code = otp_code
    user.reset_otp_expires_at = datetime.utcnow() + timedelta(minutes=otp_minutes)
    db.session.commit()

    subject = "Reset your BugTracker password"
    body = build_reset_otp_email_body(user.username, otp_code, otp_minutes)
    sent = send_notification_email(user.email, subject, body)
    if not sent and current_app.config.get("MAIL_ENABLED", True):
        return jsonify({"message": "Failed to send OTP email"}), 500

    return jsonify({"message": "OTP resent"}), 200


@auth_bp.route("/verify-reset-otp", methods=["POST"])
def verify_reset_otp():
    data = request.json or {}
    email = data.get("email")
    otp_code = data.get("otp")

    if email:
        email = email.strip().lower()

    if not email or not otp_code:
        return jsonify({"message": "email and otp are required"}), 400

    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({"message": "User not registered"}), 404

    if not user.reset_otp_code or user.reset_otp_code != otp_code:
        return jsonify({"message": "Invalid OTP"}), 400

    if user.reset_otp_expires_at and user.reset_otp_expires_at < datetime.utcnow():
        return jsonify({"message": "OTP expired"}), 400

    return jsonify({"message": "OTP verified"}), 200


@auth_bp.route("/reset-password", methods=["POST"])
def reset_password():
    data = request.json or {}
    email = data.get("email")
    otp_code = data.get("otp")
    new_password = data.get("new_password")

    if email:
        email = email.strip().lower()

    if not email or not otp_code or not new_password:
        return jsonify({"message": "email, otp, and new_password are required"}), 400

    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({"message": "User not registered"}), 404

    if not user.reset_otp_code or user.reset_otp_code != otp_code:
        return jsonify({"message": "Invalid OTP"}), 400

    if user.reset_otp_expires_at and user.reset_otp_expires_at < datetime.utcnow():
        return jsonify({"message": "OTP expired"}), 400

    user.set_password(new_password)
    user.reset_otp_code = None
    user.reset_otp_expires_at = None
    db.session.commit()

    return jsonify({"message": "Password updated successfully"}), 200


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.json or {}

    identifier = data.get("identifier") or data.get("username") or data.get("email")
    password = data.get("password")

    if not identifier or not password:
        return jsonify({"message": "username/email and password are required"}), 400

    user = User.query.filter_by(username=identifier).first()
    if not user:
        user = User.query.filter_by(email=identifier).first()

    if user and not user.is_active:
        return jsonify({"message": "Account not verified"}), 403

    if user and user.check_password(password):
        token = create_access_token(identity=str(user.id))
        return jsonify({
            "token": token,
            "access_token": token,
            "user": {
                "id": user.id,
                "username": user.username,
                "role": display_role(user.role),
            },
        })

    return jsonify({"message": "Invalid credentials"}), 401


@auth_bp.route("/users/developers", methods=["GET"])
@jwt_required()
def list_developers():
    developers = User.query.filter_by(role="developer").all()
    return jsonify([
        {
            "id": dev.id,
            "username": dev.username,
            "role": display_role(dev.role),
        }
        for dev in developers
    ])
