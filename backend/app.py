import os
import uuid
import psycopg
from psycopg.rows import dict_row
from dotenv import load_dotenv
from functools import wraps

from flask import Flask, jsonify, request, send_from_directory, session
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from flask_wtf.csrf import CSRFProtect, generate_csrf
from PIL import Image
from werkzeug.security import check_password_hash, generate_password_hash
from werkzeug.utils import secure_filename
load_dotenv()

app = Flask(__name__)
secret_key = os.environ.get("CAMPUSCONNECT_SECRET_KEY")

if not secret_key:
    raise RuntimeError("CAMPUSCONNECT_SECRET_KEY is not set")

app.secret_key = secret_key
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="None",
    SESSION_COOKIE_SECURE=True,
    PERMANENT_SESSION_LIFETIME=1800
)
limiter = Limiter(
    get_remote_address,
    app=app,
    default_limits=[]
)
CORS(
    app,
    origins=[
        "http://localhost:5173",
        "https://campusconnect-parth-demo.netlify.app"
    ],
    supports_credentials=True
)
app.config["WTF_CSRF_SSL_STRICT"] = False

csrf = CSRFProtect(app)


@app.route("/csrf-token", methods=["GET"])
def get_csrf_token():
    return jsonify({
        "csrf_token": generate_csrf()
    })


UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), "uploads")
app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}

def allowed_file(filename):
    if not filename or '.' not in filename:
        return False

    extension = filename.rsplit('.', 1)[1].lower()

    return extension in ALLOWED_EXTENSIONS


def is_valid_image(file):
    try:
        allowed_formats = {
            "JPEG": {"jpg", "jpeg"},
            "PNG": {"png"},
            "GIF": {"gif"}
        }

        extension = file.filename.rsplit(".", 1)[1].lower()

        with Image.open(file) as image:

            if image.width * image.height > 20_000_000:
                return False

            if image.format not in allowed_formats:
                return False

            if extension not in allowed_formats[image.format]:
                return False

            image.verify()

        file.seek(0)
        return True

    except Exception:
        file.seek(0)
        return False


def get_db_connection():
    return psycopg.connect(
        os.getenv("DATABASE_URL"),
        row_factory=dict_row
    )

def login_required(role=None):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            user_id = session.get("user_id")
            session_role = session.get("role")

            # Check whether user is logged in
            if not user_id or not session_role:
                return jsonify({"error": "Please login first"}), 401

            # Check session role
            if role and session_role != role:
                return jsonify({"error": "Access denied"}), 403

            conn = get_db_connection()

            try:
                user = conn.execute(
                    "SELECT id, role FROM users WHERE id = %s",
                    (user_id,)
                ).fetchone()
            finally:
                conn.close()

            # Check whether account still exists
            if user is None:
                session.clear()
                return jsonify({"error": "Please login again"}), 401

            # Verify actual database role
            if user["role"] != session_role:
                session.clear()
                return jsonify({"error": "Access denied"}), 403

            # Verify required role
            if role and user["role"] != role:
                return jsonify({"error": "Access denied"}), 403

            return func(*args, **kwargs)

        return wrapper
    return decorator

@app.route("/")
def home():
    return "Welcome to CampusConnect!"


@app.route("/register", methods=["POST"])
@limiter.limit("5 per minute")
def register():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid request data"}), 400

    full_name = data.get("full_name")
    email = data.get("email")
    password = data.get("password")

    if not full_name or not email or not password:
        return jsonify({"error": "All fields are required"}), 400

    if not all(isinstance(value, str) for value in [full_name, email, password]):
        return jsonify({"error": "Invalid input"}), 400

    full_name = full_name.strip()
    email = email.strip()

    if len(full_name) < 2 or len(full_name) > 100:
        return jsonify({"error": "Name must be between 2 and 100 characters"}), 400

    if len(email) > 254 or "@" not in email:
        return jsonify({"error": "Invalid email format"}), 400

    if len(password) < 8 or len(password) > 128:
        return jsonify({"error": "Password must be between 8 and 128 characters"}), 400

    password_hash = generate_password_hash(password)

    conn = get_db_connection()

    try:
        conn.execute(
            """INSERT INTO users
            (full_name, email, password_hash, role)
            VALUES (%s, %s, %s, %s)""",
            (full_name, email, password_hash, "student")
        )

        conn.commit()

        return jsonify({"message": "Student registered successfully!"}), 201

    except psycopg.errors.UniqueViolation:
        return jsonify({"error": "Email already registered"}), 409

    finally:
        conn.close()


