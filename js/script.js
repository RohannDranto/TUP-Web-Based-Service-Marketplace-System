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
});