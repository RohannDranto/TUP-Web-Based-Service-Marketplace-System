const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const User = require('../models/User');
const Gig = require('../models/Gig');
const auth = require('../middleware/auth'); 
const { createNotification } = require('./notificationRoutes'); // Corrected import path

// POST /api/messages/send
router.post('/send', auth, async (req, res) => { 
    const { recipientId, gigId, content } = req.body;
    // Corrected: Use req.user from auth middleware instead of req.session
    const senderId = req.user._id; 
    const senderUsername = req.user.username || req.user.firstName; // Adjust if username field is different

    if (!recipientId || !gigId || !content) {
        return res.status(400).json({ message: 'Recipient, Gig ID, and content are required.' });
    }

    try {
        const recipient = await User.findById(recipientId);
        if (!recipient) {
            return res.status(404).json({ message: 'Recipient not found.' });
        }

        const gig = await Gig.findById(gigId);
        if (!gig) {
            return res.status(404).json({ message: 'Gig not found.' });
        }

        const message = new Message({
            sender: senderId,
            recipient: recipientId,
            gig: gigId,
            content
        });

        await message.save();

        // Create a notification for the recipient
        // Corrected: Use senderUsername from req.user
        // Corrected: Adjust parameters for createNotification
        await createNotification(
            recipientId,
            'new_message', // type
            `New message from ${senderUsername}`,
            `You have a new message from ${senderUsername} regarding "${gig.title}"`,
            '/messages.html' // link - Updated to messages.html
        );

        res.status(201).json({ message: 'Message sent successfully.', data: message });
    } catch (error) {
        console.error('Error sending message:', error);
        res.status(500).json({ message: 'Server error while sending message.' });
    }
});

// GET /api/messages/unread-count - Get unread message count for the logged-in user
router.get('/unread-count', auth, async (req, res) => {
    try {
        const userId = req.user._id; // Corrected: Use req.user from auth middleware
        const unreadCount = await Message.countDocuments({
            recipient: userId,
            read: false
        });
        res.json({ unreadCount });
    } catch (error) {
        console.error('Error fetching unread message count:', error);
        res.status(500).json({ message: 'Server error while fetching unread message count.' });
    }
});

// GET /api/messages/conversations - Get all conversations for the logged-in user
router.get('/conversations', auth, async (req, res) => {
    try {
        const userId = req.user._id;
        // Fetch full current user details for consistent participant data
        const currentUserFull = await User.findById(userId).select('firstName lastName profilePictureUrl email role').lean(); // Added email and role for completeness if needed by frontend

        if (!currentUserFull) {
            console.error(`Conversations: Current user with ID ${userId} not found in database.`);
            return res.status(404).json({ message: "Current user not found." });
        }
        // Ensure _id is part of currentUserFull (lean() should include it, but being explicit)
        currentUserFull._id = userId;


        const messages = await Message.find({
            $or: [{ sender: userId }, { recipient: userId }]
        })
        .populate('sender', 'firstName lastName profilePictureUrl email role') // Added email and role
        .populate('recipient', 'firstName lastName profilePictureUrl email role') // Added email and role
        .populate('gig', 'name _id') // Populate gig name and _id
        .sort({ createdAt: -1 });

        const conversationsMap = new Map();

        for (const msg of messages) {
            // Skip message if sender or recipient is not populated (e.g., user deleted)
            if (!msg.sender || !msg.recipient) {
                console.warn(`Conversations: Skipping message ${msg._id} due to missing sender or recipient after population. Sender: ${msg.sender}, Recipient: ${msg.recipient}`);
                continue;
            }

            const senderIdObj = msg.sender._id;
            const recipientIdObj = msg.recipient._id;
            let otherParticipant;
            let otherParticipantIdString;

            if (senderIdObj.equals(userId)) {
                otherParticipant = msg.recipient;
                otherParticipantIdString = recipientIdObj.toString();
            } else if (recipientIdObj.equals(userId)) {
                otherParticipant = msg.sender;
                otherParticipantIdString = senderIdObj.toString();
            } else {
                console.warn(`Conversations: Skipping message ${msg._id} not directly involving user ${userId}. Sender: ${senderIdObj}, Recipient: ${recipientIdObj}`);
                continue;
            }
            
            if (!otherParticipant || !otherParticipant._id) {
                 console.warn(`Conversations: Skipping message ${msg._id} due to invalid otherParticipant object after logic checks. OtherParticipant:`, otherParticipant);
                 continue;
            }

            const gigIdString = msg.gig && msg.gig._id ? msg.gig._id.toString() : 'no-gig';
            const conversationKey = `${otherParticipantIdString}-${gigIdString}`;

            if (!conversationsMap.has(conversationKey)) {
                conversationsMap.set(conversationKey, {
                    _id: conversationKey, 
                    participants: [currentUserFull, otherParticipant], // Both are now consistently structured objects
                    lastMessage: msg,
                    unreadMessagesCount: 0,
                    gig: msg.gig ? { _id: msg.gig._id, name: msg.gig.name } : null
                });
            } else { // If conversation exists, update last message if current is newer
                const existingConvo = conversationsMap.get(conversationKey);
                if (msg.createdAt > existingConvo.lastMessage.createdAt) {
                    existingConvo.lastMessage = msg;
                }
            }
        }

        // Calculate unread messages for each conversation
        for (const [key, convo] of conversationsMap) {
            const otherPObj = convo.participants.find(p => p && p._id && !p._id.equals(userId));

            if (!otherPObj || !otherPObj._id) {
                console.warn(`Conversations: Could not find other participant ID for conversation key ${key} to count unread messages. Participants:`, convo.participants);
                convo.unreadMessagesCount = 0; 
                continue;
            }
            const otherPId = otherPObj._id;

            try {
                const count = await Message.countDocuments({
                    recipient: userId,
                    sender: otherPId,
                    gig: convo.gig ? convo.gig._id : null,
                    read: false
                });
                convo.unreadMessagesCount = count;
            } catch (countError) {
                console.error(`Conversations: Error counting unread messages for convo ${key}, otherPId ${otherPId}, gigId ${convo.gig ? convo.gig._id : 'null'}:`, countError);
                convo.unreadMessagesCount = 0; // Default to 0 on error
            }
        }

        const conversations = Array.from(conversationsMap.values());
        conversations.sort((a, b) => {
            if (!a.lastMessage || !a.lastMessage.createdAt) return 1; // Should not happen if logic is correct
            if (!b.lastMessage || !b.lastMessage.createdAt) return -1;
            return b.lastMessage.createdAt - a.lastMessage.createdAt;
        });
        
        res.json(conversations);

    } catch (error) {
        console.error('Error fetching conversations:', error);
        res.status(500).json({ message: 'Server error while fetching conversations.' });
    }
});

