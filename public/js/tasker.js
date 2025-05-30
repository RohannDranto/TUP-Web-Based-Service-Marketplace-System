// Tasker Homepage: Create Gig Modal Logic

// Define the base URL for your API
const API_BASE_URL = 'http://localhost:3001'; // Or your actual backend URL

let selectedGigImages = []; // Stores File objects for images
const MAX_IMAGES = 3;
// let selectedGigVideo = null; // For later video implementation

function handleImageError(imgElement) {
  imgElement.onerror = null;
  imgElement.src = 'images/default-avatar.png'; // Ensure this path is correct relative to tasker.html
  if (imgElement.closest && imgElement.closest(".avatar-container")) {
    const initialDiv = imgElement.closest(".avatar-container").querySelector(".provider-avatar-initial");
    if(initialDiv) initialDiv.style.display = 'flex';
  }
}

document.addEventListener('DOMContentLoaded', function() {
  const modalBg = document.getElementById('gig-modal-bg');
  const gigForm = document.getElementById('gig-form');
  const gigImageInput = document.getElementById('gig-image');
  const gigImageLink = document.getElementById('gig-image-link');
  const gigImagePreviewsContainer = document.getElementById('gig-image-previews');

  // Event delegation for dynamically added/static elements
  document.body.addEventListener('click', function(event) {
    if (event.target.matches('#open-gig-modal') || event.target.closest('#open-gig-modal')) {
      if (modalBg) modalBg.classList.add('active');
    }
    if (event.target.matches('#close-gig-modal') || (modalBg && event.target === modalBg && modalBg.classList.contains('active'))) {
      if (modalBg) modalBg.classList.remove('active');
      if (gigForm) gigForm.reset();
      resetGigFormMedia();
    }
    const gigDetailsModal = document.getElementById('gig-details-modal');
    if (event.target.matches('#close-gig-details-modal')) {
        if (gigDetailsModal) gigDetailsModal.classList.remove('active');
    }
    if (gigDetailsModal && event.target === gigDetailsModal && gigDetailsModal.classList.contains('active')) {
        gigDetailsModal.classList.remove('active');
    }
  });

  if (gigImageLink && gigImageInput) {
    gigImageLink.addEventListener('click', function(e) {
      e.preventDefault();
      if (selectedGigImages.length < MAX_IMAGES) {
        gigImageInput.click();
      } else {
        alert(`You can only upload a maximum of ${MAX_IMAGES} images.`);
      }
    });
    gigImageInput.addEventListener('change', function(e) {
      const files = e.target.files;
      let currentImageCount = selectedGigImages.length;
      for (let i = 0; i < files.length; i++) {
        if (currentImageCount >= MAX_IMAGES) {
          alert(`Maximum ${MAX_IMAGES} images allowed. Some files were not added.`);
          break;
        }
        const file = files[i];
        if (file.type.startsWith('image/')) {
          selectedGigImages.push(file);
          renderImagePreview(file);
          currentImageCount++;
        }
      }
      gigImageInput.value = '';
      updateImageLinkState();
    });
  }

  function renderImagePreview(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
      const previewWrapper = document.createElement('div');
      previewWrapper.className = 'gig-file-preview-wrapper';
      const img = document.createElement('img');
      img.src = e.target.result;
      img.className = 'gig-file-preview';
      previewWrapper.appendChild(img);
      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'delete-preview-btn';
      deleteBtn.innerHTML = '×';
      deleteBtn.onclick = function() {
        const indexToRemove = selectedGigImages.indexOf(file);
        if (indexToRemove > -1) {
          selectedGigImages.splice(indexToRemove, 1);
        }
        previewWrapper.remove();
        updateImageLinkState();
      };
      previewWrapper.appendChild(deleteBtn);
      if (gigImagePreviewsContainer) gigImagePreviewsContainer.appendChild(previewWrapper);
    };
    reader.readAsDataURL(file);
  }

  function updateImageLinkState() {
    if (!gigImageLink) return;
    if (selectedGigImages.length >= MAX_IMAGES) {
      gigImageLink.classList.add('disabled');
      gigImageLink.textContent = `${MAX_IMAGES} images selected (max)`;
    } else {
      gigImageLink.classList.remove('disabled');
      gigImageLink.textContent = 'Choose image(s)';
    }
  }

  function resetGigFormMedia() {
    selectedGigImages = [];
    if(gigImagePreviewsContainer) gigImagePreviewsContainer.innerHTML = '';
    if(gigImageInput) gigImageInput.value = '';
    updateImageLinkState();
  }

  function showSuccessToast(message) {
    const containerId = 'tasker-toast-container-main';
    let toastContainer = document.getElementById(containerId);

    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.id = containerId;
      toastContainer.className = 'tasker-toast-container'; // Use the class from CSS
      document.body.appendChild(toastContainer);
    }

    const toast = document.createElement('div');
    toast.className = 'tasker-toast success'; // Use classes from CSS
    toast.textContent = message;
    toast.setAttribute('role', 'alert');

    toastContainer.appendChild(toast);

    // Trigger the animation
    setTimeout(() => {
      toast.classList.add('show');
    }, 50); // Small delay to ensure transition is applied

    // Auto-dismiss the toast
    setTimeout(() => {
      toast.classList.remove('show');
      // Remove the toast from DOM after transition
      toast.addEventListener('transitionend', () => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
        // If container is empty, remove it as well (optional)
        if (toastContainer.childElementCount === 0) {
            // Commenting out container removal to allow multiple toasts to appear sequentially without the container disappearing and reappearing.
            // if (toastContainer.parentNode) {
            // toastContainer.parentNode.removeChild(toastContainer);
            // }
        }
      }, { once: true });
    }, 3000); // Duration toast is visible (3 seconds)
  }

  if (gigForm) {
    gigForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      const type = document.getElementById('gig-type').value;
      const name = document.getElementById('gig-name').value.trim();
      const rate = document.getElementById('gig-rate').value;
      const desc = document.getElementById('gig-description').value.trim();
      const tags = document.getElementById('gig-tags').value.trim();
      if (!type || !name || !rate || !desc) {
        alert('Please fill in all required fields (Type, Name, Rate, Description).');
        return;
      }
      if (selectedGigImages.length === 0) {
        alert('Please upload at least one image for your gig.');
        return;
      }
      const formData = new FormData();
      formData.append('type', type);
      formData.append('name', name);
      formData.append('rate', rate);
      formData.append('description', desc);
      if (tags) formData.append('tags', tags);
      selectedGigImages.forEach((file) => {
        formData.append('images', file, file.name);
      });
      const token = localStorage.getItem('token');
      try {
        const response = await fetch(`${API_BASE_URL}/api/services`, { // CORRECTED URL
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formData
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Error creating gig');
        showSuccessToast('Gig created successfully!');
        if (modalBg) modalBg.classList.remove('active');
        gigForm.reset();
        resetGigFormMedia();
        loadActiveGigs();
      } catch (err) {
        alert(`Error creating gig: ${err.message}`);
        console.error('Gig creation error:', err);
      }
    });
  }

  const seeAllLink = document.querySelector('.see-all');
  if (seeAllLink) {
    seeAllLink.addEventListener('click', function(e) {
      e.preventDefault();
      const gigsSection = document.getElementById('active-gigs-list');
      if (gigsSection) gigsSection.scrollIntoView({ behavior: 'smooth' });
    });
  }

  function showGigDetails(gig) {
    // ... (showGigDetails function needs its fetch call updated if it makes one, currently it does not)
    // This function mainly populates HTML from a passed `gig` object.
    // If `gig.imageUrls` are relative, they should be prefixed with API_BASE_URL or be server-relative paths like /uploads/...
    const modalBg = document.getElementById('gig-details-modal');
    const detailsContent = document.getElementById('gig-details-content');
    const editForm = document.getElementById('gig-edit-form'); // Ensure this element exists or handle if not
    const closeButton = document.getElementById('close-gig-details-modal');
    const editButton = document.getElementById('edit-gig-button');
    const deleteButton = document.getElementById('delete-gig-button-details');
    const imagesContainer = document.getElementById('gig-detail-images');
    const titleEl = document.getElementById('gig-detail-title');
    const categoryEl = document.getElementById('gig-detail-category');
    const priceEl = document.getElementById('gig-detail-price');
    const descriptionEl = document.getElementById('gig-detail-description');
    const tagsEl = document.getElementById('gig-detail-tags');

    if (!modalBg || !detailsContent || !closeButton || !editButton || !deleteButton || !imagesContainer || !titleEl || !categoryEl || !priceEl || !descriptionEl || !tagsEl) {
      console.error('One or more elements for the gig details modal are missing.');
      return;
    }

    if(editForm) editForm.style.display = 'none'; // Hide edit form if it exists
    detailsContent.style.display = 'block';

    titleEl.textContent = gig.name || 'N/A';
    categoryEl.textContent = gig.type || 'N/A';
    priceEl.textContent = gig.rate !== undefined ? gig.rate : 'N/A';
    descriptionEl.textContent = gig.description || 'N/A';
    tagsEl.textContent = (gig.tags && gig.tags.length > 0) ? gig.tags.join(', ') : 'No tags';

    imagesContainer.innerHTML = '';
    if (gig.imageUrls && gig.imageUrls.length > 0) {
      gig.imageUrls.forEach(url => {
        const img = document.createElement('img');
        // Assuming URL from backend is server-relative like /uploads/gig_images/file.jpg
        // Or if it's an absolute URL already, it will be used directly.
        img.src = url.startsWith('http') ? url : `${API_BASE_URL}${url.startsWith('/') ? url : '/' + url}`;
        img.alt = gig.name;
        img.className = 'gig-detail-thumbnail';
        img.onerror = () => { img.style.display = 'none'; console.error("Failed to load gig detail image:", img.src); };
        imagesContainer.appendChild(img);
      });
    } else {
      imagesContainer.textContent = 'No images provided.';
      imagesContainer.style.color = '#888';
    }
    
    // Re-attach listeners to avoid multiple bindings if function is called repeatedly on same modal
    const newDeleteButton = deleteButton.cloneNode(true);
    deleteButton.parentNode.replaceChild(newDeleteButton, deleteButton);
    const newEditButton = editButton.cloneNode(true);
    editButton.parentNode.replaceChild(newEditButton, editButton);
    const newCloseButton = closeButton.cloneNode(true);
    closeButton.parentNode.replaceChild(newCloseButton, closeButton);

    newCloseButton.onclick = () => modalBg.classList.remove('active');
    newDeleteButton.onclick = async () => {
      if (confirm('Are you sure you want to delete this gig?')) {
        try {
          const token = localStorage.getItem('token');
          const res = await fetch(`${API_BASE_URL}/api/services/${gig._id}`, { // CORRECTED URL
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (res.ok) {
            modalBg.classList.remove('active');
            loadActiveGigs();
            showSuccessToast('Gig deleted successfully!');
          } else {
            const errorData = await res.json().catch(() => ({}));
            alert(`Failed to delete gig: ${errorData.message || res.statusText}`);
          }
        } catch (err) {
          console.error('Error deleting gig:', err);
          alert('An error occurred while deleting the gig.');
        }
      }
    };
    newEditButton.onclick = () => {
      console.log('Edit button clicked for gig:', gig);
      alert('Edit functionality is not fully implemented yet.');
    };
    modalBg.classList.add('active');
  }

  const activeGigsList = document.getElementById('active-gigs-list');
  if (activeGigsList) {
    activeGigsList.addEventListener('click', function(e) {
      let card = e.target.closest('.active-gig-card');
      if (card && card.gigData) {
        showGigDetails(card.gigData);
      }
    });
  }

  loadActiveGigs();
  loadRecentActivity();
});

