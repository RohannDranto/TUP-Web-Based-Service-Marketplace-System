// Tasker Homepage: Create Gig Modal Logic

function handleImageError(imgElement) {
  imgElement.onerror = null;
  imgElement.src = 'images/default-avatar.png';
  if (imgElement.nextElementSibling) {
    imgElement.nextElementSibling.style.display = 'flex';
  }
}

document.addEventListener('DOMContentLoaded', function() {
  const openBtn = document.getElementById('open-gig-modal');
  const modalBg = document.getElementById('gig-modal-bg');
  const closeBtn = document.getElementById('close-gig-modal');
  const gigForm = document.getElementById('gig-form');
  const gigImageInput = document.getElementById('gig-image');

  // Open modal
  openBtn.addEventListener('click', function() {
    modalBg.classList.add('active');
  });

  // Close modal
  closeBtn.addEventListener('click', function() {
    modalBg.classList.remove('active');
    gigForm.reset();
    resetImageLink();
  });
  modalBg.addEventListener('click', function(e) {
    if (e.target === modalBg) {
      modalBg.classList.remove('active');
      gigForm.reset();
      resetImageLink();
    }
  });

  // Custom single-link file input logic
  const imageLink = document.getElementById('gig-image-link');
  gigImageInput.style.display = 'none';
  imageLink.addEventListener('click', function(e) {
    if (!gigImageInput.disabled) {
      e.preventDefault();
      gigImageInput.click();
    } // else, allow default link behavior to open the image
  });
  gigImageInput.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
      imageLink.href = URL.createObjectURL(file);
      imageLink.textContent = file.name;
      imageLink.target = '_blank';
      gigImageInput.disabled = true;
    }
  });
  function resetImageLink() {
    imageLink.href = '#';
    imageLink.textContent = 'Choose an image';
    imageLink.target = '';
    gigImageInput.value = '';
    gigImageInput.disabled = false;
  }

  // Toast function
  function showSuccessToast(message) {
    if (!document.getElementById('gig-success-toast')) {
      const toast = document.createElement('div');
      toast.id = 'gig-success-toast';
      toast.textContent = message;
      toast.style.position = 'fixed';
      toast.style.top = '32px';
      toast.style.left = '50%';
      toast.style.transform = 'translateX(-50%)';
      toast.style.background = '#27ae60';
      toast.style.color = '#fff';
      toast.style.padding = '1rem 2.5rem';
      toast.style.borderRadius = '8px';
      toast.style.fontSize = '1.1rem';
      toast.style.fontWeight = '600';
      toast.style.boxShadow = '0 4px 16px rgba(39,174,96,0.15)';
      toast.style.zIndex = 10000;
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s';
      document.body.appendChild(toast);
      setTimeout(() => { toast.style.opacity = '1'; }, 50);
      setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 400);
      }, 1500);
    }
  }

  // Handle form submit (integrated with backend)
  gigForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    const type = document.getElementById('gig-type').value;
    const name = document.getElementById('gig-name').value.trim();
    const rate = document.getElementById('gig-rate').value;
    const desc = document.getElementById('gig-description').value.trim();
    const image = gigImageInput.files[0];
    if (!type || !name || !rate || !desc) {
      alert('Please fill in all required fields.');
      return;
    }
    const formData = new FormData();
    formData.append('type', type);
    formData.append('name', name);
    formData.append('rate', rate);
    formData.append('description', desc);
    if (image) formData.append('image', image);
    const token = localStorage.getItem('token');
    try {
      const response = await fetch('http://localhost:3000/api/services', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: formData
      });
      const data = await response.json();
      console.log('Create gig response:', data);
      if (!response.ok) {
        console.error('Error creating gig:', data);
        throw new Error(data.message || 'Error creating gig');
      }
      showSuccessToast('Gig created successfully!');
      modalBg.classList.remove('active');
      gigForm.reset();
      resetImageLink();
      // Auto-refresh the active gigs list
      loadActiveGigs();
    } catch (err) {
      alert('Error creating gig. Please try again.');
    }
  });

  // Heart (favorite) toggle for gig cards


  // Update loadActiveGigs to enable heart toggle after rendering
  

  // See All link functionality (scroll to gigs section)
  const seeAllLink = document.querySelector('.see-all');
  if (seeAllLink) {
    seeAllLink.addEventListener('click', function(e) {
      e.preventDefault();
      const gigsSection = document.getElementById('active-gigs-list');
      if (gigsSection) {
        gigsSection.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  // Ensure gig details modal exists for tasker
  let gigDetailsModal = document.getElementById('gig-details-modal');
  if (!gigDetailsModal) {
    gigDetailsModal = document.createElement('div');
    gigDetailsModal.id = 'gig-details-modal';
    gigDetailsModal.className = 'gig-modal-bg';
    gigDetailsModal.innerHTML = `
      <div class="gig-modal" style="max-width:420px;">
        <div class="gig-modal-header">
          <h2>Gig Details</h2>
          <button class="close-gig-modal" id="close-gig-details-modal">&times;</button>
        </div>
        <div id="gig-details-content" style="padding:1.5rem 2rem;"></div>
      </div>
    `;
    document.body.appendChild(gigDetailsModal);
  }
  function showGigDetails(gig) {
    const modalBg = document.getElementById('gig-details-modal');
    const content = document.getElementById('gig-details-content');
    content.innerHTML = `
      <img src="${gig.imageUrl || 'images/default-avatar.png'}" alt="${gig.name}" style="width:100%;max-height:180px;object-fit:contain;margin-bottom:1rem;background:#fafbfc;border-radius:8px;" />
      <div style="margin-bottom:0.7rem;"><strong>Type:</strong> ${gig.type}</div>
      <div style="margin-bottom:0.7rem;"><strong>Name:</strong> ${gig.name}</div>
      <div style="margin-bottom:0.7rem;"><strong>Rate:</strong> ₱${gig.rate}</div>
      <div style="margin-bottom:0.7rem;"><strong>Description:</strong><br><span style="color:#555;">${gig.description}</span></div>
      <div style="margin-bottom:0.7rem;"><strong>Created:</strong> ${gig.createdAt ? new Date(gig.createdAt).toLocaleString() : ''}</div>
      <div style="display:flex;gap:0.7rem;margin:1.2rem 0 1.5rem 0;">
        <button id="edit-gig-btn" style="flex:1;padding:0.7rem 0.5rem;border-radius:7px;border:none;background:#ececec;color:#b53f42;font-weight:600;cursor:pointer;">Edit</button>
        <button id="delete-gig-btn" style="flex:1;padding:0.7rem 0.5rem;border-radius:7px;border:none;background:#b53f42;color:#fff;font-weight:600;cursor:pointer;">Delete</button>
        <button id="favorite-gig-btn" style="flex:1;padding:0.7rem 0.5rem;border-radius:7px;border:none;background:#fff;color:#b53f42;font-weight:600;cursor:pointer;border:1.5px solid #b53f42;display:flex;align-items:center;justify-content:center;gap:0.4rem;"><i class="fa-regular fa-heart" id="fav-icon"></i>Favorite</button>
      </div>
      <div style="margin-top:1.5rem;">
        <strong>Reviews</strong>
        <div style="color:#888;font-size:0.97rem;margin-top:0.5rem;">No reviews yet.</div>
      </div>
    `;
    // Favorite toggle
    const favBtn = document.getElementById('favorite-gig-btn');
    const favIcon = document.getElementById('fav-icon');
    favBtn.onclick = function() {
      favIcon.classList.toggle('fa-regular');
      favIcon.classList.toggle('fa-solid');
      favIcon.style.color = favIcon.classList.contains('fa-solid') ? '#b53f42' : '';
    };
    // Delete button
    const delBtn = document.getElementById('delete-gig-btn');
    delBtn.onclick = async function() {
      if (confirm('Are you sure you want to delete this gig?')) {
        try {
          const token = localStorage.getItem('token');
          const res = await fetch(`http://localhost:3000/api/services/${gig._id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (res.ok) {
            modalBg.classList.remove('active');
            loadActiveGigs();
            alert('Gig deleted successfully!');
          } else {
            alert('Failed to delete gig.');
          }
        } catch (err) {
          alert('Error deleting gig.');
        }
      }
    };
    // Edit button (placeholder)
    document.getElementById('edit-gig-btn').onclick = function() {
      alert('Edit functionality coming soon!');
    };
    modalBg.classList.add('active');
  }
  // Event delegation for gig card clicks
  const activeGigsList = document.getElementById('active-gigs-list');
  if (activeGigsList) {
    activeGigsList.addEventListener('click', function(e) {
      let card = e.target.closest('.active-gig-card');
      if (card && card.gigData) {
        showGigDetails(card.gigData);
      }
    });
  }
  document.addEventListener('click', function(e) {
    if (e.target && e.target.id === 'close-gig-details-modal') {
      document.getElementById('gig-details-modal').classList.remove('active');
    }
    if (e.target && e.target.id === 'gig-details-modal') {
      document.getElementById('gig-details-modal').classList.remove('active');
    }
  });

  loadActiveGigs();
});

async function loadActiveGigs() {
  const activeGigsList = document.getElementById('active-gigs-list');
  if (!activeGigsList) return;
  activeGigsList.innerHTML = '';
  const token = localStorage.getItem('token');
  try {
    const response = await fetch('http://localhost:3000/api/services', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Error fetching gigs');
    if (data.gigs && data.gigs.length > 0) {
      data.gigs.forEach(gig => {
        const gigCard = document.createElement('div');
        gigCard.className = 'active-gig-card';
        gigCard.innerHTML = `
          <img src="${gig.imageUrl || 'images/default-avatar.png'}" alt="${gig.name}" class="active-gig-image" onerror="this.src='images/default-avatar.png'" />
          <div class="active-gig-title">${gig.name}</div>
        `;
        gigCard.style.cursor = 'pointer';
        gigCard.gigData = gig;
        activeGigsList.appendChild(gigCard);
      });
    } else {
      activeGigsList.innerHTML = '<div style="color:#888;text-align:center;padding:1.5rem;">No active gigs yet.</div>';
    }
  } catch (err) {
    activeGigsList.innerHTML = '<div style="color:#b53f42;text-align:center;padding:1.5rem;">Failed to load gigs.</div>';
  }
} 