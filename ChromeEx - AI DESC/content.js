/* ----------  CONFIG  ---------- */
const OPENROUTER_KEY = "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";
const MODEL_NAME     = "anthropic/claude-3-haiku";
/* -------------------------------- */

/* ----  Floating Chat Button  ---- */
const btn = document.createElement("button");
btn.textContent = "🤖 AI Guide";
Object.assign(btn.style, {
  position: "fixed", bottom: "20px", right: "20px",
  zIndex: "99999", padding: "12px 20px",
  background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)", 
  color: "#ffffff",
  border: "none", borderRadius: "25px", cursor: "pointer",
  fontSize: "14px", fontWeight: "600",
  boxShadow: "0 4px 15px rgba(102, 126, 234, 0.3)",
  transition: "all 0.3s ease",
  fontFamily: "'Segoe UI', Arial, sans-serif"
});

btn.addEventListener("mouseenter", () => {
  btn.style.transform = "translateY(-2px)";
  btn.style.boxShadow = "0 6px 20px rgba(102, 126, 234, 0.4)";
});

btn.addEventListener("mouseleave", () => {
  btn.style.transform = "translateY(0)";
  btn.style.boxShadow = "0 4px 15px rgba(102, 126, 234, 0.3)";
});

document.body.appendChild(btn);

/* --------  Chat Box  -------- */
const chatBox = document.createElement("div");
Object.assign(chatBox.style, {
  position: "fixed", bottom: "80px", right: "20px",
  width: "350px", height: "500px", display: "none",
  background: "#ffffff", border: "none",
  borderRadius: "20px", padding: "0", zIndex: "99999",
  boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
  fontFamily: "'Segoe UI', Arial, sans-serif", flexDirection: "column",
  overflow: "hidden"
});

chatBox.innerHTML = `
  <style>
    .chat-header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 15px 20px;
      border-radius: 20px 20px 0 0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-weight: 600;
    }
    
    .chat-header strong {
      font-size: 16px;
      color: white;
    }
    
    #clearBtn {
      background: rgba(255,255,255,0.2);
      color: white;
      border: none;
      padding: 6px 12px;
      border-radius: 15px;
      cursor: pointer;
      font-size: 12px;
      transition: all 0.2s ease;
      font-weight: 500;
    }
    
    #clearBtn:hover {
      background: rgba(255,255,255,0.3);
      transform: scale(1.05);
    }
    
    .chat-body {
      flex: 1;
      padding: 15px;
      background: #f8f9fa;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
    }
    
    .bubble-wrap {
      display: flex;
      margin: 8px 0;
      animation: fadeIn 0.3s ease;
    }
    
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    
    .bubble {
      max-width: 85%;
      padding: 12px 16px;
      border-radius: 18px;
      line-height: 1.4;
      word-wrap: break-word;
      font-size: 14px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
      position: relative;
    }
    
    .bubble-user {
      margin-left: auto;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border-bottom-right-radius: 6px;
    }
    
    .bubble-ai {
      margin-right: auto;
      background: white;
      color: #2c3e50;
      border: 1px solid #e9ecef;
      border-bottom-left-radius: 6px;
    }
    
    .chat-input-area {
      padding: 15px;
      background: white;
      border-top: 1px solid #e9ecef;
      border-radius: 0 0 20px 20px;
    }
    
    .input-container {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 10px;
    }
    
    #chatInput {
      flex: 1;
      height: 40px;
      font-size: 14px;
      border-radius: 20px;
      padding: 10px 15px;
      border: 2px solid #e9ecef;
      resize: none;
      font-family: inherit;
      transition: border-color 0.3s ease;
      background: white;
      color: #2c3e50;
    }
    
    #chatInput:focus {
      outline: none;
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
    }
    
    .send-btn-meta {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border: none;
      border-radius: 50%;
      width: 40px;
      height: 40px;
      display: flex;
      justify-content: center;
      align-items: center;
      cursor: pointer;
      color: white;
      font-size: 16px;
      transition: all 0.2s ease;
      box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
    }
    
    .send-btn-meta:hover {
      transform: scale(1.1);
      box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
    }
    
    .chat-controls {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      color: #6c757d;
    }
    
    .enter-toggle {
      display: flex;
      align-items: center;
      gap: 5px;
    }
    
    .enter-toggle input[type="checkbox"] {
      accent-color: #667eea;
    }
    
    #micBtn {
      background: #f8f9fa;
      border: 1px solid #e9ecef;
      padding: 8px 12px;
      border-radius: 15px;
      cursor: pointer;
      font-size: 14px;
      transition: all 0.2s ease;
      color: #6c757d;
    }
    
    #micBtn:hover {
      background: #e9ecef;
      color: #495057;
    }
    
    #micBtn.recording {
      background: #dc3545;
      color: white;
      border-color: #dc3545;
      animation: pulse 1.5s infinite;
    }
    
    #demoBtn:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
    }
    
    @keyframes pulse {
      0% { transform: scale(1); }
      50% { transform: scale(1.05); }
      100% { transform: scale(1); }
    }
    
    /* Custom scrollbar */
    .chat-body::-webkit-scrollbar {
      width: 6px;
    }
    
    .chat-body::-webkit-scrollbar-track {
      background: #f1f1f1;
      border-radius: 3px;
    }
    
    .chat-body::-webkit-scrollbar-thumb {
      background: #c1c1c1;
      border-radius: 3px;
    }
    
    .chat-body::-webkit-scrollbar-thumb:hover {
      background: #a8a8a8;
    }
  </style>

  <div class="chat-header">
    <strong>🤖 AI Guide</strong>
    <button id="clearBtn" title="Clear chat">Clear</button>
  </div>

  <div class="chat-body" id="chatLog"></div>

  <div class="chat-input-area">
    <div class="input-container">
      <textarea id="chatInput" placeholder="Ask me anything about this website..."></textarea>
      <button id="sendBtn" class="send-btn-meta">➤</button>
    </div>
    
    <div class="chat-controls">
      <label class="enter-toggle">
        <input type="checkbox" id="enterToggle" checked>
        Press Enter to Send
      </label>
      <div style="display: flex; gap: 8px;">
        <button id="demoBtn" title="Play Demo" style="
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          padding: 8px 12px;
          border-radius: 15px;
          cursor: pointer;
          font-size: 14px;
          transition: all 0.2s ease;
          font-weight: 600;
        ">🎬 Demo</button>
        <button id="micBtn">🎤</button>
      </div>
    </div>
  </div>
`;

