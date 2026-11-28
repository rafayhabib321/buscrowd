import { httpApi } from './http.js'
import { mockApi } from './mock.js'

// No VITE_API_URL means "demo mode": the whole app runs on fake data.
// Set VITE_API_URL=http://localhost:5000 once the backend exists.
export const USE_MOCKS = !import.meta.env.VITE_API_URL

export const api = USE_MOCKS ? mockApi : httpApi
