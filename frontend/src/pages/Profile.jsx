
import { useNavigate } from 'react-router-dom'

function Profile({ user }) {
    const navigate = useNavigate()

    return (
        <div className="profile-page">

            <nav className="dashboard-navbar">
                <h2>CampusConnect</h2>
                <span>Student Profile</span>
            </nav>

            <div className="profile-content">

                <div className="profile-heading">
                    <span>STUDENT PORTAL</span>
                    <h1>My Profile</h1>
                    <p>View and manage your account information.</p>
                </div>

                <div className="profile-card">

                    <div className="profile-header">

                        <div className="profile-avatar">
                            {user?.full_name?.charAt(0).toUpperCase() || 'S'}
                        </div>

                        <div className="profile-user-info">
                            <h2>{user?.full_name}</h2>
                            <p>{user?.email}</p>
                            <span>{user?.role || 'Student'}</span>
                        </div>

                    </div>

                    <div className="profile-divider"></div>

                    <div className="profile-details">

                        <h3>Personal Information</h3>

                        <div className="profile-detail-item">
                            <span>Student ID</span>
                            <strong>{user?.id}</strong>
                        </div>

                        <div className="profile-detail-item">
                            <span>Full Name</span>
                            <strong>{user?.full_name}</strong>
                        </div>

                        <div className="profile-detail-item">
                            <span>Email Address</span>
                            <strong>{user?.email}</strong>
                        </div>

                        <div className="profile-detail-item">
                            <span>Account Role</span>
                            <strong>{user?.role || 'Student'}</strong>
                        </div>

                    </div>

                    <button
                        className="profile-back-button"
                        onClick={() => navigate('/dashboard')}
                    >
                        Back to Dashboard
                    </button>

                </div>

            </div>

        </div>
    )
}

export default Profile
