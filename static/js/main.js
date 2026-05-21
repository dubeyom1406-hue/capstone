/* 
================================================================
   STUDENT RESULT MANAGEMENT SYSTEM - LANDING CLIENT SCRIPT
   Interactions, Modal handling, and Search/Auth APIs
================================================================ 
*/

document.addEventListener('DOMContentLoaded', () => {
    // Header Scroll Effect
    const header = document.getElementById('main-header');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    // Admin Modal Elements
    const adminModal = document.getElementById('admin-login-modal');
    const navAdminLogin = document.getElementById('nav-admin-login');
    const heroAdminBtn = document.getElementById('hero-admin-btn');
    const modalCloseBtn = document.getElementById('modal-close-btn');

    // Open Modal Function
    const openModal = (e) => {
        e.preventDefault();
        adminModal.classList.add('active');
        document.getElementById('admin-username').focus();
    };

    // Close Modal Function
    const closeModal = () => {
        adminModal.classList.remove('active');
    };

    // Event Listeners for Modal
    if (navAdminLogin) navAdminLogin.addEventListener('click', openModal);
    if (heroAdminBtn) heroAdminBtn.addEventListener('click', openModal);
    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);

    // Close modal on background click
    adminModal.addEventListener('click', (e) => {
        if (e.target === adminModal) {
            closeModal();
        }
    });

    // Nav Link Scroll Smoothly to Hero section
    const navStudentTrigger = document.getElementById('nav-student-trigger');
    if (navStudentTrigger) {
        navStudentTrigger.addEventListener('click', (e) => {
            e.preventDefault();
            const portalSection = document.getElementById('portal-section');
            if (portalSection) {
                portalSection.scrollIntoView({ behavior: 'smooth' });
                document.getElementById('search-roll-number').focus();
            }
        });
    }

    // Check for direct URL error queries (Jinja redirects)
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('error') === 'invalid_roll') {
        showToast("Error loading profile. Invalid Roll Number.", "error");
    }
    if (urlParams.get('admin_error') === 'unauthorized') {
        showToast("Access Denied. Please log in first.", "error");
    }
});

// Toast Notification Manager
function showToast(message, type = "success") {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    // Icon selection based on type
    let icon = '<i class="fa-solid fa-circle-check"></i>';
    if (type === 'error') {
        icon = '<i class="fa-solid fa-circle-exclamation"></i>';
    } else if (type === 'warning') {
        icon = '<i class="fa-solid fa-triangle-exclamation"></i>';
    }

    toast.innerHTML = `${icon} <span>${message}</span>`;
    container.appendChild(toast);

    // Slide in
    setTimeout(() => {
        toast.classList.add('show');
    }, 50);

    // Auto dismiss
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 4000);
}

// Handle Student roll number lookups
async function handleStudentSearch(event) {
    event.preventDefault();
    const rollNumber = document.getElementById('search-roll-number').value.trim().toUpperCase();

    if (!rollNumber) {
        showToast("Please enter a valid Roll Number.", "error");
        return;
    }

    try {
        const response = await fetch(`/api/student/${rollNumber}`);
        const data = await response.json();

        if (response.ok && data.success) {
            showToast(`Profile found for ${data.student.name}! Redirecting...`, "success");
            setTimeout(() => {
                window.location.href = `/student/dashboard?roll_number=${rollNumber}`;
            }, 800);
        } else {
            showToast(data.message || "Student not found.", "error");
        }
    } catch (err) {
        showToast("Server connection error. Please try again.", "error");
    }
}

// Handle Admin Account Login Authentication
async function handleAdminLogin(event) {
    event.preventDefault();
    const usernameInput = document.getElementById('admin-username');
    const passwordInput = document.getElementById('admin-password');

    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();

    try {
        const response = await fetch('/api/admin/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });
        const data = await response.json();

        if (response.ok && data.success) {
            showToast("Authenticated successfully. Opening dashboard...", "success");
            setTimeout(() => {
                window.location.href = '/admin/dashboard';
            }, 800);
        } else {
            showToast(data.message || "Authentication failed.", "error");
            passwordInput.value = '';
            passwordInput.focus();
        }
    } catch (err) {
        showToast("Server connection error. Please try again.", "error");
    }
}
