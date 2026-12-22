import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCsrfToken } from '../csrf'

function Login({ setUser }) {
    const navigate = useNavigate()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [message, setMessage] = useState('')
    const [loading, setLoading] = useState(false)

    const handleLogin = async (e) => {
        e.preventDefault()
        setLoading(true)
        try {
            const csrfToken = await getCsrfToken()
            const response = await fetch('https://campusconnect-backend-zl93.onrender.com/login', {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': csrfToken
                },
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            })

            if (response.status === 429) {
                setMessage('Too many login attempts. Please try again after 1 minute.')
                return
            }

            const data = await response.json()

            if (response.ok) {
                setUser(data.user)
                sessionStorage.setItem('user', JSON.stringify(data.user))

                if (data.user.role === 'admin') {
                    navigate('/admin-dashboard', {
                        state: { user: data.user },
                        replace: true
                    })
                } else {
                    navigate('/dashboard', {
                        state: { user: data.user },
                        replace: true
                    })
                }
            } else {
                setMessage(data.error || 'Login failed!')
            }
        } catch  {
            setMessage('Unable to connect to server. Please try again.')
        }
        finally {
            setLoading(false)
        }
    }

    return (
        <div className="login-page">

            <div className="login-left">
                <div className="login-brand">
                    <div className="brand-icon">CC</div>
                    <h2>CampusConnect</h2>
                </div>

                <div className="login-intro">
                    <span className="welcome-tag">SMART CAMPUS PORTAL</span>
                    <h1>Your Campus.<br />Your Voice.<br />Our Priority.</h1>
                    <p>
                        A smarter way to report campus issues,
                        manage complaints and improve your
                        college experience.
                    </p>
                </div>

                <div className="login-footer">
                    Smart Campus Complaint & Facility Management System
                </div>
            </div>

            <div className="login-right">
                <div className="login-box">

                    <div className="login-heading">
                        <h1>Welcome Back!</h1>
                        <p>Please enter your details to sign in.</p>
                    </div>

                    <form onSubmit={handleLogin}>

                        <label>Email Address</label>
                        <input
                            type="email"
                            name="email"
                            autoComplete="username"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />

                        <label>Password</label>

                        <div className="password-wrapper">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                autoComplete="current-password"
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                minLength="8"
                                required
                            />

                            <button
                                type="button"
                                className="password-toggle"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? (
                                    // Yahan apna existing eye-off SVG rakho
                                    <svg viewBox="0 0 24 24" width="20" height="20"
                                        fill="none" stroke="currentColor" strokeWidth="1.8">
                                        <path d="M3 3l18 18" />
                                        <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                                        <path d="M9.9 5.2A11 11 0 0 1 12 5c5 0 9 7 9 7a14 14 0 0 1-3 3.5" />
                                        <path d="M6.2 6.2C3.5 8 2 12 2 12s3 7 10 7a10 10 0 0 0 4-.8" />
                                    </svg>
                                ) : (
                                    <svg viewBox="0 0 24 24" width="20" height="20"
                                        fill="none" stroke="currentColor" strokeWidth="1.8">
                                        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                                        <circle cx="12" cy="12" r="3" />
                                    </svg>
                                )}
                            </button>
                        </div>
                        <button type="submit" disabled={loading}>
                            {loading ? 'Signing In...' : 'Sign In'}
                        </button>

                    </form>

                    {message && (
                        <p className="login-message">{message}</p>
                    )}

                    <p className="register-link">
                        Don't have an account?
                        <Link to="/register"> Create Account</Link>
                    </p>

                </div>
            </div>

        </div>
    )
}

export default Login
