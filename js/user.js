let currentUser = null;
let userCampaigns = [];
let userPledges = [];

document.addEventListener('DOMContentLoaded', () => {
  if (!requireAuth()) return;
  currentUser = getCurrentUser();
  const userNameEl = document.getElementById('user-name');
  if (userNameEl) {
    userNameEl.textContent = currentUser.name || currentUser.email;
  }

  loadUserData();
  setupTabs();
  setupImagePreview();
  setupDeadlineValidation();
});

function setupTabs() {
  const links = document.querySelectorAll('.sidebar-link');
  links.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const tab = link.dataset.tab;

      links.forEach(l => l.classList.remove('active'));
      link.classList.add('active');

      document.querySelectorAll('.tab-content').forEach(t => t.classList.add('hidden'));
      const targetTab = document.getElementById(`tab-${tab}`);
      if (targetTab) {
        targetTab.classList.remove('hidden');
      }
    });
  });
}

function refreshUserData() {
  loadUserData();
  showToast('Dashboard refreshed', 'success');
}

async function loadUserData() {
  try {
    // Load user's campaigns
    const campaigns = await campaignsAPI.getByCreator(currentUser.id);
    userCampaigns = campaigns;
    
    // Load user's pledges
    const pledges = await pledgesAPI.getByUser(currentUser.id);
    userPledges = pledges;

    // Render overview stats
    renderUserStats(campaigns, pledges);

    // Render campaigns
    renderUserCampaigns(campaigns);

    // Render pledges
    renderUserPledges(pledges);

  } catch (error) {
    showToast('Failed to load data', 'error');
    console.error('User data error:', error);
  }
}

function renderUserStats(campaigns, pledges) {
  const statsGrid = document.getElementById('user-stats-grid');
  if (!statsGrid) return;

  const totalRaised = campaigns.reduce((sum, c) => sum + (c.currentAmount || 0), 0);
  const totalGoal = campaigns.reduce((sum, c) => sum + c.goal, 0);
  const totalPledged = pledges.reduce((sum, p) => sum + (p.amount || 0), 0);
  const activeCampaigns = campaigns.filter(c => c.isApproved && daysRemaining(c.deadline) > 0).length;
  const pendingCampaigns = campaigns.filter(c => !c.isApproved).length;

  statsGrid.innerHTML = `
    <div class="card stat-card stat-card-primary">
      <div class="stat-icon">
        <i class="fas fa-bullhorn"></i>
      </div>
      <div class="stat-content">
        <div class="stat-value">${campaigns.length}</div>
        <div class="stat-label">My Campaigns</div>
        <div class="stat-change ${pendingCampaigns > 0 ? 'warning' : 'positive'}">${activeCampaigns} active</div>
      </div>
    </div>
    <div class="card stat-card stat-card-success">
      <div class="stat-icon">
        <i class="fas fa-dollar-sign"></i>
      </div>
      <div class="stat-content">
        <div class="stat-value">${formatCurrency(totalRaised)}</div>
        <div class="stat-label">Total Raised</div>
        <div class="stat-change">of ${formatCurrency(totalGoal)}</div>
      </div>
    </div>
    <div class="card stat-card stat-card-info">
      <div class="stat-icon">
        <i class="fas fa-hand-holding-usd"></i>
      </div>
      <div class="stat-content">
        <div class="stat-value">${formatCurrency(totalPledged)}</div>
        <div class="stat-label">Total Pledged</div>
        <div class="stat-change positive">${pledges.length} contributions</div>
      </div>
    </div>
    <div class="card stat-card stat-card-warning">
      <div class="stat-icon">
        <i class="fas fa-clock"></i>
      </div>
      <div class="stat-content">
        <div class="stat-value">${pendingCampaigns}</div>
        <div class="stat-label">Pending Approval</div>
        <div class="stat-change">Awaiting review</div>
      </div>
    </div>
  `;
}