@app.route("/login", methods=["POST"])
@limiter.limit("5 per minute")
def login():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid request data"}), 400

    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    if not isinstance(email, str) or not isinstance(password, str):
        return jsonify({"error": "Invalid input"}), 400

    email = email.strip()

    if len(email) > 254 or "@" not in email:
        return jsonify({"error": "Invalid email format"}), 400

    if len(password) > 128:
        return jsonify({"error": "Password is too long"}), 400

    conn = get_db_connection()

    try:
        user = conn.execute(
            "SELECT * FROM users WHERE email = %s",
            (email,)
        ).fetchone()

    finally:
        conn.close()

    if user is None or not check_password_hash(user["password_hash"], password):
        return jsonify({"error": "Invalid email or password"}), 401

    session.clear()
    session["user_id"] = user["id"]
    session["role"] = user["role"]
    session.permanent = True

    return jsonify({
        "message": "Login successful!",
        "user": {
            "id": user["id"],
            "full_name": user["full_name"],
            "email": user["email"],
            "role": user["role"]
        }
    }), 200

@app.route("/logout", methods=["POST"])
def logout():
    session.clear()

    response = jsonify({
        "message": "Logout successful!"
    })

    response.delete_cookie(
        app.config.get("SESSION_COOKIE_NAME", "session"),
        path="/"
    )

    return response, 200


@app.route("/complaints", methods=["POST"])
@login_required("student")
def submit_complaint():
    data = request.form

    user_id = session["user_id"]
    category = data.get("category")
    description = data.get("description")
    image = request.files.get("image")

    image_path = None
    saved_image_path = None
    conn = None

    # Validate complaint details
    if not isinstance(category, str) or not isinstance(description, str):
        return jsonify({"error": "Invalid complaint details"}), 400

    category = category.strip()
    description = description.strip()

    if not category or not description:
        return jsonify({"error": "Category and description are required"}), 400

    if len(category) > 100 or len(description) > 2000:
        return jsonify({"error": "Complaint details are too long"}), 400

    # Validate uploaded image
    if image and image.filename:
        if not allowed_file(image.filename):
            return jsonify({"error": "Invalid image format"}), 400

        if not is_valid_image(image):
            return jsonify({"error": "Uploaded file is not a valid image"}), 400

    elif image:
        return jsonify({"error": "Invalid filename"}), 400

    try:
        conn = get_db_connection()

        user = conn.execute(
            "SELECT id FROM users WHERE id = %s AND role = 'student'",
            (user_id,)
        ).fetchone()

        if user is None:
            return jsonify({"error": "Student not found"}), 404

        # Save image only after validation
        if image and image.filename:
            filename = secure_filename(image.filename)
            unique_filename = str(uuid.uuid4()) + "_" + filename

            saved_image_path = os.path.join(
                app.config["UPLOAD_FOLDER"],
                unique_filename
            )

            image.save(saved_image_path)
            image_path = unique_filename


        cursor = conn.execute(
            """INSERT INTO complaints
            (user_id, category, description, image_path)
            VALUES (%s, %s, %s, %s)
            RETURNING id""",
            (user_id, category, description, image_path)
        )

        complaint_id = cursor.fetchone()["id"]
        conn.commit()

        return jsonify({
            "message": "Complaint submitted successfully!",
            "complaint_id": complaint_id
        }), 201

    except Exception:
        if conn:
            conn.rollback()

        # Remove uploaded image if database operation fails
        if saved_image_path and os.path.exists(saved_image_path):
            try:
                os.remove(saved_image_path)
            except OSError:
                    app.logger.exception("Uploaded image cleanup failed")

        app.logger.exception("Complaint submission failed")

        return jsonify({
            "error": "Internal server error. Please try again."
        }), 500

    finally:
        if conn:
            conn.close()


