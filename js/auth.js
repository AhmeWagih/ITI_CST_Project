// Authentication Module
const AUTH_URL = 'http://localhost:3000';

// Register a new user
async function register(email, password, name) {
  try {
    const response = await fetch(`${AUTH_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        password,
        name,
        role: 'user',
        isActive: true,
      }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error || 'Registration failed');
    }
    
    const data = await response.json();
    saveAuthData(data);
    return data;
  } catch (error) {
    console.error('Registration error:', error);
    throw error;
  }
}

// Login user
async function login(email, password) {
  try {
    const response = await fetch(`${AUTH_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error || 'Login failed');
    }
    
    const data = await response.json();
    saveAuthData(data);
    return data;
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
}

// Save auth data to localStorage
function saveAuthData(data) {
  localStorage.setItem('accessToken', data.accessToken);
  localStorage.setItem('user', JSON.stringify(data.user));
}

// Logout user
function logout() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('user');
  const isSubdir = window.location.pathname.includes('/admin/') || window.location.pathname.includes('/user/');
  window.location.href = isSubdir ? '../login.html' : './login.html';
}

// Get current user
function getCurrentUser() {
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
}

// Check if user is authenticated
function isAuthenticated() {
  return !!localStorage.getItem('accessToken');
}

// Check if user is admin
function isAdmin() {
  const user = getCurrentUser();
  return user && user.role === 'admin';
}

// Protect route - redirect if not authenticated
function requireAuth() {
  if (!isAuthenticated()) {
    const isSubdir = window.location.pathname.includes('/admin/') || window.location.pathname.includes('/user/');
    window.location.href = isSubdir ? '../login.html' : './login.html';
    return false;
  }
  return true;
}

// Protect admin route
function requireAdmin() {
  if (!requireAuth()) return false;
  if (!isAdmin()) {
    const isSubdir = window.location.pathname.includes('/admin/') || window.location.pathname.includes('/user/');
    // If we're in admin subfolder, we need to go up then into user. If already in user, we shouldn't be here.
    window.location.href = isSubdir ? '../user.html' : '../user.html';
    return false;
  }
  return true;
}

// Redirect if already logged in
function redirectIfLoggedIn() {
  if (isAuthenticated()) {
    const user = getCurrentUser();
    const isSubdir = window.location.pathname.includes('/admin/') || window.location.pathname.includes('/user/');
    const prefix = isSubdir ? '../' : './';
    
    if (user.role === 'admin') {
      window.location.href = `${prefix}/admin.html`;
    } else {
      window.location.href = `${prefix}/user.html`;
    }
    return true;
  }
  return false;
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    register,
    login,
    logout,
    getCurrentUser,
    isAuthenticated,
    isAdmin,
    requireAuth,
    requireAdmin,
    redirectIfLoggedIn,
  };
}
