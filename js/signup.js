document.addEventListener("DOMContentLoaded", function() {
  // Element references
  const firstName = document.getElementById('firstName');
  const lastName = document.getElementById('lastName');
  const email = document.getElementById('email');
  const phone = document.getElementById('phone');
  const password = document.getElementById('password');
  const studentIdFile = document.getElementById('student-id'); // Correct ID
  const uploadText = document.getElementById('upload-text');
  const signupBtn = document.getElementById('signup-button');
  const passwordToggle = document.querySelector('.password-toggle');
  const contentArea = document.getElementById("file-content-area");

  // Password toggle functionality (copied from login.js)
  if (passwordToggle && password) {
  passwordToggle.addEventListener('click', () => {
    password.type = password.type === 'password' ? 'text' : 'password';
    passwordToggle.innerHTML = `<i class="fas fa-eye${password.type === 'password' ? '' : '-slash'}"></i>`;
  });
  }

  // File preview logic
  studentIdFile.addEventListener('change', function (event) {
    const file = event.target.files[0];
    if (!file) {
      uploadText.textContent = 'Upload your student ID';
      contentArea.innerHTML = '';
      return;
    }
    // Create a temporary URL for the selected file
    const fileURL = URL.createObjectURL(file);
    // Show the preview link only inside the file-content-area container
    contentArea.innerHTML = `
      <a href="#" id="student-id-preview-link" style="color: #b71c1c; text-decoration: underline; cursor: pointer;">
        View uploaded file: ${file.name}
      </a>
    `;
    uploadText.innerText = `Uploaded: ${file.name}`;
    // Add click handler to open in new tab and revoke URL
    const previewLink = document.getElementById('student-id-preview-link');
    previewLink.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation(); // Prevent parent click (file input)
      window.open(fileURL, '_blank');
      setTimeout(() => URL.revokeObjectURL(fileURL), 2000);
    });
  });

  // Signup logic (FormData version, supports file upload)
  signupBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    signupBtn.disabled = true;
    signupBtn.textContent = 'Creating Account...';
    try {
      // Validation
      if (!firstName.value || !lastName.value || !email.value || !phone.value || !password.value || !studentIdFile.files[0]) {
        throw new Error('Please fill in all fields and upload your student ID.');
      }
      const emailRegex = /^[a-zA-Z0-9._%+-]+@tup\.edu\.ph$/;
      if (!emailRegex.test(email.value)) {
        throw new Error('Please enter a valid TUP email address (@tup.edu.ph)');
      }
      // Create FormData object for file upload
      const formData = new FormData();
      formData.append('firstName', firstName.value.trim());
      formData.append('lastName', lastName.value.trim());
      formData.append('email', email.value.trim());
      formData.append('phone', phone.value.trim());
      formData.append('password', password.value);
      formData.append('studentId', studentIdFile.files[0]);
      // Send registration request
      const response = await fetch('http://localhost:3000/api/auth/register', {
        method: 'POST',
        body: formData
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Registration failed');
      }
      // Show success message with loading spinner
      const successDiv = document.createElement('div');
      successDiv.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background-color: #4CAF50;
        color: white;
        padding: 15px 30px;
        border-radius: 8px;
        text-align: center;
        box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        z-index: 1000;
        font-family: 'Poppins', sans-serif;
        animation: slideDown 0.5s ease-out;
        border: 1px solid #45a049;
        display: flex;
        align-items: center;
        gap: 16px;
      `;
      // Add animation keyframes
      const style = document.createElement('style');
      style.textContent = `
        @keyframes slideDown {
          from {
            transform: translate(-50%, -100%);
            opacity: 0;
          }
          to {
            transform: translate(-50%, 0);
            opacity: 1;
          }
        }
        .signup-success-spinner {
          width: 22px;
          height: 22px;
          border: 3px solid rgba(255,255,255,0.3);
          border-top: 3px solid #fff;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `;
      document.head.appendChild(style);
      successDiv.innerHTML = `
        <span class="signup-success-spinner"></span>
        <div style="display: flex; flex-direction: column; align-items: flex-start;">
          <span style="font-size: 1.1em; font-weight: 600;">You have successfully created an account!</span>
          <span style="font-size: 0.95em; opacity: 0.9;">Redirecting to login page...</span>
        </div>
      `;
      document.body.appendChild(successDiv);
      // Clear form
      firstName.value = '';
      lastName.value = '';
      email.value = '';
      phone.value = '';
      password.value = '';
      studentIdFile.value = '';
      uploadText.textContent = 'Upload your student ID';
      contentArea.innerHTML = '';
      // Wait at least 2 seconds before redirecting
      setTimeout(() => {
        window.location.href = "login.html";
      }, 2000);
    } catch (error) {
      // Show error message
      const errorDiv = document.createElement('div');
      errorDiv.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background-color: #f44336;
        color: white;
        padding: 15px 30px;
        border-radius: 8px;
        text-align: center;
        box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        z-index: 1000;
        font-family: 'Poppins', sans-serif;
        animation: slideDown 0.5s ease-out;
        border: 1px solid #d32f2f;
        display: flex;
        align-items: center;
        gap: 16px;
      `;
      errorDiv.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
          <i class="fas fa-exclamation-circle" style="font-size: 24px;"></i>
          <p style="margin: 0; font-size: 14px;">${error.message}</p>
        </div>
      `;
      document.body.appendChild(errorDiv);
        setTimeout(() => {
        errorDiv.remove();
        }, 3000);
    } finally {
      signupBtn.disabled = false;
      signupBtn.textContent = 'Sign up';
    }
  });
});