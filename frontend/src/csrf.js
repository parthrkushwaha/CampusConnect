export const getCsrfToken = async () => {
    const response = await fetch('https://campusconnect-backend-zl93.onrender.com/csrf-token', {
        credentials: 'include'
    })

    if (!response.ok) {
        throw new Error('Unable to get CSRF token')
    }

    const data = await response.json()
    return data.csrf_token
}