@app.route("/uploads/<filename>")
@login_required()
def uploaded_file(filename):
    return send_from_directory(
        app.config["UPLOAD_FOLDER"],
        filename
    )


@app.route("/my-complaints/<int:user_id>", methods=["GET"])
@login_required("student")
def my_complaints(user_id):
    user_id = session["user_id"]
    conn = get_db_connection()

    try:
        complaints = conn.execute(
            """SELECT id, category, description, image_path, status, created_at, updated_at
            FROM complaints
            WHERE user_id = %s
            ORDER BY created_at DESC""",
            (user_id,)
        ).fetchall()

        return jsonify({
            "complaints": [dict(complaint) for complaint in complaints]
        }), 200

    finally:
        conn.close()

@app.route("/admin/complaints/<int:admin_id>", methods=["GET"])
@login_required("admin")
def admin_complaints(admin_id):
    admin_id = session["user_id"]
    conn = get_db_connection()

    try:
        admin = conn.execute(
            "SELECT id FROM users WHERE id = %s AND role = 'admin'",
            (admin_id,)
        ).fetchone()

        if admin is None:
            return jsonify({"error": "Admin not found"}), 403

        complaints = conn.execute(
            """SELECT complaints.id, complaints.user_id, users.full_name,
            complaints.category, complaints.description, complaints.image_path,
            complaints.status, complaints.created_at
            FROM complaints
            JOIN users ON complaints.user_id = users.id
            ORDER BY complaints.created_at DESC"""
        ).fetchall()

        return jsonify({
            "complaints": [dict(complaint) for complaint in complaints]
        }), 200

    finally:
        conn.close()

def create_admin():
    conn = get_db_connection()

    try:
        existing_admin = conn.execute(
            "SELECT id FROM users WHERE role = 'admin'"
        ).fetchone()

        if existing_admin is None:
            admin_password = os.environ.get("CAMPUSCONNECT_ADMIN_PASSWORD")

            if not admin_password:
                raise ValueError("CAMPUSCONNECT_ADMIN_PASSWORD is not set")

            password_hash = generate_password_hash(admin_password)

            conn.execute(
                """INSERT INTO users
                (full_name, email, password_hash, role)
                VALUES (%s, %s, %s, %s)""",
                (
                    "Campus Admin",
                    "admin@campusconnect.com",
                    password_hash,
                    "admin"
                )
            )

            conn.commit()
            print("Admin account created successfully!")

        else:
            print("Admin account already exists!")

    finally:
        conn.close()

@app.route("/admin/update-status/<int:complaint_id>", methods=["PUT"])
@login_required("admin")
def update_complaint_status(complaint_id):
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid request data"}), 400

    new_status = data.get("status")

    if new_status not in ["Pending", "In Progress", "Resolved"]:
        return jsonify({"error": "Invalid status"}), 400

    conn = get_db_connection()

    try:
        complaint = conn.execute(
            "SELECT id FROM complaints WHERE id = %s",
            (complaint_id,)
        ).fetchone()

        if complaint is None:
            return jsonify({"error": "Complaint not found"}), 404


        conn.execute(
            """UPDATE complaints
            SET status = %s, updated_at = CURRENT_TIMESTAMP
            WHERE id = %s""",
            (new_status, complaint_id)
        )

        conn.commit()

        return jsonify({
            "message": "Complaint status updated successfully!",
            "complaint_id": complaint_id,
            "status": new_status
        }), 200

    except Exception:
        conn.rollback()
        app.logger.exception("Complaint status update failed")

        return jsonify({
            "error": "Internal server error. Please try again."
        }), 500

    finally:
        conn.close()

@app.route("/complaints/<int:complaint_id>", methods=["DELETE"])
@login_required("student")
def delete_student_complaint(complaint_id):

    user_id = session["user_id"]

    conn = get_db_connection()

    try:
        complaint = conn.execute(
            """
            DELETE FROM complaints
            WHERE id = %s
            AND user_id = %s
            AND status = 'Pending'
            RETURNING image_path
            """,
            (complaint_id, user_id)
        ).fetchone()

        if complaint is None:
            conn.rollback()
            return jsonify({
                "error": "Pending complaint not found"
            }), 404

        conn.commit()

        image_path = complaint["image_path"]

        if image_path:
            image_file = os.path.join(
                app.config["UPLOAD_FOLDER"],
                image_path
            )

            if os.path.exists(image_file):
                os.remove(image_file)

        return jsonify({
            "message": "Complaint deleted successfully"
        }), 200

    except Exception as e:
        conn.rollback()
        print("Student complaint delete error:", e)
        return jsonify({"error": "Unable to delete complaint"}), 500

    finally:
        conn.close()


