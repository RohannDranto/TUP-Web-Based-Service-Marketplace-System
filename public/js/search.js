// public/js/search.js
const API_BASE_URL = 'http://localhost:3001';

// --- Helper Functions (Copied from buyer-dashboard.js, consider moving to a shared utils.js) ---
function sanitizeImageUrl(url, isFallback = false, defaultImg = 'images/default-avatar.png') {
    if (isFallback || !url || typeof url !== 'string' || url.trim() === "") return defaultImg;
    if (url.startsWith('http')) return url;
    if (url.startsWith('/uploads/')) return `${API_BASE_URL}${url}`;
    if (url.startsWith('/')) return `${API_BASE_URL}${url}`;
    return `${API_BASE_URL}/${url}`;
}

function handleImageError(imgElement, providerNameInitial = "U") {
    if (!imgElement) return;
    const avatarContainer = imgElement.closest(".avatar-container");
    if (avatarContainer) {
        const initialDiv = avatarContainer.querySelector(".provider-avatar-initial");
        if (initialDiv) {
            initialDiv.textContent = providerNameInitial.charAt(0).toUpperCase();
            let hash = 0;
            for (let i = 0; i < providerNameInitial.length; i++) {
                hash = providerNameInitial.charCodeAt(i) + ((hash << 5) - hash);
            }
            const colors = ["#ef5350", "#ab47bc", "#5c6bc0", "#29b6f6", "#66bb6a", "#ffa726", "#78909c", "#ff7043"];
            initialDiv.style.backgroundColor = colors[Math.abs(hash % colors.length)];
            initialDiv.style.display = "flex";
            imgElement.style.display = "none";
        } else {
            imgElement.src = sanitizeImageUrl(null, true, 'images/default-avatar.png');
        }
    } else {
         imgElement.src = sanitizeImageUrl(null, true, 'images/default-avatar.png');
    }
    imgElement.onerror = null;
}

