import axios from 'axios'

const API = axios.create({
  baseURL: 'http://localhost:5000/api'
})

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('adminToken') ||
                localStorage.getItem('staffToken')
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`
  }
  return config
}, (error) => Promise.reject(error))

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const path = window.location.pathname
      if (path.startsWith('/admin')) {
        localStorage.clear()
        window.location.href = '/admin/login'
      } else if (path.startsWith('/staff')) {
        localStorage.clear()
        window.location.href = '/staff/login'
      }
      // Public pages (/, /services, /deals, /booking) — do NOT redirect
    }
    return Promise.reject(error)
  }
)

export default API
