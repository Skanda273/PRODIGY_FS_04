const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // allow all for prototyping
        methods: ["GET", "POST"]
    },
    maxHttpBufferSize: 1e8 // Allow up to 100 MB payload for files
});

app.use(cors());
app.use(express.json());

// Store application state in-memory
const state = {
    users: {},     // username -> { password, socketId, isOnline, lastSeen, profileData }
    rooms: {
        'General Discussion': { type: 'room', messages: [] },
        'Design Team': { type: 'room', messages: [] }
    },
    privateChats: {} // chatKey -> { messages: [] }
};

// Map socketId -> username for quick lookup
const socketToUser = {};

// Auth Endpoints to simulate REST before WebSocket connection
app.post('/api/register', (req, res) => {
    const { username, email, password } = req.body;
    if (state.users[username]) {
        return res.status(400).json({ error: 'Username already exists' });
    }
    state.users[username] = {
        username,
        email,
        password, // In a real app, hash this!
        isOnline: false,
        lastSeen: new Date().toISOString(),
        profileData: { status: 'New member' }
    };
    res.json({ success: true, username });
});

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const user = state.users[username];
    if (!user || user.password !== password) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }
    res.json({ success: true, username });
});

app.get('/api/state', (req, res) => {
    // Return safe users list and rooms (no passwords)
    const safeUsers = Object.keys(state.users).map(u => ({
        username: state.users[u].username,
        isOnline: state.users[u].isOnline,
        lastSeen: state.users[u].lastSeen
    }));
    const rooms = Object.keys(state.rooms);
    res.json({ users: safeUsers, rooms });
});

// Get chat key to uniquely identify private chats between two users
function getPrivateChatKey(user1, user2) {
    return [user1, user2].sort().join('-');
}

io.on('connection', (socket) => {
    console.log('New connection:', socket.id);

    // Event: Identity establishment after connection
    socket.on('identify', (username) => {
        if (state.users[username]) {
            socketToUser[socket.id] = username;
            state.users[username].isOnline = true;
            state.users[username].socketId = socket.id;

            // Broadcast presence update
            io.emit('user_presence', { username, isOnline: true });

            // Join user to all rooms they theoretically might care about
            // or we just rely on direct broadcasting to groups
            Object.keys(state.rooms).forEach(room => socket.join(room));

            // Join user-specific private room for DMs
            socket.join(`user_root_${username}`);
        }
    });

    // Event: Request Chat History
    socket.on('request_history', ({ target, isRoom }) => {
        const username = socketToUser[socket.id];
        let history = [];
        if (isRoom) {
            history = state.rooms[target] ? state.rooms[target].messages : [];
        } else {
            const chatKey = getPrivateChatKey(username, target);
            history = state.privateChats[chatKey] ? state.privateChats[chatKey].messages : [];
        }
        socket.emit('chat_history', { target, messages: history });
    });

    // Event: Send Message
    socket.on('send_message', ({ target, isRoom, message, file }) => {
        const username = socketToUser[socket.id];
        if (!username) return;

        const msgObj = {
            id: Date.now() + Math.random(),
            sender: username,
            text: message,
            file: file, // { name, type, size, data (base64) }
            timestamp: new Date().toISOString()
        };

        if (isRoom) {
            if (!state.rooms[target]) state.rooms[target] = { type: 'room', messages: [] };
            state.rooms[target].messages.push(msgObj);
            io.to(target).emit('new_message', { target, isRoom: true, message: msgObj });
        } else {
            const chatKey = getPrivateChatKey(username, target);
            if (!state.privateChats[chatKey]) state.privateChats[chatKey] = { messages: [] };
            state.privateChats[chatKey].messages.push(msgObj);

            // Send to target user and the sender
            io.to(`user_root_${target}`).emit('new_message', { target: username, isRoom: false, message: msgObj });
            socket.emit('new_message', { target, isRoom: false, message: msgObj }); // Emit back to self
        }
    });

    // Event: Typing indicator
    socket.on('typing', ({ target, isRoom }) => {
        const username = socketToUser[socket.id];
        if (isRoom) {
            socket.to(target).emit('typing', { username, target, isRoom });
        } else {
            socket.to(`user_root_${target}`).emit('typing', { username, target, isRoom });
        }
    });

    // Disconnect handling
    socket.on('disconnect', () => {
        const username = socketToUser[socket.id];
        if (username && state.users[username]) {
            state.users[username].isOnline = false;
            state.users[username].lastSeen = new Date().toISOString();
            delete state.users[username].socketId;
            delete socketToUser[socket.id];

            io.emit('user_presence', { username, isOnline: false, lastSeen: state.users[username].lastSeen });
        }
    });
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Socket.io Chat server running on http://localhost:${PORT}`);
});