document.body.appendChild(chatBox);

// Toggle-based send on Enter
const input = chatBox.querySelector("#chatInput");
input.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey && document.getElementById("enterToggle").checked) {
    e.preventDefault();
    document.getElementById("sendBtn").click();
  }
});

// Speech Recognition (browser-based)
let recognition;
let isRecording = false;
const micBtn = chatBox.querySelector("#micBtn");

if ('webkitSpeechRecognition' in window) {
  recognition = new webkitSpeechRecognition();
  recognition.lang = 'en-US';
  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onstart = () => {
    micBtn.classList.add("recording");
    micBtn.textContent = "🔴";
    isRecording = true;
  };

  recognition.onend = () => {
    micBtn.classList.remove("recording");
    micBtn.textContent = "🎤";
    isRecording = false;
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    input.value += transcript;
    document.getElementById("sendBtn").click();
  };

  recognition.onerror = (event) => {
    console.error('Speech recognition error:', event.error);
    micBtn.classList.remove("recording");
    micBtn.textContent = "🎤";
    isRecording = false;
  };
}

micBtn.addEventListener("click", () => {
  if (!recognition) return alert('Speech recognition not supported.');
  if (!isRecording) {
    recognition.start();
  } else {
    recognition.stop();
  }
});

chatBox.querySelector("#micBtn").addEventListener("click", () => {
  if (recognition) {
    recognition.start();
  } else {
    alert('Speech recognition not supported.');
  }
});

// Demo button functionality - moved to after chatBox creation
setTimeout(() => {
  const demoBtn = chatBox.querySelector("#demoBtn");
  if (demoBtn) {
    console.log("Demo button found, adding event listener");
    demoBtn.addEventListener("click", () => {
      console.log("Demo button clicked!");
      // Check if there's a demo available for this site
      const demoKey = "dynamicTour_" + location.hostname;
      
      chrome.storage.local.get([demoKey], (data) => {
        console.log("Demo storage data:", data);
        const demoSteps = data[demoKey];
        if (demoSteps && demoSteps.length > 0) {
          console.log("Demo found, starting replay");
          // Demo exists, start it
          if (typeof window.replayTour === 'function') {
            // Set a flag to indicate this is from demo
            window.isDemoReplay = true;
            window.replayTour();
          } else {
            // Fallback: send message to trigger replay
            chrome.runtime.sendMessage({ tourAction: "replay" });
          }
        } else {
          console.log("No demo found, showing message");
          // No demo available, show message in chat
          addBubble("assistant", "No demo is available for this website yet. You can record a demo from the landing page!");
        }
      });
    });
  } else {
    console.log("Demo button not found");
  }
}, 100);


