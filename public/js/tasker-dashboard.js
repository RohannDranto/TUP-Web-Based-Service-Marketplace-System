// public/js/tasker-dashboard.js
document.addEventListener('DOMContentLoaded', function () {
    const API_BASE_URL = 'http://localhost:3001';
    let token = localStorage.getItem('token');
    let currentUser = null;

    // --- DOM Element Selectors for Dashboard CONTENT ---
    const sidebarProfilePic = document.getElementById('sidebar-profile-pic');
    const sidebarUserName = document.getElementById('sidebar-user-name');
    const sidebarUserHandle = document.getElementById('sidebar-user-handle');
    const viewProfileBtn = document.getElementById('view-profile-btn');
    const joinedDateFullEl = document.getElementById('joined-date-full');
    const inboxStatusEl = document.getElementById('inbox-status');
    const activeOrdersCountValEl = document.getElementById('active-orders-count-val');
    const activeOrdersValueEl = document.getElementById('active-orders-value');
    const completedOrdersCountValEl = document.getElementById('completed-orders-count-val');
    const canceledOrdersCountValEl = document.getElementById('canceled-orders-count-val');
    const dashboardLogoutBtnSidebar = document.getElementById('dashboard-logout-btn-sidebar');

    const welcomeMessage = document.getElementById('welcome-message');
    const carouselContainer = document.querySelector('.carousel-container');
    const carouselWrapper = document.querySelector('.carousel-wrapper');
    const staticSlides = document.querySelectorAll('.carousel-slide'); // Keep static if HTML has them
    const dotsContainer = document.querySelector('.carousel-dots');
    let dots = [];
    const quickActiveOrdersEl = document.getElementById('quick-active-orders');
    const quickPendingGigsEl = document.getElementById('quick-pending-gigs');
    const quickEarnedMonthEl = document.getElementById('quick-earned-month');
    const quickResponseRateEl = document.getElementById('quick-response-rate');

    // --- Essential Element Check for Dashboard CONTENT ---
    const essentialElementsMap = {
        sidebarProfilePic, sidebarUserName, sidebarUserHandle, viewProfileBtn,
        joinedDateFullEl, inboxStatusEl, activeOrdersCountValEl, activeOrdersValueEl,
        completedOrdersCountValEl, canceledOrdersCountValEl, dashboardLogoutBtnSidebar,
        welcomeMessage, carouselContainer, carouselWrapper, dotsContainer,
        quickActiveOrdersEl, quickPendingGigsEl, quickEarnedMonthEl, quickResponseRateEl
    };
    const missingElements = [];
    for (const key in essentialElementsMap) {
        if (!essentialElementsMap[key]) {
            // Allow staticSlides to be optional if the carousel containers exist
            if (key === 'staticSlides' && carouselContainer && carouselWrapper) continue;
            missingElements.push(key + " (dashboard content)");
        }
    }
    if (missingElements.length > 0) {
        const errorMessage = `Tasker Dashboard page error: Missing elements: ${missingElements.join(', ')}.`;
        console.error("CRITICAL: " + errorMessage);
        const mainContentArea = document.querySelector('.dashboard-main-content') || document.body;
        if (mainContentArea) {
             mainContentArea.innerHTML = `<p style='color:red; text-align:center; padding:20px;'>${errorMessage}</p>`;
        } else if (document.body) {
            document.body.innerHTML = `<p style='color:red; text-align:center; padding:20px;'>${errorMessage}</p>`;
        }
        return;
    }

    // --- Primary Auth Check ---
    token = localStorage.getItem('token');
    if (!token) {
        console.warn("TaskerDashboard: No token found at script start. Tasker-header.js should handle redirection.");
        const mainContentArea = document.querySelector('.dashboard-main-content');
        if(mainContentArea && !window.location.pathname.endsWith('login.html')) {
            mainContentArea.innerHTML =
            `<p style='color:orange; text-align:center; padding:20px;'>Session information is missing. If you are not redirected shortly, please <a href="login.html">log in</a>.</p>`;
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

    // --- Utility Functions ---
    function sanitizeDashboardImageUrl(url, isFallback = false, defaultImg = 'images/default-avatar.png') {
        if (isFallback || !url || typeof url !== 'string' || url.trim() === "") return defaultImg;
        if (url.startsWith('http')) return url;
        if (url.startsWith('/uploads')) return `${API_BASE_URL}${url}`;
        if (url.startsWith('/')) return `${API_BASE_URL}${url}`;
        return `${API_BASE_URL}/${url}`;
    }

    function initializeDashboardUI() {
        if (welcomeMessage) welcomeMessage.textContent = 'Loading...';
        if (sidebarUserName) sidebarUserName.textContent = 'Loading...';
        if (sidebarUserHandle) sidebarUserHandle.textContent = '@...';
        if (sidebarProfilePic) sidebarProfilePic.src = sanitizeDashboardImageUrl(null, true);
        if (joinedDateFullEl) joinedDateFullEl.textContent = "Loading...";
        if (inboxStatusEl) inboxStatusEl.textContent = "Loading...";
        if (activeOrdersCountValEl) activeOrdersCountValEl.textContent = "0";
        if (activeOrdersValueEl) activeOrdersValueEl.innerHTML = `(₱0.00) <i class="fas fa-chevron-right"></i>`;
        if (completedOrdersCountValEl) completedOrdersCountValEl.textContent = "0";
        if (canceledOrdersCountValEl) canceledOrdersCountValEl.textContent = "0";
        if (quickActiveOrdersEl) quickActiveOrdersEl.textContent = "0";
        if (quickPendingGigsEl) quickPendingGigsEl.textContent = "0";
        if (quickEarnedMonthEl) quickEarnedMonthEl.textContent = "₱0.00";
        if (quickResponseRateEl) quickResponseRateEl.textContent = "N/A";
    }

    function updateDashboardProfileDOM(profileData) {
        if (!profileData) {
            console.warn("TaskerDashboard: updateDashboardProfileDOM called with no profileData.");
            return;
        }
        // Admins might view tasker dashboards, but tasker-specific actions should be for taskers/both.
        // The primary role check for access is in tasker-header.js. This is for DOM content display.
        if (profileData.role !== 'tasker' && profileData.role !== 'admin' && profileData.role !== 'both') {
            console.warn(`TaskerDashboard: User role is '${profileData.role}', not tasker/admin/both. Aborting DOM update for tasker view.`);
            // Do not auto-logout admin from here. Header script manages overall access.
            if (profileData.role !== 'admin' && typeof window.handleTaskerHeaderLogout === 'function') {
                 window.handleTaskerHeaderLogout(false);
            } else if (profileData.role !== 'admin' && !window.location.pathname.endsWith('login.html')){
                 window.location.href = 'login.html';
            }
            return;
        }

        const fullName = `${profileData.firstName || 'Tasker'} ${profileData.lastName || ''}`.trim();
        if (sidebarUserName) sidebarUserName.textContent = fullName;
        if (welcomeMessage) welcomeMessage.textContent = `Welcome, ${profileData.firstName || 'Tasker'}!`;
        if (sidebarUserHandle) sidebarUserHandle.textContent = profileData.username ? `@${profileData.username}` : (profileData.email ? `@${profileData.email.split('@')[0]}` : '@taskerhandle');
        if (sidebarProfilePic) {
            sidebarProfilePic.src = sanitizeDashboardImageUrl(profileData.profilePictureUrl);
            sidebarProfilePic.onerror = function() {this.onerror=null; this.src=sanitizeDashboardImageUrl(null, true);};
        }

        if (profileData.createdAt) {
            const joinedDate = new Date(profileData.createdAt);
            if (joinedDateFullEl) {
                joinedDateFullEl.textContent = joinedDate.toLocaleString('default', { month: 'long' }) + ' ' + joinedDate.getFullYear();
            }
        } else { if (joinedDateFullEl) joinedDateFullEl.textContent = "N/A"; }

        if (inboxStatusEl) {
            inboxStatusEl.textContent = (profileData.unreadMessagesCount && profileData.unreadMessagesCount > 0)
                ? `${profileData.unreadMessagesCount} New`
                : 'View All';
        }
    }

    async function fetchDashboardTaskerStats() {
        const currentToken = localStorage.getItem('token');
        if (!currentToken || !currentUser || (currentUser.role !== 'tasker' && currentUser.role !== 'admin' && currentUser.role !== 'both')) {
            console.log("TaskerDashboard: Skipping stats fetch - no valid token/user or user is not tasker/admin/both for this context.");
            return;
        }
        try {
            const response = await fetch(`${API_BASE_URL}/api/orders/tasker/dashboard-stats`, {
                headers: { 'Authorization': `Bearer ${currentToken}` }
            });
            if (!response.ok) {
                if (response.status === 401 || response.status === 403) {
                    console.warn("TaskerDashboard: Auth error fetching stats. Calling global logout.");
                    if (typeof window.handleTaskerHeaderLogout === 'function') window.handleTaskerHeaderLogout(false);
                    return;
                }
                const errData = await response.json().catch(() => ({ message: `Stats fetch HTTP error (${response.status})` }));
                throw new Error(errData.message);
            }
            const stats = await response.json();
            if (activeOrdersCountValEl) activeOrdersCountValEl.textContent = stats.activeOrdersCount || 0;
            if (activeOrdersValueEl) activeOrdersValueEl.innerHTML = `(₱${(stats.activeOrdersValue || 0).toFixed(2)}) <i class="fas fa-chevron-right"></i>`;
            if (completedOrdersCountValEl) completedOrdersCountValEl.textContent = stats.completedOrdersCount || 0;
            if (canceledOrdersCountValEl) canceledOrdersCountValEl.textContent = stats.canceledOrdersCount || 0;
            if (quickActiveOrdersEl) quickActiveOrdersEl.textContent = stats.activeOrdersCount || 0;
            if (quickPendingGigsEl) quickPendingGigsEl.textContent = stats.pendingGigsCount || 0;
            if (quickEarnedMonthEl) quickEarnedMonthEl.textContent = `₱${(stats.earnedInCurrentMonth || 0).toFixed(2)}`;
            if (quickResponseRateEl) quickResponseRateEl.textContent = stats.responseRate ? `${stats.responseRate}%` : "N/A";
        } catch (error) {
            console.error("TaskerDashboard: Error fetching tasker stats:", error.message);
            // Optionally display an error to the user in the stats fields
             if (quickActiveOrdersEl) quickActiveOrdersEl.textContent = "Error";
             if (quickPendingGigsEl) quickPendingGigsEl.textContent = "Error";
             if (quickEarnedMonthEl) quickEarnedMonthEl.textContent = "Error";
             if (quickResponseRateEl) quickResponseRateEl.textContent = "Error";
        }
    }

    // --- Carousel Logic ---
    let currentCarouselSlide = 0;
    let carouselSlideInterval;
    const totalCarouselSlidesActual = staticSlides.length;

    if (dotsContainer && totalCarouselSlidesActual > 0) {
        dotsContainer.innerHTML = '';
        for (let i = 0; i < totalCarouselSlidesActual; i++) {
            const dot = document.createElement('span');
            dot.classList.add('dot');
            if (i === 0) dot.classList.add('active');
            dot.dataset.slideIndex = i;
            dotsContainer.appendChild(dot);
        }
        dots = Array.from(dotsContainer.querySelectorAll('.dot'));

        if (carouselWrapper && carouselContainer) {
            carouselWrapper.style.width = `${totalCarouselSlidesActual * 100}%`;
            staticSlides.forEach(slide => {
                slide.style.width = `${100 / totalCarouselSlidesActual}%`;
            });
        }
    }

    function goToCarouselSlide(index) {
        if (totalCarouselSlidesActual <= 0 || !carouselWrapper) return;
        if (index < 0) index = totalCarouselSlidesActual - 1;
        else if (index >= totalCarouselSlidesActual) index = 0;

        carouselWrapper.style.transform = `translateX(-${index * (100 / totalCarouselSlidesActual)}%)`;
        currentCarouselSlide = index;

        if (dots.length === totalCarouselSlidesActual) {
            dots.forEach(d => d.classList.remove('active'));
            if (dots[currentCarouselSlide]) dots[currentCarouselSlide].classList.add('active');
        }
    }

    function nextCarouselSlideAction() {
        goToCarouselSlide(currentCarouselSlide + 1);
    }

    if (dots.length === totalCarouselSlidesActual) {
        dots.forEach((dot) => {
            dot.addEventListener('click', function() {
                goToCarouselSlide(parseInt(this.dataset.slideIndex));
                resetCarouselInterval();
            });
        });
    }

    function startCarouselInterval() {
        if (totalCarouselSlidesActual > 1) {
            clearInterval(carouselSlideInterval);
            carouselSlideInterval = setInterval(nextCarouselSlideAction, 5000);
        }
    }
    function resetCarouselInterval() {
        clearInterval(carouselSlideInterval);
        startCarouselInterval();
    }

    if (totalCarouselSlidesActual > 0) {
        goToCarouselSlide(0);
        startCarouselInterval();
    }


    // --- Event Listeners for Dashboard-Specific Buttons ---
    if (viewProfileBtn) viewProfileBtn.addEventListener('click', () => { window.location.href = 'profile-settings.html'; });

    if (dashboardLogoutBtnSidebar) {
        dashboardLogoutBtnSidebar.addEventListener('click', () => {
            if (typeof window.handleTaskerHeaderLogout === 'function') {
                window.handleTaskerHeaderLogout(); // Call global logout from header
            } else {
                console.warn("TaskerDashboard: Global handleTaskerHeaderLogout not found. Using local fallback.");
                localStorage.removeItem('token'); localStorage.removeItem('user');
                window.location.href = 'login.html';
            }
        });
    }

    // --- Initial Data Loading for Dashboard Content ---
    async function loadDashboardPageContent() {
        initializeDashboardUI();

        const userString = localStorage.getItem('user');
        if (userString) {
            try { currentUser = JSON.parse(userString); }
            catch (e) { console.error("TaskerDashboard: Error parsing user from localStorage:", e); currentUser = null; }
        }

        const currentToken = localStorage.getItem('token');
        if (!currentToken && !window.location.pathname.endsWith('login.html')) {
            console.warn("TaskerDashboard: Token missing at content load. Header should have redirected or will redirect.");
            if (typeof window.handleTaskerHeaderLogout === 'function') window.handleTaskerHeaderLogout(false);
            else if (!window.location.pathname.endsWith('login.html')) window.location.href = 'login.html';
            return;
        }


        if (currentUser && currentUser._id && (currentUser.role === 'tasker' || currentUser.role === 'admin' || currentUser.role === 'both')) {
            console.log("TaskerDashboard: User from LS is authorized, updating DOM & fetching stats.", currentUser.email, "Role:", currentUser.role);
            updateDashboardProfileDOM(currentUser);
            // Only fetch tasker-specific stats if the role is actually tasker or both
            if (currentUser.role === 'tasker' || currentUser.role === 'both') {
                await fetchDashboardTaskerStats();
            }
        } else if (currentUser && currentUser.role !== 'tasker' && currentUser.role !== 'admin' && currentUser.role !== 'both') {
            console.warn("TaskerDashboard: User from LS is not tasker/admin/both. Header script should redirect if this page is protected.");
            if (typeof window.handleTaskerHeaderLogout === 'function' && currentUser.role !== 'admin') {
                window.handleTaskerHeaderLogout(false);
            } else if (currentUser.role !== 'admin' && !window.location.pathname.endsWith('login.html')) {
                window.location.href = 'login.html';
            }
        } else if (!currentUser && currentToken) {
            console.log("TaskerDashboard: Token exists but no user in LS. Attempting profile fetch for dashboard.");
            try {
                const response = await fetch(`${API_BASE_URL}/api/users/profile`, {
                    headers: {
                        'Authorization': `Bearer ${currentToken}`,
                        'Cache-Control': 'no-cache, no-store, must-revalidate',
                        'Pragma': 'no-cache',
                        'Expires': '0'
                    }});
                if (response.ok) {
                    const freshUserFromFetch = await response.json();
                    if (freshUserFromFetch && freshUserFromFetch._id && (freshUserFromFetch.role === 'tasker' || freshUserFromFetch.role === 'admin' || freshUserFromFetch.role === 'both')) {
                        currentUser = freshUserFromFetch;
                        localStorage.setItem('user', JSON.stringify(currentUser));
                        updateDashboardProfileDOM(currentUser);
                        if (currentUser.role === 'tasker' || currentUser.role === 'both') {
                             await fetchDashboardTaskerStats();
                        }
                    } else if (freshUserFromFetch) { // User valid, but not correct role
                        if (typeof window.handleTaskerHeaderLogout === 'function' && freshUserFromFetch.role !== 'admin') window.handleTaskerHeaderLogout(false);
                    } else { // Invalid user data from API
                        if (typeof window.handleTaskerHeaderLogout === 'function') window.handleTaskerHeaderLogout(false);
                    }
                } else if ((response.status === 401 || response.status === 403)) {
                     if (typeof window.handleTaskerHeaderLogout === 'function') window.handleTaskerHeaderLogout(false);
                } else {
                     console.warn("TaskerDashboard: Profile fetch failed for content load with status " + response.status);
                }
            } catch (err) {
                console.error("TaskerDashboard: Error during direct profile fetch:", err);
                if (typeof window.handleTaskerHeaderLogout === 'function') window.handleTaskerHeaderLogout(false);
            }
        } else {
            console.warn("TaskerDashboard: No token or user for content load. Header script should have redirected.");
        }
    }

    if (token) { // Initial token check again before loading
        loadDashboardPageContent();
    }

    // --- Search Suggestions Logic for Tasker Dashboard Header ---
    const taskerSearchBar = document.getElementById('tasker-dashboard-search-bar');
    const taskerSuggestionsDropdown = document.getElementById('tasker-dashboard-search-suggestions');
    const taskerSearchIcon = document.querySelector('#tasker-dashboard-search-bar + .search-icon-header');

    if (taskerSearchBar && taskerSuggestionsDropdown) {
        let suggestionFetchTimeout;

        const performTaskerSearch = () => {
            const query = taskerSearchBar.value.trim();
            if (query) {
                // Navigate to a relevant page for taskers, e.g., tasker-gigs.html or a new search results page for taskers
                // For now, let's assume it reloads the dashboard with a query, which might filter content (needs implementation)
                window.location.href = `tasker-dashboard.html?query=${encodeURIComponent(query)}`;
            } else {
                window.location.href = 'tasker-dashboard.html'; // Reload without query
            }
            taskerSuggestionsDropdown.style.display = 'none';
        };

        taskerSearchBar.addEventListener('input', async () => {
            const query = taskerSearchBar.value.trim();
            if (query.length < 2) {
                taskerSuggestionsDropdown.style.display = 'none';
                taskerSuggestionsDropdown.innerHTML = '';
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

                    taskerSuggestionsDropdown.innerHTML = '';
                    if (suggestions.length > 0) {
                        const header = document.createElement('div');
                        header.className = 'suggestion-header';
                        header.textContent = 'SERVICES';
                        taskerSuggestionsDropdown.appendChild(header);

                        suggestions.forEach(suggestion => {
                            const item = document.createElement('div');
                            item.className = 'suggestion-item';
                            item.textContent = suggestion; // CORRECTED: suggestion is a string
                            item.addEventListener('click', () => {
                                taskerSearchBar.value = suggestion; // CORRECTED: suggestion is a string
                                taskerSuggestionsDropdown.style.display = 'none';
                                window.location.href = `tasker-dashboard.html?query=${encodeURIComponent(suggestion)}`; // CORRECTED
                            });
                            taskerSuggestionsDropdown.appendChild(item);
                        });
                        taskerSuggestionsDropdown.style.display = 'block';
                    } else {
                        taskerSuggestionsDropdown.style.display = 'none';
                    }
                } catch (error) {
                    console.error('Error fetching tasker search suggestions:', error);
                    taskerSuggestionsDropdown.style.display = 'none';
                }
            }, 300); // Debounce API calls
        });

        taskerSearchBar.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                performTaskerSearch();
            }
        });

        if (taskerSearchIcon) {
            taskerSearchIcon.addEventListener('click', () => {
                performTaskerSearch();
            });
        }

        document.addEventListener('click', (event) => {
            if (!taskerSearchBar.contains(event.target) && !taskerSuggestionsDropdown.contains(event.target)) {
                taskerSuggestionsDropdown.style.display = 'none';
            }
        });

        // Handle initial query from URL if present (e.g., after a suggestion click)
        const urlParams = new URLSearchParams(window.location.search);
        const initialQuery = urlParams.get('query');
        if (initialQuery) {
            taskerSearchBar.value = initialQuery;
            // Potentially trigger a function here to load/filter content based on the query
            console.log(`Tasker dashboard loaded with query: ${initialQuery}`);
            // Example: loadFilteredContent(initialQuery);
        }

    } else {
        if (!taskerSearchBar) console.error("Tasker dashboard search bar (#tasker-dashboard-search-bar) not found.");
        if (!taskerSuggestionsDropdown) console.error("Tasker dashboard suggestions dropdown (#tasker-dashboard-search-suggestions) not found.");
    }

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && window.location.pathname.includes('tasker-dashboard.html')) {
            const currentTokenOnVisible = localStorage.getItem('token');
            const userStringOnVisible = localStorage.getItem('user');
            let userFromStorageOnVisible = null;
            if(userStringOnVisible) try {userFromStorageOnVisible = JSON.parse(userStringOnVisible);} catch(e) { console.error("Error parsing user on visibility change:", e);}

            if (currentTokenOnVisible && userFromStorageOnVisible && (userFromStorageOnVisible.role === 'tasker' || userFromStorageOnVisible.role === 'admin' || userFromStorageOnVisible.role === 'both')) {
                console.log("TaskerDashboard: Page visible again, refreshing dashboard content.");
                currentUser = userFromStorageOnVisible;
                updateDashboardProfileDOM(currentUser);
                 if (currentUser.role === 'tasker' || currentUser.role === 'both') {
                    fetchDashboardTaskerStats();
                }
            } else if (!currentTokenOnVisible && !window.location.pathname.endsWith('login.html') ) {
                if (typeof window.handleTaskerHeaderLogout === 'function') window.handleTaskerHeaderLogout(false);
                else { window.location.href = 'login.html'; }
            }
        }
    });
});