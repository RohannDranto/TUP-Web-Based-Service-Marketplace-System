// public/js/admin.js
const API_BASE_URL = 'http://localhost:3001';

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
    const adminNameElement = document.getElementById('admin-header-name');
    if (adminNameElement) adminNameElement.textContent = `${user.firstName || ''} ${user.lastName || ''}`.trim();
    
    const adminAvatarElement = document.getElementById('admin-header-avatar');
    if (adminAvatarElement && user.profilePictureUrl) {
        let avatarUrl = user.profilePictureUrl;
        if (!avatarUrl.startsWith('http') && avatarUrl.startsWith('/')) {
            avatarUrl = `${API_BASE_URL}${avatarUrl}`;
        } else if (!avatarUrl.startsWith('http') && !avatarUrl.startsWith('/')) {
            avatarUrl = `${API_BASE_URL}/${avatarUrl}`;
        }
        adminAvatarElement.src = avatarUrl;
        adminAvatarElement.onerror = () => adminAvatarElement.src = 'images/admin.jpg'; // Fallback
    } else if (adminAvatarElement) {
        adminAvatarElement.src = 'images/admin.jpg'; // Default if no URL
    }

    initializeAdminInterface();
    showSection('users'); // Show users section by default
    loadUsers(); 
});

function initializeAdminInterface() {
    const navItems = document.querySelectorAll('.nav-item[data-section]');
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const section = item.dataset.section;
            showSection(section);
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            
            const searchBar = document.getElementById('admin-search-bar');
            if (section === 'users') {
                if(searchBar) searchBar.placeholder = "Search users...";
                loadUsers();
            } else if (section === 'services') {
                if(searchBar) searchBar.placeholder = "Search services (gigs)...";
                loadGigs(); 
            } else {
                if(searchBar) searchBar.placeholder = "Search...";
            }
        });
    });

    const searchInput = document.getElementById('admin-search-bar');
    if (searchInput) searchInput.addEventListener('input', debounce(handleAdminSearch, 300));

    const userStatusFilter = document.getElementById('user-status-filter');
    if (userStatusFilter) userStatusFilter.addEventListener('change', loadUsers);

    const gigStatusFilter = document.getElementById('gig-status-filter');
    if (gigStatusFilter) gigStatusFilter.addEventListener('change', loadGigs);

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) logoutBtn.addEventListener('click', (e) => { e.preventDefault(); handleLogout(); });

    // Setup close listeners for all modals that might exist or be created
    document.body.addEventListener('click', function(event) {
        if (event.target.classList.contains('close-modal')) {
            const modal = event.target.closest('.modal');
            if (modal) modal.style.display = 'none';
        }
        if (event.target.classList.contains('modal')) { // Click on overlay
            event.target.style.display = 'none';
        }
    });

    // Initialize modals that are dynamically added (suspend, unsuspend, admin password)
    if (typeof setupAdminActionModals === 'function') {
        setupAdminActionModals(); // Call function that sets up these modals and their listeners
    }
}

