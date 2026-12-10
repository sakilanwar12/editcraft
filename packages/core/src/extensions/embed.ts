import { Node, mergeAttributes } from '@tiptap/core';

export type EmbedProvider = 'youtube' | 'vimeo';

export function parseVideoUrl(url: string): { provider: EmbedProvider; id: string; embedUrl: string } | null {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be') {
      const id = host === 'youtu.be' ? parsed.pathname.slice(1) : parsed.searchParams.get('v') ?? parsed.pathname.split('/').pop() ?? '';
      if (!id) return null;
      return { provider: 'youtube', id, embedUrl: `https://www.youtube-nocookie.com/embed/${id}` };
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const id = parsed.pathname.split('/').filter(Boolean).pop() ?? '';
      if (!id) return null;
      return { provider: 'vimeo', id, embedUrl: `https://player.vimeo.com/video/${id}` };
    }
  } catch {
    return null;
  }
  return null;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    vimeo: {
      setVimeoVideo: (options: { src: string; width?: number; height?: number }) => ReturnType;
    };
  }
}

/** Lightweight Vimeo embed block (YouTube uses @tiptap/extension-youtube). */
export const Vimeo = Node.create({
  name: 'vimeo',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      src: {
        default: null,
        parseHTML: (element) => {
          const iframe = (element as HTMLElement).querySelector('iframe');
          return iframe?.getAttribute('src') ?? (element as HTMLElement).getAttribute('src');
        },
      },
      width: { default: 640 },
      height: { default: 360 },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-vimeo]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const src = String(HTMLAttributes.src ?? '');
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        class: 'ue-embed ue-embed-vimeo',
        'data-vimeo': '',
        'data-provider': 'vimeo',
      }),
      ['iframe', { src, frameborder: '0', allowfullscreen: 'true', loading: 'lazy', title: 'Vimeo video' }],
    ];
  },

  addCommands() {
    return {
      setVimeoVideo:
        (options) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: options }),
    };
  },
});

/** Generic HTML embed (sandboxed iframe). */
export const HtmlEmbed = Node.create({
  name: 'htmlEmbed',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      html: { default: '' },
      height: { default: 260 },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-html-embed]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { class: 'ue-html-embed', 'data-html-embed': '' }),
      ['iframe', { sandbox: 'allow-scripts allow-popups allow-forms', srcdoc: String(HTMLAttributes.html ?? ''), style: `height:${HTMLAttributes.height ?? 260}px`, title: 'Embedded content' }],
    ];
  },
});
