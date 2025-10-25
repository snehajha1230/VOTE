import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api',
});

// Add token to requests automatically
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const authAPI = {
  login: (username, password) => API.post('/auth/login', { username, password }),
  signup: (userData) => API.post('/auth/signup', userData),
  getMe: () => API.get('/auth/me'),
};

// Voter API
export const voterAPI = {
  getAll: () => API.get('/voters'),
  searchByEPIC: (epic) => API.get(`/voters/search/epic/${epic}`),
  searchByName: (name) => API.get(`/voters/search/name?name=${name}`),
  advancedSearch: (filters) => API.get('/voters/search/advanced', { params: filters }),
  addVoter: (voterData) => API.post('/voters', voterData),
  updateVoter: (epic, updates) => API.put(`/voters/${epic}`, updates),
  deleteVoter: (epic) => API.delete(`/voters/${epic}`),
  generateList: () => API.get('/voters/generate-list'),
};

// Reports API
export const reportsAPI = {
  dashboardStats: () => API.get('/reports/dashboard-stats'),
  seniorCitizens: () => API.get('/reports/senior-citizens'),
  voterDemographics: () => API.get('/reports/voter-demographics'),
};

// Dashboard API
export const dashboardAPI = {
  getStats: () => API.get('/dashboard-stats'),
};

export default API;