const API_BASE_URL = 'http://localhost:3001';

document.addEventListener('DOMContentLoaded', function() {
    const token = localStorage.getItem('token');
    if (!token) {
        console.warn('No token found for signup step 2. Redirecting to login.');
        window.location.href = 'login.html'; // Or signup.html if preferred
        return;
    }

    const form = document.getElementById('signup-step2-form');
    const profilePictureInput = document.getElementById('profile-picture-input');
    const profilePicturePreview = document.getElementById('profile-picture-preview');
    const descriptionInput = document.getElementById('description');
    const skillsInput = document.getElementById('skills');
    const courseInput = document.getElementById('course');
    const completeProfileButton = document.getElementById('complete-profile-button');
    let selectedProfilePicture = null;

    // Adapt form based on selected role
    const userData = JSON.parse(localStorage.getItem('user'));
    if (userData && userData.role) {
        const role = userData.role.toLowerCase();
        
        if (role === 'tasker' || role === 'both') {
            // Show skills field with tasker-specific placeholder
            if (skillsInput) {
                skillsInput.placeholder = 'e.g., Python programming, mathematics tutoring, graphic design';
                document.querySelector('label[for="skills"]').textContent = 'What services can you provide? (Comma-separated)';
            }
            if (descriptionInput) {
                descriptionInput.placeholder = 'Tell potential clients about your experience and expertise...';
            }
        } else if (role === 'buyer') {
            // Hide skills field for buyers or make it optional
            if (skillsInput) {
                skillsInput.parentElement.style.display = 'none';
            }
            if (descriptionInput) {
                descriptionInput.placeholder = 'Tell us a bit about yourself and what services you\'re looking for...';
            }
        }
    }

    if (profilePictureInput && profilePicturePreview) {
        profilePictureInput.addEventListener('change', function(event) {
            const file = event.target.files[0];
            if (file) {
                selectedProfilePicture = file;
                const reader = new FileReader();
                reader.onload = function(e) {
                    profilePicturePreview.src = e.target.result;
                }
                reader.readAsDataURL(file);
            } else {
                selectedProfilePicture = null;
                profilePicturePreview.src = 'images/default-avatar.png'; // Reset to default
            }
        });
    }

    if (form && completeProfileButton) {
        form.addEventListener('submit', async function(event) {
            event.preventDefault();
            completeProfileButton.disabled = true;
            completeProfileButton.textContent = 'Completing Profile...';

            const formData = new FormData();
            formData.append('description', descriptionInput.value.trim());
            
            // Only append skills if the field is visible (for tasker or both roles)
            if (skillsInput && skillsInput.parentElement.style.display !== 'none') {
                formData.append('skills', skillsInput.value.trim());
            }
            
            formData.append('course', courseInput.value.trim());

            if (selectedProfilePicture) {
                formData.append('profilePicture', selectedProfilePicture);
            }

            try {
                const response = await fetch(`${API_BASE_URL}/api/users/complete-profile`, {
                    method: 'PUT',
                    headers: {
                        'Authorization': `Bearer ${token}`
                        // 'Content-Type': 'multipart/form-data' is set automatically by browser for FormData
                    },
                    body: formData
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || 'Failed to complete profile.');
                }

                // Update localStorage with the latest user data from the server response
                if (data.user) {
                    localStorage.setItem('user', JSON.stringify(data.user));
                }

                // Determine message and redirection based on verification status
                let successMessage = data.message || 'Profile completed successfully!';
                let redirectUrl = 'login.html'; // Default redirect

                if (data.user && !data.user.isVerified) {
                    successMessage = 'Profile completed! Your account is now pending admin verification. You will be redirected to the login page.';
                } else if (data.user && data.user.isVerified) {
                    // If somehow already verified, or policy changes, redirect to dashboard
                    successMessage = 'Profile completed successfully! Redirecting to your dashboard...';
                    const role = data.user.role.toLowerCase();
                    switch(role) {
                        case 'admin': // Should not happen for signup-step2
                            redirectUrl = 'admin.html';
                            break;
                        case 'tasker':
                            redirectUrl = 'tasker-dashboard.html';
                            break;
                        case 'buyer':
                        case 'both':
                            redirectUrl = 'buyer-dashboard.html';
                            break;
                        default:
                            redirectUrl = 'login.html'; // Fallback
                    }
                }

                displayTemporaryMessage(successMessage, true);
                
                setTimeout(() => {
                    window.location.href = redirectUrl;
                }, 3000); // Increased timeout for the message to be read

            } catch (error) {
                console.error('Error completing profile:', error);
                displayTemporaryMessage(error.message || 'An error occurred. Please try again.', false);
                completeProfileButton.disabled = false;
                completeProfileButton.textContent = 'Complete Profile';
            }
        });
    }

    function displayTemporaryMessage(message, isSuccess) {
        const messageDiv = document.createElement('div');
        messageDiv.textContent = message;
        messageDiv.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background-color: ${isSuccess ? '#4CAF50' : '#f44336'};
            color: white;
            padding: 15px 30px;
            border-radius: 8px;
            text-align: center;
            box-shadow: 0 4px 15px rgba(0,0,0,0.2);
            z-index: 10000;
            font-family: 'Poppins', sans-serif;
            animation: slideDown 0.5s ease-out;
        `;
        
        // Add slideDown animation if not already present
        if (!document.querySelector('style[data-animation="slideDown"]')) {
            const style = document.createElement('style');
            style.setAttribute('data-animation', 'slideDown');
            style.textContent = `
                @keyframes slideDown {
                    from { transform: translate(-50%, -100%); opacity: 0; }
                    to { transform: translate(-50%, 0); opacity: 1; }
                }
            `;
            document.head.appendChild(style);
        }

        document.body.appendChild(messageDiv);
        setTimeout(() => {
            if (messageDiv.parentNode) messageDiv.remove();
        }, isSuccess ? 2500 : 3000);
    }
});