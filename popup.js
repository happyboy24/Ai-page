const pageTitle = document.getElementById('pageTitle');
const providerGemini = document.getElementById('providerGemini');
const providerOpenAI = document.getElementById('providerOpenAI');
const geminiSettings = document.getElementById('geminiSettings');
const openaiSettings = document.getElementById('openaiSettings');
const geminiKeyInput = document.getElementById('geminiKey');
const openaiKeyInput = document.getElementById('openaiKey');
const saveKeyBtn = document.getElementById('saveKeyBtn');
const summarizeBtn = document.getElementById('summarizeBtn');
const clearCacheBtn = document.getElementById('clearCacheBtn');
const copyBtn = document.getElementById('copyBtn');
const statusEl = document.getElementById('status');
const summaryArea = document.getElementById('summaryArea');
const summaryOutput = document.getElementById('summaryOutput');
const readingTimeEl = document.getElementById('readingTime');
const insightsLabel = document.getElementById('insightsLabel');
let currentTab = null;
let currentProvider = 'gemini';

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.style.color = isError ? '#b91c1c' : '#1f2937';
}

function updateProviderUI() {
  if (currentProvider === 'gemini') {
    geminiSettings.classList.remove('hidden');
    openaiSettings.classList.add('hidden');
  } else {
    geminiSettings.classList.add('hidden');
    openaiSettings.classList.remove('hidden');
  }
}

function handleProviderChange(event) {
  currentProvider = event.target.value;
  chrome.storage.local.set({ selectedProvider: currentProvider });
  updateProviderUI();
}

function setLoading(isLoading) {
  summarizeBtn.disabled = isLoading;
  summarizeBtn.textContent = isLoading ? 'Summarizing…' : 'Summarize Page';
  if (isLoading) {
    setStatus('Extracting content and calling AI...');
  }
}

function renderSummary(result) {
  if (!result) {
    summaryArea.classList.add('hidden');
    copyBtn.disabled = true;
    return;
  }
  summaryArea.classList.remove('hidden');
  const { bullets, insights, readingTime } = result;
  const bulletsHtml = Array.isArray(bullets) && bullets.length
    ? bullets.map((item) => `<li>${item}</li>`).join('')
    : '<li>No summary available.</li>';
  summaryOutput.innerHTML = `<ul>${bulletsHtml}</ul>`;
  readingTimeEl.textContent = readingTime ? `Reading time: ${readingTime}` : '';
  insightsLabel.textContent = insights ? `Key insights: ${insights}` : '';
  copyBtn.disabled = false;
}

function copySummary() {
  const text = summaryOutput.innerText.trim();
  if (!text) {
    setStatus('Nothing to copy yet.', true);
    return;
  }
  navigator.clipboard.writeText(text).then(() => {
    setStatus('Summary copied to clipboard.');
  });
}

function saveApiKey() {
  const geminiKey = geminiKeyInput.value.trim();
  const openaiKey = openaiKeyInput.value.trim();
  
  const keysToSave = {};
  if (geminiKey) keysToSave.geminiApiKey = geminiKey;
  if (openaiKey) keysToSave.openaiApiKey = openaiKey;
  
  if (Object.keys(keysToSave).length === 0) {
    chrome.storage.local.remove(['geminiApiKey', 'openaiApiKey'], () => {
      setStatus('API keys removed.');
    });
    return;
  }
  
  chrome.storage.local.set(keysToSave, () => {
    setStatus('API keys saved securely.');
  });
}

function loadStoredKey() {
  chrome.storage.local.get(['geminiApiKey', 'openaiApiKey', 'selectedProvider'], (result) => {
    if (result.geminiApiKey) {
      geminiKeyInput.value = result.geminiApiKey;
    }
    if (result.openaiApiKey) {
      openaiKeyInput.value = result.openaiApiKey;
    }
    if (result.selectedProvider) {
      currentProvider = result.selectedProvider;
      if (currentProvider === 'gemini') {
        providerGemini.checked = true;
      } else {
        providerOpenAI.checked = true;
      }
    } else {
      providerGemini.checked = true;
    }
    updateProviderUI();
  });
}

function loadTabInfo() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs || !tabs.length) {
      setStatus('Unable to locate an active tab.', true);
      return;
    }
    currentTab = tabs[0];
    pageTitle.textContent = currentTab.title || 'Untitled page';
  });
}

function clearCache() {
  chrome.runtime.sendMessage({ action: 'clearCache' }, (response) => {
    if (response?.success) {
      setStatus('Local cache cleared.');
    } else {
      setStatus('Unable to clear cache.', true);
    }
  });
}

function summarizePage() {
  if (!currentTab?.id) {
    setStatus('No active tab found.', true);
    return;
  }
  if (!currentTab.url.startsWith('http')) {
    setStatus('This extension only works on HTTP/HTTPS pages.', true);
    return;
  }
  setLoading(true);
  chrome.tabs.sendMessage(currentTab.id, { action: 'extractContent' }, (response) => {
    if (chrome.runtime.lastError) {
      setLoading(false);
      setStatus('Content script not accessible. Try reloading the page.', true);
      return;
    }
    if (!response?.text || response.text.trim().length === 0) {
      setLoading(false);
      setStatus('No readable content found. Try a different page or reload it.', true);
      return;
    }
    chrome.runtime.sendMessage(
      {
        action: 'summarizePage',
        url: currentTab.url,
        title: currentTab.title,
        content: response.text,
        provider: currentProvider,
      },
      (result) => {
        setLoading(false);
        if (!result || result.error) {
          setStatus(result?.error || 'AI summarization failed.', true);
          return;
        }
        renderSummary(result);
        if (result.keywords?.length) {
          chrome.tabs.sendMessage(currentTab.id, {
            action: 'highlight',
            keywords: result.keywords,
          });
        }
        setStatus('Summary ready.');
      }
    );
  });
}

saveKeyBtn.addEventListener('click', saveApiKey);
summarizeBtn.addEventListener('click', summarizePage);
copyBtn.addEventListener('click', copySummary);
clearCacheBtn.addEventListener('click', clearCache);
providerGemini.addEventListener('change', handleProviderChange);
providerOpenAI.addEventListener('change', handleProviderChange);
window.addEventListener('DOMContentLoaded', () => {
  loadTabInfo();
  loadStoredKey();
});
