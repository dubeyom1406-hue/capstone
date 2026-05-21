/* 
================================================================
   STUDENT RESULT MANAGEMENT SYSTEM - STUDENT SCRIPTS
   Tab switching Â· Charts Â· Mosaic Â· Modals Â· Quotes
================================================================ 
*/

// â”€â”€ DOM Ready â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
document.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get('tab') || 'home';
    switchTab(tabParam);
    buildAllMosaics();

    // Trigger initial data sync
    syncStudentData();

    // Set up auto-polling background interval (every 15 seconds)
    setInterval(syncStudentData, 15000);

    // Sidebar Collapsible toggle handler
    const sidebar = document.querySelector('.sidebar');
    const sidebarToggle = document.querySelector('.sidebar-toggle');
    if (sidebar && sidebarToggle) {
        sidebarToggle.addEventListener('click', () => {
            sidebar.classList.toggle('collapsed');
        });
    }
});

// â”€â”€ Tab Switcher â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function switchTab(tab) {
    // hide all panels
    document.querySelectorAll('.dashboard-panel').forEach(p => p.classList.remove('active'));
    // clear all nav active states
    document.querySelectorAll('.sidebar-menu li').forEach(li => li.classList.remove('active'));

    document.getElementById('panel-' + tab).classList.add('active');
    const navEl = document.getElementById('nav-' + tab);
    if (navEl) navEl.classList.add('active');

    // Update welcome-text header
    const titleEl = document.getElementById('welcome-text');
    if (titleEl) {
        if (tab === 'home') titleEl.textContent = 'Student Dashboard';
        else if (tab === 'result') titleEl.textContent = 'Academic Transcript';
        else if (tab === 'course') titleEl.textContent = 'My Courses';
    }

    // Call syncStudentData so that switching tabs pulls the latest changes immediately
    syncStudentData(true);
}

// â”€â”€ Real-Time Dynamic Sync Engine â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
let isSyncing = false;
async function syncStudentData(isSilent = false) {
    if (isSyncing) return;
    isSyncing = true;

    const syncDot = document.getElementById('sync-dot');
    const syncText = document.getElementById('sync-text');

    if (!isSilent && syncDot && syncText) {
        syncDot.style.background = '#0284c7'; // Sky blue pulse
        syncText.textContent = 'Syncing...';
    }

    try {
        const response = await fetch('/api/student/data');
        if (!response.ok) {
            throw new Error('Connection failed or unauthorized');
        }
        const data = await response.json();
        
        if (typeof fetchStudentExams === 'function') {
            fetchStudentExams();
        }
        if (data.success && data.student) {
            const student = data.student;

            // 1. Update in-memory JS data structure
            studentMarksData.name = student.name;
            studentMarksData.subjects = Object.keys(student.marks);
            studentMarksData.marks = Object.values(student.marks);

            // Populate submitted sets
            submittedQuizIds.clear();
            if (student.submitted_quizzes) {
                Object.keys(student.submitted_quizzes).forEach(id => submittedQuizIds.add(id));
            }
            submittedAsgIds.clear();
            if (student.submitted_assignments) {
                Object.keys(student.submitted_assignments).forEach(id => submittedAsgIds.add(id));
            }

            // 2. Perform DOM data bindings
            // Top bar profile name initial & Avatar initial
            const initial = student.name ? student.name[0] : '';
            const topBarAvatar = document.getElementById('top-bar-avatar');
            if (topBarAvatar) topBarAvatar.textContent = initial;

            const welcomeAvatar = document.getElementById('hero-student-avatar');
            if (welcomeAvatar) welcomeAvatar.textContent = initial;

            const welcomeName = document.getElementById('hero-student-name');
            if (welcomeName) {
                const firstName = student.name.split(' ')[0];
                welcomeName.textContent = firstName;
            }

            const welcomeClassBadge = document.getElementById('hero-class-badge');
            if (welcomeClassBadge) {
                welcomeClassBadge.innerHTML = `<i class="fa-solid fa-school"></i> ${student.class_name} &nbsp;|&nbsp; Roll: <span id="hero-roll-number">${student.roll_number}</span>`;
            }

            // Calculations
            const marksList = Object.values(student.marks);
            const totalSubjects = marksList.length;
            const obtainedSum = marksList.reduce((a, b) => a + b, 0);
            const rawAvg = totalSubjects > 0 ? (obtainedSum / totalSubjects) : 0;
            const averageScore = Math.round(rawAvg * 10) / 10;
            const failCount = marksList.filter(m => m < 33).length;
            const status = (averageScore >= 40 && failCount === 0) ? 'PASS' : 'FAIL';
            const statusColor = status === 'PASS' ? '#10b981' : '#ef4444';
            const statusClass = status === 'PASS' ? 'success' : 'danger';

            // Home Stats Panel
            const statEnrolled = document.getElementById('home-stat-enrolled');
            if (statEnrolled) statEnrolled.textContent = totalSubjects;

            const statObtained = document.getElementById('home-stat-obtained');
            if (statObtained) statObtained.textContent = `${obtainedSum} / ${totalSubjects * 100}`;

            const statAverage = document.getElementById('home-stat-average');
            if (statAverage) statAverage.textContent = `${averageScore}%`;

            const statStatus = document.getElementById('home-stat-status');
            if (statStatus) {
                statStatus.textContent = status;
                statStatus.style.color = statusColor;
            }

            // Result Stats Panel
            const transcriptAvatar = document.getElementById('transcript-student-avatar');
            if (transcriptAvatar) transcriptAvatar.textContent = initial;

            const transcriptName = document.getElementById('transcript-student-name');
            if (transcriptName) transcriptName.textContent = student.name;

            const transcriptRoll = document.getElementById('transcript-student-roll');
            if (transcriptRoll) transcriptRoll.textContent = student.roll_number;

            const transcriptClass = document.getElementById('transcript-student-class');
            if (transcriptClass) transcriptClass.textContent = student.class_name;

            const transcriptEmail = document.getElementById('transcript-student-email');
            if (transcriptEmail) transcriptEmail.textContent = student.email;

            const resStatAggregate = document.getElementById('result-stat-aggregate');
            if (resStatAggregate) resStatAggregate.textContent = `${obtainedSum} / ${totalSubjects * 100}`;

            const resStatPercentage = document.getElementById('result-stat-percentage');
            if (resStatPercentage) resStatPercentage.textContent = `${averageScore}%`;

            const resStatStatus = document.getElementById('result-stat-status');
            if (resStatStatus) {
                resStatStatus.textContent = status;
                resStatStatus.className = `value ${statusClass}`;
            }

            const resBadgeStatus = document.getElementById('result-badge-status');
            if (resBadgeStatus) {
                resBadgeStatus.textContent = `Result: ${status}`;
                resBadgeStatus.className = `badge ${statusClass}`;
            }

            // Subject wise table row updates
            Object.entries(student.marks).forEach(([subject, marks], index) => {
                const obtainedCell = document.querySelector(`.marks-obtained[data-subject="${subject}"]`);
                if (obtainedCell) {
                    obtainedCell.innerHTML = `<strong>${marks}</strong>`;
                }
                const statusCell = document.querySelector(`.marks-status[data-subject="${subject}"]`);
                if (statusCell) {
                    statusCell.innerHTML = marks >= 33 ? `<span class="badge success">Pass</span>` : `<span class="badge danger">Fail</span>`;
                }
            });

            // Total row in transcript table
            const totalMaxCell = document.getElementById('result-total-max');
            if (totalMaxCell) totalMaxCell.textContent = totalSubjects * 100;

            const totalObtainedCell = document.getElementById('result-total-obtained');
            if (totalObtainedCell) totalObtainedCell.textContent = obtainedSum;

            const totalStatusCell = document.getElementById('result-total-status');
            if (totalStatusCell) {
                totalStatusCell.textContent = status;
                totalStatusCell.className = `badge ${statusClass}`;
            }

            // Course Enrolled Count
            const courseEnrolledCount = document.getElementById('course-enrolled-count');
            if (courseEnrolledCount) {
                courseEnrolledCount.innerHTML = `<i class="fa-solid fa-layer-group"></i> ${totalSubjects} Courses Enrolled`;
            }

            // Individual Course Cards
            Object.entries(student.marks).forEach(([subject, marks]) => {
                const courseMarksPill = document.querySelector(`[data-course-marks-subject="${subject}"]`);
                if (courseMarksPill) {
                    courseMarksPill.innerHTML = `<i class="fa-solid fa-star"></i> ${marks}/100`;
                }
            });

            // â”€â”€ ANNOUNCEMENTS BOARD â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
            const anns = data.announcements || [];
            renderAnnouncementBoard(anns);

            // â”€â”€ QUIZZES & ASSIGNMENTS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
            window.allQuizzes = data.quizzes || [];
            window.allAssignments = data.assignments || [];
            
            if (window.currentSubjectFilter) {
                applyTaskFilter();
            } else {
                renderQuizList(window.allQuizzes);
                renderAssignmentList(window.allAssignments);
            }



            // Smoothly repaint active charts
            const activePanel = document.querySelector('.dashboard-panel.active');
            if (activePanel) {
                if (activePanel.id === 'panel-home') {
                    renderAttendanceBarChart();
                } else if (activePanel.id === 'panel-result') {
                    renderRadarChart();
                }
            }

            // Profile Modal Details
            const profileModal = document.getElementById('student-profile-modal');
            if (profileModal) {
                const profileAvatar = profileModal.querySelector('.student-avatar-lg');
                if (profileAvatar) profileAvatar.textContent = initial;

                const profileName = profileModal.querySelector('h3');
                if (profileName) profileName.textContent = student.name;

                const profileDetails = profileModal.querySelectorAll('strong');
                if (profileDetails.length >= 3) {
                    profileDetails[0].textContent = student.roll_number;
                    profileDetails[1].textContent = student.class_name;
                    profileDetails[2].textContent = student.email;
                }
            }

            // Reset sync status indicator to Green/Connected
            if (syncDot && syncText) {
                syncDot.style.background = '#10b981'; // Green
                syncText.textContent = 'Connected';
            }
        }
    } catch (err) {
        console.error('Real-time sync error:', err);
        if (syncDot && syncText) {
            syncDot.style.background = '#ef4444'; // Red
            syncText.textContent = 'Offline';
        }
    } finally {
        isSyncing = false;
    }
}

