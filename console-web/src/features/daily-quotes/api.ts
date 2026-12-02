import { api } from '@/service/request';
import type { JSONContent } from '@tiptap/vue-3';

export interface DailyQuote { id: string; text: string; enabled: boolean; content?: JSONContent }
export interface DailyQuoteConfig { revision: number; quotes: DailyQuote[] }

export function loadDailyQuotes(signal?: AbortSignal) {
  return api<DailyQuoteConfig>('/admin/daily-quotes', { signal });
}
export function saveDailyQuotes(config: DailyQuoteConfig, signal?: AbortSignal) {
  return api<DailyQuoteConfig>('/admin/daily-quotes', { method: 'PUT', body: JSON.stringify(config), signal });
}
