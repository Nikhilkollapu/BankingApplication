import { useRef, useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext.jsx'
import { api } from '../../lib/api'
import './Chatbot.css'

function Chatbot() {
  const { userEmail } = useAuth()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [showSummarize, setShowSummarize] = useState(false)
  const [summaryInput, setSummaryInput] = useState('')
  const endRef = useRef(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  useEffect(() => {
    async function load() {
      if (!userEmail) return
      try {
        const data = await api.chatHistory(userEmail)
        const items = (data.messages || []).map(m => ({ id: m.id, role: m.role, text: m.text }))
        if (items.length === 0) {
          items.push({ id: Date.now(), role: 'assistant', text: 'Hi! I\'m your GenAI Banking Assistant. How can I help?' })
        }
        setMessages(items)
      } catch (err) {
        setMessages([{ id: 1, role: 'assistant', text: 'Hi! I\'m your GenAI Banking Assistant. How can I help?' }])
      }
    }
    load()
  }, [userEmail])

  async function handleSend(e) {
    e.preventDefault()
    const content = input.trim()
    if (!content) return
    const userMsg = { id: Date.now(), role: 'user', text: content }
    setMessages(prev => [...prev, userMsg])
    setInput('')

    setLoading(true)
    try {
      const res = await api.sendChat({ email: userEmail, message: content })
      const reply = res.reply || ''
      setMessages(prev => [...prev, { id: Date.now() + 1, role: 'assistant', text: reply }])
    } catch (err) {
      setMessages(prev => [...prev, { id: Date.now() + 1, role: 'assistant', text: err.message || 'Something went wrong.' }])
    } finally {
      setLoading(false)
    }
  }

  async function handleBalanceCard() {
    try {
      const data = await api.getAccounts(userEmail)
      const accts = data.accounts || []
      const reply = accts.length === 0
        ? 'You have no accounts on file yet.'
        : ['Account balances:', ...accts.map(a => `#${a.account_number} (${a.account_type}) — ₹${a.balance.toFixed(2)}`)].join('\n')
      setMessages(prev => [...prev, { id: Date.now(), role: 'assistant', text: reply }])
    } catch (err) {
      setMessages(prev => [...prev, { id: Date.now(), role: 'assistant', text: err.message || 'Failed to fetch balances' }])
    }
  }

  async function handleTransactionsCard() {
    try {
      const data = await api.getTransactions(userEmail)
      const txns = data.transactions || []
      const reply = txns.length === 0
        ? 'You have no transactions yet.'
        : ['Recent transactions:', ...txns.map(t => {
            const date = new Date(t.created_at).toLocaleString()
            const amt = (t.type === 'DEPOSIT' ? '+' : '') + `₹${t.amount.toFixed(2)}`
            return `${date} — ${t.type} — ${amt}`
          })].join('\n')
      setMessages(prev => [...prev, { id: Date.now(), role: 'assistant', text: reply }])
    } catch (err) {
      setMessages(prev => [...prev, { id: Date.now(), role: 'assistant', text: err.message || 'Failed to fetch transactions' }])
    }
  }

  async function handleSummarizeSubmit(e) {
    e.preventDefault()
    const text = summaryInput.trim()
    if (!text) return
    setShowSummarize(false)
    setSummaryInput('')
    // Send via chat endpoint with an explicit summarization instruction
    const userPrompt = `Summarize and highlight key details from this email/report. Return bullet points and any amounts/dates/entities.\n\n${text}`
    const userMsg = { id: Date.now(), role: 'user', text: '[Summarize Email/Report] Submitted' }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)
    try {
      const res = await api.sendChat({ email: userEmail, message: userPrompt })
      const reply = res.reply || ''
      setMessages(prev => [...prev, { id: Date.now() + 1, role: 'assistant', text: reply }])
    } catch (err) {
      setMessages(prev => [...prev, { id: Date.now() + 1, role: 'assistant', text: err.message || 'Summarization failed' }])
    } finally {
      setLoading(false)
    }
  }

  const fileInputRef = useRef(null)

  function handleOcrCard() {
    fileInputRef.current?.click()
  }

  async function onFileSelected(e) {
    const file = e.target.files?.[0]
    if (!file || !userEmail) return
    setLoading(true)
    try {
      const res = await api.ocrUpload(userEmail, file)
      const text = res.result || 'No text extracted'
      setMessages(prev => [...prev, { id: Date.now(), role: 'assistant', text }])
    } catch (err) {
      setMessages(prev => [...prev, { id: Date.now(), role: 'assistant', text: err.message || 'OCR failed' }])
    } finally {
      setLoading(false)
      e.target.value = ''
    }
  }

  return (
    <section className="page chatbot">
      <div className="chat-card">
        <div className="chat-header">Banking Chatbot</div>
        <div className="feature-cards">
          <button className="feature-card" type="button" onClick={handleBalanceCard}>
            <div className="fc-title">Check Balance</div>
            <div className="fc-desc">View your current account balances</div>
          </button>
          <button className="feature-card" type="button" onClick={handleTransactionsCard}>
            <div className="fc-title">Recent Transactions</div>
            <div className="fc-desc">See your latest activity</div>
          </button>
          <button className="feature-card" type="button" onClick={() => setShowSummarize(true)}>
            <div className="fc-title">Summarize Email/Report</div>
            <div className="fc-desc">Paste a long email to summarize</div>
          </button>
          <button className="feature-card" type="button" onClick={handleOcrCard}>
            <div className="fc-title">Cheque / Document OCR</div>
            <div className="fc-desc">Upload a file to extract details</div>
          </button>
          <input ref={fileInputRef} type="file" accept="image/*,application/pdf" style={{ display: 'none' }} onChange={onFileSelected} />
        </div>
        <div className="chat-messages">
          {messages.map(m => (
            <div key={m.id} className={m.role === 'user' ? 'msg user' : 'msg assistant'}>
              <div className="bubble">{m.text}</div>
            </div>
          ))}
          {loading ? <div className="msg assistant"><div className="bubble">Thinking…</div></div> : null}
          <div ref={endRef} />
        </div>
        <form className="chat-input" onSubmit={handleSend}>
          <input
            type="text"
            placeholder="Ask about accounts, transactions, limits…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button className="primary" type="submit" disabled={loading || !input.trim()}>Send</button>
        </form>

        {showSummarize && (
          <div className="modal">
            <div className="modal-card">
              <h3>Summarize Email / Report</h3>
              <form onSubmit={handleSummarizeSubmit} className="modal-form">
                <textarea rows={8} value={summaryInput} onChange={(e) => setSummaryInput(e.target.value)} placeholder="Paste the email or report text here..." />
                <div className="modal-actions">
                  <button type="button" className="secondary" onClick={() => setShowSummarize(false)}>Cancel</button>
                  <button type="submit" className="primary">Summarize</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

export default Chatbot


