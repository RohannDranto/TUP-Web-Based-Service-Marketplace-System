// public/js/tasker-gigs.js
document.addEventListener('DOMContentLoaded', function () {
    const API_BASE_URL = 'http://localhost:3001';
    let token = localStorage.getItem('token');

    // --- Main Page Elements ---
    const gigsListContainer = document.getElementById('gigs-list-container');
    const createNewGigBtnHeader = document.getElementById('create-new-gig-btn-header');

    // --- Modal Elements ---
    const gigDetailsModal = document.getElementById('gig-details-modal');
    const closeGigDetailsModalBtn = document.getElementById('close-gig-details-modal');
    const gigModalTitleMain = document.getElementById('gig-modal-title-main');
    const gigViewContent = document.getElementById('gig-view-content');
    const gigFormSection = document.getElementById('gig-form');
    const gigModalActions = document.getElementById('gig-modal-actions');

    // --- Form Input Elements (inside modal) ---
    const gigIdInput = document.getElementById('gig-id');
    const gigNameInput = document.getElementById('edit-gig-name');
    const gigTypeInput = document.getElementById('edit-gig-type');
    const gigDescriptionInput = document.getElementById('edit-gig-description');
    const gigRateInput = document.getElementById('edit-gig-rate');
    const gigTagsInput = document.getElementById('edit-gig-tags');
    const gigImagesInput = document.getElementById('edit-gig-images');
    const editImagePreviewsContainer = document.getElementById('edit-gig-image-previews');

    // --- View Mode Elements (inside modal) ---
    const viewGigName = document.getElementById('view-gig-name');
    const viewGigType = document.getElementById('view-gig-type');
    const viewGigDescription = document.getElementById('view-gig-description');
    const viewGigRate = document.getElementById('view-gig-rate');
    const viewGigTags = document.getElementById('view-gig-tags');
    const viewGigStatusElement = document.getElementById('view-gig-status');
    let viewGigStatusBadge;
    if (viewGigStatusElement) {
        viewGigStatusBadge = viewGigStatusElement.querySelector('.gig-status-badge-modal');
    }
    const viewImagesContainer = document.getElementById('gig-images-view-container');

    // --- Search Elements ---
    const searchForm = document.getElementById('tasker-gigs-search-form');
    const searchInput = document.getElementById('tasker-gigs-search-input');
    const suggestionsDropdown = document.getElementById('tasker-gigs-suggestions-dropdown');

    // --- State Variables ---
    let currentFilesForUpload = [];
    let currentEditingGig = null;
    let currentStatusFilterForGigsPage = 'all';

    // --- Auth Check ---
    token = localStorage.getItem('token'); // Ensure module 'token' is up-to-date
    if (!token) {
        console.warn("tasker-gigs.js: No token found on init. Page should have been redirected by header script if protected.");
        if (gigsListContainer && !window.location.pathname.endsWith('login.html')) {
             gigsListContainer.innerHTML = "<p class='error-message' style='color:red; text-align:center;'>Session not found. Please <a href='login.html'>login</a>.</p>";
        }
        if (!window.location.pathname.endsWith('login.html')) {
            if (typeof window.handleTaskerHeaderLogout === 'function') {
                window.handleTaskerHeaderLogout(false);
            } else {
                window.location.href = 'login.html';
            }
        }
        return;
    }

    // --- Essential Element Check ---
    const essentialElementsMap = {
        gigsListContainer, createNewGigBtnHeader,
        gigDetailsModal, closeGigDetailsModalBtn, gigModalTitleMain, gigViewContent, gigFormSection, gigModalActions,
        gigIdInput, gigNameInput, gigTypeInput, gigDescriptionInput, gigRateInput,
        gigTagsInput, gigImagesInput, editImagePreviewsContainer, viewGigName,
        viewGigType, viewGigDescription, viewGigRate, viewGigTags, viewGigStatusElement, viewImagesContainer,
        viewGigStatusBadge: viewGigStatusBadge,
        searchForm, searchInput, suggestionsDropdown // Added search elements
    };
    const missingElements = [];
    for (const key in essentialElementsMap) {
        if (key === 'viewGigStatusBadge' && viewGigStatusElement && !essentialElementsMap[key]) {
             missingElements.push(`${key} (child of view-gig-status)`);
        } else if (key !== 'viewGigStatusBadge' && !essentialElementsMap[key]) {
            missingElements.push(key);
        }
    }
    if (missingElements.length > 0) {
        const errorMessage = `Tasker Gigs Page/Modal Error: Missing DOM elements: ${missingElements.join(', ')}. Check HTML IDs.`;
        console.error("CRITICAL: " + errorMessage);
        if (gigsListContainer) { gigsListContainer.innerHTML = `<p class='error-message' style='color:red; text-align:center;'>${errorMessage}</p>`;}
        else if (document.body) { document.body.innerHTML = `<p style='color:red; text-align:center;'>${errorMessage}</p>`;}
        return;
    }

    // --- Modal Setup & Interactions ---
    if (gigDetailsModal) {
        gigDetailsModal.style.display = 'none';
        gigDetailsModal.classList.remove('active');
    }

    function showModal() {
        if (!gigDetailsModal) return;
        gigDetailsModal.style.display = 'flex';
        setTimeout(() => gigDetailsModal.classList.add('active'), 10);
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        if (!gigDetailsModal) return;
        gigDetailsModal.classList.remove('active');
        setTimeout(() => {
            gigDetailsModal.style.display = 'none';
            document.body.style.overflow = '';
            if (gigFormSection) gigFormSection.reset();
            if (editImagePreviewsContainer) editImagePreviewsContainer.innerHTML = '';
            currentFilesForUpload = [];
            if (gigIdInput) gigIdInput.value = '';
            currentEditingGig = null;

            const errorMessages = gigFormSection?.querySelectorAll('.error-message-text');
            errorMessages?.forEach(msg => msg.remove());
            const invalidInputs = gigFormSection?.querySelectorAll('.invalid');
            invalidInputs?.forEach(input => input.classList.remove('invalid'));
        }, 300);
    }

    function setupCreateModal() {
        currentEditingGig = null;
        if (gigModalTitleMain) gigModalTitleMain.textContent = 'Create New Gig';
        if (gigViewContent) gigViewContent.classList.add('hidden');
        if (gigFormSection) {
            gigFormSection.classList.remove('hidden');
            gigFormSection.reset();
        }
        if (editImagePreviewsContainer) editImagePreviewsContainer.innerHTML = '';
        currentFilesForUpload = [];
        if (gigIdInput) gigIdInput.value = '';

        if (gigModalActions) {
            gigModalActions.innerHTML = `
                <button type="button" class="btn btn-secondary" id="cancel-modal-btn">Cancel</button>
                <button type="submit" form="gig-form" class="btn btn-primary" id="save-new-gig-btn">Create Gig</button>
            `;
            const cancelBtn = gigModalActions.querySelector('#cancel-modal-btn');
            if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
        }
        showModal();
        if(gigNameInput) gigNameInput.focus();
    }

    function setupViewModal(gig) {
        currentEditingGig = gig;
        if (gigModalTitleMain) gigModalTitleMain.textContent = 'Gig Details';
        if (gigFormSection) gigFormSection.classList.add('hidden');
        if (gigViewContent) gigViewContent.classList.remove('hidden');

        if (viewGigName) viewGigName.textContent = gig.name || 'N/A';
        if (viewGigType) viewGigType.textContent = gig.type || 'N/A';
        if (viewGigDescription) viewGigDescription.textContent = gig.description || 'No description provided.';
        if (viewGigRate) viewGigRate.textContent = gig.rate !== undefined ? `₱${gig.rate}` : 'N/A';
        if (viewGigTags) viewGigTags.textContent = gig.tags && gig.tags.length > 0 ? gig.tags.join(', ') : 'None';

        const statusText = (gig.status || 'draft').replace(/-/g, ' ');
        if (viewGigStatusBadge) {
            viewGigStatusBadge.textContent = statusText.charAt(0).toUpperCase() + statusText.slice(1);
            viewGigStatusBadge.className = `gig-status-badge-modal ${gig.status ? gig.status.toLowerCase().replace(/\s+/g, '-') : 'draft'}`;
        }

        if (viewImagesContainer) {
            viewImagesContainer.innerHTML = '';
            if (gig.imageUrls && gig.imageUrls.length > 0) {
                gig.imageUrls.forEach(url => {
                    const img = document.createElement('img');
                    img.src = sanitizeGigImageUrl(url);
                    img.alt = gig.name || 'Gig image';
                    viewImagesContainer.appendChild(img);
                });
            } else {
                viewImagesContainer.innerHTML = '<p style="font-size:0.9em; color: #888;">No images provided for this gig.</p>';
            }
        }

        if (gigModalActions) {
            gigModalActions.innerHTML = `
                <button type="button" class="btn btn-secondary" id="close-modal-btn">Close</button>
                <button type="button" class="btn btn-primary" id="edit-from-view-btn">Edit Gig</button>
            `;
            const closeBtn = gigModalActions.querySelector('#close-modal-btn');
            if (closeBtn) closeBtn.addEventListener('click', closeModal);

            const editBtn = gigModalActions.querySelector('#edit-from-view-btn');
            if (editBtn) editBtn.addEventListener('click', () => setupEditModal(gig));
        }
        showModal();
    }

    function setupEditModal(gig) {
        currentEditingGig = gig;
        if (gigModalTitleMain) gigModalTitleMain.textContent = 'Edit Gig';
        if (gigViewContent) gigViewContent.classList.add('hidden');
        if (gigFormSection) {
             gigFormSection.classList.remove('hidden');
             gigFormSection.reset();
        }

        if (gigIdInput) gigIdInput.value = gig._id;
        if (gigNameInput) gigNameInput.value = gig.name || '';
        if (gigTypeInput) gigTypeInput.value = gig.type || '';
        if (gigDescriptionInput) gigDescriptionInput.value = gig.description || '';
        if (gigRateInput) gigRateInput.value = gig.rate !== undefined ? gig.rate : '';
        if (gigTagsInput) gigTagsInput.value = gig.tags && gig.tags.length > 0 ? gig.tags.join(', ') : '';

        if (editImagePreviewsContainer) editImagePreviewsContainer.innerHTML = '';
        currentFilesForUpload = [];
        if (gigImagesInput) gigImagesInput.value = null;

        if (gig.imageUrls && gig.imageUrls.length > 0 && editImagePreviewsContainer) {
            const existingImagesLabel = document.createElement('p');
            existingImagesLabel.innerHTML = "<strong>Current images:</strong> (New uploads will replace these)";
            existingImagesLabel.style.cssText = "font-size:0.85em; color: #555; margin-bottom: 8px; width:100%;";
            editImagePreviewsContainer.appendChild(existingImagesLabel);
            gig.imageUrls.forEach(url => {
                const wrapper = document.createElement('div');
                wrapper.className = 'gig-file-preview-wrapper existing-image-preview';
                const img = document.createElement('img');
                img.src = sanitizeGigImageUrl(url);
                img.className = 'gig-file-preview';
                wrapper.appendChild(img);
                editImagePreviewsContainer.appendChild(wrapper);
            });
        }

        if (gigModalActions) {
            gigModalActions.innerHTML = `
                <button type="button" class="btn btn-secondary" id="cancel-modal-btn">Cancel</button>
                <button type="submit" form="gig-form" class="btn btn-primary" id="save-updates-btn">Save Changes</button>
            `;
            const cancelBtn = gigModalActions.querySelector('#cancel-modal-btn');
            if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
        }
        showModal();
        if(gigNameInput) gigNameInput.focus();
    }

    // --- Search Functionality ---
    async function fetchSearchSuggestions(query) {
        if (!query || query.length < 2) {
            if (suggestionsDropdown) suggestionsDropdown.style.display = 'none';
            return;
        }
        try {
            const response = await fetch(`${API_BASE_URL}/api/services/suggestions?q=${encodeURIComponent(query)}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!response.ok) {
                if (suggestionsDropdown) suggestionsDropdown.style.display = 'none';
                console.error('Failed to fetch search suggestions:', response.status);
                return;
            }
            const suggestions = await response.json();
            renderSearchSuggestions(suggestions);
        } catch (error) {
            if (suggestionsDropdown) suggestionsDropdown.style.display = 'none';
            console.error('Error fetching search suggestions:', error);
        }
    }

    function renderSearchSuggestions(suggestions) {
        if (!suggestionsDropdown) return;
        suggestionsDropdown.innerHTML = '';
        if (suggestions.length === 0) {
            suggestionsDropdown.style.display = 'none';
            return;
        }
        suggestions.forEach(suggestion => {
            const item = document.createElement('div');
            item.className = 'suggestion-item';
            item.textContent = typeof suggestion === 'string' ? suggestion : suggestion.name; // Handle both string and object suggestions
            item.addEventListener('click', () => {
                if (searchInput) searchInput.value = typeof suggestion === 'string' ? suggestion : suggestion.name;
                if (suggestionsDropdown) suggestionsDropdown.style.display = 'none';
                performSearch(searchInput.value);
            });
            suggestionsDropdown.appendChild(item);
        });
        suggestionsDropdown.style.display = 'block';
    }

    function performSearch(term) {
        // Navigate to tasker-gigs.html with the search term as a query parameter
        window.location.href = `tasker-gigs.html?query=${encodeURIComponent(term)}`;
    }

    if (searchInput) {
        searchInput.addEventListener('input', () => {
            fetchSearchSuggestions(searchInput.value);
        });

        searchInput.addEventListener('focus', () => {
            // Optionally show recent searches or popular suggestions on focus
            if (searchInput.value.length > 1) { // Only if there's already text
                 fetchSearchSuggestions(searchInput.value);
            }
        });
    }

    if (searchForm) {
        searchForm.addEventListener('submit', (event) => {
            event.preventDefault();
            if (searchInput && searchInput.value) {
                performSearch(searchInput.value);
            }
        });
    }

    // Hide suggestions when clicking outside
    document.addEventListener('click', function(event) {
        if (suggestionsDropdown && searchInput) {
            if (!searchInput.contains(event.target) && !suggestionsDropdown.contains(event.target)) {
                suggestionsDropdown.style.display = 'none';
            }
        }
    });

    // --- Modal Event Listeners ---
    if (createNewGigBtnHeader) createNewGigBtnHeader.addEventListener('click', setupCreateModal);
    if (closeGigDetailsModalBtn) closeGigDetailsModalBtn.addEventListener('click', closeModal);

    if (gigDetailsModal) {
        gigDetailsModal.addEventListener('click', (event) => {
            if (event.target === gigDetailsModal) closeModal();
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && gigDetailsModal.classList.contains('active')) closeModal();
        });
        gigDetailsModal.addEventListener('keydown', function(event) {
            if (event.key === 'Tab' && this.classList.contains('active')) {
                const focusableElements = this.querySelectorAll('button, [href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])');
                const visibleFocusableElements = Array.from(focusableElements).filter(el => el.offsetParent !== null);
                if (visibleFocusableElements.length === 0) return;
                const firstFocusable = visibleFocusableElements[0];
                const lastFocusable = visibleFocusableElements[visibleFocusableElements.length - 1];
                if (event.shiftKey) {
                    if (document.activeElement === firstFocusable) { lastFocusable.focus(); event.preventDefault(); }
                } else {
                    if (document.activeElement === lastFocusable) { firstFocusable.focus(); event.preventDefault(); }
                }
            }
        });
    }

    function sanitizeGigImageUrl(url) {
        if (!url) return 'images/default-avatar.png'; // Default placeholder
        if (url.startsWith('http')) return url;
        if (url.startsWith('/uploads/')) return `${API_BASE_URL}${url}`;
        if (url.startsWith('/')) return `${API_BASE_URL}${url}`;
        return `${API_BASE_URL}/${url}`;
    }

    function displayGigs(gigsToDisplay = []) {
        if (!gigsListContainer) return;
        gigsListContainer.innerHTML = '';

        console.log(`TaskerGigs: displayGigs called. Current filter: '${currentStatusFilterForGigsPage}'. Gigs to display count: ${gigsToDisplay.length}`);

        if (gigsToDisplay.length === 0 && currentStatusFilterForGigsPage === 'all') {
            console.log("TaskerGigs: Displaying 'Create Your First Gig' placeholder.");
            const createCardPlaceholder = document.createElement('div');
            createCardPlaceholder.className = 'create-gig-card';
            createCardPlaceholder.id = 'create-new-gig-card-placeholder';
            createCardPlaceholder.innerHTML = `<div class="plus-icon">+</div><h3>Create Your First Gig</h3><p>Start offering your services to the TUP community. Click here to begin!</p><button class="btn btn-primary">+ Create a Gig</button>`;
            createCardPlaceholder.addEventListener('click', (e) => {
                if (e.target.closest('.create-gig-card')) setupCreateModal();
            });
            gigsListContainer.appendChild(createCardPlaceholder);
            return;
        } else if (gigsToDisplay.length === 0) {
            console.log(`TaskerGigs: Displaying 'No gigs found for status: ${currentStatusFilterForGigsPage}'.`);
            gigsListContainer.innerHTML = `<p class="empty-tab-message" style="text-align:center; padding: 20px; color: #777; grid-column: 1 / -1;">No gigs found for "${currentStatusFilterForGigsPage}" status.</p>`;
        }

        gigsToDisplay.forEach(gig => {
            const gigCard = document.createElement('div');
            gigCard.className = 'gig-card-tasker';
            const imageUrl = gig.imageUrls && gig.imageUrls.length > 0 ? sanitizeGigImageUrl(gig.imageUrls[0]) : 'images/default-avatar.png';
            let statusText = gig.status || 'draft';
            let statusClass = statusText.toLowerCase().replace(/\s+/g, '-');

            gigCard.innerHTML = `
                <img src="${imageUrl}" alt="${gig.name || 'Gig Image'}" class="gig-image" onerror="this.onerror=null; this.src='images/default-avatar.png';">
                <div class="gig-info">
                    <h3 class="gig-title">${gig.name || 'Untitled Gig'}</h3>
                    <p class="gig-rate">Rate: <span class="rate-value">₱${gig.rate !== undefined ? gig.rate : 'N/A'}</span></p>
                    <div class="gig-status ${statusClass}">${statusText.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</div>
                    <div class="gig-actions">
                        <button class="btn-icon view" title="View Gig Details"><i class="fas fa-eye"></i></button>
                        <button class="btn-icon edit" title="Edit Gig"><i class="fas fa-edit"></i></button>
                        <button class="btn-icon delete" title="Delete Gig"><i class="fas fa-trash-alt"></i></button>
                    </div>
                </div>`;
            gigsListContainer.appendChild(gigCard);

            gigCard.querySelector('.view').addEventListener('click', () => setupViewModal(gig));
            gigCard.querySelector('.edit').addEventListener('click', () => setupEditModal(gig));
            gigCard.querySelector('.delete').addEventListener('click', () => deleteGig(gig._id, gig.name));
        });

        if (gigsToDisplay.length > 0 || (gigsToDisplay.length === 0 && currentStatusFilterForGigsPage !== 'all') ) {
            const createGigCard = document.createElement('div');
            createGigCard.className = 'create-gig-card';
            createGigCard.innerHTML = `<div class="plus-icon">+</div><h3>Create a New Gig</h3><p>Offer another service or variation.</p><button class="btn btn-primary">+ Create a Gig</button>`;
            createGigCard.addEventListener('click', (e) => {
                 if (e.target.closest('.create-gig-card')) setupCreateModal();
            });
            gigsListContainer.appendChild(createGigCard);
        }
    }

    function updateTabCounts(counts) {
        if (!counts) return;
        const countAllEl = document.getElementById('count-all');
        const countActiveEl = document.getElementById('count-active');
        const countPendingEl = document.getElementById('count-pending');
        const countDraftEl = document.getElementById('count-draft');
        const countDeniedEl = document.getElementById('count-denied');
        // Assuming you might add 'requires-changes' to your tabs HTML
        const countRequiresChangesEl = document.getElementById('count-requires-changes');


        if (countAllEl) countAllEl.textContent = counts.all || 0;
        if (countActiveEl) countActiveEl.textContent = counts.active || 0;
        if (countPendingEl) countPendingEl.textContent = counts.pending || 0;
        if (countDraftEl) countDraftEl.textContent = counts.draft || 0;
        if (countDeniedEl) countDeniedEl.textContent = counts.denied || 0;
        if (countRequiresChangesEl) countRequiresChangesEl.textContent = counts['requires-changes'] || 0;
    }

    async function fetchGigs(statusFilter = 'all') {
        token = localStorage.getItem('token');
        console.log(`TaskerGigs: fetchGigs called. Current Token: ${token ? 'Exists' : 'MISSING!'}, Filter: '${statusFilter}'`);

        if (!token) {
            console.error("TaskerGigs: No token available for fetchGigs. Aborting and attempting logout.");
            if (gigsListContainer) gigsListContainer.innerHTML = `<p class="error-message" style="text-align:center;">Session expired or invalid. Please <a href="login.html">log in</a>.</p>`;
            if (typeof window.handleTaskerHeaderLogout === 'function') {
                window.handleTaskerHeaderLogout(false);
            } else {
                localStorage.removeItem('user'); localStorage.removeItem('token');
                if (!window.location.pathname.endsWith('login.html')) window.location.href = 'login.html';
            }
            return;
        }

        currentStatusFilterForGigsPage = statusFilter;
        window.currentTaskerGigsStatusFilter = currentStatusFilterForGigsPage; // For header script

        let url = `${API_BASE_URL}/api/services`;
        if (statusFilter !== 'all') {
            url += `?status=${encodeURIComponent(statusFilter)}`;
        }
        console.log(`TaskerGigs: Fetching from URL: ${url}`);

        if(gigsListContainer) gigsListContainer.innerHTML = '<p class="loading-placeholder" style="text-align:center; padding: 20px; grid-column: 1 / -1;">Loading gigs...</p>';

        try {
            const response = await fetch(url, {
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json'}
            });

            console.log(`TaskerGigs: fetchGigs('${statusFilter}') - Response Status: ${response.status}`);
            const responseText = await response.text();
            let data;
            try {
                data = JSON.parse(responseText);
            } catch (e) {
                console.error("TaskerGigs: Failed to parse JSON from fetchGigs:", responseText, e);
                throw new Error(`Received invalid data from server (Status: ${response.status}). Check backend logs.`);
            }

            console.log(`TaskerGigs: fetchGigs('${statusFilter}') - Data Received:`, JSON.parse(JSON.stringify(data)));

            if (!response.ok) {
                if (response.status === 401 || response.status === 403) {
                    console.warn("TaskerGigs: Auth error in fetchGigs. Logging out.");
                    if(typeof window.handleTaskerHeaderLogout === 'function') {
                         window.handleTaskerHeaderLogout(false);
                    } else {
                        localStorage.removeItem('user'); localStorage.removeItem('token');
                        if (!window.location.pathname.endsWith('login.html')) window.location.href = 'login.html';
                    }
                    return;
                }
                throw new Error(data.message || `Failed to fetch gigs (HTTP ${response.status})`);
            }
            if (typeof displayGigs === 'function') displayGigs(data.gigs || []); else console.error("displayGigs function is not defined!");
            if (typeof updateTabCounts === 'function') updateTabCounts(data.counts || {}); else console.error("updateTabCounts function is not defined!");
        } catch (error) {
            console.error(`TaskerGigs: Catch Error in fetchGigs('${statusFilter}'):`, error);
            if(gigsListContainer) gigsListContainer.innerHTML = `<p class="error-message" style="text-align:center; grid-column: 1 / -1;">Could not load your gigs: ${error.message}</p>`;
        }
    }
    window.fetchTaskerGigs = fetchGigs;
    window.currentTaskerGigsStatusFilter = currentStatusFilterForGigsPage;

    if (gigImagesInput) {
        gigImagesInput.addEventListener('change', function(event) {
            // Remove only previews of newly selected files, not existing ones (if edit mode has them separate)
            const newUploadPreviews = editImagePreviewsContainer?.querySelectorAll('.new-upload-preview');
            newUploadPreviews?.forEach(p => p.remove());

            let newFiles = Array.from(event.target.files);
            // Combine with previously staged files (if any, for multiple selections before final submit)
            const combinedFiles = [...currentFilesForUpload];
            newFiles.forEach(nf => {
                // Avoid duplicates if user selects same file again in a multi-select or separate clicks
                if (!currentFilesForUpload.some(ef => ef.name === nf.name && ef.size === nf.size && ef.lastModified === nf.lastModified)) {
                    combinedFiles.push(nf);
                }
            });

            currentFilesForUpload = combinedFiles;

            if (currentFilesForUpload.length > 3) {
                alert('You can only upload a maximum of 3 images.');
                currentFilesForUpload = currentFilesForUpload.slice(0, 3); // Keep only first 3
            }

            // Update the input's files property to reflect the (potentially truncated) list
            const dataTransfer = new DataTransfer();
            currentFilesForUpload.forEach(file => dataTransfer.items.add(file));
            gigImagesInput.files = dataTransfer.files;

            // Render previews for the final `currentFilesForUpload`
            currentFilesForUpload.forEach(file => {
                const reader = new FileReader();
                reader.onload = function(e) {
                    const wrapper = document.createElement('div');
                    wrapper.className = 'gig-file-preview-wrapper new-upload-preview'; // Mark as new
                    const img = document.createElement('img');
                    img.src = e.target.result;
                    img.className = 'gig-file-preview';

                    const removeBtn = document.createElement('button');
                    removeBtn.type = 'button'; removeBtn.className = 'remove-preview-btn'; removeBtn.innerHTML = '×';
                    removeBtn.setAttribute('aria-label', `Remove ${file.name}`);
                    removeBtn.onclick = function() {
                        wrapper.remove();
                        // Remove from currentFilesForUpload
                        currentFilesForUpload = currentFilesForUpload.filter(f => !(f.name === file.name && f.size === file.size && f.lastModified === file.lastModified));
                        // Update input.files again
                        const dt = new DataTransfer(); currentFilesForUpload.forEach(f => dt.items.add(f));
                        gigImagesInput.files = dt.files;
                    };
                    wrapper.appendChild(img); wrapper.appendChild(removeBtn);
                    if (editImagePreviewsContainer) editImagePreviewsContainer.appendChild(wrapper);
                }
                reader.readAsDataURL(file);
            });
        });
    }

    if (gigFormSection) {
        gigFormSection.addEventListener('submit', async function (event) {
            event.preventDefault();
            console.log("TaskerGigs: Gig form submitted!");

            const gigIdVal = gigIdInput.value;
            const isEditing = !!gigIdVal;
            let submitButton = document.getElementById(isEditing ? 'save-updates-btn' : 'save-new-gig-btn');

            console.log("TaskerGigs: Submit button found (by ID):", submitButton);

            if (!submitButton) {
                console.error("TaskerGigs: Submit button ('save-new-gig-btn' or 'save-updates-btn') not found.");
                showToast("Error: Form submission button not found.", false);
                return;
            }

            const originalButtonText = submitButton.textContent;
            submitButton.disabled = true;
            submitButton.textContent = 'Saving...';

            const formData = new FormData();
            formData.append('name', gigNameInput.value.trim());
            formData.append('type', gigTypeInput.value);
            formData.append('description', gigDescriptionInput.value.trim());
            formData.append('rate', gigRateInput.value);
            formData.append('tags', gigTagsInput.value.trim());

            // Add files from currentFilesForUpload (which reflects user selections and removals)
            currentFilesForUpload.forEach(file => {
                formData.append('images', file);
            });
            // If editing and no new files were chosen, but existing images might have been reordered/removed
            // The backend serviceRoutes.js handles this logic using 'existingImageUrls'
            if (isEditing && currentFilesForUpload.length === 0 && currentEditingGig.imageUrls) {
                // Send existing image URLs if no new files are uploaded to signal keeping them (or if backend needs them)
                // However, serviceRoutes.js PUT expects new files if 'images' part is present,
                // or relies on absence of 'images' to mean "don't change images unless existingImageUrls says so"
                // For simplicity with current file handling, if user wants to keep existing images,
                // they don't select new ones. Backend must handle removal of old ones if 'images' part is sent.
                // For now, this setup implies new uploads replace all old ones.
                // If you want to mix-and-match, the FormData and backend logic becomes more complex.
            }


            let url = `${API_BASE_URL}/api/services`;
            let method = 'POST';

            if (isEditing) {
                url += `/${gigIdVal}`;
                method = 'PUT';
            }

            try {
                const currentToken = localStorage.getItem('token');
                 if (!currentToken) {
                    showToast("Authentication error. Please log in again.", false);
                    if(typeof window.handleTaskerHeaderLogout === 'function') window.handleTaskerHeaderLogout(false);
                    else { localStorage.removeItem('user'); localStorage.removeItem('token'); if (!window.location.pathname.endsWith('login.html')) window.location.href = 'login.html'; }
                    submitButton.disabled = false; submitButton.textContent = originalButtonText;
                    return;
                }
                const response = await fetch(url, {
                    method: method,
                    headers: { 'Authorization': `Bearer ${currentToken}` }, // FormData sets Content-Type
                    body: formData
                });
                const result = await response.json();
                if (!response.ok) {
                    throw new Error(result.message || `Failed to save gig. Status: ${response.status}`);
                }

                showToast(result.message || 'Gig saved successfully!', true);
                closeModal();
                fetchGigs(currentStatusFilterForGigsPage);
            } catch (error) {
                console.error('Error saving gig:', error);
                showToast(`Error: ${error.message}`, false);
            } finally {
                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = originalButtonText;
                }
            }
        });
    }

    async function deleteGig(id, gigName = "this gig") {
        if (!confirm(`Are you sure you want to delete "${gigName}"? This action cannot be undone.`)) return;
        try {
            const currentToken = localStorage.getItem('token');
            if (!currentToken) {
                showToast("Authentication error. Please log in again.", false);
                if(typeof window.handleTaskerHeaderLogout === 'function') window.handleTaskerHeaderLogout(false);
                else { localStorage.removeItem('user'); localStorage.removeItem('token'); if (!window.location.pathname.endsWith('login.html')) window.location.href = 'login.html'; }
                return;
            }
            const response = await fetch(`${API_BASE_URL}/api/services/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${currentToken}` }
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.message || `Failed to delete gig. Status: ${response.status}`);

            showToast(result.message || 'Gig deleted successfully!', true);
            fetchGigs(currentStatusFilterForGigsPage);
        } catch (error) {
            console.error('Error deleting gig:', error);
            showToast(`Error: ${error.message}`, false);
        }
    }

    const tabs = document.querySelectorAll('.gigs-tabs .tab-item');
    tabs.forEach(tab => {
        tab.addEventListener('click', function(e) {
            e.preventDefault();
            tabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            const status = this.dataset.status;
            fetchGigs(status);
        });
    });

    function showToast(message, isSuccess = false) {
        const toastId = 'gig-toast-notification';
        let toast = document.getElementById(toastId);
        if (toast) toast.remove();

        toast = document.createElement('div');
        toast.id = toastId;
        toast.className = `toast-notification ${isSuccess ? 'success' : 'error'}`;
        toast.setAttribute('role', 'alert');
        toast.innerHTML = `<span>${message}</span><button type="button" class="toast-close-btn" aria-label="Close toast">×</button>`;

        document.body.appendChild(toast);

        toast.querySelector('.toast-close-btn').addEventListener('click', () => {
            toast.classList.remove('show');
            setTimeout(() => { if (toast.parentNode) toast.remove(); }, 300);
        });

        setTimeout(() => {
            toast.classList.add('show');
            setTimeout(() => {
                if (toast.classList.contains('show')){
                    toast.classList.remove('show');
                    setTimeout(() => { if (toast.parentNode) toast.remove(); }, 300);
                }
            }, 3000);
        }, 100);
    }

    // --- Initialization ---
    if (localStorage.getItem('token')) {
        const urlParams = new URLSearchParams(window.location.search);
        const queryParam = urlParams.get('query');
        if (queryParam) {
            if (searchInput) searchInput.value = queryParam;
            // Call a function to filter/display gigs based on the queryParam
            // For now, we'll just log it. You'll need to integrate this with fetchGigs or a new search function.
            console.log("TaskerGigs: Page loaded with search query:", queryParam);
            // Potentially, you could modify fetchGigs to accept a search term
            // fetchGigs('all', queryParam); // Example: fetchGigs(status, searchTerm)
            // Or, if your backend /api/services supports a 'search' query param directly:
            // fetchGigs('all', `&search=${encodeURIComponent(queryParam)}`);
            // For now, the search redirects, so on page load, if there's a query, it implies a search was made.
            // The actual filtering based on this query needs to be implemented in fetchGigs or a separate display function.
        }
        fetchGigs('all'); // Default load or load based on query
    } else {
        console.log("TaskerGigs: No token for initial load on DOMContentLoaded. tasker-header.js should have handled redirection.");
    }
});