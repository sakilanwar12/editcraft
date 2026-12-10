import type { Editor } from '@tiptap/core';
import { Fragment, Node as PMNode } from '@tiptap/pm/model';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';

export interface TopLevelBlock {
  node: PMNode;
  pos: number;
  index: number;
}

/** Return the top-level block that contains the current selection. */
export function getTopLevelBlock(editor: Editor): TopLevelBlock | null {
  const { doc, selection } = editor.state;
  const { $from } = selection;
  if (!doc.childCount) return null;
  if ($from.depth === 0) {
    return { node: doc.firstChild!, pos: 0, index: 0 };
  }
  const index = $from.index(0);
  const node = doc.child(index);
  const pos = $from.before(1);
  return { node, pos, index };
}

export function moveBlock(editor: Editor, direction: -1 | 1): boolean {
  const info = getTopLevelBlock(editor);
  if (!info) return false;
  const { doc } = editor.state;
  const target = info.index + direction;
  if (target < 0 || target >= doc.childCount) return false;

  const children: PMNode[] = [];
  doc.forEach((child) => children.push(child));
  children.splice(info.index, 1);
  children.splice(target, 0, info.node);

  const tr = editor.state.tr.replaceWith(0, doc.content.size, Fragment.fromArray(children));
  let start = 0;
  for (let i = 0; i < target; i++) start += children[i]!.nodeSize;
  tr.setSelection(NodeSelection.create(tr.doc, Math.min(start, tr.doc.content.size - 1)));
  editor.view.dispatch(tr);
  editor.view.focus();
  return true;
}

export function moveBlockToIndex(editor: Editor, fromIndex: number, toIndex: number): boolean {
  const { doc } = editor.state;
  if (fromIndex === toIndex || fromIndex < 0 || fromIndex >= doc.childCount) return false;
  const children: PMNode[] = [];
  doc.forEach((child) => children.push(child));
  const [moved] = children.splice(fromIndex, 1);
  if (!moved) return false;
  const target = Math.max(0, Math.min(children.length, toIndex > fromIndex ? toIndex - 1 : toIndex));
  children.splice(target, 0, moved);
  const tr = editor.state.tr.replaceWith(0, doc.content.size, Fragment.fromArray(children));
  let start = 0;
  for (let i = 0; i < target; i++) start += children[i]!.nodeSize;
  tr.setSelection(NodeSelection.create(tr.doc, Math.min(start, Math.max(0, tr.doc.content.size - 1))));
  editor.view.dispatch(tr);
  editor.view.focus();
  return true;
}

export function duplicateBlock(editor: Editor): boolean {
  const info = getTopLevelBlock(editor);
  if (!info) return false;
  const clone = info.node.type.create(info.node.attrs, info.node.content, info.node.marks);
  const pos = info.pos + info.node.nodeSize;
  const tr = editor.state.tr.insert(pos, clone);
  tr.setSelection(NodeSelection.create(tr.doc, pos));
  editor.view.dispatch(tr);
  editor.view.focus();
  return true;
}

export function deleteBlock(editor: Editor): boolean {
  const info = getTopLevelBlock(editor);
  if (!info) return false;
  const tr = editor.state.tr;
  if (editor.state.doc.childCount <= 1 || editor.isEmpty) {
    tr.delete(0, editor.state.doc.content.size);
    tr.insert(0, editor.state.schema.nodes.paragraph!.create());
  } else {
    let from = info.pos;
    let to = info.pos + info.node.nodeSize;
    // If deleting the last block, place the cursor at the end of the previous one.
    if (info.index === editor.state.doc.childCount - 1) {
      const prev = editor.state.doc.child(info.index - 1)!;
      from = info.pos - prev.nodeSize;
    }
    tr.delete(from, to);
    tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(from, tr.doc.content.size))));
  }
  editor.view.dispatch(tr);
  editor.view.focus();
  return true;
}

