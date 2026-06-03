document.addEventListener("DOMContentLoaded", () => {
    const user = JSON.parse(localStorage.getItem("chatUser"));
    // Note: Removed welcome element reference since it no longer exists in the new AI interface
    
    const urlInput = document.getElementById("urlInput");
    const startBtn = document.getElementById("startBtn");
    const fileInput = document.getElementById("fileInput");
    const fileList = document.getElementById("fileList");
    const mainContent = document.getElementById("mainContent");
    const recordBtn = document.getElementById("recordBtn");
    const replayBtn = document.getElementById("replayBtn");
    
    let currentUrl = ""; // Store the URL for recording functionality
    let isRecording = false; // Track recording state
    let recordingTabId = null; // Store the tab ID where recording is happening
  
    // Helper function to validate and extract hostname from URL
    function validateAndExtractHostname(url) {
      try {
        // Add protocol if missing
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
          url = 'https://' + url;
        }
        
        const urlObj = new URL(url);
        return {
          isValid: true,
          hostname: urlObj.hostname,
          fullUrl: urlObj.href
        };
      } catch (err) {
        return {
          isValid: false,
          hostname: null,
          fullUrl: null
        };
      }
    }
  
    // Helper function to get a friendly name from hostname
    function getFriendlyName(hostname) {
      // Remove www. prefix if present
      let name = hostname.replace(/^www\./, '');
      // Remove domain extensions
      name = name.replace(/\.[a-z]{2,}$/, '');
      // Capitalize first letter
      return name.charAt(0).toUpperCase() + name.slice(1);
    }
  
    // Check if URL is passed as parameter and populate input
    const urlParams = new URLSearchParams(window.location.search);
    const passedUrl = urlParams.get('url');
    if (passedUrl) {
      urlInput.value = passedUrl;
      currentUrl = passedUrl;
      
      // Auto-populate and show main content
      const urlValidation = validateAndExtractHostname(passedUrl);
      if (urlValidation.isValid) {
        mainContent.style.display = "block";
      } else {
        console.log("Invalid URL format in parameter");
      }
    }
  
    startBtn.addEventListener("click", () => {
      const url = urlInput.value.trim();
      if (!url) {
        alert("Please enter a valid URL");
        return;
      }
  
      const urlValidation = validateAndExtractHostname(url);
      if (urlValidation.isValid) {
        mainContent.style.display = "block";
        currentUrl = urlValidation.fullUrl; // Store the normalized URL
        console.log("✅ Valid URL:", currentUrl);
      } else {
        alert("Please enter a valid URL (e.g., https://www.example.com or www.example.com)");
      }
    });
  
    fileInput.addEventListener("change", () => {
      const file = fileInput.files[0];
      if (file) {
        const div = document.createElement("div");
        div.className = 'file-item';
        div.textContent = file.name;
        fileList.appendChild(div);
      }
    });

    // Recording functionality using tour.js functions
    recordBtn.addEventListener("click", () => {
      if (!currentUrl) {
        alert("Please enter a URL first");
        return;
      }
      
      if (!isRecording) {
        // Start recording
        console.log("🚀 Starting recording process for URL:", currentUrl);
        
        // Open the URL in a new tab
        chrome.tabs.create({ url: currentUrl }, (tab) => {
          recordingTabId = tab.id;
          
          // Wait for the page to load, then start recording
          chrome.tabs.onUpdated.addListener(function listener(tabId, changeInfo, updatedTab) {
            if (tabId === tab.id && changeInfo.status === 'complete') {
              chrome.tabs.onUpdated.removeListener(listener);
              
              // Send start recording message to the tab (this will trigger tour.js startTourRecording)
              setTimeout(() => {
                console.log("📤 Sending start message to tab:", tab.id);
                chrome.tabs.sendMessage(tab.id, { tourAction: "start" }, (response) => {
                  if (chrome.runtime.lastError) {
                    console.error("❌ Error sending start message:", chrome.runtime.lastError.message);
                  } else {
                    console.log("✅ Start message sent successfully");
                  }
                });
                // Also send message to create recording indicator on the website
                chrome.tabs.sendMessage(tab.id, { action: "showRecordingIndicator" }, (response) => {
                  if (chrome.runtime.lastError) {
                    console.error("❌ Error sending indicator message:", chrome.runtime.lastError.message);
                  } else {
                    console.log("✅ Indicator message sent successfully");
                  }
                });
                isRecording = true;
                recordBtn.textContent = "🎬 Start Recording Session";
                recordBtn.style.backgroundColor = "#dc3545";
              }, 1000); // Wait 1 second for page to fully load
            }
          });
        });
      } else {
        // Stop recording
        console.log("🛑 Stopping recording");
        if (recordingTabId) {
          chrome.tabs.sendMessage(recordingTabId, { tourAction: "stop" });
          // Also send message to hide recording indicator
          chrome.tabs.sendMessage(recordingTabId, { action: "hideRecordingIndicator" });
        }
        isRecording = false;
        recordingTabId = null;
        recordBtn.textContent = "🎬 Start Recording Session";
        recordBtn.style.backgroundColor = "#dc3545";
      }
    });

    // Replay tour functionality
    replayBtn.addEventListener("click", () => {
      if (!currentUrl) {
        alert("Please enter a URL first");
        return;
      }
      
      console.log("🎬 Starting tour replay for URL:", currentUrl);
      
      // Open the URL in a new tab
      chrome.tabs.create({ url: currentUrl }, (tab) => {
        console.log("🎬 Created tab for replay:", tab.id);
        
        // Wait for the page to load, then start replay
        chrome.tabs.onUpdated.addListener(function listener(tabId, changeInfo, updatedTab) {
          if (tabId === tab.id && changeInfo.status === 'complete') {
            chrome.tabs.onUpdated.removeListener(listener);
            console.log("🎬 Page loaded, sending replay message");
            
            // Send replay message to the tab (this will trigger tour.js replayTour)
            setTimeout(() => {
              chrome.tabs.sendMessage(tab.id, { tourAction: "replay" });
              console.log("🎬 Replay message sent to tab:", tab.id);
            }, 1000); // Wait 1 second for page to fully load
          }
        });
      });
    });
  });
  