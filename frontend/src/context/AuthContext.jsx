import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const AuthContext = createContext(null)

const AUTH_KEY = 'genai-banking-authenticated'
const AUTH_EMAIL = 'genai-banking-email'

export function AuthProvider({ children }) {
	const [isAuthenticated, setIsAuthenticated] = useState(false)
	const [userEmail, setUserEmail] = useState('')

	useEffect(() => {
		const stored = localStorage.getItem(AUTH_KEY)
		setIsAuthenticated(stored === 'true')
		const email = localStorage.getItem(AUTH_EMAIL) || ''
		setUserEmail(email)
	}, [])

	useEffect(() => {
		localStorage.setItem(AUTH_KEY, isAuthenticated ? 'true' : 'false')
	}, [isAuthenticated])
	useEffect(() => {
		if (userEmail) localStorage.setItem(AUTH_EMAIL, userEmail)
		else localStorage.removeItem(AUTH_EMAIL)
	}, [userEmail])

	const value = useMemo(() => ({
		isAuthenticated,
		userEmail,
		login: (email) => { setIsAuthenticated(true); setUserEmail(email) },
		logout: () => { setIsAuthenticated(false); setUserEmail('') },
	}), [isAuthenticated, userEmail])

	return (
		<AuthContext.Provider value={value}>{children}</AuthContext.Provider>
	)
}

export function useAuth() {
	const ctx = useContext(AuthContext)
	if (!ctx) throw new Error('useAuth must be used within AuthProvider')
	return ctx
}


