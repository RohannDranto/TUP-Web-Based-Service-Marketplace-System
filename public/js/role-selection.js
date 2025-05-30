const API_BASE_URL = 'http://localhost:3001';

document.addEventListener('DOMContentLoaded', function() {
    const roleCards = document.querySelectorAll('.role-card');
    const continueBtn = document.getElementById('continue-btn');
    let selectedRole = null;

    // Check if we have user data and token in localStorage
    const userData = JSON.parse(localStorage.getItem('user'));
    const token = localStorage.getItem('token');
    if (!userData || !token) {
        window.location.href = 'login.html';
        return;
    }

    roleCards.forEach(card => {
        card.addEventListener('click', () => {
            // Remove selected class from all cards
            roleCards.forEach(c => c.classList.remove('selected'));
            
            // Add selected class to clicked card
            card.classList.add('selected');
            
            // Enable continue button
            continueBtn.disabled = false;
            
            // Store selected role
            selectedRole = card.dataset.role;
        });
    });

    continueBtn.addEventListener('click', async () => {
        if (!selectedRole) return;

        try {
            continueBtn.disabled = true;
            continueBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Updating...';

            const response = await fetch(`${API_BASE_URL}/api/users/role`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ role: selectedRole })
            });

            const data = await response.json();

            if (response.ok) {
                // Update stored user data with new role
                const updatedUser = { ...userData, role: selectedRole };
                localStorage.setItem('user', JSON.stringify(updatedUser));

                // Show success message before redirecting
                const messageDiv = document.createElement('div');
                messageDiv.className = 'success-message';
                messageDiv.innerHTML = `<i class="fas fa-check-circle"></i><span>Role selected successfully! Completing your profile...</span>`;
                document.body.appendChild(messageDiv);
                
                // Redirect to profile completion after a short delay
                setTimeout(() => {
                    window.location.href = 'signup-step2.html';
                }, 1500);
            } else {
                throw new Error(data.message || 'Failed to update role');
            }
        } catch (error) {
            console.error('Error updating role:', error);
            alert(error.message || 'An error occurred. Please try again.');
            continueBtn.disabled = false;
            continueBtn.textContent = 'Continue';
        }
    });
});
