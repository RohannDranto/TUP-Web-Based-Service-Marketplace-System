// js/orders_taskers.js
document.addEventListener('DOMContentLoaded', () => {
    // --- Configuration ---
    const API_BASE_URL = '/api';

    // --- DOM Element Selections ---
    const orderTabs = document.querySelectorAll('.order-tabs .tab-item');
    const orderList = document.querySelector('.order-list'); // Keep your static cards here in HTML
    const emptyMessage = document.querySelector('.empty-orders-message');

    const loadingIndicator = document.getElementById('loadingIndicatorTasker');
    const errorDisplay = document.getElementById('errorDisplayTasker');
    const errorMessageText = document.getElementById('errorMessageTextTasker');
    const errorRetryBtn = document.getElementById('errorRetryBtnTasker');

    // ... (all other modal and element selections remain the same)
    const startJobModal = document.getElementById('startJobModal');
    const modalCancelBtnStart = document.getElementById('modalCancelBtnStart');
    const modalConfirmStartBtn = document.getElementById('modalConfirmStartBtn');
    // ... etc.

    let currentCardContext = null;
    let apiFetchedOrdersData = []; // Stores data fetched from API to avoid re-creating existing
    let currentFilterCategory = 'all';

    // --- Helper Functions (getToken, showLoading, showError, mockApiCall, formatDate, formatTime - remain the same) ---
    function getToken() { return localStorage.getItem('authToken'); }
    function showLoading(show = true) { /* ... same ... */
        if (loadingIndicator) loadingIndicator.classList.toggle('hidden', !show);
        // Don't hide orderList if static cards are present
        if (emptyMessage && show) emptyMessage.classList.add('hidden');
        if (errorDisplay && show) errorDisplay.classList.add('hidden');
    }
    function showError(message = "An error occurred...", show = true) { /* ... same ... */
        if (errorDisplay) {
            if (errorMessageText) errorMessageText.textContent = message;
            errorDisplay.classList.toggle('hidden', !show);
        }
        showLoading(false);
        if (emptyMessage) emptyMessage.classList.add('hidden');
    }
    async function mockApiCall(endpoint, method = 'PUT', body = null, delay = 500) { /* ... same ... */
        console.log(`MOCK API CALL (Tasker): ${method} ${endpoint}`, body);
        await new Promise(resolve => setTimeout(resolve, delay));
        if (method === 'PUT' && endpoint.includes('/status')) {
            return { ok: true, json: async () => ({ message: "Status updated successfully (mock)", ...body }) };
        }
        return { ok: false, status: 404, json: async () => ({ message: "Mock endpoint not found" }) };
    }
    function formatDate(dateString) { /* ... same ... */
        if (!dateString) return "N/A";
        try {
            const date = new Date(dateString);
            const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
            return date.toLocaleDateString('en-US', options);
        } catch (e) { return dateString; }
    }
    function formatTime(dateString) { /* ... same ... */
        if (!dateString) return "N/A";
        try {
            const date = new Date(dateString);
            const options = { hour: 'numeric', minute: '2-digit', hour12: true };
            return date.toLocaleTimeString('en-US', options);
        } catch (e) { return "N/A"; }
    }


    // --- Order Card Creation (Tasker View) - (remains the same) ---
    function createTaskerOrderCardElement(order) {
        // ... (The entire createTaskerOrderCardElement function from the previous response) ...
        // It's long, so I'm not repeating it here for brevity, but it's unchanged.
        // Just ensure it correctly builds the card HTML based on the 'order' object structure.
        const card = document.createElement('div');
        card.className = 'order-card';
        card.dataset.id = order.id;
        card.dataset.status = order.status;
        card.dataset.service = order.serviceName;
        card.dataset.totalAmount = `₱${parseFloat(order.totalAmount || 0).toFixed(2)}`;
        card.dataset.categoryType = order.categoryType;
        card.dataset.paymentMethod = order.paymentMethod;
        card.dataset.hoursWorked = (order.hoursWorked || 0).toFixed(2);
        card.dataset.ratePerHour = (order.ratePerHour || 0).toFixed(2);
        card.dataset.otherExpenses = (order.otherExpenses || 0).toFixed(2);
        card.dataset.clientName = order.client.name;
        card.dataset.clientPhone = order.client.phone;

        let actionButtonsHTML = '';
        let expandedDetailsHTML = '';
        const priceDetailSection = `
            <h4 class="details-section-title">Price Detail</h4>
            <div class="price-detail-item"><span class="price-label">Service</span><span class="price-value service-name">${order.serviceName}</span></div>
            <div class="price-detail-item"><span class="price-label">Total Amount</span><span class="price-value total-amount">₱${parseFloat(order.totalAmount || 0).toFixed(2)}</span></div>
        `;

        if (order.status === 'pending_acceptance') {
            actionButtonsHTML = `
                <button class="btn btn-outline-danger btn-decline-order">Decline</button>
                <button class="btn btn-primary btn-accept-order">Accept Order</button>
            `;
            expandedDetailsHTML = priceDetailSection + `<div class="action-buttons">${actionButtonsHTML}</div>`;
        } else if (order.status === 'accepted') {
            actionButtonsHTML = `
                <button class="btn btn-outline-danger btn-cancel-booking-tasker">Cancel Booking</button>
                <button class="btn btn-primary btn-start-job">Start Job</button>
            `;
            expandedDetailsHTML = priceDetailSection + `<div class="action-buttons">${actionButtonsHTML}</div>`;
        } else if (order.status === 'in_progress' || order.status === 'revision_requested') {
             expandedDetailsHTML = `
                <div class="job-details-pending">
                    <div class="detail-group">
                        <div class="detail-line"><span class="jdp-label">Customer Name</span><span class="jdp-value">${order.client.name}</span></div>
                        <div class="detail-line"><span class="jdp-label">Services</span><span class="jdp-value">${order.serviceName}</span></div>
                        <div class="detail-line"><span class="jdp-label">Category</span><span class="jdp-value">${order.categoryType}</span></div>
                        <div class="detail-line"><span class="jdp-label">Date & Time</span><span class="jdp-value">${formatDate(order.bookingDate)} | ${formatTime(order.bookingDate)}</span></div>
                    </div>
                    <div class="detail-group">
                        <h4 class="details-section-title payment-title">Payment Method</h4>
                        <div class="detail-line"><span class="jdp-label">Method</span><span class="jdp-value">${order.paymentMethod}</span></div>
                        <div class="detail-line"><span class="jdp-label">Status</span><span class="jdp-value payment-status-pending">Pending</span></div>
                    </div>
                </div>
                <div class="action-buttons pending-actions">
                    <button class="btn btn-secondary-custom" data-action="close-expanded">Back</button>
                    <button class="btn btn-primary btn-submit-for-review">Submit for Review</button>
                </div>
            `;
        } else if (order.status === 'submitted_for_review') {
            actionButtonsHTML = `<button class="btn btn-primary btn-message-customer">Message Customer</button>`;
            expandedDetailsHTML = priceDetailSection + `<p class="text-center info-text">Work submitted. Waiting for client confirmation.</p><div class="action-buttons">${actionButtonsHTML}</div>`;
        } else if (order.status === 'completed') {
            actionButtonsHTML = `
                <button class="btn btn-outline-primary btn-check-invoice">Check Invoice</button>
                <button class="btn btn-primary btn-message-customer">Message</button>
            `;
            expandedDetailsHTML = `
                <div class="job-details-completed-view">
                    <h4 class="details-section-title">Price Detail</h4>
                    <div class="price-detail-item"><span class="price-label">Hours of Worked</span><span class="price-value">${(order.hoursWorked || 0).toFixed(2)}</span></div>
                    <div class="price-detail-item"><span class="price-label">Rate per hour</span><span class="price-value">₱${(order.ratePerHour || 0).toFixed(2)}</span></div>
                    <div class="price-detail-item"><span class="price-label">Total Amount</span><span class="price-value total-amount">₱${parseFloat(order.totalAmount || 0).toFixed(2)}</span></div>
                    <div class="action-buttons completed-actions">${actionButtonsHTML}</div>
                </div>`;
        } else if (order.status === 'cancelled_by_client' || order.status === 'cancelled_by_tasker' || order.status === 'declined_by_tasker') {
            actionButtonsHTML = `<button class="btn btn-primary btn-message-customer">Message Customer</button>`;
            expandedDetailsHTML = priceDetailSection + `<div class="action-buttons">${actionButtonsHTML}</div>`;
        }


        card.innerHTML = `
            <div class="card-main-content">
                <div class="customer-image-container">
                    <img src="${order.client.profilePictureUrl || 'img/default-avatar.png'}" alt="${order.client.name} Profile Picture">
                </div>
                <div class="customer-details-text">
                    <p class="customer-label">Customer</p>
                    <h3 class="customer-name">${order.client.name}</h3>
                    <p class="customer-phone">${order.client.phone}</p>
                    <div class="booking-details">
                        <div class="detail-item"><p class="detail-label">Date</p><p class="detail-value">${formatDate(order.bookingDate)}</p></div>
                        <div class="detail-item"><p class="detail-label">Time</p><p class="detail-value">${formatTime(order.bookingDate)}</p></div>
                    </div>
                </div>
            </div>
            <button class="status-button ${order.status.replace('_', '-')}">${order.status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</button>
            <i class="fa-solid fa-xmark close-icon"></i>
            <div class="order-details-expanded">
                ${expandedDetailsHTML}
            </div>
            <div class="card-footer"><i class="fa-solid fa-chevron-down toggle-details-icon"></i></div>
        `;
        return card;
    }


    // --- Fetching and Displaying Tasker Orders (MODIFIED) ---
    async function fetchAndDisplayTaskerOrders(category) {
        showLoading(true);
        currentFilterCategory = category;
        try {
            const token = getToken();
            if (!token) {
                showError("Authentication required. Please log in.");
                return;
            }
            const response = await fetch(`${API_BASE_URL}/orders/tasker?status=${category}`, { // Fetch with category for backend filtering
                method: 'GET',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ message: "Failed to load your orders." }));
                throw new Error(errorData.message || `HTTP error! Status: ${response.status}`);
            }
            const fetchedOrders = await response.json();
            apiFetchedOrdersData = fetchedOrders; // Store the LATEST fetched data for the current filter

            // Merge with static or update/add
            // In this model, we'll clear dynamically added cards and re-add based on fetched,
            // leaving static cards to be filtered by applyFilterToDom.
            // A more sophisticated merge would check IDs like before.
            // For simplicity now: If API returns data, we assume it's the source of truth for dynamic part.

            // Remove only dynamically added cards (if you add a specific class to them e.g. 'dynamic-card')
            // Or, if static cards are few and known, this approach might be simpler:
            // orderList.innerHTML = ''; // This would remove static cards. Not what you want.

            // Instead, we'll append only if not present, and then filter ALL cards in DOM.
            fetchedOrders.forEach(order => {
                const existingCard = orderList.querySelector(`.order-card[data-id="${order.id}"]`);
                if (!existingCard) {
                    const cardElement = createTaskerOrderCardElement(order);
                    orderList.appendChild(cardElement);
                } else {
                    // Optional: Update the static card if its data-id matches a fetched order
                    // This would involve updating its innerHTML and data attributes.
                    // For now, we leave static cards as they are if their ID is matched.
                    // If a static card's status changes via API, this function needs to reflect that on the static card.
                    // A better way: if an ID matches, REPLACE the static card with a freshly rendered one.
                    // console.log(`Static card with ID ${order.id} found. Consider updating it or ensure static data is for non-API items.`);
                }
            });

            applyFilterToDom(currentFilterCategory); // Apply filter to ALL cards in DOM (static + dynamic)
            showError(null, false);

        } catch (error) {
            console.error("Error fetching tasker orders:", error);
            showError(error.message || "Could not load orders. Please try again.");
        } finally {
            showLoading(false);
        }
    }

    // New function to apply filter to all cards currently in the DOM
    function applyFilterToDom(category) {
        if (!orderList || !emptyMessage) return;

        const allCardsInDom = Array.from(orderList.querySelectorAll('.order-card'));
        let visibleCardsCount = 0;

        allCardsInDom.forEach(card => {
            const cardStatus = card.dataset.status;
            let showCard = false;

            if (category === 'all') {
                showCard = true;
            } else if (category === 'active') {
                showCard = ['accepted', 'in_progress', 'submitted_for_review', 'revision_requested'].includes(cardStatus);
            } else if (category === 'pending') {
                showCard = cardStatus === 'pending_acceptance';
            } else if (category === 'cancelled') {
                showCard = ['cancelled_by_tasker', 'declined_by_tasker', 'cancelled_by_client'].includes(cardStatus);
            } else {
                showCard = cardStatus === category; // Direct match for 'completed', etc.
            }

            if (showCard) {
                card.classList.remove('hidden');
                visibleCardsCount++;
            } else {
                card.classList.add('hidden');
            }
        });

        // Handle empty message display
        orderList.classList.toggle('hidden', visibleCardsCount === 0 && allCardsInDom.length > 0);
        emptyMessage.classList.toggle('hidden', visibleCardsCount > 0);

        if (visibleCardsCount === 0) {
            const emptyTextElement = emptyMessage.querySelector('.empty-orders-text');
            if (emptyTextElement) {
                if (allCardsInDom.length === 0) { // No cards at all, static or dynamic
                    emptyTextElement.textContent = 'You have no bookings yet.';
                } else { // Cards exist, but none match the filter
                    emptyTextElement.textContent = `No ${category.replace('_', ' ')} orders found.`;
                }
            }
        }
    }


    // Initialize Tabs
    if (orderTabs.length > 0) {
        const initiallyActiveTab = document.querySelector('.order-tabs .tab-item.active');
        currentFilterCategory = initiallyActiveTab?.dataset.category || 'all';
        fetchAndDisplayTaskerOrders(currentFilterCategory); // Initial fetch and render

        orderTabs.forEach(tab => {
            tab.addEventListener('click', (event) => {
                event.preventDefault();
                document.querySelector('.order-tabs .tab-item.active')?.classList.remove('active');
                event.currentTarget.classList.add('active');
                currentFilterCategory = event.currentTarget.dataset.category;
                // Option 1: Just filter current DOM (if data doesn't change often server-side)
                applyFilterToDom(currentFilterCategory);
                // Option 2: Refetch from server every time tab changes (more up-to-date)
                // fetchAndDisplayTaskerOrders(currentFilterCategory);
            });
        });
    }
     if (errorRetryBtn) { /* ... same ... */
        errorRetryBtn.addEventListener('click', () => {
            fetchAndDisplayTaskerOrders(currentFilterCategory);
        });
    }

    // --- Generic Modal Open/Close (remain the same) ---
    function openModal(modalElement, cardElement = null) { /* ... */
        if (!modalElement) return;
        currentCardContext = cardElement;
        modalElement.classList.remove('hidden');
        setTimeout(() => modalElement.classList.add('visible'), 10);
    }
    function closeModal(modalElement) { /* ... */
        if (!modalElement) return;
        modalElement.classList.remove('visible');
        // Consider when to clear currentCardContext.
        // If a success modal follows, currentCardContext might still be needed.
    }

    // --- Shared API Call for Status Update (remains the same) ---
    async function updateOrderStatusApi(orderId, newStatus, additionalData = {}) { /* ... */
        const token = getToken();
        if (!token) {
            alert("Authentication error. Please login again.");
            return { success: false, message: "Not authenticated" };
        }
        showLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/orders/${orderId}/status`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status: newStatus, ...additionalData })
            });
            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.message || "Failed to update order status.");
            }
            return { success: true, data: result };
        } catch (error) {
            console.error(`Error updating order to ${newStatus}:`, error);
            alert(`Error: ${error.message}`);
            return { success: false, message: error.message };
        } finally {
            showLoading(false);
        }
    }

    // --- Modal Logic for Tasker Actions (remain the same, using updateOrderStatusApi) ---
    // Example: Start Job Modal
    if (startJobModal && modalCancelBtnStart && modalConfirmStartBtn) {
        modalCancelBtnStart.addEventListener('click', () => closeModal(startJobModal));
        modalConfirmStartBtn.addEventListener('click', async () => {
            if (!currentCardContext) return;
            const result = await updateOrderStatusApi(currentCardContext.dataset.id, 'in_progress');
            if (result.success) {
                closeModal(startJobModal);
                fetchAndDisplayTaskerOrders(currentFilterCategory); // Refresh list
                alert("Job started!");
            }
        });
        startJobModal.addEventListener('click', (e) => { if (e.target === startJobModal) closeModal(startJobModal); });
    }
    // ... (All other modal handlers: cancelBookingModal, cancellationSuccessModal, serviceCompleteModal - remain the same, calling updateOrderStatusApi) ...
    if (cancelBookingModal && modalBackBtnCancel && modalConfirmCancelBtn) {
        modalBackBtnCancel.addEventListener('click', () => closeModal(cancelBookingModal));
        modalConfirmCancelBtn.addEventListener('click', async () => {
            if (!currentCardContext) return;
            const reason = prompt("Reason for cancellation (optional):") || "Cancelled by tasker.";
            const result = await updateOrderStatusApi(currentCardContext.dataset.id, 'cancelled_by_tasker', { cancellationReason: reason });
            if (result.success) {
                closeModal(cancelBookingModal);
                fetchAndDisplayTaskerOrders(currentFilterCategory);
                if (cancellationSuccessModal) openModal(cancellationSuccessModal);
            }
        });
        cancelBookingModal.addEventListener('click', (e) => { if (e.target === cancelBookingModal) closeModal(cancelBookingModal); });
    }

    if (cancellationSuccessModal && cancellationSuccessOkBtn) {
        cancellationSuccessOkBtn.addEventListener('click', () => closeModal(cancellationSuccessModal));
        cancellationSuccessModal.addEventListener('click', (e) => { if (e.target === cancellationSuccessModal) closeModal(cancellationSuccessModal); });
    }

    if (serviceCompleteModal && completeModalGoBackBtn && completeModalConfirmBtn) {
        completeModalGoBackBtn.addEventListener('click', () => closeModal(serviceCompleteModal));
        completeModalConfirmBtn.addEventListener('click', async () => {
            if (!currentCardContext) return;
            const result = await updateOrderStatusApi(currentCardContext.dataset.id, 'submitted_for_review');
            if (result.success) {
                closeModal(serviceCompleteModal);
                fetchAndDisplayTaskerOrders(currentFilterCategory);
                alert("Work submitted for client review!");
            }
        });
        serviceCompleteModal.addEventListener('click', (e) => { if (e.target === serviceCompleteModal) closeModal(serviceCompleteModal); });
    }


    // --- Invoice Modal Logic & Population (remains the same) ---
    if (pricingHeader && pricingBody && pricingToggleIcon) { /* ... */
        pricingHeader.addEventListener('click', () => {
            const isHidden = pricingBody.style.display === 'none' || getComputedStyle(pricingBody).display === 'none';
            pricingBody.style.display = isHidden ? 'block' : 'none';
            pricingToggleIcon.classList.toggle('rotated', !isHidden);
        });
    }
    function populateAndOpenInvoiceModal(cardElement) { /* ... */ // Ensure it uses `currentTaskerOrdersData`
        if (!invoiceModal || !cardElement) return;
        const orderId = cardElement.dataset.id;
        const order = currentTaskerOrdersData.find(o => o.id === orderId); // Find from the LATEST fetched data for tasker
        if (!order) { // Fallback to card data if not found in currentTaskerOrdersData (e.g. purely static card)
            console.warn("Order data for invoice not found in currentTaskerOrdersData, using card dataset as fallback for ID:", orderId);
            const service = cardElement.dataset.service || "N/A";
            const category = cardElement.dataset.categoryType || "N/A";
            const taskerNameFromCard = "My Service (from card)"; // Placeholder if user details not on card
            const dateVal = cardElement.querySelector('.booking-details .detail-item:nth-child(1) .detail-value')?.textContent.split(',')[0].trim() || "N/A";
            const timeVal = cardElement.querySelector('.booking-details .detail-item:nth-child(2) .detail-value')?.textContent || "N/A";
            const hoursWorkedCard = parseFloat(cardElement.dataset.hoursWorked || "0");
            const ratePerHourCard = parseFloat((cardElement.dataset.ratePerHour || "0").replace('₱', ''));
            const otherExpensesCard = parseFloat((cardElement.dataset.otherExpenses || "0").replace('₱', ''));

            if(invService) invService.textContent = service;
            if(invCategory) invCategory.textContent = category;
            if(invServiceProvider) invServiceProvider.textContent = taskerNameFromCard;
            if(invDateTime) invDateTime.textContent = `${dateVal} | ${timeVal}`;
            if(invHoursWorked) invHoursWorked.textContent = hoursWorkedCard.toFixed(2);
            if(invRatePerHour) invRatePerHour.textContent = `₱${ratePerHourCard.toFixed(2)}`;
            const subtotalCard = hoursWorkedCard * ratePerHourCard;
            if(invSubtotalCalc) invSubtotalCalc.textContent = `(${hoursWorkedCard.toFixed(2)} × ₱${ratePerHourCard.toFixed(2)})`;
            if(invSubtotal) invSubtotal.textContent = `₱${subtotalCard.toFixed(2)}`;
            if(invOtherExpenses) invOtherExpenses.textContent = `₱${otherExpensesCard.toFixed(2)}`;
            if(invGrandTotal) invGrandTotal.textContent = `₱${(subtotalCard + otherExpensesCard).toFixed(2)}`;
        } else {
            // Populate from the fetched order object
            if(invService) invService.textContent = order.serviceName;
            if(invCategory) invCategory.textContent = order.categoryType;
            if(invServiceProvider) invServiceProvider.textContent = order.loggedInTaskerAsProvider.name;
            if(invDateTime) invDateTime.textContent = `${formatDate(order.bookingDate)} | ${formatTime(order.bookingDate)}`;
            if(invHoursWorked) invHoursWorked.textContent = (order.hoursWorked || 0).toFixed(2);
            const rate = parseFloat(order.ratePerHour || 0);
            if(invRatePerHour) invRatePerHour.textContent = `₱${rate.toFixed(2)}`;
            const subtotal = (order.hoursWorked || 0) * rate;
            if(invSubtotalCalc) invSubtotalCalc.textContent = `(${(order.hoursWorked || 0).toFixed(2)} × ₱${rate.toFixed(2)})`;
            if(invSubtotal) invSubtotal.textContent = `₱${subtotal.toFixed(2)}`;
            const otherExp = parseFloat(order.otherExpenses || 0);
            if(invOtherExpenses) invOtherExpenses.textContent = `₱${otherExp.toFixed(2)}`;
            if(invGrandTotal) invGrandTotal.textContent = `₱${(subtotal + otherExp).toFixed(2)}`;
        }

        if (pricingBody) pricingBody.style.display = 'block';
        if (pricingToggleIcon) pricingToggleIcon.classList.remove('rotated');
        openModal(invoiceModal, cardElement);
    }
    if (invoiceModal && invoiceBackBtn && invoiceCloseBtn) { /* ... same ... */
        invoiceBackBtn.addEventListener('click', () => closeModal(invoiceModal));
        invoiceCloseBtn.addEventListener('click', () => closeModal(invoiceModal));
        invoiceModal.addEventListener('click', (e) => { if (e.target === invoiceModal) closeModal(invoiceModal); });
    }


    // --- Event Delegation for Card Actions (remains the same) ---
    if (orderList) { /* ... (event delegation logic from previous response) ... */
        orderList.addEventListener('click', async function(event) { // Make async for API calls
            const targetElement = event.target;
            const card = targetElement.closest('.order-card');
            if (!card) return;

            currentCardContext = card;

            const toggleIcon = targetElement.closest('.toggle-details-icon');
            if (toggleIcon) { card.classList.toggle('expanded'); toggleIcon.classList.toggle('rotated'); return; }

            const closeCardIcon = targetElement.closest('.close-icon');
            if (closeCardIcon) { card.classList.add('hidden'); applyFilterToDom(currentFilterCategory); return; } // Re-apply filter after hide

            const actionButton = targetElement.closest('.action-buttons .btn');
            if (actionButton && !actionButton.disabled) {
                const orderId = card.dataset.id;
                let result; // To store API call result

                if (actionButton.classList.contains('btn-accept-order')) {
                    let deliveryDate = prompt("Confirm Expected Delivery Date (YYYY-MM-DD):", new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] );
                    if (deliveryDate) { // Only proceed if user provides a date
                         result = await updateOrderStatusApi(orderId, 'accepted', { expectedDeliveryDate: deliveryDate });
                         if (result.success) alert("Order Accepted!");
                    } else { return; } // User cancelled prompt
                } else if (actionButton.classList.contains('btn-decline-order')) {
                    const reason = prompt("Reason for declining (optional):") || "Declined by tasker.";
                    result = await updateOrderStatusApi(orderId, 'declined_by_tasker', { cancellationReason: reason });
                    if (result.success) alert("Order Declined.");
                } else if (actionButton.classList.contains('btn-start-job')) {
                    openModal(startJobModal, card);
                    return; // Modal will handle API call
                } else if (actionButton.classList.contains('btn-cancel-booking-tasker')) {
                    openModal(cancelBookingModal, card);
                    return; // Modal will handle API call
                } else if (actionButton.classList.contains('btn-submit-for-review')) {
                    openModal(serviceCompleteModal, card);
                    return; // Modal will handle API call
                } else if (actionButton.classList.contains('btn-check-invoice')) {
                    populateAndOpenInvoiceModal(card);
                } else if (actionButton.classList.contains('btn-message-customer')) {
                    alert(`Initiate message with customer ${card.dataset.clientName}. (Implement messaging)`);
                } else if (actionButton.dataset.action === 'close-expanded') {
                     if (card.classList.contains('expanded')) {
                        card.classList.remove('expanded');
                        card.querySelector('.toggle-details-icon')?.classList.remove('rotated');
                    }
                }

                if (result && result.success) { // If an API call was made directly and succeeded (Accept/Decline)
                    fetchAndDisplayTaskerOrders(currentFilterCategory); // Refresh list
                }
            }
        });
    }
}); // END OF DOMContentLoaded