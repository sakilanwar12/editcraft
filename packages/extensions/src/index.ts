import type { Extensions } from '@tiptap/core';
import type { SlashCommandItem } from '@unieditor/core';
import { Audio, Video, FileAttachment, Pdf } from './nodes/media';
import { Bookmark, ButtonBlock } from './nodes/bookmark';
import { MathBlock } from './nodes/math';
import { ImageGallery, type GalleryImage } from './nodes/gallery';
import { Columns, Column } from './nodes/columns';
import { TableOfContents } from './nodes/toc';

export { Audio, Video, FileAttachment, Pdf } from './nodes/media';
export { Bookmark, ButtonBlock } from './nodes/bookmark';
export { MathBlock, renderLatex } from './nodes/math';
export { ImageGallery } from './nodes/gallery';
export { Columns, Column } from './nodes/columns';
export { TableOfContents } from './nodes/toc';

/** All advanced blocks, ready to pass to createEditor({ extensions }). */
export function advancedExtensions(): Extensions {
  return [Audio, Video, FileAttachment, Pdf, Bookmark, ButtonBlock, MathBlock, ImageGallery, Columns, Column, TableOfContents];
}

/** Additional slash commands for blocks shipped by this package. */
export const advancedSlashCommands: SlashCommandItem[] = [
  {
    id: 'audio',
    title: 'Audio',
    description: 'Embed an audio player',
    category: 'Media',
    icon: 'video',
    keywords: ['audio', 'sound', 'mp3', 'podcast'],
    block: 'audio',
    run: ({ editor }) => {
      const src = window.prompt('Audio URL');
      if (!src) return;
      editor.tiptap.chain().focus().setAudio({ src }).run();
    },
  },
  {
    id: 'pdf',
    title: 'PDF',
    description: 'Embed a PDF viewer',
    category: 'Media',
    icon: 'file',
    keywords: ['pdf', 'document', 'embed'],
    block: 'pdf',
    run: ({ editor }) => {
      const src = window.prompt('PDF URL');
      if (!src) return;
      editor.tiptap.chain().focus().setPdf({ src }).run();
    },
  },
  {
    id: 'bookmark',
    title: 'Bookmark',
    description: 'Link preview card',
    category: 'Advanced',
    icon: 'link',
    keywords: ['bookmark', 'link', 'preview'],
    block: 'bookmark',
    run: ({ editor }) => {
      const url = window.prompt('Bookmark URL');
      if (!url) return;
      editor.tiptap.chain().focus().setBookmark({ url, title: url }).run();
    },
  },
  {
    id: 'button',
    title: 'Button',
    description: 'Call-to-action button',
    category: 'Advanced',
    icon: 'plus',
    keywords: ['button', 'cta', 'link'],
    block: 'buttonBlock',
    run: ({ editor }) => {
      const label = window.prompt('Button label', 'Get started');
      if (!label) return;
      const href = window.prompt('Button URL', 'https://');
      editor.tiptap.chain().focus().setButton({ label, href: href ?? '#' }).run();
    },
  },
  {
    id: 'gallery',
    title: 'Image gallery',
    description: 'Multiple images in a grid',
    category: 'Media',
    icon: 'gallery',
    keywords: ['gallery', 'images', 'grid'],
    block: 'imageGallery',
    run: ({ editor }) => {
      editor.tiptap.chain().focus().setImageGallery([], { layout: 'grid', columns: 3 }).run();
    },
  },
  {
    id: 'columns-layout',
    title: 'Columns',
    description: 'Multi-column layout',
    category: 'Advanced',
    icon: 'columns',
    keywords: ['columns', 'layout'],
    block: 'columns',
    run: ({ editor }) => {
      editor.tiptap.chain().focus().insertColumns(2).run();
    },
  },
];

export const GALLERY_LAYOUTS = ['grid', 'carousel'] as const;
export type GalleryLayout = (typeof GALLERY_LAYOUTS)[number];
export type { GalleryImage };
