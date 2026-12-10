import type { Editor } from '@tiptap/core';

export function focusEditor(editor: Editor, position?: 'start' | 'end' | 'all' | number): void {
  if (position === undefined) editor.commands.focus();
  else if (position === 'all') editor.commands.focus('all');
  else editor.commands.focus(position);
}

export function blurEditor(editor: Editor): void {
  editor.commands.blur();
}
