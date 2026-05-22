import time
from flask import Blueprint, render_template, request, jsonify, redirect, url_for
from .models import MOCK_STUDENTS, MOCK_ANNOUNCEMENTS, MOCK_QUIZZES, MOCK_ASSIGNMENTS, MOCK_EXAMS, AVAILABLE_SUBJECTS
from .auth import is_admin_logged_in, get_logged_in_student

views = Blueprint('views', __name__)

@views.route('/')
def index():
    return render_template('index.html')

# Dashboards
@views.route('/student/dashboard')
def student_dashboard():
    roll_number = request.args.get('roll_number', '').strip().upper()
    logged_in_roll = get_logged_in_student()
    
    if not logged_in_roll or logged_in_roll != roll_number:
        return redirect(url_for('auth.student_auth_view', error="unauthorized"))
        
    if roll_number not in MOCK_STUDENTS:
        return redirect(url_for('auth.student_auth_view', error="invalid_roll"))
        
    student = MOCK_STUDENTS[roll_number]
    return render_template('student_dashboard.html', student=student)

@views.route('/student/quiz/<quiz_id>')
def student_quiz_view(quiz_id):
    logged_in_roll = get_logged_in_student()
    if not logged_in_roll or logged_in_roll not in MOCK_STUDENTS:
        return redirect(url_for('auth.student_auth_view', error="unauthorized"))
    
    quiz = next((q for q in MOCK_QUIZZES if q['id'] == quiz_id), None)
    if not quiz:
        return "Quiz not found", 404
        
    student = MOCK_STUDENTS[logged_in_roll]
    
    if quiz_id in student.get('submitted_quizzes', {}):
        return "You have already completed this quiz.", 403
        
    return render_template('student_quiz.html', student=student, quiz=quiz)

@views.route('/student/assignment/<asg_id>')
def student_assignment_view(asg_id):
    logged_in_roll = get_logged_in_student()
    if not logged_in_roll or logged_in_roll not in MOCK_STUDENTS:
        return redirect(url_for('auth.student_auth_view', error="unauthorized"))
        
    asg = next((a for a in MOCK_ASSIGNMENTS if a['id'] == asg_id), None)
    if not asg:
        return "Assignment not found", 404
        
    student = MOCK_STUDENTS[logged_in_roll]
    
    if asg_id in student.get('submitted_assignments', {}):
        return "You have already submitted this assignment.", 403
        
    return render_template('student_assignment.html', student=student, assignment=asg)

@views.route('/admin/dashboard')
def admin_dashboard_view():
    if not is_admin_logged_in():
        return redirect(url_for('auth.teacher_auth_view', error="unauthorized"))
    return render_template('admin_dashboard.html')

# API Endpoints
@views.route('/api/student/data', methods=['GET'])
def get_student_data():
    logged_in_roll = get_logged_in_student()
    if not logged_in_roll or logged_in_roll not in MOCK_STUDENTS:
        return jsonify({"success": False, "message": "Unauthorized or session expired."}), 401
    
    student = MOCK_STUDENTS[logged_in_roll]
    student_class = student.get('class_name', '')
    student_subjects = list(student.get('marks', {}).keys())

    relevant_announcements = [
        ann for ann in MOCK_ANNOUNCEMENTS
        if ann['target'] == 'All Sections'
        or ann['target'] == student_class
        or any(sub in student_subjects for sub in ann.get('target_subjects', []))
    ]

    relevant_quizzes = [
        q for q in MOCK_QUIZZES
        if q['target_class'] == student_class
        or q['target_subject'] in student_subjects
    ]

    relevant_assignments = [
        a for a in MOCK_ASSIGNMENTS
        if a['target_class'] == student_class
        or a['target_subject'] in student_subjects
    ]

    relevant_exams = [
        e for e in MOCK_EXAMS
        if e['target_class'] == student_class
        or e['target_subject'] in student_subjects
    ]

    return jsonify({
        "success": True,
        "student": student,
        "announcements": relevant_announcements,
        "quizzes": relevant_quizzes,
        "assignments": relevant_assignments,
        "exams": relevant_exams
    })

