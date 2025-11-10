import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { api } from '../../lib/api'
import './Deposit.css'

function useQuery() {
  const { search } = useLocation()
  return new URLSearchParams(search)
}

function Deposit() {
  const { userEmail } = useAuth()
  const query = useQuery()
  const preselectId = query.get('id')
  const [accounts, setAccounts] = useState([])
  const [accountId, setAccountId] = useState(preselectId || '')
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    async function load() {
      if (!userEmail) return
      const data = await api.getAccounts(userEmail)
      setAccounts(data.accounts || [])
    }
    load()
  }, [userEmail])

  async function handleSubmit(e) {
    e.preventDefault()
    if (!userEmail || !accountId) return
    setLoading(true)
    try {
      await api.deposit({ email: userEmail, account_id: Number(accountId), amount: Number(amount) })
      setAmount('')
      alert('Deposit successful')
    } catch (err) {
      alert(err.message || 'Deposit failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="page">
      <div className="deposit-card">
        <h2>Deposit</h2>
        <form className="account-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <label>
              <span>Account</span>
              <select value={accountId} onChange={(e) => setAccountId(e.target.value)} required>
                <option value="" disabled>Select account</option>
                {accounts.map(a => (
                  <option key={a.id} value={a.id}>#{a.account_number} - {a.account_type}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Amount</span>
              <input type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </label>
          </div>
          <button className="primary" type="submit" disabled={loading || !accountId}>{loading ? 'Processing...' : 'Deposit'}</button>
        </form>
      </div>
    </section>
  )
}

export default Deposit


