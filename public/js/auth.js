const loginForm = document.getElementById('login-form');
const regForm = document.getElementById('register-form');
const showRegisterLink = document.getElementById('show-register');
const showLoginLink = document.getElementById('show-login');
const alertBox = document.getElementById('alert-box');

// Toggle between Login & Register forms
if (showRegisterLink && showLoginLink) {
    showRegisterLink.addEventListener('click', () => {
        loginForm.style.display = 'none';
        regForm.style.display = 'block';
        clearAlert();
    });

    showLoginLink.addEventListener('click', () => {
        regForm.style.display = 'none';
        loginForm.style.display = 'block';
        clearAlert();
    });
}

function showAlert(message, isError = true) {
    alertBox.innerText = message;
    alertBox.className = `alert-box ${isError ? 'alert-error' : 'alert-success'}`;
    alertBox.style.display = 'block';
}

function clearAlert() {
    alertBox.style.display = 'none';
}

// 1. Handle Registration
if (regForm) {
    regForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearAlert();

        const data = {
            username: document.getElementById('reg-username').value.trim(),
            email: document.getElementById('reg-email').value.trim(),
            password: document.getElementById('reg-password').value,
            role: document.getElementById('reg-role').value
        };

        try {
            const res = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            const result = await res.json();
            if (result.success) {
                showAlert('Account registered! Switching to sign in...', false);
                regForm.reset();
                setTimeout(() => {
                    regForm.style.display = 'none';
                    loginForm.style.display = 'block';
                    clearAlert();
                }, 1500);
            } else {
                showAlert(result.message || 'Registration failed');
            }
        } catch (err) {
            showAlert('Server connection error.');
        }
    });
}

// 2. Handle Login
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearAlert();

        const data = {
            emailOrUsername: document.getElementById('login-identifier').value.trim(),
            password: document.getElementById('login-password').value
        };

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            const result = await res.json();
            if (result.success) {
                // Save session token and user info to localStorage
                localStorage.setItem('token', result.token);
                localStorage.setItem('user', JSON.stringify(result.user));

                showAlert('Login successful! Redirecting...', false);
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 800);
            } else {
                showAlert(result.message || 'Invalid credentials');
            }
        } catch (err) {
            showAlert('Server connection error.');
        }
    });
}