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

    // Initialize all sections
    try {
        createMessageContainer();
        initializeAdminInterface();
        await loadUsers();
        await initializeServicesSection();
        await initializeReportsSection();
        await initializeSettingsSection();
    } catch (error) {
        console.error("Initialization error:", error);
        showError("Failed to initialize the admin interface. Please try again.");
    }
});

// Function to create the message container
function createMessageContainer() {
    const messageContainer = document.createElement('div');
    messageContainer.id = 'message-container';
    document.body.appendChild(messageContainer);
}

// Function to show messages
function showMessage(message, className, iconClass) {
    const messageContainer = document.getElementById('message-container');
    messageContainer.innerHTML = ''; // Clear previous messages

    const messageDiv = document.createElement('div');
    messageDiv.className = `${className}-message`;
    messageDiv.innerHTML = `
        <i class="fas ${iconClass}"></i>
        <span>${message}</span>
    `;
    messageContainer.appendChild(messageDiv);
}

// Function to show error messages
function showError(message) {
    showMessage(message, 'error', 'fa-exclamation-circle');
}

// Function to show success messages
function showSuccess(message) {
    showMessage(message, 'success', 'fa-check-circle');
}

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

        //  Event listeners for modal navigation
        document.addEventListener('click', function (e) {
            if ([
                    'close-suspend-modal', 'cancel-suspend-btn',
                    'close-unsuspend-modal', 'cancel-unsuspend-btn',
                    'close-password-modal', 'cancel-password-btn',
                    'close-modal', 'close-add-service-modal',
                    'cancel-add-service-btn', 'close-edit-service-modal',
                    'cancel-edit-service-btn', 'close-report-details-modal', 'close-user-details-modal'
                ].includes(e.target.id)) {
                hideAllModals();
            }

            if (e.target.id === 'suspend-modal' || e.target.id === 'unsuspend-modal' || e.target.id === 'admin-password-modal' || e.target.id === 'user-details-modal' || e.target.id === 'add-service-modal' || e.target.id === 'edit-service-modal' || e.target.id === 'report-details-modal') {
                hideAllModals();
            }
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
            // IMPORTANT:  Handle non-200 status codes
            console.error(`API Error: ${response.status} - ${response.statusText}`);
            showError(`Failed to load users.  API returned ${response.status} ${response.statusText}`);
            return;  // Exit the function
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
        const closeBtn = document.getElementById('close-user-details-modal'); // Get the close button

        modalName.textContent = `${user.firstName} ${user.lastName}`;
        modalEmail.textContent = user.email;
        modalPhone.textContent = user.phone || "N/A";  // Provide a default if phone is missing
        modalStatus.textContent = user.status;
        // Show student ID image if present
        if (user.studentIdUrl) {
            modalStudentId.src = user.studentIdUrl;
            modalStudentId.style.display = 'block';
        } else {
            modalStudentId.src = "";  // Clear the src to prevent old images from showing
            modalStudentId.style.display = 'none';
        }

        if (verifyBtn) {
            verifyBtn.style.display = user.isVerified ? 'none' : 'block';
            verifyBtn.onclick = () => verifyUser(userId);  // Pass userId
        }
        if (suspendBtn) {
            suspendBtn.style.display = user.status === 'suspended' ? 'none' : 'block';
            suspendBtn.textContent = user.status === 'suspended' ? 'Unsuspend' : 'Suspend';
            suspendBtn.onclick = () => suspendUser(userId);   // Pass userId
        }

        // Show modal
        modal.style.display = 'flex';

        // Add event listener for modal close button
        closeBtn.addEventListener('click', () => {
        document.getElementById('user-details-modal').style.display = 'none';
         });

    } catch (error) {
        console.error('Error viewing user:', error);
        showError('Failed to load user details. Please try again.');
    }
}

// Verify user
async function verifyUser(userId) {
    if (confirm('Are you sure you want to verify this user?')) {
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
            hideAllModals();
        } catch (error) {
            console.error('Error verifying user:', error);
            showError('Failed to verify user. Please try again.');
        }
    }
}

// Suspend/Unsuspend user
async function suspendUser(userId) {
    try {
        const password = await getAdminPassword();
        if (!password) return;

        const token = localStorage.getItem('token');
        const response = await fetch(`http://localhost:3000/api/users/${userId}/status`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: 'suspended' })
        });

        if (!response.ok) {
            throw new Error('Failed to update user status');
        }

        showSuccess('User status updated successfully');
        loadUsers();
        hideAllModals();

    } catch (error) {
        console.error('Error updating user status:', error);
        showError('Failed to update user status. Please try again.');
    }
}

