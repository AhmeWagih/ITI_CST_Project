// Utility functions

// Show toast notification
function showToast(message, type = 'success') {
  // Remove existing toast
  const existingToast = document.querySelector('.toast');
  if (existingToast) {
    existingToast.remove();
  }
  
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  
  // Trigger animation
  setTimeout(() => toast.classList.add('show'), 10);
  
  // Auto hide
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Format currency
function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
  }).format(amount);
}

// Format date
function formatDate(dateString) {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

// Calculate days remaining
function daysRemaining(deadline) {
  const now = new Date();
  const end = new Date(deadline);
  const diff = end - now;
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  return days > 0 ? days : 0;
}

// Calculate progress percentage
function calculateProgress(current, goal) {
  if (goal <= 0) return 0;
  const percentage = (current / goal) * 100;
  return Math.min(percentage, 100);
}

// Convert file to Base64
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });
}

// Validate email format
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Validate password (minimum 6 characters)
function isValidPassword(password) {
  return password && password.length >= 6;
}

// Validate future date
function isFutureDate(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  return date > now;
}

// Debounce function for search
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Render campaign card HTML
function renderCampaignCard(campaign) {
  const progress = calculateProgress(campaign.currentAmount || 0, campaign.goal);
  const days = daysRemaining(campaign.deadline);
  
  return `
    <article class="card campaign-card animate-fade-in" data-id="${campaign.id}">
      <img src="${campaign.image || 'https://via.placeholder.com/400x200?text=Campaign'}" 
           alt="${campaign.title}" 
           class="campaign-image"
           onerror="this.src='https://via.placeholder.com/400x200?text=Campaign'">
      <span class="campaign-category">${campaign.category || 'General'}</span>
      <h3 class="campaign-title">${campaign.title}</h3>
      <p class="campaign-description">${campaign.description}</p>
      <div class="campaign-progress">
        <div class="progress-bar">
          <div class="progress-fill" style="width: ${progress}%"></div>
        </div>
        <div class="progress-stats">
          <span class="progress-amount">${formatCurrency(campaign.currentAmount || 0)}</span>
          <span class="progress-goal">of ${formatCurrency(campaign.goal)} goal</span>
        </div>
      </div>
      <div class="progress-stats">
        <span>${days} days left</span>
        <a href="${window.location.pathname.includes('/admin/') || window.location.pathname.includes('/user/') ? '../' : './'}campaign.html?id=${campaign.id}" class="btn btn-primary btn-sm">View Details</a>
      </div>
    </article>
  `;
}

// Update navbar based on auth state
function updateNavbar() {
  const navAuth = document.getElementById('nav-auth');
  if (!navAuth) return;
  
  const user = getCurrentUser();
  const isSubdir = window.location.pathname.includes('/admin/') || window.location.pathname.includes('/user/');
  const prefix = isSubdir ? '../' : './';
  
  if (user) {
    const dashboardLink = user.role === 'admin' ? `${prefix}admin.html` : `${prefix}user.html`;
    navAuth.innerHTML = `
      <li><a href="${dashboardLink}" class="nav-link">Dashboard</a></li>
      <li><a href="#" onclick="logout()" class="nav-link">Logout</a></li>
    `;
  } else {
    navAuth.innerHTML = `
      <li><a href="${prefix}login.html" class="nav-link">Login</a></li>
      <li><a href="${prefix}register.html" class="btn btn-primary">Sign Up</a></li>
    `;
  }
}

// Initialize navbar on page load
document.addEventListener('DOMContentLoaded', updateNavbar);
