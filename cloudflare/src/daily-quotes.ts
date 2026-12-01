import { HttpError, nowSql, type Database } from './database';

export interface DailyQuote { id: string; text: string; enabled: boolean }
export interface DailyQuoteConfig { revision: number; quotes: DailyQuote[] }
interface Row { Revision: number; Quotes: string }

function quotesFrom(value: unknown): DailyQuote[] {
  if (!Array.isArray(value) || value.length > 60) throw new HttpError(400, '每日一句最多保存60条。');
  const ids = new Set<string>();
  return value.map(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item) ||
        typeof item.id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(item.id) || ids.has(item.id)) {
      throw new HttpError(400, '每日一句标识无效或重复。');
    }
    if (typeof item.text !== 'string' || !item.text.trim() || item.text.length > 8000 || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(item.text)) {
      throw new HttpError(400, '每条正文须为1至8000字的有效文本。');
    }
    if (typeof item.enabled !== 'boolean') throw new HttpError(400, '启用状态无效。');
    ids.add(item.id);
    return { id: item.id, text: item.text, enabled: item.enabled };
  });
}

export class DailyQuotes {
  constructor(private db: Database) {}

  async list(): Promise<DailyQuoteConfig> {
    const row = (await this.db.query<Row>('SELECT Revision,Quotes FROM GrowingDailyQuotes WHERE Id=1'))[0];
    if (!row) throw new HttpError(503, '每日一句尚未初始化。');
    try {
      if (!Number.isSafeInteger(row.Revision) || row.Revision < 1) throw new Error('Invalid revision');
      return { revision: row.Revision, quotes: quotesFrom(JSON.parse(row.Quotes)) };
    } catch {
      throw new HttpError(503, '每日一句内容暂不可用，请联系管理员。');
    }
  }

  async published() {
    const config = await this.list();
    return { revision: config.revision, quotes: config.quotes.filter(q => q.enabled).map(({id,text}) => ({id,text})) };
  }

  async save(value: Record<string, unknown>): Promise<DailyQuoteConfig> {
    if (!Number.isSafeInteger(value.revision) || Number(value.revision) < 0 || Number(value.revision) >= Number.MAX_SAFE_INTEGER) {
      throw new HttpError(400, '配置版本无效，请重新加载。');
    }
    const quotes = quotesFrom(value.quotes);
    const rows = await this.db.query<{Revision: number}>(
      `UPDATE GrowingDailyQuotes SET Quotes=?1,Revision=Revision+1,UpdatedAt=${nowSql} WHERE Id=1 AND Revision=?2 RETURNING Revision`,
      [JSON.stringify(quotes),value.revision]
    );
    if (!rows.length) throw new HttpError(409, '每日一句已被其他管理员更新，请重新加载后再保存。');
    return { revision: rows[0].Revision, quotes };
  }
}
