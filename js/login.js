document.addEventListener("DOMContentLoaded", function() {
  const form = document.getElementById('login-form');
  const message = document.getElementById('login-message');
  const passwordToggle = document.querySelector('.password-toggle');
  const passwordInput = document.getElementById('password');

  // Password toggle functionality
  passwordToggle.addEventListener('click', () => {
    passwordInput.type = passwordInput.type === 'password' ? 'text' : 'password';
    passwordToggle.innerHTML = `<i class="fas fa-eye${passwordInput.type === 'password' ? '' : '-slash'}"></i>`;
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // Disable the login button and show loading state
    const loginButton = form.querySelector('button[type="submit"]');
    const originalButtonText = loginButton.innerHTML;
    loginButton.disabled = true;
    loginButton.innerHTML = `
      <span class="spinner"></span>
      <span>Logging in...</span>
    `;

    // Add loading styles
    const style = document.createElement('style');
    style.textContent = `
      .spinner {
        display: inline-block;
        width: 20px;
        height: 20px;
        border: 3px solid rgba(255, 255, 255, 0.3);
        border-radius: 50%;
        border-top-color: #fff;
        animation: spin 1s ease-in-out infinite;
        margin-right: 8px;
        vertical-align: middle;
      }

      @keyframes spin {
        to { transform: rotate(360deg); }
      }

      button:disabled {
        opacity: 0.8;
        cursor: not-allowed;
      }

      #login-message {
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%) translateY(-100%);
        z-index: 1000;
        transition: transform 0.3s ease-in-out;
        min-width: 300px;
        max-width: 90%;
      }

      #login-message.show {
        transform: translateX(-50%) translateY(0);
      }

      .success-message {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        background-color: #00b894;
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        font-size: 1em;
        font-weight: 500;
      }

      .error-message {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        background-color: #d63031;
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        font-size: 1em;
        font-weight: 500;
      }

      .success-message i,
      .error-message i {
        font-size: 1.2em;
      }

      @keyframes slideIn {
        from {
          transform: translateX(-50%) translateY(-20px);
          opacity: 0;
        }
        to {
          transform: translateX(-50%) translateY(0);
          opacity: 1;
        }
      }

      .success-message,
      .error-message {
        animation: slideIn 0.3s ease-out;
      }
    `;
    document.head.appendChild(style);

    const email = form.email.value;
    const password = form.password.value;

    try {
      const response = await fetch('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();
      console.log('Login response:', data);

      if (response.ok) {
        // Store token and user data
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));

        // If user is admin, redirect
        if (data.user && data.user.role === 'admin') {
          message.innerHTML = `
            <div class="success-message">
              <i class="fas fa-check-circle"></i>
              <span>Login successful!</span>
            </div>
          `;
          message.style.display = 'block';
          setTimeout(() => message.classList.add('show'), 10);
          setTimeout(() => {
            window.location.href = 'admin.html';
          }, 1500);
        } else if (data.user && !data.user.isVerified) {
          // Show pending verification message and do NOT redirect
          message.innerHTML = `
            <div class="error-message">
              <i class="fas fa-exclamation-circle"></i>
              <span>Your account is pending admin verification. Please wait for approval before logging in.</span>
            </div>
          `;
          message.style.display = 'block';
          setTimeout(() => message.classList.add('show'), 10);
          // Optionally, clear token/user from localStorage
          localStorage.removeItem('token');
          localStorage.removeItem('user');
        } else {
          // Verified user
          message.innerHTML = `
            <div class="success-message">
              <i class="fas fa-check-circle"></i>
              <span>Login successful!</span>
            </div>
          `;
          message.style.display = 'block';
          setTimeout(() => message.classList.add('show'), 10);
          setTimeout(() => {
            if (data.user && data.user.role === 'tasker') {
              window.location.href = 'tasker.html';
            } else {
              window.location.href = 'index.html';
            }
          }, 1500);
        }
    } else {
        // Show error message with animation
        message.innerHTML = `
          <div class="error-message">
            <i class="fas fa-exclamation-circle"></i>
            <span>${data.message || 'Login failed. Please try again.'}</span>
          </div>
        `;
        message.style.display = 'block';
        setTimeout(() => message.classList.add('show'), 10);
      }
    } catch (error) {
      console.error('Login error:', error);
      message.innerHTML = `
        <div class="error-message">
          <i class="fas fa-exclamation-circle"></i>
          <span>An error occurred. Please try again.</span>
        </div>
      `;
      message.style.display = 'block';
      setTimeout(() => message.classList.add('show'), 10);
    } finally {
      // Re-enable the login button and restore original text
      loginButton.disabled = false;
      loginButton.innerHTML = originalButtonText;
    }
  });
});