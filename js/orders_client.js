// js/orders_client.js
document.addEventListener('DOMContentLoaded', () => {
    // --- Configuration ---
    const API_BASE_URL = '/api';

    // --- DOM Element Selections ---
    const orderTabs = document.querySelectorAll('.order-tabs .tab-item');
    const orderList = document.querySelector('.order-list');
    const emptyMessage = document.querySelector('.empty-orders-message');
    const orderNowButton = document.querySelector('.empty-orders-message .btn-order-now');

    const loadingIndicator = document.getElementById('loadingIndicator');
    const errorDisplay = document.getElementById('errorDisplay');
    const errorMessageText = document.getElementById('errorMessageText');
    const errorRetryBtn = document.getElementById('errorRetryBtn');

    // Modal Elements (ensure these IDs match your HTML)
    const cancelBookingModal = document.getElementById('cancelBookingModal');
    const modalBackBtnCancel = document.getElementById('modalBackBtnCancel');
    const modalConfirmCancelBtn = document.getElementById('modalConfirmCancelBtn');

    const invoiceModal = document.getElementById('invoiceModal');
    // ... (all other modal and invoice element selections remain the same)
    const invoiceBackBtn = document.getElementById('invoiceBackBtn');
    const invoiceCloseBtn = document.getElementById('invoiceCloseBtn');
    const invService = document.getElementById('invService');
    const invCategory = document.getElementById('invCategory');
    const invServiceProvider = document.getElementById('invServiceProvider');
    const invDateTime = document.getElementById('invDateTime');
    const invHoursWorked = document.getElementById('invHoursWorked');
    const invRatePerHour = document.getElementById('invRatePerHour');
    const invSubtotalCalc = document.getElementById('invSubtotalCalc');
    const invSubtotal = document.getElementById('invSubtotal');
    const invOtherExpenses = document.getElementById('invOtherExpenses');
    const invGrandTotal = document.getElementById('invGrandTotal');

    const rateServiceModal = document.getElementById('rateServiceModal');
    const rateModalCancelBtn = document.getElementById('rateModalCancelBtn');
    const rateModalSubmitBtn = document.getElementById('rateModalSubmitBtn');
    const rateServiceNameDisplay = document.getElementById('rateServiceName');
    const rateServiceProviderNameDisplay = document.getElementById('rateServiceProviderName');

    const pricingHeader = document.querySelector('.pricing-details-section .pricing-header');
    const pricingBody = document.querySelector('.pricing-details-section .pricing-body');
    const pricingToggleIcon = document.querySelector('.pricing-details-section .pricing-toggle-icon');

    const clientCancellationSuccessModal = document.getElementById('clientCancellationSuccessModal');
    const clientCancellationSuccessOkBtn = document.getElementById('clientCancellationSuccessOkBtn');

    const jobConfirmationModal = document.getElementById('jobConfirmationModal');
    const jobConfirmModalCancelBtn = document.getElementById('jobConfirmModalCancelBtn');
    const jobConfirmModalConfirmBtn = document.getElementById('jobConfirmModalConfirmBtn');


    let currentCardContext = null;
    // currentOrdersData will store data fetched from API, distinct from static cards
    let apiFetchedOrdersData = [];
    let currentFilterCategory = 'all';

    // --- Helper Functions (getToken, showLoading, showError, mockApiCall, formatDate, formatTime - remain the same) ---
    function getToken() {
        return localStorage.getItem('authToken');
    }

    function showLoading(show = true) {
        if (loadingIndicator) loadingIndicator.classList.toggle('hidden', !show);
        // Don't hide orderList entirely if static cards are present and we're just adding more
        // if (orderList && show) orderList.classList.add('hidden');
        if (emptyMessage && show) emptyMessage.classList.add('hidden');
        if (errorDisplay && show) errorDisplay.classList.add('hidden');
    }

    function showError(message = "An error occurred. Please try again.", show = true) {
        if (errorDisplay) {
            if(errorMessageText) errorMessageText.textContent = message;
            errorDisplay.classList.toggle('hidden', !show);
        }
        showLoading(false);
        // if (orderList) orderList.classList.add('hidden'); // No, keep static cards visible if any
        if (emptyMessage) emptyMessage.classList.add('hidden');
    }

    async function mockApiCall(endpoint, method = 'GET', body = null, delay = 500) {
        console.log(`MOCK API CALL: ${method} ${endpoint}`, body);
        await new Promise(resolve => setTimeout(resolve, delay));
        // ... (mockApiCall implementation remains the same) ...
        if (method === 'GET' && endpoint.startsWith(`${API_BASE_URL}/client/orders`)) {
            const params = new URLSearchParams(endpoint.split('?')[1]);
            const status = params.get('status') || 'all';
            const mockOrders = getMockOrders(); // This returns ALL mock orders
            
            // Simulate fetching ALL orders initially, then filter client-side for this example.
            // In a real scenario, the backend would do the filtering by status.
            // For this version, let's assume the API call fetches all and we filter or add.
            return { ok: true, json: async () => mockOrders }; // Return all mock orders
        }
        if (method === 'PUT' && endpoint.match(/client\/orders\/.*\/cancel/)) {
            return { ok: true, json: async () => ({ message: "Booking cancelled successfully." }) };
        }
        if (method === 'PUT' && endpoint.match(/client\/orders\/.*\/confirm-job/)) {
            return { ok: true, json: async () => ({ message: "Job confirmed successfully." }) };
        }
        if (method === 'POST' && endpoint.match(/client\/orders\/.*\/rate/)) {
            return { ok: true, json: async () => ({ message: "Rating submitted successfully." }) };
        }
        return { ok: false, status: 404, json: async () => ({ message: "Mock endpoint not found" }) };
    }

    function formatDate(dateString) {
        if (!dateString) return "N/A";
        try {
            const date = new Date(dateString);
            const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
            return date.toLocaleDateString('en-US', options);
        } catch (e) { return dateString; }
    }
    function formatTime(dateString) {
         if (!dateString) return "N/A";
        try {
            const date = new Date(dateString);
            const options = { hour: 'numeric', minute: '2-digit', hour12: true };
            return date.toLocaleTimeString('en-US', options);
        } catch(e) { return "N/A"; }
    }

    // --- Order Card Creation (remains the same) ---
    function createOrderCardElement(order) {
        const card = document.createElement('div');
        card.className = 'order-card';
        card.dataset.id = order.id;
        card.dataset.status = order.status;
        card.dataset.service = order.serviceName;
        card.dataset.totalAmount = `₱${parseFloat(order.totalAmount || 0).toFixed(2)}`;
        card.dataset.categoryType = order.categoryType;
        card.dataset.paymentMethod = order.paymentMethod;
        card.dataset.taskerName = order.tasker.name;
        card.dataset.taskerPhone = order.tasker.phone;
        card.dataset.taskerImage = order.tasker.profilePictureUrl;
        card.dataset.date = formatDate(order.bookingDate);
        card.dataset.time = formatTime(order.bookingDate);
        card.dataset.hoursWorked = (order.hoursWorked || 0).toFixed(2);
        card.dataset.ratePerHour = (order.ratePerHour || 0).toFixed(2);
        card.dataset.otherExpenses = (order.otherExpenses || 0).toFixed(2);
        card.dataset.jobConfirmed = String(order.isJobConfirmedByClient || false);

        let actionButtonsHTML = '';
        // ... (actionButtonsHTML logic remains the same) ...
        if (order.status === 'active') {
            actionButtonsHTML = `
                <button class="btn btn-outline-danger btn-cancel-booking">Cancel Booking</button>
                <button class="btn btn-primary btn-message-provider">Message Provider</button>
            `;
        } else if (order.status === 'completed') {
            if (order.isJobConfirmedByClient) {
                actionButtonsHTML = `
                    <button class="btn btn-outline-primary btn-book-again">Book Again</button>
                    <button class="btn btn-primary btn-rate-service">Rate Service</button>
                `;
            } else {
                actionButtonsHTML = `
                    <button class="btn btn-primary btn-message-provider">Message</button>
                    <button class="btn btn-primary btn-job-confirm">Job Confirm</button>
                `;
            }
        } else if (order.status === 'cancelled') {
            actionButtonsHTML = `
                <button class="btn btn-outline-primary btn-book-again">Book Again</button>
                <button class="btn btn-primary btn-message-provider">Message Provider</button>
            `;
        }

        card.innerHTML = `
            <div class="card-main-content">
                <div class="service-provider-image-container">
                    <img src="${order.tasker.profilePictureUrl || 'img/default-avatar.png'}" alt="${order.tasker.name} Profile Picture">
                </div>
                <div class="service-provider-details-text">
                    <p class="service-provider-label">Service Provider</p>
                    <h3 class="service-provider-name">${order.tasker.name}</h3>
                    <p class="service-provider-phone">${order.tasker.phone}</p>
                    <div class="booking-details">
                        <div class="detail-item"><p class="detail-label">Date</p><p class="detail-value">${formatDate(order.bookingDate)}</p></div>
                        <div class="detail-item"><p class="detail-label">Time</p><p class="detail-value">${formatTime(order.bookingDate)}</p></div>
                    </div>
                </div>
            </div>
            <button class="status-button ${order.status}">${order.status.charAt(0).toUpperCase() + order.status.slice(1)}</button>
            <i class="fa-solid fa-xmark close-icon"></i>
            <div class="order-details-expanded">
                <h4 class="details-section-title">Price Detail</h4>
                <div class="price-detail-item"><span class="price-label">Service</span><span class="price-value service-name">${order.serviceName}</span></div>
                <div class="price-detail-item"><span class="price-label">Total Amount</span><span class="price-value total-amount">₱${parseFloat(order.totalAmount || 0).toFixed(2)}</span></div>
                ${ order.status === 'completed' && !order.isJobConfirmedByClient ? `
                    <div class="price-detail-item"><span class="price-label">Hours of Worked</span><span class="price-value">${(order.hoursWorked || 0).toFixed(2)}</span></div>
                    <div class="price-detail-item"><span class="price-label">Rate per hour</span><span class="price-value">₱${(order.ratePerHour || 0).toFixed(2)}</span></div>
                ` : ''}
                <div class="action-buttons ${order.status === 'completed' ? 'completed-actions' : ''}">
                    ${actionButtonsHTML}
                </div>
            </div>
            <div class="card-footer"><i class="fa-solid fa-chevron-down toggle-details-icon"></i></div>
        `;
        return card;
    }

    // --- Fetching and Displaying Orders (Modified) ---
    async function fetchAndDisplayOrders(category) {
        showLoading(true);
        currentFilterCategory = category;
        try {
            // In this version, mockApiCall returns ALL mock orders.
            // A real API might take `category` as a query param like `${API_BASE_URL}/client/orders?status=${category}`
            const response = await mockApiCall(`${API_BASE_URL}/client/orders`, 'GET'); // Fetch all

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ message: "Failed to fetch orders."}));
                throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
            }
            apiFetchedOrdersData = await response.json();
            
            // Merge fetched data with existing static cards
            apiFetchedOrdersData.forEach(fetchedOrder => {
                const existingCard = orderList.querySelector(`.order-card[data-id="${fetchedOrder.id}"]`);
                if (!existingCard) { // If card doesn't exist, create and append
                    const cardElement = createOrderCardElement(fetchedOrder);
                    orderList.appendChild(cardElement);
                } else {
                    // Optional: Update existing static card if fetched data is more current
                    // For now, we'll assume static cards are the source of truth for their IDs if present.
                    // Or, you could replace the static card:
                    // const newCardElement = createOrderCardElement(fetchedOrder);
                    // existingCard.replaceWith(newCardElement);
                    console.log(`Order ID ${fetchedOrder.id} already exists in DOM, skipping append.`);
                }
            });

            applyFilterToDom(category); // Apply filter to all cards now in the DOM
            showError(null, false);
        } catch (error) {
            console.error("Error fetching orders:", error);
            showError(error.message);
        } finally {
            showLoading(false);
        }
    }

    // New function to apply filter to cards already in the DOM
    function applyFilterToDom(category) {
        if (!orderList || !emptyMessage || !orderNowButton) return;

        const allCardsInDom = Array.from(orderList.querySelectorAll('.order-card'));
        let visibleCardsCount = 0;

        allCardsInDom.forEach(card => {
            const cardStatus = card.dataset.status;
            if (category === 'all' || cardStatus === category) {
                card.classList.remove('hidden');
                visibleCardsCount++;
            } else {
                card.classList.add('hidden');
            }
        });
        
        // Sort for 'all' tab if needed (can be complex if mixing static and dynamic order)
        if (category === 'all' && allCardsInDom.length > 0) {
            // Basic sort by date (from data attribute). More robust sorting might be needed.
             allCardsInDom.sort((cardA, cardB) => {
                const dateA = new Date(cardA.dataset.dateOriginal || cardA.dataset.date); // Prefer original ISO string if available
                const dateB = new Date(cardB.dataset.dateOriginal || cardB.dataset.date);
                return dateB - dateA; // Descending order (newest first)
            });
            allCardsInDom.forEach(card => orderList.appendChild(card)); // Re-append in sorted order
        }


        orderList.classList.toggle('hidden', visibleCardsCount === 0 && allCardsInDom.length > 0); // Hide list only if it has cards but none match filter
        emptyMessage.classList.toggle('hidden', visibleCardsCount > 0 || allCardsInDom.length === 0 && category !== 'all');


        if (visibleCardsCount === 0) {
            const emptyTextElement = emptyMessage.querySelector('.empty-orders-text');
            if (allCardsInDom.length === 0) { // No cards at all (static or dynamic)
                if (emptyTextElement) emptyTextElement.textContent = "You haven't made any orders yet.";
                orderNowButton.classList.remove('hidden');
                orderList.classList.add('hidden'); // Ensure list is hidden
            } else { // Cards exist, but none match the current filter
                if (emptyTextElement) emptyTextElement.textContent = `No ${category} orders found.`;
                orderNowButton.classList.add('hidden');
            }
        } else {
             orderList.classList.remove('hidden');
             emptyMessage.classList.add('hidden');
             orderNowButton.classList.add('hidden');
        }
    }


    // Initialize Tabs
    if (orderTabs.length > 0) {
        const initiallyActiveTab = document.querySelector('.order-tabs .tab-item.active');
        currentFilterCategory = initiallyActiveTab?.dataset.category || 'all';
        // Initial load: fetch API data, merge with static, then apply filter
        fetchAndDisplayOrders(currentFilterCategory);

        orderTabs.forEach(tab => {
            tab.addEventListener('click', (event) => {
                event.preventDefault();
                document.querySelector('.order-tabs .tab-item.active')?.classList.remove('active');
                event.currentTarget.classList.add('active');
                currentFilterCategory = event.currentTarget.dataset.category;
                // When a tab is clicked, just re-apply the filter to existing DOM cards.
                // Fetching could be done here again if data might have changed server-side.
                // For now, let's assume initial fetch + static is enough until an action happens.
                applyFilterToDom(currentFilterCategory);
            });
        });
    }

    if (orderNowButton) { /* ... (orderNowButton event listener remains the same) ... */
        orderNowButton.addEventListener('click', () => {
            alert("Redirecting to find services page...");
        });
    }
    if (errorRetryBtn) { /* ... (errorRetryBtn event listener remains the same) ... */
        errorRetryBtn.addEventListener('click', () => {
            fetchAndDisplayOrders(currentFilterCategory);
        });
    }

    // --- Modal Open/Close Functions (openModal, closeModal - remain the same) ---
    function openModal(modalElement, cardElement = null) {
        if (!modalElement) return;
        currentCardContext = cardElement;
        modalElement.classList.remove('hidden');
        setTimeout(() => modalElement.classList.add('visible'), 10);
    }

    function closeModal(modalElement) {
        if (!modalElement) return;
        modalElement.classList.remove('visible');
        // if (modalElement !== clientCancellationSuccessModal && modalElement !== jobConfirmationModal) {
        // currentCardContext = null;
        // }
    }

    // --- "Cancel Booking" Modal Logic (Modified for optimistic update/refetch) ---
    if (cancelBookingModal && modalBackBtnCancel && modalConfirmCancelBtn) {
        modalBackBtnCancel.addEventListener('click', () => closeModal(cancelBookingModal));
        modalConfirmCancelBtn.addEventListener('click', async () => {
            if (!currentCardContext) return;
            const orderId = currentCardContext.dataset.id;
            const originalCardStatus = currentCardContext.dataset.status; // Store for potential revert

            // Optimistic UI Update
            currentCardContext.dataset.status = 'cancelled';
            const statusBtn = currentCardContext.querySelector('.status-button');
            if (statusBtn) {
                statusBtn.textContent = 'Cancelled';
                statusBtn.className = 'status-button cancelled';
            }
            // Update action buttons optimistically
            const expandedDetails = currentCardContext.querySelector('.order-details-expanded .action-buttons');
            if (expandedDetails) {
                expandedDetails.innerHTML = `
                    <button class="btn btn-outline-primary btn-book-again">Book Again</button>
                    <button class="btn btn-primary btn-message-provider">Message Provider</button>
                `;
            }
            applyFilterToDom(currentFilterCategory); // Re-apply filter


            showLoading(true);
            try {
                const response = await mockApiCall(`${API_BASE_URL}/client/orders/${orderId}/cancel`, 'PUT');
                if (!response.ok) {
                    // Revert optimistic update on failure
                    currentCardContext.dataset.status = originalCardStatus;
                     if (statusBtn) {
                        statusBtn.textContent = originalCardStatus.charAt(0).toUpperCase() + originalCardStatus.slice(1);
                        statusBtn.className = `status-button ${originalCardStatus}`;
                    }
                    // TODO: Revert action buttons if needed (more complex)
                    applyFilterToDom(currentFilterCategory);
                    throw new Error((await response.json().catch(() => ({}))).message || "Failed to cancel booking.");
                }
                
                closeModal(cancelBookingModal);
                if (clientCancellationSuccessModal) openModal(clientCancellationSuccessModal, currentCardContext); // Pass context if needed by success modal

                // Update the API fetched data store if the cancelled order was from API
                const orderInApiData = apiFetchedOrdersData.find(o => o.id === orderId);
                if (orderInApiData) orderInApiData.status = 'cancelled';

            } catch (error) {
                console.error("Error cancelling booking:", error);
                alert(`Cancellation failed: ${error.message}.`);
            } finally {
                showLoading(false);
            }
        });
        cancelBookingModal.addEventListener('click', (e) => { if (e.target === cancelBookingModal) closeModal(cancelBookingModal); });
    }


    // --- Client "Cancellation Successful" Modal Logic (remains the same) ---
    if (clientCancellationSuccessModal && clientCancellationSuccessOkBtn) { /* ... */
         clientCancellationSuccessOkBtn.addEventListener('click', () => closeModal(clientCancellationSuccessModal));
        clientCancellationSuccessModal.addEventListener('click', (e) => {
            if (e.target === clientCancellationSuccessModal) closeModal(clientCancellationSuccessModal);
        });
    }

    // --- "Job Confirmation" Modal Logic (Modified for optimistic update/refetch) ---
    if (jobConfirmationModal && jobConfirmModalCancelBtn && jobConfirmModalConfirmBtn) {
        jobConfirmModalCancelBtn.addEventListener('click', () => closeModal(jobConfirmationModal));
        jobConfirmModalConfirmBtn.addEventListener('click', async () => {
            if (!currentCardContext) return;
            const orderId = currentCardContext.dataset.id;
            const originalJobConfirmed = currentCardContext.dataset.jobConfirmed;

            // Optimistic UI update
            currentCardContext.dataset.jobConfirmed = "true";
            const actionButtonsContainer = currentCardContext.querySelector('.order-details-expanded .action-buttons');
            if (actionButtonsContainer) {
                actionButtonsContainer.innerHTML = `
                    <button class="btn btn-outline-primary btn-book-again">Book Again</button>
                    <button class="btn btn-primary btn-rate-service">Rate Service</button>
                `;
            }
            // No filter change needed, just button update

            showLoading(true);
            try {
                const response = await mockApiCall(`${API_BASE_URL}/client/orders/${orderId}/confirm-job`, 'PUT');
                if (!response.ok) {
                    // Revert
                    currentCardContext.dataset.jobConfirmed = originalJobConfirmed;
                    // TODO: Revert action buttons (more complex)
                    throw new Error((await response.json().catch(()=>({}))).message || "Failed to confirm job.");
                }
                
                closeModal(jobConfirmationModal);
                alert("Job Confirmed!");

                const orderInApiData = apiFetchedOrdersData.find(o => o.id === orderId);
                if (orderInApiData) orderInApiData.isJobConfirmedByClient = true;

            } catch (error) {
                console.error("Error confirming job:", error);
                alert(`Confirmation failed: ${error.message}`);
            } finally {
                showLoading(false);
            }
        });
        jobConfirmationModal.addEventListener('click', (e) => { if (e.target === jobConfirmationModal) closeModal(jobConfirmationModal); });
    }


    // --- Invoice Modal Logic & Population (Modified to use apiFetchedOrdersData or card dataset) ---
    if (pricingHeader && pricingBody && pricingToggleIcon) { /* ... (remains the same) ... */
        pricingHeader.addEventListener('click', () => {
            const isHidden = pricingBody.style.display === 'none' || getComputedStyle(pricingBody).display === 'none';
            pricingBody.style.display = isHidden ? 'block' : 'none';
            pricingToggleIcon.classList.toggle('rotated', !isHidden);
        });
    }

    function populateAndOpenInvoiceModal(cardElement) {
        if (!invoiceModal || !cardElement) return;

        // Try to find full data from fetched orders, fallback to card dataset
        let orderData = apiFetchedOrdersData.find(o => o.id === cardElement.dataset.id);
        if (!orderData) { // If not in fetched data (e.g. purely static card not in mock API response)
            orderData = { // Construct from dataset
                id: cardElement.dataset.id,
                serviceName: cardElement.dataset.service,
                categoryType: cardElement.dataset.categoryType,
                tasker: {
                    name: cardElement.dataset.taskerName,
                    // phone: cardElement.dataset.taskerPhone, // Not directly used in invoice
                    // profilePictureUrl: cardElement.dataset.taskerImage // Not directly used
                },
                bookingDate: cardElement.dataset.dateOriginal || new Date(cardElement.dataset.date + " " + cardElement.dataset.time).toISOString(), // Attempt to reconstruct ISO
                hoursWorked: cardElement.dataset.hoursWorked,
                ratePerHour: cardElement.dataset.ratePerHour,
                otherExpenses: cardElement.dataset.otherExpenses,
                totalAmount: cardElement.dataset.totalAmount.replace('₱', '')
            };
        }

        if(invService) invService.textContent = orderData.serviceName || "N/A";
        // ... (rest of invoice population remains the same, using `orderData`) ...
        if(invCategory) invCategory.textContent = orderData.categoryType || "N/A";
        if(invServiceProvider) invServiceProvider.textContent = orderData.tasker.name || "Provider Unavailable";
        if(invDateTime) invDateTime.textContent = `${formatDate(orderData.bookingDate)} | ${formatTime(orderData.bookingDate)}`;

        const hoursWorked = parseFloat(orderData.hoursWorked || "0");
        const ratePerHour = parseFloat(orderData.ratePerHour || "0");
        const otherExpenses = parseFloat(orderData.otherExpenses || "0");

        const subtotal = hoursWorked * ratePerHour;
        const grandTotal = subtotal + otherExpenses;

        if(invHoursWorked) invHoursWorked.textContent = hoursWorked.toFixed(2);
        if(invRatePerHour) invRatePerHour.textContent = `₱${ratePerHour.toFixed(2)}`;
        if(invSubtotalCalc) invSubtotalCalc.textContent = `(${hoursWorked.toFixed(2)} × ₱${ratePerHour.toFixed(2)})`;
        if(invSubtotal) invSubtotal.textContent = `₱${subtotal.toFixed(2)}`;
        if(invOtherExpenses) invOtherExpenses.textContent = `₱${otherExpenses.toFixed(2)}`;
        if(invGrandTotal) invGrandTotal.textContent = `₱${grandTotal.toFixed(2)}`;


        if (pricingBody) pricingBody.style.display = 'block';
        if (pricingToggleIcon) pricingToggleIcon.classList.remove('rotated');
        openModal(invoiceModal, cardElement);
    }

    if (invoiceModal && invoiceBackBtn && invoiceCloseBtn) { /* ... (remains the same) ... */
        invoiceBackBtn.addEventListener('click', () => closeModal(invoiceModal));
        invoiceCloseBtn.addEventListener('click', () => closeModal(invoiceModal));
        invoiceModal.addEventListener('click', (e) => { if (e.target === invoiceModal) closeModal(invoiceModal); });
    }

    // --- Rate Service Modal Logic (remains largely the same, uses currentCardContext) ---
    if (rateServiceModal && rateModalCancelBtn && rateModalSubmitBtn) { /* ... */
        rateModalCancelBtn.addEventListener('click', () => closeModal(rateServiceModal));
        rateModalSubmitBtn.addEventListener('click', async () => {
            if (!currentCardContext) return;
            const orderId = currentCardContext.dataset.id;
            const commentText = rateServiceModal.querySelector('textarea')?.value || "";
            showLoading(true);
            try {
                const response = await mockApiCall(`${API_BASE_URL}/client/orders/${orderId}/rate`, 'POST', { rating: 5, comment: commentText });
                 if (!response.ok) { throw new Error("Failed to submit rating."); }
                alert("Thank you for your rating!");
                closeModal(rateServiceModal);
                // Update API fetched data if needed
                const orderInApiData = apiFetchedOrdersData.find(o => o.id === orderId);
                if(orderInApiData) orderInApiData.hasBeenRated = true; // Example property
            } catch (error) {
                alert(`Rating submission failed: ${error.message}`);
            } finally {
                showLoading(false);
            }
        });
        rateServiceModal.addEventListener('click', (e) => { if (e.target === rateServiceModal) closeModal(rateServiceModal); });
    }

    // --- Event Delegation for Card Actions (remains largely the same) ---
    if (orderList) { /* ... (event delegation logic, same as before) ... */
        orderList.addEventListener('click', function(event) {
            const targetElement = event.target;
            const card = targetElement.closest('.order-card');
            if (!card) return;

            const toggleIcon = targetElement.closest('.toggle-details-icon');
            if (toggleIcon) { /* ... */
                card.classList.toggle('expanded');
                toggleIcon.classList.toggle('rotated');
                return;
            }

            const closeCardIcon = targetElement.closest('.close-icon');
            if (closeCardIcon) { /* ... */
                // Instead of just hiding, we might want to remove it if it's a dynamic card,
                // or mark it as "archived" if it's static and should be hidden from future views.
                // For now, simple hide and re-filter:
                card.classList.add('hidden'); // Visually hide it
                applyFilterToDom(currentFilterCategory); // Re-evaluate empty state
                return;
            }

            const actionButton = targetElement.closest('.action-buttons .btn, .action-buttons .btn-outline-danger, .action-buttons .btn-outline-primary');
            if (actionButton && !actionButton.disabled) {
                if (actionButton.classList.contains('btn-cancel-booking')) {
                    openModal(cancelBookingModal, card);
                } else if (actionButton.classList.contains('btn-message-provider')) {
                    alert("Redirecting to messages with " + (card.dataset.taskerName || "Provider") + "...");
                } else if (actionButton.classList.contains('btn-job-confirm')) {
                    if (card.dataset.jobConfirmed === "true") return;
                    openModal(jobConfirmationModal, card);
                } else if (actionButton.classList.contains('btn-rate-service')) {
                    // Populate rate modal display names from card data
                    if (rateServiceNameDisplay) rateServiceNameDisplay.textContent = card.dataset.service || "this service";
                    if (rateServiceProviderNameDisplay) rateServiceProviderNameDisplay.textContent = card.dataset.taskerName || "the provider";
                    openModal(rateServiceModal, card);
                } else if (actionButton.classList.contains('btn-book-again')) {
                    alert("Functionality to 'Book Again' " + card.dataset.service + " (to be implemented).");
                }
            }
        });
    }

    // --- Mock Data (remains the same) ---
    function getMockOrders() {
        // Add a new order not in your static HTML to test appending
        return [
            { // This one matches a static card ID
                id: "clientOrder1", status: "active", serviceName: "Video Editing Masterclass", totalAmount: 500.00, categoryType: "Creative Services", paymentMethod: "GCash",
                tasker: { name: "Juan Dela Cruz", phone: "09123456789", profilePictureUrl: "https://images.pexels.com/photos/91227/pexels-photo-91227.jpeg?auto=compress&cs=tinysrgb&w=126&h=126&dpr=1" },
                bookingDate: "2024-07-15T15:00:00Z", hoursWorked: 2.5, ratePerHour: 200.00, otherExpenses: 0.00, isJobConfirmedByClient: false
            },
            { // This one matches a static card ID
                id: "clientOrder2", status: "active", serviceName: "Advanced Math Tutoring", totalAmount: 350.00, categoryType: "Academic Support", paymentMethod: "Cash",
                tasker: { name: "Maria Clara", phone: "09587621877", profilePictureUrl: "https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=126&h=126&dpr=1" },
                bookingDate: "2024-07-28T10:00:00Z", hoursWorked: 1.0, ratePerHour: 350.00, otherExpenses: 0.00, isJobConfirmedByClient: false
            },
             { // This one matches a static card ID
                id: "clientOrder3", status: "completed", serviceName: "Company Logo Design", totalAmount: 1200.00, categoryType: "Graphic Design", paymentMethod: "Bank Transfer",
                tasker: { name: "Andres Bonifacio", phone: "09987654321", profilePictureUrl: "https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=126&h=126&dpr=1" },
                bookingDate: "2024-05-01T11:00:00Z", hoursWorked: 5.0, ratePerHour: 240.00, otherExpenses: 0.00, isJobConfirmedByClient: false
            },
             { // This one matches a static card ID
                id: "clientOrder4", status: "cancelled", serviceName: "Architectural Sketch Pro", totalAmount: 800.00, categoryType: "Design", paymentMethod: "Cash",
                tasker: { name: "Jose Rizal", phone: "09112233445", profilePictureUrl: "https://images.pexels.com/photos/1043471/pexels-photo-1043471.jpeg?auto=compress&cs=tinysrgb&w=126&h=126&dpr=1" },
                bookingDate: "2024-06-10T14:00:00Z", hoursWorked: 3.0, ratePerHour: 250.00, otherExpenses: 50.00, isJobConfirmedByClient: false
            },
            // New order not in static HTML
            {
                id: "clientOrderNew1", status: "active", serviceName: "Urgent Plumbing Fix", totalAmount: 750.00, categoryType: "Home Services", paymentMethod: "GCash",
                tasker: { name: "Pedro Penduko", phone: "09223344556", profilePictureUrl: "https://images.pexels.com/photos/1212984/pexels-photo-1212984.jpeg?auto=compress&cs=tinysrgb&w=126&h=126&dpr=1" },
                bookingDate: "2024-08-01T09:00:00Z", hoursWorked: 0, ratePerHour: 0, otherExpenses: 0, isJobConfirmedByClient: false
            },
            {
                id: "clientOrderNew2", status: "completed", serviceName: "Garden Landscaping", totalAmount: 2500.00, categoryType: "Outdoor Services", paymentMethod: "Bank Transfer",
                tasker: { name: "Lola Basyang", phone: "09334455667", profilePictureUrl: "https://images.pexels.com/photos/3775534/pexels-photo-3775534.jpeg?auto=compress&cs=tinysrgb&w=126&h=126&dpr=1" },
                bookingDate: "2024-03-20T13:00:00Z", hoursWorked: 8.0, ratePerHour: 300.00, otherExpenses: 100.00, isJobConfirmedByClient: true
            }
        ];
    }

}); // END OF DOMContentLoaded