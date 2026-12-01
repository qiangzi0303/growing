import { api } from '@/service/request';

export interface DailyQuote { id: string; text: string; enabled: boolean }
export interface DailyQuoteConfig { revision: number; quotes: DailyQuote[] }

export function loadDailyQuotes(signal?: AbortSignal) {
  return api<DailyQuoteConfig>('/admin/daily-quotes', { signal });
}
export function saveDailyQuotes(config: DailyQuoteConfig, signal?: AbortSignal) {
  return api<DailyQuoteConfig>('/admin/daily-quotes', { method: 'PUT', body: JSON.stringify(config), signal });
}
