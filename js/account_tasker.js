// js/account_tasker.js
document.addEventListener('DOMContentLoaded', () => {
    const logoutButton = document.getElementById('logoutButton');
    const logoutConfirmModal = document.getElementById('logoutConfirmModal');
    const logoutCancelBtn = document.getElementById('logoutCancelBtn');
    const logoutConfirmBtn = document.getElementById('logoutConfirmBtn');

    const editProfilePicBtn = document.querySelector('.edit-profile-pic-btn');
    const taskerProfilePic = document.getElementById('taskerProfilePic'); // For tasker's pic

    // --- Generic Modal Open/Close Functions (same as account_user.js) ---
    function openModal(modalElement) {
        if (!modalElement) {
            console.warn("Attempted to open a non-existent modal:", modalElement);
            return;
        }
        modalElement.classList.remove('hidden');
        setTimeout(() => {
            modalElement.classList.add('visible');
        }, 10);
    }

    function closeModal(modalElement) {
        if (!modalElement) {
            console.warn("Attempted to close a non-existent modal:", modalElement);
            return;
        }
        modalElement.classList.remove('visible');
        modalElement.addEventListener('transitionend', function handleTransitionEnd() {
            if (!modalElement.classList.contains('visible')) {
                modalElement.classList.add('hidden');
            }
            modalElement.removeEventListener('transitionend', handleTransitionEnd);
        }, { once: true });
        setTimeout(() => {
             if (!modalElement.classList.contains('visible')) {
                modalElement.classList.add('hidden');
            }
        }, 300);
    }

    // --- Logout Logic (same as account_user.js) ---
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
            alert("Logging out tasker..."); // Placeholder
            closeModal(logoutConfirmModal);
            // window.location.href = 'login.html'; // Example redirect
        });

        logoutConfirmModal.addEventListener('click', (event) => {
            if (event.target === logoutConfirmModal) {
                closeModal(logoutConfirmModal);
            }
        });
    } else {
        console.warn("Logout related elements for tasker not all found.");
    }

    // --- Edit Profile Picture Logic (Placeholder, same as account_user.js) ---
    if (editProfilePicBtn) {
        editProfilePicBtn.addEventListener('click', () => {
            console.log("Edit tasker profile picture button clicked.");
            alert("Tasker profile picture editing functionality to be implemented.");
            // Similar logic to user profile pic edit if needed
        });
    }

    // Placeholder for fetching and displaying dynamic tasker data
    // function loadTaskerData() {
    //     const taskerData = {
    //         name: "Michael Cruz",
    //         phoneNumber: "0912-345-6789",
    //         profilePicUrl: "https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?..."
    //     };
    //     document.getElementById('taskerName').textContent = taskerData.name;
    //     document.getElementById('taskerPhoneNumber').textContent = taskerData.phoneNumber;
    //     if (taskerProfilePic) taskerProfilePic.src = taskerData.profilePicUrl;
    // }
    // loadTaskerData();
});