import { Node, mergeAttributes } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    audio: { setAudio: (options: { src: string; title?: string }) => ReturnType };
    video: { setVideo: (options: { src: string; poster?: string }) => ReturnType };
    fileAttachment: {
      setFileAttachment: (options: { url: string; name: string; size?: number; mimeType?: string }) => ReturnType;
    };
    pdf: { setPdf: (options: { src: string; title?: string }) => ReturnType };
  }
}

export const Audio = Node.create({
  name: 'audio',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      src: { default: null },
      title: { default: '' },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-audio]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { class: 'ue-audio-node', 'data-audio': '' }),
      ['audio', { controls: '', src: String(HTMLAttributes.src ?? ''), preload: 'metadata' }],
    ];
  },
  addCommands() {
    return {
      setAudio:
        (options) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: options }),
    };
  },
});

export const Video = Node.create({
  name: 'video',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      src: { default: null },
      poster: { default: '' },
      caption: { default: '' },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-video]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { class: 'ue-video-node', 'data-video': '' }),
      ['video', { controls: '', src: String(HTMLAttributes.src ?? ''), poster: String(HTMLAttributes.poster ?? ''), preload: 'metadata' }],
    ];
  },
  addCommands() {
    return {
      setVideo:
        (options) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: options }),
    };
  },
});

export const FileAttachment = Node.create({
  name: 'fileAttachment',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      url: { default: '' },
      name: { default: 'Attachment' },
      size: { default: 0 },
      mimeType: { default: '' },
    };
  },
  parseHTML() {
    return [{ tag: 'a[data-file-attachment]' }];
  },
  renderHTML({ HTMLAttributes }) {
    const name = String(HTMLAttributes.name ?? 'Attachment');
    const extension = name.includes('.') ? name.split('.').pop()!.slice(0, 4).toUpperCase() : 'FILE';
    const size = Number(HTMLAttributes.size ?? 0);
    const human = size ? `${(size / 1024).toFixed(size > 1024 * 1024 ? 0 : 1)} KB` : '';
    return [
      'a',
      mergeAttributes(HTMLAttributes, {
        href: String(HTMLAttributes.url ?? '#'),
        class: 'ue-file-attachment',
        'data-file-attachment': '',
        download: name,
        rel: 'noopener noreferrer',
      }),
      ['span', { class: 'ue-file-icon' }, extension],
      [
        'span',
        { class: 'ue-file-meta' },
        ['span', { class: 'ue-file-name' }, name],
        ['span', { class: 'ue-file-size' }, human],
      ],
    ];
  },
  addCommands() {
    return {
      setFileAttachment:
        (options) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: options }),
    };
  },
});

export const Pdf = Node.create({
  name: 'pdf',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      src: { default: '' },
      title: { default: 'PDF document' },
      height: { default: 520 },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-pdf]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { class: 'ue-pdf-node', 'data-pdf': '' }),
      [
        'object',
        {
          data: String(HTMLAttributes.src ?? ''),
          type: 'application/pdf',
          'aria-label': String(HTMLAttributes.title ?? 'PDF document'),
          style: `width:100%;height:${Number(HTMLAttributes.height) || 520}px`,
        },
        ['a', { href: String(HTMLAttributes.src ?? '') }, String(HTMLAttributes.title ?? 'Download PDF')],
      ],
    ];
  },
  addCommands() {
    return {
      setPdf:
        (options) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: options }),
    };
  },
});