export function toggleBlockOpen(editor: Editor, pos: number, attrs: Record<string, unknown>): boolean {
  const node = editor.state.doc.nodeAt(pos);
  if (!node) return false;
  editor.view.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, ...attrs }));
  return true;
}

export type BuiltinBlock =
  | 'paragraph'
  | 'heading-1' | 'heading-2' | 'heading-3' | 'heading-4' | 'heading-5' | 'heading-6'
  | 'bulletList' | 'orderedList' | 'taskList' | 'blockquote' | 'codeBlock'
  | 'callout' | 'toggleBlock' | 'divider' | 'image' | 'table'
  | 'youtube' | 'vimeo' | 'columns' | 'tableOfContents' | 'mathBlock' | 'fileAttachment' | 'imageGallery';

export function insertBlock(editor: Editor, block: BuiltinBlock, payload?: Record<string, unknown>): boolean {
  const chain = editor.chain().focus();
  switch (block) {
    case 'paragraph':
      return chain.setParagraph().run();
    case 'heading-1':
    case 'heading-2':
    case 'heading-3':
    case 'heading-4':
    case 'heading-5':
    case 'heading-6': {
      const level = Number(block.split('-')[1]) as 1 | 2 | 3 | 4 | 5 | 6;
      return chain.setNode('heading', { level }).run();
    }
    case 'bulletList':
      return chain.toggleBulletList().run();
    case 'orderedList':
      return chain.toggleOrderedList().run();
    case 'taskList':
      return chain.toggleTaskList().run();
    case 'blockquote':
      return chain.toggleBlockquote().run();
    case 'codeBlock':
      return chain.setCodeBlock().run();
    case 'callout':
      return chain.setCallout((payload?.type as 'info') ?? 'info').run();
    case 'toggleBlock':
      return chain.setToggleBlock((payload?.title as string) ?? 'Toggle').run();
    case 'divider':
      return chain.setHorizontalRule().run();
    case 'table':
      return chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
    case 'image':
      if (payload?.src) return chain.setImage(payload as never).run();
      return false;
    case 'youtube':
      if (typeof payload?.src === 'string') return chain.setYoutubeVideo({ src: payload.src }).run();
      return false;
    case 'vimeo':
      if (typeof payload?.src === 'string') return chain.setVimeoVideo({ src: payload.src }).run();
      return false;
    case 'columns':
      return editor.commands.insertContent({ type: 'columns', attrs: { count: 2 }, content: [
        { type: 'column', content: [{ type: 'paragraph' }] },
        { type: 'column', content: [{ type: 'paragraph' }] },
      ] });
    case 'tableOfContents':
      return editor.commands.insertContent({ type: 'tableOfContents' });
    case 'imageGallery':
      return editor.commands.insertContent({
        type: 'imageGallery',
        attrs: { images: (payload?.images as unknown) ?? [] },
      });
    case 'fileAttachment':
      return editor.commands.insertContent({
        type: 'fileAttachment',
        attrs: {
          url: (payload?.url as string) ?? '',
          name: (payload?.name as string) ?? 'Attachment',
          size: (payload?.size as number) ?? 0,
          mimeType: (payload?.mimeType as string) ?? '',
        },
      });
    case 'mathBlock':
      return editor.commands.insertContent({ type: 'mathBlock', attrs: { latex: (payload?.latex as string) ?? '' } });
    default:
      return false;
  }
}

export function getBlockLabel(node: PMNode): string {
  if (node.type.name === 'heading') return `Heading ${node.attrs.level}`;
  const labels: Record<string, string> = {
    paragraph: 'Text',
    bulletList: 'Bulleted list',
    orderedList: 'Numbered list',
    taskList: 'To-do list',
    blockquote: 'Quote',
    codeBlock: 'Code',
    image: 'Image',
    table: 'Table',
    callout: 'Callout',
    toggleBlock: 'Toggle',
    horizontalRule: 'Divider',
    youtube: 'YouTube',
    vimeo: 'Vimeo',
  };
  return labels[node.type.name] ?? node.type.name;
}
