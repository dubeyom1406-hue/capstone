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
    "Class 12-B": ["Science", "Social Science", "Mathematics", "English"]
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
        "total_marks": 40,
        "questions": [
            {
                "prompt": "What is the value of x in 2x + 6 = 18?",
                "options": ["4", "6", "8", "12"],
                "correct": 1
            },
            {
                "prompt": "The sum of angles in a triangle is:",
                "options": ["90°", "180°", "270°", "360°"],
                "correct": 1
            },
            {
                "prompt": "Which of these is an irrational number?",
                "options": ["3/4", "√2", "0.5", "7"],
                "correct": 1
            },
            {
                "prompt": "What is the derivative of x²?",
                "options": ["x", "2x", "x²", "2"],
                "correct": 1
            }
        ],
        "ts": time.time()
    },
    {
        "id": "exam_2",
        "title": "Science Final",
        "target_class": "Class 12-B",
        "target_subject": "Science",
        "duration_minutes": 120,
        "is_live": False,
        "total_marks": 60,
        "questions": [
            {
                "prompt": "Newton's first law is also known as:",
                "options": ["Law of Acceleration", "Law of Inertia", "Law of Reaction", "Law of Gravity"],
                "correct": 1
            },
            {
                "prompt": "The SI unit of force is:",
                "options": ["Joule", "Newton", "Pascal", "Watt"],
                "correct": 1
            },
            {
                "prompt": "Speed of light in vacuum is approximately:",
                "options": ["3 × 10⁶ m/s", "3 × 10⁸ m/s", "3 × 10¹⁰ m/s", "3 × 10⁴ m/s"],
                "correct": 1
            }
        ],
        "ts": time.time()
    }
]