@views.route('/student/exam/<exam_id>')
def student_exam_view(exam_id):
    logged_in_roll = get_logged_in_student()
    if not logged_in_roll or logged_in_roll not in MOCK_STUDENTS:
        return redirect(url_for('auth.student_auth_view', error="unauthorized"))
    
    exam = next((e for e in MOCK_EXAMS if e['id'] == exam_id), None)
    if not exam:
        return "Exam not found", 404
        
    student = MOCK_STUDENTS[logged_in_roll]
    
    if exam_id in student.get('submitted_exams', {}):
        return "You have already completed this exam.", 403
        
    if not exam.get('is_live', False):
        return "This exam is currently locked and not live.", 403
        
    return render_template('student_exam.html', student=student, exam=exam)

@views.route('/api/student/submit_exam', methods=['POST'])
def submit_exam_api():
    logged_in_roll = get_logged_in_student()
    if not logged_in_roll or logged_in_roll not in MOCK_STUDENTS:
        return jsonify({"success": False, "message": "Unauthorized."}), 401
        
    data = request.json or {}
    exam_id = data.get('exam_id')
    score_pct = data.get('score_pct', 0)
    violations = data.get('violations', 0)
    
    if not exam_id:
        return jsonify({"success": False, "message": "Exam ID is required."}), 400
        
    student = MOCK_STUDENTS[logged_in_roll]
    if 'submitted_exams' not in student:
        student['submitted_exams'] = {}
        
    student['submitted_exams'][exam_id] = {
        "score_pct": score_pct,
        "violations": violations,
        "submitted_at": time.time()
    }
    
    exam = next((e for e in MOCK_EXAMS if e['id'] == exam_id), None)
    if exam and score_pct >= 40:
        sub = exam['target_subject']
        if sub in student['marks']:
            # For exams, let's bump the marks by 5 points if they pass.
            student['marks'][sub] = min(100, student['marks'][sub] + 5)
            
    return jsonify({"success": True, "message": "Exam submitted successfully."})

@views.route('/api/student/submit_quiz', methods=['POST'])
def submit_quiz_api():
    logged_in_roll = get_logged_in_student()
    if not logged_in_roll or logged_in_roll not in MOCK_STUDENTS:
        return jsonify({"success": False, "message": "Unauthorized."}), 401
        
    data = request.json or {}
    quiz_id = data.get('quiz_id')
    score_pct = data.get('score_pct', 0)
    
    if not quiz_id:
        return jsonify({"success": False, "message": "Quiz ID is required."}), 400
        
    student = MOCK_STUDENTS[logged_in_roll]
    student['submitted_quizzes'][quiz_id] = {
        "score_pct": score_pct,
        "submitted_at": time.time()
    }
    
    quiz = next((q for q in MOCK_QUIZZES if q['id'] == quiz_id), None)
    if quiz and score_pct >= 60:
        sub = quiz['target_subject']
        if sub in student['marks']:
            student['marks'][sub] = min(100, student['marks'][sub] + 2)
            
    return jsonify({"success": True, "message": "Quiz submitted successfully."})

@views.route('/api/student/submit_assignment', methods=['POST'])
def submit_assignment_api():
    logged_in_roll = get_logged_in_student()
    if not logged_in_roll or logged_in_roll not in MOCK_STUDENTS:
        return jsonify({"success": False, "message": "Unauthorized."}), 401
        
    data = request.json or {}
    asg_id = data.get('asg_id')
    answer_text = data.get('answer_text', '').strip()
    auto_submitted = data.get('auto_submitted', False)
    
    if not asg_id:
        return jsonify({"success": False, "message": "Assignment ID is required."}), 400
        
    student = MOCK_STUDENTS[logged_in_roll]
    student['submitted_assignments'][asg_id] = {
        "answer_text": answer_text,
        "auto_submitted": auto_submitted,
        "submitted_at": time.time()
    }
    
    return jsonify({"success": True, "message": "Assignment submitted successfully."})

@views.route('/api/admin/students', methods=['GET', 'POST'])
def handle_students():
    if not is_admin_logged_in():
        return jsonify({"success": False, "message": "Unauthorized access."}), 403

    if request.method == 'GET':
        return jsonify({"success": True, "students": list(MOCK_STUDENTS.values())})
    
    elif request.method == 'POST':
        data = request.json or {}
        roll_number = data.get('roll_number', '').strip().upper()
        name = data.get('name', '').strip()
        email = data.get('email', '').strip()
        class_name = data.get('class_name', 'Class 10-A')
        password = data.get('password', 'student123')
        
        if not roll_number or not name:
            return jsonify({"success": False, "message": "Roll number and Name are required."}), 400
            
        if roll_number in MOCK_STUDENTS:
            return jsonify({"success": False, "message": "Student with this Roll Number already exists."}), 400
            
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
            "submitted_assignments": {},
            "submitted_exams": {}
        }
        
        return jsonify({"success": True, "message": "Student added successfully.", "student": MOCK_STUDENTS[roll_number]})

