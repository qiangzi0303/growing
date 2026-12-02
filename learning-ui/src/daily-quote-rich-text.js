import { h } from 'vue';

const blocks = new Set(['paragraph', 'heading', 'blockquote', 'bulletList', 'orderedList', 'horizontalRule']);
const marks = { bold: 'strong', italic: 'em', underline: 'u', strike: 's' };
const tags = { paragraph: 'p', blockquote: 'blockquote', bulletList: 'ul', orderedList: 'ol', listItem: 'li', hardBreak: 'br', horizontalRule: 'hr' };
const invalid = () => { throw Error('每日一句富文本格式无效'); };
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);

// Validate cached data as well as network responses. Never accept HTML or DOM attributes.
export function validateQuoteContent(value) {
  if (!object(value) || value.type !== 'doc' || JSON.stringify(value).length > 64000) invalid();
  let count = 0, textLength = 0, visibleText = '';
  function visit(node, depth) {
    if (!object(node) || ++count > 2000 || depth > 16) invalid();
    const type = node.type;
    if (typeof type !== 'string' || !(blocks.has(type) || ['doc', 'listItem', 'text', 'hardBreak'].includes(type)) || (type === 'doc' && depth !== 0)) invalid();
    const allowed = new Set(['type']);
    const clean = { type };
    if (type === 'text') {
      allowed.add('text');
      if (typeof node.text !== 'string' || !node.text.length || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(node.text)) invalid();
      textLength += node.text.length;
      visibleText += node.text;
      if (textLength > 8000) invalid();
      clean.text = node.text;
    }
    if (type === 'heading') {
      allowed.add('attrs');
      if (!object(node.attrs) || Object.keys(node.attrs).length !== 1 || ![2, 3].includes(node.attrs.level)) invalid();
      clean.attrs = { level: node.attrs.level };
    }
    if (type === 'orderedList') {
      allowed.add('attrs');
      if (node.attrs !== undefined) {
        if (!object(node.attrs) || Object.keys(node.attrs).length !== 1 || !Number.isSafeInteger(node.attrs.start) || node.attrs.start < 1 || node.attrs.start > 1000000) invalid();
        clean.attrs = { start: node.attrs.start };
      }
    }
    if (type === 'text' || type === 'hardBreak') {
      allowed.add('marks');
      if (node.marks !== undefined) {
        if (!Array.isArray(node.marks) || node.marks.length > 4) invalid();
        const used = new Set();
        clean.marks = node.marks.map(mark => {
          if (!object(mark) || Object.keys(mark).length !== 1 || !Object.hasOwn(marks, mark.type) || used.has(mark.type)) invalid();
          used.add(mark.type);
          return { type: mark.type };
        });
      }
    }
    if (!['text', 'hardBreak', 'horizontalRule'].includes(type)) {
      allowed.add('content');
      const inline = type === 'paragraph' || type === 'heading';
      if (node.content === undefined && inline) return finish();
      if (!Array.isArray(node.content) || (!inline && !node.content.length)) invalid();
      clean.content = node.content.map(child => {
        const childType = child?.type;
        const valid = inline ? ['text', 'hardBreak'].includes(childType) : ['bulletList', 'orderedList'].includes(type) ? childType === 'listItem' : blocks.has(childType);
        if (!valid) invalid();
        return visit(child, depth + 1);
      });
      if (type === 'listItem' && clean.content[0]?.type !== 'paragraph') invalid();
    }
    return finish();
    function finish() {
      if (Object.keys(node).some(key => !allowed.has(key))) invalid();
      return clean;
    }
  }
  const result = visit(value, 0);
  if (!visibleText.trim()) invalid();
  return result;
}

function renderNode(node) {
  if (node.type === 'text' || node.type === 'hardBreak') {
    const value = node.type === 'text' ? node.text : h('br');
    return (node.marks || []).reduce((child, mark) => Object.hasOwn(marks, mark.type) ? h(marks[mark.type], null, [child]) : child, value);
  }
  const tag = node.type === 'heading' ? (node.attrs?.level === 3 ? 'h3' : 'h2') : tags[node.type];
  if (!Object.hasOwn(tags, node.type) && node.type !== 'heading') return null;
  const attrs = node.type === 'orderedList' ? { start: node.attrs?.start } : null;
  return h(tag, attrs, (node.content || []).map(renderNode));
}

export function DailyQuoteContent(props) {
  return h('div', { class: 'daily-quote-rich' }, props.content.content.map(renderNode));
}
DailyQuoteContent.props = { content: { type: Object, required: true } };
