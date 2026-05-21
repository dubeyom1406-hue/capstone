from flask import Blueprint, request, jsonify, session, redirect, url_for, render_template
from .models import MOCK_STUDENTS, MOCK_TEACHERS, AVAILABLE_SUBJECTS

auth = Blueprint('auth', __name__)

def is_admin_logged_in():
    return session.get('admin_logged_in', False)

def get_logged_in_student():
    return session.get('student_roll', None)

@auth.route('/student/auth')
def student_auth_view():
    logged_in_roll = get_logged_in_student()
    if logged_in_roll and logged_in_roll in MOCK_STUDENTS:
        return redirect(url_for('views.student_dashboard', roll_number=logged_in_roll))
    return render_template('student_auth.html')

@auth.route('/teacher/auth')
def teacher_auth_view():
    if is_admin_logged_in():
        return redirect(url_for('views.admin_dashboard_view'))
    return render_template('teacher_auth.html')

# API Endpoints
@auth.route('/api/student/register', methods=['POST'])
def student_register():
    data = request.json or {}
    roll_number = data.get('roll_number', '').strip().upper()
    name = data.get('name', '').strip()
    email = data.get('email', '').strip()
    class_name = data.get('class_name', 'Class 10-A')
    password = data.get('password', '').strip()

    if not roll_number or not name or not password:
        return jsonify({"success": False, "message": "Roll number, Name, and Password are required."}), 400

    if roll_number in MOCK_STUDENTS:
        return jsonify({"success": False, "message": "Student with this Roll Number is already registered."}), 400

    subjects = AVAILABLE_SUBJECTS.get(class_name, ["Mathematics", "Science", "English"])
    default_marks = {sub: 0 for sub in subjects}

    MOCK_STUDENTS[roll_number] = {
        "roll_number": roll_number,
        "name": name,
        "email": email,
        "class_name": class_name,
        "password": password,
        "marks": default_marks,
        "submitted_quizzes": {},
        "submitted_assignments": {}
    }

    session['student_roll'] = roll_number
    return jsonify({"success": True, "message": "Student account registered successfully.", "roll_number": roll_number})

@auth.route('/api/student/login', methods=['POST'])
def student_login():
    data = request.json or {}
    roll_number = data.get('roll_number', '').strip().upper()
    password = data.get('password', '').strip()

    if not roll_number or not password:
        return jsonify({"success": False, "message": "Roll number and Password are required."}), 400

    if roll_number in MOCK_STUDENTS and MOCK_STUDENTS[roll_number]['password'] == password:
        session['student_roll'] = roll_number
        return jsonify({"success": True, "message": "Logged in successfully.", "roll_number": roll_number})

    return jsonify({"success": False, "message": "Invalid Roll Number or Password."}), 401

@auth.route('/api/student/logout', methods=['POST'])
def student_logout():
    session.pop('student_roll', None)
    return jsonify({"success": True, "message": "Logged out successfully."})

@auth.route('/api/teacher/register', methods=['POST'])
def teacher_register():
    data = request.json or {}
    name = data.get('name', '').strip()
    username = data.get('username', '').strip().lower()
    email = data.get('email', '').strip()
    password = data.get('password', '').strip()

    if not username or not name or not password:
        return jsonify({"success": False, "message": "Full Name, Username, and Password are required."}), 400

    if username in MOCK_TEACHERS:
        return jsonify({"success": False, "message": "Teacher with this username already exists."}), 400

    MOCK_TEACHERS[username] = {
        "username": username,
        "name": name,
        "email": email,
        "password": password
    }

    session['admin_logged_in'] = True
    session['teacher_username'] = username
    return jsonify({"success": True, "message": "Teacher account created successfully."})

@auth.route('/api/admin/login', methods=['POST'])
def admin_login():
    data = request.json or {}
    username = data.get('username', '').strip().lower()
    password = data.get('password', '').strip()
    
    if username in MOCK_TEACHERS and MOCK_TEACHERS[username]['password'] == password:
        session['admin_logged_in'] = True
        session['teacher_username'] = username
        return jsonify({"success": True, "message": "Logged in successfully."})
        
    return jsonify({"success": False, "message": "Invalid username or password."}), 401

@auth.route('/api/admin/logout', methods=['POST'])
def admin_logout():
    session.pop('admin_logged_in', None)
    session.pop('teacher_username', None)
    return jsonify({"success": True, "message": "Logged out successfully."})
