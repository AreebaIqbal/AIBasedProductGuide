const tourKey   = "recordingInProgress_" + location.hostname;
const finalKey  = "dynamicTour_"        + location.hostname;
const originalUrlKey = "originalUrl_" + location.hostname;

// Use window object to prevent redeclaration errors
if (typeof window.tourIsRecording === 'undefined') {
  window.tourIsRecording = false;
}
if (typeof window.tourRecordedSteps === 'undefined') {
  window.tourRecordedSteps = [];
}
const replayKey = "tourReplay_" + location.hostname;
if (typeof window.tourIsReplaying === 'undefined') {
  window.tourIsReplaying = false;
}
if (typeof window.tourReplaySteps === 'undefined') {
  window.tourReplaySteps = [];
}
if (typeof window.tourReplayIndex === 'undefined') {
  window.tourReplayIndex = 0;
}
if (typeof window.tourIsExecutingStep === 'undefined') {
  window.tourIsExecutingStep = false;
}

// Also update the initialization to prevent multiple calls
if (typeof window.tourInitializationComplete === 'undefined') {
  window.tourInitializationComplete = false;
}



// ─── 2. resume recording when the new tab loads ───────────────────────────────
function initializeRecording() {
  if (window.tourInitializationComplete) {
    console.log("Initialization already complete, skipping...");
    return;
  }
  
  console.log("Initializing recording check on:", location.href);
  
  // Check if Chrome extension APIs are available
  if (typeof chrome === 'undefined' || !chrome.storage) {
    console.log("Chrome extension APIs not available, skipping initialization");
    window.tourInitializationComplete = true;
    return;
  }
  
  try {
    chrome.storage.local.get([tourKey], (data) => {
      console.log("Storage data:", data);
      // Check if the recording key exists (even if empty)
      if (data[tourKey] !== undefined) {
        console.log("Found existing recording, resuming...");
        window.tourIsRecording = true;
        document.body.addEventListener("click", recordClick, true);
        console.log("🔄 Resumed tour recording on", location.href);
        
        // Add visual indicator that recording is active
        createRecordingIndicator();
        
        // Start periodic state check
        if (!window.recordingInterval) {
          window.recordingInterval = setInterval(ensureRecordingState, 1000);
        }
        

      } else {
        console.log("No recording in progress");
      }
    });
    
    // Also check for replay state
    checkAndResumeReplay();
  } catch (error) {
    console.error("Error initializing recording:", error);
  }
  
  window.tourInitializationComplete = true;
}

// Update the event listeners to prevent multiple initializations
window.addEventListener("DOMContentLoaded", () => {
  if (!window.tourInitializationComplete) {
    initializeRecording();
  }
});

window.addEventListener("load", () => {
  if (!window.tourInitializationComplete) {
    initializeRecording();
  }
});

// Also check immediately if DOM is already loaded
if (document.readyState === "loading") {
  // DOM is still loading, wait for DOMContentLoaded
} else {
  // DOM is already loaded, check immediately
  if (!window.tourInitializationComplete) {
    initializeRecording();
  }
}

function checkAndResumeRecording() {
  chrome.storage.local.get([tourKey], (data) => {
    console.log("Storage data:", data);
    // Check if the recording key exists (even if empty)
    if (data[tourKey] !== undefined) {
      console.log("Found existing recording, resuming...");
      window.tourIsRecording = true;
      document.body.addEventListener("click", recordClick, true);
      console.log("🔄 Resumed tour recording on", location.href);
      
      // Add visual indicator that recording is active
      createRecordingIndicator();
      
      // Start periodic state check
      if (!window.recordingInterval) {
        window.recordingInterval = setInterval(ensureRecordingState, 1000);
      }
      

    } else {
      console.log("No recording in progress");
    }
  });
}

// Add recording indicator functionality
function createRecordingIndicator() {
  // Remove existing indicator first
  const existing = document.getElementById("recording-indicator");
  if (existing) existing.remove();
  
  // Store the original URL when recording indicator is created (only if not already stored)
  if (typeof chrome !== 'undefined' && chrome.storage) {
    chrome.storage.local.get([originalUrlKey], (data) => {
      if (!data[originalUrlKey]) {
        // Only store if this is the first time (no original URL stored yet)
        chrome.storage.local.set({ [originalUrlKey]: window.location.href }, () => {
          console.log("Original URL stored in createRecordingIndicator:", window.location.href);
        });
      } else {
        console.log("Original URL already stored, not overwriting:", data[originalUrlKey]);
      }
    });
  }
  
  const indicator = document.createElement("div");
  indicator.id = "recording-indicator";
  indicator.innerHTML = `
    <div style="
      position: fixed;
      top: 20px;
      right: 20px;
      background: #dc3545;
      color: white;
      padding: 10px 15px;
      border-radius: 8px;
      z-index: 100000;
      font-size: 14px;
      font-family: Arial, sans-serif;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      display: flex;
      align-items: center;
      gap: 10px;
    ">
      <span style="animation: pulse 1.5s infinite;">🎥</span>
      <span>Recording...</span>
      <button id="stop-recording-btn" style="
        background: #6c757d;
        color: white;
        border: none;
        padding: 5px 10px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 12px;
      ">Stop</button>
    </div>
    <style>
      @keyframes pulse {
        0% { opacity: 1; }
        50% { opacity: 0.5; }
        100% { opacity: 1; }
      }
    </style>
  `;
  
  document.body.appendChild(indicator);
  
  // Add stop button functionality
  const stopBtn = indicator.querySelector("#stop-recording-btn");
  stopBtn.addEventListener("click", (e) => {
    // Prevent event bubbling
    e.preventDefault();
    e.stopPropagation();
    
    // Stop recording
    if (typeof window.stopTourRecording === 'function') {
      window.stopTourRecording();
    }
    // Hide indicator
    indicator.remove();
  });
}

function removeRecordingIndicator() {
  const indicator = document.getElementById("recording-indicator");
  if (indicator) indicator.remove();
}

// Add message listener for recording indicator
chrome.runtime.onMessage.addListener((msg, _sender, _send) => {
  if (msg?.action === "showRecordingIndicator") {
    createRecordingIndicator();
  } else if (msg?.action === "hideRecordingIndicator") {
    removeRecordingIndicator();
  }
});

