// js/account_user.js
document.addEventListener('DOMContentLoaded', () => {
    const logoutButton = document.getElementById('logoutButton');
    const logoutConfirmModal = document.getElementById('logoutConfirmModal');
    const logoutCancelBtn = document.getElementById('logoutCancelBtn');
    const logoutConfirmBtn = document.getElementById('logoutConfirmBtn');

    const editProfilePicBtn = document.querySelector('.edit-profile-pic-btn');
    const userProfilePicDisplay = document.getElementById('userProfilePic');
    const profilePicInput = document.createElement('input');
    profilePicInput.type = 'file';
    profilePicInput.accept = 'image/*';
    profilePicInput.style.display = 'none';
    document.body.appendChild(profilePicInput);

    const editContactBtn = document.querySelector('.btn-edit-contact');
    const editContactModal = document.getElementById('editContactModal');
    const editContactCancelBtn = document.getElementById('editContactCancelBtn');
    const editContactForm = document.getElementById('editContactForm');

    const userNameDisplay = document.getElementById('userName');
    const userPhoneNumberDisplay = document.getElementById('userPhoneNumber');
    const userEmailAddressDisplay = document.getElementById('userEmailAddress');

    const applyTaskerLink = document.querySelector('.apply-tasker-link');
    const changePasswordLinkUser = document.getElementById('changePasswordLinkUser'); // From HTML update

    // --- Mock localStorage for token if needed for other functionalities ---
    // If you have a login page that sets this, you can remove this mock.
    if (!localStorage.getItem('authToken')) {
        localStorage.setItem('authToken', 'fake-user-token-for-dev');
    }
    // We'll keep getToken for logout, but it's not used for data fetching/updating anymore
    function getToken() {
        return localStorage.getItem('authToken');
    }

    // API_BASE_URL is not used for static data
    // const API_BASE_URL = '';

    function openModal(modalElement) {
        if (!modalElement) return;
        modalElement.classList.remove('hidden');
        modalElement.style.display = 'flex';
        setTimeout(() => modalElement.classList.add('visible'), 10);
    }

    function closeModal(modalElement) {
        if (!modalElement) return;
        modalElement.classList.remove('visible');
        setTimeout(() => {
            modalElement.classList.add('hidden');
            modalElement.style.display = 'none';
        }, 250);
    }

    // --- Load Static User Data ---
    function loadUserData() {
        console.log("Loading static user data (Kianna Gragg)...");
        const staticUser = {
            firstName: "Kianna",
            lastName: "Gragg",
            phone: "0999-888-7777",
            email: "kianna.gragg@tup.edu.ph",
            profilePictureUrl: "https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=126&h=126&dpr=1" // Female profile picture
        };

        if (userNameDisplay) {
            userNameDisplay.textContent = `${staticUser.firstName} ${staticUser.lastName}`;
        }
        if (userPhoneNumberDisplay) {
            userPhoneNumberDisplay.innerHTML = `${staticUser.phone} <i class="fas fa-phone-alt fa-xs"></i>`;
        }
        if (userEmailAddressDisplay) {
            userEmailAddressDisplay.innerHTML = `${staticUser.email} <i class="fas fa-envelope fa-xs"></i>`;
        }
        if (userProfilePicDisplay) {
            userProfilePicDisplay.src = staticUser.profilePictureUrl;
        }

        // Populate edit contact modal with static data
        if (editContactForm) {
            const phoneInput = editContactForm.querySelector('#editPhoneNumber');
            const emailInput = editContactForm.querySelector('#editEmailAddress');
            if (phoneInput) phoneInput.value = staticUser.phone;
            if (emailInput) emailInput.value = staticUser.email;
        }

        // "Apply as Tasker" link will remain visible by default (no role check)
        if (applyTaskerLink) {
            // applyTaskerLink.parentElement.style.display = 'block'; // Ensure it's visible
            console.log("'Apply as Tasker' link is visible by default (frontend only).");
        }
        console.log("Static user data loaded.");
    }

    // --- Logout Logic (Frontend Only) ---
    if (logoutButton && logoutConfirmModal && logoutCancelBtn && logoutConfirmBtn) {
        logoutButton.addEventListener('click', () => openModal(logoutConfirmModal));
        logoutCancelBtn.addEventListener('click', () => closeModal(logoutConfirmModal));
        logoutConfirmBtn.addEventListener('click', () => {
            console.log("User confirmed logout.");
            localStorage.removeItem('authToken'); // Remove token
            alert("Logging out... (Frontend Only)");
            closeModal(logoutConfirmModal);
            window.location.href = 'login.html'; // Redirect to login
        });
        logoutConfirmModal.addEventListener('click', (e) => {
            if (e.target === logoutConfirmModal) closeModal(logoutConfirmModal);
        });
    }

    // --- Edit Profile Picture Logic (Frontend Only) ---
    if (editProfilePicBtn && profilePicInput && userProfilePicDisplay) {
        editProfilePicBtn.addEventListener('click', () => {
            profilePicInput.click();
        });

        profilePicInput.addEventListener('change', (event) => {
            const file = event.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (e) => {
                userProfilePicDisplay.src = e.target.result;
            }
            reader.readAsDataURL(file);
            alert("Profile picture preview updated! (Frontend Only - No Save)");
            profilePicInput.value = ''; // Reset file input
        });
    }

    // --- Edit Contact Info Modal Logic (Frontend Only) ---
    if (editContactBtn && editContactModal && editContactCancelBtn && editContactForm) {
        editContactBtn.addEventListener('click', () => {
            // Populate modal form with current display data
            const currentPhone = userPhoneNumberDisplay.textContent.split(' ')[0].trim();
            const currentEmail = userEmailAddressDisplay.textContent.split(' ')[0].trim();
            editContactForm.querySelector('#editPhoneNumber').value = currentPhone;
            editContactForm.querySelector('#editEmailAddress').value = currentEmail;
            openModal(editContactModal);
        });

        editContactCancelBtn.addEventListener('click', () => closeModal(editContactModal));

        editContactModal.addEventListener('click', (e) => {
            if (e.target === editContactModal) closeModal(editContactModal);
        });

        editContactForm.addEventListener('submit', (event) => {
            event.preventDefault();
            const updatedPhone = editContactForm.querySelector('#editPhoneNumber').value;
            const updatedEmail = editContactForm.querySelector('#editEmailAddress').value;
            // const currentName = userNameDisplay.textContent; // Name is not edited in this modal

            // Update UI directly
            // userNameDisplay.textContent remains Kianna Gragg as it's not part of this form
            userPhoneNumberDisplay.innerHTML = `${updatedPhone} <i class="fas fa-phone-alt fa-xs"></i>`;
            userEmailAddressDisplay.innerHTML = `${updatedEmail} <i class="fas fa-envelope fa-xs"></i>`;

            alert("Contact information updated! (Frontend Only - No Save)");
            closeModal(editContactModal);
        });
    }

    // --- Apply as Tasker Logic (Frontend Only) ---
    if (applyTaskerLink) {
        applyTaskerLink.addEventListener('click', (event) => {
            event.preventDefault();
            // No token check needed for frontend-only version
            if (confirm("Are you sure you want to apply to become a Tasker? (This is a simulation)")) {
                alert("Application submitted! (Frontend Only - No actual submission)");
                // Optionally, you could hide the link or change its text on the frontend
                // if (applyTaskerLink.parentElement) {
                // applyTaskerLink.innerHTML = '<i class="fas fa-check menu-icon"></i> Application Sent (Simulated)';
                // applyTaskerLink.style.pointerEvents = 'none'; // Make it unclickable
                // }
            }
        });
    }

    // --- Change Password (Placeholder) ---
    if (changePasswordLinkUser) {
        changePasswordLinkUser.addEventListener('click', (e) => {
            e.preventDefault();
            alert("Change Password UI to be implemented (e.g., open a new modal). This will require backend interaction later.");
        });
    }

    // Initial load of user data when page loads
    loadUserData();
});