@app.route("/admin/complaints/<int:complaint_id>", methods=["DELETE"])
@login_required("admin")
def delete_admin_complaint(complaint_id):

    conn = get_db_connection()

    try:
        complaint = conn.execute(
            """
            DELETE FROM complaints
            WHERE id = %s
            RETURNING image_path
            """,
            (complaint_id,)
        ).fetchone()

        if complaint is None:
            conn.rollback()
            return jsonify({
                "error": "Complaint not found"
            }), 404

        conn.commit()

        image_path = complaint["image_path"]

        if image_path:
            image_file = os.path.join(
                app.config["UPLOAD_FOLDER"],
                image_path
            )

            if os.path.exists(image_file):
                os.remove(image_file)

        return jsonify({
            "message": "Complaint deleted successfully"
        }), 200

    except Exception as e:
        conn.rollback()
        print("Admin complaint delete error:", e)
        return jsonify({"error": "Unable to delete complaint"}), 500

    finally:
        conn.close()

@app.route("/admin/dashboard/<int:admin_id>", methods=["GET"])
@login_required("admin")
def admin_dashboard(admin_id):
    conn = get_db_connection()

    try:
        total = conn.execute(
    "SELECT COUNT(*) AS total FROM complaints"
).fetchone()["total"]

        pending = conn.execute(
    "SELECT COUNT(*) AS pending FROM complaints WHERE status = 'Pending'"
).fetchone()["pending"]

        in_progress = conn.execute(
    "SELECT COUNT(*) AS in_progress FROM complaints WHERE status = 'In Progress'"
).fetchone()["in_progress"]

        resolved = conn.execute(
    "SELECT COUNT(*) AS resolved FROM complaints WHERE status = 'Resolved'"
).fetchone()["resolved"]

        return jsonify({
            "total_complaints": total,
            "pending_complaints": pending,
            "in_progress_complaints": in_progress,
            "resolved_complaints": resolved
        }), 200

    finally:
        conn.close()


@app.route("/categories", methods=["GET"])
def get_categories():
    conn = get_db_connection()

    try:
        categories = conn.execute(
            "SELECT * FROM categories ORDER BY category_name"
        ).fetchall()

        return jsonify({
            "categories": [dict(category) for category in categories]
        }), 200

    finally:
        conn.close()

@app.route("/admin/filter-complaints/<int:admin_id>/<status>", methods=["GET"])
@login_required("admin")
def filter_complaints(admin_id, status):
    admin_id = session["user_id"]

    if status not in ["Pending", "In Progress", "Resolved"]:
        return jsonify({"error": "Invalid status"}), 400

    conn = get_db_connection()

    try:
        admin = conn.execute(
            "SELECT id FROM users WHERE id = %s AND role = 'admin'",
            (admin_id,)
        ).fetchone()

        if admin is None:
            return jsonify({"error": "Admin not found"}), 403

        complaints = conn.execute(
            """SELECT complaints.id, users.full_name,
            complaints.category, complaints.description,
            complaints.status, complaints.created_at
            FROM complaints
            JOIN users ON complaints.user_id = users.id
            WHERE complaints.status = %s
            ORDER BY complaints.created_at DESC""",
            (status,)
        ).fetchall()

        return jsonify({
            "complaints": [dict(complaint) for complaint in complaints]
        }), 200

    finally:
        conn.close()

@app.errorhandler(413)
def file_too_large(error):
    return jsonify({
        "error": "File too large. Maximum upload size is 5 MB."
    }), 413

@app.errorhandler(500)
def internal_server_error(error):
    app.logger.error("Internal server error: %s", error)

    return jsonify({
        "error": "Internal server error. Please try again."
    }), 500

if __name__ == "__main__":
    create_admin()
    app.run(debug=False)