// ─── 3. START ─────────────────────────────────────────────────────────────────
window.startTourRecording = () => {
  if (window.tourIsRecording) return;
  window.tourIsRecording = true;

  // Check if Chrome extension APIs are available
  if (typeof chrome !== 'undefined' && chrome.storage) {
    // Initialize storage with empty array
    chrome.storage.local.set({ [tourKey]: [] }, () => {
      console.log("Recording started, storage initialized");
    });
  } else {
    console.log("Chrome extension APIs not available, using demo mode");
  }

  createRecordingIndicator();
  document.body.addEventListener("click", recordClick, true);
  
  // Start periodic state check
  if (!window.recordingInterval) {
    window.recordingInterval = setInterval(ensureRecordingState, 1000);
  }
  

};

// ─── 4. STOP ──────────────────────────────────────────────────────────────────
window.stopTourRecording = () => {
  console.log("Stopping tour recording...");
  window.tourIsRecording = false;
  document.body.removeEventListener("click", recordClick, true);

  // Clear the intervals
  if (window.recordingInterval) {
    clearInterval(window.recordingInterval);
    window.recordingInterval = null;
  }
  


  // Remove recording indicator
  const indicator = document.getElementById("recording-indicator");
  if (indicator) indicator.remove();

  // Check if Chrome extension APIs are available
  if (typeof chrome !== 'undefined' && chrome.storage) {
    chrome.storage.local.get([tourKey], (data) => {
      const steps = data[tourKey] || [];
      console.log("Final steps count:", steps.length);
      
      // Save tour data
      chrome.storage.local.set({ [finalKey]: steps }, () => {
        chrome.storage.local.remove(tourKey);      // clear temp list
        

        
        // Show success message with better UI
        showTourSavedMessage(steps.length);
      });
    });
  } else {
    console.log("Chrome extension APIs not available, demo mode");
    showTourSavedMessage(0);
  }
};

// Function to show tour saved message with better UI
function showTourSavedMessage(stepsCount) {
  // Remove any existing message
  const existingMessage = document.getElementById('tour-saved-message');
  if (existingMessage) existingMessage.remove();
  
  const message = document.createElement("div");
  message.id = "tour-saved-message";
  message.innerHTML = `
    <div style="
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: #28a745;
      color: white;
      padding: 20px 30px;
      border-radius: 12px;
      z-index: 100001;
      font-family: Arial, sans-serif;
      text-align: center;
      box-shadow: 0 8px 25px rgba(0,0,0,0.3);
      animation: slideIn 0.5s ease-out;
    ">
      <div style="font-size: 48px; margin-bottom: 10px;">🎉</div>
      <div style="font-size: 18px; font-weight: bold; margin-bottom: 5px;">Tour Saved Successfully!</div>
      <div style="font-size: 14px; opacity: 0.9;">${stepsCount} steps recorded</div>
      <div style="font-size: 12px; opacity: 0.7; margin-top: 10px;">Redirecting to landing page...</div>
    </div>
    <style>
      @keyframes slideIn {
        from { opacity: 0; transform: translate(-50%, -60%); }
        to { opacity: 1; transform: translate(-50%, -50%); }
      }
    </style>
  `;
  
  document.body.appendChild(message);
  
  // Send message to background script to handle redirect
  try {
    // Get the original URL from storage
    chrome.storage.local.get([originalUrlKey], (data) => {
      console.log("=== REDIRECT DEBUG ===");
      console.log("Raw storage data:", data);
      console.log("originalUrlKey:", originalUrlKey);
      console.log("data[originalUrlKey]:", data[originalUrlKey]);
      console.log("window.location.href:", window.location.href);
      
      const originalUrl = data[originalUrlKey] || window.location.href;
      console.log("Final originalUrl used:", originalUrl);
      console.log("=====================");
      
      chrome.runtime.sendMessage({ 
        action: "redirectToLanding",
        currentUrl: originalUrl 
      }, (response) => {
        if (chrome.runtime.lastError) {
          console.error("Error sending redirect message:", chrome.runtime.lastError.message);
          // Fallback: show message that redirect will happen
          console.log("Redirect will happen via background script");
        } else {
          console.log("Redirect message sent successfully");
        }
        
        // Clear the original URL after redirect is sent
        chrome.storage.local.remove(originalUrlKey);
      });
    });
  } catch (error) {
    console.error("Error sending redirect message:", error);
    // Fallback: show message that redirect will happen
    console.log("Redirect will happen via background script");
  }
  
  // Remove message after 2 seconds
  setTimeout(() => {
    if (message.parentNode) {
      message.remove();
    }
  }, 2000);
}

// ─── 5. CLICK HANDLER ─────────────────────────────────────────────────────────
function recordClick(e) {
  console.log("Click recorded on:", e.target);
  
  // Check if the click is inside the tour description UI
  const tourUI = document.getElementById('tour-description-ui');
  if (tourUI && tourUI.contains(e.target)) {
    console.log("Click inside tour UI, ignoring");
    return;
  }
  
  // Check if the click is inside the recording indicator
  const recordingIndicator = document.getElementById('recording-indicator');
  if (recordingIndicator && recordingIndicator.contains(e.target)) {
    console.log("Click inside recording indicator, ignoring");
    return;
  }
  
  const el       = e.target;
  const selector = getUniqueSelector(el);
  console.log("Generated selector:", selector);
  
  // Store the original event data for later execution
  const originalEvent = {
    target: el,
    href: el.href,
    type: el.type,
    tagName: el.tagName
  };
  
  // Prevent the default click behavior to avoid page navigation
  e.preventDefault();
  e.stopPropagation();
  
  // Generate AI description and show UI
  generateAndShowDescription(el, selector, originalEvent);
}

// ─── AI DESCRIPTION GENERATION ────────────────────────────────────────────────
//const OPENROUTER_KEY = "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";
//const MODEL_NAME = "anthropic/claude-3-haiku";

