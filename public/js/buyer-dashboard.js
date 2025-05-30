// public/js/buyer-dashboard.js

const API_BASE_URL = 'http://localhost:3001'; 

// --- Helper Functions (Can be moved to a shared utils.js if used by many files) ---
function sanitizeImageUrl(url, isFallback = false, defaultImg = 'images/default-avatar.png') {
    if (isFallback || !url || typeof url !== 'string' || url.trim() === "") return defaultImg;
    if (url.startsWith('http')) return url;
    // Assuming /uploads is a specific backend route for images
    if (url.startsWith('/uploads/')) return `${API_BASE_URL}${url}`; 
    // If it's just a relative path from the backend's public or uploads folder not specified by /uploads/
    if (url.startsWith('/')) return `${API_BASE_URL}${url}`;
    return `${API_BASE_URL}/${url}`; // Fallback for other relative paths from backend
}

function handleImageError(imgElement, providerNameInitial = "U") {
    if (!imgElement) return;
    const avatarContainer = imgElement.closest(".avatar-container");
    if (avatarContainer) {
        const initialDiv = avatarContainer.querySelector(".provider-avatar-initial");
        if (initialDiv) {
            initialDiv.textContent = providerNameInitial.charAt(0).toUpperCase();
            let hash = 0; 
            // Simple hash function for color consistency based on name
            for (let i = 0; i < providerNameInitial.length; i++) { 
                hash = providerNameInitial.charCodeAt(i) + ((hash << 5) - hash);
            }
            const colors = ["#ef5350", "#ab47bc", "#5c6bc0", "#29b6f6", "#66bb6a", "#ffa726", "#78909c", "#ff7043"];
            initialDiv.style.backgroundColor = colors[Math.abs(hash % colors.length)];
            initialDiv.style.display = "flex"; // Ensure it's visible and centered
            imgElement.style.display = "none"; // Hide the broken image
        } else { 
            // Fallback if the .provider-avatar-initial div is missing
            imgElement.src = sanitizeImageUrl(null, true, 'images/default-avatar.png');
        }
    } else { 
         // Fallback if no .avatar-container found
         imgElement.src = sanitizeImageUrl(null, true, 'images/default-avatar.png');
    }
    imgElement.onerror = null; // Prevent infinite loop if default image also fails
}

// This function in buyer-dashboard.js is now less critical for HEADER icons,
// as buyer-header.js handles those. However, if there are other profile images
// specific to the buyer-dashboard content that need updating, this can be used.
function updateUserProfileIcons() { 
    console.log("buyer-dashboard.js: updateUserProfileIcons called (for non-header/nav icons if any). buyer-header.js handles main profile icons.");
    // Example if there was a profile image within the main content of this page:
    // const dashboardContentProfilePic = document.getElementById('some-dashboard-profile-pic');
    // if (dashboardContentProfilePic) {
    //     const userString = localStorage.getItem('user');
    //     if (userString) {
    //         try {
    //             const user = JSON.parse(userString);
    //             if (user && user.profilePictureUrl) {
    //                 dashboardContentProfilePic.src = sanitizeImageUrl(user.profilePictureUrl);
    //             } else {
    //                 dashboardContentProfilePic.src = sanitizeImageUrl(null, true);
    //             }
    //         } catch (e) {
    //             dashboardContentProfilePic.src = sanitizeImageUrl(null, true);
    //         }
    //     } else {
    //         dashboardContentProfilePic.src = sanitizeImageUrl(null, true);
    //     }
    // }
}
// Make it globally available if buyer-header.js needs to call it
window.updateUserProfileIcons = updateUserProfileIcons;


// --- Gig Card Creation Functions ---
function createServiceCardSmall(gig) { 
    const card = document.createElement('div'); card.className = 'service-card-small';
    const imageUrl = (gig.imageUrls && gig.imageUrls.length > 0) ? sanitizeImageUrl(gig.imageUrls[0], false, 'images/service-placeholder-sm.png') : sanitizeImageUrl(null, true, 'images/service-placeholder-sm.png');
    card.innerHTML = `<img src="${imageUrl}" alt="${gig.name || 'Service'}" onerror="this.onerror=null;this.src='${sanitizeImageUrl(null, true, 'images/service-placeholder-sm.png')}';"><p>${gig.name || 'Untitled Service'}</p>`;
    card.addEventListener('click', () => { window.location.href = `service-detail.html?id=${gig._id}`; });
    return card;
}

function createServiceCardLarge(gig) {
    const card = document.createElement('div'); card.className = 'service-card-large';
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
        } catch(e) { /* Silently fail on parsing error for this check */ }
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
            providerAvatarImg.style.display = 'flex'; // Or 'block', matching CSS for .provider-avatar-img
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


let allFetchedGigsCache = []; 
let initialLoadDone = false;

