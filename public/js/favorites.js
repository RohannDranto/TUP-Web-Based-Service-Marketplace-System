// public/js/favorites.js
document.addEventListener('DOMContentLoaded', function() {
    const API_BASE_URL = 'http://localhost:3001';
    const token = localStorage.getItem('token');

    const userFavoritesGrid = document.getElementById('user-favorites-grid');
    const noFavoritesMessageEl = document.getElementById('no-favorites-message'); 

    // Check for essential elements for this page
    if (!userFavoritesGrid || !noFavoritesMessageEl) {
        console.error("Favorites page critical elements missing (user-favorites-grid or no-favorites-message).");
        // Optionally display a more generic error if the structure is broken
        if (document.body && !document.querySelector('.page-load-error')) { // Avoid multiple error messages
            const errorDiv = document.createElement('p');
            errorDiv.className = 'page-load-error';
            errorDiv.textContent = "Error loading favorites page content. Please try refreshing.";
            errorDiv.style.color = "red";
            errorDiv.style.textAlign = "center";
            document.body.prepend(errorDiv);
        }
        return;
    }

    if (!token) {
        userFavoritesGrid.innerHTML = '<p class="error-message" style="grid-column: 1 / -1; text-align:center;">Please log in to see your favorites. Redirecting...</p>';
        noFavoritesMessageEl.style.display = 'none';
        setTimeout(() => {
            if (!window.location.pathname.endsWith('login.html')) { // Prevent redirect loop
                window.location.href = 'login.html';
            }
        }, 2000);
        return;
    }

    // --- Create Favorite Gig Card (reusing .service-card-large styling) ---
    function createFavoriteGigCard(gig) {
        const card = document.createElement('div');
        card.className = 'service-card-large'; 
        card.dataset.gigId = gig._id;

        const mainImageUrl = (gig.imageUrls && gig.imageUrls.length > 0) ? sanitizeImageUrl(gig.imageUrls[0], false, 'images/service-placeholder-lg.png') : sanitizeImageUrl(null, true, 'images/service-placeholder-lg.png');
        const providerName = (gig.user && (gig.user.firstName || gig.user.lastName)) 
                             ? `${gig.user.firstName || ''} ${gig.user.lastName || ''}`.trim() 
                             : "Tasker";
        const providerAvatarUrl = gig.user && gig.user.profilePictureUrl ? sanitizeImageUrl(gig.user.profilePictureUrl) : sanitizeImageUrl(null, true, 'images/default-avatar.png');

        card.innerHTML = `
            <img src="${mainImageUrl}" alt="${gig.name || 'Service Image'}" class="service-image" onerror="this.onerror=null; this.src='${sanitizeImageUrl(null, true, 'images/service-placeholder-lg.png')}';">
            <div class="service-details">
                <div class="provider-info" data-provider-name="${providerName}">
                    <div class="avatar-container">
                        <img src="${providerAvatarUrl}" alt="${providerName}" class="provider-avatar-img">
                        <div class="provider-avatar-initial" style="display:none;">${providerName.charAt(0).toUpperCase()}</div>
                    </div>
                    <div>
                        <span class="provider-name">${providerName}</span>
                        ${gig.user && gig.user.taskerType ? `<span class="provider-badge">${gig.user.taskerType}</span>` : ''}
                    </div>
                    <i class="fa-solid fa-heart heart-icon" title="Remove from Favorites"></i>
                </div>
                <p class="service-title">${gig.name || 'Untitled Service'}</p>
                <div class="service-footer">
                    <span class="rating">
                        <i class="fa-solid fa-star"></i> ${gig.averageRating?.toFixed(1) || 'N/A'} 
                        <span class="rating-count">(${gig.reviewCount || gig.user?.totalReviews || 0})</span>
                    </span>
                    <span class="price">From <span class="price-value">₱${gig.rate !== undefined ? gig.rate : 'N/A'}</span></span>
                </div>
            </div>
        `;
        
        const providerAvatarImg = card.querySelector('.provider-avatar-img');
        if (providerAvatarImg && typeof handleImageError === 'function') { // Assumes handleImageError is global
            if (!providerAvatarUrl || providerAvatarUrl.includes('default-avatar.png') || providerAvatarUrl === sanitizeImageUrl(null,true)) {
                handleImageError(providerAvatarImg, providerName.charAt(0).toUpperCase());
            } else {
                providerAvatarImg.onerror = function() { handleImageError(this, providerName.charAt(0).toUpperCase()); };
            }
        }


        card.querySelector('.heart-icon').addEventListener('click', async (e) => {
            e.stopPropagation(); 
            // No confirmation for quicker removal from this dedicated page
            try {
                const response = await fetch(`${API_BASE_URL}/api/favorites/${gig._id}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const result = await response.json();
                if (!response.ok) throw new Error(result.message || "Failed to remove favorite.");
                
                const userString = localStorage.getItem('user');
                if (userString) {
                    let localUser = JSON.parse(userString);
                    localUser.favoriteGigs = result.favorites ? result.favorites.map(favGig => (typeof favGig === 'object' ? favGig._id : favGig)) : [];
                    localStorage.setItem('user', JSON.stringify(localUser));
                }
                fetchUserFavorites(); 
            } catch (error) {
                console.error("Error removing favorite:", error);
                alert(`Error: ${error.message}`);
            }
        });
        card.addEventListener('click', () => { window.location.href = `service-detail.html?id=${gig._id}`; });
        return card;
    }

    async function fetchUserFavorites() {
        userFavoritesGrid.innerHTML = '<p class="loading-placeholder" style="grid-column: 1 / -1;">Loading your favorites...</p>';
        noFavoritesMessageEl.style.display = 'none';
        noFavoritesMessageEl.classList.remove('show'); 

        try {
            const response = await fetch(`${API_BASE_URL}/api/favorites`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!response.ok) {
                let errorMessage = `Failed to fetch favorites (Status: ${response.status})`;
                try { const errorData = await response.json(); errorMessage = errorData.message || errorMessage; } catch (e) { /* Non-JSON error */ }
                throw new Error(errorMessage);
            }
            const data = await response.json(); 
            
            userFavoritesGrid.innerHTML = ''; 
            if (data.favorites && data.favorites.length > 0) {
                data.favorites.forEach(gig => {
                    if (gig && gig._id) { 
                        userFavoritesGrid.appendChild(createFavoriteGigCard(gig));
                    } else {
                        console.warn("Received invalid or incomplete gig data in favorites list:", gig);
                    }
                });
            } else {
                noFavoritesMessageEl.style.display = 'flex'; 
                noFavoritesMessageEl.classList.add('show');
            }
        } catch (error) {
            console.error("Error fetching user favorites:", error);
            userFavoritesGrid.innerHTML = `<p class="error-message" style="text-align:center; grid-column: 1 / -1;">Could not load your favorites: ${error.message}</p>`;
            noFavoritesMessageEl.style.display = 'none';
        }
    }
    
    // Initial fetch logic
    if (token) { 
        fetchUserFavorites();
    }

    // Update header profile icon (assuming buyer-dashboard.js loaded first and made it global)
    if (typeof updateUserProfileIcons === 'function') { 
        updateUserProfileIcons(); 
    } else {
        console.warn("favorites.js: updateUserProfileIcons function is not defined. Ensure buyer-dashboard.js or a shared header script is loaded first.");
    }

    // Update active state for bottom navigation
    const bottomNavItems = document.querySelectorAll(".bottom-nav .nav-item");
    bottomNavItems.forEach(item => {
        item.classList.remove("active");
        const itemPage = item.dataset.page;
        const itemHref = item.getAttribute("href");
        if (itemPage === "favorites" || (itemHref && itemHref.includes("favorites.html"))) {
            item.classList.add("active");
        }
    });

    // Header Search Bar Functionality
    const searchBarHeader = document.querySelector('#main-search-bar-header'); 
    const searchIconHeader = document.querySelector('.search-icon-header'); 

    if (searchBarHeader) {
        const performSearch = () => {
            const query = searchBarHeader.value.trim();
            if (query) {
                window.location.href = `search.html?query=${encodeURIComponent(query)}`;
            } else {
                window.location.href = 'search.html';
            }
        };
        searchBarHeader.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                performSearch();
            }
        });
        if (searchIconHeader) {
            searchIconHeader.style.cursor = 'pointer';
            searchIconHeader.addEventListener('click', performSearch);
        }
    }
});