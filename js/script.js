// Handles image loading errors for provider avatars
function handleImageError(imgElement) {
  const providerInfo = imgElement.closest(".provider-info"); // Find parent provider-info
  const avatarContainer = imgElement.closest(".avatar-container"); // Find avatar wrapper
  const initialDiv = avatarContainer.querySelector(".provider-avatar-initial");
  const providerName = providerInfo.dataset.providerName || "User"; // Get name from data attribute

  if (initialDiv) {
    // Get initial
    const initial = providerName.charAt(0).toUpperCase();
    initialDiv.textContent = initial;

    // Optional: Assign background color based on name/initial
    const colors = [
      "--initial-bg-1",
      "--initial-bg-2",
      "--initial-bg-3",
      "--initial-bg-4",
      "--initial-bg-5",
      "--initial-bg-6",
    ];
    // Simple hash function (example)
    let hash = 0;
    for (let i = 0; i < providerName.length; i++) {
      hash = providerName.charCodeAt(i) + ((hash << 5) - hash);
    }
    const colorIndex = Math.abs(hash % colors.length);
    initialDiv.style.backgroundColor = `var(${colors[colorIndex]})`;

    // Show initial div and hide image
    imgElement.style.display = "none"; // Hide broken image
    initialDiv.style.display = "flex"; // Show the initial div (use flex because of centering styles)
  }

  // Prevent infinite loop if fallback also fails (though unlikely here)
  imgElement.onerror = null;
}