async function loadActiveGigs() {
  const activeGigsList = document.getElementById('active-gigs-list');
  if (!activeGigsList) return;
  activeGigsList.innerHTML = '';
  const token = localStorage.getItem('token');
  try {
    const response = await fetch(`${API_BASE_URL}/api/services`, { // CORRECTED URL
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Error fetching gigs');
    if (data.gigs && data.gigs.length > 0) {
      data.gigs.forEach(gig => {
        const gigCard = document.createElement('div');
        gigCard.className = 'active-gig-card';
        let displayImageUrl = 'images/default-avatar.png'; // Default fallback
        if (gig.imageUrls && gig.imageUrls.length > 0) {
            // Assuming imageUrls from backend are server-relative like /uploads/gig_images/file.jpg
            const firstImageUrl = gig.imageUrls[0];
            displayImageUrl = firstImageUrl.startsWith('http') ? firstImageUrl : `${API_BASE_URL}${firstImageUrl.startsWith('/') ? firstImageUrl : '/' + firstImageUrl}`;
        }
        gigCard.innerHTML = `
          <img src="${displayImageUrl}" alt="${gig.name}" class="active-gig-image" onerror="this.onerror=null; this.src='images/default-avatar.png';" />
          <div class="active-gig-title">${gig.name}</div>
        `;
        gigCard.style.cursor = 'pointer';
        gigCard.gigData = gig; // Store full gig data on the element
        activeGigsList.appendChild(gigCard);
      });
    } else {
      activeGigsList.innerHTML = '<div style="color:#888;text-align:center;padding:1.5rem;">No active gigs yet.</div>';
    }
  } catch (err) {
    console.error('Failed to load active gigs:', err);
    activeGigsList.innerHTML = `<div style="color:#b53f42;text-align:center;padding:1.5rem;">Failed to load gigs. ${err.message}</div>`;
  }
}

async function loadRecentActivity() {
  const activityContainer = document.querySelector('.recent-services');
  if (!activityContainer) {
    console.error('Recent activity container .recent-services not found');
    return;
  }
  const token = localStorage.getItem('token');
  const createGigCardHTML = `
    <div class="service-card-large create-gig-card-red">
      <div class="gig-icon"><i class="fa-solid fa-plus"></i></div>
      <div class="gig-title">Create a New Gig</div>
      <div class="gig-desc">Showcase your skills and start earning by offering your services to fellow students. Click below to get started!</div>
      <button id="open-gig-modal" class="create-gig-btn"><i class="fa-solid fa-plus"></i> Create a Gig</button>
    </div>`;
  activityContainer.classList.remove('no-activity');
  if (!token) {
    activityContainer.innerHTML = '<p style="padding: 1rem; text-align: center; color: #666;">Please log in to see your activity.</p>';
    activityContainer.classList.add('no-activity');
    activityContainer.insertAdjacentHTML('beforeend', createGigCardHTML);
    return;
  }
  try {
    const response = await fetch(`${API_BASE_URL}/api/orders/tasker/recent`, { // CORRECTED URL
      headers: { 'Authorization': `Bearer ${token}` }
    });
    activityContainer.innerHTML = '';
    activityContainer.classList.remove('no-activity');
    if (!response.ok) {
      console.error(`Error fetching recent activity: ${response.status} ${response.statusText}`);
      let errorMsg = 'Could not load recent activity.';
      try {
        const errData = await response.json();
        if(errData && errData.message) errorMsg = errData.message;
      } catch(e) {/* ignore */}
      activityContainer.innerHTML = `<p style="padding: 1rem; text-align: center; color: #a00;">${errorMsg}</p>`;
      activityContainer.classList.add('no-activity');
      activityContainer.insertAdjacentHTML('beforeend', createGigCardHTML);
      return;
    }
    const data = await response.json();
    const activities = data.recentActivity || [];
    if (activities.length === 0) {
      activityContainer.innerHTML = '<p style="padding: 1rem; text-align: center; color: #666;">No recent activity found.</p>';
      activityContainer.classList.add('no-activity');
    } else {
      activityContainer.classList.remove('no-activity');
      activities.forEach(activity => {
        const card = document.createElement('div');
        card.className = 'service-card-large';
        let gigImageUrl = 'images/default-avatar.png'; // Default fallback
        if (activity.gig && activity.gig.imageUrl) { // Note: schema for Order.js uses 'gig.imageUrl' for a single image
            const gigImg = activity.gig.imageUrl;
            gigImageUrl = gigImg.startsWith('http') ? gigImg : `${API_BASE_URL}${gigImg.startsWith('/') ? gigImg : '/' + gigImg}`;
        }
        const title = `Completed: ${activity.gig?.name || 'Service'} for ${activity.buyer?.firstName || activity.buyer?.username || 'a user'}`;
        const earned = activity.price || 0;
        card.innerHTML = `
          <img src="${gigImageUrl}" alt="${activity.gig?.name || 'Service'}" class="service-image" onerror="this.onerror=null; this.src='images/default-avatar.png';" />
          <div class="service-details">
            <div class="provider-info" data-provider-name="You">
              <div class="avatar-container">
                <img src="images/default-avatar.png" alt="You" class="provider-avatar-img" onerror="handleImageError(this)" />
                <div class="provider-avatar-initial">Y</div>
              </div>
              <div>
                <span class="provider-name">You</span>
              </div>
            </div>
            <p class="service-title">${title}</p>
            <div class="service-footer">
              <span class="rating"><i class="fa-solid fa-star"></i> ${activity.rating || 'N/A'} <span class="rating-count">(${activity.reviewCount || 0})</span></span>
              <span class="price">Earned <span class="price-value">₱${earned.toFixed(2)}</span></span>
            </div>
          </div>`;
        activityContainer.appendChild(card);
      });
    }
    activityContainer.insertAdjacentHTML('beforeend', createGigCardHTML);
  } catch (error) {
    console.error('Catch block: Error loading recent activity:', error);
    activityContainer.innerHTML = `<p style="padding: 1rem; text-align: center; color: #a00;">Could not load recent activity (network error). ${error.message}</p>`;
    activityContainer.classList.add('no-activity');
    activityContainer.insertAdjacentHTML('beforeend', createGigCardHTML);
  }
}