import React, { useState, useEffect, useContext, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { ToastContext } from '../App';
import { MessageSquare, Users, Settings, LogOut, Paperclip, Send, Search } from 'lucide-react';

const Dashboard = () => {
    const navigate = useNavigate();
    const { showToast } = useContext(ToastContext);

    const [socket, setSocket] = useState(null);
    const [currentUser, setCurrentUser] = useState('');
    const [activeChat, setActiveChat] = useState({ title: 'General Discussion', isRoom: true });

    const [rooms, setRooms] = useState(['General Discussion', 'Design Team']);
    const [users, setUsers] = useState([]);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [typingStatus, setTypingStatus] = useState('');

    const historyRef = useRef(null);
    let typingTimeout = useRef(null);

    // Initial auth
    useEffect(() => {
        const username = sessionStorage.getItem('username');
        if (!username) {
            navigate('/login');
            return;
        }
        setCurrentUser(username);

        // Fetch state initially
        fetch('http://localhost:3000/api/state')
            .then(res => res.json())
            .then(data => {
                const otherUsers = data.users.filter(u => u.username !== username);
                setUsers(otherUsers);
                setRooms(data.rooms);
            });

        const newSocket = io('http://localhost:3000');
        setSocket(newSocket);

        newSocket.on('connect', () => {
            newSocket.emit('identify', username);
            showToast('Connected', 'WebSocket Real-Time Established');
            newSocket.emit('request_history', { target: 'General Discussion', isRoom: true });
        });

        // Event listeners
        const handlePresence = (data) => {
            setUsers(prev => prev.map(u => u.username === data.username ? { ...u, isOnline: data.isOnline } : u));
        };
        const handleHistory = (data) => {
            setMessages(data.messages);
            scrollToBottom();
        };
        const handleNewMessage = (data) => {
            // Check if we are currently looking at this active chat
            setMessages((prev) => {
                // Determine if we should append
                const belongsToCurrentChat = (data.target === activeChat.title && data.isRoom === activeChat.isRoom) ||
                    (!data.isRoom && data.message.sender === activeChat.title);
                if (belongsToCurrentChat) {
                    return [...prev, data.message];
                } else if (!data.isRoom && data.message.sender !== username) {
                    showToast('New Direct Message', `From: ${data.message.sender}`);
                }
                return prev;
            });
            scrollToBottom();
        };

        const handleTyping = (data) => {
            if ((data.target === activeChat.title && data.isRoom === activeChat.isRoom) || (!data.isRoom && data.username === activeChat.title)) {
                setTypingStatus(`${data.username} is typing...`);
                clearTimeout(typingTimeout.current);
                typingTimeout.current = setTimeout(() => setTypingStatus(''), 2000);
            }
        };

        newSocket.on('user_presence', handlePresence);
        newSocket.on('chat_history', handleHistory);
        newSocket.on('new_message', handleNewMessage);
        newSocket.on('typing', handleTyping);

        return () => {
            newSocket.disconnect();
        };
    }, []);

    // Scroll chat on load or update
    const scrollToBottom = () => {
        setTimeout(() => {
            if (historyRef.current) {
                historyRef.current.scrollTop = historyRef.current.scrollHeight;
            }
        }, 50);
    };

    const handleSwitchChat = (title, isRoom) => {
        setActiveChat({ title, isRoom });
        if (socket) {
            socket.emit('request_history', { target: title, isRoom });
        }
    };

    const handleSend = () => {
        if (!input.trim() || !socket) return;
        socket.emit('send_message', {
            target: activeChat.title,
            isRoom: activeChat.isRoom,
            message: input
        });
        setInput('');
    };

    const getChatKey = (title, isRoom) => (isRoom ? `room-${title}` : `dm-${title}`);

    return (
        <div className="dashboard-layout">
            <aside className="sidebar">
                <div className="sidebar-header">
                    <div className="user-mini-profile">
                        <div className="avatar online">{currentUser[0]}</div>
                        <div className="user-info">
                            <h4>{currentUser}</h4>
                            <span className="status-text">Online</span>
                        </div>
                    </div>
                </div>

                <div className="sidebar-scrollable">
                    <div className="section-title">Chat Rooms</div>
                    {rooms.map(room => (
                        <div
                            key={getChatKey(room, true)}
                            className={`chat-item ${activeChat.title === room && activeChat.isRoom ? 'active' : ''}`}
                            onClick={() => handleSwitchChat(room, true)}
                        >
                            <div className="room-icon">#</div>
                            <div className="chat-item-details">
                                <h5>{room}</h5>
                            </div>
                        </div>
                    ))}

                    <div className="section-title" style={{ marginTop: '20px' }}>Direct Messages</div>
                    {users.map(u => (
                        <div
                            key={getChatKey(u.username, false)}
                            className={`chat-item ${activeChat.title === u.username && !activeChat.isRoom ? 'active' : ''}`}
                            onClick={() => handleSwitchChat(u.username, false)}
                        >
                            <div className={`avatar ${u.isOnline ? 'online' : 'offline'}`}>{u.username[0]}</div>
                            <div className="chat-item-details">
                                <h5>{u.username}</h5>
                            </div>
                        </div>
                    ))}
                </div>

                <div style={{ padding: '20px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                    <button onClick={() => { sessionStorage.clear(); navigate('/login'); }} className="btn-secondary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                        <LogOut size={16} /> Logout
                    </button>
                </div>
            </aside>

            <main className="chat-area">
                <div className="chat-header">
                    <div className="chat-title-info">
                        <h3>{activeChat.isRoom ? `# ${activeChat.title}` : activeChat.title}</h3>
                        <p>{activeChat.isRoom ? 'Public WebSockets Channel' : 'Secure Encrypted Direct Message'}</p>
                    </div>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <button className="icon-btn"><Search size={20} /></button>
                        <button className="icon-btn"><Users size={20} /></button>
                        <button className="icon-btn"><Settings size={20} /></button>
                    </div>
                </div>

                <div className="chat-history" ref={historyRef}>
                    <div className="date-divider"><span>Conversation Start</span></div>

                    {messages.map(msg => {
                        const isSent = msg.sender === currentUser;
                        const timeStr = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                        return (
                            <div key={msg.id} className={`message-wrapper ${isSent ? 'sent' : 'received'}`}>
                                {!isSent && <div className="avatar">{msg.sender[0]}</div>}
                                <div className="message-content">
                                    <div className="message-sender">{isSent ? 'You' : msg.sender} <span className="msg-time">{timeStr}</span></div>
                                    <div className="bubble">{msg.text}</div>
                                </div>
                            </div>
                        );
                    })}

                    {typingStatus && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--accent-secondary)', fontStyle: 'italic', marginBottom: '10px' }}>
                            {typingStatus}
                        </div>
                    )}
                </div>

                <div className="chat-input-area">
                    <button className="icon-btn" onClick={() => document.getElementById('file-upload').click()}>
                        <Paperclip size={20} />
                    </button>
                    <input type="file" id="file-upload" style={{ display: 'none' }} />
                    <input
                        type="text"
                        id="message-input"
                        placeholder="Type a secure message..."
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSend();
                            else if (socket && input.length % 5 === 0) socket.emit('typing', { target: activeChat.title, isRoom: activeChat.isRoom }); // Optimize typing emit
                        }}
                    />
                    <button className="icon-btn send-btn" onClick={handleSend} style={{ background: 'var(--accent-primary)', color: 'black' }}>
                        <Send size={18} />
                    </button>
                </div>
            </main>
        </div>
    );
};

export default Dashboard;