async function generateAndShowDescription(element, selector, originalEvent) {
  // Show loading UI
  const loadingUI = showDescriptionUI("🤖 Generating AI description...", true);
  
  try {
    // Get context about the element
    const context = getElementContext(element);
    
    // Store context for regeneration
    window.currentElementContext = context;
    
    // Generate AI description using OpenRouter API
    const aiDescription = await generateAIDescription(context);
    
    // Show the generated description with edit capability
    showDescriptionUI(aiDescription, false, (finalDescription) => {
      if (finalDescription) {
        saveStep(selector, finalDescription);
      }
      // flash outline
      element.style.outline = "2px dashed red";
      setTimeout(() => (element.style.outline = ""), 750);
      
      // Execute the original click after a short delay to allow UI to close
      setTimeout(() => {
        executeOriginalClick(originalEvent);
      }, 500); // Wait 500ms for UI to close
    });
    
  } catch (error) {
    console.error("AI generation failed:", error);
    // Fallback to manual input
    const message = prompt("Step message? (AI generation failed)");
    if (message) {
      saveStep(selector, message);
      // flash outline
      element.style.outline = "2px dashed red";
      setTimeout(() => (element.style.outline = ""), 750);
      
      // Execute the original click after description is saved
      setTimeout(() => {
        executeOriginalClick(originalEvent);
      }, 500);
    }
  }
}

// Function to execute the original click behavior
function executeOriginalClick(originalEvent) {
  try {
    const { target, href, type, tagName } = originalEvent;
    
    // Temporarily remove the recording event listener to prevent re-triggering
    document.body.removeEventListener("click", recordClick, true);
    
    // Execute the original click behavior based on element type
    if (tagName === 'A' && href) {
      // For links, navigate programmatically
      window.location.href = href;
    } else if (tagName === 'BUTTON' || type === 'submit') {
      // For buttons, trigger click event
      target.click();
    } else {
      // For other elements, just trigger click
      target.click();
    }
    
    // Re-add the event listener after a short delay
    setTimeout(() => {
      document.body.addEventListener("click", recordClick, true);
    }, 100);
    
  } catch (error) {
    console.error("Error executing original click:", error);
    // Re-add the event listener if there was an error
    document.body.addEventListener("click", recordClick, true);
  }
}

function getElementContext(element) {
  const context = {
    tagName: element.tagName.toLowerCase(),
    text: element.textContent?.trim().substring(0, 100) || "",
    className: element.className || "",
    id: element.id || "",
    href: element.href || "",
    title: element.title || "",
    alt: element.alt || "",
    placeholder: element.placeholder || "",
    type: element.type || "",
    role: element.getAttribute('role') || "",
    ariaLabel: element.getAttribute('aria-label') || "",
    pageTitle: document.title,
    pageUrl: location.href,
    surroundingText: getSurroundingText(element)
  };
  
  return context;
}

function getSurroundingText(element) {
  // Get text from nearby elements for context
  const parent = element.parentElement;
  if (!parent) return "";
  
  const siblings = Array.from(parent.children).slice(0, 3);
  const texts = siblings.map(el => el.textContent?.trim()).filter(text => text && text.length < 50);
  return texts.join(" ").substring(0, 200);
}

async function generateAIDescription(context) {
  // Create a comprehensive prompt for AI description generation
  const prompt = `You are an AI assistant that generates helpful tour step descriptions.

Generate a concise, user-friendly description (2-3 lines max) for a tour step that involves clicking on this element.

Element details:
- Tag: ${context.tagName}
- Text: "${context.text}"
- Class: "${context.className}"
- ID: "${context.id}"
- Type: "${context.type}"
- Role: "${context.role}"
- Aria-label: "${context.ariaLabel}"
- Page: "${context.pageTitle}"
- Surrounding context: "${context.surroundingText}"

Requirements:
1. Generate a natural, conversational description
2. Keep it under 3 lines maximum
3. Focus on what the user accomplishes, not technical details
4. Be helpful and clear about the action
5. Use the element's text when available
6. Make it sound like a helpful guide

Example good descriptions:
- "Click the 'Save Changes' button to save your progress and continue."
- "Enter your email address in this field to create your account."
- "Select your preferred option from this dropdown menu."

Generate the description:`;

  try {
    // Call OpenRouter API
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENROUTER_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL_NAME,
        messages: [
          {
            role: "system",
            content: "You are an expert at creating clear, helpful tour step descriptions. Always respond with just the description text, nothing else."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        max_tokens: 150,
        temperature: 0.7
      })
    });

    const data = await response.json();
    
    if (data.error) {
      console.error("OpenRouter API error:", data.error);
      throw new Error(data.error.message || "API call failed");
    }
    
    const description = data.choices?.[0]?.message?.content?.trim();
    
    if (!description) {
      throw new Error("No description generated");
    }
    
    return description;
    
  } catch (error) {
    console.error("OpenRouter API call failed:", error);
    // Fallback to heuristic generation
    return generateHeuristicDescription(context);
  }
}