// â”€â”€ Mosaic Header Generator â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function buildAllMosaics() {
    document.querySelectorAll('.mosaic-grid').forEach(grid => {
        const c1 = grid.dataset.c1 || '#6366f1';
        const c2 = grid.dataset.c2 || '#7c3aed';
        const palette = buildPalette(c1, c2, 7);
        // create 40 cells (8 cols Ã— 5 rows)
        for (let i = 0; i < 40; i++) {
            const cell = document.createElement('div');
            cell.className = 'mosaic-cell';
            // randomly pick from palette with varied opacity
            const col = palette[Math.floor(Math.random() * palette.length)];
            const alpha = (0.45 + Math.random() * 0.55).toFixed(2);
            cell.style.background = hexToRgba(col, alpha);
            grid.appendChild(cell);
        }
    });
}

function buildPalette(hex1, hex2, steps) {
    // generate gradient steps between two hex colours
    const r1 = parseInt(hex1.slice(1,3),16), g1 = parseInt(hex1.slice(3,5),16), b1 = parseInt(hex1.slice(5,7),16);
    const r2 = parseInt(hex2.slice(1,3),16), g2 = parseInt(hex2.slice(3,5),16), b2 = parseInt(hex2.slice(5,7),16);
    const palette = [];
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const r = Math.round(r1 + (r2-r1)*t);
        const g = Math.round(g1 + (g2-g1)*t);
        const b = Math.round(b1 + (b2-b1)*t);
        palette.push(`#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`);
    }
    // also add a few lighter tints
    palette.push(lighten(hex1, 0.5));
    palette.push(lighten(hex2, 0.3));
    return palette;
}

function lighten(hex, amount) {
    const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
    const lr = Math.min(255, Math.round(r + (255-r)*amount));
    const lg = Math.min(255, Math.round(g + (255-g)*amount));
    const lb = Math.min(255, Math.round(b + (255-b)*amount));
    return `#${lr.toString(16).padStart(2,'0')}${lg.toString(16).padStart(2,'0')}${lb.toString(16).padStart(2,'0')}`;
}

function hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
    return `rgba(${r},${g},${b},${alpha})`;
}

