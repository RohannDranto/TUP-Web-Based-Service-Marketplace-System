// js/account_user.js
document.addEventListener('DOMContentLoaded', () => {
    const logoutButton = document.getElementById('logoutButton');
    const logoutConfirmModal = document.getElementById('logoutConfirmModal');
    const logoutCancelBtn = document.getElementById('logoutCancelBtn');
    const logoutConfirmBtn = document.getElementById('logoutConfirmBtn');

    const editProfilePicBtn = document.querySelector('.edit-profile-pic-btn');
    const userProfilePicDisplay = document.getElementById('userProfilePic'); // The <img> tag
    // Add an input type="file" for profile picture, initially hidden
    const profilePicInput = document.createElement('input');
    profilePicInput.type = 'file';
    profilePicInput.accept = 'image/*';
    profilePicInput.style.display = 'none';
    document.body.appendChild(profilePicInput); // Add it to the body to be accessible

    // Edit Contact Info Modal Elements
    const editContactBtn = document.querySelector('.btn-edit-contact');
    const editContactModal = document.getElementById('editContactModal');
    const editContactCancelBtn = document.getElementById('editContactCancelBtn');
    const editContactForm = document.getElementById('editContactForm');

    // Display elements
    const userNameDisplay = document.getElementById('userName');
    const userPhoneNumberDisplay = document.getElementById('userPhoneNumber');
    const userEmailAddressDisplay = document.getElementById('userEmailAddress');

    // Apply as Tasker link
    const applyTaskerLink = document.querySelector('.apply-tasker-link');

    // Helper to get JWT token (adjust based on how you store it)
    function getToken() {
        return localStorage.getItem('authToken'); // Assuming you store token in localStorage
    }

    // API base URL (if your server is on a different port during development)
    const API_BASE_URL = ''; // e.g., 'http://localhost:3000' if frontend and backend are separate, else '' is fine

    function openModal(modalElement) {
        if (!modalElement) return;
        modalElement.classList.remove('hidden'); // Make it block or flex first
        modalElement.style.display = 'flex'; // Or 'block' depending on your modal overlay style
        setTimeout(() => modalElement.classList.add('visible'), 10); // Then trigger transition
    }

    function closeModal(modalElement) {
        if (!modalElement) return;
        modalElement.classList.remove('visible');
        setTimeout(() => {
            modalElement.classList.add('hidden');
            modalElement.style.display = 'none'; // Ensure it's fully hidden
        }, 250); // Match CSS transition duration
    }

    // --- Load User Data ---
    async function loadUserData() {
        const token = getToken();
        if (!token) {
            alert("You are not logged in. Redirecting to login.");
            window.location.href = 'login.html'; // Or your login page
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/api/profile`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                if (response.status === 401) {
                    alert("Session expired or invalid. Please login again.");
                    localStorage.removeItem('authToken');
                    window.location.href = 'login.html';
                } else {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                return;
            }

            const userData = await response.json();
            console.log("User data from backend:", userData);

            userNameDisplay.textContent = `${userData.firstName} ${userData.lastName}`;
            userPhoneNumberDisplay.innerHTML = `${userData.phone} <i class="fas fa-phone-alt fa-xs"></i>`;
            userEmailAddressDisplay.innerHTML = `${userData.email} <i class="fas fa-envelope fa-xs"></i>`;
            if (userData.profilePictureUrl) {
                // Prepend API_BASE_URL if it's a relative path and your API is on a different origin
                // If profilePictureUrl is already a full path or served from the same origin, this might not be needed.
                const picUrl = userData.profilePictureUrl.startsWith('http') ? userData.profilePictureUrl : `${API_BASE_URL}${userData.profilePictureUrl}`;
                userProfilePicDisplay.src = picUrl;
            } else {
                userProfilePicDisplay.src = "https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NHx8cHJvZmlsZSUyMHBpY3R1cmV8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=100&q=60"; // Default
            }
            
            // Update "Apply as Tasker" link visibility/text based on role
            if (userData.role === 'tasker' || userData.role === 'both' || userData.role === 'admin') {
                if (applyTaskerLink) applyTaskerLink.parentElement.style.display = 'none'; // Hide if already tasker/admin
            }


        } catch (error) {
            console.error("Failed to load user data:", error);
            alert("Failed to load profile data. Please try again later.");
            // Potentially redirect to login if it's an auth issue that wasn't caught as 401
        }
    }

    // --- Logout Logic ---
    if (logoutButton && logoutConfirmModal && logoutCancelBtn && logoutConfirmBtn) {
        logoutButton.addEventListener('click', () => openModal(logoutConfirmModal));
        logoutCancelBtn.addEventListener('click', () => closeModal(logoutConfirmModal));
        logoutConfirmBtn.addEventListener('click', async () => {
            const token = getToken();
            try {
                // Optional: Call a backend logout endpoint if you need to blacklist tokens
                // For simple JWT, just removing from client-side is often enough
                // await fetch(`${API_BASE_URL}/api/auth/logout`, { 
                //     method: 'POST', 
                //     headers: { 'Authorization': `Bearer ${token}` }
                // });

                console.log("User confirmed logout.");
                localStorage.removeItem('authToken'); // Remove token
                alert("Logging out...");
                closeModal(logoutConfirmModal);
                window.location.href = 'login.html'; // Redirect to login
            } catch (err) {
                console.error("Logout failed:", err);
                alert("Logout failed. Please try again.");
                // Still clear local storage and redirect as a fallback
                localStorage.removeItem('authToken');
                window.location.href = 'login.html';
            }
        });
        logoutConfirmModal.addEventListener('click', (e) => {
            if (e.target === logoutConfirmModal) closeModal(logoutConfirmModal);
        });
    }

    // --- Edit Profile Picture Logic ---
    if (editProfilePicBtn && profilePicInput) {
        editProfilePicBtn.addEventListener('click', () => {
            profilePicInput.click(); // Trigger file input click
        });

        profilePicInput.addEventListener('change', async (event) => {
            const file = event.target.files[0];
            if (!file) return;

            const token = getToken();
            if (!token) {
                alert("Authentication error. Please login again.");
                return;
            }

            const formData = new FormData();
            formData.append('profilePic', file); // 'profilePic' must match multer fieldname in backend

            try {
                const response = await fetch(`${API_BASE_URL}/api/profile/picture`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`
                        // 'Content-Type': 'multipart/form-data' is set automatically by browser for FormData
                    },
                    body: formData
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || `HTTP error! status: ${response.status}`);
                }
                
                // Prepend API_BASE_URL if necessary
                const newPicUrl = result.profilePictureUrl.startsWith('http') ? result.profilePictureUrl : `${API_BASE_URL}${result.profilePictureUrl}`;
                userProfilePicDisplay.src = newPicUrl;
                alert("Profile picture updated successfully!");

            } catch (error) {
                console.error("Failed to upload profile picture:", error);
                alert(`Failed to upload profile picture: ${error.message}`);
            } finally {
                profilePicInput.value = ''; // Reset file input
            }
        });
    }

    // --- Edit Contact Info Modal Logic ---
    if (editContactBtn && editContactModal && editContactCancelBtn && editContactForm) {
        editContactBtn.addEventListener('click', () => {
            // Populate modal form with current data
            document.getElementById('editPhoneNumber').value = userPhoneNumberDisplay.textContent.split(' ')[0].trim();
            document.getElementById('editEmailAddress').value = userEmailAddressDisplay.textContent.split(' ')[0].trim();
            openModal(editContactModal);
        });

        editContactCancelBtn.addEventListener('click', () => closeModal(editContactModal));

        editContactModal.addEventListener('click', (e) => {
            if (e.target === editContactModal) closeModal(editContactModal);
        });

        editContactForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            const token = getToken();
            if (!token) {
                alert("Authentication error. Please login again.");
                return;
            }

            const updatedData = {
                // Assuming your User model has firstName, lastName that you might want to update.
                // For now, we get them from the current display if not editable in this form.
                firstName: userNameDisplay.textContent.split(' ')[0], // Simple split, might need refinement
                lastName: userNameDisplay.textContent.split(' ').slice(1).join(' '), // Simple split
                phone: document.getElementById('editPhoneNumber').value,
                email: document.getElementById('editEmailAddress').value
            };

            try {
                const response = await fetch(`${API_BASE_URL}/api/profile`, {
                    method: 'PUT',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(updatedData)
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || `HTTP error! status: ${response.status}`);
                }

                // Update UI with data from response (best practice)
                const user = result.user;
                userNameDisplay.textContent = `${user.firstName} ${user.lastName}`;
                userPhoneNumberDisplay.innerHTML = `${user.phone} <i class="fas fa-phone-alt fa-xs"></i>`;
                userEmailAddressDisplay.innerHTML = `${user.email} <i class="fas fa-envelope fa-xs"></i>`;

                alert(result.message || "Contact information updated!");
                closeModal(editContactModal);

            } catch (error) {
                console.error("Failed to update contact info:", error);
                alert(`Failed to update contact info: ${error.message}`);
            }
        });
    }

    // --- Apply as Tasker Logic ---
    if (applyTaskerLink) {
        applyTaskerLink.addEventListener('click', async (event) => {
            event.preventDefault();
            const token = getToken();
            if (!token) {
                alert("Authentication error. Please login again.");
                return;
            }

            if (!confirm("Are you sure you want to apply to become a Tasker?")) {
                return;
            }

            try {
                const response = await fetch(`${API_BASE_URL}/api/profile/apply-tasker`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });
                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || `HTTP error! status: ${response.status}`);
                }

                alert(result.message);
                // Optionally, reload user data or update UI to reflect new role/status
                loadUserData(); // Reload data to reflect changes
                if (applyTaskerLink.parentElement) { // Hide the link after successful application
                    applyTaskerLink.parentElement.style.display = 'none';
                }


            } catch (error) {
                console.error("Failed to apply as tasker:", error);
                alert(`Failed to apply as tasker: ${error.message}`);
            }
        });
    }
    
    // --- Change Password (Placeholder for linking to change password UI/modal) ---
    const changePasswordLink = Array.from(document.querySelectorAll('.menu-link')).find(
        link => link.textContent.includes('Change Password')
    );

    if (changePasswordLink) {
        changePasswordLink.addEventListener('click', (e) => {
            e.preventDefault();
            // You would typically open a new modal for changing password
            // This modal would have fields for "Current Password", "New Password", "Confirm New Password"
            // And then make a PUT request to /api/profile/password
            alert("Change Password UI to be implemented (e.g., open a new modal).");
            // Example: openModal(document.getElementById('changePasswordModal'));
        });
    }


    // Initial load of user data when page loads
    loadUserData();
});