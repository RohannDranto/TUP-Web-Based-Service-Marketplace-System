// Define the base URL for your API
const API_BASE_URL = 'http://localhost:3001'; // Good practice to define it once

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

  let userEmail = ''; // Stores the email from step 1

  function showToast(message, type = 'success') {
    if (toast) { // Add a check to ensure toast element exists
        toast.textContent = message;
        toast.className = `toast ${type}`; // Ensure 'toast' base class is always present
        toast.style.display = 'block';
        setTimeout(() => {
          toast.style.display = 'none';
        }, 5000);
    } else {
        console.warn("Toast element not found. Message:", message);
    }
  }

  function setupPasswordToggle(input, toggle) {
    if (input && toggle) { // Add null checks for robustness
        toggle.addEventListener('click', () => {
          input.type = input.type === 'password' ? 'text' : 'password';
          toggle.innerHTML = `<i class="fas fa-eye${input.type === 'password' ? '' : '-slash'}"></i>`;
        });
    }
  }

  // Ensure elements exist before setting up toggles
  if (currentPasswordInput && currentPasswordToggle) {
    setupPasswordToggle(currentPasswordInput, currentPasswordToggle);
  }
  if (newPasswordInput && newPasswordToggle) {
    setupPasswordToggle(newPasswordInput, newPasswordToggle);
  }
  if (confirmPasswordInput && confirmPasswordToggle) {
    setupPasswordToggle(confirmPasswordInput, confirmPasswordToggle);
  }

  // Step 1: Check Email
  if (checkEmailBtn) { // Add null check
    checkEmailBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      checkEmailBtn.disabled = true;
      const email = emailInput.value.trim();

      if (!email) {
        showToast("Please enter your email address.", 'error');
        checkEmailBtn.disabled = false;
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/forgot-password-check`, { // Using API_BASE_URL
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        const data = await response.json();

        if (response.ok) {
          userEmail = email; // Store the verified email
          if (step1) step1.style.display = 'none';
          if (step2) step2.style.display = 'flex'; // Assuming 'flex' is the correct display type
          showToast("Email found. Please enter your current and new passwords.", 'success');
        } else {
          showToast(data.message || "Email not found or an error occurred.", 'error');
        }
      } catch (err) {
        console.error("Error checking email:", err);
        showToast("An error occurred while checking your email. Please try again.", 'error');
      } finally {
        checkEmailBtn.disabled = false;
      }
    });
  }

  // Step 2: Reset Password
  if (resetPasswordBtn) { // Add null check
    resetPasswordBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      resetPasswordBtn.disabled = true;
      const currentPassword = currentPasswordInput.value; // No trim needed for passwords usually
      const newPassword = newPasswordInput.value;
      const confirmPassword = confirmPasswordInput.value;

      if (!currentPassword || !newPassword || !confirmPassword) {
        showToast("Please fill in all password fields.", 'error');
        resetPasswordBtn.disabled = false;
        return;
      }
      if (newPassword.length < 6) {
        showToast("New password must be at least 6 characters long.", 'error');
        resetPasswordBtn.disabled = false;
        return;
      }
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

      try {
        // First, verify the current password by attempting a login with it
        const verifyResponse = await fetch(`${API_BASE_URL}/api/auth/login`, { // Using API_BASE_URL
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            email: userEmail, // Use the stored email from step 1
            password: currentPassword 
          })
        });

        if (!verifyResponse.ok) {
          // Attempt to get error message from backend
          const errorData = await verifyResponse.json().catch(() => null);
          showToast(errorData?.message || "Current password is incorrect.", 'error');
          resetPasswordBtn.disabled = false;
          return;
        }

        // If current password is correct, proceed to reset to the new password
        const resetResponse = await fetch(`${API_BASE_URL}/api/auth/forgot-password-reset`, { // Using API_BASE_URL
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            email: userEmail, // Use the stored email
            password: newPassword, // This is the new password
            password2: confirmPassword // Confirm new password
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
        console.error("Error resetting password:", err);
        showToast("An error occurred while resetting your password. Please try again.", 'error');
        resetPasswordBtn.disabled = false;
      }
    });
  }
});