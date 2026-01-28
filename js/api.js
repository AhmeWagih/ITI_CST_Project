// API Configuration
const API_URL = 'http://localhost:3000';

// Generic fetch wrapper with error handling
async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('accessToken');
  
  const defaultHeaders = {
    'Content-Type': 'application/json',
  };
  
  if (token) {
    defaultHeaders['Authorization'] = `Bearer ${token}`;
  }
  
  const config = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  };
  
  try {
    const response = await fetch(`${API_URL}${endpoint}`, config);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }
    
    // Handle empty responses
    const text = await response.text();
    return text ? JSON.parse(text) : {};
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}

// Users API
const usersAPI = {
  getAll: () => apiRequest('/users'),
  getById: (id) => apiRequest(`/users/${id}`),
  update: (id, data) => apiRequest(`/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  }),
  delete: (id) => apiRequest(`/users/${id}`, { method: 'DELETE' }),
};

// Campaigns API
const campaignsAPI = {
  getAll: (params = '') => apiRequest(`/campaigns${params}`),
  getApproved: () => apiRequest('/campaigns?isApproved=true'),
  getById: (id) => apiRequest(`/campaigns/${id}`),
  create: (data) => apiRequest('/campaigns', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  update: (id, data) => apiRequest(`/campaigns/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  }),
  delete: (id) => apiRequest(`/campaigns/${id}`, { method: 'DELETE' }),
  search: (query) => apiRequest(`/campaigns?q=${encodeURIComponent(query)}&isApproved=true`),
  getByCategory: (category) => apiRequest(`/campaigns?category=${encodeURIComponent(category)}&isApproved=true`),
  getByCreator: (userId) => apiRequest(`/campaigns?creatorId=${userId}`),
};

// Pledges API
const pledgesAPI = {
  getAll: () => apiRequest('/pledges'),
  getByCampaign: (campaignId) => apiRequest(`/pledges?campaignId=${campaignId}`),
  getByUser: (userId) => apiRequest(`/pledges?userId=${userId}`),
  create: (data) => apiRequest('/pledges', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
};

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { apiRequest, usersAPI, campaignsAPI, pledgesAPI, API_URL };
}
