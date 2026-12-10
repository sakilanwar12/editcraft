import type { RichEditorInstance } from '../types';
import { parseVideoUrl } from '../extensions/embed';
import { formatBytes, el } from './dom';

export interface MediaDialogs {
  openImage: () => void;
  openVideo: () => void;
  openFile: () => void;
  destroy: () => void;
}

interface DialogShell {
  backdrop: HTMLElement;
  card: HTMLElement;
  body: HTMLElement;
  footer: HTMLElement;
  close: () => void;
}

function createShell(title: string): DialogShell {
  const backdrop = el('div', 'ue-dialog-backdrop');
  const card = el('div', 'ue-dialog');
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-label', title);

  const header = el('div', 'ue-dialog-header');
  const heading = el('h2', 'ue-dialog-title');
  heading.textContent = title;
  const closeBtn = el('button', 'ue-icon-btn');
  closeBtn.type = 'button';
  closeBtn.innerHTML = '✕';
  closeBtn.setAttribute('aria-label', 'Close dialog');
  header.append(heading, closeBtn);

  const body = el('div', 'ue-dialog-body');
  const footer = el('div', 'ue-dialog-footer');
  card.append(header, body, footer);
  backdrop.append(card);
  document.body.append(backdrop);

  const previouslyFocused = document.activeElement as HTMLElement | null;

  const close = () => {
    backdrop.remove();
    document.removeEventListener('keydown', onKey, true);
    previouslyFocused?.focus?.();
  };
  function onKey(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
    }
    if (event.key === 'Tab') {
      const focusable = card.querySelectorAll<HTMLElement>('button, input, select, textarea, [href]');
      if (!focusable.length) return;
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }
  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('mousedown', (event) => {
    if (event.target === backdrop) close();
  });
  document.addEventListener('keydown', onKey, true);
  requestAnimationFrame(() => card.querySelector<HTMLElement>('input, button')?.focus());

  return { backdrop, card, body, footer, close };
}

function field(labelText: string, input: HTMLInputElement | HTMLTextAreaElement): HTMLElement {
  const label = el('label', 'ue-field');
  const span = el('span', 'ue-field-label');
  span.textContent = labelText;
  label.append(span, input);
  return label;
}

