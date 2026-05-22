/* 
================================================================
   ACADEMIX - ADMINISTRATOR DASHBOARD SCRIPT
   Interactive dashboard, dynamic Grade chart, and Student CRUD
================================================================ 
*/

let cachedStudents = [];
let activeClassFilter = 'all';

// Global calendar & directory states
window.activeScheduleView = 'week';
window.currentCalendarMonth = new Date().getMonth();
window.currentCalendarYear = new Date().getFullYear();
window.selectedCalendarDate = new Date();
window.activeStudentDirectoryView = 'grid';

document.addEventListener('DOMContentLoaded', () => {
    // Initial data fetch
    fetchStudents();
    fetchExams();

    // Sidebar Interactive Collapsible Logic
    const sidebar = document.querySelector('.sidebar');
    const toggleBtn = document.querySelector('.sidebar-toggle');
    
    if (sidebar) {
        // Toggle on click of toggleBtn
        if (toggleBtn) {
            toggleBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                sidebar.classList.toggle('collapsed');
            });
        }
        
        // Mouse enter: expand
        sidebar.addEventListener('mouseenter', () => {
            sidebar.classList.remove('collapsed');
        });
        
        // Mouse leave: collapse
        sidebar.addEventListener('mouseleave', () => {
            sidebar.classList.add('collapsed');
        });
    }

    // Initialize assignment upload listeners
    setupAssignmentFileListeners();

    // Detect and set current day of the week for interactive planner
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const currentDayName = days[new Date().getDay()];
    window.selectedScheduleDay = currentDayName === "Sunday" ? "Monday" : currentDayName;
});

// Switch between Sidebar Tabs
function switchTab(tab) {
    const tabs = ['overview', 'courses', 'schedule', 'students', 'exams', 'messages', 'settings'];
    
    // Deactivate all sidebar items and panels
    tabs.forEach(t => {
        const tabEl = document.getElementById(`tab-${t}`);
        const panelEl = document.getElementById(`panel-${t}`);
        if (tabEl) tabEl.classList.remove('active');
        if (panelEl) panelEl.classList.remove('active');
    });
    
    // Activate clicked tab
    const targetTab = document.getElementById(`tab-${tab}`);
    const targetPanel = document.getElementById(`panel-${tab}`);
    if (targetTab) targetTab.classList.add('active');
    if (targetPanel) targetPanel.classList.add('active');
    
    // Set header text
    const welcomeTitle = document.getElementById('welcome-text');
    if (welcomeTitle) {
        welcomeTitle.textContent = tab.charAt(0).toUpperCase() + tab.slice(1);
    }

    // Toggle visibility of dashboard class selector dropdown
    const selector = document.getElementById('dashboard-class-selector');
    if (selector) {
        selector.style.display = tab === 'overview' ? 'block' : 'none';
    }

    if (tab === 'overview') {
        updateDashboardData(); // Refresh analytics dynamically
    } else if (tab === 'students') {
        fetchStudents(); // Refresh student records
    } else if (tab === 'exams') {
        fetchExams();
    } else if (tab === 'courses') {
        closeCourseWorkspace(); // Reset view to grid first
        renderCoursesGrid(); // Render courses grid
    } else if (tab === 'schedule') {
        if (window.activeScheduleView === 'month') {
            renderMonthlyCalendar();
            const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
            const weekdayName = days[window.selectedCalendarDate.getDay()];
            renderScheduleGrid(weekdayName);
        } else {
            renderWeeklyStrip();
            renderScheduleGrid(window.selectedScheduleDay);
        }
    } else if (tab === 'messages') {
        renderMessagesWorkspace();
    }
}

// Handle class selector dropdown changes
function changeDashboardClass(classVal) {
    activeClassFilter = classVal;
    updateDashboardData();
}

// Recalculate and update the entire Teacher dashboard dynamically
function updateDashboardData() {
    if (cachedStudents.length === 0) return;

    // Filter students list based on selector dropdown
    const studentsToAnalyze = activeClassFilter === 'all'
        ? cachedStudents
        : cachedStudents.filter(s => s.class_name === activeClassFilter);

    const totalStudents = studentsToAnalyze.length;
    
    let passCount = 0;
    let totalScoreSum = 0;
    let totalSubjectsCount = 0;
    let counts = { A: 0, B: 0, C: 0, D: 0, F: 0 };
    
    studentsToAnalyze.forEach(student => {
        const scores = Object.values(student.marks);
        if (scores.length === 0) return;
        
        const avg = scores.reduce((sum, s) => sum + s, 0) / scores.length;
        totalScoreSum += scores.reduce((sum, s) => sum + s, 0);
        totalSubjectsCount += scores.length;
        
        // Passing metrics
        const isPass = avg >= 40 && scores.every(score => score >= 33);
        if (isPass) passCount++;
        
        // Grade categorizations
        if (avg >= 90) counts.A++;
        else if (avg >= 75) counts.B++;
        else if (avg >= 60) counts.C++;
        else if (avg >= 33) counts.D++;
        else counts.F++;
    });
    
    // Calculate passing and average percentage rate
    const passRateVal = totalStudents > 0 ? (passCount / totalStudents * 100) : 0;
    const passRateText = `${passRateVal.toFixed(1)}%`;
    const overallAvg = totalSubjectsCount > 0 ? (totalScoreSum / totalSubjectsCount) : 0;
    const gpaText = (overallAvg / 10).toFixed(1);
    
    // 1. Update dynamic metrics cards
    const statTotal = document.querySelector('.stats-row .stat-card:nth-child(1) .stat-value');
    if (statTotal) statTotal.textContent = totalStudents;
    
    const statPass = document.querySelector('.stats-row .stat-card:nth-child(2) .stat-value');
    if (statPass) statPass.textContent = passRateText;
    
    const statProgress = document.querySelector('.stats-row .stat-card:nth-child(3) .stat-value');
    if (statProgress) statProgress.textContent = `${passCount}/${totalStudents}`;
    
    const statGpa = document.getElementById('stat-avg-grade');
    if (statGpa) statGpa.textContent = gpaText;
    
    // 2. Update Grade Distribution chart columns
    const maxCount = Math.max(...Object.values(counts), 1);
    const barA = document.getElementById('bar-grade-a');
    const barB = document.getElementById('bar-grade-b');
    const barC = document.getElementById('bar-grade-c');
    const barD = document.getElementById('bar-grade-d');
    const barF = document.getElementById('bar-grade-f');
    
    if (barA) barA.style.height = `${(counts.A / maxCount) * 80 + 10}%`;
    if (barB) barB.style.height = `${(counts.B / maxCount) * 80 + 10}%`;
    if (barC) barC.style.height = `${(counts.C / maxCount) * 80 + 10}%`;
    if (barD) barD.style.height = `${(counts.D / maxCount) * 80 + 10}%`;
    if (barF) barF.style.height = `${(counts.F / maxCount) * 80 + 10}%`;

    // 3. Update Attendance ring and list of absentees based on selection
    const attendanceText = document.querySelector('.attendance-ring-text');
    const attendanceCircle = document.querySelector('.attendance-ring-svg circle:nth-child(2)');
    const absenteeListContainer = document.getElementById('absentees-dynamic-list');

    let attendancePercent = 85;
    let absenteesHTML = '';

    if (activeClassFilter === 'all') {
        attendancePercent = 85;
        absenteesHTML = `
            <div style="font-size: 13px; font-weight: 600; color: #475569; display: flex; align-items: center; gap: 8px; margin-top: 8px;">
                <span style="width: 8px; height: 8px; border-radius: 50%; background: #ef4444; display: inline-block;"></span>
                <span>Diya Patel (STU104) Â· Class 12-B (Absent)</span>
            </div>
        `;
    } else if (activeClassFilter === 'Class 10-A') {
        attendancePercent = 95;
        absenteesHTML = `
            <div style="font-size: 13px; font-weight: 600; color: #10b981; display: flex; align-items: center; gap: 8px; margin-top: 8px;">
                <span style="width: 8px; height: 8px; border-radius: 50%; background: #10b981; display: inline-block;"></span>
                <span>All students present today! ðŸŽ‰</span>
            </div>
        `;
    } else if (activeClassFilter === 'Class 12-B') {
        attendancePercent = 75;
        absenteesHTML = `
            <div style="font-size: 13px; font-weight: 600; color: #ef4444; display: flex; align-items: center; gap: 8px; margin-top: 8px;">
                <span style="width: 8px; height: 8px; border-radius: 50%; background: #ef4444; display: inline-block;"></span>
                <span>Diya Patel (STU104) Â· Medical leave</span>
            </div>
        `;
    }

    if (attendanceText) attendanceText.textContent = `${attendancePercent}%`;
    if (attendanceCircle) {
        const offset = 314.16 - (314.16 * attendancePercent) / 100;
        attendanceCircle.style.strokeDashoffset = offset;
    }
    if (absenteeListContainer) absenteeListContainer.innerHTML = absenteesHTML;

    // 4. Update Performance Alerts Box
    const alertsContainer = document.getElementById('performance-alerts-box');
    if (alertsContainer) {
        let alertsHTML = '';
        const strugglingStudents = studentsToAnalyze.filter(student => {
            const scores = Object.values(student.marks);
            const avg = scores.reduce((sum, s) => sum + s, 0) / scores.length;
            return avg < 60; // Struggling threshold
        });

        if (strugglingStudents.length > 0) {
            alertsHTML = `
                <div style="background: rgba(239, 68, 68, 0.08); border: 1.5px solid rgba(239, 68, 68, 0.25); border-radius: 14px; padding: 14px; display: flex; align-items: center; gap: 12px;">
                    <i class="fa-solid fa-triangle-exclamation" style="font-size: 20px; color: #ef4444;"></i>
                    <div style="font-size: 13px; font-weight: 600; color: #991b1b; line-height: 1.4;">
                        <strong>Attention Required:</strong> ${strugglingStudents.length} student(s) scoring below 60% aggregate.
                    </div>
                </div>
            `;
        } else {
            alertsHTML = `
                <div style="background: rgba(16, 185, 129, 0.08); border: 1.5px solid rgba(16, 185, 129, 0.25); border-radius: 14px; padding: 14px; display: flex; align-items: center; gap: 12px;">
                    <i class="fa-solid fa-circle-check" style="font-size: 20px; color: #10b981;"></i>
                    <div style="font-size: 13px; font-weight: 600; color: #065f46; line-height: 1.4;">
                        <strong>Outstanding Performance:</strong> All students maintain passing aggregates!
                    </div>
                </div>
            `;
        }
        alertsContainer.innerHTML = alertsHTML;
    }
}

// Fetch Full Student Directory
async function fetchStudents() {
    try {
        const response = await fetch('/api/admin/students');
        const data = await response.json();
        
        if (response.ok && data.success) {
            cachedStudents = data.students || [];
            
            // Recalculate mini metrics for the top banner
            updateStudentDirectoryStats();
            
            // Render table & grid
            renderStudentsTable(cachedStudents);
            renderStudentsGrid(cachedStudents);
            
            // Apply current filters
            filterStudentsTable();
            
            updateDashboardData();
        }
    } catch (err) {
        showToast("Error loading student database directory.", "error");
    }
}

// Calculate and update the student directory stats banner
function updateStudentDirectoryStats() {
    const totalEl = document.getElementById('stat-student-total');
    const avgEl = document.getElementById('stat-student-avg');
    const bestEl = document.getElementById('stat-student-best');
    
    if (!totalEl || !avgEl || !bestEl) return;
    
    const totalStudents = cachedStudents.length;
    totalEl.textContent = totalStudents;
    
    if (totalStudents === 0) {
        avgEl.textContent = '--';
        bestEl.textContent = '--';
        return;
    }
    
    let totalScoreSum = 0;
    let studentAggregates = [];
    
    cachedStudents.forEach(student => {
        const marks = Object.values(student.marks);
        if (marks.length === 0) return;
        const avg = marks.reduce((s, x) => s + x, 0) / marks.length;
        totalScoreSum += avg;
        studentAggregates.push({ name: student.name, avg: avg });
    });
    
    const classAverage = studentAggregates.length > 0 ? (totalScoreSum / studentAggregates.length) : 0;
    avgEl.textContent = `${classAverage.toFixed(1)}%`;
    
    if (studentAggregates.length > 0) {
        studentAggregates.sort((a, b) => b.avg - a.avg);
        const topStudent = studentAggregates[0];
        bestEl.textContent = `${topStudent.name} (${topStudent.avg.toFixed(0)}%)`;
        bestEl.title = `${topStudent.name} is the top scorer with ${topStudent.avg.toFixed(1)}% aggregate.`;
    } else {
        bestEl.textContent = '--';
    }
}

