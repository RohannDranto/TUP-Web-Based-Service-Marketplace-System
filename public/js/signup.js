// public/js/signup.js

const API_BASE_URL = 'http://localhost:3001';

document.addEventListener("DOMContentLoaded", function() {
  // Get all elements (make sure IDs match HTML)
  const firstNameEl = document.getElementById('firstName');
  const lastNameEl = document.getElementById('lastName');
  const emailEl = document.getElementById('email');
  const phoneEl = document.getElementById('phone');
  const passwordEl = document.getElementById('password');
  const studentIdFileEl = document.getElementById('student-id');
  const uploadTextEl = document.getElementById('upload-text');
  const signupBtnEl = document.getElementById('signup-button');
  const passwordToggleEl = document.querySelector('.password-toggle');
  const contentAreaEl = document.getElementById("file-content-area");

  let currentStudentIdObjectURL = null;
  const originalUploadTextHTML = uploadTextEl ? uploadTextEl.innerHTML : 'Upload your student ID<br><i>Attached file</i>';

  if (contentAreaEl) {
    contentAreaEl.style.display = 'none';
  }
  // Null checks for critical elements
  if (!firstNameEl || !lastNameEl || !emailEl || !phoneEl || !passwordEl || !studentIdFileEl || !uploadTextEl || !signupBtnEl) {
    console.error("CRITICAL: One or more signup form elements are missing from the DOM. Please check HTML IDs.");
    // Display a persistent error on the page if critical elements are missing
    const body = document.querySelector('body');
    if (body) {
        const criticalErrorDiv = document.createElement('div');
        criticalErrorDiv.textContent = "Signup form is not correctly loaded. Please contact support.";
        criticalErrorDiv.style.cssText = "color: red; background: #ffe0e0; padding: 10px; border: 1px solid red; text-align: center; position: fixed; top: 0; left: 0; width: 100%; z-index: 10001;";
        body.prepend(criticalErrorDiv);
    }
    return; // Stop further script execution
  }

  if (passwordToggleEl && passwordEl) {
    passwordToggleEl.addEventListener('click', () => {
      passwordEl.type = passwordEl.type === 'password' ? 'text' : 'password';
      passwordToggleEl.innerHTML = `<i class="fas fa-eye${passwordEl.type === 'password' ? '' : '-slash'}"></i>`;
    });
  }

  if (studentIdFileEl && uploadTextEl && contentAreaEl) {
    studentIdFileEl.addEventListener('change', function (event) {
      const file = event.target.files[0];
      if (currentStudentIdObjectURL) {
        URL.revokeObjectURL(currentStudentIdObjectURL);
        currentStudentIdObjectURL = null;
      }
      if (!file) {
        uploadTextEl.innerHTML = originalUploadTextHTML;
        contentAreaEl.innerHTML = '';
        contentAreaEl.style.display = 'none';
        return;
      }
      uploadTextEl.innerHTML = '<b>Student ID:</b>'; 
      currentStudentIdObjectURL = URL.createObjectURL(file);
      const fileNameSpan = document.createElement('span');
      fileNameSpan.textContent = file.name;
      fileNameSpan.title = file.name;
      fileNameSpan.style.cssText = 'display: inline-block; max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-right: 8px; vertical-align: middle;';
      const viewLink = document.createElement('a');
      viewLink.href = "#";
      viewLink.textContent = "View";
      viewLink.style.cssText = 'color: #b71c1c; text-decoration: underline; cursor: pointer; vertical-align: middle;';
      viewLink.addEventListener('click', function(linkEvent) {
        linkEvent.preventDefault();
        linkEvent.stopPropagation(); 
        if (currentStudentIdObjectURL) window.open(currentStudentIdObjectURL, '_blank');
      });
      contentAreaEl.innerHTML = '';
      contentAreaEl.appendChild(fileNameSpan);
      contentAreaEl.appendChild(viewLink);
      contentAreaEl.style.display = 'inline-block'; 
    });
  }

  // Helper to display error messages (toast-like)
  function displayTemporaryMessage(message, isSuccess = false) {
    const messageId = isSuccess ? 'signup-success-toast' : 'signup-error-toast';
    let existingMessage = document.getElementById(messageId);
    if (existingMessage) existingMessage.remove(); // Remove if already shown

    const messageDiv = document.createElement('div');
    messageDiv.id = messageId;
    
    let iconClass = isSuccess ? 'fa-check-circle' : 'fa-exclamation-circle';
    let bgColor = isSuccess ? '#4CAF50' : '#f44336';
    let borderColor = isSuccess ? '#45a049' : '#d32f2f';
    let innerHTMLContent = '';

    if (isSuccess && message.includes("Account Created!")) { // Special spinner for success redirect
        innerHTMLContent = `<span class="signup-success-spinner"></span>
                            <div style="display: flex; flex-direction: column; align-items: flex-start;">
                              <span style="font-size: 1.1em; font-weight: 600;">${message.split('!')[0]}!</span>
                              <span style="font-size: 0.95em; opacity: 0.9;">${message.split('!')[1] || 'Please wait...'}</span>
                            </div>`;
    } else {
        innerHTMLContent = `<div style="display: flex; align-items: center; gap: 10px;">
                                <i class="fas ${iconClass}" style="font-size: 24px;"></i>
                                <p style="margin: 0; font-size: 14px;">${message}</p>
                            </div>`;
    }
    messageDiv.innerHTML = innerHTMLContent;
    messageDiv.style.cssText = 
        `position: fixed; top: 20px; left: 50%; transform: translateX(-50%);
        background-color: ${bgColor}; color: white; padding: 15px 30px; border-radius: 8px;
        text-align: center; box-shadow: 0 4px 15px rgba(0,0,0,0.2); z-index: 10000;
        font-family: 'Poppins', sans-serif; animation: slideDownAndOut 0.5s ease-out forwards, fadeOut 0.5s ease-in ${isSuccess ? '1.5s' : '3s'} forwards;
        border: 1px solid ${borderColor}; display: flex; align-items: center; gap: 16px;`;
    
    // Add keyframes if not already present
    if (!document.getElementById('signup-keyframes')) {
        const style = document.createElement('style');
        style.id = 'signup-keyframes';
        style.textContent = 
        `@keyframes slideDownAndOut { 
            0% { transform: translate(-50%, -100%); opacity: 0; } 
            20% { transform: translate(-50%, 0); opacity: 1; } /* Slide down and become visible */
            80% { transform: translate(-50%, 0); opacity: 1; } /* Stay visible */
            100% { transform: translate(-50%, -100%); opacity: 0; } /* Slide up and fade out if not removed by timeout */
        }
        @keyframes fadeOut { from { opacity: 1; } to { opacity: 0; } }
        .signup-success-spinner { width: 22px; height: 22px; border: 3px solid rgba(255,255,255,0.3); border-top: 3px solid #fff; border-radius: 50%; animation: spin 1s linear infinite; } 
        @keyframes spin { to { transform: rotate(360deg); } }`;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(messageDiv);
    setTimeout(() => {
      if (messageDiv.parentNode) messageDiv.remove();
    }, isSuccess ? 2000 : 3500); // Shorter for success message as redirect happens
  }


  signupBtnEl.addEventListener('click', async (e) => {
    e.preventDefault();
    signupBtnEl.disabled = true;
    signupBtnEl.textContent = 'Creating Account...';

    try {
      // Client-side validation
      if (!firstNameEl.value.trim() || !lastNameEl.value.trim() || !emailEl.value.trim() || 
          !phoneEl.value.trim() || !passwordEl.value || 
          !(studentIdFileEl.files && studentIdFileEl.files[0])) {
        throw new Error('Please fill in all fields and upload your student ID.');
      }
      const emailRegex = /^[a-zA-Z0-9._%+-]+@tup\.edu\.ph$/;
      if (!emailRegex.test(emailEl.value.trim())) {
        throw new Error('Please enter a valid TUP email address (ending with @tup.edu.ph).');
      }
      if (passwordEl.value.length < 6) {
        throw new Error('Password must be at least 6 characters long.');
      }
      // Basic phone number format check (starts with 9, 10 digits after +63)
      const phoneDigits = phoneEl.value.trim().replace(/\s+/g, '');
      if (!/^[9]\d{9}$/.test(phoneDigits)) {
          throw new Error('Please enter a valid 10-digit phone number (e.g., 9xxxxxxxxx). The +63 prefix is added automatically.');
      }


      const formData = new FormData();
      formData.append('firstName', firstNameEl.value.trim());
      formData.append('lastName', lastNameEl.value.trim());
      formData.append('email', emailEl.value.trim());
      formData.append('phone', phoneDigits); // Send only the digits, backend will prefix if needed
      formData.append('password', passwordEl.value);
      formData.append('studentId', studentIdFileEl.files[0]);
      
      console.log('Submitting registration data to:', `${API_BASE_URL}/api/auth/register`);
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        body: formData
      });
      
      const responseText = await response.text(); // Get raw response text first
      console.log('Registration raw response text:', responseText);
      let data;
      try {
        data = JSON.parse(responseText); // Try to parse as JSON
      } catch (parseError) {
        console.error("Failed to parse server response as JSON:", parseError);
        throw new Error(`Server returned an invalid response. Status: ${response.status}. Response: ${responseText.substring(0, 200)}...`);
      }
      console.log('Registration parsed response data:', data);

      if (!response.ok) {
        throw new Error(data.message || `Registration failed. Status: ${response.status}`);
      }
      
      displayTemporaryMessage('Account Created! Taking you to next step...', true);
      
      if (data.token) {
        localStorage.setItem('token', data.token);
        if (data.user) {
            console.log("Storing user data from registration:", data.user);
            localStorage.setItem('user', JSON.stringify(data.user));
        } else {
            console.warn('User object not found in registration response, but token was present.');
            // Potentially fetch user profile here if needed before redirecting or handle missing user object
        }
      } else {
        console.error('No token received after successful (HTTP 2xx) step 1 registration!');
        throw new Error('Registration succeeded but essential data (token) was missing. Please try logging in or contact support.');
      }

      // Clear form fields (optional, as page will redirect)
      // firstNameEl.value = ''; lastNameEl.value = ''; emailEl.value = ''; phoneEl.value = ''; passwordEl.value = '';
      // studentIdFileEl.value = ''; 
      // if (uploadTextEl) uploadTextEl.innerHTML = originalUploadTextHTML;
      // if (contentAreaEl) { contentAreaEl.innerHTML = ''; contentAreaEl.style.display = 'none'; }
      // if (currentStudentIdObjectURL) { URL.revokeObjectURL(currentStudentIdObjectURL); currentStudentIdObjectURL = null; }

      console.log('Setting timeout to redirect to role-selection.html...');
      setTimeout(() => {
        console.log('Executing redirect to role selection');
        window.location.href = "role-selection.html";
      }, 2000); // 2 seconds for user to see success message

    } catch (error) {
      console.error('Signup Error Caught in try-catch:', error.message);
      displayTemporaryMessage(error.message, false);
    } finally {
      // Re-enable button only if not redirecting or if error occurred
      // If successful, page redirects anyway, so disabling is less critical here.
      signupBtnEl.disabled = false;
      signupBtnEl.textContent = 'Sign up';
    }
  });
});