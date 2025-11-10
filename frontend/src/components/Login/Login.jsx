import { useEffect, useState } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { api } from '../../lib/api'
import './Login.css'

function Login() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/accounts'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true })
    }
  }, [isAuthenticated, from, navigate])

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      await api.login({ email, password })
      login(email)
      navigate(from, { replace: true })
    } catch (err) {
      alert(err.message || 'Login failed')
    }
  }

  return (
    <section className="page">
      <div className="auth-card">
        <h2>Welcome back</h2>
        <p className="muted">Sign in to continue</p>
        <form onSubmit={handleSubmit} className="auth-form">
          <label>
            <span>Email</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            <span>Password</span>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          <button className="primary" type="submit">Sign In</button>
        </form>
        <p className="muted small">
          No account? <Link to="/signup">Create one</Link>
        </p>
      </div>
    </section>
  )
}

export default Login