// Render dynamic student rows in table
function renderStudentsTable(students) {
    const tableBody = document.getElementById('students-table-body');
    if (!tableBody) return;
    
    tableBody.innerHTML = '';
    
    if (students.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; color: #64748b; padding: 30px;">
                    <i class="fa-solid fa-users-slash" style="font-size: 28px; margin-bottom: 8px; display: block;"></i>
                    No student records found. Add a new student to get started.
                </td>
            </tr>
        `;
        return;
    }
    
    students.forEach(student => {
        // Calculate aggregate percentage
        const marksValues = Object.values(student.marks);
        const totalSubjects = marksValues.length;
        const obtainedSum = marksValues.reduce((sum, score) => sum + score, 0);
        const average = totalSubjects > 0 ? (obtainedSum / totalSubjects) : 0;
        
        // Passing conditions
        const isPass = average >= 40 && marksValues.every(score => score >= 33);
        const statusBadge = isPass 
            ? '<span class="badge success" style="background: rgba(16, 185, 129, 0.1); color: #10b981; font-weight: 700;">Pass</span>' 
            : '<span class="badge danger" style="background: rgba(239, 68, 68, 0.1); color: #ef4444; font-weight: 700;">Fail</span>';
            
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${student.roll_number}</strong></td>
            <td>${student.name}</td>
            <td><span class="badge info" style="background: rgba(99, 102, 241, 0.1); color: #6366f1; font-weight: 700;">${student.class_name}</span></td>
            <td>${student.email || '--'}</td>
            <td><strong>${average.toFixed(1)}%</strong></td>
            <td>${statusBadge}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn-icon edit" onclick="openEditMarksModal('${student.roll_number}')" title="Edit Marks" style="background: rgba(99, 102, 241, 0.08); color: #6366f1; border: none; border-radius: 8px; width: 32px; height: 32px; cursor: pointer; margin-right: 5px;">
                        <i class="fa-solid fa-pen-to-square"></i>
                    </button>
                    <button class="btn-icon delete" onclick="deleteStudent('${student.roll_number}')" title="Delete Student" style="background: rgba(239, 68, 68, 0.08); color: #ef4444; border: none; border-radius: 8px; width: 32px; height: 32px; cursor: pointer;">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            </td>
        `;
        tableBody.appendChild(tr);
    });
}

// Synchronized filters in real time
function filterStudentsTable() {
    const query = document.getElementById('student-search-input').value.toLowerCase().trim();
    const classFilter = document.getElementById('student-class-filter').value;
    
    const filtered = cachedStudents.filter(student => {
        // Search matching
        const matchesSearch = student.name.toLowerCase().includes(query) || 
                              student.roll_number.toLowerCase().includes(query);
                              
        // Class matching
        const matchesClass = classFilter === 'all' || student.class_name === classFilter;
        
        return matchesSearch && matchesClass;
    });
    
    renderStudentsTable(filtered);
    renderStudentsGrid(filtered);
}

// Dynamic Grade Distribution height mapping from database
function updateGradeDistributionChart() {
    if (cachedStudents.length === 0) return;
    
    let counts = { A: 0, B: 0, C: 0, D: 0, F: 0 };
    cachedStudents.forEach(student => {
        const scores = Object.values(student.marks);
        if (scores.length === 0) return;
        const avg = scores.reduce((s, x) => s + x, 0) / scores.length;
        
        if (avg >= 90) counts.A++;
        else if (avg >= 75) counts.B++;
        else if (avg >= 60) counts.C++;
        else if (avg >= 33) counts.D++;
        else counts.F++;
    });
    
    const maxCount = Math.max(...Object.values(counts), 1);
    
    const barA = document.getElementById('bar-grade-a');
    const barB = document.getElementById('bar-grade-b');
    const barC = document.getElementById('bar-grade-c');
    const barD = document.getElementById('bar-grade-d');
    const barF = document.getElementById('bar-grade-f');
    
    if (barA) barA.style.height = `${(counts.A / maxCount) * 85 + 10}%`;
    if (barB) barB.style.height = `${(counts.B / maxCount) * 85 + 10}%`;
    if (barC) barC.style.height = `${(counts.C / maxCount) * 85 + 10}%`;
    if (barD) barD.style.height = `${(counts.D / maxCount) * 85 + 10}%`;
    if (barF) barF.style.height = `${(counts.F / maxCount) * 85 + 10}%`;
}

// Interactive Task List Toggle
function toggleTask(element) {
    element.classList.toggle('checked');
}

// Toast System
function showToast(message, type = "success") {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = '<i class="fa-solid fa-circle-check"></i>';
    if (type === 'error') {
        icon = '<i class="fa-solid fa-circle-exclamation"></i>';
    }

    toast.innerHTML = `${icon} <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('show');
    }, 50);

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// --- ADD STUDENT MODAL CRUD ---
function openAddStudentModal() {
    document.getElementById('add-student-modal').classList.add('active');
    document.getElementById('reg-roll-number').focus();
}

// Close Add Student Modal
function closeAddStudentModal() {
    document.getElementById('add-student-modal').classList.remove('active');
    document.getElementById('add-student-form').reset();
}

async function submitAddStudent(event) {
    event.preventDefault();
    
    const roll_number = document.getElementById('reg-roll-number').value.trim().toUpperCase();
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const class_name = document.getElementById('reg-class').value;
    const password = document.getElementById('reg-password').value.trim();

    try {
        const response = await fetch('/api/admin/students', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roll_number, name, email, class_name, password })
        });
        const data = await response.json();

        if (response.ok && data.success) {
            showToast(`âœ… Student "${name}" added! Login: ${roll_number} / ${password}`, 'success');
            closeAddStudentModal();
            fetchStudents(); // Refresh table
        } else {
            showToast(data.message || 'Registration failed.', 'error');
        }
    } catch (err) {
        showToast('Server connection error.', 'error');
    }
}

// --- EDIT MARKS MODAL CRUD ---
function openEditMarksModal(rollNumber) {
    const student = cachedStudents.find(s => s.roll_number === rollNumber);
    if (!student) return;

    document.getElementById('edit-roll-number').value = student.roll_number;
    document.getElementById('edit-student-name').textContent = student.name;

    const container = document.getElementById('edit-subjects-container');
    container.innerHTML = '';

    // Generate numeric inputs dynamically for each subject registered
    for (const [subject, score] of Object.entries(student.marks)) {
        const row = document.createElement('div');
        row.className = 'subject-mark-row';
        row.style = 'display: flex; justify-content: space-between; align-items: center; background: rgba(255, 255, 255, 0.4); border: 1px solid rgba(255, 255, 255, 0.5); padding: 10px 16px; border-radius: 12px; margin-bottom: 10px;';
        row.innerHTML = `
            <span style="font-weight: 600; color: #1e293b;">${subject}</span>
            <input type="number" name="subject_marks" data-subject="${subject}" min="0" max="100" value="${score}" required
                   style="width: 70px; padding: 6px; text-align: center; border: 1.5px solid rgba(191, 219, 254, 0.8); background: #ffffff; border-radius: 8px; font-weight: 600; outline: none;">
        `;
        container.appendChild(row);
    }

    document.getElementById('edit-marks-modal').classList.add('active');
}

function closeEditMarksModal() {
    document.getElementById('edit-marks-modal').classList.remove('active');
}

async function submitEditMarks(event) {
    event.preventDefault();
    
    const roll_number = document.getElementById('edit-roll-number').value;
    const inputs = document.querySelectorAll('input[name="subject_marks"]');
    
    const marks = {};
    inputs.forEach(input => {
        const subject = input.getAttribute('data-subject');
        marks[subject] = parseInt(input.value) || 0;
    });

    try {
        const response = await fetch('/api/admin/marks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roll_number, marks })
        });
        const data = await response.json();

        if (response.ok && data.success) {
            showToast("Student marks updated successfully!", "success");
            closeEditMarksModal();
            fetchStudents(); // Refresh table
        } else {
            showToast(data.message || "Error updating marks.", "error");
        }
    } catch (err) {
        showToast("Server connection error.", "error");
    }
}

// --- DELETE STUDENT ---
async function deleteStudent(rollNumber) {
    if (!confirm(`Are you sure you want to completely remove student ${rollNumber} from the system?`)) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/students/${rollNumber}`, {
            method: 'DELETE'
        });
        const data = await response.json();

        if (response.ok && data.success) {
            showToast("Student deleted successfully.", "success");
            fetchStudents(); // Refresh table
        } else {
            showToast(data.message || "Failed to delete student.", "error");
        }
    } catch (err) {
        showToast("Server connection error.", "error");
    }
}

// --- LOGOUT ---
async function handleLogout() {
    try {
        const response = await fetch('/api/admin/logout', { method: 'POST' });
        const data = await response.json();
        
        if (response.ok && data.success) {
            window.location.href = '/teacher/auth?logout=success';
        }
    } catch (err) {
        window.location.href = '/teacher/auth';
    }
}

// ================================================================
//    SCIENCE & SOCIAL SCIENCE COURSES WORKSPACE
// ================================================================

let BO_CDA_COURSES = [
    { 
        id: 'math101', 
        code: 'MATH 101', 
        title: 'Mathematics', 
        sem: 'Semester - I', 
        pattern: 'pattern-hex-pink', 
        students: 35,
        target_subject: 'Mathematics',
        target_class: 'Class 10-A',
        quizzes: [
            { id: 'q1', title: 'Quiz 1: Algebra & Linear Equations', questions: 10, timeLimit: 15 },
            { id: 'q2', title: 'Quiz 2: Trigonometry Basics', questions: 12, timeLimit: 20 }
        ], 
        assignments: [
            { id: 'a1', title: 'Assignment 1: Solve Chapter 5 Exercises', deadline: '2026-05-25', totalMarks: 50 }
        ] 
    },
    { 
        id: 'phys101', 
        code: 'SCI 101', 
        title: 'Science', 
        sem: 'Semester - I', 
        pattern: 'pattern-circle-purple', 
        students: 28,
        target_subject: 'Science',
        target_class: 'Class 12-B',
        quizzes: [
            { id: 'q3', title: 'Quiz 1: Kinematics & Laws of Motion', questions: 15, timeLimit: 20 }
        ], 
        assignments: [
            { id: 'a2', title: 'Assignment 1: Lab Report on Friction', deadline: '2026-05-28', totalMarks: 100 }
        ] 
    },
    { 
        id: 'eng101', 
        code: 'ENG 101', 
        title: 'English Literature', 
        sem: 'Semester - I', 
        pattern: 'pattern-grid-blue', 
        students: 35,
        target_subject: 'English',
        target_class: 'Class 10-A',
        quizzes: [
            { id: 'q4', title: 'Quiz 1: Grammar and Vocabulary', questions: 20, timeLimit: 20 }
        ], 
        assignments: [
            { id: 'a3', title: 'Assignment 1: Essay on Shakespeare', deadline: '2026-06-05', totalMarks: 50 }
        ] 
    },
    { 
        id: 'chem101', 
        code: 'SOC 101', 
        title: 'Social Science', 
        sem: 'Semester - I', 
        pattern: 'pattern-wave-orange', 
        students: 28,
        target_subject: 'Social Science',
        target_class: 'Class 12-B',
        quizzes: [
            { id: 'q5', title: 'Quiz 1: French Revolution', questions: 15, timeLimit: 15 }
        ], 
        assignments: [
            { id: 'a4', title: 'Assignment 1: Map Pointing Worksheet', deadline: '2026-06-10', totalMarks: 50 }
        ] 
    }
];

