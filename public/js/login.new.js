// public/js/login.js
const API_BASE_URL = 'http://localhost:3001';

document.addEventListener("DOMContentLoaded", function() {
    const form = document.getElementById('login-form');
    const message = document.getElementById('login-message');
    const passwordToggle = document.querySelector('.password-toggle');
    const passwordInput = document.getElementById('password');

    if (passwordToggle && passwordInput) {
        passwordToggle.addEventListener('click', () => {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            passwordToggle.innerHTML = `<i class="fas fa-eye${type === 'password' ? '' : '-slash'}"></i>`;
        });
    }

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const loginButton = form.querySelector('button[type="submit"]');
            const originalButtonText = loginButton.innerHTML;
            loginButton.disabled = true;
            loginButton.innerHTML = `<span class="spinner"></span><span>Logging in...</span>`;

            // Add spinner styles
            const styleId = 'login-dynamic-styles';
            if (!document.getElementById(styleId)) {
                const style = document.createElement('style');
                style.id = styleId;
                style.textContent = `
                    .spinner { display: inline-block; width: 20px; height: 20px; border: 3px solid rgba(255, 255, 255, 0.3); border-radius: 50%; border-top-color: #fff; animation: spin 1s ease-in-out infinite; margin-right: 8px; vertical-align: middle; }
                    @keyframes spin { to { transform: rotate(360deg); } }
                    button:disabled { opacity: 0.8; cursor: not-allowed; }
                    #login-message { position: fixed; top: 20px; left: 50%; transform: translateX(-50%) translateY(-100%); z-index: 1000; transition: transform 0.3s ease-in-out; min-width: 300px; max-width: 90%; display: none; }
                    #login-message.show { transform: translateX(-50%) translateY(0); display: block; }
                    .success-message, .error-message { display: flex; align-items: center; justify-content: center; gap: 8px; color: white; padding: 15px 20px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); font-size: 1em; font-weight: 500; animation: slideInLoginMessage 0.3s ease-out; }
                    .success-message { background-color: #00b894; }
                    .error-message { background-color: #d63031; }
                    .success-message i, .error-message i { font-size: 1.2em; }
                    @keyframes slideInLoginMessage { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                `;
                document.head.appendChild(style);
            }

            try {
                const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        email: form.email.value,
                        password: form.password.value 
                    })
                });

                const data = await response.json();
                console.log('Login response data:', data);

                if (message) {
                    if (response.ok && data.token && data.user) {
                        // Always check verification first for non-admin users
                        if (!data.user.isVerified && data.user.role !== 'admin') {
                            message.innerHTML = `<div class="error-message"><i class="fas fa-exclamation-circle"></i><span>Your account is pending admin verification. Please wait for approval.</span></div>`;
                            message.classList.add('show');
                            return;
                        }

                        localStorage.setItem('token', data.token);
                        localStorage.setItem('user', JSON.stringify(data.user));

                        message.innerHTML = `<div class="success-message"><i class="fas fa-check-circle"></i><span>Login successful! Redirecting...</span></div>`;
                        message.classList.add('show');

                        setTimeout(() => {
                            if (data.user.role === 'admin') {
                                window.location.href = 'admin.html';
                            } else if (data.user.role === 'tasker') {
                                window.location.href = 'tasker-dashboard.html';
                            } else if (data.user.role === 'buyer' || data.user.role === 'both') {
                                window.location.href = 'buyer-dashboard.html';
                            } else {
                                message.innerHTML = `<div class="error-message"><i class="fas fa-exclamation-circle"></i><span>Account configuration incomplete. Please contact support.</span></div>`;
                                message.classList.add('show');
                                localStorage.removeItem('token');
                                localStorage.removeItem('user');
                            }
                        }, 1500);
                    } else {
                        message.innerHTML = `<div class="error-message"><i class="fas fa-exclamation-circle"></i><span>${data.message || 'Login failed. Please check your credentials.'}</span></div>`;
                        message.classList.add('show');
                    }
                } else {
                    console.error("Login message element (#login-message) not found in HTML.");
                    if (!response.ok && data && data.message) {
                        alert(data.message);
                    } else if (!response.ok) {
                        alert('Login failed. An unexpected error occurred.');
                    }
                }
            } catch (error) {
                console.error('Login network/fetch error:', error);
                if (message) {
                    message.innerHTML = `<div class="error-message"><i class="fas fa-exclamation-circle"></i><span>An error occurred during login. Please try again.</span></div>`;
                    message.classList.add('show');
                } else {
                    alert("An error occurred. Please check your internet connection and try again.");
                }
            } finally {
                loginButton.disabled = false;
                loginButton.innerHTML = originalButtonText;
            }
        });
    } else {
        console.error("Login form (#login-form) not found in HTML.");
    }
});
