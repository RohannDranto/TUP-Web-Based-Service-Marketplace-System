// public/js/admin.js
const API_BASE_URL = 'http://localhost:3000';

document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('token');
    const userString = localStorage.getItem('user');
    let user = null;

    if (userString) {
        try {
            user = JSON.parse(userString);
        } catch (e) {
            console.error("Error parsing user from localStorage in admin.js:", e);
            handleLogout(); // Log out if user data in LS is corrupted
            return;
        }
    }

    if (!token || !user || user.role !== 'admin') {
        window.location.href = 'login.html';
        return;
    }

    // Populate admin header info
    const adminNameElement = document.querySelector('.admin-name');
    if (adminNameElement) adminNameElement.textContent = `${user.firstName || ''} ${user.lastName || ''}`.trim();

    // Initialize the admin interface
    try {
        createMessageContainer();
        initializeAdminInterface();
        initializeReportsSection();
        hideAllModals(); // Hide all modals on page load
        showSection('users'); // Show users section by default
        await loadUsers();
        await initializeSettingsSection(); // Call to initialize the settings section
        if (typeof window.setupAdminActionModals === 'function') {
            window.setupAdminActionModals(); // Call function that sets up these modals and their listeners
        } else {
             console.error("setupAdminActionModals is not a function");
        }
         await initializeReportsSection();// call report initialize
    } catch (error) {
        console.error("Initialization error:", error);
        showError("Failed to initialize the admin interface. Please try again.");
    }

    // Load services after the admin interface is initialized
    await loadGigs();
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

function initializeAdminInterface() {
    const navItems = document.querySelectorAll('.nav-item[data-section]');
    navItems.forEach(item => {
        item.addEventListener('click', async (e) => {
            e.preventDefault();
            const section = item.dataset.section;
            showSection(section);
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            const searchBar = document.getElementById('admin-search-bar');
            if (section === 'users') {
                if (searchBar) searchBar.placeholder = "Search users...";
                await loadUsers();
            } else if (section === 'services') {
                if (searchBar) searchBar.placeholder = "Search services (gigs)...";
                await loadGigs();
            } else if (section === 'reports') {
                if (searchBar) searchBar.placeholder = "Search reports...";
            } else if (section === 'settings') {
                if (searchBar) searchBar.placeholder = "Search settings...";
                await loadSettingsUsers();
            } else {
                if (searchBar) searchBar.placeholder = "Search...";
            }
        });
    });

    const searchInput = document.getElementById('admin-search-bar');
    if (searchInput) searchInput.addEventListener('input', debounce(handleAdminSearch, 300));

    const userStatusFilter = document.getElementById('status-filter');
    if (userStatusFilter) userStatusFilter.addEventListener('change', loadUsers);

    const gigStatusFilter = document.getElementById('gig-status-filter');
    if (gigStatusFilter) gigStatusFilter.addEventListener('change', loadGigs);

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) logoutBtn.addEventListener('click', (e) => { e.preventDefault(); handleLogout(); });

    //  Event listeners for modal navigation
    document.addEventListener('click', function (e) {
        const modalCloseButton = e.target.closest('.close-modal');
        if (modalCloseButton) {
            const modalId = modalCloseButton.dataset.modalId;
            if (modalId) {
                const modal = document.getElementById(modalId);
                if (modal) {
                    modal.style.display = 'none';
                }
            } else {
                hideAllModals();
            }
        }


        if (e.target.id === 'suspend-modal' || e.target.id === 'unsuspend-modal' || e.target.id === 'admin-password-modal' || e.target.id === 'user-details-modal' || e.target.id === 'add-service-modal' || e.target.id === 'edit-service-modal' || e.target.id === 'report-details-modal' || e.target.id === 'gig-details-modal-admin') {
            hideAllModals();
        }
    });
}

function showSection(sectionId) {
    document.querySelectorAll('.content-section').forEach(s => s.classList.add('hidden'));
    const targetSection = document.getElementById(`${sectionId}-section`);
    if (targetSection) {
        targetSection.classList.remove('hidden');
    } else {
        console.warn(`Admin section with ID '${sectionId}-section' not found.`);
    }

    if (sectionId === 'services') {
        loadGigs();
    }

    if (sectionId === 'reports') {
        loadReports();
    }
}

