/* 
================================================================
   STUDENT RESULT MANAGEMENT SYSTEM - STUDENT PORTAL AUTH SCRIPT
   Client-side sliding animation, registration and login handlers
================================================================ 
*/

document.addEventListener('DOMContentLoaded', () => {
    // Check parameters for errors (like Unauthorized redirect from backend)
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('error') === 'unauthorized') {
        showToast("Please log in as a student to access your dashboard.", "error");
    }
    if (urlParams.get('error') === 'invalid_roll') {
        showToast("Session error. Student profile does not exist.", "error");
    }

    // Set initial active state for mobile layouts
    const loginSide = document.getElementById('side-login');
    const registerSide = document.getElementById('side-register');
    if (loginSide && registerSide) {
        loginSide.classList.add('active-mobile');
        registerSide.classList.remove('active-mobile');
    }

    // Attach form submit listeners safely
    const loginForm = document.getElementById('student-login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', submitStudentLogin);
    }

    const registerForm = document.getElementById('student-register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', submitStudentRegister);
    }
});

// Switch sliding container sides between Login and Register
function toggleAuthSlide(action) {
    const container = document.getElementById('auth-container');
    const loginSide = document.getElementById('side-login');
    const registerSide = document.getElementById('side-register');
    
    if (action === 'register') {
        container.classList.add('register-active');
        if (loginSide && registerSide) {
            loginSide.classList.remove('active-mobile');
            registerSide.classList.add('active-mobile');
        }
        setTimeout(() => {
            const regRoll = document.getElementById('reg-roll');
            if (regRoll) regRoll.focus();
        }, 300);
    } else {
        container.classList.remove('register-active');
        if (loginSide && registerSide) {
            registerSide.classList.remove('active-mobile');
            loginSide.classList.add('active-mobile');
        }
        setTimeout(() => {
            const loginRoll = document.getElementById('login-roll');
            if (loginRoll) loginRoll.focus();
        }, 300);
    }
}

// Toast Alerts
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

    setTimeout(() => toast.classList.add('show'), 50);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

// Submit Login AJAX
async function submitStudentLogin(event) {
    event.preventDefault();
    const roll_number = document.getElementById('login-roll').value.trim().toUpperCase();
    const password = document.getElementById('login-password').value.trim();

    try {
        const response = await fetch('/api/student/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roll_number, password })
        });
        const data = await response.json();

        if (response.ok && data.success) {
            showToast("Authenticated successfully. Redirecting...", "success");
            setTimeout(() => {
                window.location.href = `/student/dashboard?roll_number=${roll_number}`;
            }, 800);
        } else {
            showToast(data.message || "Invalid Roll Number or Password.", "error");
        }
    } catch (err) {
        showToast("Server connection error.", "error");
    }
}

// Submit Register AJAX
async function submitStudentRegister(event) {
    event.preventDefault();
    const roll_number = document.getElementById('reg-roll').value.trim().toUpperCase();
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const class_name = document.getElementById('reg-class').value;
    const password = document.getElementById('reg-password').value.trim();

    try {
        const response = await fetch('/api/student/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roll_number, name, email, class_name, password })
        });
        const data = await response.json();

        if (response.ok && data.success) {
            showToast("Registration successful! Redirecting...", "success");
            setTimeout(() => {
                window.location.href = `/student/dashboard?roll_number=${roll_number}`;
            }, 800);
        } else {
            showToast(data.message || "Registration failed.", "error");
        }
    } catch (err) {
        showToast("Server connection error.", "error");
    }
}
