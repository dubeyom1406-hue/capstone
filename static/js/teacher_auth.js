/* 
================================================================
   STUDENT RESULT MANAGEMENT SYSTEM - TEACHER PORTAL AUTH SCRIPT
   Client-side sliding animation, registration and login handlers
================================================================ 
*/

document.addEventListener('DOMContentLoaded', () => {
    // Check parameters for errors (like Unauthorized redirect from backend)
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('error') === 'unauthorized') {
        showToast("Access Denied. Please log in as a teacher first.", "error");
    }

    // Set initial active state for mobile layouts
    const loginSide = document.getElementById('side-login');
    const registerSide = document.getElementById('side-register');
    if (loginSide && registerSide) {
        loginSide.classList.add('active-mobile');
        registerSide.classList.remove('active-mobile');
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
            const regName = document.getElementById('reg-name');
            if (regName) regName.focus();
        }, 300);
    } else {
        container.classList.remove('register-active');
        if (loginSide && registerSide) {
            registerSide.classList.remove('active-mobile');
            loginSide.classList.add('active-mobile');
        }
        setTimeout(() => {
            const loginUsername = document.getElementById('login-username');
            if (loginUsername) loginUsername.focus();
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
async function submitTeacherLogin(event) {
    event.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value.trim();

    try {
        const response = await fetch('/api/admin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await response.json();

        if (response.ok && data.success) {
            showToast("Authenticated successfully. Redirecting...", "success");
            setTimeout(() => {
                window.location.href = `/admin/dashboard`;
            }, 800);
        } else {
            showToast(data.message || "Invalid Username or Password.", "error");
        }
    } catch (err) {
        showToast("Server connection error.", "error");
    }
}

// Submit Register AJAX
async function submitTeacherRegister(event) {
    event.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const username = document.getElementById('reg-username').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value.trim();

    try {
        const response = await fetch('/api/teacher/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, username, email, password })
        });
        const data = await response.json();

        if (response.ok && data.success) {
            showToast("Teacher account registered! Opening console...", "success");
            setTimeout(() => {
                window.location.href = `/admin/dashboard`;
            }, 800);
        } else {
            showToast(data.message || "Registration failed.", "error");
        }
    } catch (err) {
        showToast("Server connection error.", "error");
    }
}