// Unsuspend user
async function unsuspendUser(userId) {
    try {
        const password = await getAdminPassword();
        if (!password) return;

        const token = localStorage.getItem('token');
        const response = await fetch(`http://localhost:3000/api/users/${userId}/status`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: 'active' })
        });

        if (!response.ok) {
            throw new Error('Failed to unsuspend user');
        }

        showSuccess('User unsuspended successfully');
        loadUsers();
        hideAllModals();

    } catch (error) {
        console.error('Error unsuspending user:', error);
        showError('Failed to update user status. Please try again.');
    }
}

async function getAdminPassword() {
    return new Promise((resolve) => {
        // Show password modal
        document.getElementById('admin-password-modal').style.display = 'flex';

        const confirmPasswordBtn = document.getElementById('confirm-password-btn');
        const cancelPasswordBtn = document.getElementById('cancel-password-btn');
                //   vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvv  Add onclick here!  vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvv
        const closePasswordModal = document.getElementById('close-password-modal'); // Get the close button
        closePasswordModal.onclick = () => {
          hideAllModals();
          resolve(null);
        };

        const passwordInput = document.getElementById('admin-password-input');

        confirmPasswordBtn.onclick = async () => {
            const password = passwordInput.value;
            if (!password) {
                showError('Please enter your password.');
                return;
            }

            // Security check: verify admin password
            const token = localStorage.getItem('token');
            const user = JSON.parse(localStorage.getItem('user'));

            const verifyRes = await fetch('http://localhost:3000/api/admin/verify-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: user.email, password })
            });
            if (!verifyRes.ok) {
                showError('Incorrect admin password.');
                resolve(null);
                return;
            }
            hideAllModals();
            resolve(password);
        };

        cancelPasswordBtn.onclick = () => {
            hideAllModals();
            resolve(null);
        };
    });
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
}
// Show unsuspend modal
function showUnsuspendModal(userId) {
    suspendUserId = userId;
    suspendAction = 'unsuspend';
    document.getElementById('unsuspend-modal').style.display = 'flex';
}

// Hide all modals
function hideAllModals() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.style.display = 'none';
    });

    suspendUserId = null;
    suspendReason = '';
    suspendAction = null;
}

// Function to initialize services section
async function initializeServicesSection() {
    // Load services on section show
    const servicesNavItem = document.querySelector('.nav-item[data-section="services"]');
    servicesNavItem.addEventListener('click', () => {
        loadServices();
    });

    // Add service button
    const addServiceBtn = document.getElementById('add-service-btn');
    addServiceBtn.addEventListener('click', () => {
        openAddServiceModal();
    });

    // Add service modal close button
    const closeAddServiceModalBtn = document.getElementById('close-add-service-modal');
    closeAddServiceModalBtn.addEventListener('click', () => {
        closeAddServiceModal();
    });

    // Add service modal cancel button
    const cancelAddServiceBtn = document.getElementById('cancel-add-service-btn');
    cancelAddServiceBtn.addEventListener('click', () => {
        closeAddServiceModal();
    });

    // Add service modal save button
    const saveServiceBtn = document.getElementById('save-service-btn');
    saveServiceBtn.addEventListener('click', () => {
        saveNewService();
    });

    // Edit service modal close button
    const closeEditServiceModalBtn = document.getElementById('close-edit-service-modal');
    closeEditServiceModalBtn.addEventListener('click', () => {
        closeEditServiceModal();
    });

    // Edit service modal cancel button
    const cancelEditServiceBtn = document.getElementById('cancel-edit-service-btn');
    cancelEditServiceBtn.addEventListener('click', () => {
        closeEditServiceModal();
    });

    // Edit service modal save button
    const saveEditServiceBtn = document.getElementById('save-edited-service-btn');
    saveEditServiceBtn.addEventListener('click', () => {
        saveEditedService();
    });
}

// Function to load services from the API
async function loadServices() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('http://localhost:3000/api/services', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch services');
        }

        const services = await response.json();
        displayServices(services);
    } catch (error) {
        console.error('Error loading services:', error);
        showError('Failed to load services. Please try again.');
    }
}