export function createMediaDialogs(instance: RichEditorInstance): MediaDialogs {
  const editor = instance.tiptap;
  const upload = instance.options.upload;

  async function uploadFile(file: File): Promise<string | null> {
    if (!upload) return null;
    try {
      const result = await upload.upload(file, { signal: new AbortController().signal });
      return result.url;
    } catch (error) {
      instance.options.onUploadError?.(error, file);
      throw error;
    }
  }

  function openImage() {
    const shell = createShell('Insert image');
    const urlInput = el('input', 'ue-input');
    urlInput.type = 'url';
    urlInput.placeholder = 'https://example.com/image.jpg';

    const altInput = el('input', 'ue-input');
    altInput.placeholder = 'Describe the image for screen readers';
    const captionInput = el('input', 'ue-input');
    captionInput.placeholder = 'Optional caption';

    const fileInput = el('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.hidden = true;

    const dropzone = el('button', 'ue-dropzone');
    dropzone.type = 'button';
    dropzone.innerHTML = '<strong>Click to upload</strong><span>or drag an image here</span>';
    if (!upload) {
      dropzone.disabled = true;
      dropzone.innerHTML = '<strong>Uploads not configured</strong><span>Pass an upload adapter to enable uploads</span>';
    }

    const status = el('div', 'ue-dialog-status');
    status.setAttribute('role', 'status');

    let uploadedUrl = '';

    const handleFile = async (file: File) => {
      if (!upload) return;
      status.textContent = `Uploading ${file.name}…`;
      try {
        const url = await uploadFile(file);
        if (url) {
          uploadedUrl = url;
          urlInput.value = url;
          if (!altInput.value) altInput.value = file.name.replace(/\.[^.]+$/, '');
          status.textContent = `${file.name} ready (${formatBytes(file.size)})`;
        }
      } catch (error) {
        status.textContent = error instanceof Error ? error.message : 'Upload failed';
      }
    };

    dropzone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (file) void handleFile(file);
    });
    dropzone.addEventListener('dragover', (event) => {
      event.preventDefault();
      dropzone.classList.add('is-dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
    dropzone.addEventListener('drop', (event) => {
      event.preventDefault();
      dropzone.classList.remove('is-dragover');
      const file = event.dataTransfer?.files?.[0];
      if (file && file.type.startsWith('image/')) void handleFile(file);
    });

    const separator = el('div', 'ue-dialog-separator');
    separator.setAttribute('aria-hidden', 'true');
    shell.body.append(
      dropzone,
      fileInput,
      separator,
      field('Image URL', urlInput),
      field('Alt text', altInput),
      field('Caption', captionInput),
      status,
    );

    const cancel = el('button', 'ue-btn ue-btn-ghost');
    cancel.type = 'button';
    cancel.textContent = 'Cancel';
    cancel.addEventListener('click', shell.close);

    const insert = el('button', 'ue-btn ue-btn-primary');
    insert.type = 'button';
    insert.textContent = 'Insert image';
    insert.addEventListener('click', async () => {
      let src = urlInput.value.trim() || uploadedUrl;
      if (!src && fileInput.files?.[0]) {
        try {
          src = (await uploadFile(fileInput.files[0])) ?? '';
        } catch {
          return;
        }
      }
      if (!src) {
        status.textContent = 'Choose an image or enter a URL.';
        return;
      }
      editor.chain().focus().setImage({ src, alt: altInput.value.trim(), caption: captionInput.value.trim() }).run();
      shell.close();
    });

    shell.footer.append(cancel, insert);
    urlInput.addEventListener('input', () => {
      uploadedUrl = '';
    });
    urlInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') insert.click();
    });
  }

  function openVideo() {
    const shell = createShell('Embed video');
    const urlInput = el('input', 'ue-input');
    urlInput.type = 'url';
    urlInput.placeholder = 'https://youtube.com/watch?v=… or https://vimeo.com/…';
    const status = el('div', 'ue-dialog-status');
    status.setAttribute('role', 'alert');
    shell.body.append(field('Video URL', urlInput), status);

    const cancel = el('button', 'ue-btn ue-btn-ghost');
    cancel.type = 'button';
    cancel.textContent = 'Cancel';
    cancel.addEventListener('click', shell.close);

    const insert = el('button', 'ue-btn ue-btn-primary');
    insert.type = 'button';
    insert.textContent = 'Embed';
    insert.addEventListener('click', () => {
      const parsed = parseVideoUrl(urlInput.value);
      if (!parsed) {
        status.textContent = 'Enter a valid YouTube or Vimeo URL.';
        return;
      }
      if (parsed.provider === 'youtube') {
        editor.chain().focus().setYoutubeVideo({ src: urlInput.value.trim() }).run();
      } else {
        editor.chain().focus().setVimeoVideo({ src: urlInput.value.trim() }).run();
      }
      shell.close();
    });
    urlInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') insert.click();
    });
    shell.footer.append(cancel, insert);
  }

  function openFile() {
    const shell = createShell('Attach file');
    const fileInput = el('input');
    fileInput.type = 'file';
    fileInput.className = 'ue-input';
    const nameInput = el('input', 'ue-input');
    nameInput.placeholder = 'Attachment label';
    const status = el('div', 'ue-dialog-status');
    status.setAttribute('role', 'status');
    if (!upload) {
      status.textContent = 'Pass an upload adapter to createEditor() to enable file uploads.';
    } else {
      status.textContent = 'Choose a file to upload (PDF, document, archive, media).';
    }
    shell.body.append(field('File', fileInput), field('Label', nameInput), status);

    const cancel = el('button', 'ue-btn ue-btn-ghost');
    cancel.type = 'button';
    cancel.textContent = 'Cancel';
    cancel.addEventListener('click', shell.close);

    const insert = el('button', 'ue-btn ue-btn-primary');
    insert.type = 'button';
    insert.textContent = 'Upload & attach';
    insert.disabled = !upload;
    insert.addEventListener('click', async () => {
      const file = fileInput.files?.[0];
      if (!file || !upload) {
        status.textContent = 'Choose a file first.';
        return;
      }
      if (!editor.schema.nodes.fileAttachment) {
        status.textContent = 'Install @unieditor/extensions to use file attachments.';
        return;
      }
      status.textContent = `Uploading ${file.name}…`;
      try {
        const result = await upload.upload(file, { signal: new AbortController().signal });
        editor
          .chain()
          .focus()
          .insertContent({
            type: 'fileAttachment',
            attrs: {
              url: result.url,
              name: nameInput.value.trim() || result.name || file.name,
              size: result.size ?? file.size,
              mimeType: result.mimeType ?? file.type,
            },
          })
          .run();
        shell.close();
      } catch (error) {
        status.textContent = error instanceof Error ? error.message : 'Upload failed';
      }
    });
    shell.footer.append(cancel, insert);
  }

  return {
    openImage,
    openVideo,
    openFile,
    destroy: () => {
      document.querySelectorAll('.ue-dialog-backdrop').forEach((node) => node.remove());
    },
  };
}