let activeCourseId = null;
let liveSessionInterval = null;
let liveSessionSeconds = 0;

// Render the grid of Science & Social Science courses
function renderCoursesGrid() {
    const grid = document.getElementById('assigned-courses-grid');
    if (!grid) return;
    
    grid.innerHTML = '';
    
    BO_CDA_COURSES.forEach(course => {
        const card = document.createElement('div');
        card.className = 'course-card';
        card.onclick = () => openCourseWorkspace(course.id);
        
        card.innerHTML = `
            <div class="course-card-image ${course.pattern}">
                <span class="course-card-badge">${course.sem}</span>
            </div>
            <div class="course-card-body">
                <h3 class="course-card-title">${course.code}: ${course.title}</h3>
                <div class="course-card-footer">
                    <span class="course-card-students">
                        <i class="fa-solid fa-users"></i> ${course.students} Students Enrolled
                    </span>
                    <div class="course-card-menu">
                        <i class="fa-solid fa-arrow-right"></i>
                    </div>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });
}

// Open active course details workspace panel
function openCourseWorkspace(courseId) {
    activeCourseId = courseId;
    const course = BO_CDA_COURSES.find(c => c.id === courseId);
    if (!course) return;
    
    const gridView = document.getElementById('courses-grid-view');
    const workspaceView = document.getElementById('course-workspace-view');
    if (gridView) gridView.style.display = 'none';
    if (workspaceView) workspaceView.style.display = 'flex';
    
    const titleEl = document.getElementById('workspace-active-title');
    const metaEl = document.getElementById('workspace-active-meta');
    const bannerEl = document.getElementById('workspace-active-banner');
    
    if (titleEl) titleEl.textContent = `${course.code}: ${course.title}`;
    if (metaEl) metaEl.textContent = `${course.sem} · ${course.target_subject}`;
    if (bannerEl) {
        bannerEl.className = `workspace-banner ${course.pattern}`;
    }
    
    renderWorkspaceLists();
}

// Close workspace and return to course card grid
function closeCourseWorkspace() {
    activeCourseId = null;
    const gridView = document.getElementById('courses-grid-view');
    const workspaceView = document.getElementById('course-workspace-view');
    if (gridView) gridView.style.display = 'block';
    if (workspaceView) workspaceView.style.display = 'none';
}

// Render dynamic Lists inside active Course details workspace
function renderWorkspaceLists() {
    const course = BO_CDA_COURSES.find(c => c.id === activeCourseId);
    if (!course) return;
    
    // 1. Quizzes List
    const quizzesList = document.getElementById('workspace-quizzes-list');
    if (quizzesList) {
        quizzesList.innerHTML = '';
        if (course.quizzes.length === 0) {
            quizzesList.innerHTML = `
                <div class="simulated-item" style="justify-content: center; color: #64748b; padding: 20px; font-style: italic; font-size: 13px;">
                    No quizzes published yet. Click "Create Quiz" above.
                </div>
            `;
        } else {
            course.quizzes.forEach(quiz => {
                const item = document.createElement('div');
                item.className = 'simulated-item';
                item.style = 'animation: slideInLeft 0.3s ease-out;';
                item.innerHTML = `
                    <div class="simulated-details">
                        <span class="simulated-title" style="font-weight: 700; color: #1e293b;"><i class="fa-solid fa-circle-question" style="color: #6366f1; margin-right: 6px;"></i> ${quiz.title}</span>
                        <span class="simulated-desc" style="font-size: 12px; color: #64748b; font-weight: 600;">${quiz.questions} MCQs Â· ${quiz.timeLimit} Mins Limit</span>
                    </div>
                    <span class="badge info" style="background: rgba(99, 102, 241, 0.1); color: #6366f1; padding: 6px 12px; font-weight: 700;">Active</span>
                `;
                quizzesList.appendChild(item);
            });
        }
    }
    
    // 2. Assignments List
    const assignmentsList = document.getElementById('workspace-assignments-list');
    if (assignmentsList) {
        assignmentsList.innerHTML = '';
        if (course.assignments.length === 0) {
            assignmentsList.innerHTML = `
                <div class="simulated-item" style="justify-content: center; color: #64748b; padding: 20px; font-style: italic; font-size: 13px;">
                    No assignments uploaded yet. Click "Create Assignment".
                </div>
            `;
        } else {
            course.assignments.forEach(asg => {
                const item = document.createElement('div');
                item.className = 'simulated-item';
                item.style = 'animation: slideInLeft 0.3s ease-out;';
                item.innerHTML = `
                    <div class="simulated-details">
                        <span class="simulated-title" style="font-weight: 700; color: #1e293b;"><i class="fa-solid fa-file-signature" style="color: #8b5cf6; margin-right: 6px;"></i> ${asg.title}</span>
                        <span class="simulated-desc" style="font-size: 12px; color: #64748b; font-weight: 600;">Deadline: ${asg.deadline} Â· Total: ${asg.totalMarks} Marks</span>
                    </div>
                    <span class="badge info" style="background: rgba(139, 92, 246, 0.1); color: #8b5cf6; padding: 6px 12px; font-weight: 700;">Published</span>
                `;
                assignmentsList.appendChild(item);
            });
        }
    }
}

// --- CREATE QUIZ CONTROLLER ---
function openCreateQuizModal() {
    document.getElementById('modal-create-quiz').classList.add('active');
    document.getElementById('quiz-title').focus();
    // Clear dynamic builder questions
    const builder = document.getElementById('quiz-questions-list-builder');
    if (builder) {
        builder.innerHTML = `
            <div class="quiz-builder-empty-state" style="text-align: center; color: #64748b; padding: 20px; font-size: 12.5px;">
                <i class="fa-solid fa-folder-open" style="font-size: 20px; margin-bottom: 5px; display: block; color: #cbd5e1;"></i>
                No questions added yet. Click below to add your first question!
            </div>
        `;
    }
    updateQuizQuestionsCount();
}

function closeCreateQuizModal() {
    document.getElementById('modal-create-quiz').classList.remove('active');
    document.getElementById('create-quiz-form').reset();
}

function addQuestionToQuizBuilder() {
    const builder = document.getElementById('quiz-questions-list-builder');
    if (!builder) return;
    
    // Clear empty state if present
    const emptyState = builder.querySelector('.quiz-builder-empty-state');
    if (emptyState) emptyState.remove();
    
    const index = builder.children.length + 1;
    const block = document.createElement('div');
    block.className = 'quiz-builder-question-block';
    block.style = 'background: rgba(99, 102, 241, 0.03); border: 1px solid rgba(99, 102, 241, 0.1); padding: 12px; border-radius: 10px; display: flex; flex-direction: column; gap: 8px; position: relative; animation: slideInLeft 0.25s ease-out;';
    
    block.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center;">
            <strong style="font-size: 12.5px; color: #4f46e5;"><i class="fa-solid fa-circle-question"></i> MCQ Question #${index}</strong>
            <a onclick="removeQuestionFromQuizBuilder(this)" style="cursor: pointer; color: #ef4444; font-size: 13px;" title="Remove"><i class="fa-solid fa-trash-can"></i></a>
        </div>
        <input type="text" class="form-control q-prompt" placeholder="Question description (e.g. What is the time complexity of binary search?)" style="padding: 8px; font-size: 13px; height: auto;" required>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            <input type="text" class="form-control q-opt-a" placeholder="Option A" style="padding: 6px; font-size: 12px; height: auto;" required>
            <input type="text" class="form-control q-opt-b" placeholder="Option B" style="padding: 6px; font-size: 12px; height: auto;" required>
        </div>
    `;
    builder.appendChild(block);
    updateQuizQuestionsCount();
}

function removeQuestionFromQuizBuilder(btn) {
    const block = btn.closest('.quiz-builder-question-block');
    if (!block) return;
    
    block.remove();
    
    const builder = document.getElementById('quiz-questions-list-builder');
    if (builder.children.length === 0) {
        builder.innerHTML = `
            <div class="quiz-builder-empty-state" style="text-align: center; color: #64748b; padding: 20px; font-size: 12.5px;">
                <i class="fa-solid fa-folder-open" style="font-size: 20px; margin-bottom: 5px; display: block; color: #cbd5e1;"></i>
                No questions added yet. Click below to add your first question!
            </div>
        `;
    } else {
        // Re-index tags
        Array.from(builder.children).forEach((child, idx) => {
            const label = child.querySelector('strong');
            if (label) label.innerHTML = `<i class="fa-solid fa-circle-question"></i> MCQ Question #${idx + 1}`;
        });
    }
    
    updateQuizQuestionsCount();
}

function updateQuizQuestionsCount() {
    const builder = document.getElementById('quiz-questions-list-builder');
    const countInput = document.getElementById('quiz-questions-count');
    if (!countInput) return;
    
    if (builder) {
        const count = builder.querySelectorAll('.quiz-builder-question-block').length;
        countInput.value = count;
    } else {
        countInput.value = 0;
    }
}

async function submitCreateQuiz(event) {
    event.preventDefault();
    
    const title = document.getElementById('quiz-title').value.trim();
    const timeLimit = parseInt(document.getElementById('quiz-time-limit').value) || 15;
    const questionsCount = parseInt(document.getElementById('quiz-questions-count').value) || 0;
    
    if (questionsCount === 0) {
        showToast('Please add at least one question to your quiz.', 'error');
        return;
    }
    
    const course = BO_CDA_COURSES.find(c => c.id === activeCourseId);
    if (!course) return;
    
    // Add to in-memory store
    const newQuiz = {
        id: 'q_' + Date.now(),
        title: title,
        questions: questionsCount,
        timeLimit: timeLimit
    };
    
    course.quizzes.push(newQuiz);

    // Persist to backend
    try {
        await fetch('/api/admin/quizzes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: newQuiz.id,
                title: title,
                questions: questionsCount,
                timeLimit: timeLimit,
                course_id: course.id,
                course_code: course.code,
                target_subject: course.target_subject || 'Science',
                target_class: course.target_class || 'Class 12-B'
            })
        });
    } catch(e) { /* non-blocking */ }

    showToast(`Quiz "${title}" published to ${course.code} â€” Students can see it now! ðŸŽ¯`, 'success');
    closeCreateQuizModal();
    renderWorkspaceLists();
}

// --- CREATE ASSIGNMENT CONTROLLER ---
function openCreateAssignmentModal() {
    document.getElementById('modal-create-assignment').classList.add('active');
    document.getElementById('assignment-title').focus();
    // Default deadline to 7 days from now
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    const deadlineInput = document.getElementById('assignment-deadline');
    if (deadlineInput) {
        deadlineInput.value = nextWeek.toISOString().split('T')[0];
    }
    removeSelectedAssignmentFile();
}

function closeCreateAssignmentModal() {
    document.getElementById('modal-create-assignment').classList.remove('active');
    document.getElementById('create-assignment-form').reset();
}

function setupAssignmentFileListeners() {
    const dropArea = document.getElementById('assignment-file-drop');
    const fileInput = document.getElementById('assignment-file-input');
    
    if (dropArea && fileInput) {
        dropArea.onclick = () => fileInput.click();
        
        fileInput.onchange = (e) => {
            if (e.target.files.length > 0) {
                handleAssignmentFileSelected(e.target.files[0].name);
            }
        };
        
        // Drag events
        dropArea.ondragover = (e) => {
            e.preventDefault();
            dropArea.style.borderColor = '#8b5cf6';
            dropArea.style.background = 'rgba(139, 92, 246, 0.08)';
        };
        
        dropArea.ondragleave = () => {
            dropArea.style.borderColor = 'rgba(139, 92, 246, 0.4)';
            dropArea.style.background = 'rgba(139, 92, 246, 0.02)';
        };
        
        dropArea.ondrop = (e) => {
            e.preventDefault();
            dropArea.style.borderColor = 'rgba(139, 92, 246, 0.4)';
            dropArea.style.background = 'rgba(139, 92, 246, 0.02)';
            
            if (e.dataTransfer.files.length > 0) {
                handleAssignmentFileSelected(e.dataTransfer.files[0].name);
            }
        };
    }
}