// Function to display services in the table
function displayServices(services) {
    const tbody = document.getElementById('services-table-body');
    tbody.innerHTML = services.map(service => `
        <tr>
            <td>${service.name}</td>
            <td>${service.description}</td>
            <td>
                <span class="status-badge status-${service.status === 'active' ? 'active' : 'disabled'}">
                    ${service.status}
                </span>
            </td>
            <td>
                <div class="service-actions">
                    <button class="edit-btn" onclick="openEditServiceModal('${service._id}')">Edit</button>
                    <button class="delete-btn" onclick="deleteService('${service._id}')">Delete</button>
                    <button class="disable-btn" onclick="disableService('${service._id}', '${service.status}')">${service.status === 'active' ? 'Disable' : 'Enable'}</button>
                </div>
            </td>
        </tr>
    `).join('');
}

// Function to open the add service modal
function openAddServiceModal() {
    document.getElementById('add-service-modal').style.display = 'flex';
}

// Function to close the add service modal
function closeAddServiceModal() {
    document.getElementById('add-service-modal').style.display = 'none';
    // Clear input fields
    document.getElementById('service-name').value = '';
    document.getElementById('service-description').value = '';
}

// Function to save a new service
async function saveNewService() {
    const name = document.getElementById('service-name').value;
    const description = document.getElementById('service-description').value;

    if (!name || !description) {
        showError('Please fill in all fields.');
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch('http://localhost:3000/api/services', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name, description })
        });

        if (!response.ok) {
            throw new Error('Failed to save service');
        }

        showSuccess('Service saved successfully');
        closeAddServiceModal();
        loadServices();
    } catch (error) {
        console.error('Error saving service:', error);
        showError('Failed to save service. Please try again.');
    }
}

let currentServiceId = null;

// Function to open the edit service modal
async function openEditServiceModal(serviceId) {
    currentServiceId = serviceId;
    document.getElementById('edit-service-modal').style.display = 'flex';
    // Load service details
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`http://localhost:3000/api/services/${serviceId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch service details');
        }

        const service = await response.json();
        document.getElementById('edit-service-name').value = service.name;
        document.getElementById('edit-service-description').value = service.description;
        document.getElementById('edit-service-status').value = service.status;
    } catch (error) {
        console.error('Error loading service details:', error);
        showError('Failed to load service details. Please try again.');
        return;
    }
}

// Function to close the edit service modal
function closeEditServiceModal() {
    document.getElementById('edit-service-modal').style.display = 'none';
    currentServiceId = null;
    // Clear input fields
    document.getElementById('edit-service-name').value = '';
    document.getElementById('edit-service-description').value = '';
    document.getElementById('edit-service-status').value = 'active';
}

// Function to save the edited service
async function saveEditedService() {
    const name = document.getElementById('edit-service-name').value;
    const description = document.getElementById('edit-service-description').value;
    const status = document.getElementById('edit-service-status').value;

    if (!name || !description || !status) {
        showError('Please fill in all fields.');
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`http://localhost:3000/api/services/${currentServiceId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name, description, status })
        });

        if (!response.ok) {
            throw new Error('Failed to save edited service');
        }

        showSuccess('Service saved successfully');
        closeEditServiceModal();
        loadServices();
    } catch (error) {
        console.error('Error saving edited service:', error);
        showError('Failed to save edited service. Please try again.');
    }
}