function handleAdminSearch() {
    const searchBar = document.getElementById('admin-search-bar');
    if (!searchBar) return;
    const searchTerm = searchBar.value.toLowerCase();
    const activeSection = document.querySelector('.nav-item.active')?.dataset.section;

    let tableBodyId;
    if (activeSection === 'users') tableBodyId = 'users-table-body';
    else if (activeSection === 'services') tableBodyId = 'gigs-table-body';
    else if (activeSection === 'reports') tableBodyId = 'reports-table-body';
    else return;

    const rows = document.querySelectorAll(`#${tableBodyId} tr`);
    rows.forEach(row => {
        row.style.display = row.textContent.toLowerCase().includes(searchTerm) ? '' : 'none';
    });
}

// --- User Management ---
async function loadUsers() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/users`, { headers: { 'Authorization': `Bearer ${token}` } });
        if (response.status === 401) { handleLogout(); return; }
        if (!response.ok) { const err = await response.json().catch(()=>({})); throw new Error(err.message || 'Failed to fetch users'); }
        const users = await response.json();
        displayUsers(users);
    } catch (error) { console.error('Error loading users:', error); showError(`Failed to load users: ${error.message}`); }
}

function displayUsers(users) {
    const tbody = document.getElementById('users-table-body');
    if (!tbody) return;
    const userStatusFilterEl = document.getElementById('status-filter');
    const statusFilter = userStatusFilterEl ? userStatusFilterEl.value : 'all';

    const filteredUsers = (statusFilter === 'all' ? users : users.filter(u => u.status === statusFilter))
        .filter(u => u.role !== 'admin');

    tbody.innerHTML = filteredUsers.map(user => `
        <tr>
            <td>${user.firstName || ''} ${user.lastName || ''}</td>
            <td>${user.email || 'N/A'}</td>
            <td><span class="status-badge status-${(user.status || 'unknown').toLowerCase()}">${user.status || 'Unknown'}</span></td>
            <td><span class="status-badge ${user.isVerified ? 'status-active' : 'status-pending'}">${user.isVerified ? 'Verified' : 'Pending'}</span></td>
            <td>
                <button class="action-btn view-btn" onclick="viewUserDetails('${user._id}')">View</button>
                ${!user.isVerified ? `<button class="action-btn verify-btn" onclick="verifyUser('${user._id}')">Verify</button>` : ''}
                ${user.status === 'suspended'
                    ? `<button class="action-btn unsuspend-btn" onclick="showUnsuspendModal('${user._id}')">Unsuspend</button>`
                    : `<button class="action-btn suspend-btn" onclick="showSuspendModal('${user._id}')">Suspend</button>`}
            </td>
        </tr>`).join('');
}

async function viewUserDetails(userId) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            showError('Authentication required');
            return;
        }

        const response = await fetch(`${API_BASE_URL}/api/users/${userId}`, {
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
        const closeBtn = document.querySelector('#user-details-modal .close-modal'); // Get the close button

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

async function verifyUser(userId) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/users/${userId}/verify`, { method: 'PUT', headers: { 'Authorization': `Bearer ${token}` } });
        if (!response.ok) { const err = await response.json().catch(()=>({})); throw new Error(err.message || 'Failed to verify user'); }
        showSuccess('User verified successfully'); loadUsers();
        const modal = document.getElementById('user-details-modal'); if (modal) modal.style.display = 'none';
    } catch (error) { console.error('Error verifying user:', error); showError(`Failed to verify user: ${error.message}`); }
}

