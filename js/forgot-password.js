document.addEventListener("DOMContentLoaded", function() {
  // Elements
  const emailInput = document.getElementById('email');
  const currentPasswordInput = document.getElementById('current-password');
  const newPasswordInput = document.getElementById('new-password');
  const confirmPasswordInput = document.getElementById('confirm-password');
  const checkEmailBtn = document.getElementById('check-email-btn');
  const resetPasswordBtn = document.getElementById('reset-password-btn');
  const step1 = document.getElementById('step1');
  const step2 = document.getElementById('step2');
  const toast = document.getElementById('toast');

  // Password toggles
  const currentPasswordToggle = document.getElementById('current-password-toggle');
  const newPasswordToggle = document.getElementById('new-password-toggle');
  const confirmPasswordToggle = document.getElementById('confirm-password-toggle');

  let userEmail = '';

  function showToast(message, type = 'success') {
    toast.textContent = message;
    toast.className = `toast ${type}`;
    toast.style.display = 'block';
    setTimeout(() => {
      toast.style.display = 'none';
    }, 5000);
  }

  // Password toggle functionality
  function setupPasswordToggle(input, toggle) {
    toggle.addEventListener('click', () => {
      input.type = input.type === 'password' ? 'text' : 'password';
      toggle.innerHTML = `<i class="fas fa-eye${input.type === 'password' ? '' : '-slash'}"></i>`;
    });
  }

  setupPasswordToggle(currentPasswordInput, currentPasswordToggle);
  setupPasswordToggle(newPasswordInput, newPasswordToggle);
  setupPasswordToggle(confirmPasswordInput, confirmPasswordToggle);

  // Step 1: Check Email
  checkEmailBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    checkEmailBtn.disabled = true;
    const email = emailInput.value.trim();

    try {
      const response = await fetch('http://localhost:3000/api/auth/forgot-password-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await response.json();

      if (response.ok) {
        userEmail = email;
        step1.style.display = 'none';
        step2.style.display = 'flex';
        showToast("Email found. Please enter your passwords.", 'success');
      } else {
        showToast(data.message || "Email not found.", 'error');
      }
    } catch (err) {
      showToast("An error occurred. Please try again.", 'error');
    } finally {
      checkEmailBtn.disabled = false;
    }
  });

  // Reset Password
  resetPasswordBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    resetPasswordBtn.disabled = true;
    const currentPassword = currentPasswordInput.value.trim();
    const newPassword = newPasswordInput.value.trim();
    const confirmPassword = confirmPasswordInput.value.trim();

    // First verify current password
    try {
      const verifyResponse = await fetch('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: userEmail,
          password: currentPassword 
        })
      });

      if (!verifyResponse.ok) {
        showToast("Current password is incorrect.", 'error');
        resetPasswordBtn.disabled = false;
        return;
      }

      // Then check new passwords
      if (newPassword !== confirmPassword) {
        showToast("New passwords do not match.", 'error');
        resetPasswordBtn.disabled = false;
        return;
      }

      if (newPassword === currentPassword) {
        showToast("New password must be different from current password.", 'error');
        resetPasswordBtn.disabled = false;
        return;
      }

      // Finally reset the password
      const resetResponse = await fetch('http://localhost:3000/api/auth/forgot-password-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: userEmail,
          password: newPassword,
          password2: confirmPassword 
        })
      });
      const data = await resetResponse.json();

      if (resetResponse.ok) {
        showToast("Password has been reset successfully. Redirecting to login...", 'success');
        setTimeout(() => {
          window.location.href = "login.html";
        }, 2000);
      } else {
        showToast(data.message || "Failed to reset password.", 'error');
        resetPasswordBtn.disabled = false;
      }
    } catch (err) {
      showToast("An error occurred. Please try again.", 'error');
      resetPasswordBtn.disabled = false;
    }
  });
}); 