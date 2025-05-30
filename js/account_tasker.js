// js/account_tasker.js
document.addEventListener('DOMContentLoaded', () => {
    // --- Profile Display Elements ---
    const taskerNameDisplay = document.getElementById('taskerName');
    const taskerPhoneNumberDisplay = document.getElementById('taskerPhoneNumber');
    const taskerEmailAddressDisplay = document.getElementById('taskerEmailAddress');
    const taskerProfilePicDisplay = document.getElementById('taskerProfilePic');

    // --- Logout Modal Elements ---
    const logoutButton = document.getElementById('logoutButton');
    const logoutConfirmModal = document.getElementById('logoutConfirmModal');
    const logoutCancelBtn = document.getElementById('logoutCancelBtn');
    const logoutConfirmBtn = document.getElementById('logoutConfirmBtn');

    // --- Edit Profile Picture Elements ---
    const editProfilePicBtn = document.querySelector('.edit-profile-pic-btn');
    // Create file input dynamically (it's good practice to hide it and trigger via button)
    const profilePicInput = document.createElement('input');
    profilePicInput.type = 'file';
    profilePicInput.accept = 'image/*';
    profilePicInput.style.display = 'none'; // Hidden, triggered by button
    document.body.appendChild(profilePicInput); // Add to body to be part of DOM

    // --- Edit Contact Info Modal Elements (ensure these IDs match your HTML) ---
    const editContactBtn = document.querySelector('.btn-edit-contact');
    const editContactModal = document.getElementById('editContactModal');
    const editContactCancelBtn = document.getElementById('editContactCancelBtn');
    const editContactForm = document.getElementById('editContactForm');

    // --- Change Password Link ---
    const changePasswordLink = document.getElementById('changePasswordLink');


    // --- Static Data to Display ---
    const staticTaskerProfile = {
        name: "Jeanesa Dugang",
        phone: "0987-654-3210", // You can change this default phone
        email: "jeanesa.dugang@tup.edu.ph",
        profilePicUrl: "https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=126&h=126&dpr=1" // Female profile picture
    };

    // --- Generic Modal Open/Close Functions (Improved from your version for transitions) ---
    function openModal(modalElement) {
        if (!modalElement) {
            console.warn("Attempted to open a non-existent modal:", modalElement);
            return;
        }
        modalElement.classList.remove('hidden');
        modalElement.style.display = 'flex'; // Make it flex (or block) for centering
        setTimeout(() => { // Allow display property to take effect before transition
            modalElement.classList.add('visible');
        }, 10);
    }

    function closeModal(modalElement) {
        if (!modalElement) {
            console.warn("Attempted to close a non-existent modal:", modalElement);
            return;
        }
        modalElement.classList.remove('visible');
        // Wait for CSS transition to finish before setting display:none
        // The timeout should match your CSS transition duration for the modal overlay opacity
        setTimeout(() => {
            modalElement.classList.add('hidden');
            modalElement.style.display = 'none'; // Fully hide after transition
        }, 250); // Assuming 0.25s transition from your CSS
    }

    // --- Function to Load Static Data into the Page ---
    function loadTaskerData() {
        if (taskerNameDisplay) {
            taskerNameDisplay.textContent = staticTaskerProfile.name;
        }
        if (taskerPhoneNumberDisplay) {
            taskerPhoneNumberDisplay.innerHTML = `${staticTaskerProfile.phone} <i class="fas fa-phone-alt fa-xs"></i>`;
        }
        if (taskerEmailAddressDisplay) {
            taskerEmailAddressDisplay.innerHTML = `${staticTaskerProfile.email} <i class="fas fa-envelope fa-xs"></i>`;
        }
        if (taskerProfilePicDisplay) {
            taskerProfilePicDisplay.src = staticTaskerProfile.profilePicUrl;
        }

        // Also pre-fill the edit contact modal form fields
        if (editContactForm) {
            const phoneInput = editContactForm.querySelector('#editPhoneNumber');
            const emailInput = editContactForm.querySelector('#editEmailAddress');
            if (phoneInput) phoneInput.value = staticTaskerProfile.phone;
            if (emailInput) emailInput.value = staticTaskerProfile.email;
        }
        console.log("Static tasker data loaded.");
    }

    // --- Logout Logic (from your provided JS) ---
    if (logoutButton && logoutConfirmModal && logoutCancelBtn && logoutConfirmBtn) {
        logoutButton.addEventListener('click', (event) => {
            event.preventDefault();
            openModal(logoutConfirmModal);
        });
        logoutCancelBtn.addEventListener('click', (event) => {
            event.preventDefault();
            closeModal(logoutConfirmModal);
        });
        logoutConfirmBtn.addEventListener('click', (event) => {
            event.preventDefault();
            console.log("Tasker confirmed logout.");
            alert("Logging out tasker... (Frontend Only)");
            closeModal(logoutConfirmModal);
            // window.location.href = 'login.html'; // Example redirect - uncomment when login page exists
        });
        logoutConfirmModal.addEventListener('click', (event) => { // Close on overlay click
            if (event.target === logoutConfirmModal) {
                closeModal(logoutConfirmModal);
            }
        });
    } else {
        console.warn("Logout related elements for tasker not all found. Check HTML IDs.");
    }

    // --- Edit Profile Picture Logic (Frontend Only) ---
    if (editProfilePicBtn && profilePicInput && taskerProfilePicDisplay) {
        editProfilePicBtn.addEventListener('click', () => {
            console.log("Edit tasker profile picture button clicked.");
            profilePicInput.click(); // Trigger hidden file input
        });

        profilePicInput.addEventListener('change', (event) => {
            const file = event.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    taskerProfilePicDisplay.src = e.target.result; // Update image preview
                    // Optionally update the static object if you want this change to "persist" in the session
                    // staticTaskerProfile.profilePicUrl = e.target.result; // This would be a data URL
                }
                reader.readAsDataURL(file);
                alert("Profile picture preview updated! (Frontend Only - No Save)");
            }
            profilePicInput.value = ''; // Reset input for next time
        });
    } else {
        console.warn("Profile picture editing elements not all found. Check HTML.");
    }

    // --- Edit Contact Info Modal Logic (Frontend Only) ---
    if (editContactBtn && editContactModal && editContactCancelBtn && editContactForm) {
        editContactBtn.addEventListener('click', () => {
            // Ensure modal form is populated with current data before showing
            const phoneInput = editContactForm.querySelector('#editPhoneNumber');
            const emailInput = editContactForm.querySelector('#editEmailAddress');
            if (phoneInput) phoneInput.value = taskerPhoneNumberDisplay.textContent.split(' ')[0].trim(); // Get current value from display
            if (emailInput) emailInput.value = taskerEmailAddressDisplay.textContent.split(' ')[0].trim(); // Get current value from display

            openModal(editContactModal);
        });

        editContactCancelBtn.addEventListener('click', () => {
            closeModal(editContactModal);
        });

        editContactModal.addEventListener('click', (event) => { // Close on overlay click
            if (event.target === editContactModal) {
                closeModal(editContactModal);
            }
        });

        editContactForm.addEventListener('submit', (event) => {
            event.preventDefault();
            const updatedPhone = editContactForm.querySelector('#editPhoneNumber').value;
            const updatedEmail = editContactForm.querySelector('#editEmailAddress').value;

            // Update the UI directly
            if (taskerPhoneNumberDisplay) {
                taskerPhoneNumberDisplay.innerHTML = `${updatedPhone} <i class="fas fa-phone-alt fa-xs"></i>`;
            }
            if (taskerEmailAddressDisplay) {
                taskerEmailAddressDisplay.innerHTML = `${updatedEmail} <i class="fas fa-envelope fa-xs"></i>`;
            }

            // Optionally, update the static object if needed for other interactions during the session
            // staticTaskerProfile.phone = updatedPhone;
            // staticTaskerProfile.email = updatedEmail;

            alert("Contact information updated! (Frontend Only - No Save)");
            closeModal(editContactModal);
        });
    } else {
        console.warn("Edit contact info modal elements not all found. Check HTML IDs and classes.");
    }

    // --- Change Password Link (Placeholder) ---
    if (changePasswordLink) {
        changePasswordLink.addEventListener('click', (e) => {
            e.preventDefault();
            alert("Change Password functionality to be implemented (will require backend).");
        });
    }


    // --- Initial load of tasker data ---
    loadTaskerData();
});