// Suspend/Unsuspend user
async function suspendUser(userId) {
    try {
        // Get suspension details from modal
        const reasonEl = document.getElementById('suspend-reason');
        const otherReasonEl = document.getElementById('suspend-other-reason');
        const durationEl = document.getElementById('suspend-duration');
        const notesEl = document.getElementById('suspend-notes');
        let reason = reasonEl.value === 'Other' ? otherReasonEl.value.trim() : reasonEl.value;
        let duration = durationEl ? durationEl.value : 'permanent';
        let notes = notesEl ? notesEl.value.trim() : '';
        let reasonsList = reason;
        if (notes) reasonsList += (', ' + notes);

        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/users/${userId}/status`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: 'suspended', duration, reason, notes })
        });

        if (!response.ok) {
            throw new Error('Failed to update user status');
        }

        // Send notification to the user
        const notifMessage = `Your account has been suspended due to multiple verified reports from users, including ${reasonsList}.`;
        await fetch(`${API_BASE_URL}/api/notifications`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ userId, message: notifMessage, type: 'suspension' })
        });

        // Update the UI for the user row
        const row = document.querySelector(`#users-table-body tr button.suspend-btn[onclick*="${userId}"]`)?.closest('tr');
        if (row) {
            // Update status badge
            const statusCell = row.querySelector('td:nth-child(3) .status-badge');
            if (statusCell) {
                statusCell.textContent = 'Suspended';
                statusCell.className = 'status-badge status-suspended';
            }
            // Change Suspend button to Unsuspend
            const actionsCell = row.querySelector('td:last-child');
            if (actionsCell) {
                actionsCell.innerHTML = `
                    <button class="action-btn view-btn" onclick="viewUserDetails('${userId}')">View</button>
                    <button class="action-btn unsuspend-btn" onclick="showUnsuspendModal('${userId}')">Unsuspend</button>
                `;
            }
        }

        showSuccess('User status updated successfully');
        hideAllModals();
    } catch (error) {
        console.error('Error updating user status:', error);
        showError('Failed to update user status. Please try again.');
    }
}

// Unsuspend user
async function unsuspendUser(userId) {
    try {
        const noteEl = document.getElementById('unsuspend-note');
        let note = noteEl ? noteEl.value.trim() : '';
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/users/${userId}/status`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: 'active', note })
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

// --- Gig (Service) Management Functions ---
async function loadGigs() {
    console.log("loadGigs() called"); // Add this line

    const token = localStorage.getItem('token');
    const gigStatusFilterEl = document.getElementById('gig-status-filter');
    const statusFilter = gigStatusFilterEl ? gigStatusFilterEl.value : 'all';
    let url = `${API_BASE_URL}/api/services/admin/all`;
    if (statusFilter !== 'all') {
        url += `?status=${encodeURIComponent(statusFilter)}`;
    }

    try {
        console.log("Fetching URL:", url); // Add this line
        const response = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
        console.log("Fetch Response:", response); // Add this line

        if (response.status === 401) { handleLogout(); return; }
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || 'Failed to fetch gigs');
        }
        const data = await response.json();
        console.log("Fetched Gigs Data:", data); // Add this line
        displayGigsAdmin(data.gigs || []);
        console.log("loadGigs() completed successfully"); // Add this line
    } catch (error) {
        console.error('Error loading gigs for admin:', error);
        showError(`Failed to load gigs: ${error.message}`);
        const tbody = document.getElementById('gigs-table-body');
        if (tbody) tbody.innerHTML = `<tr><td colspan="7" class="error-message" style="text-align:center;">${error.message}</td></tr>`;
    }
}

function displayGigsAdmin(gigs) {
    const tbody = document.getElementById('gigs-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    if (gigs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">No gigs found matching the criteria.</td></tr>';
        return;
    }
    gigs.forEach(gig => {
        const providerName = gig.user ? `${gig.user.firstName || ''} ${gig.user.lastName || ''}`.trim() : 'Unknown';
        const row = `
            <tr>
                <td>${gig.name || 'N/A'}</td>
                <td>${providerName}</td>
                <td>${gig.type || 'N/A'}</td>
                <td>${gig.rate !== undefined ? gig.rate : 'N/A'}</td>
                <td><span class="status-badge status-${(gig.status || 'unknown').toLowerCase().replace(/\s+/g, '-')}">${gig.status || 'Unknown'}</span></td>
                <td>${new Date(gig.createdAt).toLocaleDateString()}</td>
                <td>
                    <button class="action-btn view-btn" onclick="viewGigDetailsAdmin('${gig._id}')">View/Manage</button>
                </td>
            </tr> `;
        tbody.innerHTML += row;
    });
}

let currentlyViewedGigAdmin = null;

window.viewGigDetailsAdmin = async function (gigId) { // Attach to window to be callable from HTML onclick
    const token = localStorage.getItem('token');
    try {
    const response = await fetch(`${API_BASE_URL}/api/services/admin/details/${gigId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || 'Failed to fetch gig details');
        }
        const gig = await response.json();
        currentlyViewedGigAdmin = gig;

        const modal = document.getElementById('gig-details-modal-admin');
        if (!modal) return;

        document.getElementById('admin-gig-title').textContent = gig.name || 'N/A';
        const provider = gig.user ? `${gig.user.firstName || ''} ${gig.user.lastName || ''}`.trim() : 'N/A';
        const providerEmail = gig.user ? gig.user.email : 'N/A';
        document.getElementById('admin-gig-provider').textContent = provider;
        document.getElementById('admin-gig-provider-email').textContent = providerEmail;
        document.getElementById('admin-gig-category').textContent = gig.type || 'N/A';
        document.getElementById('admin-gig-rate').textContent = gig.rate !== undefined ? gig.rate : 'N/A';
        document.getElementById('admin-gig-description').textContent = gig.description || 'N/A';
        document.getElementById('admin-gig-tags').textContent = gig.tags && gig.tags.length > 0 ? gig.tags.join(', ') : 'None';
        document.getElementById('admin-gig-current-status').textContent = gig.status || 'Unknown';

        const imagesPreviewContainer = document.getElementById('admin-gig-images-preview');
        imagesPreviewContainer.innerHTML = '';
        if (gig.imageUrls && gig.imageUrls.length > 0) {
            gig.imageUrls.forEach(url => {
                const img = document.createElement('img');
                let fullUrl = url;
                if (!fullUrl.startsWith('http') && fullUrl.startsWith('/')) { fullUrl = `${API_BASE_URL}${fullUrl}`; }
                else if (!fullUrl.startsWith('http') && !fullUrl.startsWith('/')) { fullUrl = `${API_BASE_URL}/${fullUrl}`; }
                img.src = fullUrl;
                img.alt = "Gig Image";
                img.style.cssText = 'max-width: 80px; max-height: 80px; margin: 5px; border: 1px solid #ddd; border-radius: 4px; object-fit: cover;';
                img.onerror = () => { img.alt = "Not found"; img.src = "images/default-avatar.png"; }; // Fallback
                imagesPreviewContainer.appendChild(img);
            });
        } else {
            imagesPreviewContainer.textContent = 'No images provided.';
        }

        document.getElementById('admin-gig-change-status-select').value = "";
        modal.style.display = 'flex';
    } catch (error) {
        console.error("Error fetching admin gig details:", error);
        showError(error.message || "Could not load gig details.");
    }
}

