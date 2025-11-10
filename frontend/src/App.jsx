import './App.css'
import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar/Navbar.jsx'
import LandingPage from './components/LandingPage/LandingPage.jsx'
import Login from './components/Login/Login.jsx'
import Signup from './components/Signup/Signup.jsx'
import Accounts from './components/Accounts/Accounts.jsx'
import Transactions from './components/Transactions/Transactions.jsx'
import Chatbot from './components/Chatbot/Chatbot.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Deposit from './components/Deposit/Deposit.jsx'

function App() {
  return (
    <div className="app-root">
      <Navbar />
      <main className="app-content">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/accounts" element={<ProtectedRoute><Accounts /></ProtectedRoute>} />
          <Route path="/deposit" element={<ProtectedRoute><Deposit /></ProtectedRoute>} />
          <Route path="/transactions" element={<ProtectedRoute><Transactions /></ProtectedRoute>} />
          <Route path="/chatbot" element={<ProtectedRoute><Chatbot /></ProtectedRoute>} />
        </Routes>
      </main>
    </div>
  )
}

export default App
