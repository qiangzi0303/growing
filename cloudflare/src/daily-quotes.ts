import { HttpError, nowSql, type Database } from './database';

export interface QuoteRichNode {
  type: string;
  content?: QuoteRichNode[];
  text?: string;
  attrs?: { level?: number; start?: number };
  marks?: { type: string }[];
}
export interface DailyQuote { id: string; text: string; enabled: boolean; content?: QuoteRichNode }
export interface DailyQuoteConfig { revision: number; quotes: DailyQuote[] }
interface Row { Revision: number; Quotes: string }

const blockTypes = new Set(['paragraph', 'heading', 'blockquote', 'bulletList', 'orderedList', 'horizontalRule']);
const markTypes = new Set(['bold', 'italic', 'underline', 'strike']);
const invalidRichContent = () => new HttpError(400, '富文本内容格式无效或超出限制。');
function record(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/** Accept a small document schema, never executable HTML or arbitrary node attributes. */
function richContentFrom(value: unknown): { content: QuoteRichNode; text: string } {
  try {
    if (JSON.stringify(value).length > 64000) throw invalidRichContent();
  } catch { throw invalidRichContent(); }
  let nodes = 0;
  function visit(input: unknown, depth: number): { node: QuoteRichNode; text: string } {
    if (++nodes > 2000 || depth > 16 || !record(input) || typeof input.type !== 'string') throw invalidRichContent();
    const type = input.type;
    const allowed = new Set(['type']);
    const node: QuoteRichNode = { type };
    if (type === 'text' || type === 'hardBreak') {
      allowed.add('marks');
      if (input.marks !== undefined) {
        if (!Array.isArray(input.marks) || input.marks.length > markTypes.size) throw invalidRichContent();
        const seen = new Set<string>();
        node.marks = input.marks.map(mark => {
          if (!record(mark) || Object.keys(mark).length !== 1 || typeof mark.type !== 'string' || !markTypes.has(mark.type) || seen.has(mark.type)) throw invalidRichContent();
          seen.add(mark.type);
          return { type: mark.type };
        });
      }
    }
    if (type === 'heading' || type === 'orderedList') {
      allowed.add('attrs');
      if (input.attrs !== undefined || type === 'heading') {
        if (!record(input.attrs)) throw invalidRichContent();
        const key = type === 'heading' ? 'level' : 'start';
        const attr = input.attrs[key];
        if (Object.keys(input.attrs).length !== 1 || !Number.isSafeInteger(attr) ||
            (key === 'level' ? attr !== 2 && attr !== 3 : Number(attr) < 1 || Number(attr) > 1000000)) throw invalidRichContent();
        node.attrs = { [key]: Number(attr) };
      }
    }
    let text = '';
    if (type === 'text') {
      allowed.add('text');
      if (typeof input.text !== 'string' || !input.text || input.text.length > 8000) throw invalidRichContent();
      node.text = input.text; text = input.text;
    } else if (type === 'hardBreak') text = '\n';
    else if (type !== 'horizontalRule') {
      if (type !== 'doc' && type !== 'listItem' && !blockTypes.has(type)) throw invalidRichContent();
      allowed.add('content');
      const inline = type === 'paragraph' || type === 'heading';
      const children = input.content === undefined && inline ? [] : input.content;
      if (!Array.isArray(children) || (!inline && children.length === 0)) throw invalidRichContent();
      const parts = children.map(child => visit(child, depth + 1));
      if (parts.some(({ node: child }, index) => {
        if (inline) return child.type !== 'text' && child.type !== 'hardBreak';
        if (type === 'bulletList' || type === 'orderedList') return child.type !== 'listItem';
        if (type === 'listItem' && index === 0) return child.type !== 'paragraph';
        return !blockTypes.has(child.type);
      })) throw invalidRichContent();
      if (input.content !== undefined) node.content = parts.map(part => part.node);
      text = parts.map(part => part.text).join(inline ? '' : '\n');
    }
    if (Object.keys(input).some(key => !allowed.has(key))) throw invalidRichContent();
    return { node, text };
  }
  const result = visit(value, 0);
  if (result.node.type !== 'doc') throw invalidRichContent();
  return { content: result.node, text: result.text };
}

function quotesFrom(value: unknown): DailyQuote[] {
  if (!Array.isArray(value) || value.length > 60) throw new HttpError(400, '每日一句最多保存60条。');
  const ids = new Set<string>();
  return value.map(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item) ||
        typeof item.id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(item.id) || ids.has(item.id)) {
      throw new HttpError(400, '每日一句标识无效或重复。');
    }
    const rich = item.content === undefined ? undefined : richContentFrom(item.content);
    const text = rich?.text ?? item.text;
    if (typeof item.text !== 'string' || typeof text !== 'string' || !text.trim() || text.length > 8000 || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text)) {
      throw new HttpError(400, '每条正文须为1至8000字的有效文本。');
    }
    if (typeof item.enabled !== 'boolean') throw new HttpError(400, '启用状态无效。');
    ids.add(item.id);
    return { id: item.id, text, enabled: item.enabled, ...(rich ? { content: rich.content } : {}) };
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
    return { revision: config.revision, quotes: config.quotes.filter(q => q.enabled).map(({id,text,content}) => ({id,text,...(content ? {content} : {})})) };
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
