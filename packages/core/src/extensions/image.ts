import { Extension, Node, mergeAttributes } from '@tiptap/core';
import { Plugin } from '@tiptap/pm/state';
import type { UploadAdapter, UploadResult } from '../types';

export type ImageAlign = 'left' | 'center' | 'right' | 'full';

export interface SetImageOptions {
  src: string;
  alt?: string;
  title?: string;
  caption?: string;
  width?: number | null;
  align?: ImageAlign;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    uploadImage: {
      setImage: (options: SetImageOptions) => ReturnType;
      updateImage: (attributes: Partial<SetImageOptions>) => ReturnType;
    };
  }
}

const toWidth = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.min(100, Math.max(10, value));
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number.parseFloat(value);
    if (Number.isFinite(parsed)) return Math.min(100, Math.max(10, parsed));
  }
  return null;
};

export const ImageBlock = Node.create({
  name: 'image',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      src: {
        default: null,
        parseHTML: (element) => (element as HTMLElement).querySelector('img')?.getAttribute('src') ?? (element as HTMLElement).getAttribute('src'),
      },
      alt: {
        default: '',
        parseHTML: (element) => (element as HTMLElement).querySelector('img')?.getAttribute('alt') ?? (element as HTMLElement).getAttribute('alt') ?? '',
      },
      title: { default: '' },
      caption: {
        default: '',
        parseHTML: (element) => (element as HTMLElement).querySelector('figcaption')?.textContent ?? '',
      },
      width: {
        default: 100,
        parseHTML: (element) => {
          const fig = element as HTMLElement;
          const raw = fig.getAttribute('data-width') ?? fig.style.width;
          return toWidth(raw) ?? 100;
        },
      },
      align: {
        default: 'center' as ImageAlign,
        parseHTML: (element) => ((element as HTMLElement).getAttribute('data-align') as ImageAlign) || 'center',
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'figure[data-type="image"]',
        getAttrs: (element) => {
          const fig = element as HTMLElement;
          const img = fig.querySelector('img');
          return {
            src: img?.getAttribute('src') ?? null,
            alt: img?.getAttribute('alt') ?? '',
            caption: fig.querySelector('figcaption')?.textContent ?? '',
            width: toWidth(fig.getAttribute('data-width') ?? fig.style.width) ?? 100,
            align: fig.getAttribute('data-align') || 'center',
          };
        },
      },
      { tag: 'img[src]' },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    const { caption, width, align, ...rest } = HTMLAttributes as Record<string, unknown>;
    const figureAttrs: Record<string, string> = {
      class: 'ue-image',
      'data-type': 'image',
      'data-align': String(align ?? 'center'),
      'data-width': String(width ?? 100),
      style: `width: ${width ?? 100}%`,
    };
    const imgAttrs = mergeAttributes(rest, { class: 'ue-image-el', loading: 'lazy' });
    const children: unknown[] = ['img', imgAttrs];
    if (caption) children.push(['figcaption', {}, String(caption)]);
    return ['figure', figureAttrs, ...children];
  },

  addCommands() {
    return {
      setImage:
        (options) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: {
              src: options.src,
              alt: options.alt ?? '',
              title: options.title ?? '',
              caption: options.caption ?? '',
              width: toWidth(options.width) ?? 100,
              align: options.align ?? 'center',
            },
          }),
      updateImage:
        (attributes) =>
        ({ commands }) =>
          commands.updateAttributes(this.name, attributes),
    };
  },

  addNodeView() {
    return ({ node, editor, getPos }) => {
      let current = node;
      let dragState: { startX: number; startWidth: number; containerWidth: number } | null = null;

      const dom = document.createElement('figure');
      dom.className = 'ue-image';
      dom.dataset.type = 'image';

      const img = document.createElement('img');
      img.className = 'ue-image-el';
      img.loading = 'lazy';
      img.draggable = false;

      const caption = document.createElement('figcaption');
      caption.className = 'ue-image-caption';
      caption.contentEditable = 'true';
      caption.dataset.placeholder = 'Add a caption…';
      caption.spellcheck = true;

      const controls = document.createElement('div');
      controls.className = 'ue-image-controls';
      controls.contentEditable = 'false';

      const alignGroup = document.createElement('div');
      alignGroup.className = 'ue-image-align';
      const aligns: ImageAlign[] = ['left', 'center', 'right', 'full'];
      const alignButtons = aligns.map((align) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.align = align;
        button.title = `Align ${align}`;
        button.setAttribute('aria-label', `Align image ${align}`);
        button.textContent = align === 'left' ? '⇤' : align === 'center' ? '↔' : align === 'right' ? '⇥' : '⤢';
        button.addEventListener('mousedown', (event) => event.preventDefault());
        button.addEventListener('click', () => updateAttrs({ align }));
        alignGroup.append(button);
        return button;
      });

      const resizeHandle = document.createElement('span');
      resizeHandle.className = 'ue-image-resize';
      resizeHandle.setAttribute('aria-hidden', 'true');
      resizeHandle.addEventListener('mousedown', (event) => {
        event.preventDefault();
        const figureWidth = dom.getBoundingClientRect().width;
        dragState = {
          startX: event.clientX,
          startWidth: Number(current.attrs.width) || 100,
          containerWidth: dom.parentElement?.getBoundingClientRect().width || figureWidth,
        };
        document.addEventListener('mousemove', onDrag);
        document.addEventListener('mouseup', endDrag);
      });

      function onDrag(event: MouseEvent) {
        if (!dragState) return;
        const delta = ((event.clientX - dragState.startX) / dragState.containerWidth) * 100;
        const width = Math.min(100, Math.max(15, dragState.startWidth + delta));
        dom.style.width = `${width}%`;
        dom.dataset.width = String(Math.round(width));
      }

      function endDrag() {
        if (!dragState) return;
        const width = Math.round(Number(dom.dataset.width) || 100);
        dragState = null;
        document.removeEventListener('mousemove', onDrag);
        document.removeEventListener('mouseup', endDrag);
        updateAttrs({ width });
      }

      const updateAttrs = (attrs: Record<string, unknown>) => {
        const pos = typeof getPos === 'function' ? getPos() : undefined;
        if (typeof pos === 'number') {
          editor.view.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, { ...current.attrs, ...attrs }));
        }
      };

      const commitCaption = () => {
        const value = caption.textContent?.trim() ?? '';
        if (value !== current.attrs.caption) updateAttrs({ caption: value });
      };
      caption.addEventListener('blur', commitCaption);
      caption.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          caption.blur();
        }
      });

      controls.append(alignGroup, resizeHandle);
      dom.append(img, caption, controls);

      const sync = (next: typeof node) => {
        current = next;
        img.src = String(next.attrs.src ?? '');
        img.alt = String(next.attrs.alt ?? '');
        if (next.attrs.title) img.title = String(next.attrs.title);
        dom.dataset.align = String(next.attrs.align ?? 'center');
        dom.dataset.width = String(next.attrs.width ?? 100);
        dom.style.width = next.attrs.align === 'full' ? '100%' : `${next.attrs.width ?? 100}%`;
        if (document.activeElement !== caption) caption.textContent = String(next.attrs.caption ?? '');
        alignButtons.forEach((button) => {
          button.classList.toggle('is-active', button.dataset.align === next.attrs.align);
        });
      };

      sync(node);

      return {
        dom,
        update: (next) => {
          if (next.type.name !== 'image') return false;
          sync(next);
          return true;
        },
        selectNode: () => dom.classList.add('is-selected'),
        deselectNode: () => dom.classList.remove('is-selected'),
        stopEvent: (event) => {
          const target = event.target as globalThis.Node;
          return controls.contains(target) || caption.contains(target);
        },
        ignoreMutation: () => true,
      };
    };
  },
});