// â”€â”€ Monthly Attendance Bar Chart â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function renderAttendanceBarChart() {
    const ctx = document.getElementById('attendanceBarChart');
    if (!ctx) return;

    // Destroy existing instance to re-run entrance animation upon reload
    if (window.attendanceChartInstance) {
        window.attendanceChartInstance.destroy();
    }

    window.attendanceChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar','Apr'],
            datasets: [
                {
                    label: 'Present',
                    data: [22,20,21,19,22,18,23,20,22,21],
                    backgroundColor: 'rgba(99, 102, 241, 0.75)',
                    borderRadius: 8, borderSkipped: false, barThickness: 20
                },
                {
                    label: 'Absent',
                    data: [2,4,3,5,2,6,1,4,2,3],
                    backgroundColor: 'rgba(99, 102, 241, 0.18)',
                    borderRadius: 8, borderSkipped: false, barThickness: 20
                }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            animation: {
                duration: 1200,
                easing: 'easeOutQuart'
            },
            interaction: { mode:'index', intersect:false },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(30,41,59,.95)',
                    titleFont: { family:'Outfit', size:13, weight:'bold' },
                    bodyFont:  { family:'Inter',  size:12 },
                    padding: 10, cornerRadius: 8, displayColors: true,
                    callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.parsed.y} days` }
                }
            },
            scales: {
                x: { grid:{ display:false }, ticks:{ color:'#64748b', font:{ family:'Inter', size:12 } } },
                y: {
                    beginAtZero:true, max:28, grid:{ color:'rgba(148,163,184,.1)' },
                    ticks:{ color:'#64748b', font:{ family:'Inter', size:11 }, stepSize:7 }
                }
            }
        }
    });
}

// â”€â”€ Radar Chart â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function renderRadarChart() {
    const ctx = document.getElementById('studentRadarChart');
    if (!ctx) return;

    // Destroy existing instance to re-run entrance animation upon reload
    if (window.radarChartInstance) {
        window.radarChartInstance.destroy();
    }

    const subjects = studentMarksData.subjects || [];
    const marks    = studentMarksData.marks    || [];
    const name     = studentMarksData.name     || 'Student';

    window.radarChartInstance = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: subjects,
            datasets: [{
                label: `${name}'s Scores`,
                data: marks,
                backgroundColor: 'rgba(99, 102, 241, 0.18)',
                borderColor: '#6366f1', borderWidth: 2.5,
                pointBackgroundColor: '#fff',
                pointBorderColor: '#6366f1', pointBorderWidth: 2,
                pointRadius: 4, pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            animation: {
                duration: 1200,
                easing: 'easeOutQuart'
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(30,41,59,.95)',
                    titleFont:{ family:'Outfit', size:13, weight:'bold' },
                    bodyFont: { family:'Inter',  size:12 },
                    padding:10, cornerRadius:8, displayColors:false
                }
            },
            scales: {
                r: {
                    min:0, max:100,
                    ticks: { stepSize:20, showLabelBackdrop:false, color:'#94a3b8', font:{ family:'Inter', size:10 } },
                    grid:        { color:'rgba(99, 102, 241, 0.12)' },
                    angleLines:  { color:'rgba(99, 102, 241, 0.12)' },
                    pointLabels: { color:'#1e293b', font:{ family:'Outfit', size:12, weight:'600' } }
                }
            }
        }
    });
}

// â”€â”€ Quote Rotator â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const QUOTES = [
    { text: '"Education is the most powerful weapon which you can use to change the world."', author: 'â€” Nelson Mandela' },
    { text: '"The beautiful thing about learning is that no one can take it away from you."', author: 'â€” B.B. King' },
    { text: '"Success is the sum of small efforts, repeated day in and day out."',           author: 'â€” Robert Collier' },
    { text: '"Believe you can and you\'re halfway there."',                                  author: 'â€” Theodore Roosevelt' },
    { text: '"Don\'t watch the clock; do what it does. Keep going."',                       author: 'â€” Sam Levenson' },
    { text: '"Push yourself, because no one else is going to do it for you."',              author: 'â€” Anonymous' },
    { text: '"Great things never come from comfort zones."',                                 author: 'â€” Roy T. Bennett' },
    { text: '"It always seems impossible until it is done."',                               author: 'â€” Nelson Mandela' }
];
let _qi = 0;
function rotateQuote() {
    _qi = (_qi + 1) % QUOTES.length;
    const el = document.getElementById('dailyQuote');
    const au = document.getElementById('quoteAuthor');
    if (!el || !au) return;
    el.style.opacity = au.style.opacity = '0';
    setTimeout(() => {
        el.textContent = QUOTES[_qi].text;
        au.textContent = QUOTES[_qi].author;
        el.style.transition = au.style.transition = 'opacity .4s';
        el.style.opacity = au.style.opacity = '1';
    }, 220);
}

// â”€â”€ Logout â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
async function handleStudentLogout() {
    try {
        const res  = await fetch('/api/student/logout', { method:'POST' });
        const data = await res.json();
        if (res.ok && data.success) window.location.href = '/student/auth?logout=success';
    } catch { window.location.href = '/student/auth'; }
}

// â”€â”€ Profile Modal â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function openStudentProfileModal()  { document.getElementById('student-profile-modal').classList.add('active'); }
function closeStudentProfileModal() { document.getElementById('student-profile-modal').classList.remove('active'); }

// â”€â”€ Class Detail Modal â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const SCHEDULE_DETAILS = {
    math: {
        title: "Mathematics",
        time: "8:00 AM â€“ 9:15 AM",
        teacher: "Dr. Amit Patel",
        room: "Room 204",
        topic: "Linear Algebra & Vector Calculus: Matrix Determinants",
        status: "Active",
        color: "#6366f1",
        icon: "fa-solid fa-calculator"
    },
    english: {
        title: "English Literature",
        time: "9:30 AM â€“ 10:45 AM",
        teacher: "Mrs. Priya Sen",
        room: "Room 108",
        topic: "Shakespearean Drama: Act III, Scene I of Hamlet",
        status: "Active",
        color: "#f59e0b",
        icon: "fa-solid fa-feather-pointed"
    },
    science: {
        title: "Science / Physics",
        time: "11:00 AM â€“ 12:15 PM",
        teacher: "Prof. Neha Sharma",
        room: "Physics Lab 3",
        topic: "Quantum Mechanics & Semiconductor Devices",
        status: "Active",
        color: "#10b981",
        icon: "fa-solid fa-flask-vial"
    },
    lunch: {
        title: "Lunch Break",
        time: "12:30 PM â€“ 1:45 PM",
        teacher: "School Canteen Team",
        room: "Main Cafeteria & Garden",
        topic: "Nutritious Lunch & Library Reading Hour",
        status: "Intermission",
        color: "#64748b",
        icon: "fa-solid fa-utensils"
    },
    social: {
        title: "Social Science",
        time: "2:00 PM â€“ 3:15 PM",
        teacher: "Mr. Raj Malhotra",
        room: "Room 302",
        topic: "The Industrial Revolution & Modern Civilisations",
        status: "Active",
        color: "#8b5cf6",
        icon: "fa-solid fa-globe"
    }
};

