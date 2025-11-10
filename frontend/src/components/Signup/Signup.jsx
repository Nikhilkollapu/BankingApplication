import { useState } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { api } from '../../lib/api'
import './Signup.css'

function Signup() {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    const from = location.state?.from?.pathname || '/accounts'
    try {
      await api.signup({ email, password })
      navigate('/login', { state: { from: { pathname: from } } })
    } catch (err) {
      alert(err.message || 'Signup failed')
    }
  }

  return (
    <section className="page">
      <div className="auth-card">
        <h2>Create your account</h2>
        <p className="muted">Sign up to get started</p>
        <form onSubmit={handleSubmit} className="auth-form">
          <label>
            <span>Email</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            <span>Password</span>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          <button className="primary" type="submit">Create Account</button>
        </form>
        <p className="muted small">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </section>
  )
}

export default Signup


