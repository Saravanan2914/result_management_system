import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Users, GraduationCap, TrendingUp, LogOut, Plus, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { CopilotPopup } from "@copilotkit/react-ui";
import { useCopilotReadable, useCopilotAction } from "@copilotkit/react-core";
import './AdminDashboard.css';

const AdminDashboard = () => {
    const [activeTab, setActiveTab] = useState('dashboard');
    const navigate = useNavigate();

    const [facultyList, setFacultyList] = useState([]);
    const [newFaculty, setNewFaculty] = useState({ name: '', username: '', password: '' });

    useCopilotAction({
        name: "switchTab",
        description: "Switches the currently active view/tab on the admin dashboard.",
        parameters: [
            {
                name: "tabId",
                type: "string",
                description: "The ID of the tab to switch to (e.g., dashboard, faculty, students, progress)."
            }
        ],
        handler: ({ tabId }) => {
            setActiveTab(tabId);
        }
    });

    useCopilotReadable({
        description: "The list of departments faculty members currently in the system.",
        value: facultyList
    });

    useCopilotReadable({
        description: "The current view the admin is looking at (e.g., dashboard, faculty, students).",
        value: activeTab
    });

    useEffect(() => {
        fetchFaculty();
    }, []);

    const fetchFaculty = async () => {
        try {
            const res = await fetch('http://localhost:5000/api/faculty');
            const data = await res.json();
            setFacultyList(data);
        } catch (err) {
            console.error("Error fetching faculty: ", err);
        }
    };

    const handleAddFaculty = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch('http://localhost:5000/api/faculty', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newFaculty)
            });
            if (res.ok) {
                setNewFaculty({ name: '', username: '', password: '' });
                fetchFaculty();
                alert('Faculty Added Successfully!');
            }
        } catch (err) {
            console.error("Error adding faculty: ", err);
        }
    };

    const handleDeleteFaculty = async (id) => {
        try {
            const res = await fetch(`http://localhost:5000/api/faculty/${id}`, {
                method: 'DELETE'
            });
            if (res.ok) {
                fetchFaculty();
            }
        } catch (err) {
            console.error("Error deleting faculty: ", err);
        }
    };

    const handleLogout = () => {
        navigate('/');
    };

    const menuItems = [
        { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
        { id: 'faculty', label: 'Manage Faculty', icon: <Users size={20} /> },
        { id: 'students', label: 'Manage Students', icon: <GraduationCap size={20} /> },
        { id: 'progress', label: 'Result Analytics', icon: <TrendingUp size={20} /> },
    ];

    return (
        <div className="admin-container">
            <CopilotPopup 
              instructions={"You are a highly intelligent Personal Assistant specialized in the Result Management System. Your goal is to aid the Admin in managing the entire academic infrastructure. You can help with: 1. Overseeing and managing Faculty accounts. 2. Explaining system analytics and Result Progress. 3. Providing guidance on administrative tasks. Always be professional, helpful, and focused on result-oriented management."} 
              labels={{
                title: "Admin Strategy Assistant",
                initial: "Welcome, Admin. I am here to help you optimize the Result Management System. How can I assist with your administrative or faculty oversight today?"
              }}
            />
            {/* Sidebar */}
            <aside className="admin-sidebar glass">
                <div className="sidebar-header">
                    <h2>Admin Result Portal</h2>
                </div>

                <nav className="sidebar-nav">
                    {menuItems.map((item) => (
                        <button
                            key={item.id}
                            className={`sidebar-item ${activeTab === item.id ? 'active' : ''}`}
                            onClick={() => setActiveTab(item.id)}
                        >
                            {item.icon}
                            <span>{item.label}</span>
                        </button>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    <button className="sidebar-item logout" onClick={handleLogout}>
                        <LogOut size={20} />
                        <span>Logout</span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="admin-content">
                <header className="content-header glass">
                    <h1>{menuItems.find(i => i.id === activeTab)?.label}</h1>
                    <div className="user-profile">
                        <span>Admin User</span>
                        <div className="avatar">A</div>
                    </div>
                </header>

                <div className="content-body">
                    {activeTab === 'dashboard' && (
                        <div className="dashboard-view animate-fade-in">
                            <div className="stats-grid">
                                <div className="stat-card glass">
                                    <h3>Total Students</h3>
                                    <p className="stat-number">450</p>
                                </div>
                                <div className="stat-card glass">
                                    <h3>Results Declared</h3>
                                    <p className="stat-number">1,240</p>
                                </div>
                                <div className="stat-card glass">
                                    <h3>Overall Pass %</h3>
                                    <p className="stat-number">89%</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'faculty' && (
                        <div className="faculty-view animate-fade-in">
                            <div className="form-container glass" style={{ marginBottom: '30px' }}>
                                <h3>Register New Faculty</h3>
                                <form className="student-form" onSubmit={handleAddFaculty}>
                                    <div className="form-group">
                                        <label>Full Name</label>
                                        <input type="text" placeholder="Enter faculty name"
                                            value={newFaculty.name}
                                            onChange={(e) => setNewFaculty({ ...newFaculty, name: e.target.value })} required />
                                    </div>
                                    <div className="form-group">
                                        <label>Faculty Username</label>
                                        <input type="text" placeholder="Enter login username"
                                            value={newFaculty.username}
                                            onChange={(e) => setNewFaculty({ ...newFaculty, username: e.target.value })} required />
                                    </div>
                                    <div className="form-group">
                                        <label>Faculty Password</label>
                                        <input type="password" placeholder="Enter login password"
                                            value={newFaculty.password}
                                            onChange={(e) => setNewFaculty({ ...newFaculty, password: e.target.value })} required />
                                    </div>
                                    <div className="form-group">
                                        <label>Role</label>
                                        <input type="text" value="System Faculty" readOnly />
                                    </div>
                                    <button className="submit-btn" type="submit" style={{background: 'var(--color-primary)', color: '#000', padding: '12px', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px'}}>
                                        <Plus size={18} /> Register Faculty
                                    </button>
                                </form>
                            </div>
                            
                            <div className="list-container glass">
                                <h3 style={{marginBottom: '15px'}}>Faculty Members List</h3>
                                {facultyList.length === 0 ? <p style={{color: '#8892b0'}}>No faculty members added yet.</p> : (
                                    <div className="student-list" style={{display: 'flex', flexDirection: 'column', gap: '10px'}}>
                                        {facultyList.map(f => (
                                            <div key={f.id} className="student-list-item glass" style={{display: 'flex', justifyContent: 'space-between', padding: '15px', borderRadius: '8px', alignItems: 'center'}}>
                                                <div>
                                                    <span style={{fontWeight: 'bold', color: '#64ffda', fontSize: '1.1rem'}}>{f.name}</span>
                                                    <div style={{fontSize: '0.85rem', color: '#8892b0', marginTop: '5px'}}>Username: {f.username} | Pass: {f.password}</div>
                                                </div>
                                                <button onClick={() => handleDeleteFaculty(f.id)} style={{color: '#ff4d4d', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px'}}>
                                                    <Trash2 size={16} /> Remove
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'students' && (
                        <div className="students-view animate-fade-in">
                            <div className="list-container glass">
                                <h3>Student Details & Results</h3>
                                <p>All student records, including past semesters' results, will appear here.</p>
                                {/* Placeholder for list */}
                            </div>
                        </div>
                    )}

                    {activeTab === 'progress' && (
                        <div className="progress-view animate-fade-in">
                            <div className="list-container glass">
                                <h3>Overall Result Analytics</h3>
                                <p>Performance metrics and pass percentages across departments.</p>
                                {/* Placeholder */}
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default AdminDashboard;