function openClassDetail(subjectKey) {
    const detail = SCHEDULE_DETAILS[subjectKey];
    if (!detail) return;
    
    document.getElementById('modal-class-accent').style.background = detail.color;
    
    const iconEl = document.getElementById('modal-class-icon');
    iconEl.className = "";
    iconEl.innerHTML = `<i class="${detail.icon}"></i>`;
    iconEl.style.color = detail.color;
    iconEl.style.background = hexToRgba(detail.color, 0.08);
    
    document.getElementById('modal-class-title').textContent = detail.title;
    document.getElementById('modal-class-time').textContent = detail.time;
    document.getElementById('modal-class-time').style.color = detail.color;
    document.getElementById('modal-class-time').style.background = hexToRgba(detail.color, 0.08);
    
    document.getElementById('modal-class-teacher').textContent = detail.teacher;
    document.getElementById('modal-class-room').textContent = detail.room;
    document.getElementById('modal-class-topic').textContent = detail.topic;
    
    const statusEl = document.getElementById('modal-class-status');
    statusEl.textContent = detail.status;
    statusEl.className = "badge";
    if (detail.status === "Active") {
        statusEl.classList.add("success");
        statusEl.style.background = "rgba(16, 185, 129, 0.1)";
        statusEl.style.color = "#10b981";
    } else {
        statusEl.classList.add("info");
        statusEl.style.background = "rgba(100, 116, 139, 0.1)";
        statusEl.style.color = "#64748b";
    }
    
    document.getElementById('class-detail-modal').classList.add('active');
}

function closeClassDetailModal() {
    document.getElementById('class-detail-modal').classList.remove('active');
}

function simulatedJoin(event) {
    event.preventDefault();
    alert("ðŸ”— Simulated Action: Redirecting to Virtual Classroom Video Call...\nThis would open the live Google Meet or Zoom link for the scheduled class!");
}

// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
//   RENDER FUNCTIONS â€” ANNOUNCEMENTS / QUIZZES / ASSIGNMENTS
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

window.currentSubjectFilter = null;