function generateHeuristicDescription(context) {
  const { tagName, text, type, role, ariaLabel, pageTitle, surroundingText } = context;
  
  // Clean and process text
  const cleanText = text.replace(/\s+/g, ' ').trim();
  const shortText = cleanText.length > 50 ? cleanText.substring(0, 50) + '...' : cleanText;
  
  // Common patterns for different element types
  if (tagName === 'button') {
    if (cleanText) {
      // Analyze button text for common actions
      const lowerText = cleanText.toLowerCase();
      if (lowerText.includes('save') || lowerText.includes('submit')) {
        return `Click the "${shortText}" button to save your changes and continue.`;
      } else if (lowerText.includes('next') || lowerText.includes('continue')) {
        return `Click the "${shortText}" button to proceed to the next step.`;
      } else if (lowerText.includes('back') || lowerText.includes('previous')) {
        return `Click the "${shortText}" button to go back to the previous step.`;
      } else if (lowerText.includes('cancel') || lowerText.includes('close')) {
        return `Click the "${shortText}" button to cancel this action.`;
      } else if (lowerText.includes('delete') || lowerText.includes('remove')) {
        return `Click the "${shortText}" button to remove this item.`;
      } else {
        return `Click the "${shortText}" button to perform this action.`;
      }
    } else if (ariaLabel) {
      return `Click the ${ariaLabel} button to continue with this step.`;
    } else {
      return `Click this button to proceed with the current action.`;
    }
  }
  
  if (tagName === 'a') {
    if (cleanText) {
      const lowerText = cleanText.toLowerCase();
      if (lowerText.includes('login') || lowerText.includes('sign in')) {
        return `Click the "${shortText}" link to access your account.`;
      } else if (lowerText.includes('register') || lowerText.includes('sign up')) {
        return `Click the "${shortText}" link to create a new account.`;
      } else if (lowerText.includes('help') || lowerText.includes('support')) {
        return `Click the "${shortText}" link to get assistance.`;
      } else if (lowerText.includes('settings') || lowerText.includes('preferences')) {
        return `Click the "${shortText}" link to access your settings.`;
      } else {
        return `Click the "${shortText}" link to navigate to this section.`;
      }
    } else {
      return `Click this link to continue to the next step.`;
    }
  }
  
  if (tagName === 'input') {
    if (type === 'submit') {
      return `Click the submit button to save your changes and continue.`;
    } else if (type === 'button') {
      return `Click this button to perform the action.`;
    } else if (type === 'text' || type === 'email' || type === 'password') {
      const placeholder = context.placeholder || '';
      if (placeholder) {
        return `Enter your ${placeholder.toLowerCase()} in this field.`;
      } else if (type === 'email') {
        return `Enter your email address in this field.`;
      } else if (type === 'password') {
        return `Enter your password in this field.`;
      } else {
        return `Fill in this field with the required information.`;
      }
    } else if (type === 'checkbox') {
      return `Check this box to enable this option.`;
    } else if (type === 'radio') {
      return `Select this option to make your choice.`;
    }
  }
  
  if (tagName === 'select') {
    return `Select an option from this dropdown menu to make your choice.`;
  }
  
  if (tagName === 'textarea') {
    const placeholder = context.placeholder || '';
    if (placeholder) {
      return `Enter your ${placeholder.toLowerCase()} in this text area.`;
    } else {
      return `Enter your text in this text area.`;
    }
  }
  
  // Check for common UI patterns based on surrounding text
  if (surroundingText) {
    const lowerSurrounding = surroundingText.toLowerCase();
    if (lowerSurrounding.includes('menu') || lowerSurrounding.includes('navigation')) {
      return `Click this menu item to navigate to this section.`;
    } else if (lowerSurrounding.includes('form') || lowerSurrounding.includes('submit')) {
      return `Click this element to submit the form.`;
    }
  }
  
  // Generic fallback with context
  if (cleanText) {
    return `Click on "${shortText}" to continue with this step.`;
  } else {
    return `Click on this element to proceed with the tour.`;
  }
}

// Enhanced regeneration function
async function regenerateDescription() {
  const ui = document.getElementById('tour-description-ui');
  if (!ui) return;
  
  const textarea = ui.querySelector('.tour-description-textarea');
  if (!textarea) return;
  
  // Check if user is currently editing (typing)
  if (textarea.dataset.isEditing === 'true') {
    console.log('User is editing, skipping regeneration');
    return;
  }
  
  // Show loading state
  textarea.value = '🤖 Generating new description...';
  textarea.disabled = true;
  
  try {
    // Get the current element context
    const currentContext = window.currentElementContext;
    if (!currentContext) {
      textarea.value = 'Unable to regenerate - context not available';
      textarea.disabled = false;
      return;
    }
    
    // Generate new description using OpenRouter API with variation
    const newDescription = await generateAIDescriptionWithVariation(currentContext);
    textarea.value = newDescription;
    
    // Update the original value
    textarea.dataset.originalValue = newDescription;
    
  } catch (error) {
    console.error('Regeneration failed:', error);
    textarea.value = 'Failed to regenerate description. Please edit manually.';
  } finally {
    textarea.disabled = false;
    textarea.focus();
  }
}

// Function to generate descriptions with variations using OpenRouter API
async function generateAIDescriptionWithVariation(context) {
  const variationPrompt = `You are an AI assistant that generates helpful tour step descriptions.

Generate a DIFFERENT variation of a tour step description (2-3 lines max) for this element. Make it sound natural and conversational, but use different wording than typical descriptions.

Element details:
- Tag: ${context.tagName}
- Text: "${context.text}"
- Class: "${context.className}"
- ID: "${context.id}"
- Type: "${context.type}"
- Role: "${context.role}"
- Aria-label: "${context.ariaLabel}"
- Page: "${context.pageTitle}"
- Surrounding context: "${context.surroundingText}"

Requirements:
1. Generate a DIFFERENT variation (not the same as before)
2. Keep it under 3 lines maximum
3. Use alternative phrasings like "Select", "Tap", "Choose", "Press" instead of just "Click"
4. Be creative but still helpful and clear
5. Focus on what the user accomplishes

Generate a different variation:`;

  try {
    // Call OpenRouter API with higher temperature for variation
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENROUTER_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL_NAME,
        messages: [
          {
            role: "system",
            content: "You are an expert at creating clear, helpful tour step descriptions. Always respond with just the description text, nothing else. Generate variations with different wording."
          },
          {
            role: "user",
            content: variationPrompt
          }
        ],
        max_tokens: 150,
        temperature: 0.9 // Higher temperature for more variation
      })
    });

    const data = await response.json();
    
    if (data.error) {
      console.error("OpenRouter API error:", data.error);
      throw new Error(data.error.message || "API call failed");
    }
    
    const description = data.choices?.[0]?.message?.content?.trim();
    
    if (!description) {
      throw new Error("No description generated");
    }
    
    return description;
    
  } catch (error) {
    console.error("OpenRouter API call failed:", error);
    // Fallback to heuristic generation with variation
    return generateHeuristicDescriptionWithVariation(context);
  }
}

