document.addEventListener("DOMContentLoaded", () => {
  const loginBtn = document.getElementById("loginBtn");
  if (!loginBtn) return;

  loginBtn.addEventListener("click", () => {
    const clientId = "427612095306-j6q3ca72akl4gfgu11iug2jgih8j2vrk.apps.googleusercontent.com";
    const redirectUri = `https://${chrome.runtime.id}.chromiumapp.org`;
    const scope = encodeURIComponent("openid email profile");

    const authUrl = `https://accounts.google.com/o/oauth2/auth?client_id=${clientId}&response_type=code&redirect_uri=${redirectUri}&access_type=offline&scope=${scope}`;

    chrome.identity.launchWebAuthFlow({
      url: authUrl,
      interactive: true
    }, (redirectUrl) => {
      if (chrome.runtime.lastError) {
        console.error("Auth Error:", chrome.runtime.lastError.message);
        return;
      }

      const code = new URL(redirectUrl).searchParams.get("code");
      if (code) {
        console.log("✅ Auth Code:", code);

        // ⬇️ Save something to localStorage if needed here

        // ✅ Open landing page
        chrome.tabs.create({ url: chrome.runtime.getURL("landing.html") });

        // ✅ Close popup
        window.close();
      } else {
        console.error("No code in redirect");
      }
    });
  });
});

// Add storage clearing function
function clearStorage() {
  chrome.storage.local.clear(() => {
    console.log('All storage cleared successfully');
    // Optionally show a notification
    if (typeof showMessage === 'function') {
      showMessage('Storage cleared successfully!', 'success');
    }
  });
}

// Add this to your popup interface or call it from console
// clearStorage();
