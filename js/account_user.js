// js/account_user.js
document.addEventListener('DOMContentLoaded', () => {
    const logoutButton = document.getElementById('logoutButton');
    const logoutConfirmModal = document.getElementById('logoutConfirmModal');
    const logoutCancelBtn = document.getElementById('logoutCancelBtn');
    const logoutConfirmBtn = document.getElementById('logoutConfirmBtn');

    const editProfilePicBtn = document.querySelector('.edit-profile-pic-btn');
    const userProfilePic = document.getElementById('userProfilePic');

    // Edit Contact Info Modal Elements
    const editContactBtn = document.querySelector('.btn-edit-contact');
    const editContactModal = document.getElementById('editContactModal');
    const editContactCancelBtn = document.getElementById('editContactCancelBtn');
    const editContactForm = document.getElementById('editContactForm');


    function openModal(modalElement) {
        if (!modalElement) return;
        modalElement.classList.remove('hidden');
        setTimeout(() => modalElement.classList.add('visible'), 10);
    }

    function closeModal(modalElement) {
        if (!modalElement) return;
        modalElement.classList.remove('visible');
        // Setting to hidden after transition ensures it's not tabbable
        // setTimeout(() => modalElement.classList.add('hidden'), 300); // If CSS doesn't fully hide
    }

    // --- Logout Logic ---
    if (logoutButton && logoutConfirmModal && logoutCancelBtn && logoutConfirmBtn) {
        logoutButton.addEventListener('click', () => openModal(logoutConfirmModal));
        logoutCancelBtn.addEventListener('click', () => closeModal(logoutConfirmModal));
        logoutConfirmBtn.addEventListener('click', () => {
            console.log("User confirmed logout.");
            alert("Logging out...");
            closeModal(logoutConfirmModal);
            // window.location.href = 'login.html';
        });
        logoutConfirmModal.addEventListener('click', (e) => {
            if (e.target === logoutConfirmModal) closeModal(logoutConfirmModal);
        });
    }

    // --- Edit Profile Picture Logic (Placeholder) ---
    if (editProfilePicBtn) {
        editProfilePicBtn.addEventListener('click', () => {
            alert("Profile picture editing functionality to be implemented.");
        });
    }

    // --- Edit Contact Info Modal Logic ---
    if (editContactBtn && editContactModal && editContactCancelBtn && editContactForm) {
        editContactBtn.addEventListener('click', () => {
            // Populate modal form with current data (if dynamic)
            document.getElementById('editPhoneNumber').value = document.getElementById('userPhoneNumber').textContent.split(' ')[0];
            document.getElementById('editEmailAddress').value = document.getElementById('userEmailAddress').textContent.split(' ')[0];
            openModal(editContactModal);
        });

        editContactCancelBtn.addEventListener('click', () => closeModal(editContactModal));

        editContactModal.addEventListener('click', (e) => { // Close on overlay click
            if (e.target === editContactModal) closeModal(editContactModal);
        });

        editContactForm.addEventListener('submit', (event) => {
            event.preventDefault();
            const newPhoneNumber = document.getElementById('editPhoneNumber').value;
            const newEmailAddress = document.getElementById('editEmailAddress').value;

            console.log("Saving contact info:", { newPhoneNumber, newEmailAddress });
            // TODO: Send data to backend to save

            // Update UI (assuming success)
            document.getElementById('userPhoneNumber').innerHTML = `${newPhoneNumber} <i class="fas fa-phone-alt fa-xs"></i>`;
            document.getElementById('userEmailAddress').innerHTML = `${newEmailAddress} <i class="fas fa-envelope fa-xs"></i>`;

            alert("Contact information updated (client-side)!");
            closeModal(editContactModal);
        });
    }


    // Placeholder for fetching and displaying dynamic user data from backend
    // function loadUserData() {
    //     const userData = {
    //         name: "Dianne Taguibao",
    //         phoneNumber: "0912-345-6789",
    //         emailAddress: "dianne.t@example.com",
    //         profilePicUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?..."
    //     };
    //     document.getElementById('userName').textContent = userData.name;
    //     document.getElementById('userPhoneNumber').innerHTML = `${userData.phoneNumber} <i class="fas fa-phone-alt fa-xs"></i>`;
    //     document.getElementById('userEmailAddress').innerHTML = `${userData.emailAddress} <i class="fas fa-envelope fa-xs"></i>`;
    //     if (userProfilePic) userProfilePic.src = userData.profilePicUrl;
    // }
    // loadUserData();
});