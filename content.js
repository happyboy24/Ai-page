const BLOCKED_TAGS = ['NAV', 'ASIDE', 'FOOTER', 'HEADER', 'FORM', 'SCRIPT', 'STYLE', 'NOSCRIPT'];
const CONTENT_SELECTORS = [
  'article',
  '[role="article"]',
  'main',
  '[role="main"]',
  '.article-content',
  '.post-content',
  '.entry-content',
  '#content',
  '.content',
  '[class*="content"]',
];

function isNodeVisible(node) {
  if (!node || node.nodeType !== Node.ELEMENT_NODE) return true;
  const style = window.getComputedStyle(node);
  return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
}

function getTextFromElement(root) {
  try {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const parent = node.parentElement;
        if (!parent || BLOCKED_TAGS.includes(parent.tagName)) return NodeFilter.FILTER_REJECT;
        if (!isNodeVisible(parent)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    let node;
    const lines = [];
    while ((node = walker.nextNode())) {
      lines.push(node.nodeValue.trim());
    }
    return lines.join(' ');
  } catch (e) {
    console.error('Error in getTextFromElement:', e);
    return '';
  }
}

function extractReadableContent() {
  try {
    let contentElement = null;
    
    // Try semantic selectors first
    for (const selector of CONTENT_SELECTORS) {
      const el = document.querySelector(selector);
      if (el && isNodeVisible(el)) {
        const text = getTextFromElement(el);
        if (text.length > 300) {
          contentElement = el;
          break;
        }
      }
    }
    
    // Fall back to body if nothing found
    if (!contentElement) {
      contentElement = document.body;
    }
    
    let text = getTextFromElement(contentElement);
    
    // Fallback to innerText if tree walker yields nothing
    if (!text || text.length < 100) {
      text = contentElement.innerText || contentElement.textContent || '';
    }
    
    // Clean up excessive whitespace
    text = text.replace(/\s+/g, ' ').trim();
    
    if (text.length === 0) {
      console.warn('No content extracted from page');
      return '';
    }
    
    return text.slice(0, 15000);
  } catch (e) {
    console.error('Error in extractReadableContent:', e);
    // Last resort fallback
    try {
      return (document.body.innerText || document.body.textContent || '').slice(0, 15000);
    } catch (fallbackError) {
      console.error('Fallback extraction failed:', fallbackError);
      return '';
    }
  }
}

function highlightKeywords(keywords) {
  try {
    if (!Array.isArray(keywords) || keywords.length === 0) return;
    const style = document.createElement('style');
    style.textContent = `.ai-summary-highlight { background: #fff3bf; border-radius: 4px; color: #1f2937; }`;
    document.head?.appendChild(style);

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const parent = node.parentElement;
        if (!parent || BLOCKED_TAGS.includes(parent.tagName)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    const phrasePattern = new RegExp(`(${keywords.map((k) => escapeRegExp(k)).join('|')})`, 'gi');
    let node;
    let highlights = 0;
    while ((node = walker.nextNode()) && highlights < 8) {
      const text = node.nodeValue;
      if (!phrasePattern.test(text)) continue;
      const span = document.createElement('span');
      span.className = 'ai-summary-highlight';
      span.innerHTML = text.replace(phrasePattern, '<mark>$1</mark>');
      node.parentNode.replaceChild(span, node);
      highlights += 1;
    }
  } catch (e) {
    console.error('Error in highlightKeywords:', e);
  }
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message.action !== 'string') return;
  try {
    if (message.action === 'extractContent') {
      const extracted = extractReadableContent();
      if (!extracted || extracted.length === 0) {
        console.warn('Content extraction returned empty string');
      }
      sendResponse({ text: extracted });
    }
    if (message.action === 'highlight') {
      highlightKeywords(message.keywords);
      sendResponse({ success: true });
    }
  } catch (e) {
    console.error('Error in message listener:', e);
    sendResponse({ error: e.message });
  }
});