function createServiceCardLarge(gig) {
    const card = document.createElement('div');
    card.className = 'service-card-large'; // Reusing class from buyer-dashboard

    const mainImageUrl = (gig.imageUrls && gig.imageUrls.length > 0) ? sanitizeImageUrl(gig.imageUrls[0], false, 'images/service-placeholder-lg.png') : sanitizeImageUrl(null, true, 'images/service-placeholder-lg.png');
    const providerName = (gig.user && (gig.user.firstName || gig.user.lastName)) ? `${gig.user.firstName || ''} ${gig.user.lastName || ''}`.trim() : "Anonymous Tasker";
    const providerAvatarUrl = gig.user && gig.user.profilePictureUrl ? sanitizeImageUrl(gig.user.profilePictureUrl) : sanitizeImageUrl(null, true, 'images/default-avatar.png');

    let isInitiallyFavorited = false;
    const localUserString = localStorage.getItem('user');
    if (localUserString) {
        try {
            const localUser = JSON.parse(localUserString);
            if (localUser.favoriteGigs && localUser.favoriteGigs.some(favGigId => favGigId === gig._id)) {
                isInitiallyFavorited = true;
            }
        } catch(e) { /* Silently fail */ }
    }

    card.innerHTML = `
        <img src="${mainImageUrl}" alt="${gig.name || 'Service Image'}" class="service-image" onerror="this.onerror=null;this.src='${sanitizeImageUrl(null, true, 'images/service-placeholder-lg.png')}';">
        <div class="service-details">
            <div class="provider-info" data-provider-name="${providerName}">
                <div class="avatar-container">
                    <img src="${providerAvatarUrl}" alt="${providerName}" class="provider-avatar-img">
                    <div class="provider-avatar-initial" style="display:none;">${providerName.charAt(0).toUpperCase()}</div>
                </div>
                <div><span class="provider-name">${providerName}</span></div>
                <i class="fa-${isInitiallyFavorited ? 'solid' : 'regular'} fa-heart heart-icon" title="${isInitiallyFavorited ? 'Remove from Favorites' : 'Add to Favorites'}"></i>
            </div>
            <p class="service-title">${gig.name || 'Untitled Service'}</p>
            <div class="service-footer">
                <span class="rating"><i class="fa-solid fa-star"></i> ${gig.averageRating?.toFixed(1) || 'N/A'} <span class="rating-count">(${gig.reviewCount || gig.user?.totalReviews || 0})</span></span>
                <span class="price">From <span class="price-value">₱${gig.rate !== undefined ? gig.rate : 'N/A'}</span></span>
            </div>
        </div>`;

    const providerAvatarImg = card.querySelector('.provider-avatar-img');
    if (providerAvatarImg) {
        const providerNameInitial = providerName.charAt(0).toUpperCase() || "U";
        if (!gig.user || !gig.user.profilePictureUrl || gig.user.profilePictureUrl.trim() === "" || providerAvatarUrl.includes('default-avatar.png') || providerAvatarUrl === sanitizeImageUrl(null,true) ) {
            handleImageError(providerAvatarImg, providerNameInitial);
        } else {
            providerAvatarImg.onerror = function() { handleImageError(this, providerNameInitial); };
            const providerInitialDiv = card.querySelector('.provider-avatar-initial');
            if (providerInitialDiv) providerInitialDiv.style.display = 'none';
            providerAvatarImg.style.display = 'flex';
        }
    }
    
    const heartButtonIcon = card.querySelector('.heart-icon');
    if (heartButtonIcon) {
        heartButtonIcon.addEventListener('click', async function(e) {
            e.stopPropagation();
            const token = localStorage.getItem('token');
            if (!token) { alert("Please log in to add to favorites."); window.location.href = 'login.html'; return; }
            
            const currentlySolid = this.classList.contains('fa-solid');
            const method = currentlySolid ? 'DELETE' : 'POST';
            
            this.classList.toggle('fa-regular');
            this.classList.toggle('fa-solid');
            this.title = this.classList.contains('fa-solid') ? 'Remove from Favorites' : 'Add to Favorites';

            try {
                const response = await fetch(`${API_BASE_URL}/api/favorites/${gig._id}`, {
                    method: method,
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const result = await response.json();
                if (!response.ok) {
                    this.classList.toggle('fa-regular');
                    this.classList.toggle('fa-solid');
                    this.title = this.classList.contains('fa-solid') ? 'Remove from Favorites' : 'Add to Favorites';
                    throw new Error(result.message || `Failed to update favorites.`);
                }
                // Update local storage for favoriteGigs
                const userString = localStorage.getItem('user');
                if (userString) {
                    let localUser = JSON.parse(userString);
                    if (!localUser.favoriteGigs) localUser.favoriteGigs = [];
                    if (this.classList.contains('fa-solid')) { 
                        if (!localUser.favoriteGigs.includes(gig._id)) {
                            localUser.favoriteGigs.push(gig._id);
                        }
                    } else { 
                        localUser.favoriteGigs = localUser.favoriteGigs.filter(id => id !== gig._id);
                    }
                    localStorage.setItem('user', JSON.stringify(localUser));
                }
            } catch (error) {
                console.error(`Error updating favorites:`, error);
                alert(`Error: ${error.message}`);
            }
        });
    }

    card.addEventListener('click', () => { window.location.href = `service-detail.html?id=${gig._id}`; });
    return card;
}


async function fetchAndDisplaySearchResults(query) {
    const resultsContainer = document.getElementById('search-results-container');
    const searchResultsTitle = document.getElementById('search-results-title');
    
    if (!resultsContainer || !searchResultsTitle) {
        console.error('Search results container or title element not found.');
        return;
    }

    resultsContainer.innerHTML = '<p class="loading-results">Loading search results...</p>';
    if (query) {
        searchResultsTitle.textContent = `Search Results for "${query}"`;
    } else {
        searchResultsTitle.textContent = 'All Services'; // Or 'Browse All Services'
    }

    try {
        const encodedQuery = encodeURIComponent(query);
        const response = await fetch(`${API_BASE_URL}/api/services/search?query=${encodedQuery}`);
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'Failed to load search results.' }));
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }
        const results = await response.json(); // Expecting { gigs: [] }

        resultsContainer.innerHTML = ''; // Clear loading message

        if (results.gigs && results.gigs.length > 0) {
            results.gigs.forEach(gig => {
                resultsContainer.appendChild(createServiceCardLarge(gig));
            });
        } else {
            resultsContainer.innerHTML = `<p class="no-results">No services found matching your search for "${query}".</p>`;
        }
    } catch (error) {
        console.error('Error fetching search results:', error);
        resultsContainer.innerHTML = `<p class="no-results" style="color: red;">Error: ${error.message}</p>`;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('search-page-search-bar');
    const suggestionsDropdown = document.getElementById('search-suggestions');
    const searchIconHeader = document.querySelector('.search-icon-header'); // General header search icon

    if (!searchInput) {
        console.error('[DOMContentLoaded] Search input (#search-page-search-bar) not found!');
        return; 
    }
    if (!suggestionsDropdown) {
        console.error('[DOMContentLoaded] Suggestions dropdown (#search-suggestions) not found!');
        return; 
    }
    console.log('[DOMContentLoaded] Search input and suggestions dropdown found successfully.');

    searchInput.addEventListener('input', async () => {
        const query = searchInput.value.trim();
        console.log('[Input Event] Query:', query);

        if (query.length < 2) {
            console.log('[Input Event] Query too short. Hiding suggestions.');
            suggestionsDropdown.innerHTML = '';
            suggestionsDropdown.style.display = 'none';
            return;
        }

        console.log('[Input Event] Fetching suggestions for:', query);
        try {
            const response = await fetch(`${API_BASE_URL}/api/services/suggestions?query=${encodeURIComponent(query)}`);
            console.log('[API Suggest] Response status:', response.status);

            if (!response.ok) {
                const errorText = await response.text();
                console.error('[API Suggest] Response not OK. Status:', response.status, 'Body:', errorText);
                // Check if the error response itself is HTML (e.g., a login page on 401/403)
                if (errorText.trim().toLowerCase().startsWith('<!doctype html') || errorText.trim().toLowerCase().startsWith('<html')) {
                    alert("Failed to fetch suggestions. The server returned an HTML page, possibly due to a session timeout. Please log in again.");
                    throw new Error(`Failed to fetch suggestions. Server returned HTML (status ${response.status}). Session might have expired.`);
                }
                throw new Error(`Failed to fetch suggestions. Status: ${response.status}`);
            }

            // For OK responses, but potentially wrong content type
            const responseText = await response.text(); // Get text first
            let data;

            try {
                data = JSON.parse(responseText); // Try to parse
            } catch (parseError) {
                console.error('[API Suggest] JSON.parse error:', parseError);
                console.error('[API Suggest] Response text that failed to parse:', responseText);
                if (responseText.trim().toLowerCase().startsWith('<!doctype html') || responseText.trim().toLowerCase().startsWith('<html')) {
                    // This is the scenario from the screenshot
                    alert("Error: Received an unexpected response from the server (HTML instead of JSON). This could be due to a session timeout. Please try logging in again.");
                    throw new Error('Received HTML instead of JSON. Session might have expired.');
                }
                // If it's not HTML but still fails to parse, it's a different malformed JSON issue
                alert("Error: Could not understand the server's response for suggestions.");
                throw new Error('Failed to parse suggestions response from server.');
            }
            
            console.log('[API Suggest] Response data:', data);
            suggestionsDropdown.innerHTML = ''; 

            if (data.suggestions && data.suggestions.length > 0) {
                console.log('[Display Logic] Suggestions found:', data.suggestions);

                // Add "SERVICES" header
                const header = document.createElement('div');
                header.classList.add('suggestion-header');
                header.textContent = 'SERVICES';
                suggestionsDropdown.appendChild(header);
                console.log('[Display Logic] Appended "SERVICES" header.');

                data.suggestions.forEach(suggestionText => {
                    const item = document.createElement('div');
                    item.classList.add('suggestion-item');
                    item.textContent = suggestionText;
                    item.addEventListener('click', () => {
                        console.log('[Suggestion Click] Clicked:', suggestionText);
                        searchInput.value = suggestionText;
                        suggestionsDropdown.innerHTML = '';
                        suggestionsDropdown.style.display = 'none';
                        fetchAndDisplaySearchResults(suggestionText);
                        const url = new URL(window.location);
                        url.searchParams.set('search', suggestionText);
                        window.history.pushState({ path: url.href }, '', url.href);
                    });
                    suggestionsDropdown.appendChild(item);
                    console.log('[Display Logic] Appended suggestion item:', suggestionText);
                });

                suggestionsDropdown.style.display = 'block';
                console.log('[Display Logic] Suggestions dropdown style.display set to "block".');
                
                const computedStyle = window.getComputedStyle(suggestionsDropdown).display;
                console.log('[Display Logic] Computed display style for suggestions dropdown:', computedStyle);
                if (computedStyle !== 'block') {
                    console.warn('[Display Logic] Computed display style is NOT "block", it is:', computedStyle, '. This might be a CSS override issue.');
                }
                 if (suggestionsDropdown.offsetHeight === 0 && data.suggestions.length > 0) {
                    console.warn('[Display Logic] Suggestions dropdown offsetHeight is 0, even with items. It might be hidden by other CSS (e.g., max-height: 0, visibility: hidden, or parent collapsed).');
                }

            } else {
                console.log('[Display Logic] No suggestions from API or suggestions array empty. Hiding dropdown.');
                suggestionsDropdown.style.display = 'none';
            }
        } catch (error) {
            console.error('[Input Event] Error fetching or processing suggestions:', error.message); // Log error.message for clarity
            // Optionally, display a user-friendly message if it's one of our custom errors
            if (error.message.includes("Session might have expired") || error.message.includes("Received HTML")) {
                // The alert is already shown, just ensure dropdown is hidden
            } else {
                // Generic error for other issues
                // alert("Could not fetch suggestions at this time."); // Avoid too many alerts for other types of errors
            }
            if (suggestionsDropdown) { // Ensure suggestionsDropdown exists
                 suggestionsDropdown.style.display = 'none';
            }
        }
    });

    // Hide suggestions when clicking outside
    document.addEventListener('click', (event) => {
        // Ensure elements exist before calling 'contains'
        if (searchInput && suggestionsDropdown && 
            !searchInput.contains(event.target) && 
            !suggestionsDropdown.contains(event.target)) {
            if (suggestionsDropdown.style.display !== 'none') {
                console.log('[Click Outside] Hiding suggestions.');
                suggestionsDropdown.style.display = 'none';
            }
        }
    });

    const performSearch = () => {
        const query = searchInput.value.trim();
        console.log('[Perform Search] Initiated for query:', query);
        fetchAndDisplaySearchResults(query);
        if (query) {
            const url = new URL(window.location);
            url.searchParams.set('search', query);
            window.history.pushState({ path: url.href }, '', url.href);
        } else {
            const url = new URL(window.location);
            url.searchParams.delete('search');
            window.history.pushState({ path: url.href }, '', url.href);
        }
        // Ensure suggestionsDropdown exists before trying to hide it
        if (suggestionsDropdown) {
            suggestionsDropdown.style.display = 'none';
        }
    };

    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            console.log('[Keypress Enter] Enter pressed.');
            e.preventDefault();
            performSearch();
        }
    });
    
    // Attempt to find a search icon specific to the search bar on this page
    // This assumes the icon is an immediate sibling with class 'search-icon-header' or 'fas fa-search'
    let pageSearchIcon = searchInput.nextElementSibling;
    if (pageSearchIcon && !pageSearchIcon.matches('.search-icon-header, .fas.fa-search')) {
        pageSearchIcon = null; // If sibling is not a typical search icon, ignore it.
    }
    // Fallback to a more general selector if the direct sibling isn't it or doesn't exist
    if (!pageSearchIcon) {
         pageSearchIcon = document.querySelector('#search-page-search-bar ~ .search-icon-header, #search-page-search-bar ~ .fas.fa-search');
    }


    if (pageSearchIcon) {
        pageSearchIcon.addEventListener('click', () => {
            console.log('[Search Icon Click] Page-specific search icon clicked.');
            performSearch();
        });
    } else if (searchIconHeader) { // Fallback to the general header icon if no specific one is found
        searchIconHeader.addEventListener('click', () => {
            console.log('[Search Icon Click] General header search icon clicked.');
            performSearch();
        });
    }


    const urlParams = new URLSearchParams(window.location.search);
    const initialQueryFromURL = urlParams.get('search') || "";
    if (initialQueryFromURL) {
        console.log('[DOMContentLoaded] Initial query from URL:', initialQueryFromURL);
        searchInput.value = initialQueryFromURL;
        fetchAndDisplaySearchResults(initialQueryFromURL);
    } else {
        console.log('[DOMContentLoaded] No initial query in URL.');
        // fetchAndDisplaySearchResults(""); // Optionally load all services by default
    }

    // Update bottom nav active state
    const bottomNavItems = document.querySelectorAll(".bottom-nav .nav-item");
    bottomNavItems.forEach(item => {
        const link = item.querySelector('a');
        if (link && link.href === window.location.href) {
            item.classList.add("active");
        } else {
            item.classList.remove("active");
        }
        // Special handling for search page if it's not a direct href match
        if (window.location.pathname.endsWith('search.html') && item.id === 'nav-search') {
            item.classList.add('active');
        } else if (item.id === 'nav-search' && !window.location.pathname.endsWith('search.html')) {
            // Ensure search is not active if not on search page, unless another rule makes it active
            if (!item.classList.contains('active')) { // only remove if not made active by href match
                 item.classList.remove('active');
            }
        }
    });
});

// --- Handle back/forward browser navigation ---
window.addEventListener('popstate', (event) => {
    const urlParams = new URLSearchParams(window.location.search);
    const query = urlParams.get('search') || "";
    console.log('[Popstate] URL changed to:', window.location.href, 'Query:', query);
    
    const searchInput = document.getElementById('search-page-search-bar');
    if (searchInput) {
        searchInput.value = query;
    }
    fetchAndDisplaySearchResults(query);
    
    // Hide suggestions dropdown if it's somehow open
    const suggestionsDropdown = document.getElementById('search-suggestions');
    if (suggestionsDropdown) {
        suggestionsDropdown.style.display = 'none';
    }
});
