import { useState, useEffect } from 'react'
import { getCsrfToken } from '../csrf'

function Complaint({ user }) {

    const [categories, setCategories] = useState([])
    const [category, setCategory] = useState('')
    const [description, setDescription] = useState('')
    const [message, setMessage] = useState('')
    const [image, setImage] = useState(null)
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const response = await fetch('https://campusconnect-backend-zl93.onrender.com/categories')
                const data = await response.json()

                if (response.ok) {
                    setCategories(data.categories)
                }
            } catch  {
                setMessage('Unable to load categories.')
            }
        }

        fetchCategories()
    }, [])

    const handleComplaint = async (e) => {
        e.preventDefault()

        if (!user) {
            setMessage('Please login again.')
            return
        }
        setLoading(true)
        try {
            const csrfToken = await getCsrfToken()
            const formData = new FormData()

            formData.append('user_id', user.id)
            formData.append('category', category)
            formData.append('description', description)

            if (image) {
                formData.append('image', image)
            }

            const response = await fetch('https://campusconnect-backend-zl93.onrender.com/complaints', {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'X-CSRFToken': csrfToken
                },
                body: formData
            })

            const data = await response.json()

            if (response.ok) {
                setMessage('Complaint submitted successfully!')
                setCategory('')
                setDescription('')
                setImage(null)
            } else {
                setMessage(data.error || 'Complaint submission failed.')
            }
        } catch  {
            setMessage('Unable to connect to server.')
        } finally {
            setLoading(false)
        }

    }


    return (
        <div className="complaint-page">

            <div className="complaint-container">

                <div className="complaint-heading">
                    <span>STUDENT PORTAL</span>
                    <h1>Submit a Complaint</h1>
                    <p>
                        Let us know about any issue on campus.
                        We are here to help you.
                    </p>
                </div>

                <div className="complaint-form-card">

                    <form onSubmit={handleComplaint}>

                        <div className="form-group">
                            <label>Complaint Category</label>

                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                required
                            >
                                <option value="">Select Category</option>

                                {categories.map((item) => (
                                    <option key={item.id} value={item.category_name}>
                                        {item.category_name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label>Complaint Description</label>

                            <textarea
                                placeholder="Describe your complaint in detail..."
                                rows="6"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Upload Image <span>(Optional)</span></label>

                            <input
                                type="file"
                                accept=".jpg,.jpeg,.png,.gif"
                                onChange={(e) => setImage(e.target.files[0])}
                            />

                            <small>Upload an image related to your complaint.</small>
                        </div>

                        <button
                            type="submit"
                            className="complaint-submit-btn"
                            disabled={loading}
                        >
                            {loading ? 'Submitting...' : 'Submit Complaint'}
                        </button>

                    </form>

                    {message && (
                        <p className="complaint-message">{message}</p>
                    )}

                </div>

            </div>

        </div>
    )

}

export default Complaint