function renderUserCampaigns(campaigns) {
  const campaignsGrid = document.getElementById('my-campaigns-grid');
  if (!campaignsGrid) return;

  if (campaigns.length === 0) {
    campaignsGrid.innerHTML = `
      <div class="empty-state-card">
        <div class="empty-icon">
          <i class="fas fa-bullhorn"></i>
        </div>
        <h3>No Campaigns Yet</h3>
        <p>You haven't created any campaigns yet. Start your fundraising journey today!</p>
        <button class="btn btn-primary" onclick="document.querySelector('[data-tab=create]').click()">
          <i class="fas fa-plus"></i> Create Your First Campaign
        </button>
      </div>
    `;
    return;
  }

  campaignsGrid.innerHTML = campaigns.map(campaign => {
    const progress = calculateProgress(campaign.currentAmount || 0, campaign.goal);
    const days = daysRemaining(campaign.deadline);
    const isExpired = days === 0;
    
    return `
      <article class="card campaign-card dashboard-campaign-card">
        <div class="campaign-image-wrapper">
          <img src="${campaign.image || 'https://via.placeholder.com/400x200?text=Campaign'}" 
               alt="${campaign.title}" 
               class="campaign-image"
               onerror="this.src='https://via.placeholder.com/400x200?text=Campaign'">
          <div class="campaign-status-overlay">
            <span class="badge ${campaign.isApproved ? 'badge-success' : 'badge-warning'}">
              ${campaign.isApproved ? 'Approved' : 'Pending'}
            </span>
          </div>
        </div>
        <div class="campaign-card-content">
          <div class="campaign-header">
            <span class="campaign-category">${campaign.category || 'General'}</span>
            ${isExpired ? '<span class="badge badge-danger">Expired</span>' : ''}
          </div>
          <h3 class="campaign-title">${campaign.title}</h3>
          <div class="campaign-progress">
            <div class="progress-bar">
              <div class="progress-fill" style="width: ${progress}%"></div>
            </div>
            <div class="progress-stats">
              <span class="progress-amount">${formatCurrency(campaign.currentAmount || 0)}</span>
              <span class="progress-goal">of ${formatCurrency(campaign.goal)}</span>
            </div>
            <div class="progress-percentage">${Math.round(progress)}% funded</div>
          </div>
          <div class="campaign-footer">
            <div class="campaign-meta">
              <span><i class="fas fa-calendar"></i> ${days} days left</span>
            </div>
            <a href="./campaign.html?id=${campaign.id}" class="btn btn-secondary btn-sm">
              <i class="fas fa-eye"></i> View
            </a>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

async function renderUserPledges(pledges) {
  const pledgesTbody = document.getElementById('pledges-table-body');
  if (!pledgesTbody) return;

  if (pledges.length === 0) {
    pledgesTbody.innerHTML = `
      <tr>
        <td colspan="4" class="empty-state">
          <div class="empty-state-inline">
            <i class="fas fa-hand-holding-usd"></i>
            <p>You haven't made any pledges yet.</p>
            <a href="./index.html" class="btn btn-primary btn-sm">Browse Campaigns</a>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  // Fetch campaign details for each pledge
  const campaignDetails = await Promise.all(
    pledges.map(p => campaignsAPI.getById(p.campaignId).catch(() => null))
  );

  pledgesTbody.innerHTML = pledges.map((pledge, i) => {
    const campaign = campaignDetails[i];
    const date = pledge.createdAt ? formatDate(pledge.createdAt) : 'N/A';
    
    return `
      <tr>
        <td>
          ${campaign ? `
            <a href="./campaign.html?id=${campaign.id}" class="campaign-link">
              <div class="campaign-link-content">
                <img src="${campaign.image || 'https://via.placeholder.com/50?text=C'}" 
                     alt="${campaign.title}" 
                     class="campaign-thumbnail"
                     onerror="this.src='https://via.placeholder.com/50?text=C'">
                <span>${campaign.title}</span>
              </div>
            </a>
          ` : '<span class="text-muted">Unknown Campaign</span>'}
        </td>
        <td><strong class="amount-text">${formatCurrency(pledge.amount)}</strong></td>
        <td>${date}</td>
        <td><span class="badge badge-success">Completed</span></td>
      </tr>
    `;
  }).join('');
}

function setupImagePreview() {
  const imageInput = document.getElementById('image');
  const previewContainer = document.getElementById('image-preview');
  const previewImg = document.getElementById('preview-img');

  if (!imageInput || !previewContainer || !previewImg) return;

  imageInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        showToast('Image size must be less than 5MB', 'warning');
        imageInput.value = '';
        return;
      }
      
      const base64 = await fileToBase64(file);
      previewImg.src = base64;
      previewContainer.style.display = 'block';
    } else {
      previewContainer.style.display = 'none';
    }
  });
}

function removeImagePreview() {
  const imageInput = document.getElementById('image');
  const previewContainer = document.getElementById('image-preview');
  
  if (imageInput) imageInput.value = '';
  if (previewContainer) previewContainer.style.display = 'none';
}

function setupDeadlineValidation() {
  const deadlineInput = document.getElementById('deadline');
  const today = new Date().toISOString().split('T')[0];
  deadlineInput.min = today;
}

const createForm = document.getElementById('create-campaign-form');
if (createForm) {
  createForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const title = document.getElementById('title').value.trim();
    const description = document.getElementById('description').value.trim();
    const goal = parseFloat(document.getElementById('goal').value);
    const deadline = document.getElementById('deadline').value;
    const category = document.getElementById('category').value;
    const imageFile = document.getElementById('image').files[0];

    // Validation
    if (!title || title.length < 5) {
      showToast('Title must be at least 5 characters', 'warning');
      return;
    }

    if (!description || description.length < 20) {
      showToast('Description must be at least 20 characters', 'warning');
      return;
    }

    if (goal < 100) {
      showToast('Goal must be at least $100', 'warning');
      return;
    }

    if (!isFutureDate(deadline)) {
      showToast('Deadline must be in the future', 'warning');
      return;
    }

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating...';

    try {
      let imageBase64 = null;
      if (imageFile) {
        if (imageFile.size > 5 * 1024 * 1024) {
          showToast('Image size must be less than 5MB', 'warning');
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalText;
          return;
        }
        imageBase64 = await fileToBase64(imageFile);
      }

      const campaignData = {
        title,
        description,
        goal,
        currentAmount: 0,
        deadline,
        category,
        image: imageBase64,
        creatorId: currentUser.id,
        isApproved: false,
      };

      await campaignsAPI.create(campaignData);
      showToast('Campaign created successfully! Pending admin approval.', 'success');

      // Reset form
      e.target.reset();
      const previewContainer = document.getElementById('image-preview');
      if (previewContainer) previewContainer.style.display = 'none';

      // Switch to campaigns tab
      const campaignsTab = document.querySelector('[data-tab=campaigns]');
      if (campaignsTab) campaignsTab.click();
      loadUserData();

    } catch (error) {
      showToast('Failed to create campaign', 'error');
      console.error('Create campaign error:', error);
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
  });
}