/* ----------  Helpers  ---------- */
const siteKey = "chatHistory_" + window.location.hostname;

function addBubble(role, content) {
  const chatLog = document.getElementById("chatLog");
  const wrap    = document.createElement("div");
  wrap.className = "bubble-wrap";
  const bub     = document.createElement("div");
  bub.className = "bubble " + (role === "user" ? "bubble-user" : "bubble-ai");
  bub.textContent = content;
  wrap.appendChild(bub);
  chatLog.appendChild(wrap);
  chatLog.scrollTop = chatLog.scrollHeight;
  return bub; // in case caller wants a reference
}
function highlightElementByText(keywords) {
  const lowerKeywords = keywords.map(k => k.toLowerCase());
  const allElements = document.querySelectorAll("button, a, input[type=button], input[type=submit]");

  for (const el of allElements) {
    const text = el.innerText || el.value || el.getAttribute("aria-label") || "";
    const lowerText = text.toLowerCase();
    if (lowerKeywords.some(kw => lowerText.includes(kw))) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });

      el.style.position = "relative";

      // Add highlight effect
      const highlight = document.createElement("div");
      Object.assign(highlight.style, {
        position: "absolute",
        top: "-8px",
        left: "-8px",
        right: "-8px",
        bottom: "-8px",
        border: "2px solid red",
        borderRadius: "6px",
        animation: "pulse-ring 1.15s infinite",
        zIndex: 10000,
        pointerEvents: "none"
      });
      highlight.className = "ai-highlight-ring";
      el.appendChild(highlight);

      setTimeout(() => highlight.remove(), 5000); // remove after 5s
      break;
    }
  }
}

// Pulse animation CSS (once per page)
const pulseStyle = document.createElement("style");
pulseStyle.textContent = `
@keyframes pulse-ring {
  0% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.2); opacity: 0.6; }
  100% { transform: scale(1); opacity: 1; }
}
`;
document.head.appendChild(pulseStyle);

function updateChatHistory(role, content) {
  chrome.storage.local.get([siteKey], (data) => {
    const history = data[siteKey] || [];
    history.push({ role, content });
    chrome.storage.local.set({ [siteKey]: history });
  });
}

function loadHistory() {
  chrome.storage.local.get([siteKey], (data) => {
    const history = data[siteKey] || [];
    const chatLog = document.getElementById("chatLog");
    chatLog.innerHTML = "";
    history.forEach(m => addBubble(m.role, m.content));
  });
}

/* ----------  UI Events  ---------- */
btn.addEventListener("click", () => {
  chatBox.style.display = chatBox.style.display === "none" ? "flex" : "none";
  if (chatBox.style.display === "flex") loadHistory();
});

chatBox.querySelector("#clearBtn")?.addEventListener("click", () => {
  chrome.storage.local.remove(siteKey, () => {
    document.getElementById("chatLog").innerHTML = "";
  });
});