// â”€â”€ Open a dedicated Subject Workspace â”€â”€
function openStudentCourseWorkspace(subject, color1, color2, code, icon, instructor, room) {
    window.currentSubjectFilter = subject;

    // Hide grid, show workspace
    const gridView = document.getElementById('student-courses-grid-view');
    const wsView = document.getElementById('student-course-workspace-view');
    if (gridView) gridView.style.display = 'none';
    if (wsView) {
        wsView.style.display = 'block';
        wsView.style.animation = 'fadeInUp 0.4s ease-out';
    }

    // Populate header banner
    const banner = document.getElementById('ws-subject-banner');
    if (banner) banner.style.background = `linear-gradient(135deg, ${color1}, ${color2})`;

    const bgIcon = document.getElementById('ws-subject-bg-icon');
    if (bgIcon) bgIcon.className = `fa-solid ${icon}`;

    const nameEl = document.getElementById('ws-subject-name');
    if (nameEl) nameEl.textContent = subject;

    const codeEl = document.getElementById('ws-subject-code');
    if (codeEl) codeEl.textContent = code;

    const instrAvatar = document.getElementById('ws-subject-instructor-avatar');
    if (instrAvatar) instrAvatar.textContent = instructor ? instructor[0] : '?';

    const instrName = document.getElementById('ws-subject-instructor-name');
    if (instrName) instrName.textContent = instructor;

    const roomEl = document.getElementById('ws-subject-room');
    if (roomEl) roomEl.textContent = room;

    // Filter quizzes & assignments for this subject
    const filteredQuizzes = (window.allQuizzes || []).filter(q => q.target_subject === subject);
    const filteredAssignments = (window.allAssignments || []).filter(a => a.target_subject === subject);

    // Render into workspace lists
    renderWorkspaceQuizzes(filteredQuizzes);
    renderWorkspaceAssignments(filteredAssignments);

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// â”€â”€ Close workspace and go back to grid â”€â”€
function closeStudentCourseWorkspace() {
    window.currentSubjectFilter = null;

    const gridView = document.getElementById('student-courses-grid-view');
    const wsView = document.getElementById('student-course-workspace-view');
    if (wsView) wsView.style.display = 'none';
    if (gridView) {
        gridView.style.display = 'block';
        gridView.style.animation = 'fadeInUp 0.3s ease-out';
    }
}

// â”€â”€ Render quizzes inside the workspace â”€â”€
function renderWorkspaceQuizzes(quizzes) {
    const list = document.getElementById('ws-quizzes-list');
    const countEl = document.getElementById('ws-quiz-count');
    if (!list) return;
    if (countEl) countEl.textContent = quizzes.length;

    if (quizzes.length === 0) {
        list.innerHTML = `<div class="tasks-empty">
            <i class="fa-solid fa-hourglass" style="font-size:22px;opacity:0.25;display:block;margin-bottom:8px;"></i>
            No quizzes for this subject
        </div>`;
        return;
    }

    list.innerHTML = quizzes.map(q => {
        const alreadyDone = submittedQuizIds.has(q.id);
        const qCount = q.questions || 0;
        
        return `<div class="task-item-card" style="border-left:3px solid #8b5cf6; margin-bottom:10px; padding:14px; background:rgba(139,92,246,0.04); border-radius:12px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <strong style="font-size:14px;color:var(--text-main);">${q.title}</strong>
                ${alreadyDone ? '<span style="font-size:11px;font-weight:700;color:#10b981;"><i class="fa-solid fa-check-circle"></i> Done</span>' : `<span style="font-size:11px;font-weight:700;color:#f59e0b;">${qCount} Qs</span>`}
            </div>
            <div style="font-size:12px;color:var(--text-muted);"><i class="fa-regular fa-clock"></i> ${q.timeLimit} min &nbsp;Â·&nbsp; ${q.description || 'Quiz by your teacher'}</div>
            ${!alreadyDone ? `<button onclick="window.location.href='/student/quiz/${q.id}'" style="margin-top:8px;background:linear-gradient(135deg,#8b5cf6,#6366f1);color:white;border:none;padding:6px 16px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;"><i class="fa-solid fa-play"></i> Take Quiz</button>` : ''}
        </div>`;
    }).join('');
}

// â”€â”€ Render assignments inside the workspace â”€â”€
function renderWorkspaceAssignments(assignments) {
    const list = document.getElementById('ws-assignments-list');
    const countEl = document.getElementById('ws-assignment-count');
    if (!list) return;
    if (countEl) countEl.textContent = assignments.length;

    if (assignments.length === 0) {
        list.innerHTML = `<div class="tasks-empty">
            <i class="fa-solid fa-hourglass" style="font-size:22px;opacity:0.25;display:block;margin-bottom:8px;"></i>
            No assignments for this subject
        </div>`;
        return;
    }

    list.innerHTML = assignments.map(a => {
        const alreadyDone = submittedAsgIds.has(a.id);
        const deadlineStr = a.deadline ? new Date(a.deadline).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' }) : 'TBD';
        const isOverdue = a.deadline && new Date(a.deadline) < new Date() && !alreadyDone;
        return `<div class="task-item-card" style="border-left:3px solid #f59e0b; margin-bottom:10px; padding:14px; background:rgba(245,158,11,0.04); border-radius:12px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <strong style="font-size:14px;color:var(--text-main);">${a.title}</strong>
                ${alreadyDone ? '<span style="font-size:11px;font-weight:700;color:#10b981;"><i class="fa-solid fa-check-circle"></i> Submitted</span>' : isOverdue ? '<span style="font-size:11px;font-weight:700;color:#ef4444;">Overdue</span>' : '<span style="font-size:11px;font-weight:700;color:#f59e0b;">Pending</span>'}
            </div>
            <div style="font-size:12px;color:var(--text-muted);"><i class="fa-regular fa-calendar"></i> Due: ${deadlineStr} &nbsp;Â·&nbsp; <i class="fa-solid fa-star"></i> ${a.totalMarks} marks</div>
            ${a.description ? `<div style="font-size:12px;color:var(--text-muted);margin-top:4px;">${a.description}</div>` : ''}
            ${!alreadyDone ? `<button onclick="window.location.href='/student/assignment/${a.id}'" style="margin-top:8px;background:linear-gradient(135deg,#f59e0b,#d97706);color:white;border:none;padding:6px 16px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;"><i class="fa-solid fa-upload"></i> Submit</button>` : ''}
        </div>`;
    }).join('');
}

// Keep filterTasksBySubject as a no-op alias for safety (old references)
function filterTasksBySubject(subject) {
    openStudentCourseWorkspace(subject, '#6366f1', '#3b82f6', '', 'fa-book', '', '');
}

const ACCENT_COLORS = [
    { border: '#6366f1', bg: 'rgba(99,102,241,0.08)', text: '#6366f1' },
    { border: '#8b5cf6', bg: 'rgba(139,92,246,0.08)', text: '#8b5cf6' },
    { border: '#f59e0b', bg: 'rgba(245,158,11,0.08)',  text: '#d97706' },
    { border: '#3b82f6', bg: 'rgba(59,130,246,0.08)',  text: '#2563eb' },
    { border: '#ec4899', bg: 'rgba(236,72,153,0.08)',  text: '#db2777' }
];

function renderAnnouncementBoard(announcements) {
    const grid = document.getElementById('bulletins-grid');
    const badge = document.getElementById('bulletin-count-badge');
    const bellBtn = document.querySelector('.header-btn .fa-bell');
    if (!grid) return;

    const count = announcements.length;
    if (badge) badge.textContent = count;

    // Update bell notification badge
    const bellWrapper = bellBtn ? bellBtn.closest('.header-btn') : null;
    if (bellWrapper && count > 0) {
        bellWrapper.classList.add('notif-badge');
        bellWrapper.setAttribute('data-count', count);
        bellWrapper.title = `${count} announcement${count > 1 ? 's' : ''}`;
    }

    // Update live ticker with new broadcasts
    updateTickerWithAnnouncements(announcements);

    if (count === 0) {
        grid.innerHTML = `<div class="bulletins-empty">
            <i class="fa-solid fa-bell-slash" style="font-size:28px;opacity:0.3;display:block;margin-bottom:10px;"></i>
            No announcements yet. Your teacher's broadcasts will appear here.
        </div>`;
        return;
    }

    grid.innerHTML = announcements.map((ann, i) => {
        const accent = ACCENT_COLORS[i % ACCENT_COLORS.length];
        return `<div class="bulletin-card" style="border-left-color:${accent.border};" data-ann-id="${ann.id}">
            <span class="bulletin-tag" style="background:${accent.bg};color:${accent.text};">
                <i class="fa-solid fa-location-pin"></i> ${ann.target || 'All Sections'}
            </span>
            <div class="bulletin-title">${ann.title}</div>
            <div class="bulletin-desc">${ann.desc}</div>
            <div class="bulletin-time">
                <i class="fa-regular fa-clock"></i> ${ann.time || 'Recently'}
            </div>
        </div>`;
    }).join('');
}

function updateTickerWithAnnouncements(announcements) {
    const ticker = document.querySelector('.ticker-content');
    if (!ticker || announcements.length === 0) return;

    // Prepend teacher announcements to ticker (first 3 latest)
    const recent = announcements.slice(0, 3);
    const existingDynamic = ticker.querySelectorAll('.ticker-item-dynamic');
    existingDynamic.forEach(el => el.remove());

    recent.forEach(ann => {
        const span1 = document.createElement('span');
        span1.className = 'ticker-item ticker-item-dynamic';
        span1.innerHTML = `<i class="fa-solid fa-bullhorn" style="color:#6366f1;"></i> ${ann.title}`;
        const span2 = span1.cloneNode(true);
        ticker.insertBefore(span1, ticker.firstChild);
        ticker.appendChild(span2);
    });
}

// Submitted quiz IDs tracked client-side
const submittedQuizIds = new Set();
const submittedAsgIds  = new Set();

function renderQuizList(quizzes) {
    const list = document.getElementById('exam-quizzes-list');
    const label = document.getElementById('exam-quiz-count');
    if (!list) return;

    const count = quizzes.length;
    if (label) label.textContent = `${count} Active`;

    if (count === 0) {
        list.innerHTML = `<div class="tasks-empty"><i class="fa-solid fa-hourglass" style="font-size:24px;opacity:0.3;display:block;margin-bottom:8px;"></i>No active quizzes yet</div>`;
        return;
    }

    list.innerHTML = quizzes.map(q => {
        const done = submittedQuizIds.has(q.id);
        return `<div class="quiz-item">
            <div class="task-item-header">
                <div class="task-item-title">${q.title}</div>
                <span class="task-status-pill ${done ? 'pill-done' : 'pill-new'}">${done ? 'âœ“ Done' : 'New'}</span>
            </div>
            <div class="task-item-meta">
                <span class="task-meta-chip"><i class="fa-solid fa-circle-question"></i> ${q.questions} Qs</span>
                <span class="task-meta-chip"><i class="fa-regular fa-clock"></i> ${q.timeLimit} min</span>
                <span class="task-meta-chip"><i class="fa-solid fa-book-open"></i> ${q.course_code || 'General'}</span>
            </div>
            ${done
                ? `<button class="task-action-btn" disabled style="opacity:0.5;cursor:not-allowed;"><i class="fa-solid fa-check"></i> Completed</button>`
                : `<button class="task-action-btn primary-btn" onclick="window.location.href='/student/quiz/${q.id}'"><i class="fa-solid fa-play"></i> Take Quiz</button>`
            }
        </div>`;
    }).join('');
}

function renderAssignmentList(assignments) {
    const list = document.getElementById('exam-assignments-list');
    const label = document.getElementById('exam-assignment-count');
    if (!list) return;

    const count = assignments.length;
    if (label) label.textContent = `${count} Active`;

    if (count === 0) {
        list.innerHTML = `<div class="tasks-empty"><i class="fa-solid fa-hourglass" style="font-size:24px;opacity:0.3;display:block;margin-bottom:8px;"></i>No active assignments yet</div>`;
        return;
    }

    list.innerHTML = assignments.map(a => {
        const done = submittedAsgIds.has(a.id);
        const deadlineStr = a.deadline ? new Date(a.deadline).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' }) : 'TBD';
        const isOverdue = a.deadline && new Date(a.deadline) < new Date() && !done;
        return `<div class="assignment-item">
            <div class="task-item-header">
                <div class="task-item-title">${a.title}</div>
                <span class="task-status-pill ${done ? 'pill-done' : isOverdue ? 'pill-pending' : 'pill-new'}">${done ? 'âœ“ Submitted' : isOverdue ? 'Overdue' : 'Pending'}</span>
            </div>
            <div class="task-item-meta">
                <span class="task-meta-chip"><i class="fa-regular fa-calendar"></i> Due: ${deadlineStr}</span>
                <span class="task-meta-chip"><i class="fa-solid fa-star"></i> ${a.totalMarks} marks</span>
                <span class="task-meta-chip"><i class="fa-solid fa-book-open"></i> ${a.course_code || 'General'}</span>
            </div>
            ${done
                ? `<button class="task-action-btn" disabled style="opacity:0.5;cursor:not-allowed;"><i class="fa-solid fa-check"></i> Submitted</button>`
                : `<button class="task-action-btn primary-btn" onclick="window.location.href='/student/assignment/${a.id}'"><i class="fa-solid fa-upload"></i> Submit</button>`
            }
        </div>`;
    }).join('');
}


// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
//   QUIZ SIMULATOR ENGINE
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

const QUIZ_QUESTION_BANK = {
    'Computer Science': [
        { q: 'Which data structure uses LIFO ordering?',         opts: ['Queue','Stack','Heap','Graph'],    ans: 1 },
        { q: 'What is the time complexity of binary search?',    opts: ['O(n)','O(log n)','O(nÂ²)','O(1)'], ans: 1 },
        { q: 'Which keyword is used to define a class in Python?',opts: ['def','class','struct','object'],  ans: 1 },
        { q: 'What does OOP stand for?',                         opts: ['Object Oriented Programming','Open Oriented Protocol','Only One Program','Object Output Process'], ans: 0 },
        { q: 'Which is NOT a Python data type?',                 opts: ['list','tuple','char','dict'],       ans: 2 },
        { q: 'A linked list node contains:',                     opts: ['Only data','Only pointer','Data and pointer','Neither'], ans: 2 },
        { q: 'Recursion requires a _____ condition to terminate.',opts: ['looping','base','branch','exit'],  ans: 1 },
        { q: 'What is the output of 2**10 in Python?',           opts: ['20','1024','512','100'],            ans: 1 },
    ],
    'Mathematics': [
        { q: 'What is the derivative of sin(x)?',                opts: ['cos(x)','-cos(x)','tan(x)','-sin(x)'], ans: 0 },
        { q: 'The integral of 1/x is:',                          opts: ['x','ln|x|','1/xÂ²','xÂ²'],           ans: 1 },
        { q: 'What is the rank of a 3Ã—3 identity matrix?',       opts: ['0','1','2','3'],                   ans: 3 },
        { q: 'The Jacobi method is used to solve:',              opts: ['Differential equations','Linear systems','Integrals','Polynomials'], ans: 1 },
        { q: 'Floating point errors arise due to:',              opts: ['RAM overflow','Finite precision','Power failure','Rounding up always'], ans: 1 },
        { q: 'What is âˆš(-1) called?',                            opts: ['Real number','Imaginary unit','Undefined','Zero'], ans: 1 },
        { q: 'For AÂ·x = b, Gaussian elimination provides:',      opts: ['Eigenvalues','Solutions for x','Inverse of A','Determinant'], ans: 1 },
        { q: 'Convergence in Jacobi method requires:',           opts: ['Any matrix','Diagonal dominance','Symmetric matrix','Positive values'], ans: 1 },
    ],
    'default': [
        { q: 'Which planet is closest to the Sun?',              opts: ['Venus','Earth','Mercury','Mars'],  ans: 2 },
        { q: 'Water boils at ___ Â°C at standard pressure.',      opts: ['90','95','100','110'],              ans: 2 },
        { q: 'The atomic number of Carbon is:',                  opts: ['4','6','8','12'],                   ans: 1 },
        { q: 'Who discovered Penicillin?',                       opts: ['Curie','Fleming','Darwin','Newton'],ans: 1 },
        { q: 'The powerhouse of the cell is:',                   opts: ['Nucleus','Ribosome','Mitochondria','Golgi'], ans: 2 },
    ]
};

let activeQuizId = null;
let activeQuizSubject = '';
let quizQuestions = [];
let currentQIdx = 0;
let quizScore = 0;
let selectedAnswer = null;

function openQuizSimulator(quizId, title, numQ, timeLim, subject) {
    activeQuizId = quizId;
    activeQuizSubject = subject;
    const bank = QUIZ_QUESTION_BANK[subject] || QUIZ_QUESTION_BANK['default'];
    quizQuestions = shuffleArr([...bank]).slice(0, Math.min(numQ, bank.length));
    currentQIdx = 0;
    quizScore = 0;
    selectedAnswer = null;

    const inner = document.getElementById('quiz-sim-inner');
    inner.innerHTML = `
        <div class="quiz-sim-header">
            <h3><i class="fa-solid fa-circle-question" style="margin-right:8px;"></i>${title}</h3>
            <p>${quizQuestions.length} questions &nbsp;Â·&nbsp; ${timeLim} minutes</p>
            <div class="quiz-progress-bar"><div class="quiz-progress-fill" id="quiz-prog" style="width:0%"></div></div>
        </div>
        <div id="quiz-q-area"></div>
        <div style="display:flex;gap:10px;margin-top:16px;">
            <button id="quiz-next-btn" class="task-action-btn primary-btn" onclick="submitQuizAnswer()" style="flex:1;">
                <i class="fa-solid fa-arrow-right"></i> Next
            </button>
        </div>`;

    renderCurrentQuestion();
    document.getElementById('quiz-simulator-modal').classList.add('active');
}

function renderCurrentQuestion() {
    const q = quizQuestions[currentQIdx];
    if (!q) return;
    const total = quizQuestions.length;
    document.getElementById('quiz-prog').style.width = `${(currentQIdx / total) * 100}%`;
    selectedAnswer = null;

    const area = document.getElementById('quiz-q-area');
    area.innerHTML = `
        <div class="quiz-question-block">
            <div class="quiz-q-num">Question ${currentQIdx + 1} of ${total}</div>
            <div class="quiz-q-text">${q.q}</div>
            ${q.opts.map((opt, i) => `
                <div class="quiz-option" data-idx="${i}" onclick="selectQuizOption(this, ${i})">
                    <span style="font-weight:800;color:rgba(99,102,241,0.6);margin-right:8px;">${String.fromCharCode(65+i)}.</span>${opt}
                </div>
            `).join('')}
        </div>`;

    const btn = document.getElementById('quiz-next-btn');
    if (btn) btn.innerHTML = currentQIdx === quizQuestions.length - 1
        ? '<i class="fa-solid fa-flag-checkered"></i> Finish'
        : '<i class="fa-solid fa-arrow-right"></i> Next';
}

function selectQuizOption(el, idx) {
    document.querySelectorAll('#quiz-q-area .quiz-option').forEach(o => o.classList.remove('selected'));
    el.classList.add('selected');
    selectedAnswer = idx;
}

function submitQuizAnswer() {
    if (selectedAnswer === null) {
        showToast('Please select an answer first!', 'error');
        return;
    }
    const q = quizQuestions[currentQIdx];
    const opts = document.querySelectorAll('#quiz-q-area .quiz-option');
    opts.forEach((el, i) => {
        el.onclick = null;
        if (i === q.ans) el.classList.add('correct');
        else if (i === selectedAnswer && i !== q.ans) el.classList.add('wrong');
    });
    if (selectedAnswer === q.ans) quizScore++;

    setTimeout(() => {
        currentQIdx++;
        if (currentQIdx < quizQuestions.length) {
            renderCurrentQuestion();
        } else {
            showQuizResult();
        }
    }, 700);
}

function showQuizResult() {
    const pct = Math.round((quizScore / quizQuestions.length) * 100);
    const grade = pct >= 80 ? 'Excellent!' : pct >= 60 ? 'Good job!' : 'Keep practicing!';

    document.getElementById('quiz-prog').style.width = '100%';

    const area = document.getElementById('quiz-q-area');
    area.innerHTML = `
        <div class="quiz-result-panel">
            <div class="quiz-score-circle">
                <div class="score-pct">${pct}%</div>
                <div class="score-lbl">SCORE</div>
            </div>
            <h3 style="font-family:var(--font-heading);font-size:22px;font-weight:700;color:var(--text-main);margin-bottom:6px;">${grade}</h3>
            <p style="font-size:14px;color:var(--text-muted);margin-bottom:6px;">You got <strong>${quizScore}/${quizQuestions.length}</strong> correct.</p>
            ${pct >= 60 ? '<p style="font-size:13px;color:#10b981;font-weight:600;">ðŸŽ‰ Your performance score has been updated!</p>' : '<p style="font-size:13px;color:#f59e0b;font-weight:600;">ðŸ’¡ Review the chapter and try again.</p>'}
        </div>`;

    const btn = document.getElementById('quiz-next-btn');
    if (btn) btn.innerHTML = '<i class="fa-solid fa-check-double"></i> Close';
    if (btn) btn.onclick = closeQuizSimulator;

    // Mark quiz done
    submittedQuizIds.add(activeQuizId);
    showToast(`Quiz complete! You scored ${pct}%`, pct >= 60 ? 'success' : 'error');

    // If score good, bump marks slightly
    if (pct >= 60 && activeQuizSubject) {
        setTimeout(syncStudentData, 1200);
    }
}

function closeQuizSimulator() {
    document.getElementById('quiz-simulator-modal').classList.remove('active');
    // Refresh quiz list to mark as done
    syncStudentData(true);
}

function shuffleArr(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}


// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
//   ASSIGNMENT SUBMISSION ENGINE
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

let pendingAsgId = null;

function openAssignmentModal(asgId, title, deadline, marks) {
    pendingAsgId = asgId;
    const titleEl = document.getElementById('asg-modal-title');
    const metaEl  = document.getElementById('asg-modal-meta');
    if (titleEl) titleEl.textContent = title;
    if (metaEl)  metaEl.textContent  = `Deadline: ${deadline} Â· Total Marks: ${marks}`;

    // Reset state
    const submitBody = document.getElementById('asg-submit-body');
    const successBody= document.getElementById('asg-success-body');
    const filePreview= document.getElementById('asg-file-preview');
    const fileInput  = document.getElementById('asg-file-input');
    if (submitBody)  submitBody.style.display = 'block';
    if (successBody) successBody.style.display = 'none';
    if (filePreview) filePreview.style.display = 'none';
    if (fileInput)   fileInput.value = '';

    document.getElementById('assignment-submit-modal').classList.add('active');
}

function closeAssignmentModal() {
    document.getElementById('assignment-submit-modal').classList.remove('active');
    syncStudentData(true);
}

function triggerFileUpload() {
    document.getElementById('asg-file-input').click();
}

function onAsgFileSelected(input) {
    if (!input.files || !input.files[0]) return;
    const file = input.files[0];
    const preview = document.getElementById('asg-file-preview');
    const nameEl  = document.getElementById('asg-file-name');
    if (preview) { preview.style.display = 'flex'; }
    if (nameEl)  { nameEl.textContent = file.name; }
}

function clearAsgFile() {
    const preview = document.getElementById('asg-file-preview');
    const fileInput = document.getElementById('asg-file-input');
    if (preview)   preview.style.display = 'none';
    if (fileInput) fileInput.value = '';
}

function submitAssignment() {
    const submitBody  = document.getElementById('asg-submit-body');
    const successBody = document.getElementById('asg-success-body');
    const btn         = document.getElementById('asg-submit-btn');

    if (btn) {
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';
        btn.disabled = true;
    }

    setTimeout(() => {
        if (submitBody)  submitBody.style.display  = 'none';
        if (successBody) successBody.style.display = 'block';
        if (pendingAsgId) submittedAsgIds.add(pendingAsgId);
        showToast('âœ… Assignment submitted successfully!', 'success');
        syncStudentData(true);
    }, 1400);
}


// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
//   TOAST NOTIFICATION SYSTEM (student portal)
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.style.cssText = [
        'display:flex; align-items:center; gap:10px;',
        'background:rgba(255,255,255,0.92); border-radius:14px;',
        'padding:13px 18px; max-width:340px;',
        'box-shadow:0 8px 28px rgba(0,0,0,0.12);',
        'font-size:13.5px; font-weight:600;',
        'backdrop-filter:blur(16px);',
        'border:1px solid;',
        type === 'success'
            ? 'border-color:rgba(99,102,241,0.2); color:#6366f1;'
            : 'border-color:rgba(239,68,68,0.2); color:#b91c1c;',
        'opacity:0; transform:translateY(12px); transition:all .3s ease;'
    ].join('');

    const icon = type === 'success'
        ? '<i class="fa-solid fa-circle-check" style="color:#10b981;"></i>'
        : '<i class="fa-solid fa-circle-exclamation" style="color:#ef4444;"></i>';

    toast.innerHTML = `${icon}<span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => { toast.style.opacity = '1'; toast.style.transform = 'translateY(0)'; }, 30);
    setTimeout(() => {
        toast.style.opacity = '0'; toast.style.transform = 'translateY(8px)';
        setTimeout(() => toast.remove(), 350);
    }, 4000);
}

// Mobile sidebar toggle
function toggleMobileSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    if (sidebar) sidebar.classList.toggle('mobile-active');
    if (overlay) overlay.classList.toggle('active');
}

// ==========================================
// EXAMS MODULE (STUDENT)
// ==========================================

let activeExamId = null;
let tabSwitchCount = 0;
let mediaStream = null;

async function fetchStudentExams() {
    try {
        const response = await fetch('/api/student/data');
        const data = await response.json();
        
        const tbody = document.getElementById('student-exams-table-body');
        if (!tbody) return;
        tbody.innerHTML = '';
        
        if (!data.success || !data.exams || data.exams.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding: 20px;">No exams scheduled.</td></tr>`;
            return;
        }
        
        data.exams.forEach(ex => {
            // Only show if it matches target class (Assuming Student Class is hardcoded or matched here)
            // For now, we'll show all or check if it's Live
            const tr = document.createElement('tr');
            
            let actionBtn = `<button class="btn-primary" style="opacity: 0.5; cursor: not-allowed;" disabled>LOCKED</button>`;
            
            if (ex.is_live) {
                actionBtn = `<button class="btn-primary" onclick="startExam('${ex.id}', '${ex.title}', ${ex.duration_minutes})" style="background: linear-gradient(135deg, #10b981, #34d399); border:none; color:white; padding: 6px 12px; border-radius:6px; font-weight:600; cursor:pointer;">Start Exam</button>`;
            }

            tr.innerHTML = `
                <td><strong>${ex.title}</strong></td>
                <td>${ex.target_subject || 'General'}</td>
                <td>${ex.duration_minutes} min</td>
                <td>${actionBtn}</td>
            `;
            tbody.appendChild(tr);
        });
        
    } catch (err) {
        console.error('Error fetching student exams:', err);
    }
}