// GET /api/messages/:conversationId - Get all messages for a specific conversation
// Note: conversationId here is our generated key: `${otherParticipantId}-${gigId}`
router.get('/:conversationId', auth, async (req, res) => {
    try {
        const userId = req.user._id;
        const { conversationId } = req.params;
        const [otherParticipantId, gigId] = conversationId.split('-');

        if (!otherParticipantId || !gigId) {
            return res.status(400).json({ message: 'Invalid conversation ID format.' });
        }

        const queryOptions = {
            $or: [
                { sender: userId, recipient: otherParticipantId },
                { sender: otherParticipantId, recipient: userId }
            ]
        };
        
        if (gigId !== 'no-gig') {
            queryOptions.gig = gigId;
        } else {
            queryOptions.gig = null; // Or handle as per your data structure if gig can be absent
        }

        const messages = await Message.find(queryOptions)
            .populate('sender', 'firstName lastName profilePictureUrl')
            .populate('recipient', 'firstName lastName profilePictureUrl')
            .sort({ createdAt: 'asc' });

        res.json(messages);
    } catch (error) {
        console.error('Error fetching messages for conversation:', error);
        res.status(500).json({ message: 'Server error while fetching messages.' });
    }
});

// PATCH /api/messages/conversations/:conversationId/read - Mark messages in a conversation as read
router.patch('/conversations/:conversationId/read', auth, async (req, res) => {
    try {
        const userId = req.user._id;
        const { conversationId } = req.params;
        const [otherParticipantId, gigId] = conversationId.split('-');

        if (!otherParticipantId || !gigId) {
            return res.status(400).json({ message: 'Invalid conversation ID format for marking read.' });
        }

        const updateQuery = {
            recipient: userId,
            sender: otherParticipantId,
            read: false
        };

        if (gigId !== 'no-gig') {
            updateQuery.gig = gigId;
        } else {
            updateQuery.gig = null;
        }

        await Message.updateMany(updateQuery, { $set: { read: true } });

        res.json({ message: 'Messages marked as read.' });
    } catch (error) {
        console.error('Error marking messages as read:', error);
        res.status(500).json({ message: 'Server error while marking messages as read.' });
    }
});

module.exports = router;