function handleAssignmentFileSelected(filename) {
    selectedAssignmentFileName = filename;
    const indicator = document.getElementById('selected-file-indicator');
    const nameSpan = document.getElementById('uploaded-file-name');
    const dropArea = document.getElementById('assignment-file-drop');
    
    if (indicator && nameSpan && dropArea) {
        nameSpan.innerHTML = `<i class="fa-solid fa-file-pdf"></i> ${filename}`;
        indicator.style.display = 'flex';
        dropArea.style.display = 'none';
    }
}

function removeSelectedAssignmentFile() {
    selectedAssignmentFileName = '';
    const indicator = document.getElementById('selected-file-indicator');
    const dropArea = document.getElementById('assignment-file-drop');
    const fileInput = document.getElementById('assignment-file-input');
    
    if (indicator && dropArea) {
        indicator.style.display = 'none';
        dropArea.style.display = 'block';
    }
    if (fileInput) fileInput.value = '';
}

async function submitCreateAssignment(event) {
    event.preventDefault();
    
    const title = document.getElementById('assignment-title').value.trim();
    const deadline = document.getElementById('assignment-deadline').value;
    const marks = parseInt(document.getElementById('assignment-marks').value) || 100;
    
    const course = BO_CDA_COURSES.find(c => c.id === activeCourseId);
    if (!course) return;
    
    const newAsg = {
        id: 'a_' + Date.now(),
        title: title,
        deadline: deadline,
        totalMarks: marks,
        filename: selectedAssignmentFileName || 'descriptor.pdf'
    };
    
    course.assignments.push(newAsg);

    // Persist to backend
    try {
        await fetch('/api/admin/assignments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: newAsg.id,
                title: title,
                deadline: deadline,
                totalMarks: marks,
                course_id: course.id,
                course_code: course.code,
                target_subject: course.target_subject || 'Science',
                target_class: course.target_class || 'Class 12-B'
            })
        });
    } catch(e) { /* non-blocking */ }

    showToast(`Assignment "${title}" published â€” Students can see it now! ðŸ“š`, 'success');
    closeCreateAssignmentModal();
    renderWorkspaceLists();
}

// --- LIVE CLASS BROADCAST SIMULATOR CONTROLLER ---
function triggerStartClassSimulation() {
    const course = BO_CDA_COURSES.find(c => c.id === activeCourseId);
    if (!course) return;
    
    const overlay = document.getElementById('modal-live-class');
    const titleEl = document.getElementById('live-class-course-title');
    const timerEl = document.getElementById('live-class-timer');
    const listEl = document.getElementById('live-connected-list');
    const countEl = document.getElementById('connected-count');
    
    if (!overlay || !timerEl || !listEl || !countEl) return;
    
    // Set headers
    if (titleEl) titleEl.textContent = `${course.code}: ${course.title}`;
    
    // Reset timer
    liveSessionSeconds = 0;
    timerEl.textContent = "00:00";
    
    // Clear list
    listEl.innerHTML = `
        <div class="student-join-row" style="color: #64748b; font-style: italic;">
            <i class="fa-solid fa-circle-notch fa-spin"></i> Awaiting connections from students...
        </div>
    `;
    countEl.textContent = "0";
    
    // Show overlay
    overlay.classList.add('active');
    
    // Ticking Clock
    if (liveSessionInterval) clearInterval(liveSessionInterval);
    liveSessionInterval = setInterval(() => {
        liveSessionSeconds++;
        const mins = Math.floor(liveSessionSeconds / 60).toString().padStart(2, '0');
        const secs = (liveSessionSeconds % 60).toString().padStart(2, '0');
        timerEl.textContent = `${mins}:${secs}`;
    }, 1000);
    
    // Simulated Connections Timeline
    const studentNames = ["Kabir Mehta", "Aarav Sharma", "Ishaan Roy", "Diya Patel", "Rohan Gupta"];
    
    // Helper to add timeline row
    const joinStudent = (name, index, extra = "") => {
        if (listEl.querySelector('div[style*="font-style: italic"]')) {
            listEl.innerHTML = '';
        }
        
        const row = document.createElement('div');
        row.className = 'student-join-row';
        row.innerHTML = `
            <span style="width: 8px; height: 8px; border-radius: 50%; background: #10b981; display: inline-block;"></span>
            <span><strong>${name}</strong> connected to broadcast ${extra}</span>
        `;
        listEl.appendChild(row);
        countEl.textContent = index;
        
        // Auto scroll
        listEl.scrollTop = listEl.scrollHeight;
    };
    
    // Trigger steps
    setTimeout(() => {
        if (activeCourseId === course.id) joinStudent(studentNames[0], 1);
    }, 2000);
    
    setTimeout(() => {
        if (activeCourseId === course.id) joinStudent(studentNames[1], 2);
    }, 4500);
    
    setTimeout(() => {
        if (activeCourseId === course.id) joinStudent(studentNames[2], 3, "<i>(late entrance)</i>");
    }, 7000);
    
    setTimeout(() => {
        if (activeCourseId === course.id) joinStudent(studentNames[3], 4, "<i>(via student dashboard mobile)</i>");
    }, 10000);
}

function stopLiveClassSimulation() {
    if (liveSessionInterval) {
        clearInterval(liveSessionInterval);
        liveSessionInterval = null;
    }
    
    const overlay = document.getElementById('modal-live-class');
    if (overlay) overlay.classList.remove('active');
    
    const mins = Math.floor(liveSessionSeconds / 60);
    const secs = liveSessionSeconds % 60;
    const durationText = `${mins}m ${secs}s`;
    
    showToast(`Class session ended! Duration: ${durationText}. Summary exported to logs.`, "success");
}

// ================================================================
//    ACADEMIX - WEEKLY INTERACTIVE SCHEDULE PLANNER CONTROLLER
// ================================================================

let BO_CDA_SCHEDULE = [
    { id: 's1', courseId: 'cda104', day: 'Monday', startTime: '09:00', endTime: '10:30', room: 'Room 402' },
    { id: 's2', courseId: 'cda201', day: 'Monday', startTime: '11:00', endTime: '12:30', room: 'Lab 3' },
    { id: 's3', courseId: 'cda106', day: 'Tuesday', startTime: '10:00', endTime: '11:30', room: 'Room 102' },
    { id: 's4', courseId: 'cda204', day: 'Tuesday', startTime: '14:00', endTime: '15:30', room: 'Seminar Hall' },
    { id: 's5', courseId: 'cda104', day: 'Wednesday', startTime: '09:00', endTime: '10:30', room: 'Room 402' },
    { id: 's6', courseId: 'cda201', day: 'Wednesday', startTime: '11:00', endTime: '12:30', room: 'Lab 3' },
    { id: 's7', courseId: 'cda106', day: 'Thursday', startTime: '10:00', endTime: '11:30', room: 'Room 102' },
    { id: 's8', courseId: 'cda204', day: 'Thursday', startTime: '14:00', endTime: '15:30', room: 'Seminar Hall' },
    { id: 's9', courseId: 'cda104', day: 'Friday', startTime: '09:00', endTime: '10:30', room: 'Room 402' },
    { id: 's10', courseId: 'cda201', day: 'Friday', startTime: '13:00', endTime: '14:30', room: 'Lab 1' },
    { id: 's11', courseId: 'cda106', day: 'Saturday', startTime: '09:00', endTime: '10:30', room: 'Room 102' }
];

// Helper to map visual theme colors from course pattern
function getCourseTheme(pattern) {
    if (pattern.includes('pink')) return 'pink';
    if (pattern.includes('purple')) return 'purple';
    if (pattern.includes('blue')) return 'blue';
    if (pattern.includes('orange')) return 'orange';
    return 'blue';
}

// Render dynamic day strip navigation MON to SAT
function renderWeeklyStrip() {
    const strip = document.getElementById('schedule-weekly-strip');
    if (!strip) return;
    
    const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const shortNames = {
        "Monday": "MON",
        "Tuesday": "TUE",
        "Wednesday": "WED",
        "Thursday": "THU",
        "Friday": "FRI",
        "Saturday": "SAT"
    };
    
    strip.innerHTML = '';
    
    weekdays.forEach(day => {
        const count = BO_CDA_SCHEDULE.filter(s => s.day === day).length;
        const pill = document.createElement('div');
        pill.className = `schedule-day-pill ${day === window.selectedScheduleDay ? 'active' : ''}`;
        pill.onclick = () => selectScheduleDay(day);
        
        pill.innerHTML = `
            <span class="schedule-day-name">${shortNames[day]}</span>
            <span class="schedule-day-badge">${count}</span>
        `;
        strip.appendChild(pill);
    });
}

// Handle selected weekday switches
function selectScheduleDay(day) {
    window.selectedScheduleDay = day;
    renderWeeklyStrip();
    renderScheduleGrid(day);
}

