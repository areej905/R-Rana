import axios from 'axios'

const API = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api`,
  timeout: 15000,
})

API.interceptors.request.use((config) => {
  const path = window.location.pathname;
  let token;

  if (path.startsWith('/admin')) {
    token = localStorage.getItem('adminToken');
  } else if (path.startsWith('/staff')) {
    token = localStorage.getItem('staffToken') || localStorage.getItem('adminToken');
  } else if (path.startsWith('/finance')) {
    token = localStorage.getItem('financeToken') || localStorage.getItem('adminToken');
  } else {
    token = localStorage.getItem('customerToken') || localStorage.getItem('adminToken') || localStorage.getItem('staffToken');
  }

  if (token) config.headers['Authorization'] = `Bearer ${token}`;
  return config;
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
      } else if (path.startsWith('/finance')) {
        localStorage.clear()
        window.location.href = '/finance/login'
      }
      // Public pages — do NOT redirect
    }
    return Promise.reject(error)
  }
)

export default API