// Function to delete a service
async function disableService(serviceId, currentStatus) {
    const newStatus = currentStatus === 'active' ? 'disabled' : 'active';

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`http://localhost:3000/api/services/${serviceId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: newStatus })
        });

        if (!response.ok) {
            throw new Error(`Failed to ${newStatus} service`);
        }

        showSuccess(`Service ${newStatus} successfully`);
        loadServices();
    } catch (error) {
        console.error(`Error ${newStatus} service:`, error);
        showError(`Failed to ${newStatus} service. Please try again.`);
    }
}

// Function to initialize reports section
async function initializeReportsSection() {
    // Load reports on section show
    const reportsNavItem = document.querySelector('.nav-item[data-section="reports"]');
    reportsNavItem.addEventListener('click', () => {
        loadReports();
    });
}

// Function to load reports from the API
async function loadReports() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('http://localhost:3000/api/reports', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch reports');
        }

        const reports = await response.json();
        displayReports(reports);
    } catch (error) {
        console.error('Error loading reports:', error);
        showError('Failed to load reports. Please try again.');
    }
}

// Function to display reports in the table
function displayReports(reports) {
    const tbody = document.getElementById('reports-table-body');
    tbody.innerHTML = reports.map(report => `
        <tr>
            <td>${report.reportedUser.firstName} ${report.reportedUser.lastName}</td>
            <td>${report.reporter.firstName} ${report.reporter.lastName}</td>
            <td>${report.reason}</td>
            <td>${new Date(report.dateReported).toLocaleDateString()}</td>
            <td>
                <div class="report-actions">
                    <button class="view-btn" onclick="viewReportDetails('${report._id}')">View</button>
                </div>
            </td>
        </tr>
    `).join('');
}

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
    initializeServicesSection();
    initializeReportsSection();
    initializeSettingsSection(); // Call to initialize the settings section
});

async function initializeSettingsSection() {
    // Load users on section show
    const settingsNavItem = document.querySelector('.nav-item[data-section="settings"]');
    settingsNavItem.addEventListener('click', () => {
        loadSettingsUsers();
    });

    // Applicant status filter
    const applicantStatusFilter = document.getElementById('applicant-status-filter');
    applicantStatusFilter.addEventListener('change', () => loadSettingsUsers());
}

async function loadSettingsUsers() {
    try {
        const token = localStorage.getItem('token');
        const applicantStatus = document.getElementById('applicant-status-filter').value;
        let url = 'http://localhost:3000/api/users/settings';

        if (applicantStatus !== 'all') {
            url += `?applicantStatus=${applicantStatus}`;
        }

        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch users for settings');
        }

        const users = await response.json();
        displaySettingsUsers(users);
    } catch (error) {
        console.error('Error loading users for settings:', error);
        showError('Failed to load users for settings. Please try again.');
    }
}

function displaySettingsUsers(users) {
    const tbody = document.getElementById('settings-table-body');
    tbody.innerHTML = users.map(user => `
        <tr>
            <td>${user.firstName} ${user.lastName}</td>
            <td>${user.email}</td>
            <td>
                <span class="status-badge status-${user.status}">
                    ${user.status}
                </span>
            </td>
            <td>${user.applicantStatus || 'N/A'}</td>
            <td>
                <div class="settings-actions">
                    ${user.status === 'active' ? `
                        <button class="suspend-btn" onclick="suspendUser('${user._id}')">Suspend</button>
                        <button class="ban-btn" onclick="banUser('${user._id}')">Ban</button>
                    ` : `
                        <button class="unsuspend-btn" onclick="unsuspendUser('${user._id}')">Unsuspend</button>
                        <button class="unban-btn" onclick="unbanUser('${user._id}')">Unban</button>
                    `}
                </div>
            </td>
        </tr>
    `).join('');
}

// Function to ban a user
async function banUser(userId) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`http://localhost:3000/api/users/${userId}/ban`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to ban user');
        }

        showSuccess('User banned successfully');
        loadSettingsUsers(); // Reload users
    } catch (error) {
        console.error('Error banning user:', error);
        showError('Failed to ban user. Please try again.');
    }
}

// Function to unban a user
async function unbanUser(userId) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`http://localhost:3000/api/users/${userId}/unban`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to unban user');
        }

        showSuccess('User unbanned successfully');
        loadSettingsUsers(); // Reload users
    } catch (error) {
        console.error('Error unbanning user:', error);
        showError('Failed to unban user. Please try again.');
    }
}

// Hide all modals
function hideAllModals() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.style.display = 'none';
    });

    suspendUserId = null;
    suspendReason = '';
    suspendAction = null;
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

async function getAdminPassword() {
    return new Promise((resolve) => {
        // Show password modal
        document.getElementById('admin-password-modal').style.display = 'flex';

        const confirmPasswordBtn = document.getElementById('confirm-password-btn');
        const cancelPasswordBtn = document.getElementById('cancel-password-btn');
        const closePasswordModal = document.getElementById('close-password-modal');
        closePasswordModal.onclick = () => {
          hideAllModals();
          resolve(null);
        };

        const passwordInput = document.getElementById('admin-password-input');

        confirmPasswordBtn.onclick = async () => {
            const password = passwordInput.value;
            if (!password) {
                showError('Please enter your password.');
                return;
            }

            // Security check: verify admin password
            const token = localStorage.getItem('token');
            const user = JSON.parse(localStorage.getItem('user'));

            const verifyRes = await fetch('http://localhost:3000/api/admin/verify-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: user.email, password })
            });
            if (!verifyRes.ok) {
                showError('Incorrect admin password.');
                resolve(null);
                return;
            }
            hideAllModals();
            resolve(password);
        };

        cancelPasswordBtn.onclick = () => {
            hideAllModals();
            resolve(null);
        };

    });
}