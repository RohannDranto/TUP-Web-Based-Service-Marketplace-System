    document.addEventListener('DOMContentLoaded', async () => {
        // Check if user is admin
        const token = localStorage.getItem('token');
        const user = JSON.parse(localStorage.getItem('user'));
        
        if (!token || !user || user.role !== 'admin') {
            window.location.href = 'login.html';
            return;
        }

        // Set admin name in the header
        document.querySelector('.admin-name').textContent = `${user.firstName} ${user.lastName}`;

        // Initialize the admin interface
        initializeAdminInterface();
        loadUsers();
    });

    // Initialize admin interface components
    function initializeAdminInterface() {
        // Navigation
        const navItems = document.querySelectorAll('.nav-item[data-section]');
        navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const section = item.dataset.section;
                showSection(section);
                
                // Update active state
                navItems.forEach(nav => nav.classList.remove('active'));
                item.classList.add('active');
            });
        });

        // Search functionality
        const searchInput = document.getElementById('search-users');
        searchInput.addEventListener('input', debounce(handleSearch, 300));

        // Status filter
        const statusFilter = document.getElementById('status-filter');
        statusFilter.addEventListener('change', () => loadUsers());

        // Logout
        const logoutBtn = document.getElementById('logout-btn');
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            handleLogout();
        });

        // Modal close button
        const closeModal = document.querySelector('.close-modal');
        closeModal.addEventListener('click', () => {
            document.getElementById('user-details-modal').style.display = 'none';
        });
    }

    // Show selected section
    function showSection(sectionId) {
        const sections = document.querySelectorAll('.content-section');
        sections.forEach(section => {
            section.classList.add('hidden');
        });
        document.getElementById(`${sectionId}-section`).classList.remove('hidden');
    }

    // Load users from the API
    async function loadUsers() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('http://localhost:3000/api/users', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.status === 401) {
                // Token expired or invalid
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = 'login.html';
                return;
            }

            if (!response.ok) {
                throw new Error('Failed to fetch users');
            }

            const users = await response.json();
            displayUsers(users);
        } catch (error) {
            console.error('Error loading users:', error);
            showError('Failed to load users. Please try again.');
        }
    }

    // Display users in the table
    function displayUsers(users) {
        const tbody = document.getElementById('users-table-body');
        const statusFilter = document.getElementById('status-filter').value;
        
        // Filter users based on status and exclude admins
        const filteredUsers = (statusFilter === 'all' 
            ? users 
            : users.filter(user => user.status === statusFilter)
        ).filter(user => user.role !== 'admin');

        tbody.innerHTML = filteredUsers.map(user => `
            <tr>
                <td>${user.firstName} ${user.lastName}</td>
                <td>${user.email}</td>
                <td>
                    <span class="status-badge status-${user.status}">
                        ${user.status}
                    </span>
                </td>
                <td>
                    <span class="status-badge ${user.isVerified ? 'status-active' : 'status-pending'}">
                        ${user.isVerified ? 'Verified' : 'Pending'}
                    </span>
                </td>
                <td>
                    <button class="action-btn view-btn" onclick="viewUserDetails('${user._id}')">
                        View
                    </button>
                    ${!user.isVerified ? `
                        <button class="action-btn verify-btn" onclick="verifyUser('${user._id}')">
                            Verify
                        </button>
                    ` : ''}
                    ${user.status === 'suspended' ? `
                        <button class="action-btn unsuspend-btn" onclick="showUnsuspendModal('${user._id}')">
                            Unsuspend
                        </button>
                    ` : `
                        <button class="action-btn suspend-btn" onclick="showSuspendModal('${user._id}')">
                            Suspend
                        </button>
                    `}
                </td>
            </tr>
        `).join('');
    }

    // Function to view user details
    async function viewUserDetails(userId) {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                showError('Authentication required');
                return;
            }

            const response = await fetch(`http://localhost:3000/api/users/${userId}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error('Failed to fetch user details');
            }

            const user = await response.json();
            // Update modal content
            const modal = document.getElementById('user-details-modal');
            const modalName = document.getElementById('modal-user-name');
            const modalEmail = document.getElementById('modal-user-email');
            const modalPhone = document.getElementById('modal-user-phone');
            const modalStatus = document.getElementById('modal-user-status');
            const modalStudentId = document.getElementById('modal-student-id');
            const verifyBtn = document.getElementById('verify-user-btn');
            const suspendBtn = document.getElementById('suspend-user-btn');

            modalName.textContent = `${user.firstName} ${user.lastName}`;
            modalEmail.textContent = user.email;
            modalPhone.textContent = user.phone;
            modalStatus.textContent = user.status;
            // Show student ID image if present
            if (user.studentIdUrl) {
                // Only use the filename if the value is not a full URL
                const filename = user.studentIdUrl.startsWith('/uploads/student_ids/')
                  ? user.studentIdUrl.split('/').pop()
                  : user.studentIdUrl;
                modalStudentId.src = `/uploads/student_ids/${filename}`;
                modalStudentId.style.display = 'block';
            } else {
                modalStudentId.style.display = 'none';
            }
            if (verifyBtn) {
                verifyBtn.style.display = user.isVerified ? 'none' : 'block';
                verifyBtn.onclick = () => verifyUser(user._id);
            }
            if (suspendBtn) {
                suspendBtn.style.display = user.status === 'suspended' ? 'none' : 'block';
                suspendBtn.textContent = user.status === 'suspended' ? 'Unsuspend' : 'Suspend';
                suspendBtn.onclick = () => suspendUser(user._id);
            }
            // Show modal
            modal.style.display = 'flex';
        } catch (error) {
            console.error('Error viewing user:', error);
            showError('Failed to load user details. Please try again.');
        }
    }

    // Verify user
    async function verifyUser(userId) {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`http://localhost:3000/api/users/${userId}/verify`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error('Failed to verify user');
            }

            showSuccess('User verified successfully');
            loadUsers();
            document.getElementById('user-details-modal').style.display = 'none';
        } catch (error) {
            console.error('Error verifying user:', error);
            showError('Failed to verify user. Please try again.');
        }
    }

    // Suspend/Unsuspend user
    async function suspendUser(userId) {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`http://localhost:3000/api/users/${userId}/status`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    status: 'suspended'
                })
            });

            if (!response.ok) {
                throw new Error('Failed to update user status');
            }

            showSuccess('User status updated successfully');
            loadUsers();
            document.getElementById('user-details-modal').style.display = 'none';
        } catch (error) {
            console.error('Error updating user status:', error);
            showError('Failed to update user status. Please try again.');
        }
    }

    // Unsuspend user
    async function unsuspendUser(userId) {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`http://localhost:3000/api/users/${userId}/status`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    status: 'active'
                })
            });

            if (!response.ok) {
                throw new Error('Failed to unsuspend user');
            }

            showSuccess('User unsuspended successfully');
            loadUsers();
            document.getElementById('user-details-modal').style.display = 'none';
        } catch (error) {
            console.error('Error unsuspending user:', error);
            showError('Failed to unsuspend user. Please try again.');
        }
    }

    // Handle search
    function handleSearch(e) {
        const searchTerm = e.target.value.toLowerCase();
        const rows = document.querySelectorAll('#users-table-body tr');

        rows.forEach(row => {
            const text = row.textContent.toLowerCase();
            row.style.display = text.includes(searchTerm) ? '' : 'none';
        });
    }

    // Handle logout
    function handleLogout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    }

    // Function to show error messages
    function showError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.innerHTML = `
            <i class="fas fa-exclamation-circle"></i>
            <span>${message}</span>
        `;
        document.body.appendChild(errorDiv);

        // Add styles for error message
        const style = document.createElement('style');
        style.textContent = `
            .error-message {
                position: fixed;
                top: 20px;
                left: 50%;
                transform: translateX(-50%);
                background-color: #d63031;
                color: white;
                padding: 15px 20px;
                border-radius: 8px;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
                display: flex;
                align-items: center;
                gap: 8px;
                z-index: 1000;
                animation: slideIn 0.3s ease-out;
            }

            @keyframes slideIn {
                from {
                    transform: translateX(-50%) translateY(-20px);
                    opacity: 0;
                }
                to {
                    transform: translateX(-50%) translateY(0);
                    opacity: 1;
                }
            }
        `;
        document.head.appendChild(style);

        // Remove error message after 3 seconds
        setTimeout(() => {
            errorDiv.remove();
        }, 3000);
    }

    // Function to show success messages
    function showSuccess(message) {
        const successDiv = document.createElement('div');
        successDiv.className = 'success-message';
        successDiv.innerHTML = `
            <i class="fas fa-check-circle"></i>
            <span>${message}</span>
        `;
        document.body.appendChild(successDiv);

        // Add styles for success message
        const style = document.createElement('style');
        style.textContent = `
            .success-message {
                position: fixed;
                top: 20px;
                left: 50%;
                transform: translateX(-50%);
                background-color: #00b894;
                color: white;
                padding: 15px 20px;
                border-radius: 8px;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
                display: flex;
                align-items: center;
                gap: 8px;
                z-index: 1000;
                animation: slideIn 0.3s ease-out;
            }
        `;
        document.head.appendChild(style);

        // Remove success message after 3 seconds
        setTimeout(() => {
            successDiv.remove();
        }, 3000);
    }

    // Utility function for debouncing
    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    // Add event listener for modal close button
    document.addEventListener('DOMContentLoaded', () => {
        const closeModal = document.querySelector('.close-modal');
        if (closeModal) {
            closeModal.addEventListener('click', () => {
                const modal = document.getElementById('user-details-modal');
                if (modal) {
                    modal.style.display = 'none';
                }
            });
        }

        // Close modal when clicking outside
        window.addEventListener('click', (e) => {
            const modal = document.getElementById('user-details-modal');
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    });

    // Add modal HTML for suspension and unsuspension confirmation if not present
    if (!document.getElementById('suspend-modal')) {
        const suspendModal = document.createElement('div');
        suspendModal.id = 'suspend-modal';
        suspendModal.className = 'modal';
        suspendModal.innerHTML = `
            <div class="modal-content admin-modal-content">
                <div class="modal-header">
                    <h3>Suspend User?</h3>
                    <button class="close-modal" id="close-suspend-modal">&times;</button>
                </div>
                <div class="modal-body">
                    <p>Are you sure you want to suspend this user?</p>
                    <label for="suspend-reason">Reason:</label>
                    <select id="suspend-reason" style="width: 100%; margin-bottom: 10px;">
                        <option value="Suspicious activity">Suspicious activity</option>
                        <option value="Policy violation">Policy violation</option>
                        <option value="User request">User request</option>
                        <option value="Other">Other</option>
                    </select>
                    <input type="text" id="suspend-other-reason" placeholder="Enter reason..." style="width: 100%; display: none; margin-bottom: 10px;" />
                </div>
                <div class="modal-actions" style="justify-content: flex-end; gap: 10px;">
                    <button class="action-btn" id="cancel-suspend-btn">Cancel</button>
                    <button class="action-btn suspend-btn" id="next-suspend-btn">Confirm Suspension</button>
                </div>
            </div>
        `;
        document.body.appendChild(suspendModal);
    }
    if (!document.getElementById('unsuspend-modal')) {
        const unsuspendModal = document.createElement('div');
        unsuspendModal.id = 'unsuspend-modal';
        unsuspendModal.className = 'modal';
        unsuspendModal.innerHTML = `
            <div class="modal-content admin-modal-content">
                <div class="modal-header">
                    <h3>Unsuspend User?</h3>
                    <button class="close-modal" id="close-unsuspend-modal">&times;</button>
                </div>
                <div class="modal-body">
                    <p>Are you sure you want to unsuspend this user?</p>
                    <label class="unsuspend-note-label" for="unsuspend-note">Optional: Add a note or reason</label>
                    <input type="text" id="unsuspend-note" class="unsuspend-note-input" placeholder="e.g., Issue resolved, User appealed, etc." />
                </div>
                <div class="modal-actions" style="justify-content: flex-end; gap: 10px;">
                    <button class="action-btn" id="cancel-unsuspend-btn">Cancel</button>
                    <button class="action-btn unsuspend-btn" id="next-unsuspend-btn">Confirm Unsuspension</button>
                </div>
            </div>
        `;
        document.body.appendChild(unsuspendModal);
    }
    if (!document.getElementById('admin-password-modal')) {
        const passwordModal = document.createElement('div');
        passwordModal.id = 'admin-password-modal';
        passwordModal.className = 'modal';
        passwordModal.innerHTML = `
            <div class="modal-content admin-modal-content">
                <div class="modal-header">
                    <h3>Admin Password Required</h3>
                    <button class="close-modal" id="close-password-modal">&times;</button>
                </div>
                <div class="modal-body">
                    <label for="admin-password-input">Please enter your password to confirm:</label>
                    <input type="password" id="admin-password-input" placeholder="Enter your password" style="width: 100%; margin-bottom: 10px;" />
                </div>
                <div class="modal-actions" style="justify-content: flex-end; gap: 10px;">
                    <button class="action-btn" id="cancel-password-btn">Cancel</button>
                    <button class="action-btn" id="confirm-password-btn">Confirm</button>
                </div>
            </div>
        `;
        document.body.appendChild(passwordModal);
    }

    let suspendUserId = null;
    let suspendReason = '';
    let suspendAction = null; // 'suspend' or 'unsuspend'

    // Show suspend modal
    function showSuspendModal(userId) {
        suspendUserId = userId;
        suspendAction = 'suspend';
        document.getElementById('suspend-modal').style.display = 'flex';
        document.getElementById('suspend-reason').value = 'Suspicious activity';
        document.getElementById('suspend-other-reason').style.display = 'none';
        document.getElementById('suspend-other-reason').value = '';
        centerModal('suspend-modal');
    }
    // Show unsuspend modal
    function showUnsuspendModal(userId) {
        suspendUserId = userId;
        suspendAction = 'unsuspend';
        document.getElementById('unsuspend-modal').style.display = 'flex';
        centerModal('unsuspend-modal');
    }
    // Center modal utility
    function centerModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.alignItems = 'center';
            modal.style.justifyContent = 'center';
        }
    }
    // Hide all modals
    function hideAllModals() {
        document.getElementById('suspend-modal').style.display = 'none';
        document.getElementById('unsuspend-modal').style.display = 'none';
        document.getElementById('admin-password-modal').style.display = 'none';
        suspendUserId = null;
        suspendReason = '';
        suspendAction = null;
    }

    // Event listeners for modal navigation
    if (!window._suspendModalListenersAdded) {
        document.addEventListener('click', function(e) {
            if ([
                'close-suspend-modal', 'cancel-suspend-btn',
                'close-unsuspend-modal', 'cancel-unsuspend-btn',
                'close-password-modal', 'cancel-password-btn'
            ].includes(e.target.id)) {
                hideAllModals();
            }
            if (e.target.id === 'suspend-modal' || e.target.id === 'unsuspend-modal' || e.target.id === 'admin-password-modal') {
                hideAllModals();
            }
        });
        // Reason dropdown logic
        document.getElementById('suspend-reason').addEventListener('change', function(e) {
            const otherInput = document.getElementById('suspend-other-reason');
            if (e.target.value === 'Other') {
                otherInput.style.display = 'block';
            } else {
                otherInput.style.display = 'none';
                otherInput.value = '';
            }
        });
        // Next (suspend) button
        document.getElementById('next-suspend-btn').addEventListener('click', function() {
            suspendReason = document.getElementById('suspend-reason').value === 'Other'
                ? document.getElementById('suspend-other-reason').value.trim()
                : document.getElementById('suspend-reason').value;
            if (!suspendReason) {
                showError('Please provide a reason for suspension.');
                return;
            }
            document.getElementById('suspend-modal').style.display = 'none';
            document.getElementById('user-details-modal').style.display = 'none';
            document.getElementById('admin-password-modal').style.display = 'flex';
            centerModal('admin-password-modal');
            document.getElementById('admin-password-input').value = '';
        });
        // Next (unsuspend) button
        document.getElementById('next-unsuspend-btn').addEventListener('click', function() {
            // Get the optional note
            suspendReason = document.getElementById('unsuspend-note').value.trim();
            document.getElementById('unsuspend-modal').style.display = 'none';
            document.getElementById('user-details-modal').style.display = 'none';
            document.getElementById('admin-password-modal').style.display = 'flex';
            centerModal('admin-password-modal');
            document.getElementById('admin-password-input').value = '';
            // Set a flag to indicate unsuspend
            window._pendingUnsuspend = true;
        });
        // Confirm password button
        document.getElementById('confirm-password-btn').addEventListener('click', async function() {
            const password = document.getElementById('admin-password-input').value;
            if (!password) {
                showError('Please enter your password.');
                return;
            }
            // Security check: verify admin password
            const token = localStorage.getItem('token');
            const user = JSON.parse(localStorage.getItem('user'));
            const verifyRes = await fetch('http://localhost:3000/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: user.email, password })
            });
            if (!verifyRes.ok) {
                showError('Incorrect admin password.');
                return;
            }
            // Suspend or unsuspend user
            try {
                if (suspendAction === 'suspend') {
                    const response = await fetch(`http://localhost:3000/api/users/${suspendUserId}/status`, {
                        method: 'PUT',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            status: 'suspended',
                            reason: suspendReason
                        })
                    });
                    if (!response.ok) throw new Error('Failed to suspend user');
                    showSuccess('User successfully suspended');
                } else if (suspendAction === 'unsuspend' || window._pendingUnsuspend) {
                    const response = await fetch(`http://localhost:3000/api/users/${suspendUserId}/status`, {
                        method: 'PUT',
                        headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            status: 'active',
                            note: suspendReason // send note if provided
                        })
                    });
                    if (!response.ok) throw new Error('Failed to unsuspend user');
                    showSuccess('User successfully unsuspended');
                    window._pendingUnsuspend = false;
                }
                hideAllModals();
                loadUsers();
                document.getElementById('user-details-modal').style.display = 'none';
            } catch (error) {
                showError('Failed to update user status. Please try again.');
            }
        });
        window._suspendModalListenersAdded = true;
    }

    // Add improved modal centering CSS
    (function addAdminModalCSS() {
        const style = document.createElement('style');
        style.innerHTML = `
        .modal { display: none; position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.35); z-index: 9999; align-items: center; justify-content: center; }
        .modal-content.admin-modal-content { background: #fff; border-radius: 12px; padding: 2rem 2.5rem; box-shadow: 0 2px 16px rgba(0,0,0,0.15); min-width: 320px; max-width: 95vw; text-align: left; position: relative; margin: 0 auto; }
        .modal > .modal-content.admin-modal-content { margin: 0 auto; }
        .modal > *:not(.modal-content) { display: none !important; }
        .user-info img#modal-student-id { display: block; max-width: 320px; width: 100%; height: auto; border-radius: 8px; border: 1.5px solid #dfe6e9; margin: 12px 0 0 0; background: #f8f9fa; }
        #user-details-modal { display: none; position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.35); z-index: 9999; align-items: center; justify-content: center; }
        #user-details-modal .modal-content { display: flex; flex-direction: column; align-items: center; justify-content: center; background: #fff; border-radius: 12px; padding: 2rem 2.5rem; box-shadow: 0 2px 16px rgba(0,0,0,0.15); min-width: 320px; max-width: 95vw; text-align: left; position: relative; margin: 0 auto; }
        /* Remove white background from suspend/unsuspend modals overlay */
        #suspend-modal, #unsuspend-modal { background: rgba(0,0,0,0.35) !important; }
        #suspend-modal .modal-content.admin-modal-content, #unsuspend-modal .modal-content.admin-modal-content { background: #fff !important; }
        @media (max-width: 600px) { .modal-content.admin-modal-content, #user-details-modal .modal-content { padding: 1.2rem 0.5rem; } }
        `;
        document.head.appendChild(style);
    })();

    // Move close button in user details modal to the left with CSS
    (function addUserDetailsModalCSS() {
        const style = document.createElement('style');
        style.innerHTML = `
        #user-details-modal .modal-header { display: flex; flex-direction: row; align-items: center; }
        #user-details-modal .close-modal { order: -1; margin-right: 1rem; margin-left: 0; background: none; border: none; font-size: 1.5rem; color: #636e72; cursor: pointer; }
        #user-details-modal .modal-header h3 { margin: 0; flex: 1; }
        `;
        document.head.appendChild(style);
    })(); 