async function loadAndDisplayGigs(category = "all") { 
    const popularGigsList = document.getElementById('popular-gigs-list');
    const allGigsListMainpage = document.getElementById('all-gigs-list-mainpage');
    const popularSection = document.querySelector('.popular-section'); 
    const allGigsSectionTitleEl = document.querySelector('.all-gigs-section .section-header h2');

    const isAllCategory = !category || category.toLowerCase() === "all";

    if (popularSection) {
        if (isAllCategory) {
            popularSection.style.display = 'block'; 
            if (popularGigsList) popularGigsList.innerHTML = '<p class="loading-placeholder">Loading popular services...</p>';
        } else {
            popularSection.style.display = 'none'; 
        }
    }

    if (allGigsListMainpage) {
        allGigsListMainpage.innerHTML = '<p class="loading-placeholder">Loading services...</p>';
        allGigsListMainpage.classList.remove('no-activity'); 
        allGigsListMainpage.style.display = 'grid'; 
    }

    try {
        if (allFetchedGigsCache.length === 0 || !initialLoadDone) { 
            const response = await fetch(`${API_BASE_URL}/api/services/all`); 
            if (!response.ok) {
                 let errorMessage = `Failed to load services (Status: ${response.status})`;
                 try { const errorData = await response.json(); errorMessage = errorData.message || errorMessage; } catch (e) { /* Non-JSON error */ }
                 throw new Error(errorMessage);
            }
            const data = await response.json();
            allFetchedGigsCache = data.gigs || [];
            initialLoadDone = true; 
        }
        
        let gigsToDisplay = [];
        let categoryDisplayName = category ? category.charAt(0).toUpperCase() + category.slice(1) : "All";

        if (isAllCategory) { 
            gigsToDisplay = allFetchedGigsCache;
            if(allGigsSectionTitleEl) allGigsSectionTitleEl.textContent = "Recently Viewed & More";
        } else {
            const categoryLower = category.toLowerCase();
            gigsToDisplay = allFetchedGigsCache.filter(gig => gig.type && gig.type.toLowerCase() === categoryLower);
            if(allGigsSectionTitleEl) allGigsSectionTitleEl.textContent = `${categoryDisplayName} Services`;
        }
        
        if (popularGigsList && popularSection && popularSection.style.display !== 'none') {
            popularGigsList.innerHTML = ''; 
            const popularSource = allFetchedGigsCache; 
            const popularSample = [...popularSource].sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0)).slice(0, 4);
            
            if (popularSample.length > 0) { 
                popularSample.forEach(gig => popularGigsList.appendChild(createServiceCardSmall(gig)));
            } else { 
                popularGigsList.innerHTML = '<p class="loading-placeholder">No popular services found.</p>'; 
            }
        }

        if (allGigsListMainpage) {
            allGigsListMainpage.innerHTML = ''; 
            if (gigsToDisplay.length > 0) {
                allGigsListMainpage.classList.remove('no-activity');
                allGigsListMainpage.style.display = 'grid'; 
                gigsToDisplay.forEach(gig => allGigsListMainpage.appendChild(createServiceCardLarge(gig)));
            } else {
                allGigsListMainpage.classList.add('no-activity');
                allGigsListMainpage.style.display = 'block'; 
                allGigsListMainpage.innerHTML = `<p class="loading-placeholder">No services found${!isAllCategory ? ` for "${categoryDisplayName}"` : ''}.</p>`;
            }
        }
    } catch (error) { 
        console.error('Error in loadAndDisplayGigs:', error); 
        if (popularGigsList && popularSection && popularSection.style.display !== 'none') {
             popularGigsList.innerHTML = `<p class="loading-placeholder" style="color:var(--color-danger);">${error.message || 'Could not load popular services.'}</p>`; 
        }
        if (allGigsListMainpage) {
            allGigsListMainpage.style.display = 'block';
            allGigsListMainpage.innerHTML = `<p class="loading-placeholder" style="color:var(--color-danger);">${error.message || 'Could not load services.'}</p>`; 
        }
    }
}