// Function to generate descriptions with variations
function generateHeuristicDescriptionWithVariation(context) {
  const { tagName, text, type, role, ariaLabel, pageTitle, surroundingText } = context;
  
  // Clean and process text
  const cleanText = text.replace(/\s+/g, ' ').trim();
  const shortText = cleanText.length > 50 ? cleanText.substring(0, 50) + '...' : cleanText;
  
  // Array of variations for different element types
  const variations = {
    button: [
      `Click the "${shortText}" button to proceed with this action.`,
      `Select the "${shortText}" button to continue.`,
      `Press the "${shortText}" button to move forward.`,
      `Tap the "${shortText}" button to proceed.`
    ],
    link: [
      `Click the "${shortText}" link to navigate to this section.`,
      `Select the "${shortText}" link to continue.`,
      `Follow the "${shortText}" link to proceed.`,
      `Tap the "${shortText}" link to navigate.`
    ],
    input: [
      `Enter your information in this field.`,
      `Fill in this field with the required details.`,
      `Type your data into this input field.`,
      `Provide the necessary information here.`
    ],
    select: [
      `Choose an option from this dropdown menu.`,
      `Select your preference from this list.`,
      `Pick an option from this selection menu.`,
      `Make your choice from this dropdown.`
    ]
  };
  
  // Determine the element type and get a random variation
  let elementType = 'generic';
  if (tagName === 'button') elementType = 'button';
  else if (tagName === 'a') elementType = 'link';
  else if (tagName === 'input') elementType = 'input';
  else if (tagName === 'select') elementType = 'select';
  
  const typeVariations = variations[elementType] || variations.generic;
  const randomIndex = Math.floor(Math.random() * typeVariations.length);
  
  return typeVariations[randomIndex];
}

function showDescriptionUI(description, isLoading = false, onConfirm = null) {
  // Remove any existing UI
  const existing = document.getElementById('tour-description-ui');
  if (existing) existing.remove();
  
  const ui = document.createElement('div');
  ui.id = 'tour-description-ui';
  
  const content = `
    <div class="tour-description-header">
      <h3>${isLoading ? 'Generating Description...' : 'Tour Step Description'}</h3>
      <button class="tour-description-close" onclick="this.parentElement.parentElement.parentElement.remove()">×</button>
    </div>
    <div class="tour-description-content">
      ${isLoading ? 
        `<div class="tour-description-loading">${description}</div>` :
        `<textarea class="tour-description-textarea" placeholder="Enter description...">${description}</textarea>`
      }
    </div>
    ${!isLoading ? `
      <div class="tour-description-actions">
        <button class="tour-description-regenerate" id="regenerate-btn">🔄 Regenerate</button>
        <button class="tour-description-confirm" id="confirm-btn">✅ Confirm</button>
      </div>
      <div class="tour-description-help">
        <small>💡 Press Ctrl+Enter to confirm, Esc to cancel</small>
      </div>
    ` : ''}
  `;
  
  ui.innerHTML = content;
  
  // Add comprehensive styles
  const style = document.createElement('style');
  style.textContent = `
    #tour-description-ui {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      border: 2px solid #007bff;
      border-radius: 12px;
      padding: 0;
      z-index: 1000000;
      box-shadow: 0 10px 30px rgba(0,0,0,0.3);
      min-width: 400px;
      max-width: 500px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      overflow: hidden;
    }
    
    .tour-description-header {
      background: #007bff;
      color: white;
      padding: 15px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    
    .tour-description-header h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
    }
    
    .tour-description-close {
      background: none;
      border: none;
      color: white;
      font-size: 20px;
      cursor: pointer;
      padding: 0;
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      transition: background-color 0.2s;
    }
    
    .tour-description-close:hover {
      background: rgba(255,255,255,0.2);
    }
    
    .tour-description-content {
      padding: 20px;
    }
    
    .tour-description-loading {
      text-align: center;
      color: #666;
      font-style: italic;
      padding: 20px;
    }
    
    .tour-description-textarea {
      width: 100%;
      min-height: 80px;
      border: 1px solid #ddd;
      border-radius: 6px;
      padding: 12px;
      font-family: inherit;
      font-size: 14px;
      line-height: 1.4;
      resize: vertical;
      box-sizing: border-box;
    }
    
    .tour-description-textarea:focus {
      outline: none;
      border-color: #007bff;
      box-shadow: 0 0 0 2px rgba(0,123,255,0.2);
    }
    
    .tour-description-actions {
      padding: 0 20px 15px;
      display: flex;
      gap: 10px;
      justify-content: flex-end;
    }
    
    .tour-description-actions button {
      padding: 8px 16px;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 500;
      transition: all 0.2s;
    }
    
    .tour-description-regenerate {
      background: #f8f9fa;
      color: #495057;
      border: 1px solid #dee2e6;
    }
    
    .tour-description-regenerate:hover {
      background: #e9ecef;
    }
    
    .tour-description-confirm {
      background: #007bff;
      color: white;
    }
    
    .tour-description-confirm:hover {
      background: #0056b3;
    }
    
    .tour-description-help {
      padding: 0 20px 15px;
      text-align: center;
      color: #6c757d;
    }
  `;
  
  document.head.appendChild(style);
  document.body.appendChild(ui);
  
  // Prevent clicks inside the popup from bubbling up to the document
  ui.addEventListener('click', (e) => {
    e.stopPropagation();
  });
  
  // Add keyboard shortcuts
  if (!isLoading) {
    const textarea = ui.querySelector('.tour-description-textarea');
    if (textarea) {
      textarea.focus();
      
      // Handle keyboard shortcuts
      const handleKeydown = (e) => {
        if (e.ctrlKey && e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          // Trigger the confirm button click
          const confirmBtn = ui.querySelector('#confirm-btn');
          if (confirmBtn) {
            confirmBtn.click();
          }
        } else if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          ui.remove();
        }
      };
      
      textarea.addEventListener('keydown', handleKeydown);
      
      // Clean up event listener when UI is removed
      const originalRemove = ui.remove;
      ui.remove = function() {
        textarea.removeEventListener('keydown', handleKeydown);
        originalRemove.call(this);
      };
    }
  }
  
  // Store callback for later use
  if (onConfirm) {
    // Add event listeners for buttons
    const confirmBtn = ui.querySelector('#confirm-btn');
    const regenerateBtn = ui.querySelector('#regenerate-btn');
    
    if (confirmBtn) {
      confirmBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const textarea = ui.querySelector('.tour-description-textarea');
        const finalDescription = textarea.value.trim();
        if (finalDescription) {
          onConfirm(finalDescription);
          ui.remove();
        }
      });
    }
    
    if (regenerateBtn) {
      regenerateBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        // Call the enhanced regeneration function
        await regenerateDescription();
      });
    }
    
    // Store the original textarea value to detect if user is editing
    const textarea = ui.querySelector('.tour-description-textarea');
    if (textarea) {
      textarea.dataset.originalValue = textarea.value;
      
      // Track when user is editing
      let editTimeout;
      textarea.addEventListener('input', () => {
        textarea.dataset.isEditing = 'true';
        clearTimeout(editTimeout);
        editTimeout = setTimeout(() => {
          textarea.dataset.isEditing = 'false';
        }, 1000); // Consider user stopped editing after 1 second of no input
      });
      
      textarea.addEventListener('focus', () => {
        textarea.dataset.isEditing = 'true';
      });
      
      textarea.addEventListener('blur', () => {
        setTimeout(() => {
          textarea.dataset.isEditing = 'false';
        }, 500);
      });
      
      // Ensure textarea is clickable and editable
      textarea.addEventListener('click', (e) => {
        e.stopPropagation();
      });
      
      textarea.addEventListener('mousedown', (e) => {
        e.stopPropagation();
      });
    }
  }
  
  return ui;
}

