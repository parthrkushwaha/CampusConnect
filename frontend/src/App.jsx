
import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'

import Login from './pages/Login'
import Complaint from './pages/Complaint'
import Register from './pages/Register'
import AdminDashboard from './pages/AdminDashboard'
import Dashboard from './pages/Dashboard'
import Profile from './pages/Profile'

import './App.css'

function ProtectedRoute({ user, role, children }) {
    if (!user) {
        return <Navigate to="/login" replace />
    }

    if (user.role !== role) {
        return <Navigate to="/login" replace />
    }

    return children
}


function Home({ user }) {
    const navigate = useNavigate()

    useEffect(() => {
        const destination = user
            ? user.role === 'admin'
                ? '/admin-dashboard'
                : '/dashboard'
            : '/login'

        const timer = setTimeout(() => {
            navigate(destination, { replace: true })
        }, 2000)

        return () => clearTimeout(timer)
    }, [navigate, user])

    return (
        <div className="app">
            <h1>CampusConnect</h1>
            <p>Smart Campus Complaint & Facility Management System</p>
            <p>Welcome to your campus portal!</p>
        </div>
    )
}


function AppRoutes({ user, setUser }) {
    const navigate = useNavigate()
    const location = useLocation()

    const [isRefresh] = useState(
        () => performance.getEntriesByType('navigation')[0]?.type === 'reload'
    )

    const [refreshHandled, setRefreshHandled] = useState(false)

    useEffect(() => {
        if (isRefresh && !refreshHandled) {
            setRefreshHandled(true)
            navigate('/', { replace: true })
        }
    }, [isRefresh, refreshHandled, navigate])

    return (
        <Routes>
            <Route path="/" element={<Home user={user} />} />

            <Route path="/login" element={<Login setUser={setUser} />} />

            <Route
                path="/register"
                element={<Register setUser={setUser} />}
            />

            <Route
                path="/dashboard"
                element={
                    <ProtectedRoute user={user} role="student">
                        <Dashboard setUser={setUser} user={user} />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/profile"
                element={
                    <ProtectedRoute user={user} role="student">
                        <Profile user={user} />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/complaint"
                element={
                    <ProtectedRoute user={user} role="student">
                        <Complaint user={user} />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/admin-dashboard"
                element={
                    <ProtectedRoute user={user} role="admin">
                        <AdminDashboard setUser={setUser} user={user} />
                    </ProtectedRoute>
                }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    )
}

function App() {
    const [user, setUser] = useState(() => {
        try {
            const savedUser = sessionStorage.getItem('user')
            return savedUser ? JSON.parse(savedUser) : null
        } catch {
            sessionStorage.removeItem('user')
            return null
        }
    })

    return (
        <BrowserRouter>
            <AppRoutes user={user} setUser={setUser} />
        </BrowserRouter>
    )
}

export default App