async function startExam(examId, title, durationMinutes) {
    // 1. Request Camera Access
    try {
        mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        const videoElement = document.getElementById('proctoring-video');
        if (videoElement) {
            videoElement.srcObject = mediaStream;
            videoElement.play();
        }
    } catch (err) {
        showToast('Camera access is required to start the exam.', 'error');
        return;
    }

    // 2. Setup State
    activeExamId = examId;
    tabSwitchCount = 0;
    document.getElementById('exam-warning-count').innerText = tabSwitchCount;
    
    // 3. UI Changes
    document.getElementById('panel-exams').style.display = 'none';
    document.getElementById('active-exam-container').style.display = 'block';
    document.getElementById('active-exam-title').innerText = title;
    
    // 4. Start Event Listeners for Proctoring
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    // 5. Setup Timer
    startExamTimer(durationMinutes);
}

function handleVisibilityChange() {
    if (document.hidden && activeExamId) {
        tabSwitchCount++;
        document.getElementById('exam-warning-count').innerText = tabSwitchCount;
        showToast(`Warning! Tab switch detected (${tabSwitchCount}/3)`, 'error');
        
        if (tabSwitchCount >= 3) {
            submitExam(true);
        }
    }
}

let examTimerInterval;
function startExamTimer(minutes) {
    let secondsLeft = minutes * 60;
    const timerEl = document.getElementById('active-exam-timer');
    
    clearInterval(examTimerInterval);
    examTimerInterval = setInterval(() => {
        secondsLeft--;
        if (secondsLeft <= 0) {
            clearInterval(examTimerInterval);
            submitExam(false);
            return;
        }
        const m = Math.floor(secondsLeft / 60).toString().padStart(2, '0');
        const s = (secondsLeft % 60).toString().padStart(2, '0');
        if (timerEl) timerEl.innerText = `${m}:${s}`;
    }, 1000);
}

function submitExam(force = false) {
    clearInterval(examTimerInterval);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    
    // Stop camera
    if (mediaStream) {
        mediaStream.getTracks().forEach(track => track.stop());
        mediaStream = null;
    }
    
    if (force) {
        showToast('Exam forcefully submitted due to violation.', 'error');
    } else {
        showToast('Exam submitted successfully!', 'success');
    }
    
    // Reset UI
    activeExamId = null;
    document.getElementById('active-exam-container').style.display = 'none';
    document.getElementById('panel-exams').style.display = 'block';
    
    fetchStudentExams();
}
