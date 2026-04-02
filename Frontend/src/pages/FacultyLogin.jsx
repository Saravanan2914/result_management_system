import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Lock, User } from 'lucide-react';
import './StudentLogin.css'; // Reusing StudentLogin CSS for layout
import '../components/Hero.css'; // For transition effects

const FacultyLogin = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const [isTransitioning, setIsTransitioning] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await fetch('http://localhost:5000/api/faculty/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            if (res.ok) {
                const faculty = await res.json();
                localStorage.setItem('current_faculty', JSON.stringify(faculty));
                setIsTransitioning(true);
                setTimeout(() => {
                    navigate('/faculty');
                }, 1000);
            } else {
                setError('Invalid username or password.');
            }
        } catch {
            setError('Error logging in.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="student-login-container">
            {/* Page Transition Overlay */}
            <div className={`page-transition-overlay ${isTransitioning ? 'active' : ''}`}>
                <div className="cyber-doors top-door"></div>
                <div className="cyber-doors bottom-door"></div>

                <div className="transition-content">
                    <div className="access-granted glitch-text" data-text="ACCESS GRANTED">
                        ACCESS GRANTED
                    </div>
                    <div className="loading-bar-container">
                        <div className="loading-bar"></div>
                    </div>
                </div>
            </div>
            
            <div className="bg-overlay"></div>
            <div className="tech-grid"></div>

            <button className="back-btn glass" onClick={() => navigate('/')}>
                ← Back to Home
            </button>

            <div className="login-box glass animate-fade-in">
                <div className="login-header">
                    <Shield size={48} className="header-icon" />
                    <h2>Faculty Portal Access</h2>
                    <p>Enter your credentials to continue</p>
                </div>

                {error && <div className="error-message">{error}</div>}

                <form onSubmit={handleLogin} className="login-form">
                    <div className="input-group">
                        <label>Username</label>
                        <div className="input-wrapper">
                            <User size={20} className="input-icon" />
                            <input
                                type="text"
                                placeholder="Enter Username (added by Admin)"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="input-group">
                        <label>Password</label>
                        <div className="input-wrapper">
                            <Lock size={20} className="input-icon" />
                            <input
                                type="password"
                                placeholder="Enter Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <button type="submit" className="cyber-btn main-login-btn" disabled={loading}>
                        <span className="cyber-btn-text">{loading ? 'Authenticating...' : 'Authenticate'}</span>
                    </button>
                    <div style={{marginTop:'15px', color:'#a0a0a0', fontSize:'0.85rem', textAlign:'center'}}>
                        Contact Admin if you don't have an account yet.
                    </div>
                </form>
            </div>
        </div>
    );
};

export default FacultyLogin;
