// js/orders_client.js
document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Element Selections ---
    const orderTabs = document.querySelectorAll('.order-tabs .tab-item');
    const orderList = document.querySelector('.order-list');
    const emptyMessage = document.querySelector('.empty-orders-message');
    const orderNowButton = document.querySelector('.empty-orders-message .btn-order-now'); // Select the new button


    // Modal Elements
    const cancelBookingModal = document.getElementById('cancelBookingModal');
    const modalBackBtnCancel = document.getElementById('modalBackBtnCancel');
    const modalConfirmCancelBtn = document.getElementById('modalConfirmCancelBtn');

    const invoiceModal = document.getElementById('invoiceModal');
    const invoiceBackBtn = document.getElementById('invoiceBackBtn');
    const invoiceCloseBtn = document.getElementById('invoiceCloseBtn');
    // Spans for dynamic data in invoice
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

    // Optional: Rate Service Modal
    const rateServiceModal = document.getElementById('rateServiceModal');
    const rateModalCancelBtn = document.getElementById('rateModalCancelBtn');
    const rateModalSubmitBtn = document.getElementById('rateModalSubmitBtn');
    const rateServiceName = document.getElementById('rateServiceName');
    const rateServiceProviderName = document.getElementById('rateServiceProviderName');

    // Invoice Pricing Details Toggle
    const pricingHeader = document.querySelector('.pricing-details-section .pricing-header');
    const pricingBody = document.querySelector('.pricing-details-section .pricing-body');
    const pricingToggleIcon = document.querySelector('.pricing-details-section .pricing-toggle-icon');

    // Client Cancellation Success Modal
    const clientCancellationSuccessModal = document.getElementById('clientCancellationSuccessModal');
    const clientCancellationSuccessOkBtn = document.getElementById('clientCancellationSuccessOkBtn');

    // Job Confirmation Modal Elements
    const jobConfirmationModal = document.getElementById('jobConfirmationModal');
    const jobConfirmModalCancelBtn = document.getElementById('jobConfirmModalCancelBtn');
    const jobConfirmModalConfirmBtn = document.getElementById('jobConfirmModalConfirmBtn');

    let currentCardContext = null; // Stores the card related to the active modal

    // --- Helper Functions ---
    function parseDateFromCard(card) {
        if (card.dataset.date) {
            const dateText = card.dataset.date.split(',')[0].trim();
            const parts = dateText.split('-');
            if (parts.length !== 3) return null;
            const day = parseInt(parts[0], 10);
            const year = parseInt(parts[2], 10);
            const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
            const monthIndex = monthNames.findIndex(m => m.toLowerCase() === parts[1].toLowerCase());
            if (monthIndex === -1 || isNaN(day) || isNaN(year)) return null;
            return new Date(year, monthIndex, day);
        }
        const dateElement = card.querySelector('.booking-details .detail-item:first-child .detail-value');
        if (!dateElement) return null;
        const dateText = dateElement.textContent.split(',')[0].trim();
        const parts = dateText.split('-');
        if (parts.length !== 3) return null;
        const day = parseInt(parts[0], 10);
        const year = parseInt(parts[2], 10);
        const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        const monthIndex = monthNames.findIndex(m => m.toLowerCase() === parts[1].toLowerCase());
        if (monthIndex === -1 || isNaN(day) || isNaN(year)) return null;
        return new Date(year, monthIndex, day);
    }

    // --- Generic Modal Open/Close Functions ---
    function openModal(modalElement, cardElement) {
        if (!modalElement) {
            console.warn("Attempted to open a non-existent modal.");
            return;
        }
        currentCardContext = cardElement;
        modalElement.classList.remove('hidden');
        setTimeout(() => modalElement.classList.add('visible'), 10);
    }

    function closeModal(modalElement) {
        if (!modalElement) {
            console.warn("Attempted to close a non-existent modal.");
            return;
        }
        modalElement.classList.remove('visible');
        if (currentCardContext && modalElement !== clientCancellationSuccessModal && modalElement !== jobConfirmationModal) {
            currentCardContext = null;
        }
    }

    // --- Tab Filtering and Display Logic ---
    function filterAndDisplayOrders(category) {
        if (!orderList || !emptyMessage || !orderNowButton) {
            console.warn("Required elements for filtering (orderList, emptyMessage, or orderNowButton) not found.");
            return;
        }

        const allOrderCardsInitiallyInDOM = Array.from(orderList.querySelectorAll('.order-card'));
        let cardsToDisplayForCategory = [];
        let visibleCardsCount = 0;
        const emptyTextElement = emptyMessage.querySelector('.empty-orders-text');

        let processingCardsArray = Array.from(orderList.querySelectorAll('.order-card')); // Use a fresh query

        if (category === 'all') {
            processingCardsArray.sort((cardA, cardB) => {
                const dateA = parseDateFromCard(cardA);
                const dateB = parseDateFromCard(cardB);
                if (!dateA && !dateB) return 0;
                if (!dateA) return 1;
                if (!dateB) return -1;
                return dateA - dateB;
            });
            // Re-append sorted cards for 'all' tab
            // Detach all cards before re-appending sorted ones
            processingCardsArray.forEach(card => orderList.appendChild(card)); // This ensures they are in the new sorted order
            cardsToDisplayForCategory = processingCardsArray;
        } else {
            cardsToDisplayForCategory = processingCardsArray.filter(card => card.dataset.status === category);
        }

        // Hide all cards first, then show only those that match the category
        // This uses the potentially re-ordered processingCardsArray for 'all' or the original for other tabs
        processingCardsArray.forEach(card => card.classList.add('hidden'));

        cardsToDisplayForCategory.forEach(card => {
            card.classList.remove('hidden');
            visibleCardsCount++;
        });

        orderList.classList.toggle('hidden', visibleCardsCount === 0);
        emptyMessage.classList.toggle('hidden', visibleCardsCount > 0);

        if (visibleCardsCount === 0) {
            if (allOrderCardsInitiallyInDOM.length === 0) { // Check if there were any cards at all before filtering
                if (emptyTextElement) emptyTextElement.textContent = "You haven't made any orders yet.";
                orderNowButton.classList.remove('hidden');
            } else {
                if (emptyTextElement) emptyTextElement.textContent = `No ${category} orders found.`;
                orderNowButton.classList.add('hidden');
            }
        } else {
            orderNowButton.classList.add('hidden');
        }
    }

    // Initialize Tabs
    if (orderTabs.length > 0 && orderList && emptyMessage) {
        const initiallyActiveTab = document.querySelector('.order-tabs .tab-item.active');
        filterAndDisplayOrders(initiallyActiveTab?.dataset.category || 'all');

        orderTabs.forEach(tab => {
            tab.addEventListener('click', (event) => {
                event.preventDefault();
                document.querySelector('.order-tabs .tab-item.active')?.classList.remove('active');
                event.currentTarget.classList.add('active');
                filterAndDisplayOrders(event.currentTarget.dataset.category);
            });
        });
    } else {
        console.warn("Orders tab elements missing, tab functionality not initialized.");
    }

    // Event listener for the new "Order Now" button
    if (orderNowButton) {
        orderNowButton.addEventListener('click', () => {
            console.log("Order Now button clicked!");
            alert("Redirecting to order page..."); // Placeholder for actual navigation
            // window.location.href = '/path-to-your-order-form-or-service-listing';
        });
    }

    // --- "Cancel Booking" Modal Logic ---
    if (cancelBookingModal && modalBackBtnCancel && modalConfirmCancelBtn) {
        modalBackBtnCancel.addEventListener('click', () => closeModal(cancelBookingModal));
        modalConfirmCancelBtn.addEventListener('click', () => {
            const cardToUpdate = currentCardContext;

            if (cardToUpdate) {
                console.log("Confirmed: Client cancelling booking for card:", cardToUpdate.dataset.id || 'Unknown ID');
                const statusBtn = cardToUpdate.querySelector('.status-button');
                if (statusBtn) {
                    statusBtn.textContent = 'Cancelled';
                    statusBtn.className = 'status-button cancelled';
                }
                cardToUpdate.dataset.status = 'cancelled';

                const expandedDetailsSection = cardToUpdate.querySelector('.order-details-expanded');
                if (expandedDetailsSection) {
                    expandedDetailsSection.innerHTML = `
                         <h4 class="details-section-title">Price Detail</h4>
                         <div class="price-detail-item"><span class="price-label">Service</span><span class="price-value service-name">${cardToUpdate.dataset.service || 'N/A'}</span></div>
                         <div class="price-detail-item"><span class="price-label">Total Amount</span><span class="price-value total-amount">${cardToUpdate.dataset.totalAmount || 'N/A'}</span></div>
                         <div class="action-buttons">
                            <button class="btn btn-outline-primary btn-book-again">Book Again</button>
                            <button class="btn btn-primary btn-message-provider">Message Provider</button>
                        </div>
                    `;
                }

                if (cardToUpdate.classList.contains('expanded')) {
                    cardToUpdate.querySelector('.toggle-details-icon')?.classList.remove('rotated');
                }

                closeModal(cancelBookingModal);

                const activeFilter = document.querySelector('.order-tabs .tab-item.active')?.dataset.category;
                filterAndDisplayOrders(activeFilter || 'all');

                if (clientCancellationSuccessModal) {
                    openModal(clientCancellationSuccessModal, null);
                } else {
                    console.warn("Client cancellation success modal not found.");
                }
            } else {
                closeModal(cancelBookingModal);
            }
        });
        cancelBookingModal.addEventListener('click', (e) => { if (e.target === cancelBookingModal) closeModal(cancelBookingModal); });
    } else {
        console.warn("'Cancel Booking' modal elements not found. Check HTML IDs: cancelBookingModal, modalBackBtnCancel, modalConfirmCancelBtn");
    }

    // --- Client "Cancellation Successful" Modal Logic ---
    if (clientCancellationSuccessModal && clientCancellationSuccessOkBtn) {
        clientCancellationSuccessOkBtn.addEventListener('click', () => closeModal(clientCancellationSuccessModal));
        clientCancellationSuccessModal.addEventListener('click', (e) => {
            if (e.target === clientCancellationSuccessModal) closeModal(clientCancellationSuccessModal);
        });
    } else {
        console.warn("'Client Cancellation Success' modal elements not found. Check HTML IDs: clientCancellationSuccessModal, clientCancellationSuccessOkBtn");
    }

    // --- "Job Confirmation" Modal Logic ---
    if (jobConfirmationModal && jobConfirmModalCancelBtn && jobConfirmModalConfirmBtn) {
        jobConfirmModalCancelBtn.addEventListener('click', () => closeModal(jobConfirmationModal));

        jobConfirmModalConfirmBtn.addEventListener('click', () => {
            if (currentCardContext) {
                console.log("Job Confirmed by client for order:", currentCardContext.dataset.id);
                currentCardContext.dataset.jobConfirmed = "true";

                const actionButtonsContainer = currentCardContext.querySelector('.order-details-expanded .action-buttons');

                if (actionButtonsContainer) {
                    actionButtonsContainer.innerHTML = `
                        <button class="btn btn-outline-primary btn-book-again">Book Again</button>
                        <button class="btn btn-primary btn-rate-service">Rate Service</button>
                    `;
                } else {
                    console.error("Could not find action buttons container for card:", currentCardContext.dataset.id);
                }
            }
            closeModal(jobConfirmationModal);
        });
        jobConfirmationModal.addEventListener('click', (e) => {
            if (e.target === jobConfirmationModal) closeModal(jobConfirmationModal);
        });
    } else {
        console.warn("'Job Confirmation' modal or its buttons not found.");
    }


    // --- Invoice Modal Logic & Population ---
    if (pricingHeader && pricingBody && pricingToggleIcon) {
        pricingHeader.addEventListener('click', () => {
            const isHidden = pricingBody.style.display === 'none' || getComputedStyle(pricingBody).display === 'none';
            pricingBody.style.display = isHidden ? 'block' : 'none';
            pricingToggleIcon.classList.toggle('rotated', !isHidden);
        });
    }

    function populateAndOpenInvoiceModal(cardElement) {
        if (!invoiceModal || !cardElement) {
            console.warn("Invoice modal or card element missing for populating invoice.");
            return;
        }

        const service = cardElement.dataset.service || "N/A";
        const category = cardElement.dataset.categoryType || "N/A";
        const serviceProviderName = cardElement.dataset.taskerName || "Provider Unavailable";
        const dateVal = cardElement.dataset.date ? cardElement.dataset.date.split(',')[0].trim() : "N/A";
        const timeVal = cardElement.dataset.time || "N/A";

        const hoursWorked = parseFloat(cardElement.dataset.hoursWorked || "0").toFixed(2);
        const ratePerHourRaw = parseFloat((cardElement.dataset.ratePerHour || "0").replace('₱', ''));
        const otherExpensesRaw = parseFloat((cardElement.dataset.otherExpenses || "0").replace('₱', ''));

        const subtotal = parseFloat(hoursWorked) * ratePerHourRaw;
        const grandTotal = subtotal + otherExpensesRaw;

        if(invService) invService.textContent = service;
        if(invCategory) invCategory.textContent = category;
        if(invServiceProvider) invServiceProvider.textContent = serviceProviderName;
        if(invDateTime) invDateTime.textContent = `${dateVal} | ${timeVal}`;
        if(invHoursWorked) invHoursWorked.textContent = hoursWorked;
        if(invRatePerHour) invRatePerHour.textContent = `₱${ratePerHourRaw.toFixed(2)}`;
        if(invSubtotalCalc) invSubtotalCalc.textContent = `(${hoursWorked} × ₱${ratePerHourRaw.toFixed(2)})`;
        if(invSubtotal) invSubtotal.textContent = `₱${subtotal.toFixed(2)}`;
        if(invOtherExpenses) invOtherExpenses.textContent = `₱${otherExpensesRaw.toFixed(2)}`;
        if(invGrandTotal) invGrandTotal.textContent = `₱${grandTotal.toFixed(2)}`;

        if (pricingBody) pricingBody.style.display = 'block';
        if (pricingToggleIcon) pricingToggleIcon.classList.remove('rotated');

        openModal(invoiceModal, cardElement);
    }

    if (invoiceModal && invoiceBackBtn && invoiceCloseBtn) {
        invoiceBackBtn.addEventListener('click', () => closeModal(invoiceModal));
        invoiceCloseBtn.addEventListener('click', () => closeModal(invoiceModal));
        invoiceModal.addEventListener('click', (e) => { if (e.target === invoiceModal) closeModal(invoiceModal); });
    } else {
        console.warn("Invoice modal control buttons not found.");
    }

    // --- Rate Service Modal Logic ---
    if (rateServiceModal && rateModalCancelBtn && rateModalSubmitBtn) {
        rateModalCancelBtn.addEventListener('click', () => closeModal(rateServiceModal));
        rateModalSubmitBtn.addEventListener('click', () => {
            if (currentCardContext) {
                console.log("Rating submitted for order:", currentCardContext.dataset.id, "Service:", currentCardContext.dataset.service);
                alert("Thank you for your rating!"); // Placeholder
            }
            closeModal(rateServiceModal);
        });
        rateServiceModal.addEventListener('click', (e) => { if (e.target === rateServiceModal) closeModal(rateServiceModal); });
    }


    // --- Event Delegation for Card Actions (Toggle Details, Action Buttons) ---
    if (orderList) {
        orderList.addEventListener('click', function(event) {
            const targetElement = event.target;

            const toggleIcon = targetElement.closest('.toggle-details-icon');
            if (toggleIcon) {
                const orderCard = toggleIcon.closest('.order-card');
                if (orderCard) {
                    orderCard.classList.toggle('expanded');
                    toggleIcon.classList.toggle('rotated');
                }
                return;
            }

            const closeCardIcon = targetElement.closest('.close-icon');
            if (closeCardIcon) {
                const orderCard = closeCardIcon.closest('.order-card');
                if (orderCard) {
                    orderCard.classList.add('hidden');
                    const activeFilter = document.querySelector('.order-tabs .tab-item.active')?.dataset.category || 'all';
                    filterAndDisplayOrders(activeFilter);
                }
                return;
            }

            const actionButton = targetElement.closest('.action-buttons .btn, .action-buttons .btn-outline-danger, .action-buttons .btn-outline-primary');
            if (actionButton && !actionButton.disabled) {
                const card = actionButton.closest('.order-card');
                if (!card) return;

                const buttonActionDataset = actionButton.dataset.action;

                if (actionButton.classList.contains('btn-cancel-booking')) {
                    openModal(cancelBookingModal, card);
                } else if (actionButton.classList.contains('btn-message-provider')) {
                    console.log("Message Provider clicked for order:", card.dataset.id);
                    alert("Redirecting to messages with " + (card.dataset.taskerName || "Provider") + "...");
                } else if (actionButton.classList.contains('btn-check-invoice')) {
                    populateAndOpenInvoiceModal(card);
                } else if (actionButton.classList.contains('btn-job-confirm')) {
                    if (card.dataset.jobConfirmed === "true") {
                        return;
                    }
                    openModal(jobConfirmationModal, card);
                } else if (actionButton.classList.contains('btn-rate-service')) {
                    if (rateServiceName) rateServiceName.textContent = card.dataset.service || "this service";
                    if (rateServiceProviderName) rateServiceProviderName.textContent = card.dataset.taskerName || "the provider";
                    openModal(rateServiceModal, card);
                } else if (actionButton.classList.contains('btn-book-again')) {
                    console.log("Book Again clicked for order:", card.dataset.id, "Service:", card.dataset.service);
                    alert("Functionality to 'Book Again' " + card.dataset.service + " (to be implemented).");
                } else if (buttonActionDataset === 'close-expanded') {
                     if (card.classList.contains('expanded')) {
                        card.classList.remove('expanded');
                        card.querySelector('.toggle-details-icon')?.classList.remove('rotated');
                    }
                }
            }
        });
    }

}); // END OF DOMContentLoaded