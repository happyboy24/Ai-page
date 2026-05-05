const CACHE_KEY = 'summaryCache';

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get([CACHE_KEY], (data) => {
    if (!data[CACHE_KEY]) {
      chrome.storage.local.set({ [CACHE_KEY]: {} });
    }
  });
});

async function fetchGeminiSummary(apiKey, content, title, url) {
  const prompt = `You are an AI assistant that summarizes webpages. Return ONLY valid JSON with keys: bullets (array of 3-6 concise bullet points), insights (one sentence), estimatedReadingTime (in minutes), and keywords (array of 3-5 key phrases). Do not include markdown or explanation outside the JSON object. Use the webpage title and the following extracted text.\n\nTitle: ${title}\nURL: ${url}\n\nContent:\n${content}`;

  const response = await fetch('https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=' + apiKey, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: prompt,
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API request failed: ${response.status} ${errorText}`);
  }

  const payload = await response.json();
  const generatedText = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return parseAIResponse(generatedText);
}

async function fetchOpenAISummary(apiKey, content, title, url) {
  const prompt = `You are an AI assistant that summarizes webpages. Return ONLY valid JSON with keys: bullets (array of 3-6 concise bullet points), insights (one sentence), estimatedReadingTime (in minutes), and keywords (array of 3-5 key phrases). Do not include markdown or explanation outside the JSON object. Use the webpage title and the following extracted text.\n\nTitle: ${title}\nURL: ${url}\n\nContent:\n${content}`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI API request failed: ${response.status} ${errorText}`);
  }

  const payload = await response.json();
  const generatedText = payload?.choices?.[0]?.message?.content || '';
  return parseAIResponse(generatedText);
}

function parseAIResponse(rawText) {
  try {
    const candidate = rawText.trim().replace(/^\uFEFF/, '');
    const jsonMatch = candidate.match(/\{[\s\S]*\}$/);
    const jsonText = jsonMatch ? jsonMatch[0] : candidate;
    const parsed = JSON.parse(jsonText);
    return {
      bullets: Array.isArray(parsed.bullets) ? parsed.bullets.slice(0, 8) : [],
      insights: parsed.insights || '',
      readingTime: parsed.estimatedReadingTime ? `${parsed.estimatedReadingTime} min` : '',
      keywords: Array.isArray(parsed.keywords) ? parsed.keywords.slice(0, 5) : [],
    };
  } catch (error) {
    const fallbackBullets = rawText
      .split(/\n+/)
      .filter((line) => line.trim().startsWith('-') || line.trim().startsWith('*'))
      .map((line) => line.replace(/^[-*]\s*/, '').trim());
    return {
      bullets: fallbackBullets.length ? fallbackBullets : [rawText.slice(0, 300) + '...'],
      insights: '',
      readingTime: '',
      keywords: [],
    };
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message.action !== 'string') {
    return;
  }

  switch (message.action) {
    case 'getCache':
      chrome.storage.local.get([CACHE_KEY], (data) => {
        const cache = data[CACHE_KEY] || {};
        sendResponse({ cache });
      });
      return true;

    case 'clearCache':
      chrome.storage.local.set({ [CACHE_KEY]: {} }, () => {
        sendResponse({ success: true });
      });
      return true;

    case 'summarizePage':
      handleSummarize(message, sendResponse);
      return true;

    default:
      break;
  }
});

async function handleSummarize(message, sendResponse) {
  const { url, title, content, provider } = message;
  if (!url || !content) {
    sendResponse({ error: 'Missing URL or page content.' });
    return;
  }

  const storageKeys = provider === 'openai' ? ['openaiApiKey', CACHE_KEY] : ['geminiApiKey', CACHE_KEY];
  
  chrome.storage.local.get(storageKeys, async (data) => {
    const apiKey = provider === 'openai' ? data.openaiApiKey : data.geminiApiKey;
    const cache = data[CACHE_KEY] || {};
    
    if (!apiKey) {
      const providerName = provider === 'openai' ? 'OpenAI' : 'Gemini';
      sendResponse({ error: `${providerName} API key is not saved. Please add it first.` });
      return;
    }
    
    const cacheKey = `${url}__${provider}`;
    if (cache[cacheKey]) {
      sendResponse(cache[cacheKey]);
      return;
    }

    try {
      let summary;
      if (provider === 'openai') {
        summary = await fetchOpenAISummary(apiKey, content, title, url);
      } else {
        summary = await fetchGeminiSummary(apiKey, content, title, url);
      }
      
      const payload = {
        bullets: summary.bullets,
        insights: summary.insights,
        readingTime: summary.readingTime,
        keywords: summary.keywords,
      };
      cache[cacheKey] = payload;
      chrome.storage.local.set({ [CACHE_KEY]: cache }, () => {
        sendResponse(payload);
      });
    } catch (error) {
      sendResponse({ error: error.message });
    }
  });
}
