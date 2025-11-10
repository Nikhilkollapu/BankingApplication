import { useEffect, useState } from 'react'
import './Transactions.css'
import { useAuth } from '../../context/AuthContext.jsx'
import { api } from '../../lib/api'

function Transactions() {
  const { userEmail } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    async function load() {
      if (!userEmail) return
      setLoading(true)
      try {
        const data = await api.getTransactions(userEmail)
        setItems(data.transactions || [])
      } catch (err) {
        alert(err.message || 'Failed to load transactions')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [userEmail])

  return (
    <section className="page">
      <div className="tx-card">
        <h2>Recent Transactions</h2>
        {loading ? <p className="muted">Loading...</p> : null}
        <ul className="tx-list">
          {items.length === 0 ? (
            <li className="muted">No transactions yet</li>
          ) : (
            items.map(t => (
              <li key={t.id} className={t.type === 'DEPOSIT' ? 'tx tx-in' : 'tx'}>
                <div className="tx-row">
                  <div className="tx-meta">
                    <div className="tx-type">{t.type}</div>
                    <div className="muted small">{new Date(t.created_at).toLocaleString()}</div>
                  </div>
                  <div className="tx-amount">{t.type === 'DEPOSIT' ? '+' : ''}${t.amount.toFixed(2)}</div>
                </div>
                {t.description ? <div className="muted small">{t.description}</div> : null}
              </li>
            ))
          )}
        </ul>
      </div>
    </section>
  )
}

export default Transactions