function saveStep(selector, message) {
  const step = { url: location.href, selector, message };
  console.log("Saving step:", step);

  // Check if Chrome extension APIs are available
  if (typeof chrome !== 'undefined' && chrome.storage) {
    chrome.storage.local.get([tourKey], (data) => {
      const prev = data[tourKey] || [];
      prev.push(step);
      chrome.storage.local.set({ [tourKey]: prev }, () => {
        console.log("Step saved, total steps:", prev.length);
      });
    });
  } else {
    console.log("Demo mode: Step would be saved:", step);
  }
}

// Add this function to check recording state periodically
function ensureRecordingState() {
  if (window.tourIsRecording) {
    // Re-add the click listener to ensure it's still active
    document.body.removeEventListener("click", recordClick, true);
    document.body.addEventListener("click", recordClick, true);
    
    // Ensure the indicator is still there
    if (!document.getElementById("recording-indicator")) {
      createRecordingIndicator();
    }
  }
}

// Call this periodically to ensure recording state is maintained
setInterval(ensureRecordingState, 1000);

function getUniqueSelector(el) {
  if (el.id) {
    // Clean the ID to make it a valid CSS selector
    const cleanId = el.id.replace(/[^a-zA-Z0-9_-]/g, '');
    return "#" + cleanId;
  }
  
  const path = [];
  while (el && el.nodeType === Node.ELEMENT_NODE) {
    let selector = el.nodeName.toLowerCase();
    
    if (el.className) {
      // Clean class names to make them valid CSS selectors
      const cleanClasses = el.className.trim().split(/\s+/).map(cls => 
        cls.replace(/[^a-zA-Z0-9_-]/g, '')
      ).filter(cls => cls.length > 0).join('.');
      
      if (cleanClasses) {
        selector += "." + cleanClasses;
      }
    }
    
    const siblingIndex = Array.from(el.parentNode?.children || []).indexOf(el) + 1;
    selector += `:nth-child(${siblingIndex})`;
    path.unshift(selector);
    el = el.parentElement;
  }
  return path.join(" > ");
}

// Update the replay function to clear old state and start fresh
window.replayTour = () => {
  // Check if Chrome extension APIs are available
  if (typeof chrome === 'undefined' || !chrome.storage) {
    console.log("Demo mode: Tour replay would work in Chrome extension context");
    return;
  }
  
  const key = "dynamicTour_" + location.hostname;
  chrome.storage.local.get([key], (res) => {
    const steps = res[key];
    if (!steps || !steps.length) {
      console.log("No tour found for replay");
      return;
    }

    console.log("Starting replay with", steps.length, "steps");

    // Clear any existing replay state first
    chrome.storage.local.remove([replayKey], () => {
          // Initialize replay state - ALWAYS start from index 0
    window.tourIsReplaying = true;
    window.tourReplaySteps = steps;
    window.tourReplayIndex = 0; // Always start from the beginning
      
      // Save replay state to storage with index 0
      chrome.storage.local.set({
        [replayKey]: {
          isReplaying: true,
          steps: steps,
          index: 0 // Always start from the beginning
        }
      }, () => {
        console.log("Replay state saved, starting from step 1");
        showReplayStep();
      });
    });
  });
};

// Also add a function to manually reset replay state
window.resetReplay = () => {
  window.tourIsReplaying = false;
  window.tourIsExecutingStep = false;
  window.tourReplaySteps = [];
  window.tourReplayIndex = 0;
  
  // Check if Chrome extension APIs are available
  if (typeof chrome !== 'undefined' && chrome.storage) {
    chrome.storage.local.remove([replayKey]);
  }
  
  console.log("Replay state reset");
  console.log("🔄 Tour replay reset");
};

// Add a function to wait for page to be ready
function waitForPageLoad() {
  return new Promise((resolve) => {
    if (document.readyState === 'complete') {
      resolve();
    } else {
      window.addEventListener('load', resolve, { once: true });
    }
  });
}

// Add a function to wait for specific elements to be available
function waitForElement(selector, timeout = 10000) {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    
    const checkElement = () => {
      const element = document.querySelector(selector);
      if (element) {
        resolve(element);
        return;
      }
      
      if (Date.now() - startTime > timeout) {
        reject(new Error(`Element not found: ${selector}`));
        return;
      }
      
      setTimeout(checkElement, 100);
    };
    
    checkElement();
  });
}

