// public/js/login.js
const API_BASE_URL = 'http://localhost:3001';

document.addEventListener("DOMContentLoaded", function() {
    const form = document.getElementById('login-form');
    const message = document.getElementById('login-message');
    const passwordInput = document.getElementById('password');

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
                const formData = {
                    email: form.email.value,
                    password: form.password.value
                };

                console.log('Attempting login with:', formData.email);

                const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(formData)
                });

                const data = await response.json();
                console.log('Login response:', data);

                if (response.ok) {
                    // Store token and user data
                    localStorage.setItem('token', data.token);
                    localStorage.setItem('user', JSON.stringify(data.user));

                    if (data.user.role === 'admin' && data.user.isAdmin) {
                        window.location.href = 'admin.html';
                    } else if (!data.user.role || data.user.role === 'none') {
                        window.location.href = 'role-selection.html';
                    } else if (!data.user.isVerified) {
                        showMessage('error', 'Your account is pending verification.');
                        localStorage.clear();
                    } else {
                        switch (data.user.role) {
                            case 'tasker':
                                window.location.href = 'tasker-dashboard.html';
                                break;
                            case 'buyer':
                            case 'both':
                                window.location.href = 'buyer-dashboard.html';
                                break;
                            default:
                                showMessage('error', 'Invalid user role. Please contact support.');
                        }
                    }
                } else {
                    showMessage('error', data.message || 'Login failed. Please try again.');
                }
            } catch (error) {
                console.error('Login error:', error);
                showMessage('error', 'An error occurred during login. Please try again.');
            } finally {
                loginButton.disabled = false;
                loginButton.innerHTML = originalButtonText;
            }
        });
    } else {
        console.error("Login form (#login-form) not found in HTML.");
    }

    function showMessage(type, text) {
        if (message) {
            message.innerHTML = `<div class="${type}-message"><i class="fas fa-${type === 'error' ? 'exclamation' : 'check'}-circle"></i><span>${text}</span></div>`;
            message.classList.add('show');
            setTimeout(() => message.classList.remove('show'), 5000);
        }
    }
});
