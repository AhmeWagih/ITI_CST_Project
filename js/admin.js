// Global data storage
let allUsers = [];
let allCampaigns = [];
let allPledges = [];

// Protect admin route
document.addEventListener('DOMContentLoaded', () => {
  if (!requireAdmin()) return;
  
  const currentUser = getCurrentUser();
  if (currentUser) {
    const adminNameEl = document.getElementById('admin-name');
    if (adminNameEl) {
      adminNameEl.textContent = currentUser.name || currentUser.email;
    }
  }
  
  loadDashboard();
  setupTabs();
  setupSearch();
});

function setupTabs() {
  const links = document.querySelectorAll('.sidebar-link');
  links.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const tab = link.dataset.tab;

      // Update active state
      links.forEach(l => l.classList.remove('active'));
      link.classList.add('active');

      // Show corresponding tab
      document.querySelectorAll('.tab-content').forEach(t => t.classList.add('hidden'));
      const targetTab = document.getElementById(`tab-${tab}`);
      if (targetTab) {
        targetTab.classList.remove('hidden');
      }
    });
  });
}

async function loadDashboard() {
  try {
    const [users, campaigns, pledges] = await Promise.all([
      usersAPI.getAll(),
      campaignsAPI.getAll(),
      pledgesAPI.getAll()
    ]);

    // Store globally for filtering
    allUsers = users;
    allCampaigns = campaigns;
    allPledges = pledges;

    // Render overview stats
    renderOverviewStats(users, campaigns, pledges);

    // Render recent activity
    renderRecentActivity(campaigns, pledges);

    // Users table
    renderUsersTable(users);

    // Campaigns table
    renderCampaignsTable(campaigns);

    // Pledges table
    renderPledgesTable(pledges, campaigns, users);

    // Setup filters
    setupFilters(campaigns);

  } catch (error) {
    showToast('Failed to load dashboard data', 'error');
    console.error('Dashboard error:', error);
  }
}

function renderOverviewStats(users, campaigns, pledges) {
  const totalPledged = pledges.reduce((sum, p) => sum + (p.amount || 0), 0);
  const activeUsers = users.filter(u => u.isActive !== false).length;
  const approvedCampaigns = campaigns.filter(c => c.isApproved).length;
  const pendingCampaigns = campaigns.filter(c => !c.isApproved).length;
  const avgPledge = pledges.length > 0 ? totalPledged / pledges.length : 0;

  document.getElementById('stats-grid').innerHTML = `
    <div class="card stat-card stat-card-primary">
      <div class="stat-icon">
        <i class="fas fa-users"></i>
      </div>
      <div class="stat-content">
        <div class="stat-value">${users.length}</div>
        <div class="stat-label">Total Users</div>
        <div class="stat-change positive">${activeUsers} active</div>
      </div>
    </div>
    <div class="card stat-card stat-card-success">
      <div class="stat-icon">
        <i class="fas fa-bullhorn"></i>
      </div>
      <div class="stat-content">
        <div class="stat-value">${campaigns.length}</div>
        <div class="stat-label">Total Campaigns</div>
        <div class="stat-change ${pendingCampaigns > 0 ? 'warning' : 'positive'}">${pendingCampaigns} pending</div>
      </div>
    </div>
    <div class="card stat-card stat-card-warning">
      <div class="stat-icon">
        <i class="fas fa-clock"></i>
      </div>
      <div class="stat-content">
        <div class="stat-value">${pendingCampaigns}</div>
        <div class="stat-label">Pending Approval</div>
        <div class="stat-change">Needs review</div>
      </div>
    </div>
    <div class="card stat-card stat-card-info">
      <div class="stat-icon">
        <i class="fas fa-dollar-sign"></i>
      </div>
      <div class="stat-content">
        <div class="stat-value">${formatCurrency(totalPledged)}</div>
        <div class="stat-label">Total Pledged</div>
        <div class="stat-change positive">Avg: ${formatCurrency(avgPledge)}</div>
      </div>
    </div>
  `;
}

