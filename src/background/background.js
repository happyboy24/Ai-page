import { summarizeContent } from "../utils/api.js";
import { getSettings, getCachedSummary, cacheSummary } from "../utils/storage.js";

// Logger utility for Service Worker debugging
const log = {
  info: (msg, data) => console.log(`[BG-INFO] ${msg}`, data || ""),
  error: (msg, data) => console.error(`[BG-ERROR] ${msg}`, data || ""),
  warn: (msg, data) => console.warn(`[BG-WARN] ${msg}`, data || "")
};

// Message listener for summarization requests
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "SUMMARIZE_PAGE") {
    // Validate request payload
    if (!request.url || !request.content) {
      sendResponse({ 
        success: false, 
        error: "Invalid request: missing url or content" 
      });
      return true;
    }

    log.info("Received SUMMARIZE_PAGE request", { url: request.url, contentLength: request.content.length });

    handleSummarizeRequest(request.url, request.content)
      .then(response => sendResponse(response))
      .catch(error => {
        log.error("Request failed", error);
        sendResponse({ 
          success: false, 
          error: error.message || "An unexpected error occurred" 
        });
      });
      
    // Return true to indicate we will send a response asynchronously
    return true;
  }

  // Log unknown actions
  log.warn("Unknown action received", request.action);
  sendResponse({ success: false, error: "Unknown action" });
  return true;
});

/**
 * Handles the main summarization workflow with timeouts and validation
 * @param {string} url - The page URL
 * @param {string} content - The extracted page content
 * @returns {Promise<Object>} Response object with success flag and data or error
 */
async function handleSummarizeRequest(url, content) {
  try {
    // 1. Validate content
    const trimmedContent = content.trim();
    if (trimmedContent.length === 0) {
      throw new Error("No readable content found on this page.");
    }
    if (trimmedContent.length < 100) {
      log.warn("Content too short for meaningful summary", { length: trimmedContent.length });
    }

    // 2. Check cache first
    const cached = await getCachedSummary(url);
    if (cached) {
      log.info("Cache hit", { url, age: Date.now() - cached.timestamp });
      return { 
        success: true, 
        data: cached.summaryData, 
        cached: true,
        cachedAt: new Date(cached.timestamp).toLocaleString()
      };
    }

    // 3. Retrieve user settings (API key and Provider)
    const settings = await getSettings();
    if (!settings.apiKey || settings.apiKey.trim() === "") {
      throw new Error("Missing API Key. Please click the gear icon to configure it.");
    }
    if (!settings.provider) {
      throw new Error("Invalid provider setting. Please configure it in Options.");
    }

    log.info("Making API request", { provider: settings.provider });

    // 4. Make the API call with timeout protection
    const summaryData = await callWithTimeout(
      summarizeContent(settings.provider, settings.apiKey, trimmedContent),
      30000, // 30 second timeout
      "API call timed out"
    );

    // 5. Validate API response
    if (!summaryData || typeof summaryData !== "object") {
      throw new Error("Invalid response from API.");
    }

    // 6. Cache the result with timestamp for future use
    await cacheSummary(url, summaryData);

    log.info("Summarization successful and cached", { url });
    return { 
      success: true, 
      data: summaryData, 
      cached: false 
    };
  } catch (error) {
    log.error("Error in handleSummarizeRequest", error);
    throw error;
  }
}

/**
 * Wraps a promise with a timeout
 * @param {Promise} promise - The promise to wrap
 * @param {number} timeoutMs - Timeout in milliseconds
 * @param {string} timeoutMsg - Error message on timeout
 * @returns {Promise}
 */
async function callWithTimeout(promise, timeoutMs, timeoutMsg) {
  return Promise.race([
    promise,
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error(timeoutMsg)), timeoutMs)
    )
  ]);
}
