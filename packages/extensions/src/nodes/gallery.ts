import { Node } from '@tiptap/core';
import type { UploadAdapter } from '@unieditor/core';

export interface GalleryImage {
  src: string;
  alt?: string;
  caption?: string;
}

interface GalleryOptions {
  /** Optional override; by default the gallery uses the editor's upload adapter. */
  upload: UploadAdapter | null;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    imageGallery: {
      setImageGallery: (images?: GalleryImage[], options?: { layout?: 'grid' | 'carousel'; columns?: number }) => ReturnType;
    };
  }
}

const imageAlt = (file: File): string => file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');

export const ImageGallery = Node.create<GalleryOptions>({
  name: 'imageGallery',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addOptions() {
    return { upload: null };
  },

  addAttributes() {
    return {
      images: { default: [] },
      layout: { default: 'grid' },
      columns: { default: 3 },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-image-gallery]',
        getAttrs: (element) => {
          const el = element as HTMLElement;
          const images = [...el.querySelectorAll('img')].map((img) => ({
            src: img.getAttribute('src') ?? '',
            alt: img.getAttribute('alt') ?? '',
          }));
          return {
            images,
            layout: el.getAttribute('data-layout') ?? 'grid',
            columns: Number(el.getAttribute('data-columns') ?? 3) || 3,
          };
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const images = (HTMLAttributes.images as GalleryImage[] | undefined) ?? [];
    const columns = Number(HTMLAttributes.columns) || 3;
    return [
      'div',
      {
        class: 'ue-image-gallery',
        'data-image-gallery': '',
        'data-layout': String(HTMLAttributes.layout ?? 'grid'),
        'data-columns': String(columns),
        style: `--ue-gallery-cols:${columns}`,
      },
      [
        'div',
        { class: String(HTMLAttributes.layout) === 'carousel' ? 'ue-gallery-carousel' : 'ue-gallery-grid' },
        ...images.map((image) => ['img', { src: image.src, alt: image.alt ?? '', loading: 'lazy' }] as const),
      ],
    ];
  },

  addCommands() {
    return {
      setImageGallery:
        (images = [], options = {}) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: {
              images,
              layout: options.layout ?? 'grid',
              columns: options.columns ?? 3,
            },
          }),
    };
  },

  addNodeView() {
    const configuredUpload = this.options.upload;

    return ({ node, editor, getPos }) => {
      let current = node;
      let destroyed = false;
      let uploading = false;

      const dom = document.createElement('div');
      dom.className = 'ue-image-gallery';
      dom.dataset.imageGallery = '';
      dom.contentEditable = 'false';

      const grid = document.createElement('div');
      grid.className = 'ue-gallery-grid';

      const actions = document.createElement('div');
      actions.className = 'ue-gallery-actions';

      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.multiple = true;
      fileInput.hidden = true;
      fileInput.className = 'ue-gallery-file-input';

      const uploadButton = document.createElement('button');
      uploadButton.type = 'button';
      uploadButton.className = 'ue-btn ue-btn-primary ue-gallery-upload';
      uploadButton.textContent = 'Upload images';
      uploadButton.addEventListener('mousedown', (event) => event.preventDefault());
      uploadButton.addEventListener('click', () => fileInput.click());

      const urlButton = document.createElement('button');
      urlButton.type = 'button';
      urlButton.className = 'ue-btn ue-btn-ghost';
      urlButton.textContent = 'Add by URL';
      urlButton.addEventListener('mousedown', (event) => event.preventDefault());
      urlButton.addEventListener('click', () => {
        const input = window.prompt('Image URL');
        if (!input?.trim()) return;
        commitImages([{ src: input.trim() }]);
      });

      const layoutButton = document.createElement('button');
      layoutButton.type = 'button';
      layoutButton.className = 'ue-btn ue-btn-ghost';
      layoutButton.textContent = 'Layout';
      layoutButton.addEventListener('mousedown', (event) => event.preventDefault());
      layoutButton.addEventListener('click', () => {
        const layout = current.attrs.layout === 'grid' ? 'carousel' : 'grid';
        updateAttrs({ layout });
      });

      const status = document.createElement('span');
      status.className = 'ue-gallery-status';
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');

      actions.append(fileInput, uploadButton, urlButton, layoutButton, status);

      const getAdapter = (): UploadAdapter | null => {
        if (configuredUpload) return configuredUpload;
        const storage = editor.storage as Record<string, { adapter?: UploadAdapter } | undefined>;
        return storage.uploadHandler?.adapter ?? null;
      };

      const updateAttrs = (attrs: Record<string, unknown>) => {
        const pos = typeof getPos === 'function' ? getPos() : undefined;
        if (typeof pos !== 'number' || editor.isDestroyed) return;
        editor.view.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, { ...current.attrs, ...attrs }));
      };

      const commitImages = (additions: GalleryImage[]) => {
        if (!additions.length) return;
        const existing = (current.attrs.images as GalleryImage[]) ?? [];
        updateAttrs({ images: [...existing, ...additions] });
      };

      const setUploading = (value: boolean) => {
        uploading = value;
        dom.classList.toggle('is-uploading', value);
        uploadButton.disabled = value;
        urlButton.disabled = value;
        layoutButton.disabled = value;
        uploadButton.textContent = value ? 'Uploading…' : 'Upload images';
      };

      const uploadFiles = async (files: File[]) => {
        if (uploading) return;
        const adapter = getAdapter();
        const images = files.filter((file) => file.type.startsWith('image/'));
        if (!images.length) return;
        if (!adapter) {
          status.textContent = 'Uploads are not configured for this editor.';
          return;
        }

        setUploading(true);
        const added: GalleryImage[] = [];
        const failures: string[] = [];

        for (const [index, file] of images.entries()) {
          status.textContent = `Uploading ${index + 1} of ${images.length}: ${file.name}`;
          try {
            const result = await adapter.upload(file, { signal: new AbortController().signal });
            if (destroyed) return;
            added.push({ src: result.url, alt: result.alt ?? imageAlt(file), caption: '' });
            commitImages([{ src: result.url, alt: result.alt ?? imageAlt(file), caption: '' }]);
          } catch (error) {
            failures.push(file.name);
            status.textContent = `Upload failed for ${file.name}: ${error instanceof Error ? error.message : 'unknown error'}`;
          }
        }

        if (destroyed) return;
        setUploading(false);
        if (added.length && !failures.length) {
          status.textContent = `${added.length} ${added.length === 1 ? 'image' : 'images'} added.`;
        } else if (added.length) {
          status.textContent = `${added.length} added, ${failures.length} failed.`;
        } else if (!failures.length) {
          status.textContent = '';
        }
      };

      fileInput.addEventListener('change', () => {
        const files = Array.from(fileInput.files ?? []);
        fileInput.value = '';
        void uploadFiles(files);
      });

      dom.addEventListener('dragover', (event) => {
        if (!event.dataTransfer?.types.includes('Files')) return;
        event.preventDefault();
        event.stopPropagation();
        dom.classList.add('is-dragover');
      });
      dom.addEventListener('dragleave', (event) => {
        if (event.target !== dom && dom.contains(event.relatedTarget as globalThis.Node | null)) return;
        dom.classList.remove('is-dragover');
      });
      dom.addEventListener('drop', (event) => {
        if (!event.dataTransfer?.files?.length) return;
        event.preventDefault();
        event.stopPropagation();
        dom.classList.remove('is-dragover');
        void uploadFiles(Array.from(event.dataTransfer.files));
      });

      dom.append(grid, actions);

      const sync = (next: typeof node) => {
        current = next;
        const images = (next.attrs.images as GalleryImage[]) ?? [];
        const carousel = next.attrs.layout === 'carousel';
        grid.className = carousel ? 'ue-gallery-carousel' : 'ue-gallery-grid';
        grid.style.setProperty('--ue-gallery-cols', String(next.attrs.columns ?? 3));
        dom.dataset.layout = String(next.attrs.layout ?? 'grid');

        grid.replaceChildren(
          ...images.map((image, index) => {
            const figure = document.createElement('figure');
            figure.className = 'ue-gallery-item';

            const img = document.createElement('img');
            img.src = image.src;
            img.alt = image.alt ?? '';
            img.loading = 'lazy';

            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'ue-gallery-remove';
            remove.textContent = '×';
            remove.title = 'Remove image';
            remove.setAttribute('aria-label', `Remove image ${index + 1}`);
            remove.addEventListener('mousedown', (event) => event.preventDefault());
            remove.addEventListener('click', () => {
              const nextImages = [...((current.attrs.images as GalleryImage[]) ?? [])];
              nextImages.splice(index, 1);
              updateAttrs({ images: nextImages });
            });

            figure.append(img, remove);
            return figure;
          }),
        );

        if (!images.length) {
          const empty = document.createElement('div');
          empty.className = 'ue-gallery-empty';
          empty.textContent = 'Upload images or add one by URL.';
          grid.append(empty);
        }

        if (!uploading) {
          const adapterAvailable = Boolean(getAdapter());
          uploadButton.disabled = false;
          uploadButton.title = adapterAvailable ? 'Upload images' : 'Pass an upload adapter to createEditor()';
        }
      };

      sync(node);

      return {
        dom,
        update: (next) => {
          if (next.type.name !== 'imageGallery') return false;
          sync(next);
          return true;
        },
        stopEvent: (event) => actions.contains(event.target as globalThis.Node) || grid.contains(event.target as globalThis.Node),
        ignoreMutation: () => true,
        destroy: () => {
          destroyed = true;
        },
      };
    };
  },
});
