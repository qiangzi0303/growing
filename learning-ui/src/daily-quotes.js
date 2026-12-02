import { validateQuoteContent } from './daily-quote-rich-text.js';

// Daily reading is managed by the backend; only successful responses are cached.
export const quoteCacheKey = 'growing-daily-quotes-cache-v1';

export function validateQuoteData(value) {
  if (!value || !Number.isSafeInteger(value.revision) || value.revision < 0 || !Array.isArray(value.quotes) || value.quotes.length > 60) throw Error('每日一句内容格式无效');
  const ids = new Set();
  const quotes = value.quotes.map(q => {
    if (!q || typeof q.id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(q.id) || ids.has(q.id) || typeof q.text !== 'string' || !q.text.trim() || q.text.length > 8000) throw Error('每日一句内容格式无效');
    ids.add(q.id);
    return { id: q.id, text: q.text, ...(q.content === undefined ? {} : { content: validateQuoteContent(q.content) }) };
  });
  return { revision: value.revision, quotes };
}

export function dailyQuote(data, date = new Date()) {
  if (!data.quotes.length) return null;
  const day = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(2026, 10, 29)) / 86400000);
  return data.quotes[((day % data.quotes.length) + data.quotes.length) % data.quotes.length];
}

export async function fetchDailyQuotes(signal) {
  const base = String(window.GrowingNative?.cloudApiUrl?.() || '').replace(/\/$/, '');
  const response = await fetch(base + '/api/daily-quotes', { signal, cache: 'no-store', credentials: 'omit' });
  if (!response.ok) throw Error('暂时无法读取每日一句');
  return validateQuoteData(await response.json());
}
