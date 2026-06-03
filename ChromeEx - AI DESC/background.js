chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log("Background script received message:", message);
  
  // Simple test message
  if (message.action === 'test') {
    console.log("Background script is working!");
    sendResponse({ status: "Background script is working!" });
    return true;
  }
  
  if (message.type === 'checkRecordingState') {
    chrome.storage.local.get(['recordingInProgress_' + message.hostname], (data) => {
      sendResponse({ isRecording: !!data['recordingInProgress_' + message.hostname] });
    });
    return true; // Keep the message channel open for async response
  }
  
  if (message.action === 'redirectToLanding') {
    console.log("Redirecting to landing page...");
    try {
      // Add delay to allow popup to show first
      setTimeout(() => {
        // Create new tab with landing page and pass the current URL
        const landingUrl = chrome.runtime.getURL("landing.html");
        const urlParam = message.currentUrl ? `?url=${encodeURIComponent(message.currentUrl)}` : '';
        chrome.tabs.create({ url: landingUrl + urlParam }, (newTab) => {
          console.log("Created new tab:", newTab.id);
          
          // Close the current tab (sender.tab.id)
          if (sender.tab) {
            chrome.tabs.remove(sender.tab.id, () => {
              console.log("Closed current tab:", sender.tab.id);
            });
          }
        });
      }, 2000); // Wait 2 seconds for popup to show
    } catch (error) {
      console.error("Error redirecting:", error);
    }
  }
});