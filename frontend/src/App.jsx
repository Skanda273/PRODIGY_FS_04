import React, { useState, useEffect, createContext } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import LandingPage from './components/LandingPage';
import AuthPage from './components/AuthPage';
import Dashboard from './components/Dashboard';

// A simple global toast state
export const ToastContext = createContext();

function App() {
  const [toasts, setToasts] = useState([]);

  const showToast = (title, message) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      <Router>
        <div className="app-container">
          <div className="toast-container">
            {toasts.map((t) => (
              <div key={t.id} className="toast">
                <span className="toast-icon">🚀</span>
                <div>
                  <strong>{t.title}</strong>
                  <div style={{ fontSize: '0.8rem', marginTop: '2px' }}>{t.message}</div>
                </div>
              </div>
            ))}
          </div>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<AuthPage type="login" />} />
            <Route path="/register" element={<AuthPage type="register" />} />
            <Route path="/dashboard" element={<Dashboard />} />
          </Routes>
        </div>
      </Router>
    </ToastContext.Provider>
  );
}

export default App;
