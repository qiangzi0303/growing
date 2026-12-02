<script setup lang="ts">
import { onBeforeUnmount } from 'vue';
import { NButton } from 'naive-ui';
import { EditorContent, useEditor } from '@tiptap/vue-3';
import type { JSONContent } from '@tiptap/vue-3';
import StarterKit from '@tiptap/starter-kit';
import { plainDocument, quoteDocument } from './shared';

const props = defineProps<{ text: string; content?: JSONContent; disabled: boolean }>();
const emit = defineEmits<{ change: [value: { text: string; content: JSONContent }] }>();
const editor = useEditor({
  extensions: [StarterKit.configure({ link: false, code: false, codeBlock: false, heading: { levels: [2, 3] } })],
  content: props.content ?? plainDocument(props.text),
  editorProps: { attributes: { role: 'textbox', 'aria-label': '每日一句正文', 'aria-multiline': 'true', spellcheck: 'false' } },
  onUpdate: ({ editor: instance }) => emit('change', { text: instance.getText({ blockSeparator: '\n' }), content: quoteDocument(instance.getJSON()) })
});
const tools = [
  { name: 'bold', label: '加粗', text: 'B' },
  { name: 'italic', label: '斜体', text: 'I' },
  { name: 'underline', label: '下划线', text: 'U' },
  { name: 'strike', label: '删除线', text: 'S' },
  { name: 'heading', label: '标题', text: '标题' },
  { name: 'bulletList', label: '无序列表', text: '• 列表' },
  { name: 'orderedList', label: '有序列表', text: '1. 列表' },
  { name: 'blockquote', label: '引用', text: '引用' },
  { name: 'undo', label: '撤销', text: '↶' },
  { name: 'redo', label: '重做', text: '↷' }
] as const;
type Tool = typeof tools[number]['name'];
function active(name: Tool) { return editor.value?.isActive(name) ?? false; }
function apply(name: Tool) {
  if (!editor.value || props.disabled) return;
  const chain = editor.value.chain().focus();
  switch (name) {
    case 'bold': chain.toggleBold().run(); break;
    case 'italic': chain.toggleItalic().run(); break;
    case 'underline': chain.toggleUnderline().run(); break;
    case 'strike': chain.toggleStrike().run(); break;
    case 'heading': chain.toggleHeading({ level: 2 }).run(); break;
    case 'bulletList': chain.toggleBulletList().run(); break;
    case 'orderedList': chain.toggleOrderedList().run(); break;
    case 'blockquote': chain.toggleBlockquote().run(); break;
    case 'undo': chain.undo().run(); break;
    case 'redo': chain.redo().run(); break;
  }
}
onBeforeUnmount(() => editor.value?.destroy());
</script>

<template>
  <div class="quote-editor" :class="{ 'is-disabled': disabled }">
    <div class="format-toolbar" role="group" aria-label="正文格式">
      <NButton v-for="tool in tools" :key="tool.name" size="small" :class="`format-${tool.name}`" :aria-label="tool.label" :title="tool.label" :aria-pressed="active(tool.name)" :type="active(tool.name) ? 'primary' : 'default'" :quaternary="!active(tool.name)" :disabled="disabled" @mousedown.prevent @click="apply(tool.name)">{{ tool.text }}</NButton>
    </div>
    <EditorContent :editor="editor" :inert="disabled || undefined" />
  </div>
</template>

<style scoped>
.quote-editor { border: 1px solid var(--n-border-color, #dce4df); border-radius: 8px; overflow: hidden; }
.quote-editor:focus-within { border-color: #38694f; box-shadow: 0 0 0 2px #38694f12; }
.format-toolbar { display: flex; flex-wrap: wrap; gap: 3px; padding: 8px; background: #f4f7f5; border-bottom: 1px solid #e3e8e5; }
.format-bold { font-weight: 800; }.format-italic { font-style: italic; }.format-underline { text-decoration: underline; }.format-strike { text-decoration: line-through; }
.quote-editor :deep(.tiptap) { min-height: 240px; max-height: 44dvh; overflow-y: auto; padding: 18px 20px; outline: none; font-size: 16px; line-height: 1.85; overflow-wrap: anywhere; }
.quote-editor :deep(p) { margin: 0 0 10px; }.quote-editor :deep(p:last-child) { margin-bottom: 0; }
.quote-editor :deep(h2) { font-size: 22px; font-weight: 700; margin: 14px 0 10px; }.quote-editor :deep(h3) { font-size: 19px; font-weight: 600; }
.quote-editor :deep(ul), .quote-editor :deep(ol) { padding-left: 26px; margin: 10px 0; }.quote-editor :deep(ul) { list-style: disc; }.quote-editor :deep(ol) { list-style: decimal; }
.quote-editor :deep(blockquote) { margin: 12px 0; padding-left: 14px; border-left: 3px solid #8cae98; color: #5c7163; }
.is-disabled { opacity: .65; }
:global(html.dark) .format-toolbar { background: #242e28; border-color: #3a473f; }
@media(max-width:600px) { .quote-editor :deep(.tiptap) { padding: 14px; min-height: 200px; } }
</style>