document.getElementById("sendBtn").addEventListener("click", async () => {
  const input   = document.getElementById("chatInput");
  const text    = input.value.trim();
  if (!text) return;

  /* --- User bubble & save --- */
  addBubble("user", text);
  updateChatHistory("user", text);
  input.value = "";

  /* --- Thinking bubble --- */
  const thinking = addBubble("assistant", "…");

  /* --- Build messages with page context and tour steps --- */
  const pageContext = document.body.innerText.trim().slice(0, 4000);
  
  // Get tour steps for this site
  let tourContext = "";
  if (typeof chrome !== 'undefined' && chrome.storage) {
    const demoKey = "dynamicTour_" + location.hostname;
    try {
      const tourData = await new Promise((resolve) => {
        chrome.storage.local.get([demoKey], resolve);
      });
      
      if (tourData[demoKey] && tourData[demoKey].length > 0) {
        const tourSteps = tourData[demoKey];
        tourContext = `
  Recorded Tour Steps (${tourSteps.length} steps):
  ------------
  ${tourSteps.map((step, index) => `Step ${index + 1}: ${step.message}`).join('\n')}
  ------------
  `;
        console.log("Tour steps included in AI context:", tourSteps.length);
      }
    } catch (error) {
      console.log("Error getting tour steps:", error);
    }
  }
  
  const messages = [
    {
      role: "system",
      content: `
  You are a helpful assistant for this website.

  Your job:
  1. Answer user questions using the provided page context and recorded tour steps.
  2. If the user is asking about an element (like "Where do I sign up?"), extract the most likely button or link label (e.g., "Sign Up", "Register", "Pricing", "Checkout").
  3. Use the recorded tour steps to provide accurate guidance when available.
  4. Reply normally as an assistant.
  5. Reply in a step-by-step format with each step on a **new line**.

  6. Guidelines for answers:
    • Start each instruction with a bullet point (•)
    • Place each bullet on a **next new line**
    • Keep it beginner-friendly and easy to follow
    • Reference recorded tour steps when relevant to the user's question

  7. At the end of your reply, write: [[highlight:Some Button Text]] — replace TEXT with the element label.
    
  Page Context:
  ------------
  ${pageContext}
  ------------
  ${tourContext}
  `
    },
    {
      role: "user",
      content: text
    }
  ];



  /* --- Fetch from OpenRouter --- */
  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENROUTER_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ model: MODEL_NAME, messages })
    });

    const data  = await res.json();
    reply = data.choices?.[0]?.message?.content || "No reply";
const match = reply.match(/\[\[highlight:(.*?)\]\]/i);
if (match) {
  const keyword = match[1].trim();
  highlightElementByText([keyword]);
}
reply = reply.replace(/\[\[highlight:.*?\]\]/i, "").trim();
// --- Run single [[actions]] block (click only)
// --- Check for actions block in the reply
const act = reply.match(/\[\[actions\]\]\s*\[[\s\S]*?\]/i);
if (act) {
  const oneClickJSON = act[0]
    .replace(/\[\[actions\]\]/i, "")
    .trim();
  try {
    const actions = JSON.parse(oneClickJSON);
    actions.forEach(step => {
      if (step.action === "click") {
        const el = document.querySelector(step.selector);
        if (el) {
          el.click();
        }
      } else if (step.action === "type") {
        const el = document.querySelector(step.selector);
        if (el && step.value) {
          el.value = step.value;
          el.dispatchEvent(new Event('input', { bubbles: true })); // to trigger dynamic forms
        }
      } else if (step.action === "submit") {
        const el = document.querySelector(step.selector);
        if (el) {
          el.submit();
        }
      } else if (step.action === "scroll") {
        const el = document.querySelector(step.selector);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }
    });
  } catch (e) {
    console.error("Bad actions JSON:", e);
  }
}

// Strip actions from text shown
reply = reply.replace(/\[\[actions\]\][\s\S]*?\]/i, "").trim();

thinking.textContent = reply;
updateChatHistory("assistant", reply);
  } catch (err) {
    thinking.textContent = `Error: ${err.message}`;
  }
});

/* ----------  Demo Detection & Prompt  ---------- */
// Check if there's a recorded demo for this site and prompt user
function checkForDemoAndPrompt() {
  // Only run if Chrome extension APIs are available
  if (typeof chrome === 'undefined' || !chrome.storage) {
    return;
  }
  
  const demoKey = "dynamicTour_" + location.hostname;
  const promptShownKey = "demoPromptShown_" + location.hostname;
  const demoCompletedKey = "demoCompleted_" + location.hostname;
  
  // Check if demo was already completed or prompt already shown for this site
  chrome.storage.local.get([promptShownKey, demoCompletedKey], (data) => {
    if (data[promptShownKey] || data[demoCompletedKey]) {
      console.log("Demo already completed or prompt already shown for this site, skipping");
      return;
    }
    
    // Check if demo exists
    chrome.storage.local.get([demoKey], (demoData) => {
      const demoSteps = demoData[demoKey];
      if (demoSteps && demoSteps.length > 0) {
        // Demo exists for this site, show prompt
        chrome.storage.local.set({ [promptShownKey]: true }); // Mark as shown
        showDemoPrompt(demoSteps.length);
      }
    });
  });
}

