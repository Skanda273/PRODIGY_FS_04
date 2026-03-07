import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ToastContext } from '../App';

const AuthPage = ({ type }) => {
    const isLogin = type === 'login';
    const navigate = useNavigate();
    const { showToast } = useContext(ToastContext);

    const [form, setForm] = useState({ username: '', email: '', password: '', confirm: '' });
    const [error, setError] = useState('');

    const calcStrength = () => {
        const pwd = form.password;
        if (!pwd) return { width: '0%', background: 'transparent' };
        if (pwd.length < 5) return { width: '33%', background: 'var(--danger)' };
        if (pwd.length < 8) return { width: '66%', background: '#feca57' };
        return { width: '100%', background: 'var(--success)' };
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!isLogin && form.password !== form.confirm) {
            return setError('Passwords do not match');
        }

        try {
            const res = await fetch(`http://localhost:3000/api/${isLogin ? 'login' : 'register'}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form)
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data.error || 'Authenication failed');
                return;
            }

            // In real app we store token. Here we store username logic
            sessionStorage.setItem('username', data.username);
            showToast('Success', isLogin ? `Welcome back ${data.username}` : 'Registered successfully');
            navigate('/dashboard');
        } catch (err) {
            setError('Could not connect to server.');
        }
    };

    return (
        <div className="auth-wrapper">
            <div className="auth-card">
                <div className="logo-center">NexusChat</div>
                <h2>{isLogin ? 'Welcome Back' : 'Create Account'}</h2>
                <p className="subtitle">
                    {isLogin ? 'Enter your credentials securely.' : 'Join the real-time communication platform.'}
                </p>

                <form onSubmit={handleSubmit}>
                    <div className="input-group">
                        <label>Username</label>
                        <input
                            type="text"
                            required
                            placeholder="johndoe12"
                            value={form.username}
                            onChange={(e) => setForm({ ...form, username: e.target.value })}
                        />
                    </div>

                    {!isLogin && (
                        <div className="input-group">
                            <label>Email Space</label>
                            <input
                                type="email"
                                required
                                placeholder="you@domain.com"
                                value={form.email}
                                onChange={(e) => setForm({ ...form, email: e.target.value })}
                            />
                        </div>
                    )}

                    <div className="input-group">
                        <label>Password</label>
                        <input
                            type="password"
                            required
                            placeholder="••••••••"
                            value={form.password}
                            onChange={(e) => setForm({ ...form, password: e.target.value })}
                        />
                        {!isLogin && (
                            <div className="password-strength">
                                <div className="strength-bar" style={calcStrength()}></div>
                            </div>
                        )}
                    </div>

                    {!isLogin && (
                        <div className="input-group">
                            <label>Confirm Password</label>
                            <input
                                type="password"
                                required
                                placeholder="••••••••"
                                value={form.confirm}
                                onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                            />
                        </div>
                    )}

                    {error && <span className="error-text">{error}</span>}

                    <div style={{ marginTop: '20px' }}>
                        <button type="submit" className="btn-primary">
                            {isLogin ? 'Secure Login' : 'Register Now'}
                        </button>
                    </div>
                </form>

                <div className="switch-auth">
                    {isLogin ? (
                        <span>New here? <Link to="/register">Create an account</Link></span>
                    ) : (
                        <span>Already registered? <Link to="/login">Login here</Link></span>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AuthPage;
