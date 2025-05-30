const API_BASE_URL = 'http://localhost:3001';

document.addEventListener('DOMContentLoaded', async function() {
  // Get gig ID from URL (e.g., ?id=123)
  const params = new URLSearchParams(window.location.search);
  const gigId = params.get('id');
  if (!gigId) {
    document.getElementById('service-details-container').innerHTML = '<div style="color:#b53f42;">Service not found.</div>';
    return;
  }

  // Fetch gig details
  try {
    const response = await fetch(`http://localhost:3000/api/services/all`);
    const data = await response.json();
    const gig = data.gigs.find(g => g._id === gigId);
    if (!gig) throw new Error('Service not found.');

    // Render service details
    document.getElementById('service-details-container').innerHTML = `
      <div class="service-details-page">
        <div class="service-header">
          <img src="${gig.imageUrl || 'images/default-avatar.png'}" alt="${gig.name}" class="service-details-image" />
          <div class="service-provider">
            <img src="images/default-avatar.png" alt="Provider" class="provider-avatar-img" />
            <span class="provider-name">Provider: ${gig.providerName || 'Unknown'}</span>
          </div>
        </div>
        <h1 class="service-title">${gig.name}</h1>
        <div class="service-category">${gig.type}</div>
        <div class="service-short-desc">${gig.description}</div>
        <hr>
        <div class="service-meta">
          <div><strong>Delivery Time:</strong> 3 days delivery</div>
          <div><strong>Price:</strong> ₱${gig.rate}</div>
          <div><strong>Revisions Included:</strong> 1</div>
        </div>
        <div class="service-reviews">
          <strong>Reviews:</strong>
          <div style="color:#888;">No reviews yet.</div>
        </div>
        <div class="service-actions">
          <button class="buy-now-btn">🛒 Buy Now</button>
          <button class="message-seller-btn">💬 Message Seller</button>
          <button class="close-btn" onclick="window.history.back()">❌ Cancel</button>
        </div>
      </div>
    `;
  } catch (err) {
    document.getElementById('service-details-container').innerHTML = `<div style="color:#b53f42;">${err.message}</div>`;
  }
}); 