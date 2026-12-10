import { type Extensions, type NodeViewRenderer } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { Placeholder, CharacterCount } from '@tiptap/extensions';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle, FontSize } from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import { TableKit } from '@tiptap/extension-table';
import Youtube from '@tiptap/extension-youtube';
import { Callout } from './callout';
import { ToggleBlock } from './toggle';
import { ImageBlock, createUploadExtension } from './image';
import { CodeBlock } from './code-block';
import { Vimeo, HtmlEmbed } from './embed';
import type { EditorOptions } from '../types';

export interface BaseExtensionOptions {
  placeholder?: string;
  upload?: EditorOptions['upload'];
  nodeViews?: EditorOptions['nodeViews'];
}

/**
 * Every UniEditor instance — regardless of framework — is created from this
 * exact extension list, which is what guarantees schema and serialization parity.
 */
export function createBaseExtensions(options: BaseExtensionOptions = {}): Extensions {
  const extensions: Extensions = [
    StarterKit.configure({
      codeBlock: false,
      heading: { levels: [1, 2, 3, 4, 5, 6] },
      link: {
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        HTMLAttributes: { rel: 'noopener noreferrer nofollow', target: '_blank' },
      },
      undoRedo: { depth: 200 },
      trailingNode: { node: 'paragraph' },
    }),
    Placeholder.configure({
      placeholder: options.placeholder ?? 'Start writing…',
      showOnlyWhenEditable: true,
      showOnlyCurrent: true,
      includeChildren: true,
    }),
    CharacterCount,
    TextStyle,
    FontSize,
    Color,
    Highlight.configure({ multicolor: true }),
    Subscript,
    Superscript,
    TextAlign.configure({ types: ['heading', 'paragraph'], alignments: ['left', 'center', 'right', 'justify'] }),
    TaskList,
    TaskItem.configure({ nested: true }),
    TableKit.configure({
      table: { resizable: true, allowTableNodeSelection: true, HTMLAttributes: { class: 'ue-table' } },
    }),
    Youtube.configure({ controls: true, nocookie: true, width: 640, height: 360, HTMLAttributes: { class: 'ue-embed' } }),
    Vimeo,
    HtmlEmbed,
    CodeBlock,
    ImageBlock,
    Callout,
    ToggleBlock,
  ];

  if (options.upload) extensions.push(createUploadExtension(options.upload));
  return applyNodeViews(extensions, options.nodeViews);
}

/**
 * Replaces the default node view of any node with a framework-provided renderer
 * (React/Vue/Angular custom blocks). Framework wrappers use this internally.
 */
export function applyNodeViews(
  extensions: Extensions,
  nodeViews?: Record<string, NodeViewRenderer>,
): Extensions {
  if (!nodeViews || !Object.keys(nodeViews).length) return extensions;
  return extensions.map((extension) => {
    const name = (extension as { name?: string }).name;
    const renderer = name ? nodeViews[name] : undefined;
    const extensible = extension as unknown as { extend?: (config: unknown) => unknown };
    if (!renderer || typeof extensible.extend !== 'function') return extension;
    return extensible.extend({
      addNodeView() {
        return renderer;
      },
    }) as (typeof extensions)[number];
  });
}

export const baseExtensionNames = [
  'paragraph', 'heading', 'bulletList', 'orderedList', 'taskList', 'blockquote',
  'codeBlock', 'horizontalRule', 'image', 'table', 'callout', 'toggleBlock',
  'youtube', 'vimeo', 'htmlEmbed',
];