function showReplayStep() {
  // Prevent multiple simultaneous executions
  if (window.tourIsExecutingStep) {
    console.log("Step already executing, skipping...");
    return;
  }
  
  window.tourIsExecutingStep = true;
  
  console.log(`Replay step ${window.tourReplayIndex + 1} of ${window.tourReplaySteps.length}`);
  
  if (window.tourReplayIndex >= window.tourReplaySteps.length) {
    // Tour completed
    console.log("Tour completed - all steps done");
    window.tourIsReplaying = false;
    window.tourIsExecutingStep = false;
    
    // Check if Chrome extension APIs are available
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.remove([replayKey]);
    }
    
    showTourCompletedMessage();
    return;
  }

  const step = window.tourReplaySteps[window.tourReplayIndex];
  console.log("Current step:", step);
  
  // Wait for page to be fully loaded first
  waitForPageLoad().then(() => {
    console.log("Page loaded, looking for element:", step.selector);
    
    // Try to find the element with retries
    waitForElement(step.selector, 15000).then((el) => {
      console.log("Element found:", step.selector);
      
      el.scrollIntoView({ behavior: "smooth", block: "center" });

      // highlight element with red border
      const overlay = document.createElement("div");
      Object.assign(overlay.style, {
        position: "absolute",
        border: "3px solid #ff4444",
        borderRadius: "6px",
        zIndex: 99998,
        pointerEvents: "none",
        boxShadow: "0 0 8px rgba(255, 68, 68, 0.6)",
        transition: "all 0.3s ease",
        backgroundColor: "rgba(255, 68, 68, 0.1)"
      });

      const rect = el.getBoundingClientRect();
      overlay.style.top = `${rect.top + window.scrollY - 3}px`;
      overlay.style.left = `${rect.left + window.scrollX - 3}px`;
      overlay.style.width = `${rect.width + 6}px`;
      overlay.style.height = `${rect.height + 6}px`;

      document.body.appendChild(overlay);

      // Enhanced tooltip UI
      const tooltip = document.createElement("div");
      tooltip.innerHTML = `
        <div style="
          position: absolute;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 12px 16px;
          border-radius: 12px;
          z-index: 100000;
          font-family: 'Segoe UI', Arial, sans-serif;
          font-size: 14px;
          font-weight: 500;
          max-width: 350px;
          box-shadow: 0 8px 25px rgba(102, 126, 234, 0.3);
          border: 1px solid rgba(255, 255, 255, 0.2);
          backdrop-filter: blur(10px);
          animation: tooltipFadeIn 0.3s ease-out;
        ">
          <div style="
            display: flex;
            align-items: center;
            gap: 8px;
            margin-bottom: 6px;
          ">
            <span style="font-size: 16px;">🎯</span>
            <span style="font-weight: 600; font-size: 13px; opacity: 0.9;">Step ${window.tourReplayIndex + 1}</span>
          </div>
          <div style="line-height: 1.4; font-size: 13px;">
            ${step.message}
          </div>
        </div>
        <style>
          @keyframes tooltipFadeIn {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
          }
        </style>
      `;
      
      Object.assign(tooltip.style, {
        position: "absolute",
        top: `${rect.bottom + window.scrollY + 15}px`,
        left: `${rect.left + window.scrollX}px`,
        zIndex: 100000
      });
      document.body.appendChild(tooltip);

      // Wait a bit, then click the element and move to next step
      setTimeout(() => {
        overlay.remove();
        tooltip.remove();
        
        // Simulate a click on the element
        try {
          // Check if this is the last step to prevent navigation
          if (window.tourReplayIndex >= window.tourReplaySteps.length - 1) {
            console.log("Last step - skipping click to prevent navigation");
          } else {
            el.click();
            console.log("Clicked element:", step.selector);
          }
        } catch (error) {
          console.log("Could not click element:", error);
        }
        
        // Move to next step BEFORE the page might navigate
        window.tourReplayIndex++;
        console.log(`Moving to step ${window.tourReplayIndex + 1}`);
        
        // Update state immediately
        updateReplayState();
        
        // Reset the execution flag
        window.tourIsExecutingStep = false;
        
        // If this was the last step, complete the tour
        if (window.tourReplayIndex >= window.tourReplaySteps.length) {
          console.log("Tour completed - all steps done");
          window.tourIsReplaying = false;
          chrome.storage.local.remove([replayKey]);
          // Check replay source from storage
          chrome.storage.local.get(['replaySource'], (data) => {
            const replaySource = data.replaySource || 'unknown';
            console.log("Replay source:", replaySource);
            const shouldRedirect = replaySource === 'landing';
            console.log("Should redirect:", shouldRedirect);
            showTourCompletedMessage(!shouldRedirect); // Pass fromDemo = true if should NOT redirect
            
            // Clear the replay source
            chrome.storage.local.remove(['replaySource']);
          });
          // Clear the flags and set completion flag in storage
          window.isDemoReplay = false;
          window.isLandingPageReplay = false;
          const demoCompletedKey = "demoCompleted_" + location.hostname;
          chrome.storage.local.set({ [demoCompletedKey]: true });
          return;
        }
        
        // Otherwise, continue to next step after a delay
        setTimeout(() => {
          showReplayStep();
        }, 2000); // Wait 2 seconds before next step
      }, 2000); // Show highlight for 2 seconds
      
    }).catch((error) => {
      console.log("Element not found after timeout:", step.selector);
      console.log("Error:", error.message);
      
      // Skip this step and move to next
      window.tourReplayIndex++;
      updateReplayState();
      window.tourIsExecutingStep = false;
      
      if (window.tourReplayIndex >= window.tourReplaySteps.length) {
        console.log("Tour completed - all steps done");
        window.tourIsReplaying = false;
        chrome.storage.local.remove([replayKey]);
        // Check replay source from storage
        chrome.storage.local.get(['replaySource'], (data) => {
          const replaySource = data.replaySource || 'unknown';
          console.log("Replay source:", replaySource);
          const shouldRedirect = replaySource === 'landing';
          console.log("Should redirect:", shouldRedirect);
          showTourCompletedMessage(!shouldRedirect); // Pass fromDemo = true if should NOT redirect
          
          // Clear the replay source
          chrome.storage.local.remove(['replaySource']);
        });
        // Clear the flags and set completion flag in storage
        window.isDemoReplay = false;
        window.isLandingPageReplay = false;
        const demoCompletedKey = "demoCompleted_" + location.hostname;
        chrome.storage.local.set({ [demoCompletedKey]: true });
        return;
      }
      
      // Try next step
      setTimeout(() => {
        showReplayStep();
      }, 1000);
    });
    
  }).catch((error) => {
    console.log("Page load error:", error);
    window.tourIsExecutingStep = false;
  });
}

function updateReplayState() {
  console.log(`Updating replay state: step ${window.tourReplayIndex} of ${window.tourReplaySteps.length}`);
  chrome.storage.local.set({
    [replayKey]: {
      isReplaying: window.tourIsReplaying,
      steps: window.tourReplaySteps,
      index: window.tourReplayIndex
    }
  });
}