@views.route('/api/admin/students/<roll_number>', methods=['DELETE', 'PUT'])
def handle_single_student(roll_number):
    if not is_admin_logged_in():
        return jsonify({"success": False, "message": "Unauthorized access."}), 403
        
    roll_number = roll_number.strip().upper()
    if roll_number not in MOCK_STUDENTS:
        return jsonify({"success": False, "message": "Student not found."}), 404
        
    if request.method == 'DELETE':
        del MOCK_STUDENTS[roll_number]
        return jsonify({"success": True, "message": f"Student {roll_number} deleted successfully."})
        
    elif request.method == 'PUT':
        data = request.json or {}
        MOCK_STUDENTS[roll_number]['name'] = data.get('name', MOCK_STUDENTS[roll_number]['name']).strip()
        MOCK_STUDENTS[roll_number]['email'] = data.get('email', MOCK_STUDENTS[roll_number]['email']).strip()
        return jsonify({"success": True, "message": "Student updated successfully.", "student": MOCK_STUDENTS[roll_number]})

@views.route('/api/admin/marks', methods=['POST'])
def update_student_marks():
    if not is_admin_logged_in():
        return jsonify({"success": False, "message": "Unauthorized access."}), 403
        
    data = request.json or {}
    roll_number = data.get('roll_number', '').strip().upper()
    marks = data.get('marks', {})
    
    if roll_number not in MOCK_STUDENTS:
        return jsonify({"success": False, "message": "Student not found."}), 404
        
    for subject, score in marks.items():
        try:
            score_int = int(score)
            if 0 <= score_int <= 100:
                MOCK_STUDENTS[roll_number]['marks'][subject] = score_int
        except ValueError:
            pass
            
    return jsonify({"success": True, "message": "Marks updated successfully.", "student": MOCK_STUDENTS[roll_number]})

@views.route('/api/announcements', methods=['GET'])
def get_announcements():
    return jsonify({"success": True, "announcements": MOCK_ANNOUNCEMENTS})

@views.route('/api/admin/announcements', methods=['POST'])
def create_announcement():
    if not is_admin_logged_in():
        return jsonify({"success": False, "message": "Unauthorized access."}), 403
    data = request.json or {}
    title = data.get('title', '').strip()
    desc = data.get('desc', '').strip()
    target = data.get('target', 'All Sections')
    target_subjects = data.get('target_subjects', [])
    if not title or not desc:
        return jsonify({"success": False, "message": "Title and description are required."}), 400
    new_ann = {
        "id": "ann_" + str(int(time.time() * 1000)),
        "title": title,
        "desc": desc,
        "target": target,
        "target_subjects": target_subjects,
        "time": "Just now",
        "ts": time.time()
    }
    MOCK_ANNOUNCEMENTS.insert(0, new_ann)
    return jsonify({"success": True, "announcement": new_ann})

@views.route('/api/quizzes', methods=['GET'])
def get_quizzes():
    return jsonify({"success": True, "quizzes": MOCK_QUIZZES})

@views.route('/api/admin/quizzes', methods=['POST'])
def create_quiz():
    if not is_admin_logged_in():
        return jsonify({"success": False, "message": "Unauthorized access."}), 403
    data = request.json or {}
    title = data.get('title', '').strip()
    questions = int(data.get('questions', 0))
    time_limit = int(data.get('timeLimit', 15))
    course_id = data.get('course_id', '')
    course_code = data.get('course_code', '')
    target_subject = data.get('target_subject', '')
    target_class = data.get('target_class', 'All')
    if not title or questions == 0:
        return jsonify({"success": False, "message": "Title and questions are required."}), 400
    new_quiz = {
        "id": "q_" + str(int(time.time() * 1000)),
        "course_id": course_id,
        "course_code": course_code,
        "title": title,
        "questions": questions,
        "timeLimit": time_limit,
        "target_subject": target_subject,
        "target_class": target_class,
        "ts": time.time()
    }
    MOCK_QUIZZES.insert(0, new_quiz)
    return jsonify({"success": True, "quiz": new_quiz})