function showDemoPrompt(stepsCount) {
  // Remove any existing prompt
  const existingPrompt = document.getElementById('demo-prompt');
  if (existingPrompt) existingPrompt.remove();
  
  const prompt = document.createElement("div");
  prompt.id = "demo-prompt";
  prompt.innerHTML = `
    <div style="
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      border-radius: 20px;
      padding: 30px;
      z-index: 100002;
      font-family: 'Segoe UI', Arial, sans-serif;
      text-align: center;
      box-shadow: 0 20px 40px rgba(0,0,0,0.15);
      animation: slideIn 0.5s ease-out;
      max-width: 400px;
      width: 90%;
    ">
      <div style="
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        width: 60px;
        height: 60px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 20px;
        font-size: 24px;
      ">🎬</div>
      
      <h3 style="
        margin: 0 0 15px 0;
        color: #2c3e50;
        font-size: 20px;
        font-weight: 600;
      ">Demo Available!</h3>
      
      <p style="
        margin: 0 0 25px 0;
        color: #7f8c8d;
        font-size: 14px;
        line-height: 1.5;
      ">We found a recorded demo with ${stepsCount} steps for this website. Would you like to watch it?</p>
      
      <div style="
        display: flex;
        gap: 15px;
        justify-content: center;
        flex-wrap: wrap;
      ">
        <button id="play-demo-btn" style="
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 12px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 600;
          transition: all 0.2s ease;
          min-width: 100px;
        ">🎬 Play Demo</button>
        
        <button id="dismiss-demo-btn" style="
          background: #f8f9fa;
          color: #6c757d;
          border: 2px solid #e9ecef;
          padding: 12px 24px;
          border-radius: 12px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 600;
          transition: all 0.2s ease;
          min-width: 100px;
        ">Not Now</button>
      </div>
      
      <div style="
        margin-top: 20px;
        font-size: 12px;
        color: #adb5bd;
      ">You can always access demos from the AI Guide button</div>
    </div>
    
    <style>
      @keyframes slideIn {
        from { opacity: 0; transform: translate(-50%, -60%); }
        to { opacity: 1; transform: translate(-50%, -50%); }
      }
      
      #play-demo-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 20px rgba(102, 126, 234, 0.3);
      }
      
      #dismiss-demo-btn:hover {
        background: #e9ecef;
        color: #495057;
        transform: translateY(-2px);
      }
    </style>
  `;
  
  document.body.appendChild(prompt);
  
  // Add event listeners
  document.getElementById('play-demo-btn').addEventListener('click', () => {
    prompt.remove();
    // Set flag in storage to prevent showing again on this site
    const promptShownKey = "demoPromptShown_" + location.hostname;
    chrome.storage.local.set({ [promptShownKey]: true });
    // Trigger the replay using the existing tour.js system
    if (typeof window.replayTour === 'function') {
      // Set flags to indicate this is from demo (not landing page)
      window.isDemoReplay = true;
      window.isLandingPageReplay = false; // Ensure landing page flag is false
      // Store the replay source in storage
      chrome.storage.local.set({ replaySource: "demo" });
      window.replayTour();
    } else {
      // Fallback: send message to trigger replay
      chrome.runtime.sendMessage({ tourAction: "replay" });
    }
  });
  
  document.getElementById('dismiss-demo-btn').addEventListener('click', () => {
    prompt.remove();
    // Clear the flag from storage so it can show again on fresh page loads
    const promptShownKey = "demoPromptShown_" + location.hostname;
    chrome.storage.local.remove([promptShownKey]);
  });
  
  // Auto-dismiss after 10 seconds
  setTimeout(() => {
    if (prompt.parentNode) {
      prompt.remove();
      // Clear the flag from storage so it can show again on fresh page loads
      const promptShownKey = "demoPromptShown_" + location.hostname;
      chrome.storage.local.remove([promptShownKey]);
    }
  }, 10000);
}

// Check for demo when page loads
document.addEventListener('DOMContentLoaded', () => {
  // Wait a bit for the page to fully load before checking
  setTimeout(checkForDemoAndPrompt, 2000);
});

// Also check when the page is fully loaded
window.addEventListener('load', () => {
  setTimeout(checkForDemoAndPrompt, 1000);
});

// Check immediately if DOM is already loaded
if (document.readyState === 'loading') {
  // DOM is still loading, wait for DOMContentLoaded
} else {
  // DOM is already loaded, check immediately
  setTimeout(checkForDemoAndPrompt, 1000);
}

// Demo detection uses Chrome storage for persistence across page loads
