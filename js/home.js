document.addEventListener('DOMContentLoaded', async () => {
  await loadCampaigns();
  setupCategoryFilters();
});

async function loadCampaigns(category = '', query = '') {
  const grid = document.getElementById('campaigns-grid');
  grid.innerHTML = '<p class="text-center" style="grid-column: 1/-1; color: var(--text-muted);">Loading campaigns...</p>';

  try {
    let campaigns;
    if (query) {
      campaigns = await campaignsAPI.search(query);
    } else if (category) {
      campaigns = await campaignsAPI.getByCategory(category);
    } else {
      campaigns = await campaignsAPI.getApproved();
    }

    if (campaigns.length === 0) {
      grid.innerHTML = '<p class="text-center" style="grid-column: 1/-1; color: var(--text-muted);">No campaigns found. Be the first to create one!</p>';
      return;
    }

    grid.innerHTML = campaigns.map(renderCampaignCard).join('');
  } catch (error) {
    grid.innerHTML = '<p class="text-center" style="grid-column: 1/-1; color: var(--danger);">Failed to load campaigns. Please try again later.</p>';
    console.error('Error loading campaigns:', error);
  }
}

function setupCategoryFilters() {
  const buttons = document.querySelectorAll('.category-btn');
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = btn.dataset.category;
      loadCampaigns(currentCategory);
    });
  });
}

function searchCampaigns() {
  const query = document.getElementById('search-input').value.trim();
  loadCampaigns('', query);
}

// Search on Enter key
document.getElementById('search-input').addEventListener('keypress', (e) => {
  if (e.key === 'Enter') searchCampaigns();
});