function showSection(sectionId) {
    document.querySelectorAll('.content-section').forEach(s => s.classList.add('hidden'));
    const targetSection = document.getElementById(`${sectionId}-section`);
    if (targetSection) {
        targetSection.classList.remove('hidden');
    } else {
        console.warn(`Admin section with ID '${sectionId}-section' not found.`);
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
    else return;

    const rows = document.querySelectorAll(`#${tableBodyId} tr`);
    rows.forEach(row => {
        row.style.display = row.textContent.toLowerCase().includes(searchTerm) ? '' : 'none';
    });
}

// --- User Management ---
async function loadUsers() {
    const token = localStorage.getItem('token');
    try {
        const response = await fetch(`${API_BASE_URL}/api/users`, { headers: { 'Authorization': `Bearer ${token}` }});
        if (response.status === 401) { handleLogout(); return; }
        if (!response.ok) { const err = await response.json().catch(()=>({})); throw new Error(err.message || 'Failed to fetch users'); }
        const users = await response.json();
        displayUsers(users);
    } catch (error) { console.error('Error loading users:', error); showError(`Failed to load users: ${error.message}`); }
}

function displayUsers(users) {
    const tbody = document.getElementById('users-table-body');
    if (!tbody) return;
    const userStatusFilterEl = document.getElementById('user-status-filter');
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
    const token = localStorage.getItem('token');
    try {
        const response = await fetch(`${API_BASE_URL}/api/users/${userId}`, { headers: { 'Authorization': `Bearer ${token}`}});
        if (!response.ok) { const err = await response.json().catch(()=>({})); throw new Error(err.message || 'Failed to fetch user details'); }
        const user = await response.json();
        
        const modal = document.getElementById('user-details-modal');
        if (!modal) return;

        document.getElementById('modal-user-name').textContent = `${user.firstName || ''} ${user.lastName || ''}`;
        document.getElementById('modal-user-email').textContent = user.email || 'N/A';
        document.getElementById('modal-user-phone').textContent = user.phone || 'N/A';
        document.getElementById('modal-user-status').textContent = user.status || 'Unknown';
        
        const modalStudentIdImg = document.getElementById('modal-student-id');
        if (user.studentIdUrl) {
            let studentIdFullUrl = user.studentIdUrl;
            if (!studentIdFullUrl.startsWith('http') && studentIdFullUrl.startsWith('/')) {
                studentIdFullUrl = `${API_BASE_URL}${studentIdFullUrl}`;
            } else if (!studentIdFullUrl.startsWith('http') && !studentIdFullUrl.startsWith('/')) {
                 studentIdFullUrl = `${API_BASE_URL}/${studentIdFullUrl}`;
            }
            modalStudentIdImg.src = studentIdFullUrl;
            modalStudentIdImg.style.display = 'block';
            modalStudentIdImg.onerror = () => { modalStudentIdImg.style.display = 'none'; console.warn("Failed to load student ID image in user modal from:", studentIdFullUrl); };
        } else {
            modalStudentIdImg.style.display = 'none';
        }
        modal.style.display = 'flex';
    } catch (error) { console.error('Error viewing user details:', error); showError(`Failed to load user details: ${error.message}`); }
}

async function verifyUser(userId) {
     try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/users/${userId}/verify`, { method: 'PUT', headers: { 'Authorization': `Bearer ${token}`}});
        if (!response.ok) { const err = await response.json().catch(()=>({})); throw new Error(err.message || 'Failed to verify user'); }
        showSuccess('User verified successfully'); loadUsers();
        const modal = document.getElementById('user-details-modal'); if (modal) modal.style.display = 'none';
    } catch (error) { console.error('Error verifying user:', error); showError(`Failed to verify user: ${error.message}`); }
}


// --- Gig (Service) Management Functions ---
async function loadGigs() {
    const token = localStorage.getItem('token');
    const gigStatusFilterEl = document.getElementById('gig-status-filter');
    const statusFilter = gigStatusFilterEl ? gigStatusFilterEl.value : 'all';
    let url = `${API_BASE_URL}/api/services/admin/all`; 
    if (statusFilter !== 'all') {
        url += `?status=${encodeURIComponent(statusFilter)}`;
    }

    try {
        const response = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
        if (response.status === 401) { handleLogout(); return; }
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || 'Failed to fetch gigs');
        }
        const data = await response.json();
        displayGigsAdmin(data.gigs || []);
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

window.viewGigDetailsAdmin = async function(gigId) { // Attach to window to be callable from HTML onclick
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
                img.onerror = () => { img.alt = "Not found"; img.src="images/default-avatar.png"; }; // Fallback
                imagesPreviewContainer.appendChild(img);
            });
        } else {
            imagesPreviewContainer.textContent = 'No images provided.';
        }
        
        document.getElementById('admin-gig-change-status-select').value = ""; 
        document.getElementById('gig-details-modal-admin').style.display = 'flex';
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


// --- Utility and Modal Functions ---
async function handleLogout() {
    const token = localStorage.getItem('token');
    if (token) {
        try {
            await fetch(`${API_BASE_URL}/api/auth/logout`, { method: 'POST', headers: { 'Authorization': `Bearer ${token}` }});
        } catch (error) { console.error("Error calling logout API:", error); }
    }
    localStorage.removeItem('token'); localStorage.removeItem('user');
    window.location.href = 'login.html';
}

function showError(message) {
    const id = 'admin-error-toast'; let el = document.getElementById(id); if(el) el.remove();
    const div = document.createElement('div'); div.id = id; div.className = 'error-message';
    div.innerHTML = `<i class="fas fa-exclamation-circle"></i><span>${message}</span>`;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 3500);
}
function showSuccess(message) {
    const id = 'admin-success-toast'; let el = document.getElementById(id); if(el) el.remove();
    const div = document.createElement('div'); div.id = id; div.className = 'success-message';
    div.innerHTML = `<i class="fas fa-check-circle"></i><span>${message}</span>`;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 3000);
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => { clearTimeout(timeout); func(...args); };
        clearTimeout(timeout); timeout = setTimeout(later, wait);
    };
}

// User Suspend/Unsuspend Modal Logic (Needs to be set up only once)
function setupAdminActionModals() {
    if (window._adminActionModalSetupDone) return; // Prevent re-binding

    let suspendActionUserId = null;
    let suspendActionReason = '';
    let currentSuspendActionType = null; // 'suspend' or 'unsuspend'

    // Create modals if they don't exist (from admin.html, simplified for brevity)
    // Ensure IDs used below match your actual modal HTML (close-suspend-modal, cancel-suspend-btn, etc.)
    // For this example, assume they are in admin.html or created like your previous complex modal code.

    window.showSuspendModal = (userId) => {
        suspendActionUserId = userId; currentSuspendActionType = 'suspend';
        const modal = document.getElementById('suspend-modal');
        if (modal) {
            document.getElementById('suspend-reason').value = 'Suspicious activity';
            document.getElementById('suspend-other-reason').style.display = 'none';
            document.getElementById('suspend-other-reason').value = '';
            modal.style.display = 'flex';
        } else console.error("Suspend modal not found");
    };
    window.showUnsuspendModal = (userId) => {
        suspendActionUserId = userId; currentSuspendActionType = 'unsuspend';
        const modal = document.getElementById('unsuspend-modal');
        if (modal) {
            document.getElementById('unsuspend-note').value = '';
            modal.style.display = 'flex';
        } else console.error("Unsuspend modal not found");
    };
    
    function hideAllActionModals() {
        ['suspend-modal', 'unsuspend-modal', 'admin-password-modal', 'user-details-modal'].forEach(id => {
            const modal = document.getElementById(id);
            if (modal) modal.style.display = 'none';
        });
        suspendActionUserId = null; suspendActionReason = ''; currentSuspendActionType = null;
    }

    document.getElementById('suspend-reason')?.addEventListener('change', function(e) {
        const otherInput = document.getElementById('suspend-other-reason');
        if (otherInput) otherInput.style.display = e.target.value === 'Other' ? 'block' : 'none';
        if (e.target.value !== 'Other' && otherInput) otherInput.value = '';
    });

    document.getElementById('next-suspend-btn')?.addEventListener('click', function() {
        const reasonEl = document.getElementById('suspend-reason');
        const otherReasonEl = document.getElementById('suspend-other-reason');
        suspendActionReason = reasonEl.value === 'Other' ? otherReasonEl.value.trim() : reasonEl.value;
        if (currentSuspendActionType === 'suspend' && !suspendActionReason) { showError('Reason is required for suspension.'); return; }
        hideAllActionModals();
        const adminPassModal = document.getElementById('admin-password-modal');
        if(adminPassModal) {
            document.getElementById('admin-password-input').value = '';
            adminPassModal.style.display = 'flex';
            document.getElementById('admin-password-input').focus();
        }
    });
    document.getElementById('next-unsuspend-btn')?.addEventListener('click', function() {
        suspendActionReason = document.getElementById('unsuspend-note').value.trim();
        hideAllActionModals();
        const adminPassModal = document.getElementById('admin-password-modal');
        if(adminPassModal) {
            document.getElementById('admin-password-input').value = '';
            adminPassModal.style.display = 'flex';
            document.getElementById('admin-password-input').focus();
        }
    });

    document.getElementById('confirm-password-btn')?.addEventListener('click', async function() {
        const password = document.getElementById('admin-password-input').value;
        if (!password) { showError('Admin password is required.'); return; }
        const token = localStorage.getItem('token');
        const adminUserString = localStorage.getItem('user');
        let adminUser = null;
        if(adminUserString) try { adminUser = JSON.parse(adminUserString); } catch(e){showError("Admin session error."); return;}

        if(!adminUser || !adminUser.email){ showError('Admin user data error. Please re-login.'); return; }

        try {
            const verifyRes = await fetch(`${API_BASE_URL}/api/auth/login`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: adminUser.email, password })
            });
            if (!verifyRes.ok) { showError('Incorrect admin password.'); return; }

            let endpoint = `${API_BASE_URL}/api/users/${suspendActionUserId}/status`;
            let body = {}; let successMessage = '';

            if (currentSuspendActionType === 'suspend') {
                body = { status: 'suspended', reason: suspendActionReason }; successMessage = 'User suspended.';
            } else if (currentSuspendActionType === 'unsuspend') {
                body = { status: 'active', note: suspendActionReason }; successMessage = 'User unsuspended.';
            } else { showError('Invalid action type.'); return; }

            const response = await fetch(endpoint, {
                method: 'PUT', headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            const result = await response.json();
            if (!response.ok) { throw new Error(result.message || `Failed to ${currentSuspendActionType} user`); }
            showSuccess(successMessage); loadUsers();
        } catch (error) { showError(`Operation failed: ${error.message}`);
        } finally { hideAllActionModals(); }
    });
    window._adminActionModalSetupDone = true; // Set flag
}
// Note: CSS for .error-message and .success-message should be defined in admin.css