const confirmGigStatusChangeBtn = document.getElementById('admin-confirm-gig-status-change');
if (confirmGigStatusChangeBtn) {
    confirmGigStatusChangeBtn.addEventListener('click', async () => {
        if (!currentlyViewedGigAdmin || !currentlyViewedGigAdmin._id) {
            showError("No gig selected, or gig data is incomplete."); return;
        }
        const newStatus = document.getElementById('admin-gig-change-status-select').value;
        if (!newStatus) { showError("Please select a new status."); return; }

        const token = localStorage.getItem('token');
        try {
            const response = await fetch(`${API_BASE_URL}/api/services/admin/status/${currentlyViewedGigAdmin._id}`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            });
            const result = await response.json();
            if (!response.ok) { throw new Error(result.message || "Failed to update gig status."); }
            showSuccess(result.message || "Gig status updated!");
            document.getElementById('gig-details-modal-admin').style.display = 'none';
            currentlyViewedGigAdmin = null;
            loadGigs();
        } catch (error) { console.error("Error updating gig status:", error); showError(error.message); }
    });
}

async function getAdminPassword() {
    return new Promise((resolve) => {
        // Show password modal
        document.getElementById('admin-password-modal').style.display = 'flex';

        const confirmPasswordBtn = document.getElementById('confirm-password-btn');
        const cancelPasswordBtn = document.getElementById('cancel-password-btn');
                //   vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvv  Add onclick here!  vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvv
        const closePasswordModal = document.querySelector('#admin-password-modal .close-modal'); // Get the close button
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

            const verifyRes = await fetch(`${API_BASE_URL}/api/admin/verify-password`, {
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

let suspendUserId = null;
let suspendReason = '';
let suspendAction = null; // 'suspend' or 'unsuspend'

// Show suspend modal
function showSuspendModal(userId) {
    console.log("showSuspendModal() called with userId:", userId);
    suspendActionUserId = userId;
    suspendAction = 'suspend';
    const modal = document.getElementById('suspend-modal');
    if (modal) {
        document.getElementById('suspend-reason').value = 'Suspicious activity';
        document.getElementById('suspend-other-reason').style.display = 'none';
        document.getElementById('suspend-other-reason').value = '';
        document.getElementById('next-suspend-btn').onclick = confirmSuspendAction;
        modal.style.display = 'flex';
    } else {
        console.error("Suspend modal not found");
    }
}
// Show unsuspend modal
function showUnsuspendModal(userId) {
    suspendUserId = userId;
    suspendAction = 'unsuspend';
    document.getElementById('unsuspend-modal').style.display = 'flex';
}

// --- Utility and Modal Functions ---
async function handleLogout() {
    const token = localStorage.getItem('token');
    if (token) {
        try {
            await fetch(`${API_BASE_URL}/api/auth/logout`, { method: 'POST', headers: { 'Authorization': `Bearer ${token}` } });
        } catch (error) { console.error("Error calling logout API:", error); }
    }
    localStorage.removeItem('token'); localStorage.removeItem('user');
    window.location.href = 'login.html';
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
    }
}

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
        let url = `${API_BASE_URL}/api/users/settings`;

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
        const response = await fetch(`${API_BASE_URL}/api/users/${userId}/ban`, {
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
        const response = await fetch(`${API_BASE_URL}/api/users/${userId}/unban`, {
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

// User Suspend/Unsuspend Modal Logic (Needs to be set up only once)
window.setupAdminActionModals = function() {
    console.log("setupAdminActionModals() called");
    if (window._adminActionModalSetupDone) return; // Prevent re-binding

    let suspendActionUserId = null;
    let suspendActionReason = '';
    let suspendActionDuration = 3; // Default to 3 days
    let currentSuspendActionType = null; // 'suspend' or 'unsuspend'

    // Create modals if they don't exist (admin.html, simplified for brevity)
    // Ensure IDs used below match your actual modal HTML (close-suspend-modal, cancel-suspend-btn, etc.)
    // For this example, assume they are in admin.html or created like your previous complex modal code.

    window.showSuspendModal = (userId) => {
        suspendUserId = userId;
        suspendAction = 'suspend';
        const modal = document.getElementById('suspend-modal');
        if (modal) {
            document.getElementById('suspend-reason').value = 'Suspicious activity';
            document.getElementById('suspend-other-reason').style.display = 'none';
            document.getElementById('suspend-other-reason').value = '';
            // Removed nextSuspendBtn.onclick to attach it directly
            modal.style.display = 'flex';
        } else console.error("Suspend modal not found");
    };
    window.showUnsuspendModal = (userId) => {
        suspendUserId = userId;
        suspendAction = 'unsuspend';
        const modal = document.getElementById('unsuspend-modal');
        if (modal) {
            document.getElementById('unsuspend-note').value = '';
            modal.style.display = 'flex';
        } else {
            console.error("Unsuspend modal not found");
        }
    }

    function hideAllActionModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.style.display = 'none';
        });
        suspendActionUserId = null;
        suspendActionReason = '';
        currentSuspendActionType = null;
    }

    // Attach to window so they can be called from HTML
    window.showSuspendModal = showSuspendModal;
    window.showUnsuspendModal = showUnsuspendModal;

    document.getElementById('suspend-reason')?.addEventListener('change', function(e) {
        const otherInput = document.getElementById('suspend-other-reason');
        if (otherInput) otherInput.style.display = e.target.value === 'Other' ? 'block' : 'none';
        if (e.target.value !== 'Other' && otherInput) otherInput.value = '';
    });

    // Confirm suspend button
    const confirmSuspendBtn = document.getElementById('confirm-suspend-btn');
    if (confirmSuspendBtn) {
        confirmSuspendBtn.addEventListener('click', async function() {
            if (!suspendUserId) return;
            await suspendUser(suspendUserId);
            hideAllModals();
        });
    }

    // Confirm unsuspend button
    const confirmUnsuspendBtn = document.getElementById('confirm-unsuspend-btn');
    if (confirmUnsuspendBtn) {
        confirmUnsuspendBtn.addEventListener('click', async function() {
            if (!suspendUserId) return;
            await unsuspendUser(suspendUserId);
            hideAllModals();
        });
    }

    document.getElementById('next-unsuspend-btn')?.addEventListener('click', function() {
        suspendActionReason = document.getElementById('unsuspend-note').value.trim();
        //hideAllActionModals(); //  Remove this to keep the values
        confirmUnsuspendAction();
    });
    
    async function confirmSuspendAction() {
      console.log("confirmSuspendAction triggered with userId:", suspendActionUserId, "and type:", currentSuspendActionType);

        if (!suspendActionUserId) {
            console.error("No user ID set for suspension.  This is a critical error.");
            showError("No user selected for suspension.");
            return;
        }

        const token = localStorage.getItem('token');
        try {
            let endpoint = `${API_BASE_URL}/api/users/${suspendActionUserId}/status`;
             console.log("Suspending user ID:", suspendActionUserId); // Add this line
            let body = {
                status: 'suspended',
                reason: suspendActionReason,
                duration: suspendActionDuration //Include duration
            };
            let successMessage = 'User suspended.';

            const response = await fetch(endpoint, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            const result = await response.json();
            if (!response.ok) { throw new Error(result.message || `Failed to suspend user`); }
            showSuccess(successMessage);
            loadUsers();
        } catch (error) {
            showError(`Operation failed: ${error.message}`);
        } finally {
            hideAllActionModals(); // Close it after the operations
        }
    };

    async function confirmUnsuspendAction() {
        const token = localStorage.getItem('token');
        try {
            let endpoint = `${API_BASE_URL}/api/users/${suspendActionUserId}/status`;
            let body = {
                status: 'active',
                note: suspendActionReason
            };
            let successMessage = 'User unsuspended.';

            const response = await fetch(endpoint, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            const result = await response.json();
            if (!response.ok) { throw new Error(result.message || `Failed to unsuspend user`); }
            showSuccess(successMessage);
            loadUsers();
        } catch (error) {
            showError(`Operation failed: ${error.message}`);
        } finally {
            hideAllActionModals(); // Close it after the operations
        }
    };

    window._adminActionModalSetupDone = true; // Set flag
}

// Function to load reports from the API
async function loadReports() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/reports`, {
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
    if (!tbody) return;
    tbody.innerHTML = reports.map(report => `
        <tr>
            <td>${report.reportedUser.firstName} ${report.reportedUser.lastName}</td>
            <td>${report.reporter.firstName} ${report.reporter.lastName}</td>
            <td>${report.reason}</td>
            <td>${new Date(report.dateReported).toLocaleDateString()}</td>
            <td>
                <div class="report-actions">
                    <button class="action-btn view-btn report-view-btn" data-report-id="${report._id}">View</button>
                </div>
            </td>
        </tr>
    `).join('');

    // Add event listeners to the view buttons
    const reportViewButtons = document.querySelectorAll('.report-view-btn');
    reportViewButtons.forEach(button => {
        button.addEventListener('click', () => {
            const reportId = button.dataset.reportId;
            viewReportDetails(reportId);
        });
    });
}

async function viewReportDetails(reportId) {
    try {

    const token = localStorage.getItem('token');
    const response = await fetch(`${API_BASE_URL}/api/reports/${reportId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        if (!response.ok) {
            throw new Error('Failed to load report details');
        }

    const selectedReport = await response.json();

    // Get all report's info
    document.getElementById('report-details-reported-user').textContent = `${selectedReport.reportedUser.firstName} ${selectedReport.reportedUser.lastName}`;
    document.getElementById('report-details-reporter').textContent = `${selectedReport.reporter.firstName} ${selectedReport.reporter.lastName}`;
    document.getElementById('report-details-reason').textContent = selectedReport.reason;
    document.getElementById('report-details-date').textContent = new Date(selectedReport.dateReported).toLocaleDateString();
    document.getElementById('report-details-details').textContent = selectedReport.details;

    document.getElementById('report-details-modal').style.display = 'flex';
    }
    catch (error) {
        console.error('Error Viewing report:', error);
        showError('Failed to show the report details. Please try again.');
    }
}
// Note: CSS for .error-message and .success-message should be defined in admin.css

async function initializeReportsSection() {
    // Load reports on section show
    const reportsNavItem = document.querySelector('.nav-item[data-section="reports"]');
    reportsNavItem.addEventListener('click', async () => {
       await loadReports();
    });
}