// Render filtered premium lecture cards in card grid
function renderScheduleGrid(selectedDay) {
    const grid = document.getElementById('schedule-cards-grid');
    if (!grid) return;
    
    grid.innerHTML = '';
    
    // Update subtitle based on active view and selected date
    const subtitleEl = document.getElementById('schedule-date-subtitle');
    if (subtitleEl) {
        if (window.activeScheduleView === 'month') {
            const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
            const monthStr = months[window.selectedCalendarDate.getMonth()];
            const dateNum = window.selectedCalendarDate.getDate();
            const yearNum = window.selectedCalendarDate.getFullYear();
            subtitleEl.textContent = `Lectures for ${selectedDay}, ${monthStr} ${dateNum}, ${yearNum}`;
        } else {
            subtitleEl.textContent = `Lectures for ${selectedDay}`;
        }
    }
    
    const dayClasses = BO_CDA_SCHEDULE.filter(s => s.day === selectedDay);
    
    // Sort classes chronologically by start time
    dayClasses.sort((a, b) => a.startTime.localeCompare(b.startTime));
    
    if (dayClasses.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 40px; background: rgba(255, 255, 255, 0.4); border: 1.5px dashed rgba(99, 102, 241, 0.2); border-radius: 20px; color: #64748b;">
                <i class="fa-solid fa-calendar-xmark" style="font-size: 36px; color: #cbd5e1; margin-bottom: 12px; display: block;"></i>
                <h3 style="font-family: 'Outfit', sans-serif; font-size: 16px; font-weight: 700; color: #475569; margin: 0 0 5px 0;">No lectures scheduled ðŸ˜¢</h3>
                <p style="font-size: 13px; color: #94a3b8; font-weight: 600; margin: 0;">Enjoy your free day or schedule an extra class above!</p>
            </div>
        `;
        return;
    }
    
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const currentDayName = days[new Date().getDay()];
    const isToday = (selectedDay === currentDayName);
    
    dayClasses.forEach(item => {
        const course = BO_CDA_COURSES.find(c => c.id === item.courseId);
        if (!course) return;
        
        const theme = getCourseTheme(course.pattern);
        
        // Calculate status badge (Active Now, Upcoming, Finished)
        let status = 'upcoming'; // Default
        
        if (isToday) {
            const now = new Date();
            const nowHours = now.getHours();
            const nowMins = now.getMinutes();
            const nowTotalMins = nowHours * 60 + nowMins;
            
            const [startH, startM] = item.startTime.split(':').map(Number);
            const [endH, endM] = item.endTime.split(':').map(Number);
            
            const startTotalMins = startH * 60 + startM;
            const endTotalMins = endH * 60 + endM;
            
            if (nowTotalMins >= startTotalMins && nowTotalMins <= endTotalMins) {
                status = 'active';
            } else if (nowTotalMins > endTotalMins) {
                status = 'finished';
            } else {
                status = 'upcoming';
            }
        }
        
        let badgeHTML = '';
        let actionsHTML = '';
        
        if (status === 'active') {
            badgeHTML = `<span class="status-badge active-now"><span class="pulse-dot"></span> Active Now</span>`;
            actionsHTML = `
                <div class="schedule-card-actions">
                    <button class="btn-glass-primary active-btn" onclick="startClassFromSchedule('${course.id}')">
                        <i class="fa-solid fa-tower-broadcast"></i> Start Class Stream
                    </button>
                </div>
            `;
        } else if (status === 'upcoming') {
            badgeHTML = `<span class="status-badge upcoming">Upcoming</span>`;
            actionsHTML = `
                <div class="schedule-card-actions">
                    <button class="btn-glass-secondary" onclick="prepareCourseMaterial('${course.id}', 'quiz')">
                        <i class="fa-solid fa-circle-question"></i> Prep Quiz
                    </button>
                    <button class="btn-glass-secondary" onclick="prepareCourseMaterial('${course.id}', 'assignment')">
                        <i class="fa-solid fa-file-signature"></i> Upload Asg
                    </button>
                </div>
            `;
        } else {
            badgeHTML = `<span class="status-badge finished">Finished</span>`;
            actionsHTML = `
                <div class="schedule-card-actions" style="justify-content: center; align-items: center; min-height: 38px;">
                    <span style="font-size: 12.5px; color: #94a3b8; font-weight: 700; display: inline-flex; align-items: center; gap: 6px;">
                        <i class="fa-solid fa-circle-check" style="color: #10b981;"></i> Lecture completed
                    </span>
                </div>
            `;
        }
        
        // 12-hour format converter for display
        const formatTime = (timeStr) => {
            const [h, m] = timeStr.split(':');
            const hrs = parseInt(h);
            const ampm = hrs >= 12 ? 'PM' : 'AM';
            const displayHrs = hrs % 12 || 12;
            return `${displayHrs}:${m} ${ampm}`;
        };
        
        const card = document.createElement('div');
        card.className = `schedule-card ${theme}`;
        card.setAttribute('data-id', item.id);
        
        card.innerHTML = `
            <div class="schedule-card-header">
                <span class="schedule-card-time">
                    <i class="fa-solid fa-clock"></i> ${formatTime(item.startTime)} â€“ ${formatTime(item.endTime)}
                </span>
                <button class="schedule-card-delete" onclick="deleteScheduledClass('${item.id}')" title="Cancel Lecture">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </div>
            <div class="schedule-card-info">
                <h4 class="schedule-card-title">${course.code}: ${course.title}</h4>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px;">
                    <span class="schedule-card-room"><i class="fa-solid fa-location-dot"></i> ${item.room}</span>
                    ${badgeHTML}
                </div>
            </div>
            ${actionsHTML}
        `;
        grid.appendChild(card);
    });
}

// Open Scheduling Wizard modal and populate dynamic subjects dropdown
function openScheduleClassModal() {
    const modal = document.getElementById('modal-schedule-class');
    if (!modal) return;
    
    const select = document.getElementById('sched-course');
    if (select) {
        select.innerHTML = '';
        BO_CDA_COURSES.forEach(course => {
            const opt = document.createElement('option');
            opt.value = course.id;
            opt.textContent = `${course.code}: ${course.title}`;
            select.appendChild(opt);
        });
    }
    
    const daySelect = document.getElementById('sched-day');
    if (daySelect) {
        daySelect.value = window.selectedScheduleDay;
    }
    
    modal.classList.add('active');
}

// Close Scheduling Wizard modal
function closeScheduleClassModal() {
    const modal = document.getElementById('modal-schedule-class');
    if (modal) {
        modal.classList.remove('active');
    }
    const form = document.getElementById('schedule-class-form');
    if (form) form.reset();
}

// Form submit handler with overlap/conflict validation
function submitScheduleClass(event) {
    event.preventDefault();
    
    const courseId = document.getElementById('sched-course').value;
    const day = document.getElementById('sched-day').value;
    const startTime = document.getElementById('sched-start-time').value;
    const endTime = document.getElementById('sched-end-time').value;
    const room = document.getElementById('sched-room').value.trim();
    
    if (startTime >= endTime) {
        showToast("End time must be strictly after start time.", "error");
        return;
    }
    
    // Check overlaps: (StartA < EndB) AND (EndA > StartB) on the same day
    const hasOverlap = BO_CDA_SCHEDULE.some(existing => {
        if (existing.day !== day) return false;
        return (startTime < existing.endTime && endTime > existing.startTime);
    });
    
    if (hasOverlap) {
        showToast("Conflict Warning: Overlapping class exists at this time!", "error");
        return;
    }
    
    const newSchedule = {
        id: 's_' + Date.now(),
        courseId: courseId,
        day: day,
        startTime: startTime,
        endTime: endTime,
        room: room
    };
    
    BO_CDA_SCHEDULE.push(newSchedule);
    
    showToast("Class scheduled successfully!", "success");
    closeScheduleClassModal();
    
    // Switch active view day if different
    if (day !== window.selectedScheduleDay) {
        selectScheduleDay(day);
    } else {
        renderWeeklyStrip();
        renderScheduleGrid(window.selectedScheduleDay);
    }
}

// Cancel class with animated fade exit transition
function deleteScheduledClass(id) {
    if (!confirm("Are you sure you want to cancel this scheduled lecture?")) {
        return;
    }
    
    const index = BO_CDA_SCHEDULE.findIndex(s => s.id === id);
    if (index === -1) return;
    
    const cardEl = document.querySelector(`.schedule-card[data-id="${id}"]`);
    if (cardEl) {
        cardEl.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 1, 1)';
        cardEl.style.opacity = '0';
        cardEl.style.transform = 'translateY(15px) scale(0.95)';
        
        setTimeout(() => {
            BO_CDA_SCHEDULE.splice(index, 1);
            showToast("Lecture successfully cancelled.", "success");
            renderWeeklyStrip();
            renderScheduleGrid(window.selectedScheduleDay);
        }, 300);
    } else {
        BO_CDA_SCHEDULE.splice(index, 1);
        showToast("Lecture successfully cancelled.", "success");
        renderWeeklyStrip();
        renderScheduleGrid(window.selectedScheduleDay);
    }
}

// Class Active Now shortcut -> Course Workspace -> Live simulator stream
function startClassFromSchedule(courseId) {
    switchTab('courses');
    openCourseWorkspace(courseId);
    triggerStartClassSimulation();
}

// Preparation shortcut -> Course Workspace -> opens relevant creator dialog
function prepareCourseMaterial(courseId, actionType) {
    switchTab('courses');
    openCourseWorkspace(courseId);
    
    setTimeout(() => {
        if (actionType === 'quiz') {
            openCreateQuizModal();
        } else if (actionType === 'assignment') {
            openCreateAssignmentModal();
        }
    }, 150); // slight buffer for workspace fade animation
}

// ================================================================
//    ACADEMIX - DIRECTORY VIEW SWITCHER & STUDENT CARD RENDERER
// ================================================================

// Toggle between Card Grid and Detailed Table view
function toggleStudentDirectoryView(viewType) {
    window.activeStudentDirectoryView = viewType;
    
    const gridContainer = document.getElementById('students-grid-container');
    const tableContainer = document.getElementById('students-table-container');
    
    const btnGrid = document.getElementById('btn-student-grid');
    const btnTable = document.getElementById('btn-student-table');
    
    if (viewType === 'table') {
        if (btnGrid) {
            btnGrid.classList.remove('active');
            btnGrid.style.background = 'transparent';
            btnGrid.style.color = '#475569';
            btnGrid.style.boxShadow = 'none';
        }
        if (btnTable) {
            btnTable.classList.add('active');
            btnTable.style.background = 'linear-gradient(135deg, #6366f1, #8b5cf6)';
            btnTable.style.color = '#ffffff';
            btnTable.style.boxShadow = '0 3px 8px rgba(99, 102, 241, 0.15)';
        }
        if (gridContainer) gridContainer.style.display = 'none';
        if (tableContainer) tableContainer.style.display = 'block';
    } else {
        if (btnTable) {
            btnTable.classList.remove('active');
            btnTable.style.background = 'transparent';
            btnTable.style.color = '#475569';
            btnTable.style.boxShadow = 'none';
        }
        if (btnGrid) {
            btnGrid.classList.add('active');
            btnGrid.style.background = 'linear-gradient(135deg, #6366f1, #8b5cf6)';
            btnGrid.style.color = '#ffffff';
            btnGrid.style.boxShadow = '0 3px 8px rgba(99, 102, 241, 0.15)';
        }
        if (tableContainer) tableContainer.style.display = 'none';
        if (gridContainer) gridContainer.style.display = 'block';
    }
}

// Render dynamic student cards in grid
function renderStudentsGrid(students) {
    const grid = document.getElementById('students-cards-grid');
    if (!grid) return;
    
    grid.innerHTML = '';
    
    if (students.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; color: #64748b; padding: 30px;">
                <i class="fa-solid fa-users-slash" style="font-size: 28px; margin-bottom: 8px; display: block;"></i>
                No student records found matching filters.
            </div>
        `;
        return;
    }
    
    students.forEach((student, idx) => {
        // Calculate aggregate percentage
        const marksValues = Object.values(student.marks);
        const totalSubjects = marksValues.length;
        const obtainedSum = marksValues.reduce((sum, score) => sum + score, 0);
        const average = totalSubjects > 0 ? (obtainedSum / totalSubjects) : 0;
        
        // Passing conditions
        const isPass = average >= 40 && marksValues.every(score => score >= 33);
        const statusBadgeClass = isPass ? 'pass' : 'fail';
        const statusLabel = isPass ? 'Pass' : 'Fail';
        
        // Initials & avatar gradient
        const nameParts = student.name.trim().split(/\s+/);
        const initials = nameParts.length > 1 
            ? (nameParts[0].charAt(0) + nameParts[nameParts.length - 1].charAt(0)).toUpperCase()
            : nameParts[0].charAt(0).toUpperCase();
            
        const gradIndex = idx % 5;
        
        // Subject breakdown
        let breakdownHTML = '';
        for (const [subject, score] of Object.entries(student.marks)) {
            // Excellent (>=80), Average (>=40), Struggling (<40)
            let cat = 'average';
            if (score >= 80) cat = 'excellent';
            else if (score < 40) cat = 'struggling';
            
            // Map common subject names to short forms for badges
            let shortSub = subject;
            if (subject.toLowerCase().includes('python') || subject.toLowerCase().includes('programming')) shortSub = 'Python';
            else if (subject.toLowerCase().includes('numerical')) shortSub = 'Numerical';
            else if (subject.toLowerCase().includes('machine')) shortSub = 'ML';
            else if (subject.toLowerCase().includes('data analytics') || subject.toLowerCase().includes('big data')) shortSub = 'BigData';
            
            breakdownHTML += `
                <div class="student-subject-badge ${cat}">
                    <span class="sub-name">${shortSub}:</span>
                    <span class="sub-score">${score}</span>
                </div>
            `;
        }
        
        // SVG math for radius 19, circumference 119.38
        const circ = 119.38;
        const offset = circ - (circ * average) / 100;
        
        // Color based on score
        let ringColor = '#ef4444'; // Struggling
        if (average >= 80) ringColor = '#10b981'; // Excellent
        else if (average >= 60) ringColor = '#6366f1'; // Good
        else if (average >= 40) ringColor = '#f59e0b'; // Satisfactory
        
        const card = document.createElement('div');
        card.className = 'student-card';
        card.innerHTML = `
            <div class="student-card-header">
                <div class="student-card-avatar avatar-grad-${gradIndex}">${initials}</div>
                <div class="student-card-details">
                    <h4 class="student-card-name" title="${student.name}">${student.name}</h4>
                    <div class="student-card-meta">
                        <span>Roll: <strong>${student.roll_number}</strong></span>
                        <span>Â·</span>
                        <span class="badge info" style="background: rgba(99, 102, 241, 0.08); color: #6366f1; font-weight: 700; padding: 2px 6px; border-radius: 6px;">${student.class_name}</span>
                    </div>
                </div>
                <div class="student-card-score-progress">
                    <svg class="student-score-ring-svg" width="48" height="48" viewBox="0 0 48 48">
                        <circle cx="24" cy="24" r="19" stroke="rgba(0, 0, 0, 0.04)" stroke-width="4" fill="transparent"/>
                        <circle cx="24" cy="24" r="19" stroke="${ringColor}" stroke-width="4" fill="transparent" 
                                stroke-dasharray="${circ}" stroke-dashoffset="${offset}" stroke-linecap="round"/>
                    </svg>
                    <span class="student-score-percent">${average.toFixed(0)}%</span>
                </div>
            </div>
            
            <div class="student-card-body">
                <div class="student-card-label">Subject Wise Breakdown</div>
                <div class="student-subject-breakdown">
                    ${breakdownHTML || '<span style="font-size:12px; color:#64748b; font-style:italic;">No registered subjects</span>'}
                </div>
            </div>
            
            <div class="student-card-footer">
                <span class="student-status-badge ${statusBadgeClass}">${statusLabel}</span>
                <div class="student-card-actions">
                    <button class="btn-icon edit" onclick="openEditMarksModal('${student.roll_number}')" title="Edit Marks" style="background: rgba(99, 102, 241, 0.08); color: #6366f1; border: none; border-radius: 8px; width: 32px; height: 32px; cursor: pointer;">
                        <i class="fa-solid fa-pen-to-square"></i>
                    </button>
                    <button class="btn-icon delete" onclick="deleteStudent('${student.roll_number}')" title="Delete Student" style="background: rgba(239, 68, 68, 0.08); color: #ef4444; border: none; border-radius: 8px; width: 32px; height: 32px; cursor: pointer;">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });
}

// ================================================================
//    ACADEMIX - MONTHLY CALENDAR CONTROLLERS
// ================================================================

// Toggle between Week view and Month view panels
function toggleScheduleView(viewType) {
    window.activeScheduleView = viewType;
    
    const btnWeek = document.getElementById('btn-view-week');
    const btnMonth = document.getElementById('btn-view-month');
    const weekStrip = document.getElementById('schedule-weekly-strip');
    const monthCalendar = document.getElementById('schedule-monthly-calendar-container');
    
    if (viewType === 'month') {
        if (btnWeek) {
            btnWeek.classList.remove('active');
            btnWeek.style.background = 'transparent';
            btnWeek.style.color = '#475569';
            btnWeek.style.boxShadow = 'none';
        }
        if (btnMonth) {
            btnMonth.classList.add('active');
            btnMonth.style.background = 'linear-gradient(135deg, #6366f1, #8b5cf6)';
            btnMonth.style.color = '#ffffff';
            btnMonth.style.boxShadow = '0 3px 8px rgba(99, 102, 241, 0.15)';
        }
        if (weekStrip) weekStrip.style.display = 'none';
        if (monthCalendar) monthCalendar.style.display = 'block';
        
        renderMonthlyCalendar();
        
        const weekdayName = getWeekdayName(window.selectedCalendarDate);
        renderScheduleGrid(weekdayName);
    } else {
        if (btnMonth) {
            btnMonth.classList.remove('active');
            btnMonth.style.background = 'transparent';
            btnMonth.style.color = '#475569';
            btnMonth.style.boxShadow = 'none';
        }
        if (btnWeek) {
            btnWeek.classList.add('active');
            btnWeek.style.background = 'linear-gradient(135deg, #6366f1, #8b5cf6)';
            btnWeek.style.color = '#ffffff';
            btnWeek.style.boxShadow = '0 3px 8px rgba(99, 102, 241, 0.15)';
        }
        if (monthCalendar) monthCalendar.style.display = 'none';
        if (weekStrip) weekStrip.style.display = 'flex';
        
        renderWeeklyStrip();
        renderScheduleGrid(window.selectedScheduleDay);
    }
}

// Utility to resolve Date weekday string name
function getWeekdayName(dateObj) {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return days[dateObj.getDay()];
}

// Render dynamic 35-42 days grid for monthly view with dot indicators and empty-state sad emojis
function renderMonthlyCalendar() {
    const titleEl = document.getElementById('calendar-month-title');
    const daysGrid = document.getElementById('calendar-days-grid');
    if (!daysGrid) return;
    
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    if (titleEl) {
        titleEl.textContent = `${months[window.currentCalendarMonth]} ${window.currentCalendarYear}`;
    }
    
    daysGrid.innerHTML = '';
    
    const firstDayOfMonth = new Date(window.currentCalendarYear, window.currentCalendarMonth, 1).getDay();
    const daysInMonth = new Date(window.currentCalendarYear, window.currentCalendarMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(window.currentCalendarYear, window.currentCalendarMonth, 0).getDate();
    
    // 1. Previous month padding cells
    for (let i = firstDayOfMonth - 1; i >= 0; i--) {
        const prevDateNum = daysInPrevMonth - i;
        const cell = document.createElement('div');
        cell.className = 'calendar-day-cell other-month';
        cell.innerHTML = `
            <span class="calendar-day-number">${prevDateNum}</span>
            <div class="calendar-dots-container"></div>
        `;
        daysGrid.appendChild(cell);
    }
    
    // 2. Current active month days
    const today = new Date();
    for (let d = 1; d <= daysInMonth; d++) {
        const cellDateObj = new Date(window.currentCalendarYear, window.currentCalendarMonth, d);
        const weekdayName = getWeekdayName(cellDateObj);
        
        const cell = document.createElement('div');
        cell.className = 'calendar-day-cell';
        
        // Match today
        const isToday = today.getDate() === d && today.getMonth() === window.currentCalendarMonth && today.getFullYear() === window.currentCalendarYear;
        if (isToday) {
            cell.classList.add('active-today');
        }
        
        // Match selected date
        const isSelected = window.selectedCalendarDate.getDate() === d && window.selectedCalendarDate.getMonth() === window.currentCalendarMonth && window.selectedCalendarDate.getFullYear() === window.currentCalendarYear;
        if (isSelected) {
            cell.classList.add('selected');
        }
        
        cell.onclick = () => selectCalendarDate(cellDateObj);
        
        // Retrieve scheduled lectures on this weekday
        const dayClasses = BO_CDA_SCHEDULE.filter(s => s.day === weekdayName);
        let dotsHTML = '';
        if (dayClasses.length > 0) {
            dotsHTML = dayClasses.map(item => {
                const course = BO_CDA_COURSES.find(c => c.id === item.courseId);
                const theme = course ? getCourseTheme(course.pattern) : 'blue';
                return `<span class="calendar-course-dot ${theme}"></span>`;
            }).join('');
        } else {
            // USER REQUEST: "aur jis date p nhi h uss date p sad ka emoji aaye"
            // If no classes are scheduled for this day, render a sad face emoji
            dotsHTML = `<span class="sad-emoji-calendar" style="font-size: 13px; line-height: 1; filter: grayscale(0.2); animation: fadeInTab 0.3s ease;" title="No lectures scheduled today">ðŸ˜¢</span>`;
        }
        
        cell.innerHTML = `
            <span class="calendar-day-number">${d}</span>
            <div class="calendar-dots-container" style="display: flex; gap: 4px; flex-wrap: wrap; margin-top: auto; padding-top: 4px; align-items: center; justify-content: flex-start; height: 18px;">
                ${dotsHTML}
            </div>
        `;
        daysGrid.appendChild(cell);
    }
    
    // 3. Next month padding cells to complete perfect grid alignment
    const totalCellsSoFar = firstDayOfMonth + daysInMonth;
    const remainingCells = (7 - (totalCellsSoFar % 7)) % 7;
    for (let i = 1; i <= remainingCells; i++) {
        const cell = document.createElement('div');
        cell.className = 'calendar-day-cell other-month';
        cell.innerHTML = `
            <span class="calendar-day-number">${i}</span>
            <div class="calendar-dots-container"></div>
        `;
        daysGrid.appendChild(cell);
    }
}

// Shift months backwards or forwards
function navigateCalendarMonth(dir) {
    window.currentCalendarMonth += dir;
    if (window.currentCalendarMonth > 11) {
        window.currentCalendarMonth = 0;
        window.currentCalendarYear += 1;
    } else if (window.currentCalendarMonth < 0) {
        window.currentCalendarMonth = 11;
        window.currentCalendarYear -= 1;
    }
    renderMonthlyCalendar();
}

// Select active date from calendar grid to display daily lectures
function selectCalendarDate(dateObj) {
    window.selectedCalendarDate = dateObj;
    
    // Redraw cells to apply active state styles
    renderMonthlyCalendar();
    
    // Map weekday and fetch scheduled lectures
    const weekdayName = getWeekdayName(dateObj);
    renderScheduleGrid(weekdayName);
}

// ================================================================
//   ACADEMIX - MESSAGES WORKSPACE CONTROLLER
// ================================================================

window.activeMessageTab = 'direct'; // 'direct' or 'broadcast'
window.activeChatRoll = null; // roll_number of student currently opened
window.activeAnnouncementId = null; // ID of active announcement

let BO_CDA_MESSAGES = [];

let BO_CDA_ANNOUNCEMENTS = [];

// Switches between Direct Messages and Announcements tabs in Messages sidebar
function switchMessageTab(tabType) {
    window.activeMessageTab = tabType;
    
    // Toggle active classes on the buttons
    const btnDirect = document.getElementById('msg-tab-direct');
    const btnBroadcast = document.getElementById('msg-tab-broadcast');
    
    if (btnDirect && btnBroadcast) {
        if (tabType === 'direct') {
            btnDirect.classList.add('active');
            btnBroadcast.classList.remove('active');
        } else {
            btnDirect.classList.remove('active');
            btnBroadcast.classList.add('active');
        }
    }
    
    // Re-render workspace
    renderMessagesWorkspace();
}

// Render left sidebar list and active chat window inside Messages panel
function renderMessagesWorkspace() {
    const inboxList = document.getElementById('messages-inbox-list');
    const chatPane = document.getElementById('chat-conversation-window');
    
    if (!inboxList || !chatPane) return;
    
    // Switch composition button visibility
    const btnComposeDirect = document.getElementById('btn-compose-direct');
    const btnComposeBroadcast = document.getElementById('btn-compose-broadcast');
    
    if (window.activeMessageTab === 'direct') {
        if (btnComposeDirect) btnComposeDirect.style.display = 'flex';
        if (btnComposeBroadcast) btnComposeBroadcast.style.display = 'none';
        
        // Render Direct Chats List
        inboxList.innerHTML = '';
        if (BO_CDA_MESSAGES.length === 0) {
            inboxList.innerHTML = `
                <div style="text-align: center; color: #94a3b8; padding: 30px; font-weight: 600;">
                    <i class="fa-solid fa-comments" style="font-size: 24px; margin-bottom: 8px; display: block; color: #cbd5e1;"></i>
                    No message history.
                </div>
            `;
        } else {
            BO_CDA_MESSAGES.forEach(msg => {
                const lastMsgObj = msg.history[msg.history.length - 1];
                const lastSnippet = lastMsgObj ? lastMsgObj.text : 'Start a conversation';
                const lastTime = lastMsgObj ? lastMsgObj.time : '';
                
                const initials = msg.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
                const isActive = msg.roll === window.activeChatRoll;
                
                const item = document.createElement('div');
                item.className = `inbox-list-item ${isActive ? 'active' : ''}`;
                item.onclick = () => selectConversation(msg.roll);
                
                item.innerHTML = `
                    <div class="inbox-item-avatar avatar-grad-${msg.avatarGrad}">${initials}</div>
                    <div class="inbox-item-details">
                        <div class="inbox-item-name-row">
                            <span class="inbox-item-name">${msg.name}</span>
                            <span class="inbox-item-time">${lastTime}</span>
                        </div>
                        <div class="inbox-item-snippet-row">
                            <span class="inbox-item-snippet">${lastSnippet}</span>
                            ${msg.unread > 0 ? `<span class="inbox-unread-count">${msg.unread}</span>` : ''}
                        </div>
                    </div>
                `;
                inboxList.appendChild(item);
            });
        }
        
        // Display selected direct conversation or empty state on the right
        if (window.activeChatRoll) {
            selectConversation(window.activeChatRoll, false);
        } else {
            chatPane.innerHTML = `
                <div class="chat-empty-state">
                    <i class="fa-solid fa-comments" style="font-size: 48px; color: #a5b4fc; margin-bottom: 15px;"></i>
                    <h4>No Active Chat</h4>
                    <p>Select a student direct conversation or start a new thread to begin messaging.</p>
                </div>
            `;
        }
        
    } else {
        // Broadcast Announcements Mode
        if (btnComposeDirect) btnComposeDirect.style.display = 'none';
        if (btnComposeBroadcast) btnComposeBroadcast.style.display = 'flex';
        
        // Render Broadcasts List
        inboxList.innerHTML = '';
        if (BO_CDA_ANNOUNCEMENTS.length === 0) {
            inboxList.innerHTML = `
                <div style="text-align: center; color: #94a3b8; padding: 30px; font-weight: 600;">
                    <i class="fa-solid fa-bullhorn" style="font-size: 24px; margin-bottom: 8px; display: block; color: #cbd5e1;"></i>
                    No announcements broadcasted.
                </div>
            `;
        } else {
            BO_CDA_ANNOUNCEMENTS.forEach(ann => {
                const isActive = ann.id === window.activeAnnouncementId;
                
                const item = document.createElement('div');
                item.className = `inbox-list-item ${isActive ? 'active' : ''}`;
                item.onclick = () => selectAnnouncement(ann.id);
                
                item.innerHTML = `
                    <div class="inbox-item-avatar avatar-grad-4"><i class="fa-solid fa-bullhorn" style="font-size: 14px; color: #ffffff;"></i></div>
                    <div class="inbox-item-details">
                        <div class="inbox-item-name-row">
                            <span class="inbox-item-name">${ann.title}</span>
                            <span class="inbox-item-time">${ann.time}</span>
                        </div>
                        <div class="inbox-item-snippet-row">
                            <span class="inbox-item-snippet">${ann.desc}</span>
                        </div>
                    </div>
                `;
                inboxList.appendChild(item);
            });
        }
        
        // Display selected announcement or empty state on the right
        if (window.activeAnnouncementId) {
            selectAnnouncement(window.activeAnnouncementId, false);
        } else {
            chatPane.innerHTML = `
                <div class="chat-empty-state">
                    <i class="fa-solid fa-bullhorn" style="font-size: 48px; color: #c084fc; margin-bottom: 15px;"></i>
                    <h4>No Active Broadcast</h4>
                    <p>Select a bulletin from the list or broadcast a new announcement to students.</p>
                </div>
            `;
        }
    }
}

// Select a direct conversation with a student and load history in the right pane
function selectConversation(roll, shouldRenderInbox = true) {
    window.activeChatRoll = roll;
    
    // Clear unread flag for this student
    const thread = BO_CDA_MESSAGES.find(m => m.roll === roll);
    if (!thread) return;
    
    thread.unread = 0;
    
    // Re-render inbox list to clear badge & highlight item
    if (shouldRenderInbox) {
        renderMessagesWorkspace();
    }
    
    const chatPane = document.getElementById('chat-conversation-window');
    if (!chatPane) return;
    
    const initials = thread.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    
    // Build Chat Interface
    chatPane.innerHTML = `
        <!-- Active Chat Header -->
        <div class="chat-pane-header">
            <div class="chat-header-avatar avatar-grad-${thread.avatarGrad}">${initials}</div>
            <div class="chat-header-details">
                <h4>${thread.name}</h4>
                <span>${thread.className} &bull; Active Now</span>
            </div>
        </div>
        
        <!-- Scrollable Message Bubble Thread -->
        <div class="chat-thread-container" id="chat-thread-container">
            ${thread.history.map(msg => `
                <div class="chat-bubble-row ${msg.sender}">
                    <div class="chat-bubble">
                        <p>${msg.text}</p>
                        <span class="bubble-time">${msg.time}</span>
                    </div>
                </div>
            `).join('')}
        </div>
        
        <!-- Reply Footer Dispatcher -->
        <form id="chat-reply-form" onsubmit="sendDirectReply(event)" class="chat-input-bar">
            <input type="text" id="chat-reply-input" placeholder="Type a message to ${thread.name}..." required autocomplete="off">
            <button type="submit" class="btn-chat-send" title="Send message">
                <i class="fa-solid fa-paper-plane"></i>
            </button>
        </form>
    `;
    
    // Instantly scroll message container to bottom
    const container = document.getElementById('chat-thread-container');
    if (container) {
        container.scrollTop = container.scrollHeight;
    }
}

// Select a broadcast announcement and load the details card in the right pane
function selectAnnouncement(id, shouldRenderInbox = true) {
    window.activeAnnouncementId = id;
    
    if (shouldRenderInbox) {
        renderMessagesWorkspace();
    }
    
    const ann = BO_CDA_ANNOUNCEMENTS.find(a => a.id === id);
    if (!ann) return;
    
    const chatPane = document.getElementById('chat-conversation-window');
    if (!chatPane) return;
    
    chatPane.innerHTML = `
        <!-- Announcement Header -->
        <div class="chat-pane-header">
            <div class="chat-header-avatar avatar-grad-4"><i class="fa-solid fa-bullhorn" style="font-size: 15px; color: #ffffff;"></i></div>
            <div class="chat-header-details">
                <h4>Announcement Bulletin</h4>
                <span>Target: ${ann.target} &bull; Sent ${ann.time}</span>
            </div>
        </div>
        
        <!-- Scrollable Announcement Card -->
        <div class="chat-thread-container" id="chat-thread-container" style="padding: 25px;">
            <div class="announcement-bubble-row">
                <div class="ann-bubble-meta-row">
                    <span class="ann-bubble-class-badge">${ann.target}</span>
                    <span class="ann-bubble-time">${ann.time}</span>
                </div>
                <h4 class="ann-bubble-title">${ann.title}</h4>
                <p class="ann-bubble-desc">${ann.desc}</p>
            </div>
        </div>
        
        <!-- One-way Bulletin Info Notice Footer -->
        <div class="chat-input-bar" style="background: rgba(255, 255, 255, 0.4); justify-content: center; height: 56px; align-items: center; border-top: 1.5px solid rgba(255, 255, 255, 0.5);">
            <span style="font-size: 12px; color: #8b5cf6; font-weight: 700; display: flex; align-items: center; gap: 6px;">
                <i class="fa-solid fa-circle-info"></i> Broadcast bulletin is a one-way notification channel. Replies are disabled.
            </span>
        </div>
    `;
    
    // Scroll container to bottom just in case
    const container = document.getElementById('chat-thread-container');
    if (container) {
        container.scrollTop = container.scrollHeight;
    }
}

// Send direct message reply from the teacher and schedule a simulated response
function sendDirectReply(event) {
    event.preventDefault();
    
    const input = document.getElementById('chat-reply-input');
    if (!input) return;
    
    const text = input.value.trim();
    if (!text) return;
    
    const thread = BO_CDA_MESSAGES.find(m => m.roll === window.activeChatRoll);
    if (!thread) return;
    
    // Generate formatted local time
    const now = new Date();
    let hours = now.getHours();
    let minutes = now.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    minutes = minutes < 10 ? '0' + minutes : minutes;
    const timeStr = `${hours}:${minutes} ${ampm}`;
    
    // Append Teacher reply
    thread.history.push({
        sender: 'teacher',
        text: text,
        time: timeStr
    });
    
    // Reset and refresh active conversation view
    input.value = '';
    selectConversation(window.activeChatRoll, true);
    
    // Simulate beautiful student reaction response
    setTimeout(() => {
        // Ensure student is still active chat when response comes
        if (window.activeChatRoll === thread.roll) {
            const studentReplies = [
                "Understood sir! Thank you so much for the update.",
                "Okay sir, I will keep that in mind.",
                "Thank you, sir! I will make sure to check the portal.",
                "Alright sir. I will submit the work as soon as possible.",
                "Thanks for the explanation, sir. That makes sense!"
            ];
            const randomReply = studentReplies[Math.floor(Math.random() * studentReplies.length)];
            
            thread.history.push({
                sender: 'student',
                text: randomReply,
                time: timeStr
            });
            
            selectConversation(thread.roll, true);
        }
    }, 1500);
}

// Modal handling routines
function openCreateMessageModal() {
    const modal = document.getElementById('modal-create-message');
    if (!modal) return;
    
    // Populate select field dynamically from the central student database directory
    const select = document.getElementById('msg-recipient');
    if (select) {
        select.innerHTML = '';
        if (cachedStudents.length === 0) {
            select.innerHTML = '<option value="" disabled selected>No students loaded in directory</option>';
        } else {
            cachedStudents.forEach(s => {
                const opt = document.createElement('option');
                opt.value = s.roll_number;
                opt.textContent = `ðŸŽ“ ${s.name} (${s.class_name}) [${s.roll_number}]`;
                select.appendChild(opt);
            });
        }
    }
    
    modal.classList.add('active');
}

function closeCreateMessageModal() {
    const modal = document.getElementById('modal-create-message');
    if (modal) {
        modal.classList.remove('active');
    }
}

function submitCreateMessage(event) {
    event.preventDefault();
    
    const roll = document.getElementById('msg-recipient').value;
    const text = document.getElementById('msg-body').value.trim();
    
    if (!roll || !text) return;
    
    const student = cachedStudents.find(s => s.roll_number === roll);
    const studentName = student ? student.name : 'Unknown Student';
    const className = student ? student.class_name : 'General Stream';
    
    // Check if conversation already exists
    let existingThread = BO_CDA_MESSAGES.find(m => m.roll === roll);
    
    if (existingThread) {
        existingThread.history.push({
            sender: 'teacher',
            text: text,
            time: 'Just now'
        });
    } else {
        // Create new direct thread
        const newThread = {
            roll: roll,
            name: studentName,
            className: className,
            avatarGrad: Math.floor(Math.random() * 5),
            unread: 0,
            history: [
                { sender: 'teacher', text: text, time: 'Just now' }
            ]
        };
        BO_CDA_MESSAGES.unshift(newThread);
    }
    
    // Cleanup form, close modal, and refocus Messages workspace view
    document.getElementById('create-message-form').reset();
    closeCreateMessageModal();
    
    window.activeMessageTab = 'direct';
    window.activeChatRoll = roll;
    
    switchMessageTab('direct');
    showToast(`Conversation started with ${studentName}!`, "success");
}

function openCreateAnnouncementModal() {
    const modal = document.getElementById('modal-create-announcement');
    if (modal) {
        modal.classList.add('active');
    }
}

function closeCreateAnnouncementModal() {
    const modal = document.getElementById('modal-create-announcement');
    if (modal) {
        modal.classList.remove('active');
    }
}

async function submitCreateAnnouncement(event) {
    event.preventDefault();
    
    const targetVal = document.getElementById('ann-target-class').value;
    const title = document.getElementById('ann-title').value.trim();
    const desc = document.getElementById('ann-desc').value.trim();
    
    if (!title || !desc) return;
    
    let targetText = 'All Sections';
    let targetSubjects = [];
    if (targetVal === 'Class 10-A') { targetText = 'Class 10-A'; targetSubjects = ['Mathematics','Science','English','Social Science','Hindi']; }
    if (targetVal === 'Class 12-B') { targetText = 'Class 12-B'; targetSubjects = ['Science','Social Science','Mathematics','English']; }
    
    const newAnn = {
        id: 'ann_' + Date.now(),
        title: title,
        desc: desc,
        target: targetText,
        time: 'Just now'
    };
    
    BO_CDA_ANNOUNCEMENTS.unshift(newAnn);

    // Persist to backend
    try {
        await fetch('/api/admin/announcements', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title: title,
                desc: desc,
                target: targetText,
                target_subjects: targetSubjects
            })
        });
    } catch(e) { /* non-blocking */ }
    
    // Cleanup
    document.getElementById('create-announcement-form').reset();
    closeCreateAnnouncementModal();
    
    window.activeMessageTab = 'broadcast';
    window.activeAnnouncementId = newAnn.id;
    
    switchMessageTab('broadcast');
    showToast('ðŸ“£ Announcement broadcasted â€” Students will see this immediately!', 'success');
}

// Mobile sidebar toggle
function toggleMobileSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    if (sidebar) sidebar.classList.toggle('mobile-active');
    if (overlay) overlay.classList.toggle('active');
}

// ==========================================
// EXAMS MODULE (with Question Builder)
// ==========================================

async function fetchExams() {
    try {
        const response = await fetch('/api/admin/exams');
        const data = await response.json();
        if (data.success) {
            renderExams(data.exams);
        }
    } catch (err) {
        console.error('Error fetching exams:', err);
    }
}

function renderExams(exams) {
    const tbody = document.getElementById('exams-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';
    
    if (!exams || exams.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 20px;">No exams found.</td></tr>`;
        return;
    }
    
    exams.forEach(ex => {
        const qCount = (ex.questions && ex.questions.length) ? ex.questions.length : 0;
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>
                <strong>${ex.title}</strong>
                <div style="font-size: 11px; color: #64748b; font-weight: 600; margin-top: 3px;">
                    <i class="fa-solid fa-circle-question" style="color: #f59e0b;"></i> ${qCount} Questions${ex.total_marks ? ` · ${ex.total_marks} Marks` : ''}
                </div>
            </td>
            <td>${ex.target_subject || 'General'}</td>
            <td><span class="badge" style="background:#e0f2fe; color:#0369a1;">${ex.target_class}</span></td>
            <td>${ex.duration_minutes} min</td>
            <td>
                <label class="switch" style="position:relative; display:inline-block; width:44px; height:24px;">
                    <input type="checkbox" ${ex.is_live ? 'checked' : ''} onchange="toggleExamLive('${ex.id}', this.checked)" style="opacity:0; width:0; height:0;">
                    <span class="slider round" style="position:absolute; cursor:pointer; top:0; left:0; right:0; bottom:0; background-color:#ccc; transition:.4s; border-radius:34px;">
                        <span style="position:absolute; content:''; height:18px; width:18px; left:3px; bottom:3px; background-color:white; transition:.4s; border-radius:50%; ${ex.is_live ? 'transform:translateX(20px);' : ''}"></span>
                    </span>
                </label>
                <span style="margin-left: 8px; font-weight: 600; font-size: 12px; color: ${ex.is_live ? '#10b981' : '#64748b'};">${ex.is_live ? 'LIVE' : 'LOCKED'}</span>
            </td>
        `;
        tbody.appendChild(tr);
        
        // Add basic CSS for the switch slider
        const slider = tr.querySelector('.slider');
        const input = tr.querySelector('input');
        input.addEventListener('change', (e) => {
            const span = slider.querySelector('span');
            if (e.target.checked) {
                slider.style.backgroundColor = '#10b981';
                span.style.transform = 'translateX(20px)';
                tr.querySelector('td:last-child > span').textContent = 'LIVE';
                tr.querySelector('td:last-child > span').style.color = '#10b981';
            } else {
                slider.style.backgroundColor = '#ccc';
                span.style.transform = 'translateX(0)';
                tr.querySelector('td:last-child > span').textContent = 'LOCKED';
                tr.querySelector('td:last-child > span').style.color = '#64748b';
            }
        });
        
        // initial color
        if (ex.is_live) slider.style.backgroundColor = '#10b981';
    });
}

async function toggleExamLive(examId, isLive) {
    try {
        const response = await fetch('/api/admin/exams/toggle_live', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ exam_id: examId, is_live: isLive })
        });
        const data = await response.json();
        if (data.success) {
            showToast(isLive ? 'Exam is now LIVE!' : 'Exam is LOCKED.', 'success');
        } else {
            showToast(data.message || 'Failed to toggle exam status.', 'error');
            fetchExams(); // Revert toggle visually
        }
    } catch (err) {
        console.error(err);
        showToast('Network error while toggling exam.', 'error');
        fetchExams();
    }
}

function openCreateExamModal() {
    document.getElementById('modal-create-exam').classList.add('active');
}

function closeCreateExamModal() {
    document.getElementById('modal-create-exam').classList.remove('active');
    document.getElementById('create-exam-form').reset();
    // Clear questions builder
    const builder = document.getElementById('exam-questions-list-builder');
    if (builder) {
        builder.innerHTML = `
            <div class="exam-builder-empty-state" style="text-align: center; color: #64748b; padding: 25px; font-size: 12.5px;">
                <i class="fa-solid fa-clipboard-question" style="font-size: 24px; margin-bottom: 8px; display: block; color: #fbbf24;"></i>
                No questions added yet.<br>Click below to start building your exam!
            </div>
        `;
    }
    updateExamQuestionsCount();
}

// --- EXAM QUESTION BUILDER FUNCTIONS ---

function addQuestionToExamBuilder() {
    const builder = document.getElementById('exam-questions-list-builder');
    if (!builder) return;
    
    // Clear empty state if present
    const emptyState = builder.querySelector('.exam-builder-empty-state');
    if (emptyState) emptyState.remove();
    
    const index = builder.querySelectorAll('.exam-builder-question-block').length + 1;
    const uniqueId = 'eq_' + Date.now() + '_' + index;
    
    const block = document.createElement('div');
    block.className = 'exam-builder-question-block';
    
    block.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
            <strong style="font-size: 12.5px; color: #d97706; display: flex; align-items: center; gap: 6px;">
                <i class="fa-solid fa-clipboard-question"></i> MCQ Question #${index}
            </strong>
            <a onclick="removeQuestionFromExamBuilder(this)" style="cursor: pointer; color: #ef4444; font-size: 13px; padding: 2px 4px; border-radius: 6px; transition: all 0.2s;" title="Remove this question">
                <i class="fa-solid fa-trash-can"></i>
            </a>
        </div>
        <input type="text" class="form-control eq-prompt" placeholder="Type the question (e.g., What is the SI unit of force?)" required>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            <div style="position: relative;">
                <span style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%); font-size: 11px; font-weight: 800; color: #f59e0b;">A</span>
                <input type="text" class="form-control eq-opt-a" placeholder="Option A" style="padding-left: 28px;" required>
            </div>
            <div style="position: relative;">
                <span style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%); font-size: 11px; font-weight: 800; color: #f59e0b;">B</span>
                <input type="text" class="form-control eq-opt-b" placeholder="Option B" style="padding-left: 28px;" required>
            </div>
            <div style="position: relative;">
                <span style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%); font-size: 11px; font-weight: 800; color: #f59e0b;">C</span>
                <input type="text" class="form-control eq-opt-c" placeholder="Option C" style="padding-left: 28px;" required>
            </div>
            <div style="position: relative;">
                <span style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%); font-size: 11px; font-weight: 800; color: #f59e0b;">D</span>
                <input type="text" class="form-control eq-opt-d" placeholder="Option D" style="padding-left: 28px;" required>
            </div>
        </div>
        <div style="display: flex; align-items: center; gap: 8px; margin-top: 2px;">
            <span style="font-size: 11px; font-weight: 700; color: #475569;">Correct Answer:</span>
            <label style="font-size: 12px; font-weight: 700; color: #334155; display: flex; align-items: center; gap: 3px; cursor: pointer;">
                <input type="radio" name="correct_${uniqueId}" value="0" checked style="accent-color: #f59e0b;"> A
            </label>
            <label style="font-size: 12px; font-weight: 700; color: #334155; display: flex; align-items: center; gap: 3px; cursor: pointer;">
                <input type="radio" name="correct_${uniqueId}" value="1" style="accent-color: #f59e0b;"> B
            </label>
            <label style="font-size: 12px; font-weight: 700; color: #334155; display: flex; align-items: center; gap: 3px; cursor: pointer;">
                <input type="radio" name="correct_${uniqueId}" value="2" style="accent-color: #f59e0b;"> C
            </label>
            <label style="font-size: 12px; font-weight: 700; color: #334155; display: flex; align-items: center; gap: 3px; cursor: pointer;">
                <input type="radio" name="correct_${uniqueId}" value="3" style="accent-color: #f59e0b;"> D
            </label>
        </div>
    `;
    builder.appendChild(block);
    
    // Scroll to new question
    block.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    
    // Focus on the prompt input
    const promptInput = block.querySelector('.eq-prompt');
    if (promptInput) setTimeout(() => promptInput.focus(), 100);
    
    updateExamQuestionsCount();
}

function removeQuestionFromExamBuilder(btn) {
    const block = btn.closest('.exam-builder-question-block');
    if (!block) return;
    
    block.style.opacity = '0';
    block.style.transform = 'translateX(-20px)';
    block.style.transition = 'all 0.25s ease';
    
    setTimeout(() => {
        block.remove();
        
        const builder = document.getElementById('exam-questions-list-builder');
        if (!builder) return;
        
        const blocks = builder.querySelectorAll('.exam-builder-question-block');
        if (blocks.length === 0) {
            builder.innerHTML = `
                <div class="exam-builder-empty-state" style="text-align: center; color: #64748b; padding: 25px; font-size: 12.5px;">
                    <i class="fa-solid fa-clipboard-question" style="font-size: 24px; margin-bottom: 8px; display: block; color: #fbbf24;"></i>
                    No questions added yet.<br>Click below to start building your exam!
                </div>
            `;
        } else {
            // Re-index question numbers
            blocks.forEach((child, idx) => {
                const label = child.querySelector('strong');
                if (label) label.innerHTML = `<i class="fa-solid fa-clipboard-question"></i> MCQ Question #${idx + 1}`;
            });
        }
        
        updateExamQuestionsCount();
    }, 250);
}

function updateExamQuestionsCount() {
    const builder = document.getElementById('exam-questions-list-builder');
    const badge = document.getElementById('exam-questions-count-badge');
    if (!badge) return;
    
    if (builder) {
        const count = builder.querySelectorAll('.exam-builder-question-block').length;
        badge.textContent = count;
    } else {
        badge.textContent = '0';
    }
}

// --- EXAM FORM SUBMISSION ---
document.addEventListener('DOMContentLoaded', () => {
    const examForm = document.getElementById('create-exam-form');
    if (examForm) {
        examForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            // Collect questions from builder
            const builder = document.getElementById('exam-questions-list-builder');
            const blocks = builder ? builder.querySelectorAll('.exam-builder-question-block') : [];
            
            if (blocks.length === 0) {
                showToast('Please add at least one MCQ question to the exam!', 'error');
                return;
            }
            
            const questions = [];
            let hasError = false;
            
            blocks.forEach((block, idx) => {
                const prompt = block.querySelector('.eq-prompt')?.value?.trim();
                const optA = block.querySelector('.eq-opt-a')?.value?.trim();
                const optB = block.querySelector('.eq-opt-b')?.value?.trim();
                const optC = block.querySelector('.eq-opt-c')?.value?.trim();
                const optD = block.querySelector('.eq-opt-d')?.value?.trim();
                
                if (!prompt || !optA || !optB || !optC || !optD) {
                    showToast(`Question #${idx + 1} is incomplete. Fill all fields.`, 'error');
                    hasError = true;
                    return;
                }
                
                // Find selected correct answer radio
                const radios = block.querySelectorAll('input[type="radio"]');
                let correctIndex = 0;
                radios.forEach(r => {
                    if (r.checked) correctIndex = parseInt(r.value);
                });
                
                questions.push({
                    prompt: prompt,
                    options: [optA, optB, optC, optD],
                    correct: correctIndex
                });
            });
            
            if (hasError) return;
            
            const payload = {
                title: document.getElementById('exam-title').value,
                target_class: document.getElementById('exam-target-class').value,
                target_subject: document.getElementById('exam-target-subject').value,
                duration_minutes: document.getElementById('exam-duration').value,
                total_marks: document.getElementById('exam-total-marks').value,
                is_live: document.getElementById('exam-is-live').checked,
                questions: questions
            };
            
            try {
                const response = await fetch('/api/admin/exams', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const data = await response.json();
                if (data.success) {
                    showToast(`Exam "${payload.title}" created with ${questions.length} questions! 📝`, 'success');
                    closeCreateExamModal();
                    fetchExams();
                } else {
                    showToast(data.message || 'Failed to create exam.', 'error');
                }
            } catch (err) {
                console.error(err);
                showToast('Network error.', 'error');
            }
        });
    }
});
