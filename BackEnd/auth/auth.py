from flask import Blueprint, make_response, jsonify, request
import datetime
import re
import jwt
import bcrypt
import globals
from decorators import jwt_required

users = globals.db.users
blacklist = globals.db.blacklist

auth_bp = Blueprint("auth_bp", __name__)


# login with Basic Auth, returns a token
@auth_bp.route("/api/v1.0/login", methods=["GET"])
def login():
    auth = request.authorization
    if not auth or not auth.username or not auth.password:
        return make_response(jsonify({"message": "Username and password required"}), 401,
                             {'WWW-Authenticate': 'Basic realm="Login required"'})

    user = users.find_one({"username": auth.username})

    # same message for both so it doesn't give away which one was wrong
    if user is None or not bcrypt.checkpw(auth.password.encode("utf-8"), user["password"].encode("utf-8")):
        return make_response(jsonify({"message": "Wrong username or password"}), 401)

    # role, email and doctor_id are used by the routes
    token = jwt.encode({
        "user": user["username"],
        "role": user["role"],
        "email": user["email"],
        "doctor_id": user.get("doctor_id"),
        "exp": datetime.datetime.now(datetime.UTC) + datetime.timedelta(minutes=30)
    }, globals.secret_key, algorithm="HS256")

    return make_response(jsonify({"token": token}), 200)


# logout - adds the token to the blacklist
@auth_bp.route("/api/v1.0/logout", methods=["GET"])
@jwt_required
def logout():
    token = request.headers.get('x-access-token')
    blacklist.insert_one({"token": token})
    return make_response(jsonify({"message": "Logged out"}), 200)

# sign up - anyone can create a PATIENT account (doctors and admins are never created here)
# form fields: name, username, email, password
@auth_bp.route("/api/v1.0/register", methods=["POST"])
def register():
    for field in ("name", "username", "email", "password"):
        if not request.form.get(field, "").strip():
            return make_response(jsonify({"error": "Missing field: " + field}), 400)

    name = request.form["name"].strip()
    username = request.form["username"].strip().lower()
    email = request.form["email"].strip().lower()
    password = request.form["password"]

    if len(name) > 80:
        return make_response(jsonify({"error": "name must be 80 characters or less"}), 400)
    # 3-20 letters, numbers or _
    if not re.fullmatch(r"[a-z0-9_]{3,20}", username):
        return make_response(jsonify({"error": "username must be 3-20 letters, numbers or _"}), 400)
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        return make_response(jsonify({"error": "email is not valid"}), 400)
    if len(password) < 8:
        return make_response(jsonify({"error": "password must be at least 8 characters"}), 400)

    # 409 Conflict = it already exists
    if users.find_one({"username": username}) is not None:
        return make_response(jsonify({"error": "That username is already taken"}), 409)
    if users.find_one({"email": email}) is not None:
        return make_response(jsonify({"error": "An account with that email already exists"}), 409)

    hashed = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt())
    users.insert_one({
        "username": username,
        "name": name,
        "email": email,
        "password": hashed.decode("utf-8"),
        "role": "patient"        # always patient - never taken from the form
    })

    return make_response(jsonify({"message": "Account created", "username": username}), 201)