// Also update the checkAndResumeReplay function to handle this better
function checkAndResumeReplay() {
  chrome.storage.local.get([replayKey], (data) => {
    console.log("Checking replay state:", data);
    if (data[replayKey]) {
      const replayData = data[replayKey];
      window.tourIsReplaying = replayData.isReplaying;
      window.tourReplaySteps = replayData.steps || [];
      window.tourReplayIndex = replayData.index || 0;
      
      console.log(`Replay state: ${window.tourIsReplaying}, steps: ${window.tourReplaySteps.length}, index: ${window.tourReplayIndex}`);
      
      // Only resume if we're actually replaying and have steps
      if (window.tourIsReplaying && window.tourReplaySteps.length > 0 && window.tourReplayIndex < window.tourReplaySteps.length) {
        console.log("Resuming replay from step:", window.tourReplayIndex + 1);
        // Reset the execution flag when resuming
        window.tourIsExecutingStep = false;
        // Add a longer delay to ensure page is fully loaded
        setTimeout(() => {
          showReplayStep();
        }, 1000);
      } else if (window.tourIsReplaying && window.tourReplayIndex >= window.tourReplaySteps.length) {
        // Tour was completed, clean up
        console.log("Tour was already completed, cleaning up");
        window.tourIsReplaying = false;
        chrome.storage.local.remove([replayKey]);
      } else {
        // Invalid state, clean up
        console.log("Invalid replay state, cleaning up");
        window.tourIsReplaying = false;
        chrome.storage.local.remove([replayKey]);
      }
    }
  });
}

// Add a function to stop replay
window.stopReplay = () => {
  isReplaying = false;
  chrome.storage.local.remove([replayKey]);
  console.log("Replay stopped");
};




// ⬇️  add once at the bottom of tour.js
chrome.runtime.onMessage.addListener((msg, _sender, _send) => {
  console.log("🎯 Tour.js received message:", msg);
  switch (msg?.tourAction) {
    case "start":  
      console.log("🎬 Starting tour recording...");
      startTourRecording(); 
      break;
    case "stop":   
      console.log("🛑 Stopping tour recording...");
      stopTourRecording();  
      break;
    case "replay": 
      console.log("🔄 Starting tour replay from landing page...");
      // Set flag to indicate this is from landing page (should redirect)
      window.isLandingPageReplay = true;
      window.isDemoReplay = false; // Ensure demo flag is false for landing page
      // Store the replay source in storage
      chrome.storage.local.set({ replaySource: "landing" });
      replayTour();         
      break;
    case "export":
      (async () => {
        const key = "dynamicTour_" + location.hostname;
        const data = await chrome.storage.local.get([key]);
        chrome.runtime.sendMessage({ tourExport: data[key] || [] });
      })();
      break;
  }
});

// Add initialization logging
console.log("🎯 Tour.js script loaded on:", window.location.href);

function showTourCompletedMessage(fromDemo = false) {
  // Remove any existing message
  const existingMessage = document.getElementById('tour-completed-message');
  if (existingMessage) existingMessage.remove();
  
  const message = document.createElement("div");
  message.id = "tour-completed-message";
  message.innerHTML = `
    <div style="
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: #28a745;
      color: white;
      padding: 20px 30px;
      border-radius: 12px;
      z-index: 100001;
      font-family: Arial, sans-serif;
      text-align: center;
      box-shadow: 0 8px 25px rgba(0,0,0,0.3);
      animation: slideIn 0.5s ease-out;
    ">
      <div style="font-size: 48px; margin-bottom: 10px;">🎉</div>
      <div style="font-size: 18px; font-weight: bold; margin-bottom: 5px;">Tour Completed!</div>
      <div style="font-size: 14px; opacity: 0.9;">Thank you for completing the tour!</div>
      ${fromDemo ? '' : '<div style="font-size: 12px; opacity: 0.7; margin-top: 10px;">Redirecting to landing page...</div>'}
    </div>
    <style>
      @keyframes slideIn {
        from { opacity: 0; transform: translate(-50%, -60%); }
        to { opacity: 1; transform: translate(-50%, -50%); }
      }
    </style>
  `;
  
  document.body.appendChild(message);
  
  // Only redirect if not from demo
  if (!fromDemo) {
    // Send message to background script to handle redirect
    try {
      // Get the original URL from storage
      chrome.storage.local.get([originalUrlKey], (data) => {
        console.log("=== REDIRECT DEBUG ===");
        console.log("Raw storage data:", data);
        console.log("originalUrlKey:", originalUrlKey);
        console.log("data[originalUrlKey]:", data[originalUrlKey]);
        console.log("window.location.href:", window.location.href);
        
        const originalUrl = data[originalUrlKey] || window.location.href;
        console.log("Final originalUrl used:", originalUrl);
        console.log("=====================");
        
        chrome.runtime.sendMessage({ 
          action: "redirectToLanding",
          currentUrl: originalUrl 
        }, (response) => {
          if (chrome.runtime.lastError) {
            console.error("Error sending redirect message:", chrome.runtime.lastError.message);
            // Fallback: show message that redirect will happen
            console.log("Redirect will happen via background script");
          } else {
            console.log("Redirect message sent successfully");
          }
          
          // Clear the original URL after redirect is sent
          chrome.storage.local.remove(originalUrlKey);
        });
      });
    } catch (error) {
      console.error("Error sending redirect message:", error);
      // Fallback: show message that redirect will happen
      console.log("Redirect will happen via background script");
    }
  }
  
  // Remove message after 2 seconds
  setTimeout(() => {
    if (message.parentNode) {
      message.remove();
    }
  }, 2000);
}

// Debug function to check stored URLs
window.debugStoredUrls = () => {
  chrome.storage.local.get([originalUrlKey, tourKey, finalKey], (data) => {
    console.log("=== DEBUG STORED URLS ===");
    console.log("Stored data:", data);
    console.log("Original URL stored:", data[originalUrlKey]);
    console.log("Current page URL:", window.location.href);
    console.log("Storage key used:", originalUrlKey);
    console.log("========================");
  });
};

// Function to clear stored original URL (for testing)
window.clearStoredUrl = () => {
  chrome.storage.local.remove(originalUrlKey, () => {
    console.log("Stored original URL cleared");
  });
};


