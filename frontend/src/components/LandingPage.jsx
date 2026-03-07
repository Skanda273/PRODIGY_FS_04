import React from 'react';
import { useNavigate } from 'react-router-dom';

const LandingPage = () => {
    const navigate = useNavigate();

    return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div className="slide-replica">
                <div className="slide-left">
                    <div className="stars-bg"></div>
                    <div className="slide-left-content">
                        <h1 className="task-title">Task-04</h1>
                        <h2 className="task-subtitle">Real-Time Chat Application</h2>
                    </div>
                </div>
                <div className="slide-right">
                    <div className="quote-mark">“</div>
                    <p className="slide-text main-text" style={{ zIndex: 2, position: 'relative' }}>
                        Develop a real-time chat application using WebSocket technology to enable instant messaging between users. Users should be able to create accounts, join chat rooms or initiate private conversations, and exchange text messages in real-time.
                    </p>
                    <p className="slide-text sub-text" style={{ zIndex: 2, position: 'relative' }}>
                        Optional Features: Chat history, Notifications, user presence indicators, and multimedia file sharing capabilities to enhance the chat experience.
                    </p>
                    <div className="hero-actions" style={{ marginTop: '30px', zIndex: 2, position: 'relative' }}>
                        <button
                            className="btn-primary"
                            style={{ background: '#0A1128', color: 'white', border: '1px solid white', width: 'auto', padding: '16px 32px' }}
                            onClick={() => navigate('/login')}
                        >
                            Enter Full-Stack App
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LandingPage;
