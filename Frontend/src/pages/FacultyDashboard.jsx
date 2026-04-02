import React, { useState, useEffect } from 'react';
import { LayoutDashboard, GraduationCap, UserPlus, LogOut, FileText, Trash2, Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Tesseract from 'tesseract.js';
import { useCopilotAction, useCopilotReadable } from '@copilotkit/react-core';
import { CopilotPopup } from '@copilotkit/react-ui';
import './FacultyDashboard.css';

const FacultyDashboard = () => {
    const [activeTab, setActiveTab] = useState('dashboard');
    const navigate = useNavigate();

    const [students, setStudents] = useState([]);
    const [loadingStudents, setLoadingStudents] = useState(true);
    const [newStudent, setNewStudent] = useState({ name: '', roll: '', username: '', password: '' });

    useCopilotAction({
        name: "switchTab",
        description: "Switches the currently active view/tab on the faculty dashboard.",
        parameters: [
            {
                name: "tabId",
                type: "string",
                description: "The ID of the tab to switch to (e.g., dashboard, students, add-student)."
            }
        ],
        handler: ({ tabId }) => {
            setActiveTab(tabId);
        }
    });

    const [showResultModal, setShowResultModal] = useState(false);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [semester, setSemester] = useState('');
    const [subjects, setSubjects] = useState([
        { courseCode: '', courseName: '', grade: '', result: '' }
    ]);

    useCopilotReadable({
        description: "The list of students currently enrolled and managed by the faculty.",
        value: students
    });

    useCopilotReadable({
        description: "The current tab or view the faculty member is looking at.",
        value: activeTab
    });

    useCopilotReadable({
        description: "The student currently selected for result entry, if any.",
        value: selectedStudent
    });

    useCopilotReadable({
        description: "The current set of subject results being edited or extracted in the modal.",
        value: subjects
    });

    useCopilotAction({
        name: "fillSubjectResults",
        description: "Fills the faculty subject results form dynamically. It automatically maps the number of rows to the extracted subjects.",
        parameters: [
            {
                name: "subjects",
                type: "object[]",
                description: "Array of extracted subjects with courseCode, courseName, grade, and result.",
                attributes: [
                    { name: "courseCode", type: "string" },
                    { name: "courseName", type: "string" },
                    { name: "grade", type: "string" },
                    { name: "result", type: "string" }
                ]
            }
        ],
        handler: ({ subjects }) => {
            if (subjects && subjects.length > 0) {
                const autoMapped = subjects.map(s => ({
                    ...s,
                    result: (s.grade && s.grade.toUpperCase() === 'U') ? 'F' : 'P'
                }));
                setSubjects(autoMapped);
                alert("Successfully filled " + subjects.length + " courses from the image! Result automapped based on Grades.");
            }
        }
    });

    const [isExtracting, setIsExtracting] = useState(false);
    const [dragActive, setDragActive] = useState(false);

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const handleDrop = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            processImage(e.dataTransfer.files[0]);
        }
    };

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            processImage(e.target.files[0]);
        }
    };

    const processImage = async (file) => {
        setIsExtracting(true);
        try {
            const result = await Tesseract.recognize(file, 'eng');
            const text = result.data?.text || '';
            
            const lines = text.split('\n').map(l => l.trim()).filter(l => l);
            let extSem = semester;
            const newSubjects = [];

            lines.forEach(line => {
                const semMatch = line.match(/(?:semester|sem)[\s:-]*([0-9]+)/i);
                if (semMatch) extSem = semMatch[1];

                // Loosely find a course code (e.g., 231ITV11, CS101, IT202, etc. at least 5 chars with numbers/letters)
                const codeMatch = line.match(/\b([A-Z]+[0-9]+[A-Z0-9]*|[0-9]+[A-Z]+[A-Z0-9]*)\b/i);
                
                if (codeMatch) {
                    const code = codeMatch[0].toUpperCase();
                    let remaining = line.replace(codeMatch[0], '').trim();
                    
                    const gradeMatch = remaining.match(/\b(O|A\+|A|B\+|B|C|U)\b/i);
                    let grade = gradeMatch ? gradeMatch[0].toUpperCase() : '';
                    if (grade === 'A+') grade = 'A+';
                    if (grade === 'B+') grade = 'B+';
                    if (gradeMatch) remaining = remaining.replace(gradeMatch[0], '').trim();
                    
                    const resultMatch = remaining.match(/\b(P|F|PASS|FAIL)\b/i);
                    let result = resultMatch ? resultMatch[0].toUpperCase() : '';
                    if (result === 'PASS') result = 'P';
                    if (result === 'FAIL') result = 'F';
                    if (resultMatch) remaining = remaining.replace(resultMatch[0], '').trim();
                    
                    if (!result && grade) {
                        result = (['O', 'A+', 'A', 'B+', 'B', 'C'].includes(grade)) ? 'P' : 'F';
                    }

                    const courseName = remaining.replace(/[^A-Za-z\s]/g, '').trim().replace(/\s+/g, ' ') || 'Unknown Course';

                    // Only push if it has at least some extracted data beyond just the code
                    if (code.length >= 4 && (courseName !== 'Unknown Course' || grade || result)) {
                        newSubjects.push({ 
                            courseCode: code, 
                            courseName: courseName, 
                            grade: grade || 'O',
                            result: result || 'P'
                        });
                    }
                }
            });

            if (extSem) setSemester(extSem);
            if (newSubjects.length > 0) {
                 setSubjects(newSubjects);
            } else {
                 alert("Could not confidently extract subject details from the screenshot. Please enter them manually.");
            }
        } catch (error) {
            console.error(error);
            alert("Error extracting data from image.");
        }
        setIsExtracting(false);
    };

    // Fetch students from MongoDB on mount
    useEffect(() => {
        fetchStudents();
    }, []);

    const fetchStudents = async () => {
        setLoadingStudents(true);
        try {
            const res = await fetch('http://localhost:5000/api/students');
            const data = await res.json();
            setStudents(data);
        } catch {
            alert('Could not fetch students.');
        } finally {
            setLoadingStudents(false);
        }
    };

    const handleLogout = () => navigate('/');

    const handleDeleteStudent = async (id) => {
        if (!window.confirm('Are you sure you want to delete this student?')) return;
        try {
            const res = await fetch(`http://localhost:5000/api/students/${id}`, {
                method: 'DELETE'
            });
            if (res.ok) {
                fetchStudents();
            }
        } catch {
            alert('Error deleting student.');
        }
    };

    const handleAddStudent = async (e) => {
        e.preventDefault();
        const { name, roll, username, password } = newStudent;
        if (!name || !roll || !username || !password) {
            alert('Please fill all fields');
            return;
        }
        try {
            const newStudentRecord = { name, roll, username, password, department: 'IT' };
            const res = await fetch('http://localhost:5000/api/students', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newStudentRecord)
            });
            
            if (res.ok) {
                alert('Student Added Successfully!');
                setNewStudent({ name: '', roll: '', username: '', password: '' });
                setActiveTab('students');
                fetchStudents();
            }
        } catch {
            alert('Error while adding student.');
        }
    };

    const openResultModal = (student) => {
        setSelectedStudent(student);
        setShowResultModal(true);
        setSemester('');
        setSubjects([{ courseCode: '', courseName: '', grade: '', result: '' }]);
    };

    const handleSubjectChange = (index, field, value) => {
        const updated = [...subjects];
        updated[index][field] = value;
        
        // Automatic update: If grade is U, set Result to F; Else set to P
        if(field === 'grade') {
            const grade = value.toUpperCase().trim();
            if(grade === 'U') {
                updated[index]['result'] = 'F';
            } else if(grade !== '') {
                updated[index]['result'] = 'P';
            }
        }
        
        setSubjects(updated);
    };

    const addSubjectRow = () => setSubjects([...subjects, { courseCode: '', courseName: '', grade: '', result: '' }]);
    const removeSubjectRow = (index) => setSubjects(subjects.filter((_, i) => i !== index));

    const handleResultSubmit = async (e) => {
        e.preventDefault();
        if (!semester) { alert('Please enter semester'); return; }

        try {
            const newResult = {
                student_id: selectedStudent.id, 
                semester: semester,
                subjects: subjects
            };
            
            const res = await fetch('http://localhost:5000/api/results', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newResult)
            });

            if (res.ok) {
                alert(`Results added successfully for ${selectedStudent.name}`);
                setShowResultModal(false);
            }
        } catch {
            alert('Error saving results.');
        }
    };

    const menuItems = [
        { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
        { id: 'students', label: 'Manage Results', icon: <GraduationCap size={20} /> },
        { id: 'add-student', label: 'Add Student', icon: <UserPlus size={20} /> },
    ];

    return (
        <div className="faculty-container">
            <CopilotPopup 
              instructions={`You are a highly efficient Intelligent Result Management Assistant for Faculty members. Your core responsibilities are to extract structured data from academic screenshots and assist with all result-related tasks. When processing images: 1. Extract Semester (if available). 2. For each subject: Course Code, Course Name, Grade, and Result Status (Pass/Fail). When asked about anything related to Result Management: Provide guidance on student enrollment, credit allocation, or grade recording. Always assist in a helpful, concise, and professional manner. For Image Extraction, return ONLY valid JSON: {"semester": "05", "subjects": [{"courseCode": "23ITV11", "courseName": "Data Structures", "grade": "A", "result": "PASS"}]} mapping directly to the fillSubjectResults action.`} 
              labels={{
                title: "Faculty Result Assistant",
                initial: "Hello Faculty Member! I am your AI assistant for managing student results. Drag & drop a screenshot to extract grades instantly, or ask me any question regarding the Result Management System."
              }}
            />
            {/* Sidebar */}
            <aside className="faculty-sidebar glass">
                <div className="sidebar-header">
                    <h2>Faculty Result Portal</h2>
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
            <main className="faculty-content">
                <header className="content-header glass">
                    <h1>{menuItems.find(i => i.id === activeTab)?.label}</h1>
                    <div className="user-profile">
                        <span>Faculty Member</span>
                        <div className="avatar">F</div>
                    </div>
                </header>

                <div className="content-body">
                    {activeTab === 'dashboard' && (
                        <div className="dashboard-view animate-fade-in">
                            <div className="stats-grid">
                                <div className="stat-card glass">
                                    <h3>Assigned Students</h3>
                                    <p className="stat-number">{students.length}</p>
                                </div>
                                <div className="stat-card glass">
                                    <h3>Results Published</h3>
                                    <p className="stat-number">4</p>
                                </div>
                                <div className="stat-card glass">
                                    <h3>Pending Re-evaluations</h3>
                                    <p className="stat-number">12</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'students' && (
                        <div className="students-view animate-fade-in">
                            <div className="list-container glass">
                                <h3>Enrolled Students</h3>
                                {loadingStudents ? (
                                    <p className="no-data">Loading students...</p>
                                ) : (
                                    <div className="student-list">
                                        {students.map((student) => (
                                            <div key={student.id} className="student-list-item">
                                                <div className="left-section">
                                                    <button
                                                        className="delete-btn"
                                                        onClick={() => handleDeleteStudent(student.id)}
                                                        title="Delete Student"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                    <div className="student-info">
                                                        <span className="student-name">{student.name}</span>
                                                        <div className="student-details" style={{ display: 'flex', gap: '10px', fontSize: '0.85rem', color: '#8892b0', marginTop: '4px' }}>
                                                            <span>Roll: {student.roll}</span>
                                                            <span>•</span>
                                                            <span>User: {student.username}</span>
                                                            <span>•</span>
                                                            <span>Pass: {student.password}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <button className="add-result-btn" onClick={() => openResultModal(student)}>
                                                    <FileText size={16} /> Add Result
                                                </button>
                                            </div>
                                        ))}
                                        {students.length === 0 && <p className="no-data">No students enrolled yet.</p>}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'add-student' && (
                        <div className="add-student-view animate-fade-in">
                            <div className="form-container glass">
                                <h3>Register New Student</h3>
                                <form className="student-form" onSubmit={handleAddStudent}>
                                    <div className="form-group">
                                        <label>Full Name</label>
                                        <input type="text" placeholder="Enter student name"
                                            value={newStudent.name}
                                            onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })} required />
                                    </div>
                                    <div className="form-group">
                                        <label>Roll Number</label>
                                        <input type="text" placeholder="Enter roll number"
                                            value={newStudent.roll}
                                            onChange={(e) => setNewStudent({ ...newStudent, roll: e.target.value })} required />
                                    </div>
                                    <div className="form-group">
                                        <label>Student Username</label>
                                        <input type="text" placeholder="Enter login username"
                                            value={newStudent.username}
                                            onChange={(e) => setNewStudent({ ...newStudent, username: e.target.value })} required />
                                    </div>
                                    <div className="form-group">
                                        <label>Student Password</label>
                                        <input type="text" placeholder="Enter login password"
                                            value={newStudent.password}
                                            onChange={(e) => setNewStudent({ ...newStudent, password: e.target.value })} required />
                                    </div>
                                    <div className="form-group">
                                        <label>Department</label>
                                        <input type="text" value="IT" readOnly />
                                    </div>
                                    <button className="submit-btn" type="submit">
                                        <UserPlus size={18} /> Register Student
                                    </button>
                                </form>
                            </div>
                        </div>
                    )}
                </div>

                {/* Result Modal */}
                {showResultModal && (
                    <div className="modal-overlay animate-fade-in">
                        <div className="modal-content glass large-modal">
                            <div className="modal-header">
                                <h3>Add Result for {selectedStudent?.name}</h3>
                                <button className="close-btn" onClick={() => setShowResultModal(false)}>×</button>
                            </div>
                            <div 
                                className={`upload-zone glass-panel ${dragActive ? 'drag-active' : ''}`}
                                onDragEnter={handleDrag}
                                onDragLeave={handleDrag}
                                onDragOver={handleDrag}
                                onDrop={handleDrop}
                                style={{
                                    padding: '20px', textAlign: 'center', border: dragActive ? '2px dashed #64ffda' : '2px dashed #8892b0',
                                    borderRadius: '10px', marginBottom: '20px', cursor: 'pointer',
                                    transition: 'all 0.3s', backgroundColor: dragActive ? 'rgba(100, 255, 218, 0.1)' : 'transparent'
                                }}
                            >
                                <input type="file" id="file-upload" style={{ display: 'none' }} onChange={handleFileChange} accept="image/*" />
                                <label htmlFor="file-upload" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', margin: 0 }}>
                                    <Upload size={32} color={isExtracting ? "#8892b0" : "#64ffda"} />
                                    {isExtracting ? (
                                        <p style={{ color: '#64ffda', fontWeight: 'bold', margin: 0 }}>Extracting text with AI... Please wait</p>
                                    ) : (
                                        <p style={{ margin: 0, color: '#ccd6f6' }}>Drag & Drop a Result Screenshot Here<br/>or <span style={{ color: '#64ffda' }}>Click to Browse</span></p>
                                    )}
                                </label>
                            </div>
                            <form onSubmit={handleResultSubmit} className="result-form">
                                <div className="form-group semester-group">
                                    <label>Semester</label>
                                    <input type="text" placeholder="e.g. 05"
                                        value={semester}
                                        onChange={(e) => setSemester(e.target.value)}
                                        required className="semester-input" />
                                </div>

                                <div className="subjects-container">
                                    <h4>Subjects</h4>
                                    {subjects.map((subject, index) => (
                                        <div key={index} className="subject-row glass-panel">
                                            <div className="form-row">
                                                <div className="form-group">
                                                    <label>Code</label>
                                                    <input type="text" placeholder="231ITV11"
                                                        value={subject.courseCode}
                                                        onChange={(e) => handleSubjectChange(index, 'courseCode', e.target.value)} required />
                                                </div>
                                                <div className="form-group flex-2">
                                                    <label>Course Name</label>
                                                    <input type="text" placeholder="Course Name"
                                                        value={subject.courseName}
                                                        onChange={(e) => handleSubjectChange(index, 'courseName', e.target.value)} required />
                                                </div>
                                            </div>
                                            <div className="form-row">
                                                <div className="form-group">
                                                    <label>Grade</label>
                                                    <select value={subject.grade}
                                                        onChange={(e) => handleSubjectChange(index, 'grade', e.target.value)} required>
                                                        <option value="">Sel</option>
                                                        <option value="O">O</option>
                                                        <option value="A+">A+</option>
                                                        <option value="A">A</option>
                                                        <option value="B+">B+</option>
                                                        <option value="B">B</option>
                                                        <option value="C">C</option>
                                                        <option value="U">U</option>
                                                    </select>
                                                </div>
                                                <div className="form-group">
                                                    <label>Result</label>
                                                    <select value={subject.result}
                                                        onChange={(e) => handleSubjectChange(index, 'result', e.target.value)} required>
                                                        <option value="">Sel</option>
                                                        <option value="P">P</option>
                                                        <option value="F">F</option>
                                                    </select>
                                                </div>
                                                <div className="form-group delete-action">
                                                    {subjects.length > 1 && (
                                                        <button type="button" className="remove-row-btn" onClick={() => removeSubjectRow(index)}>
                                                            <Trash2 size={18} />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    <button type="button" className="add-row-btn" onClick={addSubjectRow}>+ Add Subject</button>
                                </div>

                                <button type="submit" className="submit-btn full-width">Save Results</button>
                            </form>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default FacultyDashboard;
