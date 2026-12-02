import type { JSONContent } from '@tiptap/vue-3';

export function plainDocument(text: string): JSONContent {
  return { type: 'doc', content: text.split('\n').map(line => ({
    type: 'paragraph', ...(line ? { content: [{ type: 'text', text: line }] } : {})
  })) };
}

// Keep only the presentation attributes supported by the published document contract.
export function quoteDocument(node: JSONContent): JSONContent {
  return {
    type: node.type,
    ...(node.text !== undefined ? { text: node.text } : {}),
    ...(node.type === 'heading' ? { attrs: { level: node.attrs?.level } } : {}),
    ...(node.type === 'orderedList' ? { attrs: { start: node.attrs?.start ?? 1 } } : {}),
    ...(node.marks?.length ? { marks: node.marks.map(mark => ({ type: mark.type })) } : {}),
    ...(node.content ? { content: node.content.map(quoteDocument) } : {})
  };
}