function renderRecentActivity(campaigns, pledges) {
  // Get recent campaigns and pledges
  const recentCampaigns = [...campaigns]
    .sort((a, b) => new Date(b.createdAt || b.id) - new Date(a.createdAt || a.id))
    .slice(0, 5);
  
  const recentPledges = [...pledges]
    .sort((a, b) => new Date(b.createdAt || b.id) - new Date(a.createdAt || a.id))
    .slice(0, 5);

  const activityList = document.getElementById('recent-activity');
  if (!activityList) return;

  const activities = [
    ...recentCampaigns.map(c => ({
      type: 'campaign',
      text: `New campaign: ${c.title}`,
      status: c.isApproved ? 'approved' : 'pending',
      time: c.createdAt || 'Recently'
    })),
    ...recentPledges.slice(0, 3).map(p => ({
      type: 'pledge',
      text: `New pledge: ${formatCurrency(p.amount)}`,
      status: 'completed',
      time: p.createdAt || 'Recently'
    }))
  ].sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 8);

  if (activities.length === 0) {
    activityList.innerHTML = '<p class="empty-state">No recent activity</p>';
    return;
  }

  activityList.innerHTML = activities.map(activity => `
    <div class="activity-item">
      <div class="activity-icon ${activity.type === 'campaign' ? 'campaign' : 'pledge'}">
        <i class="fas fa-${activity.type === 'campaign' ? 'bullhorn' : 'hand-holding-usd'}"></i>
      </div>
      <div class="activity-content">
        <p class="activity-text">${activity.text}</p>
        <span class="activity-time">${activity.time}</span>
      </div>
      <span class="badge badge-${activity.status === 'approved' || activity.status === 'completed' ? 'success' : 'warning'}">
        ${activity.status}
      </span>
    </div>
  `).join('');
}

function setupFilters(campaigns) {
  const campaignFilter = document.getElementById('campaign-filter');
  if (campaignFilter) {
    campaignFilter.addEventListener('change', (e) => {
      const filter = e.target.value;
      let filtered = campaigns;
      if (filter === 'pending') filtered = campaigns.filter(c => !c.isApproved);
      else if (filter === 'approved') filtered = campaigns.filter(c => c.isApproved);
      renderCampaignsTable(filtered);
    });
  }
}

function setupSearch() {
  // User search
  const userSearch = document.getElementById('user-search');
  if (userSearch) {
    userSearch.addEventListener('input', debounce((e) => {
      const query = e.target.value.toLowerCase();
      const filtered = allUsers.filter(user => 
        user.name?.toLowerCase().includes(query) ||
        user.email?.toLowerCase().includes(query)
      );
      renderUsersTable(filtered);
    }, 300));
  }

  // Campaign search
  const campaignSearch = document.getElementById('campaign-search');
  if (campaignSearch) {
    campaignSearch.addEventListener('input', debounce((e) => {
      const query = e.target.value.toLowerCase();
      const filter = document.getElementById('campaign-filter')?.value || '';
      let filtered = allCampaigns.filter(c => 
        c.title?.toLowerCase().includes(query) ||
        c.description?.toLowerCase().includes(query)
      );
      if (filter === 'pending') filtered = filtered.filter(c => !c.isApproved);
      else if (filter === 'approved') filtered = filtered.filter(c => c.isApproved);
      renderCampaignsTable(filtered);
    }, 300));
  }

  // Pledge search
  const pledgeSearch = document.getElementById('pledge-search');
  if (pledgeSearch) {
    pledgeSearch.addEventListener('input', debounce((e) => {
      const query = e.target.value.toLowerCase();
      const filtered = allPledges.filter(pledge => 
        pledge.id.toString().includes(query) ||
        pledge.amount.toString().includes(query)
      );
      renderPledgesTable(filtered, allCampaigns, allUsers);
    }, 300));
  }
}

function refreshDashboard() {
  loadDashboard();
  showToast('Dashboard refreshed', 'success');
}

function renderUsersTable(users) {
  const tbody = document.getElementById('users-table-body');
  if (users.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No users found</td></tr>';
    return;
  }
  tbody.innerHTML = users.map(user => `
        <tr>
          <td><strong>#${user.id}</strong></td>
          <td>
            <div class="user-cell">
              <div class="user-avatar-small">
                <i class="fas fa-user"></i>
              </div>
              <span>${user.name || 'N/A'}</span>
            </div>
          </td>
          <td>${user.email}</td>
          <td><span class="badge ${user.role === 'admin' ? 'badge-warning' : 'badge-success'}">${user.role || 'user'}</span></td>
          <td><span class="badge ${user.isActive !== false ? 'badge-success' : 'badge-danger'}">${user.isActive !== false ? 'Active' : 'Banned'}</span></td>
          <td>
            <div class="action-buttons">
              ${user.role !== 'admin' ? `
                <button class="btn btn-sm ${user.isActive !== false ? 'btn-danger' : 'btn-success'}" 
                        onclick="toggleUserStatus(${user.id}, ${user.isActive !== false})"
                        title="${user.isActive !== false ? 'Ban user' : 'Unban user'}">
                  <i class="fas fa-${user.isActive !== false ? 'ban' : 'check'}"></i>
                  ${user.isActive !== false ? 'Ban' : 'Unban'}
                </button>
              ` : '<span class="text-muted">—</span>'}
            </div>
          </td>
        </tr>
      `).join('');
}

