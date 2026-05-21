import time

MOCK_STUDENTS = {
    "STU101": {
        "roll_number": "STU101",
        "name": "Jane Doe",
        "email": "jane@example.com",
        "class_name": "Class 10-A",
        "password": "password123",
        "marks": {
            "Mathematics": 85,
            "Science": 78,
            "English": 90,
            "Social Science": 82,
            "Hindi": 88
        },
        "submitted_quizzes": {},
        "submitted_assignments": {},
        "submitted_exams": {}
    }
}

MOCK_TEACHERS = {
    "admin": {
        "username": "admin",
        "name": "Super Administrator",
        "email": "admin@school.edu",
        "password": "admin"
    }
}

AVAILABLE_SUBJECTS = {
    "Class 10-A": ["Mathematics", "Science", "English", "Social Science", "Hindi"],
    "Class 12-B": ["Physics", "Chemistry", "Mathematics", "English", "Computer Science"]
}

MOCK_ANNOUNCEMENTS = []

MOCK_QUIZZES = [
    {
        "id": "quiz_1",
        "title": "Algebra Basics",
        "target_class": "Class 10-A",
        "target_subject": "Mathematics",
        "questions": 10,
        "timeLimit": 15,
        "description": "Linear equations, quadratic formulas & basics",
        "course_code": "MATH-101",
        "ts": time.time()
    },
    {
        "id": "quiz_2",
        "title": "Newton's Laws MCQ",
        "target_class": "Class 10-A",
        "target_subject": "Science",
        "questions": 8,
        "timeLimit": 12,
        "description": "Force, motion and Newton's three laws",
        "course_code": "SCI-102",
        "ts": time.time()
    },
    {
        "id": "quiz_3",
        "title": "English Grammar Test",
        "target_class": "Class 10-A",
        "target_subject": "English",
        "questions": 10,
        "timeLimit": 10,
        "description": "Tenses, articles and sentence correction",
        "course_code": "ENG-103",
        "ts": time.time()
    }
]

MOCK_ASSIGNMENTS = [
    {
        "id": "asg_1",
        "title": "Newton's Laws Essay",
        "target_class": "Class 10-A",
        "target_subject": "Science",
        "due_date": "2026-06-01",
        "deadline": "2026-06-01",
        "totalMarks": 50,
        "description": "Write a 500 word essay on Newton's three laws of motion",
        "course_code": "SCI-102",
        "ts": time.time()
    },
    {
        "id": "asg_2",
        "title": "Trigonometry Worksheet",
        "target_class": "Class 10-A",
        "target_subject": "Mathematics",
        "due_date": "2026-06-05",
        "deadline": "2026-06-05",
        "totalMarks": 40,
        "description": "Solve all problems from Chapter 8 exercise",
        "course_code": "MATH-101",
        "ts": time.time()
    },
    {
        "id": "asg_3",
        "title": "Book Review - To Kill a Mockingbird",
        "target_class": "Class 10-A",
        "target_subject": "English",
        "due_date": "2026-06-10",
        "deadline": "2026-06-10",
        "totalMarks": 30,
        "description": "Write a critical review of Chapters 1-10",
        "course_code": "ENG-103",
        "ts": time.time()
    }
]


MOCK_EXAMS = [
    {
        "id": "exam_1",
        "title": "Mid-Term Mathematics",
        "target_class": "Class 10-A",
        "target_subject": "Mathematics",
        "duration_minutes": 60,
        "is_live": True,
        "ts": time.time()
    },
    {
        "id": "exam_2",
        "title": "Physics Final",
        "target_class": "Class 12-B",
        "target_subject": "Physics",
        "duration_minutes": 120,
        "is_live": False,
        "ts": time.time()
    }
]