// --- DOMContentLoaded Event Listener ---
document.addEventListener("DOMContentLoaded", () => {
    // buyer-header.js handles initializing header profile icons.
    // Call updateUserProfileIcons() if there are other, non-header/nav profile images on this page.
    // Since buyer-dashboard.html doesn't seem to have such, this call might not be strictly necessary here
    // if buyer-header.js already updates the global localStorage 'user' item which this page might read.
    // However, calling it ensures any specific logic for this page's icons runs.
    if (typeof updateUserProfileIcons === 'function') { // This function is defined in this file
        updateUserProfileIcons(); 
    }
    
    loadAndDisplayGigs("all"); 

    const categoryChips = document.querySelectorAll(".buyer-dashboard-page .categories .category-chip");
    if (categoryChips.length > 0) {
        const allChipExplicit = Array.from(categoryChips).find(c => c.dataset.category && c.dataset.category.toLowerCase() === 'all');
        if (allChipExplicit) {
            categoryChips.forEach(c => c.classList.remove("active")); 
            allChipExplicit.classList.add("active");
        } else if (categoryChips[0]) { 
             categoryChips.forEach(c => c.classList.remove("active"));
             categoryChips[0].classList.add("active"); 
        }

        categoryChips.forEach(chip => {
            chip.addEventListener("click", function() {
                categoryChips.forEach(c => c.classList.remove("active"));
                this.classList.add("active");
                const selectedCategory = this.dataset.category;
                loadAndDisplayGigs(selectedCategory);
            });
        });
    }
    
    const userStringForRoleCheck = localStorage.getItem('user'); 
    if (userStringForRoleCheck) {
        try {
            const userForRoleCheck = JSON.parse(userStringForRoleCheck);
            if (userForRoleCheck && userForRoleCheck.role && 
                !['buyer', 'both', 'admin', 'none'].includes(userForRoleCheck.role) 
            ) {
                 console.warn("User on buyer dashboard with unexpected role:", userForRoleCheck.role);
            }
        } catch (e) {
            console.error("Error parsing user for role check on buyer dashboard:", e);
        }
    }
    
    const bottomNavItems = document.querySelectorAll(".buyer-dashboard-page .bottom-nav .nav-item");
    const currentPage = window.location.pathname.split("/").pop() || "buyer-dashboard.html"; 
    bottomNavItems.forEach(item => { 
        item.classList.remove("active"); 
        const itemPage = item.getAttribute("href") ? item.getAttribute("href").split("/").pop() : null;
        const itemDataPage = item.dataset.page;
        if (itemPage === currentPage || (currentPage === "buyer-dashboard.html" && itemDataPage === "home")) { 
            item.classList.add("active");
        }
    });

    const searchBarHeader = document.querySelector('.search-bar-header');
    const searchIconHeader = document.querySelector('.search-icon-header');
    const suggestionsDropdown = document.getElementById('buyer-dashboard-search-suggestions'); // Added this line

    if (searchBarHeader) {
        const performSearch = () => {
            const query = searchBarHeader.value.trim();
            if (query) {
                window.location.href = `buyer-dashboard.html?query=${encodeURIComponent(query)}`;
            }
            // No 'else' needed here, if query is empty, clicking search icon or pressing enter does nothing for an empty query
            // or redirects to a general search page if desired (current behavior is redirect to search.html)
            else {
                // If search is empty, redirect to buyer-dashboard.html without a query to show all items
                window.location.href = 'buyer-dashboard.html'; 
            }
        };
        searchBarHeader.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault(); 
                performSearch();
            }
        });

        // --- Search Suggestions Logic for Buyer Dashboard Header ---
        let suggestionFetchTimeout;
        searchBarHeader.addEventListener('input', async () => {
            const query = searchBarHeader.value.trim();
            if (query.length < 2) { // Minimum characters to trigger suggestions
                if (suggestionsDropdown) { // Check if suggestionsDropdown exists
                    suggestionsDropdown.style.display = 'none';
                    suggestionsDropdown.innerHTML = '';
                } else {
                    console.error("Error: suggestionsDropdown element not found when query length < 2.");
                }
                return;
            }

            clearTimeout(suggestionFetchTimeout);
            suggestionFetchTimeout = setTimeout(async () => {
                try {
                    const response = await fetch(`${API_BASE_URL}/api/services/suggestions?query=${encodeURIComponent(query)}`);
                    if (!response.ok) {
                        throw new Error('Failed to fetch suggestions');
                    }
                    const suggestions = await response.json();

                    if (!suggestionsDropdown) { // Check if suggestionsDropdown exists
                        console.error("Error: suggestionsDropdown element not found in setTimeout.");
                        return;
                    }

                    suggestionsDropdown.innerHTML = ''; // Clear previous suggestions
                    if (suggestions.length > 0) {
                        const header = document.createElement('div');
                        header.className = 'suggestion-header';
                        header.textContent = 'SERVICES';
                        suggestionsDropdown.appendChild(header);

                        suggestions.forEach(suggestion => {
                            const item = document.createElement('div');
                            item.className = 'suggestion-item';
                            item.textContent = suggestion; // CORRECTED: suggestion is a string
                            item.addEventListener('click', () => {
                                searchBarHeader.value = suggestion; // CORRECTED: suggestion is a string
                                if (suggestionsDropdown) {
                                    suggestionsDropdown.style.display = 'none';
                                }
                                window.location.href = `buyer-dashboard.html?query=${encodeURIComponent(suggestion)}`; // CORRECTED
                            });
                            suggestionsDropdown.appendChild(item);
                        });
                        suggestionsDropdown.style.display = 'block';
                    } else {
                        suggestionsDropdown.style.display = 'none';
                    }
                } catch (error) {
                    console.error('Error fetching search suggestions:', error);
                    if (suggestionsDropdown) { // Check if suggestionsDropdown exists
                        suggestionsDropdown.style.display = 'none';
                    } else {
                        console.error("Error: suggestionsDropdown element not found in catch block.");
                    }
                }
            }, 300); // Debounce API calls
        });

        // Hide suggestions when clicking outside
        document.addEventListener('click', (event) => {
            if (searchBarHeader && suggestionsDropdown && // Ensure suggestionsDropdown is not null
                !searchBarHeader.contains(event.target) && 
                !suggestionsDropdown.contains(event.target)) {
                suggestionsDropdown.style.display = 'none';
            }
        });
    }
});