// public/js/service-detail.js
document.addEventListener('DOMContentLoaded', async function() {
    const API_BASE_URL = 'http://localhost:3001';
    const token = localStorage.getItem('token'); 

    // --- Helper to sanitize Image URLs (ensure API_BASE_URL is accessible) ---
    function sanitizeDetailImageUrl(url, isFallback = false, defaultImage = 'images/service-placeholder.png') {
        if (isFallback || !url || typeof url !== 'string' || url.trim() === "") return defaultImage;
        if (url.startsWith('http')) return url; 
        if (url.startsWith('/')) return `${API_BASE_URL}${url}`; 
        return `${API_BASE_URL}/${url}`; 
    }
    function sanitizeAvatarUrl(url, isFallback = false) {
        return sanitizeDetailImageUrl(url, isFallback, 'images/default-avatar.png');
    }

    const params = new URLSearchParams(window.location.search);
    const gigId = params.get('id');
    const mainContentArea = document.querySelector('.service-detail-page-container'); 

    if (!gigId) {
        if (mainContentArea) mainContentArea.innerHTML = '<p style="text-align:center; color:red; padding:30px;">Service ID not provided. Please go back and select a service.</p>';
        document.title = "Service Not Found - TUP GrayHub";
        console.error("No Gig ID found in URL for service-detail page.");
        return; 
    }

    // --- DOM Element References ---
    const gigTitleMainEl = document.getElementById('gig-title-main');
    const providerAvatarMainEl = document.getElementById('provider-avatar-main');
    const providerNameMainEl = document.getElementById('provider-name-main');
    const providerNameMainLink = document.getElementById('provider-name-main-link');
    const providerLevelBadgeEl = document.getElementById('provider-level-badge');
    const gigAvgRatingEl = document.getElementById('gig-avg-rating');
    const gigRatingCountEl = document.getElementById('gig-rating-count');
    const favoriteGigBtn = document.getElementById('favorite-gig-btn');
    const shareGigBtn = document.getElementById('share-gig-btn');
    const moreOptionsGigBtn = document.getElementById('more-options-gig-btn');
    const gigOptionsDropdownMenu = document.getElementById('gig-options-dropdown-menu');
    const reportGigLink = document.getElementById('report-gig-link');
    const carouselMainImageEl = document.getElementById('carousel-main-image');
    const carouselThumbnailsContainerEl = document.getElementById('carousel-thumbnails-container');
    const carouselPrevBtn = document.getElementById('carousel-prev-btn');
    const carouselNextBtn = document.getElementById('carousel-next-btn');
    const reviewsCountEl = document.getElementById('reviews-count');
    const seeAllReviewsBtn = document.getElementById('see-all-reviews-btn');
    const reviewsListPreviewEl = document.getElementById('reviews-list-preview');
    const gigDescriptionFullEl = document.getElementById('gig-description-full');
    const providerAvatarAboutEl = document.getElementById('provider-avatar-about');
    const providerNameAboutEl = document.getElementById('provider-name-about');
    const providerNameAboutLink = document.getElementById('provider-name-about-link');
    const providerTaglineEl = document.getElementById('provider-tagline');
    const providerAvgRatingAboutEl = document.getElementById('provider-avg-rating-about');
    const providerOrdersCompletedAboutEl = document.getElementById('provider-orders-completed-about');
    const providerDescriptionFullEl = document.getElementById('provider-description-full');
    const contactProviderFromAboutBtn = document.getElementById('contact-provider-from-about');
    const sidebarGigTypeEl = document.getElementById('sidebar-gig-type');
    const sidebarGigPriceEl = document.getElementById('sidebar-gig-price');
    const sidebarGigShortDescEl = document.getElementById('sidebar-gig-short-desc');
    const packageDetailsListEl = document.getElementById('package-details-list');
    const sidebarContactBtn = document.getElementById('sidebar-contact-btn');
    const messageSellerCardTrigger = document.getElementById('message-seller-card-trigger');
    const messageSellerAvatarEl = document.getElementById('message-seller-avatar');
    const messageSellerNameEl = document.getElementById('message-seller-name');
    const messageSellerStatusEl = document.getElementById('message-seller-status');
    
    // Message Modal Elements
    const messageSellerModal = document.getElementById('message-seller-modal');
    const modalSellerAvatar = document.getElementById('modal-seller-avatar');
    const modalMessageTitle = document.getElementById('modal-message-title');
    const modalSellerAvailability = document.getElementById('modal-seller-availability');
    const modalSellerResponseTime = document.getElementById('modal-seller-response-time');
    const closeMessageSellerModalBtn = document.getElementById('close-message-seller-modal');
    const messageTextarea = document.getElementById('message-textarea');
    const messageCharCount = document.getElementById('message-char-count');
    const messageSuggestionsContainer = document.querySelector('.message-suggestions');
    const sendMessageBtn = document.getElementById('send-message-btn');


    let currentGigData = null; 
    let currentImageIndex = 0;

    function updateMainCarouselImage(imageUrlToDisplay) {
        if (carouselMainImageEl) carouselMainImageEl.src = sanitizeDetailImageUrl(imageUrlToDisplay, false, 'images/service-placeholder-lg.png');
        if (carouselThumbnailsContainerEl && currentGigData && currentGigData.imageUrls) {
            carouselThumbnailsContainerEl.querySelectorAll('img').forEach((thumb) => {
                thumb.classList.remove('active');
                if (thumb.dataset.originalUrl === currentGigData.imageUrls[currentImageIndex]) {
                    thumb.classList.add('active');
                }
            });
        }
    }

    if (carouselPrevBtn && carouselNextBtn) {
        carouselPrevBtn.addEventListener('click', () => {
            if (!currentGigData || !currentGigData.imageUrls || currentGigData.imageUrls.length === 0) return;
            currentImageIndex = (currentImageIndex - 1 + currentGigData.imageUrls.length) % currentGigData.imageUrls.length;
            updateMainCarouselImage(currentGigData.imageUrls[currentImageIndex]);
        });
        carouselNextBtn.addEventListener('click', () => {
            if (!currentGigData || !currentGigData.imageUrls || currentGigData.imageUrls.length === 0) return;
            currentImageIndex = (currentImageIndex + 1) % currentGigData.imageUrls.length;
            updateMainCarouselImage(currentGigData.imageUrls[currentImageIndex]);
        });
    }

    async function fetchGigDetails() {
        try {
            const response = await fetch(`${API_BASE_URL}/api/services/public/details/${gigId}`);
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ message: `Service with ID ${gigId} not found or an error occurred.` }));
                throw new Error(errorData.message || `Failed to fetch service (Status: ${response.status})`);
            }
            currentGigData = await response.json(); 
            if (!currentGigData || !currentGigData._id) {
                throw new Error("Received invalid service data from the server.");
            }
            populatePage(currentGigData);
        } catch (err) {
            console.error("Error fetching service details:", err);
            if (mainContentArea) mainContentArea.innerHTML = `<p style="text-align:center; color:var(--color-danger); padding:30px;">Error: ${err.message}</p>`;
            document.title = "Error Loading Service - TUP GrayHub";
        }
    }

    function populatePage(gig) {
        if (!gig) {
            if (mainContentArea) mainContentArea.innerHTML = '<p style="text-align:center; color:var(--color-danger); padding:30px;">Could not load service information.</p>';
            return;
        }
        const provider = gig.user || {}; 
        document.title = `${gig.name || 'Service Details'} by ${provider.firstName || 'Tasker'} - TUP GrayHub`;
        if (gigTitleMainEl) gigTitleMainEl.textContent = gig.name || 'Service Title Not Available';
        
        const providerFullName = `${provider.firstName || ''} ${provider.lastName || ''}`.trim() || 'Unknown Provider';
        const providerProfileViewUrl = provider._id ? `user-profile-view.html?id=${provider._id}` : '#'; 

        if (providerAvatarMainEl) { providerAvatarMainEl.src = sanitizeAvatarUrl(provider.profilePictureUrl); providerAvatarMainEl.alt = providerFullName;}
        if (providerNameMainEl) providerNameMainEl.textContent = providerFullName;
        if (providerNameMainLink) providerNameMainLink.href = providerProfileViewUrl;
        
        if (providerLevelBadgeEl) { 
            if (provider.taskerType) {
                providerLevelBadgeEl.textContent = provider.taskerType;
                providerLevelBadgeEl.className = `provider-badge ${provider.taskerType.toLowerCase().replace(/\s+/g, '-')}`; 
                providerLevelBadgeEl.style.display = 'inline-block';
            } else {
                providerLevelBadgeEl.style.display = 'none';
            }
        }

        if (gigAvgRatingEl) gigAvgRatingEl.textContent = gig.averageRating?.toFixed(1) || provider.overallRating?.toFixed(1) || '0.0'; 
        if (gigRatingCountEl) gigRatingCountEl.textContent = `(${(gig.reviewCount || provider.totalReviews || 0)} reviews)`;

        if (carouselThumbnailsContainerEl && carouselMainImageEl) {
            carouselThumbnailsContainerEl.innerHTML = '';
            if (gig.imageUrls && gig.imageUrls.length > 0) {
                currentImageIndex = 0; 
                updateMainCarouselImage(gig.imageUrls[0]); 
                gig.imageUrls.forEach((url, index) => {
                    const thumb = document.createElement('img');
                    thumb.src = sanitizeDetailImageUrl(url, false, 'images/service-placeholder-thumb.png'); 
                    thumb.alt = `${gig.name || 'Image'} thumbnail ${index + 1}`;
                    thumb.dataset.originalUrl = url; 
                    if (index === 0) thumb.classList.add('active');
                    thumb.addEventListener('click', () => { currentImageIndex = index; updateMainCarouselImage(url); });
                    carouselThumbnailsContainerEl.appendChild(thumb);
                });
                const showNavButtons = gig.imageUrls.length > 1;
                if(carouselPrevBtn) carouselPrevBtn.style.display = showNavButtons ? 'block' : 'none';
                if(carouselNextBtn) carouselNextBtn.style.display = showNavButtons ? 'block' : 'none';
            } else {
                carouselMainImageEl.src = sanitizeDetailImageUrl(null, true, 'images/service-placeholder-lg.png'); 
                if(carouselPrevBtn) carouselPrevBtn.style.display = 'none';
                if(carouselNextBtn) carouselNextBtn.style.display = 'none';
            }
        }

        if (reviewsCountEl) reviewsCountEl.textContent = gig.reviewCount || provider.totalReviews || 0;
        if (seeAllReviewsBtn) {
            seeAllReviewsBtn.style.display = (gig.reviewCount || provider.totalReviews || 0) > 0 ? 'inline' : 'none';
            seeAllReviewsBtn.onclick = () => {
                 // TODO: Implement navigation to a full reviews section or scroll to it.
                 // For now, just an alert or log.
                console.log("See all reviews clicked for gig ID:", gig._id);
                // Example: window.location.href = `service-reviews.html?gigId=${gig._id}`;
                // Or scroll: document.getElementById('full-reviews-anchor').scrollIntoView({ behavior: 'smooth' });
            };
        }
        if (reviewsListPreviewEl) {
            // TODO: Fetch and render actual review previews here
            if ((gig.reviewCount || provider.totalReviews || 0) > 0) {
                 reviewsListPreviewEl.innerHTML = '<p class="loading-placeholder">Loading reviews...</p>';
                // Actual review fetching and rendering would go here
            } else {
                reviewsListPreviewEl.innerHTML = '<p class="no-reviews-placeholder">No reviews yet for this service. Be the first!</p>';
            }
        }

        if (gigDescriptionFullEl) gigDescriptionFullEl.textContent = gig.description || 'No detailed description provided.';

        if (providerAvatarAboutEl) { providerAvatarAboutEl.src = sanitizeAvatarUrl(provider.profilePictureUrl); providerAvatarAboutEl.alt = providerFullName;}
        if (providerNameAboutEl) providerNameAboutEl.textContent = providerFullName;
        if (providerNameAboutLink) providerNameAboutLink.href = providerProfileViewUrl;
        if (providerTaglineEl) providerTaglineEl.textContent = provider.tagline || 'Dedicated TUP Tasker.';
        if (providerAvgRatingAboutEl) providerAvgRatingAboutEl.textContent = provider.overallRating?.toFixed(1) || 'N/A';
        if (providerOrdersCompletedAboutEl) providerOrdersCompletedAboutEl.textContent = provider.ordersCompleted || 0;
        if (providerDescriptionFullEl) providerDescriptionFullEl.innerHTML = `<p>${provider.description || 'More about this provider coming soon.'}</p>`;
        
        if (sidebarGigTypeEl) sidebarGigTypeEl.textContent = gig.type || 'Service';
        if (sidebarGigPriceEl) sidebarGigPriceEl.textContent = gig.rate !== undefined ? gig.rate.toFixed(2) : 'N/A';
        if (sidebarGigShortDescEl) sidebarGigShortDescEl.textContent = gig.shortDescription || (gig.description ? gig.description.substring(0, 100) + (gig.description.length > 100 ? '...' : '') : 'Details available for this service.');
        
        if (packageDetailsListEl) { 
            packageDetailsListEl.innerHTML = ''; 
            if (gig.deliveryTime) { packageDetailsListEl.innerHTML += `<div><i class="fas fa-clock"></i> ${gig.deliveryTime} Days Delivery</div>`; }
            else { packageDetailsListEl.innerHTML += `<div><i class="fas fa-clock"></i> Delivery time not specified</div>`;}
            if (gig.revisions !== undefined) { packageDetailsListEl.innerHTML += `<div><i class="fas fa-sync-alt"></i> ${gig.revisions} Revisions</div>`; }
            else { packageDetailsListEl.innerHTML += `<div><i class="fas fa-sync-alt"></i> Revision terms not specified</div>`;}
            // Add more package details if available in your gig model
            // Example: packageDetailsListEl.innerHTML += `<div><i class="fas fa-check"></i> Feature X</div>`;
        }

        if (messageSellerAvatarEl) { messageSellerAvatarEl.src = sanitizeAvatarUrl(provider.profilePictureUrl); messageSellerAvatarEl.alt = providerFullName; }
        if (messageSellerNameEl) messageSellerNameEl.textContent = providerFullName;
        if (messageSellerStatusEl) { 
            const onlineThreshold = 5 * 60 * 1000; 
            const providerIsEffectivelyOnline = provider.isOnline && (provider.lastActiveAt && (new Date() - new Date(provider.lastActiveAt)) < onlineThreshold);
            messageSellerStatusEl.textContent = providerIsEffectivelyOnline ? 'Online' : 'Offline';
            messageSellerStatusEl.className = `online-status ${providerIsEffectivelyOnline ? '' : 'offline'}`;
        }
        
        const openModalHandler = () => openMessageModal(provider, gig);
        if (sidebarContactBtn) sidebarContactBtn.onclick = openModalHandler;
        if (contactProviderFromAboutBtn) contactProviderFromAboutBtn.onclick = openModalHandler;
        if (messageSellerCardTrigger) messageSellerCardTrigger.onclick = openModalHandler;

        if (favoriteGigBtn) {
            const heartIcon = favoriteGigBtn.querySelector('i');
            let isInitiallyFavorited = false;
            const localUserString = localStorage.getItem('user');
            if (localUserString) {
                try {
                    const localUser = JSON.parse(localUserString);
                    if (Array.isArray(localUser.favoriteGigs) && localUser.favoriteGigs.includes(gig._id)) {
                        isInitiallyFavorited = true;
                    }
                } catch(e) { console.error("Error parsing user for initial favorite check (service-detail):", e); }
            }

            if (isInitiallyFavorited) { 
                if(heartIcon) { heartIcon.classList.remove('fa-regular'); heartIcon.classList.add('fa-solid');}
                favoriteGigBtn.title = "Remove from Favorites"; 
            } else { 
                if(heartIcon) { heartIcon.classList.remove('fa-solid'); heartIcon.classList.add('fa-regular');}
                favoriteGigBtn.title = "Add to Favorites"; 
            }

            favoriteGigBtn.onclick = async function() {
                if (!token) { alert("Please log in to add to favorites."); window.location.href = 'login.html'; return; }
                const currentHeartIcon = this.querySelector('i'); // Get the icon again
                if (!currentHeartIcon) return;

                const currentlySolid = currentHeartIcon.classList.contains('fa-solid');
                const method = currentlySolid ? 'DELETE' : 'POST';
                const actionText = currentlySolid ? 'Removing from' : 'Adding to';
                try {
                    const response = await fetch(`${API_BASE_URL}/api/favorites/${gig._id}`, {
                        method: method, headers: { 'Authorization': `Bearer ${token}` }
                    });
                    const result = await response.json();
                    if (!response.ok) throw new Error(result.message || `Failed to update favorites.`);
                    
                    currentHeartIcon.classList.toggle('fa-regular'); 
                    currentHeartIcon.classList.toggle('fa-solid');
                    this.title = currentHeartIcon.classList.contains('fa-solid') ? "Remove from Favorites" : "Add to Favorites";
                    console.log(`Gig ${actionText.toLowerCase()} favorites successfully: ${result.message}`);
                    
                    const updatedUserString = localStorage.getItem('user');
                    if (updatedUserString) {
                        let localUser = JSON.parse(updatedUserString);
                        localUser.favoriteGigs = result.favorites ? result.favorites.map(favGig => (typeof favGig === 'object' ? favGig._id : favGig)) : [];
                        localStorage.setItem('user', JSON.stringify(localUser));
                    }
                } catch (error) {
                    console.error(`Error ${actionText.toLowerCase()} favorites:`, error);
                    alert(`Error: ${error.message}`);
                }
            };
        }

        if (shareGigBtn) {
            shareGigBtn.onclick = function() {
                if (navigator.share) {
                    navigator.share({ 
                        title: gig.name || "Service on TUP GrayHub", 
                        text: `Check out this service: ${gig.name || 'A cool service!'} by ${providerFullName}`, 
                        url: window.location.href 
                    })
                    .then(() => console.log('Successful share'))
                    .catch(error => console.log('Error sharing using Web Share API', error));
                } else { 
                    navigator.clipboard.writeText(window.location.href)
                        .then(() => alert('Service link copied to clipboard!'))
                        .catch(err => { console.error('Could not copy link to clipboard:', err); alert('Could not copy link.');});
                }
            };
        }

        if (moreOptionsGigBtn && gigOptionsDropdownMenu) {
            moreOptionsGigBtn.onclick = function(event) {
                event.stopPropagation(); 
                gigOptionsDropdownMenu.classList.toggle('active');
            };
        }
        
        if(reportGigLink) {
            reportGigLink.onclick = function(e) {
                e.preventDefault();
                // TODO: Implement a proper reporting modal/system
                alert(`Reporting gig: "${gig.name || 'this service'}" - This feature is not fully implemented yet. A modal would appear here to collect report details.`);
                if (gigOptionsDropdownMenu) gigOptionsDropdownMenu.classList.remove('active');
            }
        }
    } 
    
    function openMessageModal(provider, gig) {
        if (!messageSellerModal || !provider || !gig) return;
        const providerFullName = `${provider.firstName || ''} ${provider.lastName || ''}`.trim() || 'this Seller';
        if (modalSellerAvatar) { modalSellerAvatar.src = sanitizeAvatarUrl(provider.profilePictureUrl); modalSellerAvatar.alt = providerFullName; }
        if (modalMessageTitle) modalMessageTitle.textContent = `Message ${providerFullName}`;
        const onlineThreshold = 5 * 60 * 1000; 
        const providerIsEffectivelyOnline = provider.isOnline && (provider.lastActiveAt && (new Date() - new Date(provider.lastActiveAt)) < onlineThreshold);
        if (modalSellerAvailability) modalSellerAvailability.textContent = providerIsEffectivelyOnline ? 'Online' : 'Away';
        if (modalSellerResponseTime) modalSellerResponseTime.textContent = provider.avgResponseTime || '1-2 hrs'; // Example default
        if (messageTextarea) {
            messageTextarea.value = `Hi ${provider.firstName || 'Seller'},\nI'm interested in your service: "${gig.name}".\n\nMy question is: `;
            messageTextarea.placeholder = `Ask ${provider.firstName || 'this tasker'} a question or share project details...`;
        }
        updateCharCount(); updateSendMessageButtonState();
        if (messageSuggestionsContainer) {
            messageSuggestionsContainer.innerHTML = ''; 
            const suggestions = [
                `Is this service available?`,
                `Can you tell me more about [specific aspect]?`,
                `What is your estimated delivery time for a project like [describe project]?`
            ];
            suggestions.forEach(suggestionText => {
                const chip = document.createElement('button');
                chip.className = 'suggestion-chip';
                chip.textContent = suggestionText; //.replace(/\[SellerName\]/g, provider.firstName || 'Seller');
                chip.onclick = () => { 
                    if(messageTextarea) {
                        // Append suggestion, or replace if textarea is empty/default
                        if (messageTextarea.value.includes("My question is: ") && messageTextarea.value.endsWith("My question is: ")) {
                            messageTextarea.value = messageTextarea.value.replace("My question is: ", "My question is: " + suggestionText);
                        } else if (messageTextarea.value.trim() === "" || messageTextarea.value.startsWith("Regarding your service:") ) {
                             messageTextarea.value = suggestionText;
                        }
                        else {
                             messageTextarea.value += (messageTextarea.value.endsWith("\n") ? "" : "\n") + suggestionText;
                        }
                    }
                    updateCharCount(); 
                    updateSendMessageButtonState();
                    if(messageTextarea) messageTextarea.focus();
                };
                messageSuggestionsContainer.appendChild(chip);
            });
        }
        messageSellerModal.style.display = 'flex'; 
        setTimeout(() => messageSellerModal.classList.add('active'), 10); 
    }

    function closeMessageModal() {
        if (messageSellerModal) {
            messageSellerModal.classList.remove('active');
            setTimeout(() => messageSellerModal.style.display = 'none', 300); 
        }
    }

    function updateCharCount() {
        if (messageTextarea && messageCharCount) {
            const currentLength = messageTextarea.value.length;
            const maxLength = messageTextarea.maxLength || 2500;
            messageCharCount.textContent = `${currentLength}/${maxLength}`;
            if (currentLength > maxLength) {
                messageCharCount.style.color = 'var(--color-danger)';
            } else {
                messageCharCount.style.color = 'var(--text-light)';
            }
        }
    }
    function updateSendMessageButtonState() {
        if (sendMessageBtn && messageTextarea) {
            const isEmpty = messageTextarea.value.trim().length === 0;
            const isOverLimit = messageTextarea.value.length > (messageTextarea.maxLength || 2500);
            sendMessageBtn.disabled = isEmpty || isOverLimit;
            sendMessageBtn.classList.toggle('active', !isEmpty && !isOverLimit);
        }
    }

    if (closeMessageSellerModalBtn) closeMessageSellerModalBtn.addEventListener('click', closeMessageModal);
    if (messageSellerModal) messageSellerModal.addEventListener('click', (e) => { if (e.target === messageSellerModal) closeMessageModal(); });
    if (messageTextarea) { messageTextarea.addEventListener('input', () => { updateCharCount(); updateSendMessageButtonState(); }); }
    
    if (sendMessageBtn) {
        sendMessageBtn.addEventListener('click', async () => {
            if (!token) { alert("Please log in to send messages."); window.location.href = "login.html"; return; }
            if (!currentGigData || !currentGigData.user || !currentGigData.user._id) { alert("Cannot send message: provider details missing."); return; }
            
            const messageContent = messageTextarea.value.trim();
            if (!messageContent) { alert("Message cannot be empty."); return; }
            if (messageContent.length > (messageTextarea.maxLength || 2500)) { alert("Message exceeds character limit."); return; }

            sendMessageBtn.disabled = true; sendMessageBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
            
            try {
                const response = await fetch(`${API_BASE_URL}/api/messages/send`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ 
                        recipientId: currentGigData.user._id, 
                        content: messageContent, 
                        gigId: currentGigData._id 
                    })
                });

                const contentType = response.headers.get("content-type");

                if (!response.ok) {
                    let errorData;
                    // Try to read as text first to check for HTML
                    const errorText = await response.text();
                    if (errorText.toLowerCase().includes("<!doctype html") || errorText.toLowerCase().includes("<html")) {
                        console.error("Server returned an HTML page on error. Status:", response.status, "Body:", errorText);
                        throw new Error("Failed to send message. The server returned an unexpected HTML response. You might need to log in again or check server logs.");
                    }
                    // If not HTML, try to parse as JSON if content type suggests it
                    if (contentType && contentType.includes("application/json")) {
                        try {
                            errorData = JSON.parse(errorText); // Use the text we already read
                        } catch (e) {
                            // If JSON parsing fails, use the raw text
                            errorData = { message: errorText || `Request failed with status ${response.status}. Response was not valid JSON.` };
                        }
                    } else {
                        // If not JSON, use the raw text
                        errorData = { message: errorText || `Request failed with status ${response.status}` };
                    }
                    throw new Error(errorData.message || "Failed to send message due to a server error.");
                }

                // Response is OK (2xx status)
                // Check content type even for OK responses
                if (contentType && contentType.includes("application/json")) {
                    const result = await response.json();
                    alert("Message sent successfully!"); 
                    if(messageTextarea) messageTextarea.value = ''; 
                    closeMessageModal();

                    // Attempt to update the sender's message count in the header
                    if (typeof window.fetchUnreadMessageCount === 'function') { // Check if buyer header function exists
                        console.log("ServiceDetail: Calling global fetchUnreadMessageCount for buyer.");
                        window.fetchUnreadMessageCount();
                    } else if (typeof window.fetchUnreadMessageCountForTaskerHeader === 'function') { // Check if tasker header function exists
                        console.log("ServiceDetail: Calling global fetchUnreadMessageCountForTaskerHeader for tasker.");
                        window.fetchUnreadMessageCountForTaskerHeader();
                    } else {
                        console.warn("ServiceDetail: Could not find global unread message count function for header refresh after sending message.");
                    }
                } else {
                    // OK response but not JSON - this is unexpected for this endpoint
                    const responseText = await response.text(); // Read the text if not already read
                    if (responseText.toLowerCase().includes("<!doctype html") || responseText.toLowerCase().includes("<html")) {
                        console.warn("Message send attempt resulted in an OK HTTP status, but the server returned an HTML page instead of JSON. This could indicate a misconfiguration or an issue with server-side routing after login.", "Response Text:", responseText);
                        throw new Error("Message status unclear. The server responded with an HTML page unexpectedly. Please check if the message was sent or try again.");
                    }
                    console.warn("Message sent, but server response was not JSON as expected. Response:", responseText);
                    alert("Message sent, but received an unexpected response format from the server.");
                    if(messageTextarea) messageTextarea.value = ''; 
                    closeMessageModal();
                }
            } catch (error) {
                console.error("Error sending message:", error);
                alert(`Error: ${error.message}`);
            } finally {
                sendMessageBtn.disabled = false; 
                sendMessageBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Send message';
                updateSendMessageButtonState(); // Re-evaluate button state
            }
        });
    }
    
    updateCharCount(); 
    updateSendMessageButtonState(); 

    await fetchGigDetails(); // Use await here to ensure currentGigData is populated before attaching some listeners

    document.addEventListener('click', function(event) {
        if (gigOptionsDropdownMenu && gigOptionsDropdownMenu.classList.contains('active')) {
            const isClickInsideButtonOrIcon = moreOptionsGigBtn && 
                                          (moreOptionsGigBtn.contains(event.target) || 
                                           (moreOptionsGigBtn.querySelector('i') && moreOptionsGigBtn.querySelector('i').contains(event.target)));
            const isClickInsideDropdown = gigOptionsDropdownMenu.contains(event.target);
            if (!isClickInsideButtonOrIcon && !isClickInsideDropdown) {
                gigOptionsDropdownMenu.classList.remove('active');
            }
        }
    });
    
    const bottomNavItems = document.querySelectorAll(".bottom-nav .nav-item");
    bottomNavItems.forEach(item => item.classList.remove("active")); 
    
    if (typeof updateUserProfileIcons === 'function') { 
        updateUserProfileIcons(); 
    } else {
        console.warn("updateUserProfileIcons function not found. Ensure your global script (e.g., buyer-dashboard.js) is loaded before service-detail.js or provide it within this script.");
    }
});