async function renderCampaignsTable(campaigns) {
  const tbody = document.getElementById('campaigns-table-body');
  if (campaigns.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No campaigns found</td></tr>';
    return;
  }

  // Get creator names
  const creatorIds = [...new Set(campaigns.map(c => c.creatorId))];
  const creators = {};
  try {
    await Promise.all(creatorIds.map(async (id) => {
      try {
        const user = await usersAPI.getById(id);
        creators[id] = user.name || user.email || `User #${id}`;
      } catch {
        creators[id] = `User #${id}`;
      }
    }));
  } catch (error) {
    console.error('Error fetching creators:', error);
  }

  tbody.innerHTML = campaigns.map(campaign => {
    const progress = calculateProgress(campaign.currentAmount || 0, campaign.goal);
    return `
        <tr>
          <td><strong>#${campaign.id}</strong></td>
          <td>
            <a href="./campaign.html?id=${campaign.id}" class="campaign-link">
              ${campaign.title}
            </a>
          </td>
          <td>${creators[campaign.creatorId] || `User #${campaign.creatorId}`}</td>
          <td>${formatCurrency(campaign.goal)}</td>
          <td>
            <div class="progress-info">
              <span class="progress-text">${formatCurrency(campaign.currentAmount || 0)}</span>
              <div class="progress-bar-small">
                <div class="progress-fill" style="width: ${progress}%"></div>
              </div>
            </div>
          </td>
          <td><span class="badge ${campaign.isApproved ? 'badge-success' : 'badge-warning'}">${campaign.isApproved ? 'Approved' : 'Pending'}</span></td>
          <td>
            <div class="action-buttons">
              ${!campaign.isApproved ? `
                <button class="btn btn-sm btn-success" onclick="approveCampaign(${campaign.id})" title="Approve campaign">
                  <i class="fas fa-check"></i> Approve
                </button>
              ` : `
                <button class="btn btn-sm btn-secondary" onclick="rejectCampaign(${campaign.id})" title="Reject campaign">
                  <i class="fas fa-times"></i> Reject
                </button>
              `}
              <button class="btn btn-sm btn-danger" onclick="deleteCampaign(${campaign.id})" title="Delete campaign">
                <i class="fas fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
  }).join('');
}

async function renderPledgesTable(pledges, campaigns = [], users = []) {
  const tbody = document.getElementById('pledges-table-body');
  if (pledges.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No pledges found</td></tr>';
    return;
  }

  // Create lookup maps
  const campaignMap = {};
  campaigns.forEach(c => campaignMap[c.id] = c);
  const userMap = {};
  users.forEach(u => userMap[u.id] = u);

  tbody.innerHTML = pledges.map(pledge => {
    const campaign = campaignMap[pledge.campaignId];
    const user = userMap[pledge.userId];
    const date = pledge.createdAt ? formatDate(pledge.createdAt) : 'N/A';
    
    return `
        <tr>
          <td><strong>#${pledge.id}</strong></td>
          <td>
            <div class="user-cell">
              <div class="user-avatar-small">
                <i class="fas fa-user"></i>
              </div>
              <span>${user ? (user.name || user.email) : `User #${pledge.userId}`}</span>
            </div>
          </td>
          <td>
            ${campaign ? `
              <a href="./campaign.html?id=${campaign.id}" class="campaign-link">
                ${campaign.title}
              </a>
            ` : `Campaign #${pledge.campaignId}`}
          </td>
          <td><strong class="amount-text">${formatCurrency(pledge.amount)}</strong></td>
        </tr>
      `;
  }).join('');
}

async function toggleUserStatus(userId, currentStatus) {
  if (!confirm(`Are you sure you want to ${currentStatus ? 'ban' : 'unban'} this user?`)) return;
  
  try {
    await usersAPI.update(userId, { isActive: !currentStatus });
    showToast(`User ${currentStatus ? 'banned' : 'unbanned'} successfully`, 'success');
    loadDashboard();
  } catch (error) {
    showToast('Failed to update user status', 'error');
    console.error('Error updating user status:', error);
  }
}

async function approveCampaign(campaignId) {
  if (!confirm('Are you sure you want to approve this campaign?')) return;
  
  try {
    await campaignsAPI.update(campaignId, { isApproved: true });
    showToast('Campaign approved successfully', 'success');
    loadDashboard();
  } catch (error) {
    showToast('Failed to approve campaign', 'error');
    console.error('Error approving campaign:', error);
  }
}

async function rejectCampaign(campaignId) {
  if (!confirm('Are you sure you want to reject this campaign?')) return;
  
  try {
    await campaignsAPI.update(campaignId, { isApproved: false });
    showToast('Campaign rejected', 'success');
    loadDashboard();
  } catch (error) {
    showToast('Failed to reject campaign', 'error');
    console.error('Error rejecting campaign:', error);
  }
}

async function deleteCampaign(campaignId) {
  if (!confirm('Are you sure you want to delete this campaign? This action cannot be undone.')) return;
  
  try {
    await campaignsAPI.delete(campaignId);
    showToast('Campaign deleted successfully', 'success');
    loadDashboard();
  } catch (error) {
    showToast('Failed to delete campaign', 'error');
    console.error('Error deleting campaign:', error);
  }
}