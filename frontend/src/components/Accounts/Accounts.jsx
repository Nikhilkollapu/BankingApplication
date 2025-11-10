import { useEffect, useState } from 'react'
import './Accounts.css'
import { useAuth } from '../../context/AuthContext.jsx'
import { api } from '../../lib/api'
import { useNavigate } from 'react-router-dom'

function Accounts() {
	const { userEmail } = useAuth()
	const navigate = useNavigate()
	const [accounts, setAccounts] = useState([])
	const [accountType, setAccountType] = useState('Savings')
	const [initialDeposit, setInitialDeposit] = useState('0')
	const [holderName, setHolderName] = useState('')
	const [holderPhone, setHolderPhone] = useState('')
	const [holderEmail, setHolderEmail] = useState('')
	const [loading, setLoading] = useState(false)

	async function loadAccounts() {
		if (!userEmail) return
		try {
			const data = await api.getAccounts(userEmail)
			setAccounts(data.accounts || [])
		} catch (err) {
			alert(err.message || 'Failed to load accounts')
		}
	}

	useEffect(() => { setHolderEmail(userEmail || '') }, [userEmail])
	useEffect(() => { loadAccounts() }, [userEmail])

	async function handleCreate(e) {
		e.preventDefault()
		if (!userEmail) return
		setLoading(true)
		try {
			await api.createAccount({
				email: userEmail,
				account_type: accountType,
				initial_deposit: Number(initialDeposit) || 0,
				holder_name: holderName,
				holder_phone: holderPhone,
				holder_email: holderEmail || userEmail,
			})
			setInitialDeposit('0')
			setHolderName('')
			setHolderPhone('')
			setHolderEmail(userEmail || '')
			await loadAccounts()
		} catch (err) {
			alert(err.message || 'Failed to create account')
		} finally {
			setLoading(false)
		}
	}

	return (
		<section className="page accounts-page">
			<div className="accounts-card">
				<h2>Your Accounts</h2>
				<ul className="accounts-list">
					{accounts.length === 0 ? (
						<li className="muted">No accounts yet</li>
					) : (
						accounts.map(a => (
							<li key={a.id} className="account-item">
								<div className="account-row">
									<div>
										<div className="acct-number">#{a.account_number}</div>
										<div className="muted small">{a.account_type} · Holder: {a.holder_name || '—'} · {a.holder_phone || ''}</div>
									</div>
									<div className="balance">₹{a.balance.toFixed(2)}</div>
								</div>
								<div className="row-actions">
									<button className="secondary" type="button" onClick={() => navigate(`/deposit?id=${a.id}`)}>Deposit</button>
								</div>
							</li>
						))
					)}
				</ul>

				<form className="account-form" onSubmit={handleCreate}>
					<h3>Create Account</h3>
					<div className="form-row">
						<label>
							<span>Account Type</span>
							<select value={accountType} onChange={(e) => setAccountType(e.target.value)}>
								<option>Savings</option>
								<option>Checking</option>
							</select>
						</label>
						<label>
							<span>Initial Deposit</span>
							<input type="number" min="0" step="0.01" value={initialDeposit} onChange={(e) => setInitialDeposit(e.target.value)} />
						</label>
					</div>
					<div className="form-row">
						<label>
							<span>Holder Name</span>
							<input type="text" value={holderName} onChange={(e) => setHolderName(e.target.value)} />
						</label>
						<label>
							<span>Holder Phone</span>
							<input type="tel" value={holderPhone} onChange={(e) => setHolderPhone(e.target.value)} />
						</label>
					</div>
					<div className="form-row">
						<label>
							<span>Holder Email</span>
							<input type="email" value={holderEmail} onChange={(e) => setHolderEmail(e.target.value)} />
						</label>
					</div>
					<button className="primary" type="submit" disabled={loading}>{loading ? 'Creating...' : 'Create Account'}</button>
				</form>
			</div>
		</section>
	)
}

export default Accounts


