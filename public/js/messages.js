// public/js/messages.js
document.addEventListener('DOMContentLoaded', async () => {
    const API_BASE_URL = 'http://localhost:3001';
    const token = localStorage.getItem('token');
    let currentUser = null;
    let conversations = [];
    let currentConversationId = null;
    let socket = null;

    // DOM Elements
    const conversationsListEl = document.getElementById('conversations-list');
    const chatHeaderEl = document.getElementById('chat-header');
    const messageListEl = document.getElementById('message-list');
    const messageInputAreaEl = document.getElementById('message-input-area');
    const messageInputEl = document.getElementById('message-input');
    const sendMessageBtnEl = document.getElementById('send-message-btn');
    const searchConversationsInputEl = document.getElementById('search-conversations-input');
    const mainHeaderPlaceholderEl = document.getElementById('main-header-placeholder');

    // Utility to sanitize image URLs
    function sanitizeUserAvatar(url, defaultImg = 'images/default-avatar.png') {
        if (!url || typeof url !== 'string' || url.trim() === "") return defaultImg;
        if (url.startsWith('http')) return url;
        if (url.startsWith('/uploads')) return `${API_BASE_URL}${url}`;
        if (url.startsWith('/')) return `${API_BASE_URL}${url}`;
        return `${API_BASE_URL}/${url}`;
    }

    async function fetchCurrentUser() {
        if (!token) {
            console.error("Messages: No token found. Redirecting to login.");
            window.location.href = 'login.html';
            return null;
        }
        try {
            const response = await fetch(`${API_BASE_URL}/api/users/profile`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!response.ok) {
                if (response.status === 401 || response.status === 403) {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    window.location.href = 'login.html';
                }
                throw new Error(`Failed to fetch current user: ${response.status}`);
            }
            const user = await response.json();
            localStorage.setItem('user', JSON.stringify(user)); // Update local storage
            return user;
        } catch (error) {
            console.error("Messages: Error fetching current user:", error);
            return null;
        }
    }

    async function loadHeader() {
        if (!currentUser) return;
        const headerScript = document.createElement('script');
        if (currentUser.role === 'tasker') {
            mainHeaderPlaceholderEl.classList.add('tasker-main-header');
            headerScript.src = 'js/tasker-header.js';
        } else {
            mainHeaderPlaceholderEl.classList.add('buyer-main-header');
            headerScript.src = 'js/buyer-header.js';
        }
        document.body.appendChild(headerScript);
        // The header scripts themselves will populate the placeholder
    }

    async function fetchConversations() {
        if (!token) return;
        try {
            const response = await fetch(`${API_BASE_URL}/api/messages/conversations`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!response.ok) throw new Error(`Failed to fetch conversations: ${response.status}`);
            conversations = await response.json();
            renderConversations(conversations);
        } catch (error) {
            console.error("Messages: Error fetching conversations:", error);
            if (conversationsListEl) conversationsListEl.innerHTML = '<p class="error-text">Could not load conversations.</p>';
        }
    }

    function renderConversations(convosToRender) {
        if (!conversationsListEl) return;
        conversationsListEl.innerHTML = ''; // Clear existing
        if (convosToRender.length === 0) {
            conversationsListEl.innerHTML = '<p class="no-conversations">No conversations yet.</p>';
            return;
        }

        convosToRender.forEach(convo => {
            const otherParticipant = convo.participants.find(p => p._id !== currentUser._id);
            if (!otherParticipant) return; // Should not happen in a 1-on-1 chat

            const item = document.createElement('div');
            item.className = 'conversation-item';
            item.dataset.conversationId = convo._id;
            item.dataset.recipientId = otherParticipant._id;

            const unreadCount = convo.unreadMessagesCount || 0;

            item.innerHTML = `
                <img src="${sanitizeUserAvatar(otherParticipant.profilePictureUrl)}" alt="${otherParticipant.firstName}" class="conversation-avatar">
                <div class="conversation-details">
                    <span class="conversation-name">${otherParticipant.firstName} ${otherParticipant.lastName}</span>
                    <span class="conversation-last-message">${convo.lastMessage ? escapeHTML(convo.lastMessage.content) : 'No messages yet'}</span>
                </div>
                <div class="conversation-meta">
                    <span class="conversation-time">${convo.lastMessage ? formatTimestamp(convo.lastMessage.createdAt) : ''}</span>
                    ${unreadCount > 0 ? `<span class="unread-count">${unreadCount}</span>` : ''}
                </div>
            `;
            item.addEventListener('click', () => selectConversation(convo._id, otherParticipant));
            conversationsListEl.appendChild(item);
        });
    }

    function escapeHTML(str) {
        if (typeof str !== 'string') return '';
        return str.replace(/[&<>"]/g, function (tag) {
            const charsToReplace = {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;'
            };
            return charsToReplace[tag] || tag;
        });
    }

    function formatTimestamp(timestamp) {
        if (!timestamp) return '';
        const date = new Date(timestamp);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(today.getDate() - 1);

        if (date.toDateString() === today.toDateString()) {
            return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
        }
        if (date.toDateString() === yesterday.toDateString()) {
            return 'Yesterday';
        }
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }

    async function selectConversation(conversationId, otherParticipant) {
        currentConversationId = conversationId;
        // Highlight active conversation
        document.querySelectorAll('.conversation-item').forEach(item => item.classList.remove('active'));
        const activeItem = conversationsListEl.querySelector(`.conversation-item[data-conversation-id="${conversationId}"]`);
        if (activeItem) activeItem.classList.add('active');

        // Update chat header
        if (chatHeaderEl) {
            chatHeaderEl.innerHTML = `
                <img src="${sanitizeUserAvatar(otherParticipant.profilePictureUrl)}" alt="${otherParticipant.firstName}" class="chat-avatar">
                <div class="chat-user-info">
                    <span class="chat-user-name">${otherParticipant.firstName} ${otherParticipant.lastName}</span>
                    <!-- <span class="chat-user-status">Online</span> TODO: Implement online status -->
                </div>
                <!-- <div class="chat-actions"><button title="More Options"><i class="fas fa-ellipsis-v"></i></button></div> -->
            `;
        }

        // Show message input area
        if (messageInputAreaEl) messageInputAreaEl.style.display = 'flex';
        if (messageInputEl) messageInputEl.value = ''; // Clear previous input
        if (sendMessageBtnEl) sendMessageBtnEl.disabled = true;

        // Fetch and display messages for this conversation
        await fetchMessages(conversationId);
        
        // Mark messages as read
        markConversationAsRead(conversationId);
    }

    async function fetchMessages(conversationId) {
        if (!token || !conversationId) return;
        try {
            const response = await fetch(`${API_BASE_URL}/api/messages/${conversationId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!response.ok) throw new Error(`Failed to fetch messages: ${response.status}`);
            const messages = await response.json();
            renderMessages(messages);
        } catch (error) {
            console.error("Messages: Error fetching messages:", error);
            if (messageListEl) messageListEl.innerHTML = '<p class="error-text">Could not load messages.</p>';
        }
    }

    function renderMessages(messages) {
        if (!messageListEl || !currentUser) return;
        messageListEl.innerHTML = ''; // Clear existing
        messages.forEach(msg => {
            const item = document.createElement('div');
            item.className = `message-item ${msg.sender._id === currentUser._id ? 'sent' : 'received'}`;
            item.innerHTML = `
                <p class="message-text">${escapeHTML(msg.content)}</p>
                <span class="message-time">${formatTimestamp(msg.createdAt)}</span>
            `;
            messageListEl.appendChild(item);
        });
        scrollToBottom();
    }

    function scrollToBottom() {
        if (messageListEl) {
            messageListEl.scrollTop = messageListEl.scrollHeight;
        }
    }

    async function sendMessage() {
        const content = messageInputEl.value.trim();
        if (!content || !currentConversationId || !token) return;

        const activeConversationItem = conversationsListEl.querySelector(`.conversation-item[data-conversation-id="${currentConversationId}"]`);
        if (!activeConversationItem || !activeConversationItem.dataset.recipientId) {
            console.error("Send Message: Recipient ID not found for current conversation.");
            return;
        }
        const recipientId = activeConversationItem.dataset.recipientId;

        try {
            const response = await fetch(`${API_BASE_URL}/api/messages/send`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ recipientId: recipientId, content: content })
            });
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ message: 'Failed to send message' }));
                throw new Error(errorData.message || `HTTP error ${response.status}`);
            }
            const newMessage = await response.json();
            // Add message to UI immediately (optimistic update can be refined)
            // renderMessages([...(messageListEl.children).map(el => el.messageData), newMessage]); // This needs proper data storage
            fetchMessages(currentConversationId); // Re-fetch for simplicity for now
            messageInputEl.value = '';
            sendMessageBtnEl.disabled = true;
            // Update conversation list (last message, time, move to top)
            fetchConversations(); 
        } catch (error) {
            console.error("Messages: Error sending message:", error);
            alert(`Error sending message: ${error.message}`);
        }
    }

    async function markConversationAsRead(conversationId) {
        if (!token || !conversationId) return;
        try {
            await fetch(`${API_BASE_URL}/api/messages/conversations/${conversationId}/read`, {
                method: 'PATCH',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            // Update unread count in UI
            const convoItem = conversationsListEl.querySelector(`.conversation-item[data-conversation-id="${conversationId}"] .unread-count`);
            if (convoItem) convoItem.remove();
            // Also update header badge (call function from buyer/tasker-header.js if available)
            if (currentUser.role === 'buyer' && window.fetchUnreadMessageCount) window.fetchUnreadMessageCount();
            if (currentUser.role === 'tasker' && window.fetchUnreadMessageCountForTaskerHeader) window.fetchUnreadMessageCountForTaskerHeader();

        } catch (error) {
            console.error("Messages: Error marking conversation as read:", error);
        }
    }

    function connectWebSocket() {
        if (!token) return;
        const wsProtocol = window.location.protocol === 'https:' ? 'wss://' : 'ws://';
        const wsHost = API_BASE_URL.replace(/^https?:\/\//, '');
        const wsUrl = `${wsProtocol}${wsHost}?token=${token}`;

        if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
            console.log("Messages: WebSocket already connected or connecting.");
            return;
        }

        socket = new WebSocket(wsUrl);

        socket.onopen = () => {
            console.log("Messages: WebSocket connection established.");
        };

        socket.onmessage = (event) => {
            console.log("Messages: WebSocket message received:", event.data);
            try {
                const serverMessage = JSON.parse(event.data);
                if (serverMessage.type === 'notification' && serverMessage.notificationType === 'new_message') {
                    const messageData = serverMessage.data;
                    // If the new message belongs to the currently open conversation, refresh messages
                    if (messageData.conversationId === currentConversationId) {
                        fetchMessages(currentConversationId);
                    } else {
                        // Otherwise, just refresh the conversation list to show unread count / new last message
                        fetchConversations();
                    }
                    // Update header unread count regardless
                    if (currentUser.role === 'buyer' && window.fetchUnreadMessageCount) window.fetchUnreadMessageCount();
                    if (currentUser.role === 'tasker' && window.fetchUnreadMessageCountForTaskerHeader) window.fetchUnreadMessageCountForTaskerHeader();
                }
            } catch (e) {
                console.error("Messages: Error parsing WebSocket message:", e);
            }
        };

        socket.onclose = (event) => {
            console.log("Messages: WebSocket connection closed.", event);
            socket = null; // Allow reconnection on next page load or manual attempt
        };

        socket.onerror = (error) => {
            console.error("Messages: WebSocket error:", error);
            socket = null;
        };
    }

    // Event Listeners
    if (sendMessageBtnEl && messageInputEl) {
        sendMessageBtnEl.addEventListener('click', sendMessage);
        messageInputEl.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });
        messageInputEl.addEventListener('input', () => {
            sendMessageBtnEl.disabled = messageInputEl.value.trim().length === 0;
        });
    }

    if (searchConversationsInputEl) {
        searchConversationsInputEl.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const filteredConversations = conversations.filter(convo => {
                const otherParticipant = convo.participants.find(p => p._id !== currentUser._id);
                if (!otherParticipant) return false;
                const name = `${otherParticipant.firstName} ${otherParticipant.lastName}`.toLowerCase();
                return name.includes(searchTerm);
            });
            renderConversations(filteredConversations);
        });
    }

    // Initialization
    async function initializeMessagesPage() {
        currentUser = await fetchCurrentUser();
        if (currentUser) {
            await loadHeader(); // Load buyer/tasker specific header
            await fetchConversations();
            connectWebSocket();
        } else {
            // fetchCurrentUser already handles redirect if token is invalid/missing
            console.error("Messages: Could not initialize page due to missing user data.");
        }
    }

    initializeMessagesPage();
});
