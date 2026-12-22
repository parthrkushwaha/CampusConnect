import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCsrfToken } from '../csrf'
function AdminDashboard({ setUser, user }) {
    const navigate = useNavigate()
    const adminId = user.id
    const [complaints, setComplaints] = useState([])
    const [loading, setLoading] = useState(true)
    const [counts, setCounts] = useState({})
    const [filter, setFilter] = useState('All')
    const [search, setSearch] = useState('')
    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const complaintsResponse = await fetch(
                    `https://campusconnect-backend-zl93.onrender.com/admin/complaints/${adminId}`,
                    {
                        credentials: 'include'
                    }
                )

                const complaintsData = await complaintsResponse.json()

                if (complaintsResponse.ok) {
                    setComplaints(complaintsData.complaints)
                }

                const countsResponse = await fetch(
                    `https://campusconnect-backend-zl93.onrender.com/admin/dashboard/${adminId}`,
                    {
                        credentials: 'include'
                    }
                )

                const countsData = await countsResponse.json()

                if (countsResponse.ok) {
                    setCounts(countsData)
                }
            } catch {
                console.log('Unable to load admin dashboard.')
            } finally {
                setLoading(false)
            }
        }

        fetchDashboardData()
    }, [adminId])

    const handleStatusChange = async (complaintId, newStatus) => {
        try {
            const csrfToken = await getCsrfToken()
            const response = await fetch(
                `https://campusconnect-backend-zl93.onrender.com/admin/update-status/${complaintId}`,
                {
                    method: 'PUT',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRFToken': csrfToken
                    },
                    body: JSON.stringify({
                        status: newStatus
                    })
                }
            )

            const data = await response.json()

            if (response.ok) {
                setComplaints((prev) =>
                    prev.map((complaint) =>
                        complaint.id === complaintId
                            ? { ...complaint, status: newStatus }
                            : complaint
                    )
                )
                const countsResponse = await fetch(
                    `https://campusconnect-backend-zl93.onrender.com/admin/dashboard/${adminId}`
                )

                const countsData = await countsResponse.json()

                if (countsResponse.ok) {
                    setCounts(countsData)
                }
            } else {
                alert(data.error || 'Status update failed.')
            }
        } catch {
            alert('Unable to connect to server.')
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
        } catch {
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
                    <span>Admin Portal</span>
                    <button onClick={handleLogout}>
                        Logout
                    </button>
                </div>
            </nav>
            <div className="dashboard-content">

                <div className="admin-welcome">
                    <div>
                        <span className="admin-eyebrow">ADMINISTRATION PORTAL</span>
                        <h1>Welcome, Admin!</h1>
                        <p>
                            Manage student complaints, monitor campus issues
                            and track resolution progress.
                        </p>
                    </div>
                </div>


                <div className="stats-container">
                    <div className="stats-card">
                        <h3>Total Complaints</h3>
                        <h2>{counts.total_complaints || 0}</h2>
                    </div>

                    <div className="stats-card">
                        <h3>Pending</h3>
                        <h2>{counts.pending_complaints || 0}</h2>
                    </div>

                    <div className="stats-card">
                        <h3>In Progress</h3>
                        <h2>{counts.in_progress_complaints || 0}</h2>
                    </div>

                    <div className="stats-card">
                        <h3>Resolved</h3>
                        <h2>{counts.resolved_complaints || 0}</h2>
                    </div>
                </div>
                <h2 style={{ marginTop: '35px' }}>All Student Complaints</h2>
                <input
                    type="text"
                    className="search-box"
                    placeholder="Search by Student ID or Category..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                <div className="filter-buttons">
                    <button
                        className={filter === 'All' ? 'active' : ''}
                        onClick={() => setFilter('All')}
                    >
                        All
                    </button>

                    <button
                        className={filter === 'Pending' ? 'active' : ''}
                        onClick={() => setFilter('Pending')}
                    >
                        Pending
                    </button>

                    <button
                        className={filter === 'In Progress' ? 'active' : ''}
                        onClick={() => setFilter('In Progress')}
                    >
                        In Progress
                    </button>

                    <button
                        className={filter === 'Resolved' ? 'active' : ''}
                        onClick={() => setFilter('Resolved')}
                    >
                        Resolved
                    </button>
                </div>

                {loading ? (
                    <p>Loading complaints...</p>
                ) : complaints.length === 0 ? (
                    <p>No complaints found.</p>
                ) : (
                    complaints
                        .filter((complaint) => {
                            const matchesStatus =
                                filter === 'All' || complaint.status === filter

                            const searchText = search.toLowerCase()

                            const matchesSearch =
                                String(complaint.user_id).includes(searchText) ||
                                complaint.category.toLowerCase().includes(searchText)

                            return matchesStatus && matchesSearch
                        })
                        .map((complaint) => (

                            <div className="complaint-card" key={complaint.id}>
                                <h3 className="admin-complaint-category">
                                    <span className="category-icon">📋</span>
                                    {complaint.category}
                                </h3>
                                <p className="admin-complaint-description">
                                    {complaint.description}
                                </p>
                                {complaint.image_path && (
                                    <img
                                        src={`https://campusconnect-backend-zl93.onrender.com/uploads/${complaint.image_path}`}
                                        alt="Complaint"
                                        className="admin-complaint-image"
                                    />
                                )}
                                <p className="admin-complaint-meta">
                                    <strong>Student ID:</strong> {complaint.user_id}
                                </p>
                                <span className={`status-badge ${complaint.status === 'Pending'
                                    ? 'status-pending'
                                    : complaint.status === 'In Progress'
                                        ? 'status-in-progress'
                                        : 'status-resolved'
                                    }`}>
                                    {complaint.status}
                                </span>
                                <label>Update Status</label>

                                <select
                                    value={complaint.status}
                                    onChange={(e) => handleStatusChange(complaint.id, e.target.value)}
                                >
                                    <option value="Pending">Pending</option>
                                    <option value="In Progress">In Progress</option>
                                    <option value="Resolved">Resolved</option>
                                </select>
                                <p className="admin-complaint-meta">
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
    )
}

export default AdminDashboard