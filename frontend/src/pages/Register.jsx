import { getCsrfToken } from '../csrf'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

function Register({ setUser }) {
    const navigate = useNavigate()
    const [fullName, setFullName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [message, setMessage] = useState('')
    const [loading, setLoading] = useState(false)


    const handleRegister = async (e) => {
        e.preventDefault()
        setLoading(true)
        setMessage('')

        try {
            const csrfToken = await getCsrfToken()

            const response = await fetch('https://campusconnect-backend-zl93.onrender.com/register', {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': csrfToken
                },
                body: JSON.stringify({
                    full_name: fullName,
                    email: email,
                    password: password
                })
            })

            if (response.status === 429) {
                setMessage('Too many registration attempts. Please try again after 1 minute.')
                return
            }

            const data = await response.json()

            if (!response.ok) {
                setMessage(data.error || 'Registration failed!')
                return
            }

            const loginResponse = await fetch('https://campusconnect-backend-zl93.onrender.com/login', {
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

            if (loginResponse.status === 429) {
                setMessage('Registration successful! Too many login attempts. Please login manually.')
                return
            }

            const loginData = await loginResponse.json()

            if (loginResponse.ok) {
                setUser(loginData.user)

                sessionStorage.setItem(
                    'user',
                    JSON.stringify(loginData.user)
                )

                navigate('/dashboard', {
                    state: { user: loginData.user },
                    replace: true
                })
            } else {
                setMessage('Registration successful! Please login.')
            }

        } catch  {
            setMessage('Unable to connect to server. Please try again.')
        } finally {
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
                    <span className="welcome-tag">JOIN OUR CAMPUS</span>
                    <h1>Make Your<br />Campus Better<br />Together.</h1>
                    <p>
                        Create your student account and become
                        part of a smarter campus community.
                        Report issues and stay updated on your complaints.
                    </p>
                </div>

                <div className="login-footer">
                    Smart Campus Complaint & Facility Management System
                </div>
            </div>

            <div className="login-right">
                <div className="login-box">

                    <div className="login-heading">
                        <h1>Create Account</h1>
                        <p>Fill in your details to get started.</p>
                    </div>

                    <form onSubmit={handleRegister}>

                        <label>Full Name</label>
                        <input
                            type="text"
                            placeholder="Enter your full name"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            required
                        />

                        <label>Email Address</label>
                        <input
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />


                        <label>Password</label>

                        <div className="password-wrapper">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Create a password"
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
                                    <svg viewBox="0 0 24 24" width="20" height="20"
                                        fill="none" stroke="currentColor" strokeWidth="1.8">
                                        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                                        <circle cx="12" cy="12" r="3" />
                                    </svg>
                                ) : (
                                    <svg viewBox="0 0 24 24" width="20" height="20"
                                        fill="none" stroke="currentColor" strokeWidth="1.8">
                                        <path d="M3 3l18 18" />
                                        <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                                        <path d="M9.9 5.2A11 11 0 0 1 12 5c5 0 9 7 9 7a14 14 0 0 1-3 3.5" />
                                        <path d="M6.2 6.2C3.5 8 2 12 2 12s3 7 10 7a10 10 0 0 0 4-.8" />
                                    </svg>
                                )}

                            </button>
                        </div>


                        <button type="submit" disabled={loading}>
                            {loading ? 'Creating Account...' : 'Create Account'}
                        </button>

                    </form>

                    {message && (
                        <p className="login-message">{message}</p>
                    )}

                    <p className="register-link">
                        Already have an account?
                        <Link to="/login"> Sign In</Link>
                    </p>

                </div>
            </div>

        </div>
    )
}

export default Register