/**
 * Handles clipboard paste and drag/drop of image and file payloads through the
 * framework-independent upload adapter.
 */
export function createUploadExtension(adapter: UploadAdapter) {
  return Extension.create({
    name: 'uploadHandler',

    addStorage() {
      // Exposed as editor.storage.uploadHandler.adapter so optional blocks
      // (such as the image gallery) can reuse the configured adapter.
      return { adapter };
    },

    addProseMirrorPlugins() {
      return [
        new Plugin({
          props: {
            handlePaste: (view, event) => uploadFromEvent(view, event, adapter),
            handleDrop: (view, event) => uploadFromEvent(view, event, adapter),
          },
        }),
      ];
    },
  });
}

function getFilePosition(view: import('@tiptap/pm/view').EditorView, event: DragEvent | ClipboardEvent): number {
  if (event instanceof DragEvent && 'clientX' in event) {
    const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
    if (coords) return coords.pos;
  }
  return view.state.selection.from;
}

function uploadFromEvent(
  view: import('@tiptap/pm/view').EditorView,
  event: DragEvent | ClipboardEvent,
  adapter: UploadAdapter,
): boolean {
  const files = Array.from(event instanceof DragEvent ? event.dataTransfer?.files ?? [] : event.clipboardData?.files ?? []);
  if (!files.length) return false;
  event.preventDefault();
  const pos = getFilePosition(view, event);
  let offset = 0;

  files.forEach((file) => {
    if (adapter.accepts && !adapter.accepts(file)) return;
    const controller = new AbortController();
    adapter
      .upload(file, { signal: controller.signal })
      .then((result: UploadResult) => {
        const schema = view.state.schema;
        if (!schema.nodes.image) return;
        const isImage = file.type.startsWith('image/');
        if (isImage) {
          const imageNode = schema.nodes.image.create({
            src: result.url,
            alt: result.alt ?? file.name.replace(/\.[^.]+$/, ''),
            width: 100,
            align: 'center',
          });
          const tr = view.state.tr.insert(Math.min(pos + offset, view.state.doc.content.size), imageNode);
          view.dispatch(tr);
          offset += imageNode.nodeSize;
        } else if (schema.nodes.fileAttachment) {
          const fileNode = schema.nodes.fileAttachment.create({
            url: result.url,
            name: result.name ?? file.name,
            size: result.size ?? file.size,
            mimeType: result.mimeType ?? file.type,
          });
          const tr = view.state.tr.insert(Math.min(pos + offset, view.state.doc.content.size), fileNode);
          view.dispatch(tr);
          offset += fileNode.nodeSize;
        }
      })
      .catch(() => {
        /* surfaced through the editor's onUploadError hook */
      });
  });
  return true;
}

/** Demo adapter: encodes the file as a data URL. Swap it for S3/Cloudinary/etc. */
export function createDataUrlUploadAdapter(maxBytes = 8 * 1024 * 1024): UploadAdapter {
  return {
    async upload(file) {
      if (file.size > maxBytes) throw new Error(`File is larger than ${Math.round(maxBytes / 1024 / 1024)}MB`);
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      return { url, name: file.name, size: file.size, mimeType: file.type };
    },
  };
}