// Wait for the DOM to be fully loaded
document.addEventListener("DOMContentLoaded", () => {
  // --- Pre-process Avatars (Check src and prepare initials) ---
  const allProviderInfo = document.querySelectorAll(".provider-info");
  allProviderInfo.forEach((providerInfo) => {
    const imgElement = providerInfo.querySelector(".provider-avatar-img");
    const initialDiv = providerInfo.querySelector(".provider-avatar-initial");

    if (imgElement && initialDiv) {
      // If src is initially empty or just a placeholder, trigger error handler immediately
      if (!imgElement.getAttribute("src") || imgElement.getAttribute("src") === "#") {
        handleImageError(imgElement);
      } else {
        // Ensure initial div is hidden if image might load
        initialDiv.style.display = "none";
        imgElement.style.display = "block"; // Make sure image is shown
      }
    }
  });

  // --- Navigation Item Active State Handling ---
  const navItems = document.querySelectorAll(".nav-item");
  navItems.forEach((item) => {
    item.addEventListener("click", (event) => {
      event.preventDefault();
      navItems.forEach((nav) => nav.classList.remove("active"));
      item.classList.add("active");
      console.log(`Navigating to: ${item.querySelector("span").textContent}`);
    });
  });

  // --- Heart Icon Toggle Handling ---
  const heartIcons = document.querySelectorAll(".heart-icon");
  heartIcons.forEach((icon) => {
    icon.addEventListener("click", () => {
      icon.classList.toggle("fa-regular");
      icon.classList.toggle("fa-solid");
      console.log("Toggled favorite state");
    });
  });

  // --- Enhanced Multi-Step Role Selection Modal Logic ---
  const user = JSON.parse(localStorage.getItem('user'));
  if (user && user.role !== 'admin' && (user.role === 'none' || !['buyer','tasker','both'].includes(user.role))) {
    // Inject modal CSS for beautiful cards
    const style = document.createElement('style');
    style.innerHTML = `
      .custom-modal-bg { position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 9999; }
      .custom-modal { background: #fff; border-radius: 18px; padding: 2.5rem 2.5rem 2rem 2.5rem; box-shadow: 0 4px 32px rgba(0,0,0,0.18); min-width: 340px; max-width: 95vw; text-align: center; position: relative; }
      .custom-modal h2 { font-size: 2rem; margin-bottom: 0.5rem; font-weight: 700; color: #222; }
      .custom-modal p { color: #636e72; margin-bottom: 2rem; }
      .role-card-row, .category-card-row { display: flex; flex-wrap: wrap; gap: 1.5rem; justify-content: center; margin-bottom: 2rem; }
      .role-card, .category-card { flex: 1 1 160px; max-width: 200px; min-width: 140px; background: #f5f6fa; border-radius: 12px; padding: 1.5rem 1rem; display: flex; flex-direction: column; align-items: center; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,0.06); transition: transform 0.15s, box-shadow 0.15s, background 0.15s; border: 2px solid transparent; }
      .role-card:hover, .category-card:hover, .role-card.selected, .category-card.selected { background: #eaf6ff; border-color: #0984e3; transform: translateY(-4px) scale(1.04); box-shadow: 0 4px 16px rgba(9,132,227,0.10); }
      .role-card .icon, .category-card .icon { font-size: 2.5rem; margin-bottom: 0.7rem; }
      .role-card.buyer { background: #e3f6fc; }
      .role-card.tasker { background: #eafbe7; }
      .role-card.both { background: #f3f3f3; }
      .role-card.buyer.selected, .role-card.buyer:hover { background: #b2f0ff; border-color: #00b894; }
      .role-card.tasker.selected, .role-card.tasker:hover { background: #b2f7c1; border-color: #00b894; }
      .role-card.both.selected, .role-card.both:hover { background: #e0e0e0; border-color: #636e72; }
      .category-card.academic { background: #e3eaff; }
      .category-card.tech { background: #eafff3; }
      .category-card.creative { background: #fff3e6; }
      .category-card.others { background: #f7eaff; }
      .category-card.academic.selected, .category-card.academic:hover { background: #b2c7ff; border-color: #636e72; }
      .category-card.tech.selected, .category-card.tech:hover { background: #b2ffd6; border-color: #636e72; }
      .category-card.creative.selected, .category-card.creative:hover { background: #ffd6b2; border-color: #636e72; }
      .category-card.others.selected, .category-card.others:hover { background: #e0b2ff; border-color: #636e72; }
      .modal-btn { margin-top: 1.5rem; padding: 0.8rem 2.2rem; border-radius: 8px; border: none; background: #0984e3; color: #fff; font-size: 1.1rem; font-weight: 600; cursor: pointer; transition: background 0.2s; }
      .modal-btn:disabled { background: #b2bec3; cursor: not-allowed; }
      .custom-modal .back-btn { position: absolute; left: 1.2rem; top: 1.2rem; background: none; border: none; color: #636e72; font-size: 1.2rem; cursor: pointer; }
      .custom-modal .back-btn:hover { color: #0984e3; }
      @media (max-width: 600px) { .custom-modal { padding: 1.2rem 0.5rem; } .role-card-row, .category-card-row { gap: 0.7rem; } }
    `;
    document.head.appendChild(style);

    // Modal state
    let modalStep = 1;
    let selectedRole = null;
    let selectedBuyerCategory = null;
    let selectedTaskerType = null;

    // Modal HTML
    const modalBg = document.createElement('div');
    modalBg.className = 'custom-modal-bg';
    document.body.appendChild(modalBg);

    function renderModal() {
      let html = '';
      if (modalStep === 1) {
        html = `
          <div class="custom-modal">
            <h2>What would you like to do?</h2>
            <p>Let us know how you want to use TUP GrayHub.</p>
            <div class="role-card-row">
              <div class="role-card buyer${selectedRole==='buyer'?' selected':''}" data-role="buyer">
                <div class="icon" style="color:#0984e3"><i class="fa-solid fa-handshake"></i></div>
                <div style="font-weight:600; font-size:1.1rem; margin-bottom:0.3rem;">I want to hire someone</div>
                <div style="font-size:0.95rem; color:#636e72;">(Buyer)</div>
              </div>
              <div class="role-card tasker${selectedRole==='tasker'?' selected':''}" data-role="tasker">
                <div class="icon" style="color:#00b894"><i class="fa-solid fa-briefcase"></i></div>
                <div style="font-weight:600; font-size:1.1rem; margin-bottom:0.3rem;">I want to earn by doing tasks</div>
                <div style="font-size:0.95rem; color:#636e72;">(Tasker)</div>
              </div>
              <div class="role-card both${selectedRole==='both'?' selected':''}" data-role="both">
                <div class="icon" style="color:#636e72"><i class="fa-solid fa-user-group"></i></div>
                <div style="font-weight:600; font-size:1.1rem; margin-bottom:0.3rem;">Both</div>
                <div style="font-size:0.95rem; color:#636e72;">I want to hire and earn</div>
              </div>
            </div>
            <div style="display: flex; justify-content: flex-end;">
              <button class="modal-btn" id="role-next-btn" ${selectedRole? '':'disabled'}>Next</button>
            </div>
          </div>
        `;
      } else if (modalStep === 2 && (selectedRole === 'buyer' || selectedRole === 'both')) {
        html = `
          <div class="custom-modal">
            <button class="back-btn" title="Back" id="modal-back-btn"><i class="fa-solid fa-arrow-left"></i></button>
            <h2>What do you plan to request?</h2>
            <p>There's something for everyone.</p>
            <div class="category-card-row">
              <div class="category-card academic${selectedBuyerCategory==='Academic Help'?' selected':''}" data-category="Academic Help">
                <div class="icon" style="color:#6c63ff"><i class="fa-solid fa-book"></i></div>
                <div style="font-weight:600;">Academic Help</div>
                <div style="font-size:0.95rem; color:#636e72;">Tutoring, review, schoolwork</div>
              </div>
              <div class="category-card tech${selectedBuyerCategory==='Tech & Repairs'?' selected':''}" data-category="Tech & Repairs">
                <div class="icon" style="color:#00b894"><i class="fa-solid fa-screwdriver-wrench"></i></div>
                <div style="font-weight:600;">Tech & Repairs</div>
                <div style="font-size:0.95rem; color:#636e72;">Laptop, phone, electronics</div>
              </div>
              <div class="category-card creative${selectedBuyerCategory==='Creative & Design'?' selected':''}" data-category="Creative & Design">
                <div class="icon" style="color:#fd7e14"><i class="fa-solid fa-palette"></i></div>
                <div style="font-weight:600;">Creative & Design</div>
                <div style="font-size:0.95rem; color:#636e72;">Design, editing, content creation</div>
              </div>
              <div class="category-card others${selectedBuyerCategory==='Others'?' selected':''}" data-category="Others">
                <div class="icon" style="color:#a55eea"><i class="fa-solid fa-ellipsis"></i></div>
                <div style="font-weight:600;">Others</div>
                <div style="font-size:0.95rem; color:#636e72;">Errands, writings, photography, more</div>
              </div>
            </div>
            <div style="display: flex; justify-content: flex-end;">
              <button class="modal-btn" id="buyer-next-btn" ${selectedBuyerCategory? '':'disabled'}>Next</button>
            </div>
          </div>
        `;
      } else if (modalStep === 2 && selectedRole === 'tasker') {
        html = `
          <div class="custom-modal">
            <button class="back-btn" title="Back" id="modal-back-btn"><i class="fa-solid fa-arrow-left"></i></button>
            <h2>What type of student service provider are you?</h2>
            <p>No matter your skills, there's a way to assist!</p>
            <div class="category-card-row">
              <div class="category-card academic${selectedTaskerType==='Side Hustle'?' selected':''}" data-tasker="Side Hustle">
                <div class="icon" style="color:#6c63ff"><i class="fa-solid fa-bolt"></i></div>
                <div style="font-weight:600;">Side Hustle</div>
                <div style="font-size:0.95rem; color:#636e72;">Earn extra while studying</div>
              </div>
              <div class="category-card tech${selectedTaskerType==='Freelance student'?' selected':''}" data-tasker="Freelance student">
                <div class="icon" style="color:#00b894"><i class="fa-solid fa-laptop-code"></i></div>
                <div style="font-weight:600;">Freelance student</div>
                <div style="font-size:0.95rem; color:#636e72;">Remote or on-campus gigs</div>
              </div>
              <div class="category-card creative${selectedTaskerType==='Student tutor'?' selected':''}" data-tasker="Student tutor">
                <div class="icon" style="color:#fd7e14"><i class="fa-solid fa-chalkboard-user"></i></div>
                <div style="font-weight:600;">Student tutor</div>
                <div style="font-size:0.95rem; color:#636e72;">Help others learn</div>
              </div>
            </div>
            <div style="display: flex; justify-content: flex-end;">
              <button class="modal-btn" id="tasker-next-btn" ${selectedTaskerType? '':'disabled'}>Next</button>
            </div>
          </div>
        `;
      } else if (modalStep === 3) {
        html = `
          <div class="custom-modal">
            <h2>Great, you're almost there. Here's what's next:</h2>
            <ul style="text-align:left; margin: 1.5rem auto 2rem auto; max-width: 350px; color:#636e72; font-size:1.05rem;">
              <li>Complete your profile</li>
              <li>${selectedRole==='buyer' ? 'Create your first request' : selectedRole==='tasker' ? 'Create your first gig' : 'Create your first request or gig'}</li>
              <li>Publish it and wait!</li>
            </ul>
            <div style="display: flex; justify-content: flex-end;">
              <button class="modal-btn" id="finish-btn">Finish</button>
            </div>
          </div>
        `;
      }
      modalBg.innerHTML = html;

      // Add event listeners for each step
      if (modalStep === 1) {
        modalBg.querySelectorAll('.role-card').forEach(card => {
          card.onclick = () => {
            selectedRole = card.getAttribute('data-role');
            selectedBuyerCategory = null;
            selectedTaskerType = null;
            renderModal();
          };
        });
        modalBg.querySelector('#role-next-btn').onclick = () => {
          if (selectedRole === 'buyer' || selectedRole === 'both') {
            modalStep = 2;
            renderModal();
          } else if (selectedRole === 'tasker') {
            modalStep = 2;
            renderModal();
          }
        };
      } else if (modalStep === 2 && (selectedRole === 'buyer' || selectedRole === 'both')) {
        modalBg.querySelectorAll('.category-card').forEach(card => {
          card.onclick = () => {
            selectedBuyerCategory = card.getAttribute('data-category');
            renderModal();
          };
        });
        modalBg.querySelector('#buyer-next-btn').onclick = () => {
          if (selectedRole === 'both') {
            modalStep = 2;
            renderModal();
          } else {
            modalStep = 3;
            renderModal();
          }
        };
        modalBg.querySelector('#modal-back-btn').onclick = () => {
          modalStep = 1;
          renderModal();
        };
      } else if (modalStep === 2 && selectedRole === 'tasker') {
        modalBg.querySelectorAll('.category-card').forEach(card => {
          card.onclick = () => {
            selectedTaskerType = card.getAttribute('data-tasker');
            renderModal();
          };
        });
        modalBg.querySelector('#tasker-next-btn').onclick = () => {
          modalStep = 3;
          renderModal();
        };
        modalBg.querySelector('#modal-back-btn').onclick = () => {
          modalStep = 1;
          renderModal();
        };
      } else if (modalStep === 3) {
        modalBg.querySelector('#finish-btn').onclick = async () => {
          // Save role and categories to backend
          const token = localStorage.getItem('token');
          let roleToSave = selectedRole;
          let body = { role: roleToSave };
          if (selectedRole === 'buyer') {
            body.buyerCategory = selectedBuyerCategory;
          } else if (selectedRole === 'tasker') {
            body.taskerType = selectedTaskerType;
          } else if (selectedRole === 'both') {
            body.buyerCategory = selectedBuyerCategory;
            body.taskerType = selectedTaskerType;
          }
          try {
            const response = await fetch('http://localhost:3000/api/users/role', {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify(body)
            });
            const data = await response.json();
            if (response.ok) {
              localStorage.setItem('user', JSON.stringify(data.user));
              // Show green toast at top
              showSuccessToast('Your account role has been set successfully!');
              setTimeout(() => {
                document.body.removeChild(modalBg);
                // Redirect based on role
                if (selectedRole === 'buyer') {
                  window.location.href = 'index.html';
                } else if (selectedRole === 'tasker') {
                  window.location.href = 'tasker.html';
                } else if (selectedRole === 'both') {
                  window.location.href = 'index.html'; // or another page for both
                }
              }, 1800);
            } else {
              alert(data.message || 'Failed to update role.');
            }
          } catch (err) {
            alert('Error updating role. Please try again.');
          }
        };
      }
    }
    renderModal();
  }

  // Add toast function and style if not present
  function showSuccessToast(message) {
    if (!document.getElementById('role-success-toast')) {
      const toast = document.createElement('div');
      toast.id = 'role-success-toast';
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

  // Add modal for viewing gig details (buyer)
  let buyerGigDetailsModal = document.getElementById('buyer-gig-details-modal');
  if (!buyerGigDetailsModal) {
    buyerGigDetailsModal = document.createElement('div');
    buyerGigDetailsModal.id = 'buyer-gig-details-modal';
    buyerGigDetailsModal.className = 'gig-modal-bg';
    buyerGigDetailsModal.innerHTML = `
      <div class="gig-modal" style="max-width:420px;">
        <div class="gig-modal-header">
          <h2>Service Details</h2>
          <button class="close-gig-modal" id="close-buyer-gig-details-modal">&times;</button>
        </div>
        <div id="buyer-gig-details-content" style="padding:1.5rem 2rem;"></div>
      </div>
    `;
    document.body.appendChild(buyerGigDetailsModal);
  }
  function showBuyerGigDetails(gig) {
    const modalBg = document.getElementById('buyer-gig-details-modal');
    const content = document.getElementById('buyer-gig-details-content');
    content.innerHTML = `
      <img src="${gig.imageUrl || 'images/default-avatar.png'}" alt="${gig.name}" style="width:100%;max-height:180px;object-fit:contain;margin-bottom:1rem;background:#fafbfc;border-radius:8px;" />
      <div style="margin-bottom:0.7rem;"><strong>Type:</strong> ${gig.type}</div>
      <div style="margin-bottom:0.7rem;"><strong>Name:</strong> ${gig.name}</div>
      <div style="margin-bottom:0.7rem;"><strong>Rate:</strong> ₱${gig.rate}</div>
      <div style="margin-bottom:0.7rem;"><strong>Description:</strong><br><span style="color:#555;">${gig.description}</span></div>
      <div style="margin-bottom:0.7rem;"><strong>Created:</strong> ${gig.createdAt ? new Date(gig.createdAt).toLocaleString() : ''}</div>
      <div style=\"margin-top:1.5rem;\"><strong>Reviews</strong><div style=\"color:#888;font-size:0.97rem;margin-top:0.5rem;\">No reviews yet.</div></div>
    `;
    modalBg.classList.add('active');
  }
  document.addEventListener('click', function(e) {
    if (e.target && e.target.id === 'close-buyer-gig-details-modal') {
      document.getElementById('buyer-gig-details-modal').classList.remove('active');
    }
    if (e.target && e.target.id === 'buyer-gig-details-modal') {
      document.getElementById('buyer-gig-details-modal').classList.remove('active');
    }
  });

  async function loadAllGigs() {
    const gigsList = document.getElementById('all-gigs-list');
    if (!gigsList) return;
    gigsList.innerHTML = '';
    try {
      const response = await fetch('http://localhost:3000/api/services/all');
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Error fetching gigs');
      if (data.gigs && data.gigs.length > 0) {
        data.gigs.forEach(gig => {
          const gigCard = document.createElement('div');
          gigCard.className = 'service-card-small';
          gigCard.innerHTML = `
            <img src="${gig.imageUrl || 'images/default-avatar.png'}" alt="${gig.name}" />
            <p>${gig.name}</p>
          `;
          gigCard.style.cursor = 'pointer';
          gigCard.addEventListener('click', function() {
            window.location.href = `service.html?id=${gig._id}`;
          });
          gigsList.appendChild(gigCard);
        });
      } else {
        gigsList.innerHTML = '<div style="color:#888;text-align:center;padding:1.5rem;">No gigs available yet.</div>';
      }
    } catch (err) {
      gigsList.innerHTML = '<div style="color:#b53f42;text-align:center;padding:1.5rem;">Failed to load gigs.</div>';
    }
  }

  loadAllGigs();
});