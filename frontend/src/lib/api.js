const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

async function request(path, { method = 'GET', body, headers } = {}) {
	const res = await fetch(`${BASE_URL}${path}`, {
		method,
		headers: {
			'Content-Type': 'application/json',
			...(headers || {}),
		},
		body: body ? JSON.stringify(body) : undefined,
		credentials: 'include',
	});
	const contentType = res.headers.get('content-type') || '';
	const data = contentType.includes('application/json') ? await res.json() : await res.text();
	if (!res.ok) {
		const message = (data && data.error) || (typeof data === 'string' ? data : 'Request failed');
		throw new Error(message);
	}
	return data;
}

async function upload(path, formData) {
	const res = await fetch(`${BASE_URL}${path}`, {
		method: 'POST',
		body: formData,
		credentials: 'include',
	});
	const contentType = res.headers.get('content-type') || '';
	const data = contentType.includes('application/json') ? await res.json() : await res.text();
	if (!res.ok) {
		const message = (data && data.error) || (typeof data === 'string' ? data : 'Upload failed');
		throw new Error(message);
	}
	return data;
}

export const api = {
	signup: (payload) => request('/api/signup', { method: 'POST', body: payload }),
	login: (payload) => request('/api/login', { method: 'POST', body: payload }),
	getAccounts: (email) => request(`/api/accounts?email=${encodeURIComponent(email)}`),
	createAccount: (payload) => request('/api/accounts', { method: 'POST', body: payload }),
	deposit: (payload) => request('/api/transactions/deposit', { method: 'POST', body: payload }),
	getTransactions: (email) => request(`/api/transactions?email=${encodeURIComponent(email)}`),
	chatHistory: (email) => request(`/api/chat/history?email=${encodeURIComponent(email)}`),
	sendChat: (payload) => request('/api/chat', { method: 'POST', body: payload }),
	ocrUpload: (email, file) => { const fd = new FormData(); fd.append('email', email); fd.append('file', file); return upload('/api/ai/ocr', fd); },
};

export default api;