@views.route('/api/assignments', methods=['GET'])
def get_assignments():
    return jsonify({"success": True, "assignments": MOCK_ASSIGNMENTS})

@views.route('/api/admin/assignments', methods=['POST'])
def create_assignment():
    if not is_admin_logged_in():
        return jsonify({"success": False, "message": "Unauthorized access."}), 403
    data = request.json or {}
    title = data.get('title', '').strip()
    deadline = data.get('deadline', '')
    total_marks = int(data.get('totalMarks', 100))
    course_id = data.get('course_id', '')
    course_code = data.get('course_code', '')
    target_subject = data.get('target_subject', '')
    target_class = data.get('target_class', 'All')
    if not title:
        return jsonify({"success": False, "message": "Title is required."}), 400
    new_asg = {
        "id": "a_" + str(int(time.time() * 1000)),
        "course_id": course_id,
        "course_code": course_code,
        "title": title,
        "description": data.get('description', '').strip(),
        "deadline": deadline,
        "totalMarks": total_marks,
        "target_subject": target_subject,
        "target_class": target_class,
        "ts": time.time()
    }
    MOCK_ASSIGNMENTS.insert(0, new_asg)
    return jsonify({"success": True, "assignment": new_asg})

@views.route('/api/admin/exams', methods=['GET'])
def get_admin_exams():
    if not is_admin_logged_in():
        return jsonify({"success": False, "message": "Unauthorized access."}), 403
    return jsonify({"success": True, "exams": MOCK_EXAMS})

@views.route('/api/admin/exams/toggle_live', methods=['POST'])
def toggle_exam_live():
    if not is_admin_logged_in():
        return jsonify({"success": False, "message": "Unauthorized access."}), 403
    data = request.json or {}
    exam_id = data.get('exam_id')
    is_live = data.get('is_live', False)
    
    exam = next((e for e in MOCK_EXAMS if e['id'] == exam_id), None)
    if not exam:
        return jsonify({"success": False, "message": "Exam not found."}), 404
        
    exam['is_live'] = is_live
    return jsonify({"success": True, "exam": exam})

@views.route('/api/admin/exams', methods=['POST'])
def create_exam():
    if not is_admin_logged_in():
        return jsonify({"success": False, "message": "Unauthorized access."}), 403
    data = request.json or {}
    title = data.get('title', '').strip()
    target_class = data.get('target_class', 'All')
    target_subject = data.get('target_subject', '')
    duration_minutes = int(data.get('duration_minutes', 60))
    is_live = data.get('is_live', False)
    total_marks = int(data.get('total_marks', 0))
    questions = data.get('questions', [])
    
    if not title:
        return jsonify({"success": False, "message": "Title is required."}), 400
    
    if not questions or len(questions) == 0:
        return jsonify({"success": False, "message": "At least one question is required."}), 400
        
    new_exam = {
        "id": "e_" + str(int(time.time() * 1000)),
        "title": title,
        "target_class": target_class,
        "target_subject": target_subject,
        "duration_minutes": duration_minutes,
        "is_live": is_live,
        "total_marks": total_marks,
        "questions": questions,
        "ts": time.time()
    }
    MOCK_EXAMS.insert(0, new_exam)
    return jsonify({"success": True, "exam": new_exam})

@views.route('/api/admin/analytics', methods=['GET'])
def get_admin_analytics():
    if not is_admin_logged_in():
        return jsonify({"success": False, "message": "Unauthorized access."}), 403
        
    total_students = len(MOCK_STUDENTS)
    
    pass_count = 0
    fail_count = 0
    total_score_sum = 0
    total_subjects_count = 0
    
    for r, stud in MOCK_STUDENTS.items():
        marks_values = list(stud['marks'].values())
        if not marks_values:
            continue
        avg_score = sum(marks_values) / len(marks_values)
        total_score_sum += sum(marks_values)
        total_subjects_count += len(marks_values)
        
        is_pass = avg_score >= 40 and all(score >= 33 for score in marks_values)
        if is_pass:
            pass_count += 1
        else:
            fail_count += 1
            
    overall_pass_rate = (pass_count / total_students * 100) if total_students > 0 else 0
    overall_avg = (total_score_sum / total_subjects_count) if total_subjects_count > 0 else 0
    
    return jsonify({
        "success": True,
        "total_students": total_students,
        "pass_rate": round(overall_pass_rate, 1),
        "average_score": round(overall_avg, 1),
        "pass_count": pass_count,
        "fail_count": fail_count
    })
