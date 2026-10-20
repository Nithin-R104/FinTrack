const API_URL = `${(import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '')}/api`

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('token')
  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    })
  } catch (err) {
    throw new Error('Unable to connect to server. Please verify backend is running on port 5000.')
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    if (response.status === 401 && !path.includes('/login') && !path.includes('/users')) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
    }
    throw new Error(data.error || 'Request failed')
  }
  return data
}
