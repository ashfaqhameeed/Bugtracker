from flask import Flask, send_from_directory
from .extensions import db, migrate, jwt, mail
from config import Config
from flask_cors import CORS

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    CORS(app)

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    mail.init_app(app)

    from .routes.auth_routes import auth_bp
    from .routes.bug_routes import bug_bp
    from .routes.dashboard_routes import dashboard_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(bug_bp)
    app.register_blueprint(dashboard_bp, url_prefix="/dashboard")

    @app.route("/uploads/<path:filename>")
    def uploaded_file(filename):
        return send_from_directory(app.config.get("UPLOAD_FOLDER", "app/uploads"), filename)

    return app
