let campaign = null;
let selectedAmount = 0;

document.addEventListener('DOMContentLoaded', async () => {
  const urlParams = new URLSearchParams(window.location.search);
  const campaignId = urlParams.get('id');

  if (!campaignId) {
    document.getElementById('campaign-content').innerHTML = '<p class="text-center" style="color: var(--danger);">Campaign not found.</p>';
    return;
  }

  await loadCampaign(campaignId);
});

async function loadCampaign(id) {
  try {
    campaign = await campaignsAPI.getById(id);
    const pledges = await pledgesAPI.getByCampaign(id);

    const progress = calculateProgress(campaign.currentAmount || 0, campaign.goal);
    const days = daysRemaining(campaign.deadline);
    const user = getCurrentUser();
    const canPledge = user && campaign.isApproved && days > 0;

    document.getElementById('campaign-content').innerHTML = `
          <div class="campaign-hero animate-fade-in">
            <div>
              <img src="${campaign.image || 'https://via.placeholder.com/800x450?text=Campaign'}" 
                   alt="${campaign.title}" 
                   class="campaign-main-image"
                   onerror="this.src='https://via.placeholder.com/800x450?text=Campaign'">
              <div class="campaign-meta">
                <div class="meta-item">
                  <div class="meta-value">${pledges.length}</div>
                  <div class="meta-label">Backers</div>
                </div>
                <div class="meta-item">
                  <div class="meta-value">${days}</div>
                  <div class="meta-label">Days Left</div>
                </div>
                <div class="meta-item">
                  <div class="meta-value">${Math.round(progress)}%</div>
                  <div class="meta-label">Funded</div>
                </div>
              </div>
            </div>
            
            <div class="card pledge-card glass">
              <span class="campaign-category">${campaign.category || 'General'}</span>
              <h1 style="font-size: 1.75rem; margin: 1rem 0 0.5rem;">${campaign.title}</h1>
              
              <div class="campaign-progress" style="margin: 1.5rem 0;">
                <div class="progress-bar" style="height: 12px;">
                  <div class="progress-fill" style="width: ${progress}%"></div>
                </div>
                <div class="progress-stats" style="margin-top: 0.75rem;">
                  <span class="progress-amount" style="font-size: 1.25rem;">${formatCurrency(campaign.currentAmount || 0)}</span>
                  <span class="progress-goal">of ${formatCurrency(campaign.goal)} goal</span>
                </div>
              </div>
              
              ${canPledge ? `
                <div class="pledge-section">
                  <p style="margin-bottom: 0.75rem; font-weight: 500;">Select pledge amount:</p>
                  <div class="pledge-amounts">
                    <button class="pledge-amount-btn" onclick="selectAmount(10)">$10</button>
                    <button class="pledge-amount-btn" onclick="selectAmount(25)">$25</button>
                    <button class="pledge-amount-btn" onclick="selectAmount(50)">$50</button>
                    <button class="pledge-amount-btn" onclick="selectAmount(100)">$100</button>
                    <button class="pledge-amount-btn" onclick="selectAmount(250)">$250</button>
                    <button class="pledge-amount-btn" onclick="selectAmount(500)">$500</button>
                  </div>
                  <div class="form-group" style="margin-bottom: 1rem;">
                    <input type="number" id="custom-amount" class="form-input" placeholder="Or enter custom amount" min="1">
                  </div>
                  <button class="btn btn-primary" style="width: 100%;" onclick="openPledgeModal()">Back This Campaign</button>
                </div>
              ` : user ? `
                <p style="color: var(--text-muted); text-align: center;">
                  ${days <= 0 ? 'This campaign has ended.' : 'This campaign is pending approval.'}
                </p>
              ` : `
                <a href="./login.html" class="btn btn-primary" style="width: 100%;">Login to Back This Campaign</a>
              `}
            </div>
          </div>
          
          <div class="card" style="margin-top: 2rem;">
            <h2 style="font-size: 1.25rem; margin-bottom: 1rem;">About This Campaign</h2>
            <p style="color: var(--text-secondary); line-height: 1.8;">${campaign.description}</p>
            
            ${pledges.length > 0 ? `
              <div class="backers-list">
                <h3 style="font-size: 1rem; margin-bottom: 1rem;">Recent Backers</h3>
                ${pledges.slice(0, 5).map(pledge => `
                  <div class="backer-item">
                    <span>Anonymous Backer</span>
                    <span style="color: var(--accent-secondary); font-weight: 600;">${formatCurrency(pledge.amount)}</span>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
        `;
  } catch (error) {
    document.getElementById('campaign-content').innerHTML = '<p class="text-center" style="color: var(--danger);">Failed to load campaign.</p>';
    console.error('Error loading campaign:', error);
  }
}

function selectAmount(amount) {
  selectedAmount = amount;
  document.getElementById('custom-amount').value = '';
  document.querySelectorAll('.pledge-amount-btn').forEach(btn => btn.classList.remove('selected'));
  event.target.classList.add('selected');
}

function openPledgeModal() {
  const customAmount = parseFloat(document.getElementById('custom-amount').value);
  const amount = customAmount > 0 ? customAmount : selectedAmount;

  if (amount <= 0) {
    showToast('Please select or enter a pledge amount', 'warning');
    return;
  }

  selectedAmount = amount;
  document.getElementById('pledge-confirm-amount').textContent = formatCurrency(amount);
  document.getElementById('pledge-modal').classList.add('active');
}

function closePledgeModal() {
  document.getElementById('pledge-modal').classList.remove('active');
}

async function confirmPledge() {
  const user = getCurrentUser();
  if (!user || !campaign) return;

  try {
    // Create pledge
    await pledgesAPI.create({
      userId: user.id,
      campaignId: campaign.id,
      amount: selectedAmount,
    });

    // Update campaign currentAmount
    const newAmount = (campaign.currentAmount || 0) + selectedAmount;
    await campaignsAPI.update(campaign.id, { currentAmount: newAmount });

    closePledgeModal();
    showToast('Thank you for your pledge!', 'success');

    // Reload campaign to show updated amount
    await loadCampaign(campaign.id);
  } catch (error) {
    showToast('Failed to process pledge. Please try again.', 'error');
    console.error('Pledge error:', error);
  }
}