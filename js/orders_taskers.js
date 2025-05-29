// js/orders_taskers.js
document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Element Selections ---
    const orderTabs = document.querySelectorAll('.order-tabs .tab-item');
    const orderList = document.querySelector('.order-list');
    const emptyMessage = document.querySelector('.empty-orders-message');

    // Modal Elements - IDs should match your HTML
    const startJobModal = document.getElementById('startJobModal');
    const modalCancelBtnStart = document.getElementById('modalCancelBtnStart');
    const modalConfirmStartBtn = document.getElementById('modalConfirmStartBtn');

    const cancelBookingModal = document.getElementById('cancelBookingModal');
    const modalBackBtnCancel = document.getElementById('modalBackBtnCancel');
    const modalConfirmCancelBtn = document.getElementById('modalConfirmCancelBtn');

    const serviceCompleteModal = document.getElementById('serviceCompleteModal');
    const completeModalGoBackBtn = document.getElementById('completeModalGoBackBtn');
    const completeModalConfirmBtn = document.getElementById('completeModalConfirmBtn');

    const invoiceModal = document.getElementById('invoiceModal');
    const invoiceBackBtn = document.getElementById('invoiceBackBtn');
    const invoiceCloseBtn = document.getElementById('invoiceCloseBtn');
    // Spans for dynamic data in invoice
    const invService = document.getElementById('invService');
    const invCategory = document.getElementById('invCategory');
    const invServiceProvider = document.getElementById('invServiceProvider'); // Remember to populate this correctly
    const invDateTime = document.getElementById('invDateTime');
    const invHoursWorked = document.getElementById('invHoursWorked');
    const invRatePerHour = document.getElementById('invRatePerHour');
    const invSubtotalCalc = document.getElementById('invSubtotalCalc');
    const invSubtotal = document.getElementById('invSubtotal');
    const invOtherExpenses = document.getElementById('invOtherExpenses');
    const invGrandTotal = document.getElementById('invGrandTotal');

    // New Modal: Cancellation Success
    const cancellationSuccessModal = document.getElementById('cancellationSuccessModal');
    const cancellationSuccessOkBtn = document.getElementById('cancellationSuccessOkBtn');

    // Optional: Toggle for pricing details in invoice
    const pricingHeader = document.querySelector('.pricing-details-section .pricing-header');
    const pricingBody = document.querySelector('.pricing-details-section .pricing-body');
    const pricingToggleIcon = document.querySelector('.pricing-details-section .pricing-toggle-icon');

    let currentCardContext = null; // Stores the card related to the active modal

    // --- Helper Functions ---
    function parseDateFromCard(card) {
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
        currentCardContext = cardElement; // Can be null if modal doesn't need a card context
        modalElement.classList.remove('hidden');
        setTimeout(() => modalElement.classList.add('visible'), 10);
    }

    function closeModal(modalElement) {
        if (!modalElement) {
            console.warn("Attempted to close a non-existent modal.");
            return;
        }
        modalElement.classList.remove('visible');
        // Only nullify currentCardContext if the modal being closed is not the success modal
        // Or, more generally, if the context was set (i.e., not already null)
        if (currentCardContext && modalElement !== cancellationSuccessModal) {
            currentCardContext = null;
        }
    }

    // --- Tab Filtering and Display Logic ---
    function filterAndDisplayOrders(category) {
        if (!orderList || !emptyMessage) {
            console.warn("Order list or empty message element not found for filtering.");
            return;
        }
        let allOrderCardsNodeList = orderList.querySelectorAll('.order-card');
        let cardsArray = Array.from(allOrderCardsNodeList);
        let visibleCardsCount = 0;

        // Sorting logic for 'all' tab
        if (category === 'all' && cardsArray.length > 0) {
            cardsArray.sort((cardA, cardB) => {
                const dateA = parseDateFromCard(cardA);
                const dateB = parseDateFromCard(cardB);
                if (!dateA && !dateB) return 0;
                if (!dateA) return 1; // Push cards with unparseable dates to the end
                if (!dateB) return -1;
                return dateA - dateB; // Sort by date ascending
            });
            // Re-append sorted cards to the DOM for the 'all' tab
            allOrderCardsNodeList.forEach(card => card.remove());
            cardsArray.forEach(card => orderList.appendChild(card));
        }

        // Filter visibility based on category
        const currentCardsInDOM = orderList.querySelectorAll('.order-card'); // Get cards again if sorted
        currentCardsInDOM.forEach(card => {
            const cardStatus = card.dataset.status;
            let showCard = (category === 'all') || (cardStatus === category);

            if (showCard) {
                card.classList.remove('hidden');
                visibleCardsCount++;
            } else {
                card.classList.add('hidden');
            }
        });

        orderList.classList.toggle('hidden', visibleCardsCount === 0);
        emptyMessage.classList.toggle('hidden', visibleCardsCount > 0);

        if (visibleCardsCount === 0) {
            const emptyTextElement = emptyMessage.querySelector('.empty-orders-text');
            if (emptyTextElement) {
                const totalCards = currentCardsInDOM.length;
                if (category === 'all' && totalCards === 0) {
                    emptyTextElement.textContent = 'You have no bookings yet.';
                } else if (totalCards > 0) {
                    emptyTextElement.textContent = `No ${category} orders found.`;
                } else {
                    emptyTextElement.textContent = 'No booking yet.';
                }
            }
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

    // --- "Start Job" Modal Logic ---
    if (startJobModal && modalCancelBtnStart && modalConfirmStartBtn) {
        modalCancelBtnStart.addEventListener('click', () => closeModal(startJobModal));
        modalConfirmStartBtn.addEventListener('click', () => {
            if (currentCardContext) {
                console.log("Confirmed: Starting job for card:", currentCardContext.dataset.id || 'Unknown ID');
                const statusBtn = currentCardContext.querySelector('.status-button');
                if (statusBtn) {
                    statusBtn.textContent = 'Pending';
                    statusBtn.className = 'status-button pending';
                }
                currentCardContext.dataset.status = 'pending';

                const expandedDetailsSection = currentCardContext.querySelector('.order-details-expanded');
                if (expandedDetailsSection) {
                    const customerName = currentCardContext.querySelector('.customer-name')?.textContent || 'N/A';
                    const service = currentCardContext.dataset.service || 'N/A';
                    const categoryType = currentCardContext.dataset.categoryType || 'General';
                    const dateVal = currentCardContext.querySelector('.booking-details .detail-item:nth-child(1) .detail-value')?.textContent.split(',')[0].trim() || 'N/A';
                    const timeVal = currentCardContext.querySelector('.booking-details .detail-item:nth-child(2) .detail-value')?.textContent || 'N/A';
                    const paymentType = currentCardContext.dataset.paymentMethod || 'Not Specified';

                    expandedDetailsSection.innerHTML = `
                        <div class="job-details-pending">
                            <div class="detail-group">
                                <div class="detail-line"><span class="jdp-label">Customer Name</span><span class="jdp-value">${customerName}</span></div>
                                <div class="detail-line"><span class="jdp-label">Services</span><span class="jdp-value">${service}</span></div>
                                <div class="detail-line"><span class="jdp-label">Category</span><span class="jdp-value">${categoryType}</span></div>
                                <div class="detail-line"><span class="jdp-label">Date & Time</span><span class="jdp-value">${dateVal} | ${timeVal}</span></div>
                            </div>
                            <div class="detail-group">
                                <h4 class="details-section-title payment-title">Payment Method</h4>
                                <div class="detail-line"><span class="jdp-label">Method</span><span class="jdp-value">${paymentType}</span></div>
                                <div class="detail-line"><span class="jdp-label">Status</span><span class="jdp-value payment-status-pending">Pending</span></div>
                            </div>
                        </div>
                        <div class="action-buttons pending-actions">
                            <button class="btn btn-secondary-custom" data-action="close-expanded">Back</button>
                            <button class="btn btn-primary btn-service-complete">Service Complete</button>
                        </div>
                    `;
                }
                const activeFilter = document.querySelector('.order-tabs .tab-item.active')?.dataset.category;
                filterAndDisplayOrders(activeFilter || 'all'); // Refresh current filter
            }
            closeModal(startJobModal);
        });
        startJobModal.addEventListener('click', (e) => { if (e.target === startJobModal) closeModal(startJobModal); });
    } else {
        console.warn("'Start Job' modal elements not found or button IDs mismatched. Check HTML IDs: modalCancelBtnStart, modalConfirmStartBtn");
    }

    // --- "Cancel Booking" Modal Logic ---
    if (cancelBookingModal && modalBackBtnCancel && modalConfirmCancelBtn) {
        modalBackBtnCancel.addEventListener('click', () => closeModal(cancelBookingModal));

        modalConfirmCancelBtn.addEventListener('click', () => {
            const cardToUpdate = currentCardContext; // Store context before it's nulled by closeModal

            if (cardToUpdate) {
                console.log("Confirmed: Cancelling booking for card:", cardToUpdate.dataset.id || 'Unknown ID');

                // 1. Update the card's appearance and data
                const statusBtn = cardToUpdate.querySelector('.status-button');
                if (statusBtn) {
                    statusBtn.textContent = 'Cancelled';
                    statusBtn.className = 'status-button cancelled';
                }
                cardToUpdate.dataset.status = 'cancelled';

                // Update the expanded details section to reflect cancellation
                const expandedDetails = cardToUpdate.querySelector('.order-details-expanded');
                if (expandedDetails) {
                    const serviceName = cardToUpdate.dataset.service || 'N/A';
                    const totalAmount = cardToUpdate.dataset.totalAmount || 'N/A';
                    // MODIFIED INNERHTML FOR CANCELLED STATE
                    expandedDetails.innerHTML = `
                        <h4 class="details-section-title">Price Detail</h4>
                        <div class="price-detail-item"><span class="price-label">Service</span><span class="price-value service-name">${serviceName}</span></div>
                        <div class="price-detail-item"><span class="price-label">Total Amount</span><span class="price-value total-amount">${totalAmount}</span></div>
                        <div class="action-buttons">
                            <button class="btn btn-primary btn-message-customer">Message Customer</button>
                        </div>
                    `;
                }

                if (cardToUpdate.classList.contains('expanded')) {
                    cardToUpdate.querySelector('.toggle-details-icon')?.classList.remove('rotated');
                }

                closeModal(cancelBookingModal); // This will set currentCardContext to null

                const activeFilter = document.querySelector('.order-tabs .tab-item.active')?.dataset.category;
                filterAndDisplayOrders(activeFilter || 'all'); // Refresh current filter

                if (cancellationSuccessModal) {
                    openModal(cancellationSuccessModal, null); // Pass null, success modal doesn't need card context for its display
                } else {
                    console.warn("Cancellation success modal not found.");
                }
            } else {
                closeModal(cancelBookingModal);
            }
        });
        cancelBookingModal.addEventListener('click', (e) => { if (e.target === cancelBookingModal) closeModal(cancelBookingModal); });
    } else {
        console.warn("'Cancel Booking' modal elements not found or button IDs mismatched. Check HTML IDs: modalBackBtnCancel, modalConfirmCancelBtn");
    }

    // --- "Cancellation Successful" Modal Logic ---
    if (cancellationSuccessModal && cancellationSuccessOkBtn) {
        cancellationSuccessOkBtn.addEventListener('click', () => closeModal(cancellationSuccessModal));
        cancellationSuccessModal.addEventListener('click', (e) => {
            if (e.target === cancellationSuccessModal) closeModal(cancellationSuccessModal);
        });
    } else {
        console.warn("'Cancellation Success' modal elements not found. Check HTML IDs: cancellationSuccessModal, cancellationSuccessOkBtn");
    }

    // --- "Service Complete" Modal Logic ---
    if (serviceCompleteModal && completeModalGoBackBtn && completeModalConfirmBtn) {
        completeModalGoBackBtn.addEventListener('click', () => closeModal(serviceCompleteModal));
        completeModalConfirmBtn.addEventListener('click', () => {
            if (currentCardContext) {
                console.log("Confirmed: Service Complete for card:", currentCardContext.dataset.id || 'Unknown ID');
                const statusBtn = currentCardContext.querySelector('.status-button');
                if (statusBtn) {
                    statusBtn.textContent = 'Completed';
                    statusBtn.className = 'status-button completed';
                }
                currentCardContext.dataset.status = 'completed';
                const expandedDetailsSection = currentCardContext.querySelector('.order-details-expanded');
                if (expandedDetailsSection) {
                    const hoursWorked = currentCardContext.dataset.hoursWorked || "1.00";
                    const ratePerHourVal = currentCardContext.dataset.ratePerHour || "0.00";
                    const ratePerHourText = ratePerHourVal.startsWith('₱') ? ratePerHourVal : `₱${parseFloat(ratePerHourVal).toFixed(2)}`;
                    const totalAmount = currentCardContext.dataset.totalAmount || "₱0.00";

                    expandedDetailsSection.innerHTML = `
                        <div class="job-details-completed-view">
                            <h4 class="details-section-title">Price Detail</h4>
                            <div class="price-detail-item">
                                <span class="price-label">Hours of Worked</span>
                                <span class="price-value">${parseFloat(hoursWorked).toFixed(2)}</span>
                            </div>
                            <div class="price-detail-item">
                                <span class="price-label">Rate per hour</span>
                                <span class="price-value">${ratePerHourText}</span>
                            </div>
                            <div class="price-detail-item">
                                <span class="price-label">Total Amount</span>
                                <span class="price-value total-amount">${totalAmount}</span>
                            </div>
                            <div class="action-buttons completed-actions">
                                <button class="btn btn-outline-primary btn-check-invoice">Check Invoice</button>
                                <button class="btn btn-primary btn-message-customer">Message</button>
                            </div>
                        </div>
                    `;
                }
                const activeFilter = document.querySelector('.order-tabs .tab-item.active')?.dataset.category;
                filterAndDisplayOrders(activeFilter || 'all'); // Refresh current filter
            }
            closeModal(serviceCompleteModal);
        });
        serviceCompleteModal.addEventListener('click', (e) => { if (e.target === serviceCompleteModal) closeModal(serviceCompleteModal); });
    } else {
        console.warn("'Service Complete' modal elements not found.");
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

        // !!! IMPORTANT: Replace "Tasker's Actual Name" with how you get the logged-in tasker's name !!!
        const loggedInTaskerName = "Tasker's Actual Name"; // e.g., from a global JS object or session data
        const serviceProviderName = loggedInTaskerName; // For tasker's view, they are the provider

        const dateVal = cardElement.querySelector('.booking-details .detail-item:nth-child(1) .detail-value')?.textContent.split(',')[0].trim() || "N/A";
        const timeVal = cardElement.querySelector('.booking-details .detail-item:nth-child(2) .detail-value')?.textContent || "N/A";
        const hoursWorked = parseFloat(cardElement.dataset.hoursWorked || "0").toFixed(2);
        const ratePerHourRaw = parseFloat((cardElement.dataset.ratePerHour || "0").replace('₱', ''));
        const otherExpensesRaw = parseFloat((cardElement.dataset.otherExpenses || "0").replace('₱', ''));

        const subtotal = parseFloat(hoursWorked) * ratePerHourRaw;
        const grandTotal = subtotal + otherExpensesRaw;

        // Populate Invoice Fields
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

            // Handle "x" close icon on cards if you implement its functionality
            const closeCardIcon = targetElement.closest('.close-icon');
            if (closeCardIcon) {
                const orderCard = closeCardIcon.closest('.order-card');
                if (orderCard) {
                    console.log("Close icon clicked on card:", orderCard.dataset.id);
                    // Implement functionality: e.g., visually hide, or prompt for archive/delete
                    // For now, let's just log it. If it's meant to be a permanent removal,
                    // it would likely trigger a modal similar to "Cancel Booking".
                    // If it's just a client-side dismiss, you could do:
                    // orderCard.classList.add('hidden');
                    // filterAndDisplayOrders(document.querySelector('.order-tabs .tab-item.active')?.dataset.category || 'all');
                }
                return;
            }


            const actionButton = targetElement.closest('.action-buttons .btn');
            if (actionButton && !actionButton.disabled) {
                const card = actionButton.closest('.order-card');
                if (!card) return;

                const buttonText = actionButton.textContent.trim().toLowerCase();
                const buttonClasses = actionButton.classList; // Use classList for more specific checks
                const buttonAction = actionButton.dataset.action;


                if (buttonText === 'start job') {
                    openModal(startJobModal, card);
                } else if (buttonText === 'cancel booking') {
                    openModal(cancelBookingModal, card);
                } else if (buttonText === 'service complete' && buttonClasses.contains('btn-service-complete')) {
                    openModal(serviceCompleteModal, card);
                } else if (buttonText === 'check invoice' && buttonClasses.contains('btn-check-invoice')) {
                    populateAndOpenInvoiceModal(card);
                } else if ((buttonText === 'message' || buttonText === 'message customer') && buttonClasses.contains('btn-message-customer')) { // MODIFIED THIS CONDITION
                    console.log('Message button clicked for card:', card.dataset.id);
                    alert(`Initiate message with customer for order ${card.dataset.id}. (Implement messaging)`);
                    // TODO: Integrate with your messaging module/system
                } else if (buttonAction === 'close-expanded') {
                     if (card.classList.contains('expanded')) {
                        card.classList.remove('expanded');
                        card.querySelector('.toggle-details-icon')?.classList.remove('rotated');
                    }
                }
            }
        });
    }

}); // END OF DOMContentLoaded