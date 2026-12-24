import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { getCsrfToken } from '../csrf'

function Dashboard({ setUser, user }) {
    const navigate = useNavigate()
    const [complaints, setComplaints] = useState([])
    const [message, setMessage] = useState('')

    useEffect(() => {
        const fetchComplaints = async () => {
            if (!user) {
                setMessage('Please login again.')
                return
            }

            try {
                const response = await fetch(
                    `https://campusconnect-backend-zl93.onrender.com/my-complaints/${user.id}`,
                    {
                        credentials: 'include'
                    }
                )

                const data = await response.json()

                if (response.ok) {
                    setComplaints(data.complaints)
                } else {
                    setMessage('Unable to load complaints.')
                }
            } catch {
                setMessage('Unable to connect to server.')
            }
        }

        fetchComplaints()
    }, [user])

    const handleDelete = async (complaintId) => {
        if (!window.confirm('Are you sure you want to delete this complaint?')) {
            return
        }

        try {
            const csrfToken = await getCsrfToken()

            const response = await fetch(
                `https://campusconnect-backend-zl93.onrender.com/complaints/${complaintId}`,
                {
                    method: 'DELETE',
                    credentials: 'include',
                    headers: {
                        'X-CSRFToken': csrfToken
                    }
                }
            )

            const data = await response.json()

            if (response.ok) {
                setComplaints(prev =>
                    prev.filter(complaint => complaint.id !== complaintId)
                )
                setMessage('Complaint deleted successfully!')
            } else {
                setMessage(data.error || 'Unable to delete complaint.')
            }

        } catch {
            setMessage('Unable to connect to server.')
        }
    }

    const handleLogout = async () => {
        try {
            const csrfToken = await getCsrfToken()

            await fetch('https://campusconnect-backend-zl93.onrender.com/logout', {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'X-CSRFToken': csrfToken
                }
            })
        }
        catch {
            console.log('Unable to connect to logout server.')
        } finally {
            setUser(null)
            sessionStorage.removeItem('user')
            navigate('/login')
        }
    }

    return (
        <div className="dashboard-page">

            <nav className="dashboard-navbar">
                <h2>CampusConnect</h2>

                <div>
                    <span>Student Portal</span>
                    <button onClick={handleLogout}>
                        Logout
                    </button>
                </div>
            </nav>


            <div className="dashboard-content">

                <div className="dashboard-welcome">
                    <div>
                        <span className="dashboard-eyebrow">STUDENT PORTAL</span>
                        <h1>Welcome, {user?.full_name}!</h1>
                        <p>Manage your campus complaints and stay updated.</p>
                    </div>

                    <div className="dashboard-actions">
                        <button
                            className="dashboard-button"
                            onClick={() => navigate('/complaint')}
                        >
                            + Submit New Complaint
                        </button>

                        <button
                            className="dashboard-button profile-button"
                            onClick={() => navigate('/profile')}
                        >
                            My Profile
                        </button>
                    </div>
                </div>

                <div className="complaints-section">
                    <h2>My Complaints</h2>

                    {message && <p>{message}</p>}

                    {complaints.length === 0 ? (
                        <p>No complaints submitted yet.</p>
                    ) : (
                        complaints.map((complaint) => (
                            <div className="complaint-card" key={complaint.id}>
                                <h3 className="student-complaint-category">
                                    <span className="student-category-icon">📋</span>
                                    {complaint.category}
                                </h3>
                                <p className="student-complaint-description">
                                    {complaint.description}
                                </p>
                                {complaint.image_path && (
                                    <img
                                        src={`https://campusconnect-backend-zl93.onrender.com/uploads/${complaint.image_path}`}
                                        alt="Complaint"
                                        className="student-complaint-image"
                                    />
                                )}

                                {complaint.status === 'Pending' && (
                                    <button
                                        className="dashboard-button"
                                        onClick={() => handleDelete(complaint.id)}
                                    >
                                        Delete Complaint
                                    </button>
                                )}

                                <div className="student-status-row">
                                    <strong>Status:</strong>
                                    <span className={`complaint-status ${complaint.status === 'Pending'
                                        ? 'status-pending'
                                        : complaint.status === 'In Progress'
                                            ? 'status-progress'
                                            : 'status-resolved'
                                        }`}>
                                        {complaint.status}
                                    </span>
                                </div>
                                <p className="student-complaint-meta">
                                    <strong>Submitted:</strong>{" "}
                                    {new Date(complaint.created_at).toLocaleString("en-IN", {
                                        timeZone: "Asia/Kolkata",
                                        day: "2-digit",
                                        month: "short",
                                        year: "numeric",
                                        hour: "2-digit",
                                        minute: "2-digit",
                                        hour12: true
                                    })}
                                </p>
                            </div>
                        ))
                    )}
                </div>
            </div>

        </div>
    )
}

export default Dashboard